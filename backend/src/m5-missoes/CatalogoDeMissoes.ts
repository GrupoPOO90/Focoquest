// M5 — RN18, RN19, D22: modelos de missão que podem ser sorteados, com limites e recompensas.
import { LimitesDoAlvo } from './CalculadoraDeDificuldade.js';
import { PeriodoDaMissao, RecompensaDaMissao, TipoDeMissao } from './Missao.js';

export interface ModeloDeMissao extends LimitesDoAlvo {
  periodo: PeriodoDaMissao;
  tipo: TipoDeMissao;
}

// Missões de sim/não (alvo sempre 1) têm mínimo = máximo = 1.
export const MODELOS_DIARIOS: ModeloDeMissao[] = [
  { periodo: 'DIARIA', tipo: 'MINUTOS_FOCO', minimo: 25, maximo: 180, passo: 5 },
  { periodo: 'DIARIA', tipo: 'DIAS_SEM_ESTOURAR', minimo: 1, maximo: 1, passo: 1 },
  { periodo: 'DIARIA', tipo: 'SEM_PAUSA_IGNORADA', minimo: 1, maximo: 1, passo: 1 },
];

export const MODELOS_SEMANAIS: ModeloDeMissao[] = [
  { periodo: 'SEMANAL', tipo: 'MINUTOS_FOCO', minimo: 120, maximo: 900, passo: 5 },
  { periodo: 'SEMANAL', tipo: 'DIAS_SEM_ESTOURAR', minimo: 2, maximo: 7, passo: 1 },
  { periodo: 'SEMANAL', tipo: 'SEM_PAUSA_IGNORADA', minimo: 1, maximo: 1, passo: 1 },
];

// Faixas de recompensa (D22): diárias 20–40 XP e 10–20 moedas; semanais 80–120 XP e 40–60.
const RECOMPENSAS = {
  DIARIA: { xpMin: 20, xpMax: 40, moedasMin: 10, moedasMax: 20 },
  SEMANAL: { xpMin: 80, xpMax: 120, moedasMin: 40, moedasMax: 60 },
};

// Proporcional ao alvo: o mínimo do tipo paga o menor valor, o máximo paga o maior.
// Missões de sim/não (mínimo = máximo) pagam o valor do meio.
export function recompensaPara(modelo: ModeloDeMissao, alvo: number): RecompensaDaMissao {
  const faixa = RECOMPENSAS[modelo.periodo];
  let posicao = 0.5;
  if (modelo.maximo > modelo.minimo) {
    posicao = (alvo - modelo.minimo) / (modelo.maximo - modelo.minimo);
  }
  return {
    xp: Math.round(faixa.xpMin + (faixa.xpMax - faixa.xpMin) * posicao),
    moedas: Math.round(faixa.moedasMin + (faixa.moedasMax - faixa.moedasMin) * posicao),
  };
}

// Sorteia "quantidade" modelos diferentes, usando a função de número aleatório recebida
// (nos testes ela é fixa, para o resultado ser previsível).
export function sortearModelos(
  modelos: ModeloDeMissao[],
  quantidade: number,
  aleatorio: () => number,
): ModeloDeMissao[] {
  const restantes = modelos.slice();
  const escolhidos: ModeloDeMissao[] = [];
  while (escolhidos.length < quantidade && restantes.length > 0) {
    const indice = Math.floor(aleatorio() * restantes.length);
    escolhidos.push(restantes[indice]);
    restantes.splice(indice, 1);
  }
  return escolhidos;
}
