// M4 — RN17, D21: itens da loja. Item é abstrato; ItemCosmetico e Pocao são os tipos concretos.
import { ErroDeDominio } from '../comum/erros.js';
import { Personagem } from './Personagem.js';

export type TipoDeItem = 'COSMETICO' | 'POCAO';
export type Espaco = 'CABECA' | 'ARMA' | 'CAPA';

export interface DadosDoItem {
  id: string;
  nome: string;
  tipo: TipoDeItem;
  espaco: Espaco | null;
  preco: number;
  descricao: string;
}

export abstract class Item {
  readonly id: string;
  readonly nome: string;
  readonly preco: number;

  constructor(id: string, nome: string, preco: number) {
    this.id = id;
    this.nome = nome;
    this.preco = preco;
  }

  // Polimorfismo: cada tipo de item se descreve do seu jeito.
  abstract descricao(): string;

  abstract tipo(): TipoDeItem;

  dados(): DadosDoItem {
    return {
      id: this.id,
      nome: this.nome,
      tipo: this.tipo(),
      espaco: null,
      preco: this.preco,
      descricao: this.descricao(),
    };
  }
}

// RN17: cosmético equipável, um por espaço; só se compra uma vez.
export class ItemCosmetico extends Item {
  readonly espaco: Espaco;

  constructor(id: string, nome: string, preco: number, espaco: Espaco) {
    super(id, nome, preco);
    this.espaco = espaco;
  }

  descricao(): string {
    const lugar = { CABECA: 'cabeça', ARMA: 'arma', CAPA: 'capa' };
    return `Cosmético para o espaço de ${lugar[this.espaco]}.`;
  }

  tipo(): TipoDeItem {
    return 'COSMETICO';
  }

  dados(): DadosDoItem {
    return { ...super.dados(), espaco: this.espaco };
  }
}

// RN16, RN17: a poção recupera 30 HP, sem passar de 100.
export class Pocao extends Item {
  static readonly HP_RECUPERADO = 30;

  descricao(): string {
    return `Recupera ${Pocao.HP_RECUPERADO} HP.`;
  }

  tipo(): TipoDeItem {
    return 'POCAO';
  }

  // Com HP cheio a poção seria desperdiçada: é recusada.
  aplicarEm(personagem: Personagem): void {
    if (personagem.dados().hp === 100) {
      throw new ErroDeDominio('HP_CHEIO', 'O HP já está cheio.');
    }
    personagem.recuperarHp(Pocao.HP_RECUPERADO);
  }
}

// Cria o item certo a partir de uma linha da tabela itens.
export function criarItem(
  id: string,
  nome: string,
  tipo: TipoDeItem,
  espaco: Espaco | null,
  preco: number,
): Item {
  if (tipo === 'POCAO') {
    return new Pocao(id, nome, preco);
  }
  if (espaco === null) {
    throw new ErroDeDominio('ENTRADA_INVALIDA', `O cosmético ${id} não tem espaço.`);
  }
  return new ItemCosmetico(id, nome, preco, espaco);
}
