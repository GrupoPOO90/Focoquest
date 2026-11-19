// Comum — P18b: DEMO_INICIO, o relógio de demo e o seed começando no mesmo instante.
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import {
  avisoDeFimDeSemana,
  lerInicioDaDemo,
  textoDoInicio,
} from '../../src/comum/inicioDaDemo.js';
import { RelogioAcelerado } from '../../src/comum/relogio.js';
import { rodarSeed } from '../../src/seed.js';
import { montarSistema } from '../apoio/sistema.js';

// Quarta 18/11/2026, 22:00 em São Paulo (01:00 UTC do dia 19).
const QUARTA_22H = new Date('2026-11-19T01:00:00Z');

describe('P18b — DEMO_INICIO', () => {
  it("'HH:MM' é esse horário no dia local de hoje, mesmo às 22h (quando em UTC já é amanhã)", () => {
    const inicio = lerInicioDaDemo('08:50', QUARTA_22H);
    expect(inicio.toISOString()).toBe('2026-11-18T11:50:00.000Z');
    expect(textoDoInicio(inicio)).toBe('2026-11-18 08:50');
  });

  it('sem DEMO_INICIO usa 08:50 de hoje', () => {
    expect(lerInicioDaDemo(undefined, QUARTA_22H).toISOString()).toBe('2026-11-18T11:50:00.000Z');
    expect(lerInicioDaDemo('', QUARTA_22H).toISOString()).toBe('2026-11-18T11:50:00.000Z');
  });

  it("'AAAA-MM-DDTHH:MM' usa essa data e hora locais", () => {
    const inicio = lerInicioDaDemo('2026-11-30T08:50', QUARTA_22H);
    expect(inicio.toISOString()).toBe('2026-11-30T11:50:00.000Z');
  });

  it('formato inválido é recusado com uma mensagem clara', () => {
    for (const texto of ['8:50', '24:00', '08:60', '30/11 08:50', '2026-13-01T08:50']) {
      expect(() => lerInicioDaDemo(texto, QUARTA_22H)).toThrow(/DEMO_INICIO inválido/);
    }
  });

  it('avisa quando o dia cai no fim de semana (o perfil Estudo não bloqueia)', () => {
    expect(avisoDeFimDeSemana(lerInicioDaDemo('2026-11-28T08:50', QUARTA_22H))).toMatch(/sábado/);
    expect(avisoDeFimDeSemana(lerInicioDaDemo('2026-11-29T08:50', QUARTA_22H))).toMatch(/domingo/);
    expect(avisoDeFimDeSemana(lerInicioDaDemo('2026-11-30T08:50', QUARTA_22H))).toBeNull();
  });
});

describe('P18b — RelogioAcelerado com DEMO_INICIO', () => {
  it('começa no horário configurado, e não na hora real', () => {
    const inicio = lerInicioDaDemo('2026-11-30T08:50', QUARTA_22H);
    const relogio = new RelogioAcelerado(inicio);
    const diferenca = relogio.agora().getTime() - inicio.getTime();
    expect(diferenca).toBeGreaterThanOrEqual(0);
    expect(diferenca).toBeLessThan(1000);
  });

  it('os botões da demo adiantam a partir do horário configurado', () => {
    const inicio = lerInicioDaDemo('2026-11-30T08:50', QUARTA_22H);
    const relogio = new RelogioAcelerado(inicio);
    relogio.avancarMinutos(10);
    expect(textoDoInicio(relogio.agora())).toBe('2026-11-30 09:00');
  });
});

describe('P18b — seed gerado com DEMO_INICIO', () => {
  it('em 30/11 às 08:50: streak 3, nível 4 e a missão diária de foco de 25 min', async () => {
    const inicio = lerInicioDaDemo('2026-11-30T08:50', QUARTA_22H);
    const sistema = montarSistema(inicio.toISOString());
    rodarSeed(sistema.banco, inicio);
    const api = request(sistema.app);

    expect((await api.get('/api/streak')).body.atual).toBe(3);
    expect((await api.get('/api/personagem')).body.nivel).toBe(4);
    const diarias = (await api.get('/api/missoes')).body.diarias;
    const foco = diarias.find((m: { tipo: string }) => m.tipo === 'MINUTOS_FOCO');
    expect(foco).toMatchObject({ alvo: 25, progresso: 0, estado: 'ATIVA' });

    // Às 09:00 o perfil Estudo já bloqueia o Instagram, como no roteiro.
    sistema.relogio.avancarMinutos(10);
    expect((await api.post('/api/apps/instagram/abrir')).status).toBe(423);
  });
});
