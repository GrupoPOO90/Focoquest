// M3 — RN09: bloqueia o app que estourou a meta do dia (motivo META) até a meia-noite local.
import { diaLocal, inicioDoDia, somarDias } from '../comum/datas.js';
import { Bloqueador, ConsultaDeUso, DecisaoDeBloqueio } from '../comum/interfaces.js';
import { RepositorioDeLimites } from './RepositorioDeLimites.js';

// Mesmo contrato (Bloqueador) que o M2 usa: o BloqueadorComposto recebe esta regra sem mudar nada.
export class BloqueioPorLimite implements Bloqueador {
  private readonly limites: RepositorioDeLimites;
  private readonly consultaDeUso: ConsultaDeUso; // implementada pelo M1

  constructor(limites: RepositorioDeLimites, consultaDeUso: ConsultaDeUso) {
    this.limites = limites;
    this.consultaDeUso = consultaDeUso;
  }

  avaliar(usuarioId: number, appId: string, instante: Date): DecisaoDeBloqueio {
    const limite = this.limites.buscar(usuarioId, appId);
    if (limite === null) {
      return { bloqueado: false }; // app sem meta nunca bloqueia por META
    }
    const dia = diaLocal(instante);
    const usados = this.consultaDeUso.minutosNoDia(usuarioId, appId, dia);
    // Arredonda para cima: com 0,5 min sobrando, a tela mostra 1 e não 0.
    const minutosRestantes = Math.ceil(limite.minutosRestantes(usados));

    const status = limite.status(usados);
    if (status === 'ESTOURADO') {
      // RN09: bloqueado até 00:00; no dia seguinte o uso volta a zero.
      const ate = inicioDoDia(somarDias(dia, 1));
      return { bloqueado: true, motivo: 'META', ate, minutosRestantes };
    }
    if (status === 'AVISO') {
      return { bloqueado: false, aviso: true, minutosRestantes };
    }
    return { bloqueado: false, minutosRestantes };
  }
}
