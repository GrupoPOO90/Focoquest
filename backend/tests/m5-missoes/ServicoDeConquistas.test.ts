// M5 — RN20: conquistas concedidas pelos eventos, uma única vez.
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { DiaCumprido, MissaoConcluida } from '../../src/comum/eventos.js';
import { montarSistema } from '../apoio/sistema.js';

const QUA_10_00 = '2026-11-18T13:00:00Z'; // quarta 18/11, 10:00 local

function montar(inicioIso: string) {
  const sistema = montarSistema(inicioIso);
  function focar(modo: string, minutos: number) {
    const sessao = sistema.servicoDeFoco.iniciar(1, modo);
    sistema.relogio.avancarMinutos(minutos);
    sistema.servicoDeFoco.concluirBloco(1, sessao.id);
    sistema.servicoDeFoco.encerrarPausa(1, sessao.id);
  }
  // Códigos das conquistas obtidas, com a data.
  function obtidas(): Record<string, string> {
    const resultado: Record<string, string> = {};
    for (const c of sistema.servicoDeConquistas.listar(1)) {
      if (c.obtidaEm !== null) {
        resultado[c.codigo] = c.obtidaEm.toISOString();
      }
    }
    return resultado;
  }
  return { ...sistema, focar, obtidas };
}

describe('RN20 — GET /api/conquistas', () => {
  it('lista as 6 conquistas; o 1º foco faz PrimeiroFoco aparecer como obtida', async () => {
    const { app, focar } = montar(QUA_10_00);
    const antes = (await request(app).get('/api/conquistas')).body;
    expect(antes).toHaveLength(6);
    expect(antes.every((c: { obtida: boolean }) => !c.obtida)).toBe(true);
    focar('POMODORO_25', 25);
    const depois = (await request(app).get('/api/conquistas')).body;
    expect(depois.find((c: { codigo: string }) => c.codigo === 'PRIMEIRO_FOCO')).toEqual({
      codigo: 'PRIMEIRO_FOCO',
      nome: 'Primeiro foco',
      descricao: 'Concluir o primeiro bloco de foco.',
      obtida: true,
      obtidaEm: '2026-11-18T13:25:00.000Z',
    });
  });
});

describe('RN20 — ServicoDeConquistas', () => {
  it('o 1º foco concede PrimeiroFoco e o 2º não concede de novo', () => {
    const { focar, obtidas } = montar(QUA_10_00);
    focar('POMODORO_25', 25);
    focar('POMODORO_25', 25);
    expect(obtidas().PRIMEIRO_FOCO).toBe('2026-11-18T13:25:00.000Z');
  });

  it('streak 7 concede Streak7; streak 6 não', () => {
    const { barramento, obtidas } = montar(QUA_10_00);
    barramento.publicar(new DiaCumprido(1, '2026-11-17', 6));
    expect(obtidas().STREAK_7).toBeUndefined();
    barramento.publicar(new DiaCumprido(1, '2026-11-18', 7));
    expect(obtidas().STREAK_7).toBeDefined();
  });

  it('600 minutos de foco concedem DezHorasDeFoco (550 ainda não)', () => {
    const { focar, obtidas } = montar(QUA_10_00);
    for (let i = 0; i < 11; i++) {
      focar('POMODORO_50', 50);
    }
    expect(obtidas().DEZ_HORAS_DE_FOCO).toBeUndefined();
    focar('POMODORO_50', 50);
    expect(obtidas().DEZ_HORAS_DE_FOCO).toBeDefined();
  });

  it('Guerreiro sai no mesmo evento que leva ao nível 5', () => {
    const { banco, focar, obtidas, servicoDePersonagem } = montar(QUA_10_00);
    servicoDePersonagem.consultar(1); // cria o personagem
    banco.prepare('UPDATE personagens SET xp_total = 990 WHERE usuario_id = 1').run();
    expect(servicoDePersonagem.nivel(1)).toBe(4);
    focar('POMODORO_25', 25); // +35 XP → 1.025
    expect(servicoDePersonagem.nivel(1)).toBe(5);
    expect(obtidas().GUERREIRO).toBe('2026-11-18T13:25:00.000Z');
  });

  it('MissaoConcluida concede PrimeiraMissao', () => {
    const { barramento, obtidas } = montar(QUA_10_00);
    barramento.publicar(new MissaoConcluida(1, 3, 20, 10));
    expect(obtidas().PRIMEIRA_MISSAO).toBeDefined();
  });
});

describe('RN20 — SemanaSemPausaIgnorada', () => {
  it('semana inteira sem pausa ignorada → concedida na virada para segunda', () => {
    const s = montar('2026-11-16T13:00:00Z');
    s.servicoDeMissoes.garantirMissoes(1);
    s.relogio.avancarMinutos(6 * 24 * 60);
    s.agendador.verificar(); // domingo: ainda não
    expect(s.obtidas().SEMANA_SEM_PAUSA_IGNORADA).toBeUndefined();
    s.relogio.avancarMinutos(24 * 60);
    s.agendador.verificar(); // segunda
    expect(s.obtidas().SEMANA_SEM_PAUSA_IGNORADA).toBe('2026-11-23T13:00:00.000Z');
  });

  it('uma pausa ignorada na semana impede a conquista', () => {
    const s = montar('2026-11-16T13:00:00Z');
    s.servicoDeMissoes.garantirMissoes(1);
    const tentativaId = s.servicoDePausaConsciente.registrar(1, 'instagram', 'AGENDA');
    s.relogio.avancarSegundos(10);
    s.servicoDePausaConsciente.ignorar(1, tentativaId);
    for (let i = 0; i < 7; i++) {
      s.relogio.avancarMinutos(24 * 60);
      s.agendador.verificar(); // até segunda 23/11
    }
    expect(s.obtidas().SEMANA_SEM_PAUSA_IGNORADA).toBeUndefined();
  });
});
