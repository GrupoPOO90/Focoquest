// M2 — RN05: faixa de horário que pode cruzar a meia-noite.
import { describe, expect, it } from 'vitest';
import { JanelaHorario } from '../../src/m2-bloqueio/JanelaHorario.js';

// Horários locais de São Paulo (UTC−3) na segunda 16/11 e terça 17/11 de 2026.
const SEG_12_00 = new Date('2026-11-16T15:00:00Z');
const TER_02_00 = new Date('2026-11-17T05:00:00Z');
const TER_07_00 = new Date('2026-11-17T10:00:00Z');
const TER_06_59 = new Date('2026-11-17T09:59:00Z');
const SEG_23_00 = new Date('2026-11-17T02:00:00Z');

describe('RN05 — JanelaHorario', () => {
  it('23:00–07:00 contém 02:00 e não contém 12:00', () => {
    const sono = new JanelaHorario('23:00', '07:00');
    expect(sono.contem(TER_02_00)).toBe(true);
    expect(sono.contem(SEG_12_00)).toBe(false);
  });

  it('o início está dentro e o fim já está fora: [início, fim)', () => {
    const sono = new JanelaHorario('23:00', '07:00');
    expect(sono.contem(SEG_23_00)).toBe(true);
    expect(sono.contem(TER_06_59)).toBe(true);
    expect(sono.contem(TER_07_00)).toBe(false);
  });

  it('a madrugada pertence ao dia em que a janela começou', () => {
    const sono = new JanelaHorario('23:00', '07:00');
    expect(sono.diaDeInicio(TER_02_00)).toBe('2026-11-16');
    expect(sono.diaDeInicio(SEG_23_00)).toBe('2026-11-16');
  });

  it('o fim da janela que começou na segunda é terça às 07:00', () => {
    const sono = new JanelaHorario('23:00', '07:00');
    expect(sono.fimDaJanela('2026-11-16').toISOString()).toBe(TER_07_00.toISOString());
  });

  it('janela no mesmo dia: 08:00–12:00 não contém 12:00', () => {
    const estudo = new JanelaHorario('08:00', '12:00');
    expect(estudo.contem(new Date('2026-11-16T11:00:00Z'))).toBe(true); // 08:00
    expect(estudo.contem(SEG_12_00)).toBe(false);
  });

  it('horário inválido ou início igual ao fim é recusado', () => {
    expect(() => new JanelaHorario('25:00', '07:00')).toThrow(
      expect.objectContaining({ codigo: 'HORARIO_INVALIDO' }),
    );
    expect(() => new JanelaHorario('7:00', '08:00')).toThrow(
      expect.objectContaining({ codigo: 'HORARIO_INVALIDO' }),
    );
    expect(() => new JanelaHorario('08:00', '08:00')).toThrow(
      expect.objectContaining({ codigo: 'HORARIO_INVALIDO' }),
    );
  });
});
