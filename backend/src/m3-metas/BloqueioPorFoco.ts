// M3 — RN11: durante o bloco de FOCO, os apps de DISTRACAO ficam bloqueados (motivo FOCO).
import { Bloqueador, DecisaoDeBloqueio } from '../comum/interfaces.js';
import { RepositorioDeFoco } from './RepositorioDeFoco.js';

export class BloqueioPorFoco implements Bloqueador {
  private readonly sessoes: RepositorioDeFoco;
  // Ids dos apps de distração; o main.ts lê do catálogo do M1 (o M3 não conhece Aplicativo).
  private readonly ehAppDeDistracao: (appId: string) => boolean;

  constructor(sessoes: RepositorioDeFoco, appsDeDistracao: string[] | ((appId: string) => boolean)) {
    this.sessoes = sessoes;
    this.ehAppDeDistracao =
      typeof appsDeDistracao === 'function'
        ? appsDeDistracao
        : (appId) => appsDeDistracao.includes(appId);
  }

  avaliar(usuarioId: number, appId: string, instante: Date): DecisaoDeBloqueio {
    if (!this.ehAppDeDistracao(appId)) {
      return { bloqueado: false }; // produtividade e essenciais seguem livres no foco
    }
    const sessao = this.sessoes.buscarAtiva(usuarioId);
    if (sessao === null || sessao.getEstado() !== 'FOCO') {
      return { bloqueado: false }; // na PAUSA o usuário pode descansar
    }
    const fim = sessao.fimPrevisto();
    // Bloqueia até o fim previsto do bloco; depois disso, mesmo sem concluir, libera.
    if (fim === null || instante >= fim) {
      return { bloqueado: false };
    }
    return { bloqueado: true, motivo: 'FOCO', ate: fim };
  }
}
