// P17 — roteiro da demo de ponta a ponta: todos os módulos ligados, pela API, com o seed.
// Cada passo depende do anterior, por isso os testes rodam em ordem e dividem o mesmo sistema.
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { rodarSeed } from '../src/seed.js';
import { montarSistema } from './apoio/sistema.js';

// Quarta-feira, 18/11/2026, 09:00 em São Paulo: dentro do perfil "Estudo" (08:00–12:00).
const sistema = montarSistema('2026-11-18T12:00:00Z');
rodarSeed(sistema.banco, sistema.relogio.agora());
const api = request(sistema.app);

interface Missao {
  tipo: string;
  progresso: number;
  alvo: number;
  estado: string;
  recompensaXp: number;
  recompensaMoedas: number;
}

async function personagem() {
  return (await api.get('/api/personagem')).body;
}

async function missaoDeFoco(): Promise<Missao> {
  const diarias: Missao[] = (await api.get('/api/missoes')).body.diarias;
  const missao = diarias.find((m) => m.tipo === 'MINUTOS_FOCO');
  if (missao === undefined) {
    throw new Error('missão diária de foco não encontrada');
  }
  return missao;
}

describe('RN01–RN20 — roteiro da demo de ponta a ponta', () => {
  let tentativaId = 0;
  let focoId = 0;

  it('começa como nos esboços: streak 3, nível 4 com 820 XP, 90 HP e 60 moedas', async () => {
    expect((await api.get('/api/streak')).body.atual).toBe(3);
    const inicio = await personagem();
    expect(inicio.nivel).toBe(4);
    expect(inicio.xpTotal).toBe(820);
    expect(inicio.hp).toBe(90);
    expect(inicio.moedas).toBe(60);
    // A tela principal lista as missões do dia, já criadas pelo seed.
    const missao = await missaoDeFoco();
    expect(missao.progresso).toBe(0);
  });

  it('RN05: o perfil Estudo bloqueia o Instagram com 423', async () => {
    const resposta = await api.post('/api/apps/instagram/abrir');
    expect(resposta.status).toBe(423);
    expect(resposta.body.motivo).toBe('AGENDA');
    tentativaId = resposta.body.tentativaId;
  });

  it('RN08: ignorar antes de 10 s falha', async () => {
    sistema.relogio.avancarSegundos(9);
    const resposta = await api.post(`/api/tentativas/${tentativaId}/ignorar`);
    expect(resposta.status).toBe(422);
    expect(resposta.body.erro).toBe('PAUSA_INCOMPLETA');
  });

  it('RN08, RN15: com 10 s libera o app e o HP cai 10', async () => {
    sistema.relogio.avancarSegundos(1);
    const resposta = await api.post(`/api/tentativas/${tentativaId}/ignorar`);
    expect(resposta.status).toBe(200);
    // Liberado, o usuário usa o Instagram por 1 minuto e fecha.
    const uso = await api.post('/api/apps/instagram/abrir');
    expect(uso.status).toBe(200);
    sistema.relogio.avancarMinutos(1);
    await api.post(`/api/usos/${uso.body.sessaoUsoId}/fechar`);
    expect((await personagem()).hp).toBe(80);
  });

  it('RN11: inicia um Pomodoro 25 e conclui o bloco depois de 25 minutos', async () => {
    const inicio = await api.post('/api/foco').send({ modo: 'POMODORO_25' });
    expect(inicio.status).toBe(201);
    focoId = inicio.body.id;
    sistema.relogio.avancarMinutos(25);
    const bloco = await api.post(`/api/foco/${focoId}/concluir-bloco`);
    expect(bloco.status).toBe(200);
  });

  it('RN14, RN18, RN20: XP +35, a missão de foco é concluída e sai PrimeiraMissao', async () => {
    // O seed cria a missão diária de foco com o mínimo (25 min), que paga 20 XP e 10 moedas.
    const missao = await missaoDeFoco();
    expect(missao.alvo).toBe(25);
    expect(missao.progresso).toBe(25);
    expect(missao.estado).toBe('CONCLUIDA');
    expect(missao.recompensaXp).toBe(20);
    // O foco dá 35 XP (25 + bônus de bloco 10) e a missão concluída soma o prêmio dela.
    const depois = await personagem();
    expect(depois.xpTotal).toBe(820 + 35 + missao.recompensaXp);
    expect(depois.hp).toBe(85); // 80 + 5 do bônus de bloco
    expect(depois.moedas).toBe(60 + 5 + missao.recompensaMoedas);

    // PrimeiroFoco já veio do histórico; a primeira missão concluída rende PrimeiraMissao.
    const conquistas = (await api.get('/api/conquistas')).body;
    const primeiraMissao = conquistas.find(
      (c: { codigo: string }) => c.codigo === 'PRIMEIRA_MISSAO',
    );
    expect(primeiraMissao.obtida).toBe(true);
  });

  it('RN17: comprar e usar a poção faz o HP voltar', async () => {
    const moedasAntes = (await personagem()).moedas;
    const compra = await api.post('/api/loja/comprar').send({ itemId: 'pocao-de-vida' });
    expect(compra.status).toBe(200);
    expect(compra.body.moedas).toBe(moedasAntes - 35);
    const uso = await api.post('/api/inventario/pocao-de-vida/usar');
    expect(uso.status).toBe(200);
    expect(uso.body.hp).toBe(100); // 85 + 30, limitado a 100
  });

  it('RN09: usar o YouTube até 24 minutos (80% da meta de 30) gera aviso', async () => {
    // O perfil Estudo termina às 12:00 locais (15:00 UTC); depois disso o YouTube abre.
    sistema.relogio.definir('2026-11-18T15:00:00Z');
    const abertura = await api.post('/api/apps/youtube/abrir');
    expect(abertura.status).toBe(200);
    expect((await api.get('/api/limites/avisos')).body).toEqual([]);
    sistema.relogio.avancarMinutos(24);
    await api.post(`/api/usos/${abertura.body.sessaoUsoId}/fechar`);
    const avisos = (await api.get('/api/limites/avisos')).body;
    expect(avisos).toHaveLength(1);
    expect(avisos[0].appId).toBe('youtube');
    expect(avisos[0].minutosUsados).toBe(24);
  });

  it('RN10, RN03: ao virar o dia a streak sobe e a semana mostra o foco', async () => {
    sistema.relogio.definir('2026-11-19T03:00:00Z'); // 00:00 de 19/11 em São Paulo
    sistema.agendador.verificar();
    expect((await api.get('/api/streak')).body.atual).toBe(4);

    const semana = (await api.get('/api/estatisticas/semana')).body;
    const quarta = semana.dias.find((d: { dia: string }) => d.dia === '2026-11-18');
    expect(quarta.minutos).toBe(25);
  });
});
