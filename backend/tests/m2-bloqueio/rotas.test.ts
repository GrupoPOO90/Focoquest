// M2 — RN05, RN06: rotas /perfis-bloqueio.
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { criarApp } from '../../src/app.js';
import { RelogioFalso } from '../../src/comum/relogio.js';
import { RepositorioDePerfis } from '../../src/m2-bloqueio/RepositorioDePerfis.js';
import { criarRotasDePerfis } from '../../src/m2-bloqueio/rotas.js';
import { ServicoDePerfis } from '../../src/m2-bloqueio/ServicoDePerfis.js';
import { criarBancoDeTeste } from '../apoio/banco.js';

function montarApp() {
  const relogio = new RelogioFalso('2026-11-16T12:00:00Z'); // segunda 09:00
  const servico = new ServicoDePerfis(new RepositorioDePerfis(criarBancoDeTeste()), relogio);
  return { relogio, app: criarApp([criarRotasDePerfis(servico)]) };
}

const ESTUDO = {
  nome: 'Estudo',
  apps: ['instagram'],
  diasDaSemana: [1, 2, 3, 4, 5],
  inicio: '08:00',
  fim: '12:00',
};

describe('RN05 — /api/perfis-bloqueio', () => {
  it('entrega ao Android somente as regras web ativas e respeita pausas', async () => {
    const { app } = montarApp();
    const criado = await request(app).post('/api/perfis-bloqueio').send({
      ...ESTUDO, apps: [], regrasWeb: { sites: ['example.org'], palavras: ['shorts'] },
    });
    expect(criado.status).toBe(201);
    expect((await request(app).get('/api/regras-web-ativas')).body).toEqual({
      sites: ['example.org'], palavras: ['shorts'],
    });
    expect((await request(app).post(`/api/perfis-bloqueio/${criado.body.id}/pausar`).send({ minutos: 5 })).status).toBe(200);
    expect((await request(app).get('/api/regras-web-ativas')).body).toEqual({ sites: [], palavras: [] });
  });
  it('POST cria (201), GET lista, PUT edita, PATCH desliga e DELETE remove (204)', async () => {
    const { app } = montarApp();
    const criado = await request(app).post('/api/perfis-bloqueio').send(ESTUDO);
    expect(criado.status).toBe(201);
    const id = criado.body.id;

    expect((await request(app).get('/api/perfis-bloqueio')).body).toHaveLength(1);

    const editado = await request(app)
      .put(`/api/perfis-bloqueio/${id}`)
      .send({ ...ESTUDO, nome: 'Aula' });
    expect(editado.status).toBe(200);
    expect(editado.body.nome).toBe('Aula');

    const desligado = await request(app)
      .patch(`/api/perfis-bloqueio/${id}/ativo`)
      .send({ ativo: false });
    expect(desligado.body.ativo).toBe(false);

    expect((await request(app).delete(`/api/perfis-bloqueio/${id}`)).status).toBe(204);
  });

  it('horário inválido → 400', async () => {
    const resposta = await request(montarApp().app)
      .post('/api/perfis-bloqueio')
      .send({ ...ESTUDO, inicio: '8h' });
    expect(resposta.status).toBe(400);
    expect(resposta.body.erro).toBe('HORARIO_INVALIDO');
  });

  it('persiste regras web de uma agenda de dia inteiro e mantém as regras ao editar com um cliente antigo', async () => {
    const { app, relogio } = montarApp();
    const regrasWeb = { sites: ['example.org'], palavras: ['Vídeos curtos'] };
    const criado = await request(app).post('/api/perfis-bloqueio').send({
      ...ESTUDO, apps: [], regrasWeb, diasDaSemana: [1], inicio: '00:00', fim: '24:00',
    });
    expect(criado.status).toBe(201);
    expect(criado.body).toMatchObject({ apps: [], regrasWeb, bloqueandoAgora: true });

    const id = criado.body.id;
    const editado = await request(app).put(`/api/perfis-bloqueio/${id}`).send({ ...ESTUDO, fim: '24:00' });
    expect(editado.body.regrasWeb).toEqual(regrasWeb);

    relogio.avancarMinutos(14 * 60 + 59);
    const ultimaHora = await request(app).get('/api/perfis-bloqueio');
    expect(ultimaHora.body[0]).toMatchObject({ regrasWeb, bloqueandoAgora: true });
  });

  it('recusa um domínio inválido em regras web', async () => {
    const resposta = await request(montarApp().app).post('/api/perfis-bloqueio').send({
      ...ESTUDO, regrasWeb: { sites: ['https://example.org/video'], palavras: [] },
    });
    expect(resposta.body.erro).toBe('ENTRADA_INVALIDA');
    expect(resposta.status).toBe(400);
  });

  it('PUT de perfil inexistente → 404', async () => {
    expect(
      (await request(montarApp().app).put('/api/perfis-bloqueio/99').send(ESTUDO)).status,
    ).toBe(404);
  });
});

describe('RN06 — POST /api/perfis-bloqueio/:id/pausar', () => {
  it('200 { ate } nas 3 primeiras, 409 durante a pausa e 422 LIMITE_DE_PAUSAS na 4ª', async () => {
    const { app, relogio } = montarApp();
    const { body } = await request(app).post('/api/perfis-bloqueio').send(ESTUDO);
    const pausar = () =>
      request(app).post(`/api/perfis-bloqueio/${body.id}/pausar`).send({ minutos: 5 });

    const primeira = await pausar();
    expect(primeira.status).toBe(200);
    expect(primeira.body).toEqual({ ate: '2026-11-16T12:05:00.000Z' });
    // Com a pausa valendo, o perfil não está bloqueando: não dá para pausar de novo.
    expect((await pausar()).status).toBe(409);

    relogio.avancarMinutos(5);
    expect((await pausar()).status).toBe(200);
    relogio.avancarMinutos(5);
    expect((await pausar()).status).toBe(200);
    relogio.avancarMinutos(5);
    const quarta = await pausar();
    expect(quarta.status).toBe(422);
    expect(quarta.body.erro).toBe('LIMITE_DE_PAUSAS');
  });

  it('duração inválida → 400', async () => {
    const { app } = montarApp();
    const { body } = await request(app).post('/api/perfis-bloqueio').send(ESTUDO);
    const resposta = await request(app)
      .post(`/api/perfis-bloqueio/${body.id}/pausar`)
      .send({ minutos: 10 });
    expect(resposta.status).toBe(400);
    expect(resposta.body.erro).toBe('DURACAO_INVALIDA');
  });
});
