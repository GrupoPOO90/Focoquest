// M5 — RN20: conquistas obtidas (tabela conquistas_usuario; a chave primária garante uma vez só).
import { Banco } from '../comum/banco.js';

export class RepositorioDeConquistas {
  private readonly banco: Banco;

  constructor(banco: Banco) {
    this.banco = banco;
  }

  // Código da conquista → quando foi obtida.
  obtidas(usuarioId: number): Map<string, Date> {
    const linhas = this.banco
      .prepare('SELECT codigo, obtida_em FROM conquistas_usuario WHERE usuario_id = ?')
      .all(usuarioId) as { codigo: string; obtida_em: string }[];
    const resultado: Map<string, Date> = new Map();
    for (const linha of linhas) {
      resultado.set(linha.codigo, new Date(linha.obtida_em));
    }
    return resultado;
  }

  conceder(usuarioId: number, codigo: string, quando: Date): void {
    this.banco
      .prepare(
        'INSERT OR IGNORE INTO conquistas_usuario (usuario_id, codigo, obtida_em) VALUES (?, ?, ?)',
      )
      .run(usuarioId, codigo, quando.toISOString());
  }
}
