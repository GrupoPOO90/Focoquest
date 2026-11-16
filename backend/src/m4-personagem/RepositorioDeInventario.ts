// M4 — RN17: grava e lê o inventário (tabela inventario, junto com os dados do item).
import { Banco } from '../comum/banco.js';
import { Inventario, Posse } from './Inventario.js';
import { LinhaDeItem, paraItem } from './RepositorioDeItens.js';

interface LinhaDePosse extends LinhaDeItem {
  quantidade: number;
  equipado: number;
}

export class RepositorioDeInventario {
  private readonly banco: Banco;

  constructor(banco: Banco) {
    this.banco = banco;
  }

  carregar(usuarioId: number): Inventario {
    const linhas = this.banco
      .prepare(
        `SELECT i.id, i.nome, i.tipo, i.espaco, i.preco, inv.quantidade, inv.equipado
         FROM inventario inv JOIN itens i ON i.id = inv.item_id
         WHERE inv.usuario_id = ? ORDER BY i.tipo, i.id`,
      )
      .all(usuarioId) as LinhaDePosse[];
    const posses: Posse[] = linhas.map((linha) => ({
      item: paraItem(linha),
      quantidade: linha.quantidade,
      equipado: linha.equipado === 1,
    }));
    return new Inventario(usuarioId, posses);
  }

  // Grava cada item (insere ou atualiza); quantidade 0 apaga a linha.
  salvar(inventario: Inventario): void {
    const gravar = this.banco.prepare(
      `INSERT INTO inventario (usuario_id, item_id, quantidade, equipado) VALUES (?, ?, ?, ?)
       ON CONFLICT (usuario_id, item_id)
       DO UPDATE SET quantidade = excluded.quantidade, equipado = excluded.equipado`,
    );
    const apagar = this.banco.prepare(
      'DELETE FROM inventario WHERE usuario_id = ? AND item_id = ?',
    );
    for (const posse of inventario.listarPosses()) {
      if (posse.quantidade === 0) {
        apagar.run(inventario.usuarioId, posse.item.id);
      } else {
        gravar.run(inventario.usuarioId, posse.item.id, posse.quantidade, posse.equipado ? 1 : 0);
      }
    }
  }
}
