import { diaLocal, inicioDoDia, somarDias } from '../comum/datas.js';
import { Bloqueador, DecisaoDeBloqueio } from '../comum/interfaces.js';
import { RepositorioDeSessoesDeUso } from './RepositorioDeSessoesDeUso.js';

// Limita novas sessões; consultar novamente uma sessão aberta não conta como abertura.
export class BloqueioPorQuantidade implements Bloqueador {
  constructor(private readonly sessoes: RepositorioDeSessoesDeUso) {}

  avaliar(usuarioId: number, appId: string, instante: Date): DecisaoDeBloqueio {
    if (this.sessoes.buscarAberta(usuarioId)?.appId === appId) {
      return { bloqueado: false };
    }
    const hoje = diaLocal(instante);
    const limite = this.sessoes
      .limitesDeAberturas(usuarioId, inicioDoDia(hoje), inicioDoDia(somarDias(hoje, 1)))
      .find((item) => item.appId === appId);
    return limite && limite.abertas >= limite.quantidade
      ? { bloqueado: true, motivo: 'CONTAGEM' }
      : { bloqueado: false };
  }
}
