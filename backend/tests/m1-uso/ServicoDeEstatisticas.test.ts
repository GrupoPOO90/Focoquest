// M1 — RN03: estatísticas de foco por semana e de uso por app, pela API.
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { montarSistema } from '../apoio/sistema.js';

const QUA_09_00 = '2026-11-18T12:00:00Z'; // quarta 18/11, 09:00 local

function montar(inicioIso: string) {
  const sistema = montarSistema(inicioIso);
  // Faz um Pomodoro 25 completo: bloco de 25 min e pausa encerrada.
  function focar() {
    const sessao = sistema.servicoDeFoco.iniciar(1, 'POMODORO_25');
    sistema.relogio.avancarMinutos(25);
    sistema.servicoDeFoco.concluirBloco(1, sessao.id);
    sistema.servicoDeFoco.encerrarPausa(1, sessao.id);
  }
  function usar(appId: string, minutos: number) {
    const { sessaoUsoId } = sistema.servicoDeUso.abrir(1, appId);
    sistema.relogio.avancarMinutos(minutos);
    sistema.servicoDeUso.fechar(1, sessaoUsoId);
  }
  return { ...sistema, focar, usar };
}

describe('RN03 — GET /api/estatisticas/semana', () => {
  it('foco em 2 dias → 7 posições, 5 com zero, e variação null sem semana anterior', async () => {
    const { app, relogio, focar } = montar(QUA_09_00);
    focar(); // quarta
    relogio.avancarMinutos(24 * 60);
    focar(); // quinta
    const resposta = await request(app).get('/api/estatisticas/semana');
    expect(resposta.status).toBe(200);
    expect(resposta.body.inicio).toBe('2026-11-16');
    expect(resposta.body.fim).toBe('2026-11-22');
    expect(resposta.body.dias).toHaveLength(7);
    expect(resposta.body.dias.filter((d: { minutos: number }) => d.minutos === 0)).toHaveLength(5);
    expect(resposta.body.dias[2]).toEqual({ dia: '2026-11-18', minutos: 25 });
    expect(resposta.body.dias[3]).toEqual({ dia: '2026-11-19', minutos: 25 });
    expect(resposta.body.total).toBe(50);
    expect(resposta.body.variacaoPercentual).toBeNull();
  });

  it('sessão interrompida não conta; bloco concluído conta mesmo durante a pausa', () => {
    const { relogio, servicoDeFoco, servicoDeEstatisticas } = montar(QUA_09_00);
    const desistiu = servicoDeFoco.iniciar(1, 'POMODORO_25');
    relogio.avancarMinutos(24);
    servicoDeFoco.interromper(1, desistiu.id);
    expect(servicoDeEstatisticas.semana(1, 0).total).toBe(0);

    const concluiu = servicoDeFoco.iniciar(1, 'POMODORO_25');
    relogio.avancarMinutos(25);
    servicoDeFoco.concluirBloco(1, concluiu.id);
    expect(servicoDeEstatisticas.semana(1, 0).total).toBe(25);
  });

  it('a semana começa na segunda local, mesmo quando em UTC já é segunda', () => {
    // Domingo 15/11 22:00 local = segunda 16/11 01:00 UTC.
    const { relogio, focar, servicoDeEstatisticas } = montar('2026-11-16T01:00:00Z');
    focar(); // termina domingo 22:25 local
    const domingo = servicoDeEstatisticas.semana(1, 0);
    expect(domingo.inicio).toBe('2026-11-09');
    expect(domingo.dias[6]).toEqual({ dia: '2026-11-15', minutos: 25 });

    relogio.avancarMinutos(120); // segunda 00:30 local
    const segunda = servicoDeEstatisticas.semana(1, 0);
    expect(segunda.inicio).toBe('2026-11-16');
    expect(segunda.total).toBe(0);
    expect(segunda.totalAnterior).toBe(25);
    expect(segunda.variacaoPercentual).toBe(-100);
  });

  it('semanasAtras=1 devolve a semana anterior', async () => {
    const { app, relogio, focar } = montar('2026-11-13T12:00:00Z'); // sexta 13/11
    focar();
    relogio.avancarMinutos(5 * 24 * 60); // quarta 18/11
    const resposta = await request(app).get('/api/estatisticas/semana?semanasAtras=1');
    expect(resposta.body.inicio).toBe('2026-11-09');
    expect(resposta.body.dias[4]).toEqual({ dia: '2026-11-13', minutos: 25 });
  });

  it('semanasAtras inválido → 400 ENTRADA_INVALIDA', async () => {
    const { app } = montar(QUA_09_00);
    const resposta = await request(app).get('/api/estatisticas/semana?semanasAtras=-1');
    expect(resposta.status).toBe(400);
    expect(resposta.body.erro).toBe('ENTRADA_INVALIDA');
  });
});

