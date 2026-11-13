// M1 — peça provisória enquanto a pausa consciente do M2 não existe.
// O P6 já trocou o bloqueador provisório pelo BloqueadorComposto do M2;
// o P7 troca este registro de tentativas pelo de verdade do M2.
import { RegistroDeTentativas } from '../comum/interfaces.js';

// Não grava nada; só devolve 1, 2, 3...
export class RegistroDeTentativasProvisorio implements RegistroDeTentativas {
  private ultimoId = 0;

  registrar(): number {
    this.ultimoId++;
    return this.ultimoId;
  }
}
