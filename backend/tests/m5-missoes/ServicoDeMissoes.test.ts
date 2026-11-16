// M5 — RN18, RN19: sorteio na virada do dia, progresso pelos eventos e pagamento pelo M4.
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { MissaoConcluida } from '../../src/comum/eventos.js';
import { DadosDaMissao, TipoDeMissao } from '../../src/m5-missoes/Missao.js';
import { RepositorioDeMissoes } from '../../src/m5-missoes/RepositorioDeMissoes.js';
import { criarMissao } from '../../src/m5-missoes/TiposDeMissao.js';
import { montarSistema } from '../apoio/sistema.js';

const SAB_10_00 = '2026-11-21T13:00:00Z'; // sábado 21/11, 10:00 local
const QUA_10_00 = '2026-11-18T13:00:00Z'; // quarta 18/11, 10:00 local

function montar(inicioIso: string) {
  const sistema = montarSistema(inicioIso);
  const pagas: MissaoConcluida[] = [];
  sistema.barramento.assinar('MissaoConcluida', (evento) => {
    if (evento instanceof MissaoConcluida) {
      pagas.push(evento);
    }
  });
  const repositorio = new RepositorioDeMissoes(sistema.banco);

  // Cria uma missão diária de quarta 18/11 direto no banco.
  function criar(tipo: TipoDeMissao, alvo: number): number {
    const dados: DadosDaMissao = {
      id: 0,
      usuarioId: 1,
      periodo: 'DIARIA',
      tipo,
      alvo,
      progresso: 0,
      recompensa: { xp: 30, moedas: 15 },
      inicio: new Date('2026-11-18T03:00:00Z'),
      fim: new Date('2026-11-19T03:00:00Z'),
      estado: 'ATIVA',
    };
    return repositorio.inserir(criarMissao(dados));
  }
  function estado(id: number): string {
    const linha = sistema.banco.prepare('SELECT estado FROM missoes WHERE id = ?').get(id) as {
      estado: string;
    };
    return linha.estado;
  }
  function focar(modo: string, minutos: number) {
    const sessao = sistema.servicoDeFoco.iniciar(1, modo);
    sistema.relogio.avancarMinutos(minutos);
    sistema.servicoDeFoco.concluirBloco(1, sessao.id);
    sistema.servicoDeFoco.encerrarPausa(1, sessao.id);
  }
  function passarODia() {
    sistema.relogio.avancarMinutos(24 * 60);
    sistema.agendador.verificar();
  }
  function contar(periodo: string): number {
    const linha = sistema.banco
      .prepare('SELECT COUNT(*) AS n FROM missoes WHERE periodo = ?')
      .get(periodo) as { n: number };
    return linha.n;
  }
  return { ...sistema, pagas, criar, estado, focar, passarODia, contar };
}

describe('RN18 — sorteio das missões', () => {
  it('3 diárias a cada virada do dia e 2 semanais só na segunda', () => {
    const s = montar(SAB_10_00);
    s.servicoDeMissoes.garantirMissoes(1);
    expect([s.contar('DIARIA'), s.contar('SEMANAL')]).toEqual([3, 2]);
    s.passarODia(); // domingo
    expect([s.contar('DIARIA'), s.contar('SEMANAL')]).toEqual([6, 2]);
    s.passarODia(); // segunda
    expect([s.contar('DIARIA'), s.contar('SEMANAL')]).toEqual([9, 4]);
    const atuais = s.servicoDeMissoes.listar(1);
    expect(atuais.diarias).toHaveLength(3);
    expect(atuais.semanais).toHaveLength(2);
    expect(atuais.semanais[0].inicio.toISOString()).toBe('2026-11-23T03:00:00.000Z');
  });

  it('sem histórico os alvos ficam no mínimo do tipo (GET /api/missoes)', async () => {
    const { app } = montar(QUA_10_00);
    const resposta = await request(app).get('/api/missoes');
    expect(resposta.status).toBe(200);
    expect(resposta.body.diarias).toHaveLength(3);
    const focoDoDia = resposta.body.diarias.find(
      (m: { tipo: string }) => m.tipo === 'MINUTOS_FOCO',
    );
    expect(focoDoDia).toMatchObject({
      titulo: '25 min de foco hoje',
      alvo: 25,
      recompensaXp: 20,
      recompensaMoedas: 10,
    });
    expect(resposta.body.semanais[0]).toMatchObject({ tipo: 'MINUTOS_FOCO', alvo: 120 });
  });

  it('GET /api/missoes duas vezes não sorteia de novo', async () => {
    const { app, contar } = montar(QUA_10_00);
    await request(app).get('/api/missoes');
    await request(app).get('/api/missoes');
    expect(contar('DIARIA')).toBe(3);
  });
});

