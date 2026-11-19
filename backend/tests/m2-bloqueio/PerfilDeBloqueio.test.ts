// M2 — RN05, RN06: perfil de bloqueio e pausa temporária.
import { describe, expect, it } from 'vitest';
import { JanelaHorario } from '../../src/m2-bloqueio/JanelaHorario.js';
import { PerfilDeBloqueio } from '../../src/m2-bloqueio/PerfilDeBloqueio.js';

const SEGUNDA = 1;
const MS_POR_MINUTO = 60 * 1000;

function perfil(dias: number[], inicio: string, fim: string, ativo = true): PerfilDeBloqueio {
  return new PerfilDeBloqueio(
    1,
    1,
    'Teste',
    ['instagram'],
    dias,
    new JanelaHorario(inicio, fim),
    ativo,
    [],
  );
}

function maisMinutos(instante: Date, minutos: number): Date {
  return new Date(instante.getTime() + minutos * MS_POR_MINUTO);
}

describe('RN05 — PerfilDeBloqueio.cobre', () => {
  const SEG_02_00 = new Date('2026-11-16T05:00:00Z');
  const TER_02_00 = new Date('2026-11-17T05:00:00Z');

  it('perfil de segunda 23:00–07:00 bloqueia terça às 02:00', () => {
    expect(perfil([SEGUNDA], '23:00', '07:00').cobre('instagram', TER_02_00)).toBe(true);
  });

  it('perfil só de segunda não bloqueia segunda às 02:00 (essa madrugada é de domingo)', () => {
    expect(perfil([SEGUNDA], '23:00', '07:00').cobre('instagram', SEG_02_00)).toBe(false);
  });

  it('perfil inativo nunca bloqueia', () => {
    expect(
      perfil([0, 1, 2, 3, 4, 5, 6], '23:00', '07:00', false).cobre('instagram', TER_02_00),
    ).toBe(false);
  });

  it('app fora da lista não é bloqueado', () => {
    expect(perfil([SEGUNDA], '23:00', '07:00').cobre('notion', TER_02_00)).toBe(false);
  });
});

describe('RN06 — PerfilDeBloqueio.pausar', () => {
  const SEG_09_00 = new Date('2026-11-16T12:00:00Z'); // dentro de 08:00–12:00

  it('a pausa libera e volta a bloquear no minuto exato', () => {
    const estudo = perfil([SEGUNDA], '08:00', '12:00');
    const pausa = estudo.pausar(15, SEG_09_00);
    expect(pausa.fim.toISOString()).toBe(maisMinutos(SEG_09_00, 15).toISOString());
    expect(estudo.cobre('instagram', SEG_09_00)).toBe(false);
    expect(estudo.cobre('instagram', maisMinutos(SEG_09_00, 14))).toBe(false);
    expect(estudo.cobre('instagram', maisMinutos(SEG_09_00, 15))).toBe(true);
  });

  it('a 4ª pausa do dia é recusada', () => {
    const estudo = perfil([SEGUNDA], '08:00', '12:00');
    estudo.pausar(5, SEG_09_00);
    estudo.pausar(5, maisMinutos(SEG_09_00, 10));
    estudo.pausar(5, maisMinutos(SEG_09_00, 20));
    expect(estudo.pausasRestantesHoje(maisMinutos(SEG_09_00, 30))).toBe(0);
    expect(() => estudo.pausar(5, maisMinutos(SEG_09_00, 30))).toThrow(
      expect.objectContaining({ codigo: 'LIMITE_DE_PAUSAS' }),
    );
  });

  it('o contador zera no dia seguinte', () => {
    const estudo = perfil([1, 2], '08:00', '12:00');
    estudo.pausar(5, SEG_09_00);
    estudo.pausar(5, maisMinutos(SEG_09_00, 10));
    estudo.pausar(5, maisMinutos(SEG_09_00, 20));
    const TER_09_00 = maisMinutos(SEG_09_00, 24 * 60);
    expect(estudo.pausasRestantesHoje(TER_09_00)).toBe(3);
    expect(() => estudo.pausar(5, TER_09_00)).not.toThrow();
  });

  it('duração diferente de 5, 15 ou 30 é recusada', () => {
    const estudo = perfil([SEGUNDA], '08:00', '12:00');
    expect(() => estudo.pausar(10, SEG_09_00)).toThrow(
      expect.objectContaining({ codigo: 'DURACAO_INVALIDA' }),
    );
  });

  it('não pausa um perfil que não está bloqueando agora', () => {
    const estudo = perfil([SEGUNDA], '08:00', '12:00');
    const SEG_13_00 = maisMinutos(SEG_09_00, 4 * 60);
    expect(() => estudo.pausar(5, SEG_13_00)).toThrow(
      expect.objectContaining({ codigo: 'PERFIL_INATIVO_AGORA' }),
    );
  });
});

describe('RN05 — PerfilDeBloqueio valida os dados', () => {
  function criar(nome: string, apps: string[], dias: number[]): PerfilDeBloqueio {
    return new PerfilDeBloqueio(
      0,
      1,
      nome,
      apps,
      dias,
      new JanelaHorario('08:00', '12:00'),
      true,
      [],
    );
  }

  it('recusa nome vazio, perfil sem apps e perfil sem dias', () => {
    const invalida = expect.objectContaining({ codigo: 'ENTRADA_INVALIDA' });
    expect(() => criar('   ', ['instagram'], [1])).toThrow(invalida);
    expect(() => criar('Estudo', [], [1])).toThrow(invalida);
    expect(() => criar('Estudo', ['instagram'], [])).toThrow(invalida);
  });

  it('recusa dia da semana fora de 0 (domingo) a 6 (sábado)', () => {
    const invalida = expect.objectContaining({ codigo: 'ENTRADA_INVALIDA' });
    expect(() => criar('Estudo', ['instagram'], [7])).toThrow(invalida);
    expect(() => criar('Estudo', ['instagram'], [-1])).toThrow(invalida);
    expect(() => criar('Estudo', ['instagram'], [1.5])).toThrow(invalida);
  });

  it('tira espaços do nome, apps e dias repetidos, e ordena os dias', () => {
    const dados = criar('  Estudo ', ['instagram', 'instagram', 'x'], [5, 1, 1]).dados();
    expect(dados.nome).toBe('Estudo');
    expect(dados.apps).toEqual(['instagram', 'x']);
    expect(dados.diasDaSemana).toEqual([1, 5]);
  });
});
