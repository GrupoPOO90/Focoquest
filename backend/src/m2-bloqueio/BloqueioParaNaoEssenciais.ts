import { Bloqueador, DecisaoDeBloqueio } from '../comum/interfaces.js';

// Agenda e foco não restringem apps essenciais; outras regras podem restringi-los.
export class BloqueioParaNaoEssenciais implements Bloqueador {
  constructor(private readonly interno: Bloqueador, private readonly essenciais: string[]) {}

  avaliar(usuarioId: number, appId: string, instante: Date): DecisaoDeBloqueio {
    return this.essenciais.includes(appId)
      ? { bloqueado: false }
      : this.interno.avaliar(usuarioId, appId, instante);
  }
}
