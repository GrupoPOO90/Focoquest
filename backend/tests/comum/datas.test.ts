// Comum — RN02: dia e hora locais em America/Sao_Paulo.
import { describe, expect, it } from 'vitest';
import {
  diaDaSemana,
  diaLocal,
  horaLocal,
  inicioDoDia,
  minutosPorDia,
  segundaDaSemana,
  somarDias,
} from '../../src/comum/datas.js';

describe('RN02 — datas.ts', () => {
  it('23:59 local ainda é o mesmo dia, mesmo já sendo o dia seguinte em UTC', () => {
    const instante = new Date('2026-11-16T02:59:00Z'); // 23:59 de 15/11 em São Paulo
    expect(diaLocal(instante)).toBe('2026-11-15');
    expect(horaLocal(instante)).toBe('23:59');
  });

  it('o dia vira exatamente às 00:00 local', () => {
    const meiaNoite = new Date('2026-11-16T03:00:00Z');
    expect(diaLocal(meiaNoite)).toBe('2026-11-16');
    expect(horaLocal(meiaNoite)).toBe('00:00');
  });

  it('inicioDoDia devolve a meia-noite local', () => {
    expect(inicioDoDia('2026-11-16').toISOString()).toBe('2026-11-16T03:00:00.000Z');
  });

  it('sessão de 23:50 a 00:20 vira 10 + 20 minutos', () => {
    const inicio = new Date('2026-11-16T02:50:00Z'); // 23:50 de 15/11
    const fim = new Date('2026-11-16T03:20:00Z'); // 00:20 de 16/11
    expect(minutosPorDia(inicio, fim)).toEqual([
      { dia: '2026-11-15', minutos: 10 },
      { dia: '2026-11-16', minutos: 20 },
    ]);
  });

  it('sessão dentro de um único dia fica inteira nesse dia', () => {
    const inicio = new Date('2026-11-15T13:00:00Z');
    const fim = new Date('2026-11-15T13:45:00Z');
    expect(minutosPorDia(inicio, fim)).toEqual([{ dia: '2026-11-15', minutos: 45 }]);
  });

  it('dia da semana segue o horário local (0 = domingo)', () => {
    expect(diaDaSemana(new Date('2026-11-15T15:00:00Z'))).toBe(0); // domingo
    // 22:00 de domingo em São Paulo já é segunda em UTC
    expect(diaDaSemana(new Date('2026-11-16T01:00:00Z'))).toBe(0);
    expect(diaDaSemana(new Date('2026-11-16T03:00:00Z'))).toBe(1); // segunda 00:00
  });

  it('segunda da semana a partir de um domingo é a segunda anterior', () => {
    expect(segundaDaSemana('2026-11-15')).toBe('2026-11-09');
  });

  it('segunda da semana de uma segunda é ela mesma', () => {
    expect(segundaDaSemana('2026-11-16')).toBe('2026-11-16');
  });

  it('somarDias atravessa mês e ano', () => {
    expect(somarDias('2026-12-31', 1)).toBe('2027-01-01');
    expect(somarDias('2026-03-01', -1)).toBe('2026-02-28');
  });
});
