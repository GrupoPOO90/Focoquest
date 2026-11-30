// M4 — RN16, RN17: loja e inventário pela API, com o catálogo do seed (D21).
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { RepositorioDePersonagens } from '../../src/m4-personagem/RepositorioDePersonagens.js';
import { seedM4 } from '../../src/seed.js';
import { montarSistema } from '../apoio/sistema.js';

function montar() {
  const sistema = montarSistema('2026-11-18T13:00:00Z');
  seedM4(sistema.banco); // catálogo da loja; personagem com 90 HP e 60 moedas
  return sistema;
}

// Ajusta as moedas e o HP do personagem direto pelo repositório.
function definir(
  sistema: { repositorioDePersonagens: RepositorioDePersonagens },
  moedas: number,
  hp: number,
) {
  const p = sistema.repositorioDePersonagens.carregar(1);
  const dados = p.dados();
  if (dados.moedas > 0) p.gastarMoedas(dados.moedas);
  if (moedas > 0) p.ganharMoedas(moedas);
  if (hp < dados.hp) p.perderHp(dados.hp - hp);
  if (hp > dados.hp) p.recuperarHp(hp - dados.hp);
  sistema.repositorioDePersonagens.salvar(p);
}

describe('RN17 — GET /api/loja/itens (D21)', () => {
  it('aplica os atalhos de moedas e XP de forma cumulativa', async () => {
    const { app } = montar();
    const antes = (await request(app).get('/api/personagem')).body;
    await request(app).post('/api/personagem/atalho').send({ tipo: 'moedas' });
    await request(app).post('/api/personagem/atalho').send({ tipo: 'xp' });
    const depois = (await request(app).get('/api/personagem')).body;
    expect(depois.moedas).toBe(antes.moedas + 10);
    expect(depois.xpTotal).toBe(antes.xpTotal + 100);
    expect(depois.xpHoje).toBe(antes.xpHoje);
  });
  it('6 cosméticos (2 por espaço) e a poção, de 30 a 150 moedas', async () => {
    const { app } = montar();
    const itens = (await request(app).get('/api/loja/itens')).body;
    expect(itens).toHaveLength(7);
    for (const espaco of ['CABECA', 'ARMA', 'CAPA']) {
      expect(itens.filter((item: { espaco: string }) => item.espaco === espaco)).toHaveLength(2);
    }
    const precos = itens.map((item: { preco: number }) => item.preco);
    expect(Math.min(...precos)).toBe(30);
    expect(Math.max(...precos)).toBe(150);
  });
});

describe('RN17 — POST /api/loja/comprar', () => {
  it('saldo 40 e item de 50 → 422 SALDO_INSUFICIENTE, sem gravar nada', async () => {
    const sistema = montar();
    definir(sistema, 40, 100);
    const resposta = await request(sistema.app)
      .post('/api/loja/comprar')
      .send({ itemId: 'capa-de-viajante' });
    expect(resposta.status).toBe(422);
    expect(resposta.body.erro).toBe('SALDO_INSUFICIENTE');
    const inventario = (await request(sistema.app).get('/api/inventario')).body;
    expect(inventario).toEqual({ hp: 100, moedas: 40, inventario: [] });
  });

  it('a compra desconta as moedas (60 − 30 = 30)', async () => {
    const { app } = montar();
    const resposta = await request(app)
      .post('/api/loja/comprar')
      .send({ itemId: 'chapeu-de-mago' });
    expect(resposta.status).toBe(200);
    expect(resposta.body.moedas).toBe(30);
    expect(resposta.body.inventario[0]).toMatchObject({ id: 'chapeu-de-mago', quantidade: 1 });
  });

  it('cosmético repetido → 409 ITEM_JA_POSSUIDO', async () => {
    const { app } = montar();
    await request(app).post('/api/loja/comprar').send({ itemId: 'chapeu-de-mago' });
    const repetido = await request(app)
      .post('/api/loja/comprar')
      .send({ itemId: 'chapeu-de-mago' });
    expect(repetido.status).toBe(409);
    expect(repetido.body.erro).toBe('ITEM_JA_POSSUIDO');
  });

  it('item inexistente → 404', async () => {
    const { app } = montar();
    expect((await request(app).post('/api/loja/comprar').send({ itemId: 'nada' })).status).toBe(
      404,
    );
  });
});

describe('RN17 — POST /api/inventario/:itemId/equipar', () => {
  it('desequipa um cosmético sem remover sua posse e permite equipá-lo novamente', async () => {
    const { app } = montar();
    await request(app).post('/api/loja/comprar').send({ itemId: 'chapeu-de-mago' });
    await request(app).post('/api/inventario/chapeu-de-mago/equipar');
    const removido = await request(app).post('/api/inventario/chapeu-de-mago/desequipar');
    expect(removido.status).toBe(200);
    expect(removido.body.inventario[0]).toMatchObject({ quantidade: 1, equipado: false });
    const reequipado = await request(app).post('/api/inventario/chapeu-de-mago/equipar');
    expect(reequipado.body.inventario[0].equipado).toBe(true);
  });

  it('recusa desequipar um item que o usuário não possui', async () => {
    const { app } = montar();
    const resposta = await request(app).post('/api/inventario/chapeu-de-mago/desequipar');
    expect(resposta.body.erro).toBe('SEM_ITEM');
  });
  it('equipar troca o item do mesmo espaço', async () => {
    const sistema = montar();
    definir(sistema, 200, 100);
    await request(sistema.app).post('/api/loja/comprar').send({ itemId: 'chapeu-de-mago' });
    await request(sistema.app).post('/api/loja/comprar').send({ itemId: 'coroa-dourada' });
    await request(sistema.app).post('/api/inventario/chapeu-de-mago/equipar');
    const resposta = await request(sistema.app).post('/api/inventario/coroa-dourada/equipar');
    const equipados = resposta.body.inventario
      .filter((item: { equipado: boolean }) => item.equipado)
      .map((item: { id: string }) => item.id);
    expect(equipados).toEqual(['coroa-dourada']);
  });
});

describe('RN16, RN17 — POST /api/inventario/:itemId/usar', () => {
  it('comprar e usar a poção com 60 HP → 90 HP e a poção some', async () => {
    const sistema = montar();
    definir(sistema, 60, 60);
    await request(sistema.app).post('/api/loja/comprar').send({ itemId: 'pocao-de-vida' });
    const resposta = await request(sistema.app).post('/api/inventario/pocao-de-vida/usar');
    expect(resposta.status).toBe(200);
    expect(resposta.body).toEqual({ hp: 90, moedas: 25, inventario: [] });
  });

  it('poção sem ter → 422 SEM_ITEM', async () => {
    const { app } = montar();
    const resposta = await request(app).post('/api/inventario/pocao-de-vida/usar');
    expect(resposta.status).toBe(422);
    expect(resposta.body.erro).toBe('SEM_ITEM');
  });
});
