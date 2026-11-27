// M5 — RN18: Template Method da Missao e as três missões concretas.
import { describe, expect, it } from 'vitest';
import { DiaCumprido, FocoConcluido, PausaIgnorada } from '../../src/comum/eventos.js';
import { DadosDaMissao, TipoDeMissao } from '../../src/m5-missoes/Missao.js';
import { criarMissao } from '../../src/m5-missoes/TiposDeMissao.js';

const INICIO = new Date('2026-11-18T03:00:00Z'); // quarta 00:00 local
const FIM = new Date('2026-11-19T03:00:00Z'); // quinta 00:00 local
const DURANTE = new Date('2026-11-18T13:00:00Z');

function missao(tipo: TipoDeMissao, alvo: number) {
  const dados: DadosDaMissao = {
    id: 1,
    usuarioId: 1,
    periodo: 'DIARIA',
    tipo,
    alvo,
    progresso: 0,
    recompensa: { xp: 30, moedas: 15 },
    inicio: INICIO,
    fim: FIM,
    estado: 'ATIVA',
  };
  return criarMissao(dados);
}

function foco(minutos: number): FocoConcluido {
  return new FocoConcluido(1, 9, minutos, DURANTE);
}

describe('RN18 — MissaoDeFoco', () => {
  it('"60 min de foco hoje" conclui com 60 min e paga uma vez só', () => {
    const m = missao('MINUTOS_FOCO', 60);
    expect(m.titulo()).toBe('60 min de foco hoje');
    expect(m.registrar(foco(25))).toBeNull();
    expect(m.registrar(foco(25))).toBeNull();
    expect(m.registrar(foco(25))).toEqual({ xp: 30, moedas: 15 });
    expect(m.dados()).toMatchObject({ progresso: 60, estado: 'CONCLUIDA' });
    expect(m.registrar(foco(25))).toBeNull(); // foco depois de concluída não paga de novo
  });

  it('ignora eventos que não são dela', () => {
    const m = missao('MINUTOS_FOCO', 60);
    expect(m.registrar(new DiaCumprido(1, '2026-11-18', 2))).toBeNull();
    expect(m.dados().progresso).toBe(0);
  });

  it('no fim do prazo expira sem pagar; antes do prazo é transição inválida', () => {
    const m = missao('MINUTOS_FOCO', 60);
    m.registrar(foco(25));
    expect(() => m.expirar(DURANTE)).toThrow(
      expect.objectContaining({ codigo: 'TRANSICAO_INVALIDA' }),
    );
    expect(m.expirar(FIM)).toBeNull();
    expect(m.getEstado()).toBe('EXPIRADA');
    expect(m.registrar(foco(60))).toBeNull();
  });
});

describe('RN18 — MissaoSemEstourarMeta', () => {
  it('conta um dia por DiaCumprido', () => {
    const m = missao('DIAS_SEM_ESTOURAR', 2);
    expect(m.registrar(new DiaCumprido(1, '2026-11-18', 1))).toBeNull();
    expect(m.registrar(new DiaCumprido(1, '2026-11-19', 2))).toEqual({ xp: 30, moedas: 15 });
  });
});

describe('RN18 — MissaoSemPausaIgnorada', () => {
  it('PausaIgnorada faz a missão expirar na hora, sem pagar', () => {
    const m = missao('SEM_PAUSA_IGNORADA', 1);
    expect(m.registrar(new PausaIgnorada(1, 'instagram', 3, DURANTE))).toBeNull();
    expect(m.getEstado()).toBe('EXPIRADA');
  });

  it('sem pausa ignorada, é cumprida no fim do prazo e paga', () => {
    const m = missao('SEM_PAUSA_IGNORADA', 1);
    m.registrar(foco(25)); // não muda nada
    expect(m.expirar(FIM)).toEqual({ xp: 30, moedas: 15 });
    expect(m.dados()).toMatchObject({ progresso: 1, estado: 'CONCLUIDA' });
  });
});
