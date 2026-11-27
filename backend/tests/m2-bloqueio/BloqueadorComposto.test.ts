// M2 — RN07: decisão de bloqueio com vários bloqueadores (Composite).
import { describe, expect, it } from 'vitest';
import { Bloqueador, DecisaoDeBloqueio } from '../../src/comum/interfaces.js';
import { BloqueadorComposto } from '../../src/m2-bloqueio/BloqueadorComposto.js';

// Bloqueador de teste que sempre devolve a mesma decisão.
class BloqueadorFixo implements Bloqueador {
  private readonly decisao: DecisaoDeBloqueio;
  constructor(decisao: DecisaoDeBloqueio) {
    this.decisao = decisao;
  }
  avaliar(): DecisaoDeBloqueio {
    return this.decisao;
  }
}

const AGORA = new Date('2026-11-16T12:00:00Z');
const ESSENCIAIS = ['telefone', 'mensagens'];
const META = new BloqueadorFixo({ bloqueado: true, motivo: 'META' });
const AGENDA = new BloqueadorFixo({
  bloqueado: true,
  motivo: 'AGENDA',
  ate: new Date('2026-11-16T15:00:00Z'),
});
const FOCO = new BloqueadorFixo({ bloqueado: true, motivo: 'FOCO' });
const LIVRE = new BloqueadorFixo({ bloqueado: false });

describe('RN07 — BloqueadorComposto', () => {
  it('app em perfil ativo e com meta estourada → motivo AGENDA', () => {
    const composto = new BloqueadorComposto([META, AGENDA], ESSENCIAIS);
    const decisao = composto.avaliar(1, 'instagram', AGORA);
    expect(decisao.bloqueado).toBe(true);
    expect(decisao.motivo).toBe('AGENDA');
    expect(decisao.ate?.toISOString()).toBe('2026-11-16T15:00:00.000Z');
  });

  it('foco vence agenda e meta, em qualquer ordem', () => {
    expect(
      new BloqueadorComposto([META, AGENDA, FOCO], ESSENCIAIS).avaliar(1, 'x', AGORA).motivo,
    ).toBe('FOCO');
    expect(
      new BloqueadorComposto([FOCO, META, AGENDA], ESSENCIAIS).avaliar(1, 'x', AGORA).motivo,
    ).toBe('FOCO');
  });

  it('basta um bloquear para o app ficar bloqueado', () => {
    expect(
      new BloqueadorComposto([LIVRE, META, LIVRE], ESSENCIAIS).avaliar(1, 'x', AGORA),
    ).toMatchObject({
      bloqueado: true,
      motivo: 'META',
    });
    expect(
      new BloqueadorComposto([LIVRE, LIVRE], ESSENCIAIS).avaliar(1, 'x', AGORA).bloqueado,
    ).toBe(false);
  });

  it('app essencial nunca é bloqueado', () => {
    const composto = new BloqueadorComposto([FOCO, AGENDA, META], ESSENCIAIS);
    expect(composto.avaliar(1, 'telefone', AGORA).bloqueado).toBe(false);
  });

  it('repassa aviso e minutosRestantes mesmo sem bloquear', () => {
    const aviso = new BloqueadorFixo({ bloqueado: false, aviso: true, minutosRestantes: 6 });
    expect(new BloqueadorComposto([LIVRE, aviso], ESSENCIAIS).avaliar(1, 'x', AGORA)).toMatchObject(
      {
        bloqueado: false,
        aviso: true,
        minutosRestantes: 6,
      },
    );
  });

  it('adicionar pluga um bloqueador novo sem mudar os outros', () => {
    const composto = new BloqueadorComposto([LIVRE], ESSENCIAIS);
    expect(composto.avaliar(1, 'x', AGORA).bloqueado).toBe(false);
    composto.adicionar(META);
    expect(composto.avaliar(1, 'x', AGORA).motivo).toBe('META');
  });
});
