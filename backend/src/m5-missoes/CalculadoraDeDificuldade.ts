// M5 — RN19, D22: dificuldade adaptativa (Strategy: o ServicoDeMissoes recebe a calculadora
// pelo construtor e poderia receber outra, por exemplo uma de alvos fixos).

// Limites de alvo de um modelo de missão; passo = de quanto em quanto o alvo é arredondado.
export interface LimitesDoAlvo {
  minimo: number;
  maximo: number;
  passo: number;
}

export interface CalculadoraDeDificuldade {
  // media: média do usuário nos últimos 7 dias; taxa: fração das missões da semana anterior
  // que foram concluídas (0 a 1), ou null se não houve missões.
  calcularAlvo(limites: LimitesDoAlvo, media: number, taxa: number | null): number;
}

export class DificuldadeAdaptativa implements CalculadoraDeDificuldade {
  // RN19: 1,1 com 70% ou mais; 0,9 com menos de 40%; 1,0 no meio (ou sem missões antes).
  fator(taxa: number | null): number {
    if (taxa === null) {
      return 1.0;
    }
    if (taxa >= 0.7) {
      return 1.1;
    }
    return taxa < 0.4 ? 0.9 : 1.0;
  }

  // RN19: média × fator, arredondado ao passo e preso entre o mínimo e o máximo do tipo.
  calcularAlvo(limites: LimitesDoAlvo, media: number, taxa: number | null): number {
    const bruto = media * this.fator(taxa);
    const arredondado = Math.round(bruto / limites.passo) * limites.passo;
    return Math.min(limites.maximo, Math.max(limites.minimo, arredondado));
  }
}
