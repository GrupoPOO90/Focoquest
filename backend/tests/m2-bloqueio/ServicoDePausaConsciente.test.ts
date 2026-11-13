// M2 — RN08: serviço de pausa consciente com banco, barramento e BloqueioComLiberacao.
import { describe, expect, it } from 'vitest';
import { BarramentoDeEventos, PausaIgnorada } from '../../src/comum/eventos.js';
import { Bloqueador, DecisaoDeBloqueio } from '../../src/comum/interfaces.js';
import { RelogioFalso } from '../../src/comum/relogio.js';
import { BloqueioComLiberacao } from '../../src/m2-bloqueio/BloqueioComLiberacao.js';
import { PausaConsciente } from '../../src/m2-bloqueio/PoliticaDeDesbloqueio.js';
import { RepositorioDeTentativas } from '../../src/m2-bloqueio/RepositorioDeTentativas.js';
import { ServicoDePausaConsciente } from '../../src/m2-bloqueio/ServicoDePausaConsciente.js';
import { criarBancoDeTeste } from '../apoio/banco.js';

class SempreBloqueia implements Bloqueador {
  avaliar(): DecisaoDeBloqueio {
    return { bloqueado: true, motivo: 'AGENDA' };
  }
}

function montar() {
  const relogio = new RelogioFalso('2026-11-16T12:00:00Z');
  const barramento = new BarramentoDeEventos();
  const publicados: PausaIgnorada[] = [];
  barramento.assinar('PausaIgnorada', (evento) => {
    if (evento instanceof PausaIgnorada) {
      publicados.push(evento);
    }
  });
  const repositorio = new RepositorioDeTentativas(criarBancoDeTeste());
  const servico = new ServicoDePausaConsciente(
    repositorio,
    relogio,
    barramento,
    new PausaConsciente(),
  );
  const bloqueador = new BloqueioComLiberacao(new SempreBloqueia(), repositorio);
  return { relogio, publicados, servico, bloqueador };
}

describe('RN08 — ServicoDePausaConsciente', () => {
  it('com 9 s recusa e não publica nada', () => {
    const { relogio, publicados, servico } = montar();
    const id = servico.registrar(1, 'instagram', 'AGENDA');
    relogio.avancarSegundos(9);
    expect(() => servico.ignorar(1, id)).toThrow(
      expect.objectContaining({ codigo: 'PAUSA_INCOMPLETA' }),
    );
    expect(publicados).toHaveLength(0);
  });

  it('com 10 s libera por 5 min e publica PausaIgnorada uma única vez', () => {
    const { relogio, publicados, servico } = montar();
    const id = servico.registrar(1, 'instagram', 'AGENDA');
    relogio.avancarSegundos(10);
    const { liberadoAte } = servico.ignorar(1, id);
    expect(liberadoAte.toISOString()).toBe('2026-11-16T12:05:10.000Z');
    expect(() => servico.ignorar(1, id)).toThrow(
      expect.objectContaining({ codigo: 'TENTATIVA_JA_USADA' }),
    );
    expect(publicados).toHaveLength(1);
    expect(publicados[0]).toMatchObject({ usuarioId: 1, appId: 'instagram', tentativaId: id });
  });

  it('consultar mostra app, motivo e segundos que faltam', () => {
    const { relogio, servico } = montar();
    const id = servico.registrar(1, 'tiktok', 'FOCO');
    relogio.avancarSegundos(3);
    expect(servico.consultar(1, id)).toMatchObject({
      appId: 'tiktok',
      motivo: 'FOCO',
      segundosRestantes: 7,
    });
  });

  it('tentativa de outro usuário ou inexistente → NAO_ENCONTRADO', () => {
    const { servico } = montar();
    expect(() => servico.consultar(1, 99)).toThrow(
      expect.objectContaining({ codigo: 'NAO_ENCONTRADO' }),
    );
  });
});

describe('RN08 — BloqueioComLiberacao', () => {
  it('libera só o app ignorado e só até os 5 minutos', () => {
    const { relogio, servico, bloqueador } = montar();
    const id = servico.registrar(1, 'instagram', 'AGENDA');
    relogio.avancarSegundos(10);
    servico.ignorar(1, id);

    expect(bloqueador.avaliar(1, 'instagram', relogio.agora()).bloqueado).toBe(false);
    expect(bloqueador.avaliar(1, 'tiktok', relogio.agora()).bloqueado).toBe(true);
    relogio.avancarSegundos(5 * 60 - 1);
    expect(bloqueador.avaliar(1, 'instagram', relogio.agora()).bloqueado).toBe(false);
    relogio.avancarSegundos(1);
    expect(bloqueador.avaliar(1, 'instagram', relogio.agora()).bloqueado).toBe(true);
  });
});
