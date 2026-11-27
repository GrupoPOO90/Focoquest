// M3 — RN09: bloqueio por meta com uma ConsultaDeUso de teste.
import { describe, expect, it } from 'vitest';
import { ConsultaDeUso } from '../../src/comum/interfaces.js';
import { BloqueioPorLimite } from '../../src/m3-metas/BloqueioPorLimite.js';
import { LimiteDiario } from '../../src/m3-metas/LimiteDiario.js';
import { RepositorioDeLimites } from '../../src/m3-metas/RepositorioDeLimites.js';
import { criarBancoDeTeste } from '../apoio/banco.js';

// Consulta de teste: devolve os minutos definidos para cada 'app|dia'.
class ConsultaDeTeste implements ConsultaDeUso {
  minutos = new Map<string, number>();
  minutosNoDia(_usuarioId: number, appId: string, dia: string): number {
    return this.minutos.get(`${appId}|${dia}`) ?? 0;
  }
}

const SEG_15_00 = new Date('2026-11-16T18:00:00Z');

function montar() {
  const limites = new RepositorioDeLimites(criarBancoDeTeste());
  limites.definir(new LimiteDiario(1, 'youtube', 30));
  const consulta = new ConsultaDeTeste();
  return { consulta, bloqueio: new BloqueioPorLimite(limites, consulta) };
}

describe('RN09 — BloqueioPorLimite', () => {
  it('23 min: livre, com minutos restantes e sem aviso', () => {
    const { consulta, bloqueio } = montar();
    consulta.minutos.set('youtube|2026-11-16', 23);
    expect(bloqueio.avaliar(1, 'youtube', SEG_15_00)).toEqual({
      bloqueado: false,
      minutosRestantes: 7,
    });
  });

  it('24 e 29 min: livre, com aviso', () => {
    const { consulta, bloqueio } = montar();
    consulta.minutos.set('youtube|2026-11-16', 24);
    expect(bloqueio.avaliar(1, 'youtube', SEG_15_00)).toEqual({
      bloqueado: false,
      aviso: true,
      minutosRestantes: 6,
    });
    consulta.minutos.set('youtube|2026-11-16', 29);
    expect(bloqueio.avaliar(1, 'youtube', SEG_15_00)).toMatchObject({
      bloqueado: false,
      aviso: true,
    });
  });

  it('30 min: bloqueado com motivo META até a próxima meia-noite local', () => {
    const { consulta, bloqueio } = montar();
    consulta.minutos.set('youtube|2026-11-16', 30);
    const decisao = bloqueio.avaliar(1, 'youtube', SEG_15_00);
    expect(decisao).toMatchObject({ bloqueado: true, motivo: 'META' });
    expect(decisao.ate?.toISOString()).toBe('2026-11-17T03:00:00.000Z'); // 00:00 de terça
  });

  it('o uso de ontem não conta hoje', () => {
    const { consulta, bloqueio } = montar();
    consulta.minutos.set('youtube|2026-11-16', 30);
    const TER_00_00 = new Date('2026-11-17T03:00:00Z');
    expect(bloqueio.avaliar(1, 'youtube', TER_00_00).bloqueado).toBe(false);
  });

  it('app sem meta nunca bloqueia por META', () => {
    const { consulta, bloqueio } = montar();
    consulta.minutos.set('notion|2026-11-16', 600);
    expect(bloqueio.avaliar(1, 'notion', SEG_15_00)).toEqual({ bloqueado: false });
  });
});
