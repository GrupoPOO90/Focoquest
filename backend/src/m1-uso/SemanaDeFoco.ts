// M1 — RN03: minutos de foco de uma semana (7 dias locais seguidos) e a variação contra outra.
import { diaLocal, somarDias } from '../comum/datas.js';

export interface FocoDoDia {
  dia: string; // 'YYYY-MM-DD' local
  minutos: number;
}

export class SemanaDeFoco {
  readonly primeiroDia: string;
  private readonly minutosPorDia: Map<string, number> = new Map();

  constructor(primeiroDia: string) {
    this.primeiroDia = primeiroDia;
    // RN03: os 7 dias sempre aparecem; dia sem dado = 0.
    for (let i = 0; i < 7; i++) {
      this.minutosPorDia.set(somarDias(primeiroDia, i), 0);
    }
  }

  // Soma um bloco de foco no dia local em que ele foi concluído.
  // Um instante fora da semana não muda nada.
  adicionar(concluidoEm: Date, minutos: number): void {
    const dia = diaLocal(concluidoEm);
    const atual = this.minutosPorDia.get(dia);
    if (atual !== undefined) {
      this.minutosPorDia.set(dia, atual + minutos);
    }
  }

  dias(): FocoDoDia[] {
    const resultado: FocoDoDia[] = [];
    for (const [dia, minutos] of this.minutosPorDia) {
      resultado.push({ dia, minutos });
    }
    return resultado;
  }

  total(): number {
    let soma = 0;
    for (const minutos of this.minutosPorDia.values()) {
      soma += minutos;
    }
    return soma;
  }

  // RN03: variação % contra a semana anterior, arredondada; sem base (anterior = 0) → null.
  variacaoContra(anterior: SemanaDeFoco): number | null {
    const base = anterior.total();
    if (base === 0) {
      return null;
    }
    return Math.round(((this.total() - base) / base) * 100);
  }
}
