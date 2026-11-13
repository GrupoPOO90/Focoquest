// M2 — RN08: regra que decide quando o usuário pode "abrir mesmo assim" (padrão Strategy).
import { TentativaBloqueada } from './TentativaBloqueada.js';

// Strategy: a tentativa não sabe qual regra está valendo; ela só pergunta à política.
// Hoje a política é esperar 10 s (PausaConsciente), mas outra, como digitar uma frase ou
// resolver uma conta, poderia entrar no lugar sem mudar a TentativaBloqueada nem o serviço.
export interface PoliticaDeDesbloqueio {
  podeDesbloquear(tentativa: TentativaBloqueada, agora: Date): boolean;
  // Quantos segundos faltam para poder desbloquear (0 se já pode); a tela usa na contagem.
  segundosRestantes(tentativa: TentativaBloqueada, agora: Date): number;
}

// RN08: só libera 10 segundos depois da tentativa.
export class PausaConsciente implements PoliticaDeDesbloqueio {
  static readonly SEGUNDOS_DE_ESPERA = 10;

  podeDesbloquear(tentativa: TentativaBloqueada, agora: Date): boolean {
    return this.segundosRestantes(tentativa, agora) === 0;
  }

  segundosRestantes(tentativa: TentativaBloqueada, agora: Date): number {
    const passadosMs = agora.getTime() - tentativa.ocorridaEm.getTime();
    const faltamMs = PausaConsciente.SEGUNDOS_DE_ESPERA * 1000 - passadosMs;
    return Math.max(0, Math.ceil(faltamMs / 1000));
  }
}
