// M4 — RN14, RN16: recompensas aplicadas pelos eventos, conferidas pela API.
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { DiaCumprido, DiaVirou, MissaoConcluida } from '../../src/comum/eventos.js';
import { montarSistema } from '../apoio/sistema.js';

const QUA_10_00 = '2026-11-18T13:00:00Z';

describe('RN14 — recompensa de foco', () => {
  it('bloco de 25 minutos → +35 XP, +5 moedas (HP continua em 100)', async () => {
    const { app, relogio, servicoDeFoco } = montarSistema(QUA_10_00);
    const sessao = servicoDeFoco.iniciar(1, 'POMODORO_25');
    relogio.avancarMinutos(25);
    servicoDeFoco.concluirBloco(1, sessao.id);
    const resposta = await request(app).get('/api/personagem');
    expect(resposta.status).toBe(200);
    expect(resposta.body).toEqual({
      nivel: 1,
      estagio: 'Aprendiz',
      xpTotal: 35,
      xpHoje: 35,
      limiteDiarioDeXp: 300,
      xpParaProximoNivel: 65,
      hp: 100,
      moedas: 5,
      exausto: false,
    });
  });

  it('bloco recupera +5 HP', () => {
    const { relogio, servicoDeFoco, repositorioDePersonagens, servicoDePersonagem } =
      montarSistema(QUA_10_00);
    const p = repositorioDePersonagens.carregar(1);
    p.perderHp(20);
    repositorioDePersonagens.salvar(p);
    const sessao = servicoDeFoco.iniciar(1, 'POMODORO_25');
    relogio.avancarMinutos(25);
    servicoDeFoco.concluirBloco(1, sessao.id);
    expect(servicoDePersonagem.consultar(1).hp).toBe(85);
  });
});

describe('RN16 — pausa consciente ignorada', () => {
  it('ignorar a pausa → −10 HP', async () => {
    const { app, relogio, servicoDePausaConsciente } = montarSistema(QUA_10_00);
    const tentativaId = servicoDePausaConsciente.registrar(1, 'instagram', 'AGENDA');
    relogio.avancarSegundos(10);
    servicoDePausaConsciente.ignorar(1, tentativaId);
    expect((await request(app).get('/api/personagem')).body.hp).toBe(90);
  });
});

describe('RN10, RN16 — bônus de streak', () => {
  it('streak 3 → +15 XP e +10 HP; streak 20 → +50 XP (no máximo)', () => {
    const { barramento, repositorioDePersonagens, servicoDePersonagem } = montarSistema(QUA_10_00);
    const p = repositorioDePersonagens.carregar(1);
    p.perderHp(30);
    repositorioDePersonagens.salvar(p);
    barramento.publicar(new DiaCumprido(1, '2026-11-17', 3));
    expect(servicoDePersonagem.consultar(1)).toMatchObject({ xpTotal: 15, hp: 80 });
    barramento.publicar(new DiaCumprido(1, '2026-11-17', 20));
    expect(servicoDePersonagem.consultar(1).xpTotal).toBe(65);
  });
});

describe('RN14 — recompensa de missão', () => {
  it('MissaoConcluida rende o XP e as moedas da missão', () => {
    const { barramento, servicoDePersonagem } = montarSistema(QUA_10_00);
    barramento.publicar(new MissaoConcluida(1, 7, 40, 15));
    expect(servicoDePersonagem.consultar(1)).toMatchObject({ xpTotal: 40, moedas: 15 });
    expect(servicoDePersonagem.nivel(1)).toBe(1);
  });
});

describe('RN14 — eventos sem usuário', () => {
  it('DiaVirou não muda nenhum personagem', async () => {
    const { app, barramento } = montarSistema('2026-11-18T13:00:00Z');
    const antes = (await request(app).get('/api/personagem')).body;
    barramento.publicar(new DiaVirou('2026-11-18', '2026-11-19'));
    expect((await request(app).get('/api/personagem')).body).toEqual(antes);
  });
});
