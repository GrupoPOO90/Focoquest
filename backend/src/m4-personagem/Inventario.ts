// M4 — RN17: itens que o usuário possui, quantidades e cosméticos equipados.
import { ErroDeDominio } from '../comum/erros.js';
import { DadosDoItem, Item, ItemCosmetico, Pocao } from './Item.js';
import { Personagem } from './Personagem.js';

// Um item do inventário: qual é, quantos o usuário tem e se está equipado.
export interface Posse {
  item: Item;
  quantidade: number;
  equipado: boolean;
}

export interface ItemDoInventario extends DadosDoItem {
  quantidade: number;
  equipado: boolean;
}

export class Inventario {
  readonly usuarioId: number;
  private readonly posses: Map<string, Posse> = new Map();

  constructor(usuarioId: number, posses: Posse[]) {
    this.usuarioId = usuarioId;
    for (const posse of posses) {
      this.posses.set(posse.item.id, posse);
    }
  }

  // RN17: cosmético só se compra uma vez; poções acumulam.
  adicionar(item: Item): void {
    const posse = this.posses.get(item.id);
    if (posse !== undefined && posse.quantidade > 0 && item instanceof ItemCosmetico) {
      throw new ErroDeDominio('ITEM_JA_POSSUIDO', `Você já tem ${item.nome}.`);
    }
    if (posse === undefined) {
      this.posses.set(item.id, { item, quantidade: 1, equipado: false });
    } else {
      posse.quantidade++;
    }
  }

  // RN17: um cosmético por espaço; equipar tira o que estava no mesmo espaço.
  equipar(itemId: string): void {
    const item = this.exigirItem(itemId);
    if (!(item instanceof ItemCosmetico)) {
      throw new ErroDeDominio('ENTRADA_INVALIDA', `${item.nome} não pode ser equipado.`);
    }
    for (const posse of this.posses.values()) {
      if (posse.item instanceof ItemCosmetico && posse.item.espaco === item.espaco) {
        posse.equipado = false;
      }
    }
    this.buscarPosse(itemId).equipado = true;
  }

  desequipar(itemId: string): void {
    const item = this.exigirItem(itemId);
    if (!(item instanceof ItemCosmetico)) {
      throw new ErroDeDominio('ENTRADA_INVALIDA', `${item.nome} não pode ser desequipado.`);
    }
    this.buscarPosse(itemId).equipado = false;
  }

  // RN16, RN17: usa uma poção (SEM_ITEM se não tiver; HP_CHEIO se não precisar).
  usarPocao(itemId: string, personagem: Personagem): void {
    const item = this.exigirItem(itemId);
    if (!(item instanceof Pocao)) {
      throw new ErroDeDominio('ENTRADA_INVALIDA', `${item.nome} não é uma poção.`);
    }
    item.aplicarEm(personagem);
    this.buscarPosse(itemId).quantidade--;
  }

  // Para o repositório gravar (inclui itens com quantidade 0).
  listarPosses(): Posse[] {
    return Array.from(this.posses.values());
  }

  // Para a tela: só o que o usuário tem de fato.
  itens(): ItemDoInventario[] {
    const lista: ItemDoInventario[] = [];
    for (const posse of this.posses.values()) {
      if (posse.quantidade > 0) {
        lista.push({
          ...posse.item.dados(),
          quantidade: posse.quantidade,
          equipado: posse.equipado,
        });
      }
    }
    return lista;
  }

  private exigirItem(itemId: string): Item {
    const posse = this.posses.get(itemId);
    if (posse === undefined || posse.quantidade === 0) {
      throw new ErroDeDominio('SEM_ITEM', 'Você não tem esse item.');
    }
    return posse.item;
  }

  private buscarPosse(itemId: string): Posse {
    const posse = this.posses.get(itemId);
    if (posse === undefined) {
      throw new ErroDeDominio('SEM_ITEM', 'Você não tem esse item.');
    }
    return posse;
  }
}
