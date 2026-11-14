// M3 — RN10: cálculo da streak a partir dos dias cumpridos.
import { describe, expect, it } from 'vitest';
import { Streak } from '../../src/m3-metas/Streak.js';

const SEG = '2026-11-16';
const TER = '2026-11-17';
const QUA = '2026-11-18';
const QUI = '2026-11-19';

describe('RN10 — Streak', () => {
  it('cumpriu seg, ter e qua; na quinta (ainda aberta) → 3', () => {
    expect(new Streak([SEG, TER, QUA], QUI).atual()).toBe(3);
  });

  it('hoje entra na conta quando já está cumprido', () => {
    expect(new Streak([SEG, TER, QUA, QUI], QUI).atual()).toBe(4);
  });

  it('um dia sem cumprir no meio zera a contagem a partir dele', () => {
    expect(new Streak([SEG, QUA], QUI).atual()).toBe(1);
    expect(new Streak([SEG, TER], QUI).atual()).toBe(0); // quarta não cumprida
  });

  it('sem nenhum dia cumprido → 0', () => {
    expect(new Streak([], QUI).atual()).toBe(0);
    expect(new Streak([], QUI).melhor()).toBe(0);
  });

  it('melhor devolve a maior sequência, mesmo que já tenha acabado', () => {
    const dias = ['2026-11-01', '2026-11-02', '2026-11-03', '2026-11-04', SEG, TER];
    expect(new Streak(dias, QUI).melhor()).toBe(4);
    expect(new Streak(dias, QUI).atual()).toBe(0);
  });

  it('a sequência atravessa a virada do mês', () => {
    expect(new Streak(['2026-11-29', '2026-11-30', '2026-12-01'], '2026-12-02').atual()).toBe(3);
  });
});
