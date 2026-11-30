// M2 — RN05, RN06: cria, edita, liga/desliga, remove e pausa perfis de bloqueio.
import { ErroDeDominio } from '../comum/erros.js';
import { Relogio } from '../comum/interfaces.js';
import { JanelaHorario } from './JanelaHorario.js';
import { DadosDoPerfil, PerfilDeBloqueio } from './PerfilDeBloqueio.js';
import type { RegrasWeb } from './RegrasWeb.js';
import { RepositorioDePerfis } from './RepositorioDePerfis.js';

// O que a tela manda para criar ou editar um perfil.
export interface EntradaDePerfil {
  nome: string;
  apps: string[];
  regrasWeb?: RegrasWeb;
  diasDaSemana: number[];
  inicio: string; // 'HH:MM'
  fim: string; // 'HH:MM'
}

// O perfil com a situação dele agora, para a tela Bloqueios.
export interface SituacaoDoPerfil extends DadosDoPerfil {
  bloqueandoAgora: boolean;
  pausadoAte: Date | null;
  pausasRestantesHoje: number;
}

export class ServicoDePerfis {
  private readonly perfis: RepositorioDePerfis;
  private readonly relogio: Relogio;

  constructor(perfis: RepositorioDePerfis, relogio: Relogio) {
    this.perfis = perfis;
    this.relogio = relogio;
  }

  listar(usuarioId: number): SituacaoDoPerfil[] {
    return this.perfis.listarDoUsuario(usuarioId).map((perfil) => this.situacao(perfil));
  }

  criar(usuarioId: number, entrada: EntradaDePerfil): SituacaoDoPerfil {
    const janela = new JanelaHorario(entrada.inicio, entrada.fim);
    const novo = new PerfilDeBloqueio(
      0,
      usuarioId,
      entrada.nome,
      entrada.apps,
      entrada.diasDaSemana,
      janela,
      true,
      [],
      entrada.regrasWeb,
    );
    const id = this.perfis.inserir(novo);
    return this.situacao(this.buscarDoUsuario(usuarioId, id));
  }

  editar(usuarioId: number, id: number, entrada: EntradaDePerfil): SituacaoDoPerfil {
    const perfil = this.buscarDoUsuario(usuarioId, id);
    perfil.editar(
      entrada.nome,
      entrada.apps,
      entrada.diasDaSemana,
      new JanelaHorario(entrada.inicio, entrada.fim),
      entrada.regrasWeb,
    );
    this.perfis.salvar(perfil);
    return this.situacao(perfil);
  }

  definirAtivo(usuarioId: number, id: number, ativo: boolean): SituacaoDoPerfil {
    const perfil = this.buscarDoUsuario(usuarioId, id);
    perfil.definirAtivo(ativo);
    this.perfis.salvar(perfil);
    return this.situacao(perfil);
  }

  remover(usuarioId: number, id: number): void {
    this.buscarDoUsuario(usuarioId, id);
    this.perfis.remover(id);
  }

  // RN06: devolve até quando o bloqueio fica pausado.
  pausar(usuarioId: number, id: number, minutos: number): { ate: Date } {
    const perfil = this.buscarDoUsuario(usuarioId, id);
    const pausa = perfil.pausar(minutos, this.relogio.agora());
    this.perfis.adicionarPausa(perfil.id, pausa);
    return { ate: pausa.fim };
  }

  private buscarDoUsuario(usuarioId: number, id: number): PerfilDeBloqueio {
    const perfil = this.perfis.buscarPorId(id);
    if (perfil === null || perfil.usuarioId !== usuarioId) {
      throw new ErroDeDominio('NAO_ENCONTRADO', 'Perfil de bloqueio não encontrado.');
    }
    return perfil;
  }

  private situacao(perfil: PerfilDeBloqueio): SituacaoDoPerfil {
    const agora = this.relogio.agora();
    return {
      ...perfil.dados(),
      bloqueandoAgora: perfil.estaNoHorario(agora) && perfil.pausadoAte(agora) === null,
      pausadoAte: perfil.pausadoAte(agora),
      pausasRestantesHoje: perfil.pausasRestantesHoje(agora),
    };
  }
}
