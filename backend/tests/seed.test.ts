// P18 — dados de demonstração: o seed roda num banco em memória e as rotas mostram o que a
// apresentação espera (RN03, RN04, RN08, RN10, RN15, RN18, RN20).
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { rodarSeed } from '../src/seed.js';
import { montarSistema } from './apoio/sistema.js';

// Roda o seed às 09:00 locais do dia pedido e devolve o sistema pronto.
function semear(dia: string) {
  const sistema = montarSistema(dia + 'T12:00:00Z');
  rodarSeed(sistema.banco, sistema.relogio.agora());
  return sistema;
}

// A apresentação (30/11) e os 6 dias seguintes: o seed precisa funcionar em qualquer dia da semana.
const DIAS = [
  '2026-11-30',
  '2026-12-01',
  '2026-12-02',
  '2026-12-03',
  '2026-12-04',
  '2026-12-05',
  '2026-12-06',
];

describe('P18 — seed de demonstração', () => {
  for (const dia of DIAS) {
    it(`em ${dia}: semana +18%, alarme do Instagram às 20:55, streak 3 e nível 4`, async () => {
      const sistema = semear(dia);
      const api = request(sistema.app);

      // RN03: 7 posições, semana atual uns 18% acima da anterior.
      const semana = (await api.get('/api/estatisticas/semana')).body;
      expect(semana.dias).toHaveLength(7);
      expect(semana.variacaoPercentual).toBe(18);

      // RN04: só o Instagram vira sugestão, 5 min antes da faixa das 21h.
      const sugestoes = (await api.get('/api/alarmes/sugestoes')).body;
      expect(sugestoes).toHaveLength(1);
      expect(sugestoes[0].appId).toBe('instagram');
      expect(sugestoes[0].horarioSugerido).toBe('20:55');

      // RN10: metas estouradas há 4 e 11 dias; a streak atual é 3.
      expect((await api.get('/api/streak')).body.atual).toBe(3);

      // RN15: nível 4 com 820 XP, 90 HP e 60 moedas.
      const personagem = (await api.get('/api/personagem')).body;
      expect(personagem).toMatchObject({ nivel: 4, xpTotal: 820, hp: 90, moedas: 60 });

      // RN18, RN20: missões da semana em andamento e 2 conquistas obtidas.
      const missoes = (await api.get('/api/missoes')).body;
      expect(missoes.diarias).toHaveLength(3);
      expect(missoes.semanais).toHaveLength(2);
      for (const missao of missoes.semanais) {
        expect(missao.estado).toBe('ATIVA');
      }
      const conquistas = (await api.get('/api/conquistas')).body;
      const obtidas = conquistas.filter((c: { obtida: boolean }) => c.obtida);
      expect(obtidas.map((c: { codigo: string }) => c.codigo).sort()).toEqual([
        'DEZ_HORAS_DE_FOCO',
        'PRIMEIRO_FOCO',
      ]);
    });
  }

  it('RN08: 3 pausas ignoradas em 14 dias e nenhuma nos últimos 7', () => {
    const { consultaDeHistorico, relogio } = semear('2026-11-30');
    const agora = relogio.agora();
    const seteDiasAtras = new Date(agora.getTime() - 7 * 24 * 60 * 60 * 1000);
    const quinzeDiasAtras = new Date(agora.getTime() - 15 * 24 * 60 * 60 * 1000);
    expect(consultaDeHistorico.pausasIgnoradas(1, seteDiasAtras, agora)).toBe(0);
    expect(consultaDeHistorico.pausasIgnoradas(1, quinzeDiasAtras, agora)).toBe(3);
  });

  it('RN11, RN02, D17: 2 sessões interrompidas, 3 usos que passam da meia-noite e 12 dias cumpridos', () => {
    const { banco } = semear('2026-11-30');
    const contar = (sql: string) => (banco.prepare(sql).get() as { total: number }).total;
    expect(contar("SELECT COUNT(*) AS total FROM sessoes_foco WHERE estado = 'INTERROMPIDA'")).toBe(
      2,
    );
    expect(contar('SELECT COUNT(*) AS total FROM sessoes_uso WHERE fim IS NULL')).toBe(0);
    // Começa às 23:40 locais (02:40 UTC do dia seguinte) e termina já no outro dia.
    expect(
      contar(
        "SELECT COUNT(*) AS total FROM sessoes_uso WHERE app_id = 'x' AND substr(inicio, 12, 5) = '02:40'",
      ),
    ).toBe(3);
    expect(contar('SELECT COUNT(*) AS total FROM dias_cumpridos')).toBe(12);
  });

  it('com a mesma data, o seed gera sempre os mesmos dados (semente fixa)', () => {
    const linhas = (dia: string) =>
      semear(dia).banco.prepare('SELECT app_id, inicio, fim FROM sessoes_uso ORDER BY id').all();
    expect(linhas('2026-11-30')).toEqual(linhas('2026-11-30'));
  });
});
