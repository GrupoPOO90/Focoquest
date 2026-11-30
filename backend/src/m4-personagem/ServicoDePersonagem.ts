// M4 — RN14, RN15, RN16: consulta do personagem; implementa LeituraDoPersonagem (usada pelo M5).
import { LeituraDoPersonagem, Relogio } from '../comum/interfaces.js';
import { Estagio, LIMITE_DIARIO_DE_XP } from './Personagem.js';
import { RepositorioDePersonagens } from './RepositorioDePersonagens.js';

export interface SituacaoDoPersonagem {
  nivel: number;
  estagio: Estagio;
  xpTotal: number;
  xpHoje: number;
  limiteDiarioDeXp: number;
  xpParaProximoNivel: number;
  hp: number;
  moedas: number;
  exausto: boolean;
}

export class ServicoDePersonagem implements LeituraDoPersonagem {
  private readonly personagens: RepositorioDePersonagens;
  private readonly relogio: Relogio;

  constructor(personagens: RepositorioDePersonagens, relogio: Relogio) {
    this.personagens = personagens;
    this.relogio = relogio;
  }

  nivel(usuarioId: number): number {
    return this.personagens.carregar(usuarioId).nivel();
  }

  aplicarAtalho(usuarioId: number, tipo: 'moedas' | 'xp'): SituacaoDoPersonagem {
    this.personagens.adicionarAtalho(usuarioId, tipo);
    return this.consultar(usuarioId);
  }

  consultar(usuarioId: number): SituacaoDoPersonagem {
    const personagem = this.personagens.carregar(usuarioId);
    const dados = personagem.dados();
    return {
      nivel: personagem.nivel(),
      estagio: personagem.estagio(),
      xpTotal: dados.xpTotal,
      xpHoje: personagem.xpDoDia(this.relogio.agora()),
      limiteDiarioDeXp: LIMITE_DIARIO_DE_XP,
      xpParaProximoNivel: personagem.xpParaProximoNivel(),
      hp: dados.hp,
      moedas: dados.moedas,
      exausto: dados.exausto,
    };
  }
}
