// M4 — RN14, RN15, RN16, D18, D19: personagem com XP, nível, HP, moedas e estado Exausto.
import { diaLocal } from '../comum/datas.js';
import { ErroDeDominio } from '../comum/erros.js';

export type Estagio = 'Aprendiz' | 'Guerreiro' | 'Mestre';

export const LIMITE_DIARIO_DE_XP = 300; // RN14, D19
const HP_MAXIMO = 100;
const HP_PARA_SAIR_DA_EXAUSTAO = 30; // D18

// Dados simples do personagem, para o repositório gravar.
export interface DadosDoPersonagem {
  usuarioId: number;
  xpTotal: number;
  xpHoje: number;
  diaDoXp: string | null;
  hp: number;
  moedas: number;
  exausto: boolean;
}

export class Personagem {
  private readonly usuarioId: number;
  private xpTotal: number;
  private xpHoje: number;
  private diaDoXp: string | null; // dia local a que xpHoje se refere
  private hp: number;
  private moedas: number;
  private exausto: boolean;

  constructor(dados: DadosDoPersonagem) {
    this.usuarioId = dados.usuarioId;
    this.xpTotal = dados.xpTotal;
    this.xpHoje = dados.xpHoje;
    this.diaDoXp = dados.diaDoXp;
    this.hp = dados.hp;
    this.moedas = dados.moedas;
    this.exausto = dados.exausto;
  }

  // Personagem novo: nível 1, 100 HP, sem XP e sem moedas.
  static novo(usuarioId: number): Personagem {
    return new Personagem({
      usuarioId,
      xpTotal: 0,
      xpHoje: 0,
      diaDoXp: null,
      hp: HP_MAXIMO,
      moedas: 0,
      exausto: false,
    });
  }

  // RN15: subir de n para n+1 custa 100 × n XP.
  nivel(): number {
    let nivel = 1;
    while (this.xpTotal >= xpParaChegarAoNivel(nivel + 1)) {
      nivel++;
    }
    return nivel;
  }

  // RN15: Aprendiz (1–4), Guerreiro (5–9), Mestre (10+).
  estagio(): Estagio {
    const nivel = this.nivel();
    if (nivel >= 10) {
      return 'Mestre';
    }
    return nivel >= 5 ? 'Guerreiro' : 'Aprendiz';
  }

  xpParaProximoNivel(): number {
    return xpParaChegarAoNivel(this.nivel() + 1) - this.xpTotal;
  }

  // XP ganho no dia local de agora (0 se o último ganho foi em outro dia).
  xpDoDia(agora: Date): number {
    return this.diaDoXp === diaLocal(agora) ? this.xpHoje : 0;
  }

  // RN14, D18, D19: devolve o XP ganho de fato (pode ser 0). Não existe perder XP.
  ganharXp(valor: number, agora: Date): number {
    exigirPositivo(valor, 'XP');
    const hoje = diaLocal(agora);
    if (this.diaDoXp !== hoje) {
      this.xpHoje = 0; // o limite diário volta no dia seguinte
      this.diaDoXp = hoje;
    }
    let ganho = this.exausto ? Math.floor(valor / 2) : valor; // D18: exausto ganha metade
    ganho = Math.min(ganho, LIMITE_DIARIO_DE_XP - this.xpHoje); // D19: o excedente é descartado
    this.xpTotal += ganho;
    this.xpHoje += ganho;
    return ganho;
  }

  // RN16: o HP nunca fica abaixo de 0; ao chegar a 0 o personagem fica exausto.
  perderHp(valor: number): void {
    exigirPositivo(valor, 'HP');
    this.hp = Math.max(0, this.hp - valor);
    if (this.hp === 0) {
      this.exausto = true;
    }
  }

  // RN16: o HP nunca passa de 100; com 30 HP ou mais deixa de estar exausto (D18).
  recuperarHp(valor: number): void {
    exigirPositivo(valor, 'HP');
    this.hp = Math.min(HP_MAXIMO, this.hp + valor);
    if (this.hp >= HP_PARA_SAIR_DA_EXAUSTAO) {
      this.exausto = false;
    }
  }

  ganharMoedas(valor: number): void {
    exigirPositivo(valor, 'moedas');
    this.moedas += valor;
  }

  gastarMoedas(valor: number): void {
    exigirPositivo(valor, 'moedas');
    if (valor > this.moedas) {
      throw new ErroDeDominio('SALDO_INSUFICIENTE', `Faltam ${valor - this.moedas} moedas.`);
    }
    this.moedas -= valor;
  }

  dados(): DadosDoPersonagem {
    return {
      usuarioId: this.usuarioId,
      xpTotal: this.xpTotal,
      xpHoje: this.xpHoje,
      diaDoXp: this.diaDoXp,
      hp: this.hp,
      moedas: this.moedas,
      exausto: this.exausto,
    };
  }
}

// XP total para chegar ao nível n: 100 × (1 + 2 + … + (n − 1)). Ex.: nível 5 → 1.000.
function xpParaChegarAoNivel(nivel: number): number {
  return (100 * nivel * (nivel - 1)) / 2;
}

function exigirPositivo(valor: number, nome: string): void {
  if (!Number.isInteger(valor) || valor < 0) {
    throw new ErroDeDominio('ENTRADA_INVALIDA', `Valor de ${nome} inválido: ${valor}.`);
  }
}
