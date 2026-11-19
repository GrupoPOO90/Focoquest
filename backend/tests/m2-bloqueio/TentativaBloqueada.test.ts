// M2 — RN08: pausa consciente de 10 s e liberação de 5 min.
import { describe, expect, it } from 'vitest';
import { PausaConsciente } from '../../src/m2-bloqueio/PoliticaDeDesbloqueio.js';
import { TentativaBloqueada } from '../../src/m2-bloqueio/TentativaBloqueada.js';

const OCORRIDA = new Date('2026-11-16T12:00:00Z');

function depois(segundos: number): Date {
  return new Date(OCORRIDA.getTime() + segundos * 1000);
}

function novaTentativa(): TentativaBloqueada {
  return new TentativaBloqueada(1, 1, 'instagram', 'AGENDA', OCORRIDA, null, null);
}

describe('RN08 — TentativaBloqueada + PausaConsciente', () => {
  const politica = new PausaConsciente();

  it('pedido 9 s após a tentativa → PAUSA_INCOMPLETA', () => {
    const tentativa = novaTentativa();
    expect(() => tentativa.ignorar(depois(9), politica)).toThrow(
      expect.objectContaining({ codigo: 'PAUSA_INCOMPLETA' }),
    );
    expect(tentativa.getIgnoradaEm()).toBeNull();
  });

  it('com 10 s libera por 5 minutos', () => {
    const tentativa = novaTentativa();
    tentativa.ignorar(depois(10), politica);
    expect(tentativa.getLiberadoAte()?.toISOString()).toBe(depois(10 + 5 * 60).toISOString());
  });

  it('ignorar de novo → TENTATIVA_JA_USADA', () => {
    const tentativa = novaTentativa();
    tentativa.ignorar(depois(10), politica);
    expect(() => tentativa.ignorar(depois(20), politica)).toThrow(
      expect.objectContaining({ codigo: 'TENTATIVA_JA_USADA' }),
    );
  });

  it('a liberação acaba exatamente aos 5 minutos', () => {
    const tentativa = novaTentativa();
    tentativa.ignorar(depois(10), politica);
    expect(tentativa.liberaEm(depois(10 + 5 * 60 - 1))).toBe(true);
    expect(tentativa.liberaEm(depois(10 + 5 * 60))).toBe(false);
  });

  it('a política informa os segundos que faltam', () => {
    const tentativa = novaTentativa();
    expect(politica.segundosRestantes(tentativa, OCORRIDA)).toBe(10);
    expect(politica.segundosRestantes(tentativa, depois(4))).toBe(6);
    expect(politica.segundosRestantes(tentativa, depois(15))).toBe(0);
  });
});
