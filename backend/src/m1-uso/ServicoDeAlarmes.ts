// M1 — RN04, D23: sugere alarmes pelos horários de pico, cria, edita e dispara alarmes.
import { diaLocal, inicioDoDia, somarDias } from '../comum/datas.js';
import { ErroDeDominio } from '../comum/erros.js';
import { Relogio } from '../comum/interfaces.js';
import { Alarme, DadosDoAlarme } from './Alarme.js';
import { DetectorDeHorarioDePico, SugestaoDeAlarme } from './DetectorDeHorarioDePico.js';
import { RepositorioDeAlarmes } from './RepositorioDeAlarmes.js';
import { RepositorioDeApps } from './RepositorioDeApps.js';
import { RepositorioDeSessoesDeUso } from './RepositorioDeSessoesDeUso.js';

export interface MudancaDeAlarme {
  horario?: string;
  ativo?: boolean;
}

export class ServicoDeAlarmes {
  private readonly alarmes: RepositorioDeAlarmes;
  private readonly sessoes: RepositorioDeSessoesDeUso;
  private readonly apps: RepositorioDeApps;
  private readonly relogio: Relogio;

  constructor(
    alarmes: RepositorioDeAlarmes,
    sessoes: RepositorioDeSessoesDeUso,
    apps: RepositorioDeApps,
    relogio: Relogio,
  ) {
    this.alarmes = alarmes;
    this.sessoes = sessoes;
    this.apps = apps;
    this.relogio = relogio;
  }

  // RN04: sugestões dos últimos 7 dias, sem os apps que já têm alarme.
  sugestoes(usuarioId: number): SugestaoDeAlarme[] {
    const hoje = diaLocal(this.relogio.agora());
    const de = inicioDoDia(somarDias(hoje, -7));
    const ate = inicioDoDia(hoje);
    const aberturas = this.sessoes.listarDoUsuarioNoPeriodo(usuarioId, de, ate);
    const essenciais = this.apps
      .listar()
      .filter((app) => app.ehEssencial())
      .map((app) => app.id);
    const comAlarme = this.alarmes.listarDoUsuario(usuarioId).map((alarme) => alarme.appId);
    const detector = new DetectorDeHorarioDePico(essenciais);
    return detector
      .sugerir(aberturas, hoje)
      .filter((sugestao) => !comAlarme.includes(sugestao.appId));
  }

  listar(usuarioId: number): DadosDoAlarme[] {
    return this.alarmes.listarDoUsuario(usuarioId).map((alarme) => alarme.dados());
  }

  // RN04: um alarme por app (ALARME_EXISTENTE); essenciais não têm alarme.
  criar(usuarioId: number, appId: string, horario: string): DadosDoAlarme {
    const app = this.apps.buscar(appId);
    if (app === null) {
      throw new ErroDeDominio('NAO_ENCONTRADO', 'App não encontrado.');
    }
    if (app.ehEssencial()) {
      throw new ErroDeDominio('ENTRADA_INVALIDA', `${app.nome} é essencial e não recebe alarme.`);
    }
    const id = this.alarmes.inserir(Alarme.criar(usuarioId, appId, horario));
    return this.buscarDoUsuario(usuarioId, id).dados();
  }

  editar(usuarioId: number, id: number, mudanca: MudancaDeAlarme): DadosDoAlarme {
    const alarme = this.buscarDoUsuario(usuarioId, id);
    if (mudanca.horario !== undefined) {
      alarme.mudarHorario(mudanca.horario);
    }
    if (mudanca.ativo !== undefined) {
      alarme.definirAtivo(mudanca.ativo);
    }
    this.alarmes.salvar(alarme);
    return alarme.dados();
  }

  remover(usuarioId: number, id: number): void {
    this.buscarDoUsuario(usuarioId, id);
    this.alarmes.remover(id);
  }

  // D23: alarmes que devem tocar agora; o disparo já fica registrado, então cada um sai uma vez por dia.
  pendentes(usuarioId: number): DadosDoAlarme[] {
    const agora = this.relogio.agora();
    const tocando: DadosDoAlarme[] = [];
    for (const alarme of this.alarmes.listarDoUsuario(usuarioId)) {
      if (alarme.deveTocar(agora)) {
        alarme.registrarDisparo(agora);
        this.alarmes.salvar(alarme);
        tocando.push(alarme.dados());
      }
    }
    return tocando;
  }

  private buscarDoUsuario(usuarioId: number, id: number): Alarme {
    const alarme = this.alarmes.buscarPorId(id);
    if (alarme === null || alarme.usuarioId !== usuarioId) {
      throw new ErroDeDominio('NAO_ENCONTRADO', 'Alarme não encontrado.');
    }
    return alarme;
  }
}
