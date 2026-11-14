// M3 — RN10: grava e lê os dias cumpridos (tabela dias_cumpridos).
import { Banco } from '../comum/banco.js';

export class RepositorioDeDiasCumpridos {
  private readonly banco: Banco;

  constructor(banco: Banco) {
    this.banco = banco;
  }

  listar(usuarioId: number): string[] {
    return this.banco
      .prepare('SELECT dia FROM dias_cumpridos WHERE usuario_id = ? ORDER BY dia')
      .pluck()
      .all(usuarioId) as string[];
  }

  // Devolve true se o dia foi gravado agora e false se já estava gravado.
  registrar(usuarioId: number, dia: string): boolean {
    const resultado = this.banco
      .prepare('INSERT OR IGNORE INTO dias_cumpridos (usuario_id, dia) VALUES (?, ?)')
      .run(usuarioId, dia);
    return resultado.changes === 1;
  }
}
