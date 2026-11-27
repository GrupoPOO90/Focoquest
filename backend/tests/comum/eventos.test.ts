// Comum — barramento de eventos (padrão Observer).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BarramentoDeEventos, DiaVirou, FocoConcluido } from '../../src/comum/eventos.js';

describe('Comum — BarramentoDeEventos', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('entrega na ordem em que as assinaturas foram feitas', () => {
    const barramento = new BarramentoDeEventos();
    const ordem: string[] = [];
    barramento.assinar('DiaVirou', () => ordem.push('primeiro'));
    barramento.assinar('DiaVirou', () => ordem.push('segundo'));
    barramento.assinar('DiaVirou', () => ordem.push('terceiro'));

    barramento.publicar(new DiaVirou('2026-11-15', '2026-11-16'));

    expect(ordem).toEqual(['primeiro', 'segundo', 'terceiro']);
  });

  it('só entrega para quem assinou aquele tipo', () => {
    const barramento = new BarramentoDeEventos();
    const recebidos: string[] = [];
    barramento.assinar('DiaVirou', (evento) => recebidos.push(evento.tipo));
    barramento.assinar('FocoConcluido', (evento) => recebidos.push(evento.tipo));

    barramento.publicar(new FocoConcluido(1, 7, 25, new Date('2026-11-15T12:25:00Z')));

    expect(recebidos).toEqual(['FocoConcluido']);
  });

  it('um assinante que lança erro não impede os outros', () => {
    const erroNoConsole = vi.spyOn(console, 'error').mockImplementation(() => {});
    const barramento = new BarramentoDeEventos();
    const ordem: string[] = [];
    barramento.assinar('DiaVirou', () => ordem.push('antes'));
    barramento.assinar('DiaVirou', () => {
      throw new Error('falhou');
    });
    barramento.assinar('DiaVirou', () => ordem.push('depois'));

    barramento.publicar(new DiaVirou('2026-11-15', '2026-11-16'));

    expect(ordem).toEqual(['antes', 'depois']);
    expect(erroNoConsole).toHaveBeenCalledTimes(1);
  });
});
