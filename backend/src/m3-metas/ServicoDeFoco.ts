// M3 — RN11, RN12: inicia, conclui e interrompe sessões de foco; publica FocoConcluido.
import { ErroDeDominio } from '../comum/erros.js';
import { BarramentoDeEventos, FocoConcluido, PausaIgnorada } from '../comum/eventos.js';
import { Relogio } from '../comum/interfaces.js';
import { criarModo } from './ModoDeFoco.js';
import { RepositorioDeFoco } from './RepositorioDeFoco.js';
import { DadosDaSessao, SessaoDeFoco } from './SessaoDeFoco.js';

export class ServicoDeFoco {
  private readonly sessoes: RepositorioDeFoco;
  private readonly relogio: Relogio;
  private readonly barramento: BarramentoDeEventos;

  constructor(sessoes: RepositorioDeFoco, relogio: Relogio, barramento: BarramentoDeEventos) {
    this.sessoes = sessoes;
    this.relogio = relogio;
    this.barramento = barramento;
  }

  // RN11: uma sessão ativa por usuário.
  iniciar(usuarioId: number, codigoDoModo: string): DadosDaSessao {
    const modo = criarModo(codigoDoModo);
    if (this.sessoes.buscarAtiva(usuarioId) !== null) {
      throw new ErroDeDominio('SESSAO_ATIVA', 'Já existe uma sessão de foco em andamento.');
    }
    const id = this.sessoes.inserir(SessaoDeFoco.iniciar(usuarioId, modo, this.relogio.agora()));
    return this.buscarDoUsuario(usuarioId, id).dados();
  }

  atual(usuarioId: number): DadosDaSessao | null {
    const sessao = this.sessoes.buscarAtiva(usuarioId);
    return sessao === null ? null : sessao.dados();
  }

  // RN11: fecha o bloco (o servidor confere o tempo) e avisa M4 e M5 com FocoConcluido.
  concluirBloco(usuarioId: number, sessaoId: number): DadosDaSessao {
    const sessao = this.buscarDoUsuario(usuarioId, sessaoId);
    const agora = this.relogio.agora();
    const minutos = sessao.concluirBloco(agora);
    this.sessoes.salvar(sessao);
    this.barramento.publicar(new FocoConcluido(usuarioId, sessao.id, minutos, agora));
    return sessao.dados();
  }

  encerrarPausa(usuarioId: number, sessaoId: number): DadosDaSessao {
    const sessao = this.buscarDoUsuario(usuarioId, sessaoId);
    sessao.encerrarPausa(this.relogio.agora());
    this.sessoes.salvar(sessao);
    return sessao.dados();
  }

  interromper(usuarioId: number, sessaoId: number): DadosDaSessao {
    const sessao = this.buscarDoUsuario(usuarioId, sessaoId);
    sessao.interromper(this.relogio.agora());
    this.sessoes.salvar(sessao);
    return sessao.dados();
  }

  // RN12: ignorar a pausa consciente durante o FOCO interrompe a sessão.
  // O main.ts assina o evento PausaIgnorada e chama este método.
  aoIgnorarPausa(evento: PausaIgnorada): void {
    const sessao = this.sessoes.buscarAtiva(evento.usuarioId);
    if (sessao === null || sessao.getEstado() !== 'FOCO') {
      return; // sem sessão ou na PAUSA: nada a fazer
    }
    sessao.interromper(evento.ocorridaEm);
    this.sessoes.salvar(sessao);
  }

  private buscarDoUsuario(usuarioId: number, sessaoId: number): SessaoDeFoco {
    const sessao = this.sessoes.buscarPorId(sessaoId);
    if (sessao === null || sessao.usuarioId !== usuarioId) {
      throw new ErroDeDominio('NAO_ENCONTRADO', 'Sessão de foco não encontrada.');
    }
    return sessao;
  }
}
