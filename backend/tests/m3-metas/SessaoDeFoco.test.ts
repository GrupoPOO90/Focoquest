// M3 — RN11: máquina de estados da sessão de foco.
import { describe, expect, it } from 'vitest';
import { RelogioFalso } from '../../src/comum/relogio.js';
import { criarModo, Pomodoro25, Pomodoro50 } from '../../src/m3-metas/ModoDeFoco.js';
import { SessaoDeFoco } from '../../src/m3-metas/SessaoDeFoco.js';

const erro = (codigo: string) => expect.objectContaining({ codigo });

function iniciar25() {
  const relogio = new RelogioFalso('2026-11-20T13:00:00Z');
  const sessao = SessaoDeFoco.iniciar(1, new Pomodoro25(), relogio.agora());
  return { relogio, sessao };
}

describe('RN11 — SessaoDeFoco', () => {
  it('não conclui o bloco antes do tempo (24 min → FOCO_EM_ANDAMENTO)', () => {
    const { relogio, sessao } = iniciar25();
    relogio.avancarMinutos(24);
    expect(() => sessao.concluirBloco(relogio.agora())).toThrow(erro('FOCO_EM_ANDAMENTO'));
    expect(sessao.getEstado()).toBe('FOCO');
  });

  it('aos 25 min conclui o bloco, vai para PAUSA e conta 25 minutos', () => {
    const { relogio, sessao } = iniciar25();
    relogio.avancarMinutos(25);
    expect(sessao.concluirBloco(relogio.agora())).toBe(25);
    expect(sessao.getEstado()).toBe('PAUSA');
  });

  it('FOCO → PAUSA → CONCLUIDA', () => {
    const { relogio, sessao } = iniciar25();
    relogio.avancarMinutos(25);
    sessao.concluirBloco(relogio.agora());
    relogio.avancarMinutos(5);
    sessao.encerrarPausa(relogio.agora());
    expect(sessao.getEstado()).toBe('CONCLUIDA');
    expect(sessao.estaAtiva()).toBe(false);
  });

  it('encerrar 24 min de um 25/5 → INTERROMPIDA, sem contar minutos', () => {
    const { relogio, sessao } = iniciar25();
    relogio.avancarMinutos(24);
    sessao.interromper(relogio.agora());
    expect(sessao.getEstado()).toBe('INTERROMPIDA');
    expect(sessao.dados().minutosDeFoco).toBe(0);
  });

  it('transições inválidas lançam TRANSICAO_INVALIDA', () => {
    const { relogio, sessao } = iniciar25();
    expect(() => sessao.encerrarPausa(relogio.agora())).toThrow(erro('TRANSICAO_INVALIDA')); // FOCO → CONCLUIDA

    relogio.avancarMinutos(25);
    sessao.concluirBloco(relogio.agora());
    expect(() => sessao.interromper(relogio.agora())).toThrow(erro('TRANSICAO_INVALIDA')); // PAUSA → INTERROMPIDA
    expect(() => sessao.concluirBloco(relogio.agora())).toThrow(erro('TRANSICAO_INVALIDA')); // PAUSA → PAUSA

    sessao.encerrarPausa(relogio.agora());
    expect(() => sessao.encerrarPausa(relogio.agora())).toThrow(erro('TRANSICAO_INVALIDA'));
    expect(() => sessao.interromper(relogio.agora())).toThrow(erro('TRANSICAO_INVALIDA'));
  });

  it('sessão interrompida não volta a nenhum estado', () => {
    const { relogio, sessao } = iniciar25();
    sessao.interromper(relogio.agora());
    relogio.avancarMinutos(30);
    expect(() => sessao.concluirBloco(relogio.agora())).toThrow(erro('TRANSICAO_INVALIDA'));
    expect(() => sessao.interromper(relogio.agora())).toThrow(erro('TRANSICAO_INVALIDA'));
  });

  it('fimPrevisto: fim do bloco no FOCO, fim da pausa na PAUSA, null ao encerrar', () => {
    const { relogio, sessao } = iniciar25();
    expect(sessao.fimPrevisto()?.toISOString()).toBe('2026-11-20T13:25:00.000Z');
    relogio.avancarMinutos(27); // concluiu 2 min atrasado
    sessao.concluirBloco(relogio.agora());
    expect(sessao.fimPrevisto()?.toISOString()).toBe('2026-11-20T13:32:00.000Z');
    sessao.encerrarPausa(relogio.agora());
    expect(sessao.fimPrevisto()).toBeNull();
  });
});

describe('RN11 — ModoDeFoco', () => {
  it('Pomodoro25 é 25/5 e Pomodoro50 é 50/10', () => {
    expect([new Pomodoro25().minutosDeFoco, new Pomodoro25().minutosDePausa]).toEqual([25, 5]);
    expect([new Pomodoro50().minutosDeFoco, new Pomodoro50().minutosDePausa]).toEqual([50, 10]);
  });

  it('criarModo monta pelo código e recusa código desconhecido', () => {
    expect(criarModo('POMODORO_50')).toBeInstanceOf(Pomodoro50);
    expect(() => criarModo('POMODORO_90')).toThrow(erro('MODO_INVALIDO'));
  });
});
