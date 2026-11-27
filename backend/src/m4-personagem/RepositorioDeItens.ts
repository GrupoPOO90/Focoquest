// M4 — RN17, D21: lê o catálogo da loja (tabela itens, preenchida pelo seed).
import { Banco } from '../comum/banco.js';
import { criarItem, Espaco, Item, TipoDeItem } from './Item.js';

export interface LinhaDeItem {
  id: string;
  nome: string;
  tipo: TipoDeItem;
  espaco: Espaco | null;
  preco: number;
}

export class RepositorioDeItens {
  private readonly banco: Banco;

  constructor(banco: Banco) {
    this.banco = banco;
  }

  listar(): Item[] {
    const linhas = this.banco
      .prepare('SELECT id, nome, tipo, espaco, preco FROM itens ORDER BY preco, id')
      .all() as LinhaDeItem[];
    return linhas.map((linha) => paraItem(linha));
  }

  buscar(id: string): Item | null {
    const linha = this.banco
      .prepare('SELECT id, nome, tipo, espaco, preco FROM itens WHERE id = ?')
      .get(id) as LinhaDeItem | undefined;
    return linha === undefined ? null : paraItem(linha);
  }
}

export function paraItem(linha: LinhaDeItem): Item {
  return criarItem(linha.id, linha.nome, linha.tipo, linha.espaco, linha.preco);
}
