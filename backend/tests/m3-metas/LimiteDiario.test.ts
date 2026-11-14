// M3 — RN09: meta diária por app.
import { describe, expect, it } from 'vitest';
import { LimiteDiario } from '../../src/m3-metas/LimiteDiario.js';

describe('RN09 — LimiteDiario', () => {
  const meta30 = new LimiteDiario(1, 'youtube', 30);

  it('com meta de 30: 23 min → OK, 24 → AVISO, 29 → AVISO, 30 → ESTOURADO', () => {
    expect(meta30.status(23)).toBe('OK');
    expect(meta30.status(24)).toBe('AVISO');
    expect(meta30.status(29)).toBe('AVISO');
    expect(meta30.status(30)).toBe('ESTOURADO');
  });

  it('logo abaixo dos limites ainda não muda de status', () => {
    expect(meta30.status(23.9)).toBe('OK');
    expect(meta30.status(29.9)).toBe('AVISO');
  });

  it('minutos restantes nunca ficam negativos', () => {
    expect(meta30.minutosRestantes(24)).toBe(6);
    expect(meta30.minutosRestantes(45)).toBe(0);
  });

  it('meta precisa ser um inteiro maior que zero', () => {
    expect(() => new LimiteDiario(1, 'youtube', 0)).toThrow(
      expect.objectContaining({ codigo: 'ENTRADA_INVALIDA' }),
    );
    expect(() => new LimiteDiario(1, 'youtube', 2.5)).toThrow(
      expect.objectContaining({ codigo: 'ENTRADA_INVALIDA' }),
    );
  });
});
