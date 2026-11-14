// M3 — RN10: dias seguidos cumprindo as metas, calculados a partir da lista de dias cumpridos.
import { somarDias } from '../comum/datas.js';

// Objeto de valor: recebe os dados prontos, só calcula e nunca muda depois de criado.
export class Streak {
  private readonly dias: ReadonlySet<string>;
  private readonly hoje: string;

  constructor(diasCumpridos: string[], hoje: string) {
    this.dias = new Set(diasCumpridos);
    this.hoje = hoje;
  }

  // RN10: dias seguidos terminando ontem, mais hoje se já estiver cumprido.
  // Hoje ainda está em andamento, por isso nunca quebra a streak.
  atual(): number {
    let dia = this.dias.has(this.hoje) ? this.hoje : somarDias(this.hoje, -1);
    let total = 0;
    while (this.dias.has(dia)) {
      total++;
      dia = somarDias(dia, -1);
    }
    return total;
  }

  // Maior sequência de dias seguidos em toda a história.
  melhor(): number {
    const ordenados = [...this.dias].sort();
    let melhor = 0;
    let sequencia = 0;
    let anterior: string | null = null;
    for (const dia of ordenados) {
      const continua = anterior !== null && somarDias(anterior, 1) === dia;
      sequencia = continua ? sequencia + 1 : 1;
      melhor = Math.max(melhor, sequencia);
      anterior = dia;
    }
    return melhor;
  }
}
