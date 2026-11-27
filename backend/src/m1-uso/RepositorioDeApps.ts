// M1 — D13: lê o catálogo de apps da tabela aplicativos.
import { Banco } from '../comum/banco.js';
import { Aplicativo, Categoria } from './Aplicativo.js';

interface LinhaDeApp {
  id: string;
  nome: string;
  icone: string;
  categoria: Categoria;
  pacote_android: string | null;
}

export class RepositorioDeApps {
  private readonly banco: Banco;

  constructor(banco: Banco) {
    this.banco = banco;
  }

  listar(): Aplicativo[] {
    const linhas = this.banco
      .prepare('SELECT id, nome, icone, categoria, pacote_android FROM aplicativos ORDER BY rowid')
      .all() as LinhaDeApp[];
    return linhas.map((linha) => this.paraObjeto(linha));
  }

  buscar(id: string): Aplicativo | null {
    const linha = this.banco
      .prepare('SELECT id, nome, icone, categoria, pacote_android FROM aplicativos WHERE id = ?')
      .get(id) as LinhaDeApp | undefined;
    if (linha === undefined) {
      return null;
    }
    return this.paraObjeto(linha);
  }

  buscarPorPacote(pacoteAndroid: string): Aplicativo | null {
    const linha = this.banco
      .prepare('SELECT id, nome, icone, categoria, pacote_android FROM aplicativos WHERE pacote_android = ?')
      .get(pacoteAndroid) as LinhaDeApp | undefined;
    return linha === undefined ? null : this.paraObjeto(linha);
  }

  registrarAndroid(nome: string, pacoteAndroid: string, categoria: Categoria): Aplicativo {
    const existente = this.buscarPorPacote(pacoteAndroid);
    if (existente !== null) {
      return existente;
    }
    const id = `android:${pacoteAndroid}`;
    this.banco
      .prepare(
        `INSERT INTO aplicativos (id, nome, icone, categoria, pacote_android)
         VALUES (?, ?, ?, ?, ?)`,
      )
      .run(id, nome, 'AP', categoria, pacoteAndroid);
    return this.buscar(id)!;
  }

  private paraObjeto(linha: LinhaDeApp): Aplicativo {
    return new Aplicativo(linha.id, linha.nome, linha.icone, linha.categoria, linha.pacote_android);
  }
}
