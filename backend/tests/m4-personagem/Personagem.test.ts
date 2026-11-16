// M4 — RN14, RN15, RN16, D18, D19: XP, nível, HP, moedas e Exausto.
import { describe, expect, it } from 'vitest';
import { DadosDoPersonagem, Personagem } from '../../src/m4-personagem/Personagem.js';

const QUA_10_00 = new Date('2026-11-18T13:00:00Z'); // quarta 18/11 local
const QUA_23_59 = new Date('2026-11-19T02:59:00Z');
const QUI_00_00 = new Date('2026-11-19T03:00:00Z');

function personagem(mudancas: Partial<DadosDoPersonagem> = {}): Personagem {
  return new Personagem({ ...Personagem.novo(1).dados(), ...mudancas });
}

describe('RN14, D19 — Personagem.ganharXp', () => {
  it('com 290 XP no dia, +35 rende só 10', () => {
    const p = personagem({ xpTotal: 290, xpHoje: 290, diaDoXp: '2026-11-18' });
    expect(p.ganharXp(35, QUA_10_00)).toBe(10);
    expect(p.xpDoDia(QUA_10_00)).toBe(300);
    expect(p.ganharXp(35, QUA_23_59)).toBe(0);
    expect(p.dados().xpTotal).toBe(300);
  });

  it('o limite volta no dia seguinte (às 00:00 local)', () => {
    const p = personagem({ xpTotal: 300, xpHoje: 300, diaDoXp: '2026-11-18' });
    expect(p.xpDoDia(QUI_00_00)).toBe(0);
    expect(p.ganharXp(35, QUI_00_00)).toBe(35);
    expect(p.dados()).toMatchObject({ xpTotal: 335, xpHoje: 35, diaDoXp: '2026-11-19' });
  });

  it('não existe perder XP', () => {
    expect(() => personagem().ganharXp(-5, QUA_10_00)).toThrow(
      expect.objectContaining({ codigo: 'ENTRADA_INVALIDA' }),
    );
  });
});

describe('RN15 — Personagem.nivel', () => {
  it('999 XP → nível 4 Aprendiz; 1.000 XP → nível 5 Guerreiro', () => {
    expect(personagem({ xpTotal: 999 }).nivel()).toBe(4);
    expect(personagem({ xpTotal: 999 }).estagio()).toBe('Aprendiz');
    expect(personagem({ xpTotal: 1000 }).nivel()).toBe(5);
    expect(personagem({ xpTotal: 1000 }).estagio()).toBe('Guerreiro');
  });

  it('4.499 XP → nível 9; 4.500 XP → nível 10 Mestre', () => {
    expect(personagem({ xpTotal: 4499 }).nivel()).toBe(9);
    expect(personagem({ xpTotal: 4500 }).nivel()).toBe(10);
    expect(personagem({ xpTotal: 4500 }).estagio()).toBe('Mestre');
  });

  it('nível 1 com 0 XP; faltam 100 para o nível 2; com 150 faltam 150 para o 3', () => {
    expect(personagem().nivel()).toBe(1);
    expect(personagem().xpParaProximoNivel()).toBe(100);
    expect(personagem({ xpTotal: 150 }).xpParaProximoNivel()).toBe(150);
  });
});

describe('RN16, D18 — Personagem HP e Exausto', () => {
  it('HP nunca passa de 100 nem fica abaixo de 0', () => {
    const p = personagem({ hp: 95 });
    p.recuperarHp(10);
    expect(p.dados().hp).toBe(100);
    p.perderHp(150);
    expect(p.dados().hp).toBe(0);
  });

  it('HP 5 e −10 → HP 0 e exausto; exausto ganha metade do XP', () => {
    const p = personagem({ hp: 5 });
    p.perderHp(10);
    expect(p.dados()).toMatchObject({ hp: 0, exausto: true });
    expect(p.ganharXp(35, QUA_10_00)).toBe(17);
  });

  it('a metade vem antes do limite diário', () => {
    const p = personagem({ hp: 0, exausto: true, xpHoje: 290, diaDoXp: '2026-11-18' });
    expect(p.ganharXp(35, QUA_10_00)).toBe(10); // metade = 17, limite deixa 10
  });

  it('deixa de estar exausto ao voltar a 30 HP (com 29 ainda não)', () => {
    const p = personagem({ hp: 0, exausto: true });
    p.recuperarHp(29);
    expect(p.dados().exausto).toBe(true);
    p.recuperarHp(1);
    expect(p.dados()).toMatchObject({ hp: 30, exausto: false });
    expect(p.ganharXp(10, QUA_10_00)).toBe(10);
  });
});

describe('RN17 — Personagem moedas', () => {
  it('gasta o que tem; mais que o saldo → SALDO_INSUFICIENTE', () => {
    const p = personagem();
    p.ganharMoedas(20);
    p.gastarMoedas(15);
    expect(p.dados().moedas).toBe(5);
    expect(() => p.gastarMoedas(6)).toThrow(
      expect.objectContaining({ codigo: 'SALDO_INSUFICIENTE' }),
    );
    expect(p.dados().moedas).toBe(5);
  });
});