describe('RN03 — GET /api/estatisticas/apps', () => {
  it('hoje: minutos por app, do maior para o menor', async () => {
    const { app, usar } = montar(QUA_09_00);
    usar('instagram', 10);
    usar('youtube', 20);
    usar('instagram', 5);
    const resposta = await request(app).get('/api/estatisticas/apps?periodo=hoje');
    expect(resposta.status).toBe(200);
    expect(resposta.body).toEqual([
      { appId: 'youtube', nome: 'YouTube', minutos: 20 },
      { appId: 'instagram', nome: 'Instagram', minutos: 15 },
    ]);
  });

  it('semana soma de segunda até hoje; hoje só o dia atual', async () => {
    const { app, relogio, usar } = montar(QUA_09_00);
    usar('youtube', 20); // quarta
    relogio.avancarMinutos(24 * 60);
    usar('instagram', 10); // quinta
    const hoje = await request(app).get('/api/estatisticas/apps');
    expect(hoje.body).toEqual([{ appId: 'instagram', nome: 'Instagram', minutos: 10 }]);
    const semana = await request(app).get('/api/estatisticas/apps?periodo=semana');
    expect(semana.body.map((uso: { appId: string }) => uso.appId)).toEqual([
      'youtube',
      'instagram',
    ]);
  });

  it('periodo inválido → 400 ENTRADA_INVALIDA', async () => {
    const { app } = montar(QUA_09_00);
    expect((await request(app).get('/api/estatisticas/apps?periodo=mes')).status).toBe(400);
  });
});

describe('RN19 — HistoricoPorConsultas (ConsultaDeHistorico para o M5)', () => {
  it('média dos últimos dias completos e total de minutos de foco', () => {
    const { relogio, focar, consultaDeHistorico } = montar('2026-11-16T12:00:00Z'); // seg 09:00
    focar(); // segunda
    relogio.avancarMinutos(24 * 60);
    focar(); // terça
    relogio.avancarMinutos(24 * 60);
    focar(); // quarta = hoje, ainda em andamento: fica fora da média
    expect(consultaDeHistorico.mediaDeFocoPorDia(1, 7)).toBeCloseTo(50 / 7);
    expect(consultaDeHistorico.totalDeMinutosDeFoco(1)).toBe(75);
  });

  it('conta as pausas ignoradas só dentro do período', () => {
    const { relogio, servicoDePausaConsciente, consultaDeHistorico } = montar(QUA_09_00);
    const inicio = relogio.agora();
    const tentativaId = servicoDePausaConsciente.registrar(1, 'instagram', 'AGENDA');
    relogio.avancarSegundos(10);
    servicoDePausaConsciente.ignorar(1, tentativaId);
    const depois = relogio.agora();
    expect(consultaDeHistorico.pausasIgnoradas(1, inicio, depois)).toBe(0); // ate é exclusivo
    relogio.avancarSegundos(1);
    expect(consultaDeHistorico.pausasIgnoradas(1, inicio, relogio.agora())).toBe(1);
    expect(consultaDeHistorico.pausasIgnoradas(1, relogio.agora(), relogio.agora())).toBe(0);
  });
});
