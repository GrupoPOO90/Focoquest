// M3 — RN11: modos de foco Pomodoro (herança: cada modo só define seus números).
import { ErroDeDominio } from '../comum/erros.js';

export type CodigoDoModo = 'POMODORO_25' | 'POMODORO_50';

const MS_POR_MINUTO = 60 * 1000;

export abstract class ModoDeFoco {
  abstract readonly codigo: CodigoDoModo;
  abstract readonly nome: string;
  abstract readonly minutosDeFoco: number;
  abstract readonly minutosDePausa: number;

  // Comportamento comum a todos os modos, escrito uma vez só na classe mãe.
  fimDoFoco(inicio: Date): Date {
    return new Date(inicio.getTime() + this.minutosDeFoco * MS_POR_MINUTO);
  }

  fimDaPausa(inicioDaPausa: Date): Date {
    return new Date(inicioDaPausa.getTime() + this.minutosDePausa * MS_POR_MINUTO);
  }
}

export class Pomodoro25 extends ModoDeFoco {
  readonly codigo = 'POMODORO_25';
  readonly nome = 'Pomodoro 25/5';
  readonly minutosDeFoco = 25;
  readonly minutosDePausa = 5;
}

export class Pomodoro50 extends ModoDeFoco {
  readonly codigo = 'POMODORO_50';
  readonly nome = 'Pomodoro 50/10';
  readonly minutosDeFoco = 50;
  readonly minutosDePausa = 10;
}

// Monta o modo a partir do código guardado no banco ou enviado pela tela.
export function criarModo(codigo: string): ModoDeFoco {
  if (codigo === 'POMODORO_25') {
    return new Pomodoro25();
  }
  if (codigo === 'POMODORO_50') {
    return new Pomodoro50();
  }
  throw new ErroDeDominio(
    'MODO_INVALIDO',
    'Modo de foco inválido. Use POMODORO_25 ou POMODORO_50.',
  );
}
