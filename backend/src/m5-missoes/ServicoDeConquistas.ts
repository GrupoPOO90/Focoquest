// M5 — RN20: confere as conquistas a cada evento e grava as que forem alcançadas.
import { DiaVirou, Evento } from '../comum/eventos.js';
import { ConsultaDeHistorico, LeituraDoPersonagem, Relogio } from '../comum/interfaces.js';
import { Conquista } from './Conquista.js';
import { RepositorioDeConquistas } from './RepositorioDeConquistas.js';
import { RepositorioDeMissoes } from './RepositorioDeMissoes.js';

export interface SituacaoDaConquista {
  codigo: string;
  nome: string;
  descricao: string;
  obtida: boolean;
  obtidaEm: Date | null;
}

export class ServicoDeConquistas {
  private readonly repositorio: RepositorioDeConquistas;
  private readonly missoes: RepositorioDeMissoes;
  private readonly conquistas: Conquista[];
  private readonly historico: ConsultaDeHistorico;
  private readonly personagem: LeituraDoPersonagem;
  private readonly relogio: Relogio;

  constructor(
    repositorio: RepositorioDeConquistas,
    missoes: RepositorioDeMissoes,
    conquistas: Conquista[],
    historico: ConsultaDeHistorico,
    personagem: LeituraDoPersonagem,
    relogio: Relogio,
  ) {
    this.repositorio = repositorio;
    this.missoes = missoes;
    this.conquistas = conquistas;
    this.historico = historico;
    this.personagem = personagem;
    this.relogio = relogio;
  }

  // Assinante de todos os eventos. O DiaVirou não traz usuário: vale para quem já tem missões.
  receber(evento: Evento): void {
    if (evento instanceof DiaVirou) {
      for (const usuarioId of this.missoes.usuariosComMissoes()) {
        this.verificar(usuarioId, evento);
      }
      return;
    }
    this.verificar(evento.usuarioId, evento);
  }

  listar(usuarioId: number): SituacaoDaConquista[] {
    const obtidas = this.repositorio.obtidas(usuarioId);
    return this.conquistas.map((conquista) => {
      const quando = obtidas.get(conquista.codigo) ?? null;
      return {
        codigo: conquista.codigo,
        nome: conquista.nome,
        descricao: conquista.descricao,
        obtida: quando !== null,
        obtidaEm: quando,
      };
    });
  }

  // RN20: só testa as que o usuário ainda não tem; cada uma é concedida uma única vez.
  private verificar(usuarioId: number, evento: Evento): void {
    const obtidas = this.repositorio.obtidas(usuarioId);
    const contexto = {
      usuarioId,
      evento,
      historico: this.historico,
      personagem: this.personagem,
    };
    for (const conquista of this.conquistas) {
      if (!obtidas.has(conquista.codigo) && conquista.foiAlcancada(contexto)) {
        this.repositorio.conceder(usuarioId, conquista.codigo, this.relogio.agora());
      }
    }
  }
}
