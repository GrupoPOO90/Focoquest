// M1 — peças provisórias enquanto o M2 não existe.
// O P6 troca o BloqueadorProvisorio pelo bloqueador de verdade do M2,
// e o P7 troca o RegistroDeTentativasProvisorio pelo registro de tentativas do M2.
import { Bloqueador, DecisaoDeBloqueio, RegistroDeTentativas } from '../comum/interfaces.js';

// Nunca bloqueia nada.
export class BloqueadorProvisorio implements Bloqueador {
  avaliar(): DecisaoDeBloqueio {
    return { bloqueado: false };
  }
}

// Não grava nada; só devolve 1, 2, 3...
export class RegistroDeTentativasProvisorio implements RegistroDeTentativas {
  private ultimoId = 0;

  registrar(): number {
    this.ultimoId++;
    return this.ultimoId;
  }
}
