// Comum — relógio falso usado em todos os testes.
import { describe, expect, it } from 'vitest';
import { RelogioFalso } from '../../src/comum/relogio.js';

describe('Comum — RelogioFalso', () => {
  it('começa na data informada e não anda sozinho', () => {
    const relogio = new RelogioFalso('2026-11-15T12:00:00Z');
    expect(relogio.agora().toISOString()).toBe('2026-11-15T12:00:00.000Z');
    expect(relogio.agora().toISOString()).toBe('2026-11-15T12:00:00.000Z');
  });

  it('avança minutos e segundos', () => {
    const relogio = new RelogioFalso('2026-11-15T12:00:00Z');
    relogio.avancarMinutos(25);
    relogio.avancarSegundos(10);
    expect(relogio.agora().toISOString()).toBe('2026-11-15T12:25:10.000Z');
  });

  it('definir troca a hora atual', () => {
    const relogio = new RelogioFalso('2026-11-15T12:00:00Z');
    relogio.definir('2026-11-20T08:30:00Z');
    expect(relogio.agora().toISOString()).toBe('2026-11-20T08:30:00.000Z');
  });

  it('alterar o Date devolvido não muda o relógio', () => {
    const relogio = new RelogioFalso('2026-11-15T12:00:00Z');
    relogio.agora().setUTCFullYear(2000);
    expect(relogio.agora().toISOString()).toBe('2026-11-15T12:00:00.000Z');
  });
});
