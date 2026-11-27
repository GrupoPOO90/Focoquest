// M1 — RN02: sessão de uso, minutos por dia local.
import { describe, expect, it } from 'vitest';
import { Aplicativo } from '../../src/m1-uso/Aplicativo.js';
import { SessaoDeUso } from '../../src/m1-uso/SessaoDeUso.js';

const AS_23_50 = new Date('2026-11-16T02:50:00Z'); // 23:50 de 15/11 em São Paulo
const AS_00_20 = new Date('2026-11-16T03:20:00Z'); // 00:20 de 16/11

describe('RN02 — SessaoDeUso', () => {
  it('sessão de 23:50 a 00:20 dá 10 minutos num dia e 20 no outro', () => {
    const sessao = new SessaoDeUso(1, 1, 'instagram', AS_23_50, AS_00_20);
    expect(sessao.minutosNoDia('2026-11-15', AS_00_20)).toBe(10);
    expect(sessao.minutosNoDia('2026-11-16', AS_00_20)).toBe(20);
    expect(sessao.minutosNoDia('2026-11-17', AS_00_20)).toBe(0);
  });

  it('sessão aberta conta até agora', () => {
    const sessao = new SessaoDeUso(1, 1, 'instagram', AS_23_50, null);
    const agora = new Date('2026-11-16T02:55:00Z'); // 23:55
    expect(sessao.minutosNoDia('2026-11-15', agora)).toBe(5);
  });

  it('fecha só uma vez', () => {
    const sessao = new SessaoDeUso(1, 1, 'instagram', AS_23_50, null);
    sessao.fechar(AS_00_20);
    expect(sessao.estaAberta()).toBe(false);
    expect(() => sessao.fechar(AS_00_20)).toThrow(
      expect.objectContaining({ codigo: 'SESSAO_JA_FECHADA' }),
    );
  });
});

describe('RN07 — Aplicativo', () => {
  it('só a categoria ESSENCIAL é essencial', () => {
    expect(new Aplicativo('telefone', 'Telefone', 'TE', 'ESSENCIAL').ehEssencial()).toBe(true);
    expect(new Aplicativo('instagram', 'Instagram', 'IG', 'DISTRACAO').ehEssencial()).toBe(false);
  });
});
