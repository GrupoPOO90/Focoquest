// M2 — RN05, RN06: bloqueia os apps dos perfis que estão no horário agora (motivo AGENDA).
import { Bloqueador, DecisaoDeBloqueio } from '../comum/interfaces.js';
import { RepositorioDePerfis } from './RepositorioDePerfis.js';

export class BloqueioPorAgenda implements Bloqueador {
  private readonly perfis: RepositorioDePerfis;

  constructor(perfis: RepositorioDePerfis) {
    this.perfis = perfis;
  }

  avaliar(usuarioId: number, appId: string, instante: Date): DecisaoDeBloqueio {
    // Se dois perfis cobrirem o app ao mesmo tempo, vale o que termina mais tarde.
    let ate: Date | null = null;
    for (const perfil of this.perfis.listarDoUsuario(usuarioId)) {
      if (!perfil.cobre(appId, instante)) {
        continue;
      }
      const fim = perfil.fimDoBloqueio(instante);
      if (fim !== null && (ate === null || fim > ate)) {
        ate = fim;
      }
    }
    if (ate === null) {
      return { bloqueado: false };
    }
    return { bloqueado: true, motivo: 'AGENDA', ate };
  }
}