describe('RN18 — progresso e pagamento', () => {
  it('60 min de foco concluem "60 min de foco hoje" e pagam uma vez só', () => {
    const s = montar(QUA_10_00);
    const id = s.criar('MINUTOS_FOCO', 60);
    s.focar('POMODORO_50', 50);
    expect(s.pagas).toHaveLength(0);
    s.focar('POMODORO_25', 25);
    expect(s.estado(id)).toBe('CONCLUIDA');
    expect(s.pagas).toEqual([new MissaoConcluida(1, id, 30, 15)]);
    s.focar('POMODORO_25', 25); // foco depois de concluída não paga de novo
    expect(s.pagas).toHaveLength(1);
  });

  it('o SistemaDeRecompensa (M4) paga o XP e as moedas da missão', () => {
    const s = montar(QUA_10_00);
    s.criar('MINUTOS_FOCO', 25);
    s.focar('POMODORO_25', 25);
    // 25 + 10 do bloco, mais 30 da missão; 5 moedas do bloco, mais 15 da missão.
    expect(s.servicoDePersonagem.consultar(1)).toMatchObject({ xpTotal: 65, moedas: 20 });
  });

  it('missão não cumprida expira na virada sem pagar', () => {
    const s = montar(QUA_10_00);
    const id = s.criar('MINUTOS_FOCO', 60);
    s.focar('POMODORO_25', 25);
    s.passarODia();
    expect(s.estado(id)).toBe('EXPIRADA');
    expect(s.pagas).toHaveLength(0);
  });

  it('PausaIgnorada faz a MissaoSemPausaIgnorada expirar na hora', () => {
    const s = montar(QUA_10_00);
    const id = s.criar('SEM_PAUSA_IGNORADA', 1);
    const tentativaId = s.servicoDePausaConsciente.registrar(1, 'instagram', 'AGENDA');
    s.relogio.avancarSegundos(10);
    s.servicoDePausaConsciente.ignorar(1, tentativaId);
    expect(s.estado(id)).toBe('EXPIRADA');
  });

  it('sem pausa ignorada, a MissaoSemPausaIgnorada é paga na virada', () => {
    const s = montar(QUA_10_00);
    const id = s.criar('SEM_PAUSA_IGNORADA', 1);
    s.passarODia();
    expect(s.estado(id)).toBe('CONCLUIDA');
    expect(s.pagas).toHaveLength(1);
  });

  it('o DiaCumprido da virada ainda conta para a missão do dia que fechou', () => {
    const s = montar(QUA_10_00);
    s.servicoDeMetas.definir(1, 'instagram', 30);
    const id = s.criar('DIAS_SEM_ESTOURAR', 1);
    s.passarODia();
    expect(s.estado(id)).toBe('CONCLUIDA');
  });
});

describe('RN19 — dificuldade pelo histórico', () => {
  it('com 80% das missões da semana anterior feitas, o alvo sobe 10%', () => {
    const s = montar('2026-11-16T13:00:00Z'); // segunda 16/11, 10:00
    // Semana anterior (9 a 15/11): 5 missões, 4 concluídas.
    const inserir = s.banco.prepare(
      `INSERT INTO missoes (usuario_id, periodo, tipo, alvo, progresso, recompensa_xp,
       recompensa_moedas, inicio, fim, estado) VALUES (1, 'DIARIA', 'MINUTOS_FOCO', 25, 0, 20, 10,
       '2026-11-10T03:00:00.000Z', '2026-11-11T03:00:00.000Z', ?)`,
    );
    for (const estado of ['CONCLUIDA', 'CONCLUIDA', 'CONCLUIDA', 'CONCLUIDA', 'EXPIRADA']) {
      inserir.run(estado);
    }
    // 7 dias anteriores com 50 min de foco por dia.
    const foco = s.banco.prepare(
      `INSERT INTO sessoes_foco (usuario_id, modo, estado, inicio, pausa_inicio, encerrada_em,
       minutos_foco) VALUES (1, 'POMODORO_50', 'CONCLUIDA', ?, ?, ?, 50)`,
    );
    for (let dia = 9; dia <= 15; dia++) {
      const quando = `2026-11-${String(dia).padStart(2, '0')}T13:00:00.000Z`;
      foco.run(quando, quando, quando);
    }
    const { diarias, semanais } = s.servicoDeMissoes.listar(1);
    expect(diarias.find((m) => m.tipo === 'MINUTOS_FOCO')?.alvo).toBe(55);
    expect(semanais.find((m) => m.tipo === 'MINUTOS_FOCO')?.alvo).toBe(385); // 350 × 1,1
  });
});
