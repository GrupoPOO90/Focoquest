// M3 — RN09: define e remove metas diárias, mostra o uso de hoje e entrega os avisos de 80%.
import { diaLocal } from '../comum/datas.js';
import { ErroDeDominio } from '../comum/erros.js';
import { ConsultaDeUso, Relogio } from '../comum/interfaces.js';
import { LimiteDiario, StatusDaMeta } from './LimiteDiario.js';
import { RepositorioDeLimites } from './RepositorioDeLimites.js';

export interface SituacaoDaMeta {
  appId: string;
  minutos: number;
  minutosUsados: number;
  minutosRestantes: number;
  status: StatusDaMeta;
}

export class ServicoDeMetas {
  private readonly limites: RepositorioDeLimites;
  private readonly consultaDeUso: ConsultaDeUso;
  private readonly relogio: Relogio;
  // RN09: aviso uma vez por app por dia. Guarda, para o dia atual, as chaves 'usuario:app' já avisadas.
  // Fica só na memória: se o servidor reiniciar, o aviso pode sair de novo, o que não faz mal.
  private readonly avisados = new Map<string, Set<string>>();

  constructor(limites: RepositorioDeLimites, consultaDeUso: ConsultaDeUso, relogio: Relogio) {
    this.limites = limites;
    this.consultaDeUso = consultaDeUso;
    this.relogio = relogio;
  }

  listar(usuarioId: number): SituacaoDaMeta[] {
    const hoje = diaLocal(this.relogio.agora());
    return this.limites.listarDoUsuario(usuarioId).map((limite) => this.situacao(limite, hoje));
  }

  definir(usuarioId: number, appId: string, minutos: number): SituacaoDaMeta {
    const limite = new LimiteDiario(usuarioId, appId, minutos);
    this.limites.definir(limite);
    return this.situacao(limite, diaLocal(this.relogio.agora()));
  }

  definirVarios(usuarioId: number, apps: string[], minutos: number): SituacaoDaMeta[] {
    if (apps.length === 0 || new Set(apps).size !== apps.length) {
      throw new ErroDeDominio('ENTRADA_INVALIDA', 'Escolha pelo menos um app, sem repetições.');
    }
    if (apps.some((app) => this.limites.buscar(usuarioId, app) !== null)) {
      throw new ErroDeDominio('ENTRADA_INVALIDA', 'Um dos apps já possui limite diário.');
    }
    const limites = apps.map((app) => new LimiteDiario(usuarioId, app, minutos));
    this.limites.definirVarios(limites);
    const hoje = diaLocal(this.relogio.agora());
    return limites.map((limite) => this.situacao(limite, hoje));
  }

  remover(usuarioId: number, appId: string): void {
    if (this.limites.buscar(usuarioId, appId) === null) {
      throw new ErroDeDominio('NAO_ENCONTRADO', 'Este app não tem meta.');
    }
    this.limites.remover(usuarioId, appId);
  }

  // RN09: apps que passaram de 80% hoje e ainda não foram avisados. Cada um sai uma vez por dia.
  avisosPendentes(usuarioId: number): SituacaoDaMeta[] {
    const hoje = diaLocal(this.relogio.agora());
    const avisadosHoje = this.avisadosDoDia(hoje);
    const pendentes: SituacaoDaMeta[] = [];
    for (const limite of this.limites.listarDoUsuario(usuarioId)) {
      const situacao = this.situacao(limite, hoje);
      const chave = `${usuarioId}:${limite.appId}`;
      if (situacao.status !== 'OK' && !avisadosHoje.has(chave)) {
        avisadosHoje.add(chave);
        pendentes.push(situacao);
      }
    }
    return pendentes;
  }

  // Conjunto de avisos do dia; os dias anteriores são esquecidos.
  private avisadosDoDia(dia: string): Set<string> {
    let doDia = this.avisados.get(dia);
    if (doDia === undefined) {
      this.avisados.clear();
      doDia = new Set<string>();
      this.avisados.set(dia, doDia);
    }
    return doDia;
  }

  private situacao(limite: LimiteDiario, dia: string): SituacaoDaMeta {
    const usados = this.consultaDeUso.minutosNoDia(limite.usuarioId, limite.appId, dia);
    // O status usa o valor exato; para mostrar, usados arredonda para baixo e restantes para cima
    // (29,9 min usados aparecem como 29 usados e 1 restante, coerente com o status AVISO).
    return {
      appId: limite.appId,
      minutos: limite.minutos,
      minutosUsados: Math.floor(usados),
      minutosRestantes: Math.ceil(limite.minutosRestantes(usados)),
      status: limite.status(usados),
    };
  }
}
