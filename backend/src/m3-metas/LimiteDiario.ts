// M3 — RN09: meta diária de minutos de um app; aviso em 80% e bloqueio em 100%.
import { ErroDeDominio } from '../comum/erros.js';

export type StatusDaMeta = 'OK' | 'AVISO' | 'ESTOURADO';

// RN09: a partir de 80% da meta o usuário recebe um aviso.
const PERCENTUAL_DE_AVISO = 80;

export class LimiteDiario {
  readonly usuarioId: number;
  readonly appId: string;
  readonly minutos: number;

  constructor(usuarioId: number, appId: string, minutos: number) {
    if (!Number.isInteger(minutos) || minutos <= 0) {
      throw new ErroDeDominio(
        'ENTRADA_INVALIDA',
        'A meta deve ser um número inteiro de minutos maior que zero.',
      );
    }
    this.usuarioId = usuarioId;
    this.appId = appId;
    this.minutos = minutos;
  }

  // OK abaixo de 80%; AVISO de 80% até antes de 100%; ESTOURADO a partir de 100%.
  status(minutosUsados: number): StatusDaMeta {
    if (minutosUsados >= this.minutos) {
      return 'ESTOURADO';
    }
    // Compara multiplicando por 100 para não depender de contas com vírgula (0,8 × 30).
    if (minutosUsados * 100 >= this.minutos * PERCENTUAL_DE_AVISO) {
      return 'AVISO';
    }
    return 'OK';
  }

  minutosRestantes(minutosUsados: number): number {
    return Math.max(0, this.minutos - minutosUsados);
  }
}
