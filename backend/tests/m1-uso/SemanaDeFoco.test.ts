// M1 — RN03: soma de foco por dia da semana e variação percentual.
import { describe, expect, it } from 'vitest';
import { SemanaDeFoco } from '../../src/m1-uso/SemanaDeFoco.js';

// Semana de segunda 16/11/2026 a domingo 22/11/2026 (horário local = UTC−3).
const SEGUNDA = '2026-11-16';

describe('RN03 — SemanaDeFoco', () => {
  it('semana com foco em 2 dias → 7 posições, 5 com zero', () => {
    const semana = new SemanaDeFoco(SEGUNDA);
    semana.adicionar(new Date('2026-11-16T13:00:00Z'), 25);
    semana.adicionar(new Date('2026-11-18T13:00:00Z'), 50);
    const dias = semana.dias();
    expect(dias).toHaveLength(7);
    expect(dias.filter((d) => d.minutos === 0)).toHaveLength(5);
    expect(dias[0]).toEqual({ dia: '2026-11-16', minutos: 25 });
    expect(dias[2]).toEqual({ dia: '2026-11-18', minutos: 50 });
    expect(semana.total()).toBe(75);
  });

  it('usa o dia local: domingo 23:59 conta no domingo, segunda 00:00 já é outra semana', () => {
    const semana = new SemanaDeFoco(SEGUNDA);
    semana.adicionar(new Date('2026-11-23T02:59:00Z'), 25); // dom 22/11 23:59 local
    semana.adicionar(new Date('2026-11-23T03:00:00Z'), 25); // seg 23/11 00:00 local
    expect(semana.dias()[6]).toEqual({ dia: '2026-11-22', minutos: 25 });
    expect(semana.total()).toBe(25);
  });

  it('variação de +18% contra a semana anterior', () => {
    const anterior = new SemanaDeFoco('2026-11-09');
    anterior.adicionar(new Date('2026-11-10T13:00:00Z'), 100);
    const atual = new SemanaDeFoco(SEGUNDA);
    atual.adicionar(new Date('2026-11-17T13:00:00Z'), 118);
    expect(atual.variacaoContra(anterior)).toBe(18);
  });

  it('variação sem semana anterior → null', () => {
    const atual = new SemanaDeFoco(SEGUNDA);
    atual.adicionar(new Date('2026-11-17T13:00:00Z'), 25);
    expect(atual.variacaoContra(new SemanaDeFoco('2026-11-09'))).toBeNull();
  });

  it('semana sem foco depois de uma com foco → −100%', () => {
    const anterior = new SemanaDeFoco('2026-11-09');
    anterior.adicionar(new Date('2026-11-10T13:00:00Z'), 25);
    expect(new SemanaDeFoco(SEGUNDA).variacaoContra(anterior)).toBe(-100);
  });
});
