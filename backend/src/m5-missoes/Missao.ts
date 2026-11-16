// M5 — RN18, D22: missão com alvo, progresso, prazo e recompensa (Template Method).
import { ErroDeDominio } from '../comum/erros.js';
import { Evento } from '../comum/eventos.js';

export type PeriodoDaMissao = 'DIARIA' | 'SEMANAL';
export type TipoDeMissao = 'MINUTOS_FOCO' | 'DIAS_SEM_ESTOURAR' | 'SEM_PAUSA_IGNORADA';
export type EstadoDaMissao = 'ATIVA' | 'CONCLUIDA' | 'EXPIRADA';

export interface RecompensaDaMissao {
  xp: number;
  moedas: number;
}

export interface DadosDaMissao {
  id: number; // 0 enquanto não foi gravada
  usuarioId: number;
  periodo: PeriodoDaMissao;
  tipo: TipoDeMissao;
  alvo: number;
  progresso: number;
  recompensa: RecompensaDaMissao;
  inicio: Date;
  fim: Date; // fim do prazo (exclusivo): 00:00 do dia seguinte ou da próxima segunda
  estado: EstadoDaMissao;
}

export abstract class Missao {
  readonly id: number;
  readonly usuarioId: number;
  readonly periodo: PeriodoDaMissao;
  readonly alvo: number;
  readonly recompensa: RecompensaDaMissao;
  readonly inicio: Date;
  readonly fim: Date;
  private progresso: number;
  private estado: EstadoDaMissao;

  constructor(dados: DadosDaMissao) {
    this.id = dados.id;
    this.usuarioId = dados.usuarioId;
    this.periodo = dados.periodo;
    this.alvo = dados.alvo;
    this.recompensa = dados.recompensa;
    this.inicio = dados.inicio;
    this.fim = dados.fim;
    this.progresso = dados.progresso;
    this.estado = dados.estado;
  }

  // ===================== MOLDE (Template Method) =====================
  // Os passos abaixo são iguais para todas as missões. O que muda de uma missão
  // para outra fica nos "ganchos" (mais abaixo), que as classes filhas preenchem.

  // RN18: soma o progresso do evento; ao chegar no alvo, conclui UMA vez e devolve a recompensa.
  registrar(evento: Evento): RecompensaDaMissao | null {
    if (this.estado !== 'ATIVA') {
      return null; // concluída ou expirada: não paga de novo
    }
    if (this.falhouCom(evento)) {
      this.estado = 'EXPIRADA';
      return null;
    }
    const avanco = this.progressoDe(evento); // gancho
    if (avanco <= 0) {
      return null;
    }
    this.progresso = Math.min(this.alvo, this.progresso + avanco);
    return this.progresso >= this.alvo ? this.concluir() : null;
  }

  // RN18: no fim do prazo a missão ativa expira sem pagar
  // (a não ser que o gancho diga que ela é cumprida justamente por chegar ao fim).
  expirar(agora: Date): RecompensaDaMissao | null {
    if (this.estado !== 'ATIVA' || agora < this.fim) {
      throw new ErroDeDominio('TRANSICAO_INVALIDA', 'Só missão ativa e vencida pode expirar.');
    }
    if (this.cumpridaAoFimDoPrazo()) {
      this.progresso = this.alvo;
      return this.concluir();
    }
    this.estado = 'EXPIRADA';
    return null;
  }

  // ======================== GANCHOS ========================
  // Cada filha preenche estes três métodos; o molde acima chama todos eles.

  // Quanto um evento faz a missão avançar (0 = o evento não é com ela).
  protected abstract progressoDe(evento: Evento): number;

  // Se o evento faz a missão falhar na hora.
  protected abstract falhouCom(evento: Evento): boolean;

  // Se a missão é cumprida justamente por chegar ao fim do prazo.
  protected abstract cumpridaAoFimDoPrazo(): boolean;

  abstract tipo(): TipoDeMissao;

  abstract titulo(): string;

  // ===========================================================

  getEstado(): EstadoDaMissao {
    return this.estado;
  }

  dados(): DadosDaMissao {
    return {
      id: this.id,
      usuarioId: this.usuarioId,
      periodo: this.periodo,
      tipo: this.tipo(),
      alvo: this.alvo,
      progresso: this.progresso,
      recompensa: this.recompensa,
      inicio: this.inicio,
      fim: this.fim,
      estado: this.estado,
    };
  }

  private concluir(): RecompensaDaMissao {
    this.estado = 'CONCLUIDA';
    return this.recompensa;
  }
}
