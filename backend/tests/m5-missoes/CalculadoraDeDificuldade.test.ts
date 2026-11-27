// M5 — RN19, D22: dificuldade adaptativa e recompensas proporcionais ao alvo.
import { describe, expect, it } from 'vitest';
import { DificuldadeAdaptativa } from '../../src/m5-missoes/CalculadoraDeDificuldade.js';
import {
  MODELOS_DIARIOS,
  MODELOS_SEMANAIS,
  recompensaPara,
  sortearModelos,
} from '../../src/m5-missoes/CatalogoDeMissoes.js';

const calculadora = new DificuldadeAdaptativa();
const FOCO_NO_DIA = MODELOS_DIARIOS[0]; // 25 a 180 min
const FOCO_NA_SEMANA = MODELOS_SEMANAIS[0]; // 120 a 900 min
const DIAS_SEM_ESTOURAR = MODELOS_SEMANAIS[1]; // 2 a 7 dias

describe('RN19 — DificuldadeAdaptativa.fator', () => {
  it('1,1 com 70% ou mais; 0,9 com menos de 40%; 1,0 entre os dois', () => {
    expect(calculadora.fator(0.7)).toBe(1.1);
    expect(calculadora.fator(0.69)).toBe(1.0);
    expect(calculadora.fator(0.4)).toBe(1.0);
    expect(calculadora.fator(0.39)).toBe(0.9);
  });

  it('sem missões na semana anterior → 1,0', () => {
    expect(calculadora.fator(null)).toBe(1.0);
  });
});

describe('RN19 — DificuldadeAdaptativa.calcularAlvo', () => {
  it('média 50 com 80% das missões feitas → alvo 55', () => {
    expect(calculadora.calcularAlvo(FOCO_NO_DIA, 50, 0.8)).toBe(55);
  });

  it('média 50 com 30% → 45; com 50% → 50', () => {
    expect(calculadora.calcularAlvo(FOCO_NO_DIA, 50, 0.3)).toBe(45);
    expect(calculadora.calcularAlvo(FOCO_NO_DIA, 50, 0.5)).toBe(50);
  });

  it('arredonda para múltiplo de 5', () => {
    expect(calculadora.calcularAlvo(FOCO_NO_DIA, 63, 0.5)).toBe(65);
    expect(calculadora.calcularAlvo(FOCO_NO_DIA, 62, 0.5)).toBe(60);
  });

  it('respeita o mínimo e o máximo do tipo (sem histórico → mínimo)', () => {
    expect(calculadora.calcularAlvo(FOCO_NO_DIA, 0, null)).toBe(25);
    expect(calculadora.calcularAlvo(FOCO_NO_DIA, 500, 0.9)).toBe(180);
    expect(calculadora.calcularAlvo(FOCO_NA_SEMANA, 50, null)).toBe(120);
    expect(calculadora.calcularAlvo(FOCO_NA_SEMANA, 2000, null)).toBe(900);
    expect(calculadora.calcularAlvo(DIAS_SEM_ESTOURAR, 0, null)).toBe(2);
    expect(calculadora.calcularAlvo(DIAS_SEM_ESTOURAR, 6, 0.9)).toBe(7);
    expect(calculadora.calcularAlvo(DIAS_SEM_ESTOURAR, 6, 0.1)).toBe(5);
  });
});

describe('D22 — recompensas e sorteio', () => {
  it('diária: alvo mínimo paga 20 XP e 10 moedas; máximo, 40 e 20', () => {
    expect(recompensaPara(FOCO_NO_DIA, 25)).toEqual({ xp: 20, moedas: 10 });
    expect(recompensaPara(FOCO_NO_DIA, 180)).toEqual({ xp: 40, moedas: 20 });
  });

  it('semanal: de 80 a 120 XP e 40 a 60 moedas; missão de sim/não paga o meio', () => {
    expect(recompensaPara(FOCO_NA_SEMANA, 120)).toEqual({ xp: 80, moedas: 40 });
    expect(recompensaPara(FOCO_NA_SEMANA, 900)).toEqual({ xp: 120, moedas: 60 });
    expect(recompensaPara(MODELOS_SEMANAIS[2], 1)).toEqual({ xp: 100, moedas: 50 });
  });

  it('sorteia modelos diferentes com a função aleatória recebida', () => {
    const escolhidos = sortearModelos(MODELOS_SEMANAIS, 2, () => 0.99);
    expect(escolhidos.map((m) => m.tipo)).toEqual(['SEM_PAUSA_IGNORADA', 'DIAS_SEM_ESTOURAR']);
  });
});
