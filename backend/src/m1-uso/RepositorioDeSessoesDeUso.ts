// M1 — RN02: grava e lê as sessões de uso (tabela sessoes_uso).
import { Banco } from '../comum/banco.js';
import { SessaoDeUso } from './SessaoDeUso.js';

interface LinhaDeSessao {
  id: number;
  usuario_id: number;
  app_id: string;
  inicio: string;
  fim: string | null;
}

const COLUNAS = 'id, usuario_id, app_id, inicio, fim';

export class RepositorioDeSessoesDeUso {
  private readonly banco: Banco;

  constructor(banco: Banco) {
    this.banco = banco;
  }

  // Cria a sessão no banco e devolve o objeto já com o id gerado.
  abrir(usuarioId: number, appId: string, inicio: Date): SessaoDeUso {
    const resultado = this.banco
      .prepare('INSERT INTO sessoes_uso (usuario_id, app_id, inicio) VALUES (?, ?, ?)')
      .run(usuarioId, appId, inicio.toISOString());
    return new SessaoDeUso(Number(resultado.lastInsertRowid), usuarioId, appId, inicio, null);
  }

  // Grava o fim de uma sessão que foi fechada pelo método SessaoDeUso.fechar.
  salvarFim(sessao: SessaoDeUso): void {
    const fim = sessao.getFim();
    const fimEmTexto = fim === null ? null : fim.toISOString();
    this.banco.prepare('UPDATE sessoes_uso SET fim = ? WHERE id = ?').run(fimEmTexto, sessao.id);
  }

  buscarPorId(id: number): SessaoDeUso | null {
    const linha = this.banco.prepare(`SELECT ${COLUNAS} FROM sessoes_uso WHERE id = ?`).get(id) as
      LinhaDeSessao | undefined;
    return linha === undefined ? null : this.paraObjeto(linha);
  }

  // RN02: no máximo uma por usuário (o banco garante com um índice único).
  buscarAberta(usuarioId: number): SessaoDeUso | null {
    const linha = this.banco
      .prepare(`SELECT ${COLUNAS} FROM sessoes_uso WHERE usuario_id = ? AND fim IS NULL`)
      .get(usuarioId) as LinhaDeSessao | undefined;
    return linha === undefined ? null : this.paraObjeto(linha);
  }

  // Sessões do app que tocam o intervalo [de, ate), inclusive a que está aberta.
  // As datas são texto ISO em UTC, e esse formato pode ser comparado como texto.
  listarDoAppNoPeriodo(usuarioId: number, appId: string, de: Date, ate: Date): SessaoDeUso[] {
    const linhas = this.banco
      .prepare(
        `SELECT ${COLUNAS} FROM sessoes_uso
         WHERE usuario_id = ? AND app_id = ? AND inicio < ? AND (fim IS NULL OR fim > ?)
         ORDER BY inicio`,
      )
      .all(usuarioId, appId, ate.toISOString(), de.toISOString()) as LinhaDeSessao[];
    return linhas.map((linha) => this.paraObjeto(linha));
  }

  // RN03: todas as sessões do usuário que tocam o intervalo [de, ate), de qualquer app.
  listarDoUsuarioNoPeriodo(usuarioId: number, de: Date, ate: Date): SessaoDeUso[] {
    const linhas = this.banco
      .prepare(
        `SELECT ${COLUNAS} FROM sessoes_uso
         WHERE usuario_id = ? AND inicio < ? AND (fim IS NULL OR fim > ?)
         ORDER BY inicio`,
      )
      .all(usuarioId, ate.toISOString(), de.toISOString()) as LinhaDeSessao[];
    return linhas.map((linha) => this.paraObjeto(linha));
  }

  private paraObjeto(linha: LinhaDeSessao): SessaoDeUso {
    const fim = linha.fim === null ? null : new Date(linha.fim);
    return new SessaoDeUso(linha.id, linha.usuario_id, linha.app_id, new Date(linha.inicio), fim);
  }
}
