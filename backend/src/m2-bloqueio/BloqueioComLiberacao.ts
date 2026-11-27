// M2 — RN08: depois de ignorar a pausa consciente, o app fica liberado por 5 minutos.
import { Bloqueador, DecisaoDeBloqueio } from '../comum/interfaces.js';
import { RepositorioDeTentativas } from './RepositorioDeTentativas.js';

// Envolve outro Bloqueador (o composto). Se o app tiver uma liberação valendo, nem pergunta
// às outras regras; senão repassa a pergunta. Para o M1 continua sendo só um Bloqueador.
export class BloqueioComLiberacao implements Bloqueador {
  private readonly interno: Bloqueador;
  private readonly tentativas: RepositorioDeTentativas;

  constructor(interno: Bloqueador, tentativas: RepositorioDeTentativas) {
    this.interno = interno;
    this.tentativas = tentativas;
  }

  avaliar(usuarioId: number, appId: string, instante: Date): DecisaoDeBloqueio {
    if (this.tentativas.temLiberacaoValida(usuarioId, appId, instante)) {
      return { bloqueado: false };
    }
    return this.interno.avaliar(usuarioId, appId, instante);
  }
}
