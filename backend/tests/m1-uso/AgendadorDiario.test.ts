// M1 — RN02: a virada do dia às 00:00 local publica DiaVirou.
import { describe, expect, it } from 'vitest';
import { BarramentoDeEventos, DiaVirou } from '../../src/comum/eventos.js';
import { RelogioFalso } from '../../src/comum/relogio.js';
import { AgendadorDiario } from '../../src/m1-uso/AgendadorDiario.js';

function montar(inicioIso: string) {
  const relogio = new RelogioFalso(inicioIso);
  const barramento = new BarramentoDeEventos();
  const recebidos: string[] = [];
  barramento.assinar('DiaVirou', (evento) => {
    if (evento instanceof DiaVirou) {
      recebidos.push(`${evento.diaEncerrado}→${evento.novoDia}`);
    }
  });
  const agendador = new AgendadorDiario(relogio, barramento);
  return { relogio, agendador, recebidos };
}

describe('RN02 — AgendadorDiario', () => {
  it('não publica nada enquanto o dia não vira', () => {
    const { relogio, agendador, recebidos } = montar('2026-11-16T02:00:00Z'); // 23:00 local
    relogio.avancarMinutos(59); // 23:59
    agendador.verificar();
    expect(recebidos).toEqual([]);
  });

  it('publica um DiaVirou exatamente às 00:00 local', () => {
    const { relogio, agendador, recebidos } = montar('2026-11-16T02:59:00Z'); // 23:59 de 15/11
    relogio.avancarMinutos(1);
    agendador.verificar();
    expect(recebidos).toEqual(['2026-11-15→2026-11-16']);
  });

  it('não publica de novo para o mesmo dia', () => {
    const { relogio, agendador, recebidos } = montar('2026-11-16T02:59:00Z');
    relogio.avancarMinutos(1);
    agendador.verificar();
    agendador.verificar();
    expect(recebidos).toHaveLength(1);
  });

  it('ao pular 3 dias de uma vez publica 3 eventos, em ordem', () => {
    const { relogio, agendador, recebidos } = montar('2026-11-15T15:00:00Z'); // 12:00 de 15/11
    relogio.avancarMinutos(3 * 24 * 60);
    agendador.verificar();
    expect(recebidos).toEqual([
      '2026-11-15→2026-11-16',
      '2026-11-16→2026-11-17',
      '2026-11-17→2026-11-18',
    ]);
  });
});
