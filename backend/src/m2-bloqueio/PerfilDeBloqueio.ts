// M2 — RN05, RN06: perfil de bloqueio agendado (ex.: Estudo, seg–sex 08:00–12:00) e suas pausas.
import { diaDaSemana, diaLocal, inicioDoDia } from '../comum/datas.js';
import { ErroDeDominio } from '../comum/erros.js';
import { JanelaHorario } from './JanelaHorario.js';
import { type RegrasWeb } from './RegrasWeb.js';

// D20: durações permitidas e limite de pausas por dia, por perfil.
export const DURACOES_DE_PAUSA = [5, 15, 30];
export const MAXIMO_DE_PAUSAS_POR_DIA = 3;

const MS_POR_MINUTO = 60 * 1000;

export interface Pausa {
  inicio: Date;
  fim: Date;
}

// Dados simples do perfil, para o repositório gravar e as rotas devolverem.
export interface DadosDoPerfil {
  id: number;
  nome: string;
  apps: string[];
  regrasWeb: RegrasWeb;
  diasDaSemana: number[];
  inicio: string;
  fim: string;
  ativo: boolean;
}

export class PerfilDeBloqueio {
  readonly id: number; // 0 enquanto o perfil ainda não foi gravado
  readonly usuarioId: number;
  private nome: string;
  private apps: string[];
  private regrasWeb: RegrasWeb;
  private diasDaSemana: number[]; // 0 = domingo ... 6 = sábado
  private janela: JanelaHorario;
  private ativo: boolean;
  private pausas: Pausa[];

  constructor(
    id: number,
    usuarioId: number,
    nome: string,
    apps: string[],
    diasDaSemana: number[],
    janela: JanelaHorario,
    ativo: boolean,
    pausas: Pausa[],
    regrasWeb: RegrasWeb = { sites: [], palavras: [] },
  ) {
    this.id = id;
    this.usuarioId = usuarioId;
    this.nome = validarNome(nome);
    this.apps = validarAlvos(apps, regrasWeb);
    this.regrasWeb = regrasWeb;
    this.diasDaSemana = validarDias(diasDaSemana);
    this.janela = janela;
    this.ativo = ativo;
    this.pausas = pausas;
  }

  editar(nome: string, apps: string[], diasDaSemana: number[], janela: JanelaHorario, regrasWeb = this.regrasWeb): void {
    const nomeValidado = validarNome(nome);
    const appsValidados = validarAlvos(apps, regrasWeb);
    const diasValidados = validarDias(diasDaSemana);
    this.nome = nomeValidado;
    this.apps = appsValidados;
    this.diasDaSemana = diasValidados;
    this.janela = janela;
    this.regrasWeb = regrasWeb;
  }

  definirAtivo(ativo: boolean): void {
    this.ativo = ativo;
  }

  // RN05: o perfil está no horário dele agora? A madrugada conta para o dia em que a janela começou.
  estaNoHorario(instante: Date): boolean {
    if (!this.ativo) {
      return false;
    }
    const dia = this.janela.diaDeInicio(instante);
    if (dia === null) {
      return false;
    }
    return this.diasDaSemana.includes(diaDaSemana(inicioDoDia(dia)));
  }

  // RN05 + RN06: bloqueia este app agora? (no horário, app na lista e sem pausa valendo)
  cobre(appId: string, instante: Date): boolean {
    if (!this.apps.includes(appId)) {
      return false;
    }
    return this.estaNoHorario(instante) && this.pausadoAte(instante) === null;
  }

  // Quando termina o bloqueio que vale no instante (fim da janela atual).
  fimDoBloqueio(instante: Date): Date | null {
    const dia = this.janela.diaDeInicio(instante);
    return dia === null ? null : this.janela.fimDaJanela(dia);
  }

  // RN06: pausa o bloqueio por 5, 15 ou 30 minutos, no máximo 3 vezes por dia.
  // Devolve a pausa criada para o repositório gravar.
  pausar(minutos: number, agora: Date): Pausa {
    if (!DURACOES_DE_PAUSA.includes(minutos)) {
      throw new ErroDeDominio('DURACAO_INVALIDA', 'A pausa deve ser de 5, 15 ou 30 minutos.');
    }
    if (!this.estaNoHorario(agora) || this.pausadoAte(agora) !== null) {
      throw new ErroDeDominio('PERFIL_INATIVO_AGORA', 'Este perfil não está bloqueando agora.');
    }
    if (this.pausasRestantesHoje(agora) === 0) {
      throw new ErroDeDominio('LIMITE_DE_PAUSAS', 'Você já usou as 3 pausas de hoje deste perfil.');
    }
    const pausa = { inicio: agora, fim: new Date(agora.getTime() + minutos * MS_POR_MINUTO) };
    this.pausas.push(pausa);
    return pausa;
  }

  // Fim da pausa que vale no instante, ou null se não houver.
  pausadoAte(instante: Date): Date | null {
    for (const pausa of this.pausas) {
      if (pausa.inicio <= instante && instante < pausa.fim) {
        return pausa.fim;
      }
    }
    return null;
  }

  // RN06: o contador é do dia local; zera às 00:00.
  pausasRestantesHoje(agora: Date): number {
    const hoje = diaLocal(agora);
    let usadas = 0;
    for (const pausa of this.pausas) {
      if (diaLocal(pausa.inicio) === hoje) {
        usadas++;
      }
    }
    return Math.max(0, MAXIMO_DE_PAUSAS_POR_DIA - usadas);
  }

  dados(): DadosDoPerfil {
    return {
      id: this.id,
      nome: this.nome,
      apps: [...this.apps],
      regrasWeb: { sites: [...this.regrasWeb.sites], palavras: [...this.regrasWeb.palavras] },
      diasDaSemana: [...this.diasDaSemana],
      inicio: this.janela.inicio,
      fim: this.janela.fim,
      ativo: this.ativo,
    };
  }
}

function validarNome(nome: string): string {
  const limpo = nome.trim();
  if (limpo === '') {
    throw new ErroDeDominio('ENTRADA_INVALIDA', 'O perfil precisa de um nome.');
  }
  return limpo;
}

function validarAlvos(apps: string[], regrasWeb: RegrasWeb): string[] {
  if (apps.length === 0 && regrasWeb.sites.length === 0 && regrasWeb.palavras.length === 0) {
    throw new ErroDeDominio('ENTRADA_INVALIDA', 'Escolha pelo menos um app, site ou palavra-chave para bloquear.');
  }
  return [...new Set(apps)];
}

function validarDias(dias: number[]): number[] {
  if (dias.length === 0) {
    throw new ErroDeDominio('ENTRADA_INVALIDA', 'Escolha pelo menos um dia da semana.');
  }
  for (const dia of dias) {
    if (!Number.isInteger(dia) || dia < 0 || dia > 6) {
      throw new ErroDeDominio(
        'ENTRADA_INVALIDA',
        'Dias da semana vão de 0 (domingo) a 6 (sábado).',
      );
    }
  }
  const semRepetidos = [...new Set(dias)];
  semRepetidos.sort((a, b) => a - b);
  return semRepetidos;
}
