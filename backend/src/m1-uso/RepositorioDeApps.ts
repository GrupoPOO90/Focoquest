// M1 — D13: lê o catálogo de apps da tabela aplicativos.
import { Banco } from '../comum/banco.js';
import { Aplicativo, Categoria } from './Aplicativo.js';

interface LinhaDeApp {
  id: string;
  nome: string;
  icone: string;
  categoria: Categoria;
}

export class RepositorioDeApps {
  private readonly banco: Banco;

  constructor(banco: Banco) {
    this.banco = banco;
  }

  listar(): Aplicativo[] {
    const linhas = this.banco
      .prepare('SELECT id, nome, icone, categoria FROM aplicativos ORDER BY rowid')
      .all() as LinhaDeApp[];
    return linhas.map((linha) => this.paraObjeto(linha));
  }

  buscar(id: string): Aplicativo | null {
    const linha = this.banco
      .prepare('SELECT id, nome, icone, categoria FROM aplicativos WHERE id = ?')
      .get(id) as LinhaDeApp | undefined;
    if (linha === undefined) {
      return null;
    }
    return this.paraObjeto(linha);
  }

  private paraObjeto(linha: LinhaDeApp): Aplicativo {
    return new Aplicativo(linha.id, linha.nome, linha.icone, linha.categoria);
  }
}
