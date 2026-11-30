// M1 — RN02: grava e lê as sessões de uso (tabela sessoes_uso).
import { Banco } from '../comum/banco.js';
import { SessaoDeUso } from './SessaoDeUso.js';
import type { RegrasWeb } from '../m2-bloqueio/RegrasWeb.js';

export interface LimiteWeb {
  tipo: 'sites' | 'palavras';
  valor: string;
  quantidade: number;
  abertas: number;
}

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

  limitesDeAberturas(usuarioId: number, inicio: Date, fim: Date): { appId: string; quantidade: number; abertas: number }[] {
    return this.banco.prepare(
      `SELECT l.app_id AS appId, l.quantidade,
        (SELECT COUNT(*) FROM sessoes_uso s
         WHERE s.usuario_id = l.usuario_id AND s.app_id = l.app_id AND s.inicio >= ? AND s.inicio < ?) AS abertas
       FROM limites_aberturas l WHERE l.usuario_id = ? ORDER BY l.app_id`,
    ).all(inicio.toISOString(), fim.toISOString(), usuarioId) as { appId: string; quantidade: number; abertas: number }[];
  }

  definirLimiteDeAberturas(usuarioId: number, appId: string, quantidade: number): void {
    this.banco.prepare(
      `INSERT INTO limites_aberturas (usuario_id, app_id, quantidade) VALUES (?, ?, ?)
       ON CONFLICT (usuario_id, app_id) DO UPDATE SET quantidade = excluded.quantidade`,
    ).run(usuarioId, appId, quantidade);
  }

  limitesWeb(usuarioId: number, dia: string): LimiteWeb[] {
    return this.banco.prepare(
      `SELECT l.tipo, l.valor, l.quantidade, COALESCE(a.quantidade, 0) AS abertas
       FROM limites_aberturas_web l LEFT JOIN aberturas_web a
       ON a.usuario_id = l.usuario_id AND a.tipo = l.tipo AND a.valor = l.valor AND a.dia = ?
       WHERE l.usuario_id = ? ORDER BY l.tipo, l.valor`,
    ).all(dia, usuarioId) as LimiteWeb[];
  }

  criarLimites(usuarioId: number, apps: string[], regras: RegrasWeb, quantidade: number): void {
    this.banco.transaction(() => {
      for (const appId of apps) this.definirLimiteDeAberturas(usuarioId, appId, quantidade);
      const inserir = this.banco.prepare('INSERT INTO limites_aberturas_web (usuario_id, tipo, valor, quantidade) VALUES (?, ?, ?, ?)');
      for (const site of regras.sites) inserir.run(usuarioId, 'sites', site, quantidade);
      for (const palavra of regras.palavras) inserir.run(usuarioId, 'palavras', palavra, quantidade);
    })();
  }

  registrarAberturasWeb(usuarioId: number, dia: string, limites: LimiteWeb[]): void {
    const inserir = this.banco.prepare(
      `INSERT INTO aberturas_web (usuario_id, tipo, valor, dia, quantidade) VALUES (?, ?, ?, ?, 1)
       ON CONFLICT (usuario_id, tipo, valor, dia) DO UPDATE SET quantidade = quantidade + 1`,
    );
    this.banco.transaction(() => {
      for (const limite of limites) inserir.run(usuarioId, limite.tipo, limite.valor, dia);
    })();
  }

  removerLimiteWeb(usuarioId: number, tipo: string, valor: string): boolean {
    return this.banco.prepare('DELETE FROM limites_aberturas_web WHERE usuario_id = ? AND tipo = ? AND valor = ?')
      .run(usuarioId, tipo, valor).changes > 0;
  }

  removerLimiteDeAberturas(usuarioId: number, appId: string): boolean {
    return this.banco.prepare('DELETE FROM limites_aberturas WHERE usuario_id = ? AND app_id = ?')
      .run(usuarioId, appId).changes > 0;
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
