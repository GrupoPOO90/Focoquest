// M3 — RN09: grava e lê as metas diárias (tabela limites_diarios).
import { Banco } from '../comum/banco.js';
import { ErroDeDominio } from '../comum/erros.js';
import { LimiteDiario } from './LimiteDiario.js';

interface LinhaDeLimite {
  usuario_id: number;
  app_id: string;
  minutos: number;
}

export class RepositorioDeLimites {
  private readonly banco: Banco;

  constructor(banco: Banco) {
    this.banco = banco;
  }

  listarDoUsuario(usuarioId: number): LimiteDiario[] {
    const linhas = this.banco
      .prepare(
        'SELECT usuario_id, app_id, minutos FROM limites_diarios WHERE usuario_id = ? ORDER BY app_id',
      )
      .all(usuarioId) as LinhaDeLimite[];
    return linhas.map((linha) => new LimiteDiario(linha.usuario_id, linha.app_id, linha.minutos));
  }

  buscar(usuarioId: number, appId: string): LimiteDiario | null {
    const linha = this.banco
      .prepare(
        'SELECT usuario_id, app_id, minutos FROM limites_diarios WHERE usuario_id = ? AND app_id = ?',
      )
      .get(usuarioId, appId) as LinhaDeLimite | undefined;
    return linha === undefined
      ? null
      : new LimiteDiario(linha.usuario_id, linha.app_id, linha.minutos);
  }

  // Usuários com pelo menos uma meta: só eles podem cumprir um dia (D17).
  usuariosComMeta(): number[] {
    return this.banco
      .prepare('SELECT DISTINCT usuario_id FROM limites_diarios ORDER BY usuario_id')
      .pluck()
      .all() as number[];
  }

  // Cria a meta ou troca os minutos se ela já existir.
  definir(limite: LimiteDiario): void {
    try {
      this.banco
        .prepare(
          `INSERT INTO limites_diarios (usuario_id, app_id, minutos) VALUES (?, ?, ?)
           ON CONFLICT (usuario_id, app_id) DO UPDATE SET minutos = excluded.minutos`,
        )
        .run(limite.usuarioId, limite.appId, limite.minutos);
    } catch (erro) {
      // App fora do catálogo: o banco recusa a chave estrangeira.
      if (erro instanceof Error && erro.message.includes('FOREIGN KEY')) {
        throw new ErroDeDominio('NAO_ENCONTRADO', 'App não encontrado.');
      }
      throw erro;
    }
  }

  definirVarios(limites: LimiteDiario[]): void {
    this.banco.transaction(() => {
      for (const limite of limites) this.definir(limite);
    })();
  }

  remover(usuarioId: number, appId: string): void {
    this.banco
      .prepare('DELETE FROM limites_diarios WHERE usuario_id = ? AND app_id = ?')
      .run(usuarioId, appId);
  }
}
