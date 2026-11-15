// M1 — RN04, D23: o alarme toca uma vez por dia local, a partir do horário.
import { describe, expect, it } from 'vitest';
import { Alarme } from '../../src/m1-uso/Alarme.js';

// Horário local = UTC−3.
const QUA_20_54 = new Date('2026-11-18T23:54:00Z');
const QUA_20_55 = new Date('2026-11-18T23:55:00Z');
const QUA_23_59 = new Date('2026-11-19T02:59:00Z');
const QUI_00_00 = new Date('2026-11-19T03:00:00Z');
const QUI_20_55 = new Date('2026-11-19T23:55:00Z');

describe('RN04 — Alarme', () => {
  it('não toca antes do horário e toca a partir dele', () => {
    const alarme = Alarme.criar(1, 'instagram', '20:55');
    expect(alarme.deveTocar(QUA_20_54)).toBe(false);
    expect(alarme.deveTocar(QUA_20_55)).toBe(true);
  });

  it('toca uma vez por dia e de novo no dia seguinte', () => {
    const alarme = Alarme.criar(1, 'instagram', '20:55');
    alarme.registrarDisparo(QUA_20_55);
    expect(alarme.deveTocar(QUA_23_59)).toBe(false);
    expect(alarme.deveTocar(QUI_00_00)).toBe(false); // novo dia, mas antes do horário
    expect(alarme.deveTocar(QUI_20_55)).toBe(true);
  });

  it('desativado não toca', () => {
    const alarme = Alarme.criar(1, 'instagram', '20:55');
    alarme.definirAtivo(false);
    expect(alarme.deveTocar(QUA_20_55)).toBe(false);
  });

  it('horário fora de HH:MM → HORARIO_INVALIDO', () => {
    expect(() => Alarme.criar(1, 'instagram', '24:00')).toThrow(
      expect.objectContaining({ codigo: 'HORARIO_INVALIDO' }),
    );
    expect(() => Alarme.criar(1, 'instagram', '9:00')).toThrow(
      expect.objectContaining({ codigo: 'HORARIO_INVALIDO' }),
    );
  });
});
