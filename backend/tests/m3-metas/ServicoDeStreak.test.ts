// M3 — RN10, D17: streak fechada pela virada do dia, com uso real e metas.
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { DiaCumprido, DiaVirou } from '../../src/comum/eventos.js';
import { montarSistema } from '../apoio/sistema.js';

const SEG_10_00 = '2026-11-16T13:00:00Z';

function montar() {
  const sistema = montarSistema(SEG_10_00);
  const cumpridos: DiaCumprido[] = [];
  sistema.barramento.assinar('DiaCumprido', (evento) => {
    if (evento instanceof DiaCumprido) {
      cumpridos.push(evento);
    }
  });
  // Usa o Instagram por alguns minutos e passa para o dia seguinte às 10:00.
  function usarEPassarODia(minutosDeInstagram: number) {
    if (minutosDeInstagram > 0) {
      const { sessaoUsoId } = sistema.servicoDeUso.abrir(1, 'instagram');
      sistema.relogio.avancarMinutos(minutosDeInstagram);
      sistema.servicoDeUso.fechar(1, sessaoUsoId);
    }
    sistema.relogio.avancarMinutos(24 * 60 - minutosDeInstagram);
    sistema.agendador.verificar();
  }
  return { ...sistema, cumpridos, usarEPassarODia };
}

describe('RN10 — ServicoDeStreak', () => {
  it('cumpriu seg, ter e qua; quinta às 10h → streak 3', async () => {
    const { app, servicoDeMetas, usarEPassarODia } = montar();
    servicoDeMetas.definir(1, 'instagram', 30);
    usarEPassarODia(10); // seg
    usarEPassarODia(29); // ter (AVISO não quebra)
    usarEPassarODia(0); // qua
    const resposta = await request(app).get('/api/streak');
    expect(resposta.body).toEqual({ atual: 3, melhor: 3, hoje: 'EM_ANDAMENTO' });
  });

  it('dia com meta estourada zera a streak', () => {
    const { servicoDeMetas, servicoDeStreak, usarEPassarODia } = montar();
    servicoDeMetas.definir(1, 'instagram', 30);
    usarEPassarODia(10); // seg
    usarEPassarODia(10); // ter
    usarEPassarODia(30); // qua: estourou
    expect(servicoDeStreak.consultar(1)).toMatchObject({ atual: 0, melhor: 2 });
  });

  it('usuário sem metas não cumpre o dia', () => {
    const { servicoDeStreak, cumpridos, usarEPassarODia } = montar();
    usarEPassarODia(0);
    expect(cumpridos).toHaveLength(0);
    expect(servicoDeStreak.consultar(1)).toEqual({ atual: 0, melhor: 0, hoje: 'SEM_METAS' });
  });

  it('DiaVirou de dois dias seguidos avalia os dois, e o DiaCumprido leva a streak certa', () => {
    const { servicoDeMetas, relogio, agendador, cumpridos } = montar();
    servicoDeMetas.definir(1, 'instagram', 30);
    relogio.avancarMinutos(2 * 24 * 60); // pula seg e ter de uma vez
    agendador.verificar();
    expect(cumpridos.map((e) => [e.dia, e.streakAtual])).toEqual([
      ['2026-11-16', 1],
      ['2026-11-17', 2],
    ]);
  });

  it('o mesmo dia avaliado duas vezes não publica DiaCumprido de novo', () => {
    const { servicoDeMetas, servicoDeStreak, cumpridos, usarEPassarODia } = montar();
    servicoDeMetas.definir(1, 'instagram', 30);
    usarEPassarODia(0);
    servicoDeStreak.aoVirarDia(new DiaVirou('2026-11-16', '2026-11-17'));
    expect(cumpridos).toHaveLength(1);
  });

  it('situação de hoje: EM_RISCO com um app em AVISO e NAO_CUMPRIDO com um estourado', () => {
    const { servicoDeMetas, servicoDeStreak, servicoDeUso, relogio } = montar();
    servicoDeMetas.definir(1, 'instagram', 30);
    servicoDeMetas.definir(1, 'tiktok', 20);
    servicoDeUso.abrir(1, 'instagram');
    relogio.avancarMinutos(25);
    expect(servicoDeStreak.consultar(1).hoje).toBe('EM_RISCO');
    servicoDeUso.abrir(1, 'tiktok');
    relogio.avancarMinutos(20);
    expect(servicoDeStreak.consultar(1).hoje).toBe('NAO_CUMPRIDO');
  });
});
