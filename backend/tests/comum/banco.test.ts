// Comum — RN02, RN11, D13: o banco também garante parte das regras.
import { describe, expect, it } from 'vitest';
import { aplicarMigrations } from '../../src/comum/banco.js';
import { criarBancoDeTeste } from '../apoio/banco.js';

const AGORA = '2026-11-15T12:00:00.000Z';

describe('Banco — migrations', () => {
  it('aplica as migrations uma vez só, mesmo rodando de novo', () => {
    const banco = criarBancoDeTeste();
    aplicarMigrations(banco);
    aplicarMigrations(banco);
    const nomes = banco.prepare('SELECT nome FROM _migrations ORDER BY nome').pluck().all();
    expect(nomes).toEqual([
      '001_base.sql',
      '010_bloqueio.sql',
      '020_metas.sql',
      '021_foco_inicio_da_pausa.sql',
      '030_personagem.sql',
      '040_missoes.sql',
      '050_apps_android.sql',
      '060_regras_web_agendadas.sql',
      '070_limites_aberturas.sql',
      '080_limites_aberturas_web.sql',
    ]);
  });
});

describe('RN02 — sessões de uso no banco', () => {
  it('não aceita duas sessões de uso abertas para o mesmo usuário', () => {
    const banco = criarBancoDeTeste();
    const abrir = banco.prepare(
      'INSERT INTO sessoes_uso (usuario_id, app_id, inicio) VALUES (1, ?, ?)',
    );
    abrir.run('instagram', AGORA);
    expect(() => abrir.run('tiktok', AGORA)).toThrow(/UNIQUE/);
  });

  it('aceita uma nova sessão depois que a anterior foi fechada', () => {
    const banco = criarBancoDeTeste();
    banco
      .prepare(
        "INSERT INTO sessoes_uso (usuario_id, app_id, inicio, fim) VALUES (1, 'instagram', ?, ?)",
      )
      .run(AGORA, AGORA);
    const abrir = banco.prepare(
      "INSERT INTO sessoes_uso (usuario_id, app_id, inicio) VALUES (1, 'tiktok', ?)",
    );
    expect(() => abrir.run(AGORA)).not.toThrow();
  });
});

describe('RN11 — sessões de foco no banco', () => {
  it('não aceita duas sessões de foco ativas para o mesmo usuário', () => {
    const banco = criarBancoDeTeste();
    const iniciar = banco.prepare(
      "INSERT INTO sessoes_foco (usuario_id, modo, estado, inicio) VALUES (1, 'POMODORO_25', ?, ?)",
    );
    iniciar.run('FOCO', AGORA);
    expect(() => iniciar.run('PAUSA', AGORA)).toThrow(/UNIQUE/);
  });

  it('sessões encerradas não contam como ativas', () => {
    const banco = criarBancoDeTeste();
    const iniciar = banco.prepare(
      "INSERT INTO sessoes_foco (usuario_id, modo, estado, inicio) VALUES (1, 'POMODORO_25', ?, ?)",
    );
    iniciar.run('CONCLUIDA', AGORA);
    iniciar.run('INTERROMPIDA', AGORA);
    expect(() => iniciar.run('FOCO', AGORA)).not.toThrow();
  });
});

describe('D13 — catálogo de apps', () => {
  it('recusa categoria inválida', () => {
    const banco = criarBancoDeTeste();
    const inserir = banco.prepare(
      "INSERT INTO aplicativos (id, nome, icone, categoria) VALUES ('rede', 'Rede', 'RE', 'JOGOS')",
    );
    expect(() => inserir.run()).toThrow(/CHECK/);
  });

  it('o seed cria o usuário de demonstração e os 10 apps', () => {
    const banco = criarBancoDeTeste();
    const usuario = banco
      .prepare('SELECT apelido, email, meta_foco_min FROM usuarios WHERE id = 1')
      .get();
    expect(usuario).toEqual({
      apelido: 'foquinha',
      email: 'demo@focoquest.dev',
      meta_foco_min: 50,
    });
    const total = banco.prepare('SELECT COUNT(*) FROM aplicativos').pluck().get();
    expect(total).toBe(10);
  });

  it('o banco recusa referência a um app que não existe', () => {
    const banco = criarBancoDeTeste();
    const abrir = banco.prepare(
      "INSERT INTO sessoes_uso (usuario_id, app_id, inicio) VALUES (1, 'nao-existe', ?)",
    );
    expect(() => abrir.run(AGORA)).toThrow(/FOREIGN KEY/);
  });
});
