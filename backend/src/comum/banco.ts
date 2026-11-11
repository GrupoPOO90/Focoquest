// Comum — abre o SQLite e aplica as migrations de src/migrations, cada uma uma vez só.
import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export type Banco = Database.Database;

// backend/data/focoquest.db, independente da pasta de onde o comando foi rodado.
export const CAMINHO_PADRAO = fileURLToPath(new URL('../../data/focoquest.db', import.meta.url));
const PASTA_DAS_MIGRATIONS = fileURLToPath(new URL('../migrations', import.meta.url));

// Abre o banco (':memory:' nos testes), liga as chaves estrangeiras e aplica as migrations.
export function abrirBanco(caminho: string = CAMINHO_PADRAO): Banco {
  if (caminho !== ':memory:') {
    fs.mkdirSync(path.dirname(caminho), { recursive: true });
  }
  const banco = new Database(caminho);
  // O SQLite só confere REFERENCES com esta opção ligada.
  banco.pragma('foreign_keys = ON');
  aplicarMigrations(banco);
  return banco;
}

// Aplica, em ordem numérica, as migrations que ainda não estão na tabela _migrations.
export function aplicarMigrations(banco: Banco): void {
  banco.exec('CREATE TABLE IF NOT EXISTS _migrations (nome TEXT PRIMARY KEY)');
  const jaAplicada = banco.prepare('SELECT 1 FROM _migrations WHERE nome = ?');
  const registrar = banco.prepare('INSERT INTO _migrations (nome) VALUES (?)');

  for (const nome of listarMigrations()) {
    if (jaAplicada.get(nome) !== undefined) {
      continue;
    }
    const sql = fs.readFileSync(path.join(PASTA_DAS_MIGRATIONS, nome), 'utf8');
    // Transação: se a migration falhar no meio, nada dela fica no banco.
    const aplicar = banco.transaction(() => {
      banco.exec(sql);
      registrar.run(nome);
    });
    aplicar();
  }
}

// Arquivos 'NNN_nome.sql' ordenados pelo número do começo.
function listarMigrations(): string[] {
  const arquivos = fs
    .readdirSync(PASTA_DAS_MIGRATIONS)
    .filter((nome) => /^\d+_.*\.sql$/.test(nome));
  arquivos.sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
  return arquivos;
}
