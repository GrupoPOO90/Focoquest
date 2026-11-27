// M5 — RN18, D22: as três missões concretas (filhas de Missao) e a fábrica que escolhe a certa.
import { DiaCumprido, Evento, FocoConcluido, PausaIgnorada } from '../comum/eventos.js';
import { DadosDaMissao, Missao, TipoDeMissao } from './Missao.js';

// Soma os minutos de cada FocoConcluido. Ex.: "60 min de foco hoje".
export class MissaoDeFoco extends Missao {
  protected progressoDe(evento: Evento): number {
    return evento instanceof FocoConcluido ? evento.minutos : 0;
  }

  protected falhouCom(): boolean {
    return false;
  }

  protected cumpridaAoFimDoPrazo(): boolean {
    return false;
  }

  tipo(): TipoDeMissao {
    return 'MINUTOS_FOCO';
  }

  titulo(): string {
    return this.periodo === 'DIARIA'
      ? `${this.alvo} min de foco hoje`
      : `${this.alvo} min de foco na semana`;
  }
}

// RN10: conta os dias cumpridos (nenhuma meta estourada). Ex.: "Cumprir as metas em 4 dias".
export class MissaoSemEstourarMeta extends Missao {
  protected progressoDe(evento: Evento): number {
    return evento instanceof DiaCumprido ? 1 : 0;
  }

  protected falhouCom(): boolean {
    return false;
  }

  protected cumpridaAoFimDoPrazo(): boolean {
    return false;
  }

  tipo(): TipoDeMissao {
    return 'DIAS_SEM_ESTOURAR';
  }

  titulo(): string {
    return this.periodo === 'DIARIA'
      ? 'Não estourar nenhuma meta hoje'
      : `Não estourar nenhuma meta em ${this.alvo} dias da semana`;
  }
}

// Cumprida no fim do prazo se nenhuma pausa consciente foi ignorada; uma PausaIgnorada
// faz a missão falhar na hora.
export class MissaoSemPausaIgnorada extends Missao {
  protected progressoDe(): number {
    return 0;
  }

  protected falhouCom(evento: Evento): boolean {
    return evento instanceof PausaIgnorada;
  }

  protected cumpridaAoFimDoPrazo(): boolean {
    return true;
  }

  tipo(): TipoDeMissao {
    return 'SEM_PAUSA_IGNORADA';
  }

  titulo(): string {
    return this.periodo === 'DIARIA'
      ? 'Não ignorar nenhuma pausa consciente hoje'
      : 'Não ignorar nenhuma pausa consciente na semana';
  }
}

// Cria a filha certa pelo tipo (usado pelo repositório e pelo sorteio).
export function criarMissao(dados: DadosDaMissao): Missao {
  if (dados.tipo === 'MINUTOS_FOCO') {
    return new MissaoDeFoco(dados);
  }
  if (dados.tipo === 'DIAS_SEM_ESTOURAR') {
    return new MissaoSemEstourarMeta(dados);
  }
  return new MissaoSemPausaIgnorada(dados);
}
