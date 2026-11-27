// M3 — RN11: sessão de foco = um bloco de foco + uma pausa (máquina de estados).
//   FOCO → PAUSA → CONCLUIDA, ou FOCO → INTERROMPIDA. Qualquer outra mudança é erro.
import { ErroDeDominio } from '../comum/erros.js';
import { CodigoDoModo, ModoDeFoco } from './ModoDeFoco.js';

export type EstadoDaSessao = 'FOCO' | 'PAUSA' | 'CONCLUIDA' | 'INTERROMPIDA';

// Dados simples da sessão, para o repositório gravar e as rotas devolverem.
export interface DadosDaSessao {
  id: number;
  modo: CodigoDoModo;
  nomeDoModo: string;
  estado: EstadoDaSessao;
  inicio: Date;
  inicioDaPausa: Date | null;
  encerradaEm: Date | null;
  minutosDeFoco: number; // minutos de foco que contaram (só depois do bloco completo)
  fimPrevisto: Date | null; // fim do bloco (FOCO) ou da pausa (PAUSA); null se encerrada
}

export class SessaoDeFoco {
  readonly id: number; // 0 enquanto não foi gravada
  readonly usuarioId: number;
  readonly modo: ModoDeFoco;
  readonly inicio: Date;
  private estado: EstadoDaSessao;
  private inicioDaPausa: Date | null;
  private encerradaEm: Date | null;
  private minutosDeFoco: number;

  constructor(
    id: number,
    usuarioId: number,
    modo: ModoDeFoco,
    inicio: Date,
    estado: EstadoDaSessao,
    inicioDaPausa: Date | null,
    encerradaEm: Date | null,
    minutosDeFoco: number,
  ) {
    this.id = id;
    this.usuarioId = usuarioId;
    this.modo = modo;
    this.inicio = inicio;
    this.estado = estado;
    this.inicioDaPausa = inicioDaPausa;
    this.encerradaEm = encerradaEm;
    this.minutosDeFoco = minutosDeFoco;
  }

  // Começa uma sessão nova, em FOCO.
  static iniciar(usuarioId: number, modo: ModoDeFoco, agora: Date): SessaoDeFoco {
    return new SessaoDeFoco(0, usuarioId, modo, agora, 'FOCO', null, null, 0);
  }

  getEstado(): EstadoDaSessao {
    return this.estado;
  }

  estaAtiva(): boolean {
    return this.estado === 'FOCO' || this.estado === 'PAUSA';
  }

  // RN11: o bloco só conta se for completo. Devolve os minutos de foco que contaram.
  concluirBloco(agora: Date): number {
    this.exigirEstado('FOCO', 'concluir o bloco');
    if (agora < this.modo.fimDoFoco(this.inicio)) {
      throw new ErroDeDominio(
        'FOCO_EM_ANDAMENTO',
        `O bloco de ${this.modo.minutosDeFoco} minutos ainda não terminou.`,
      );
    }
    this.estado = 'PAUSA';
    this.inicioDaPausa = agora;
    this.minutosDeFoco = this.modo.minutosDeFoco;
    return this.minutosDeFoco;
  }

  // Termina a pausa (ou pula) e conclui a sessão.
  encerrarPausa(agora: Date): void {
    this.exigirEstado('PAUSA', 'encerrar a pausa');
    this.estado = 'CONCLUIDA';
    this.encerradaEm = agora;
  }

  // RN11: só dá para desistir durante o FOCO; o bloco incompleto não conta.
  interromper(agora: Date): void {
    this.exigirEstado('FOCO', 'interromper');
    this.estado = 'INTERROMPIDA';
    this.encerradaEm = agora;
  }

  // Fim do bloco (em FOCO) ou da pausa (em PAUSA); o frontend usa para o timer.
  fimPrevisto(): Date | null {
    if (this.estado === 'FOCO') {
      return this.modo.fimDoFoco(this.inicio);
    }
    if (this.estado === 'PAUSA' && this.inicioDaPausa !== null) {
      return this.modo.fimDaPausa(this.inicioDaPausa);
    }
    return null;
  }

  dados(): DadosDaSessao {
    return {
      id: this.id,
      modo: this.modo.codigo,
      nomeDoModo: this.modo.nome,
      estado: this.estado,
      inicio: this.inicio,
      inicioDaPausa: this.inicioDaPausa,
      encerradaEm: this.encerradaEm,
      minutosDeFoco: this.minutosDeFoco,
      fimPrevisto: this.fimPrevisto(),
    };
  }

  // Transição de estado inválida é erro, nunca é ignorada.
  private exigirEstado(esperado: EstadoDaSessao, acao: string): void {
    if (this.estado !== esperado) {
      throw new ErroDeDominio(
        'TRANSICAO_INVALIDA',
        `Não dá para ${acao} com a sessão em ${this.estado}.`,
      );
    }
  }
}
