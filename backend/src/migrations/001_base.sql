-- M1 (Lucas) — RN02, RN04: usuários, catálogo de apps, sessões de uso e alarmes
CREATE TABLE usuarios (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  email         TEXT    NOT NULL UNIQUE,
  apelido       TEXT    NOT NULL,
  senha_hash    TEXT    NOT NULL,
  meta_foco_min INTEGER NOT NULL DEFAULT 50,
  avatar        TEXT    NOT NULL DEFAULT 'padrao',
  criado_em     TEXT    NOT NULL
);
CREATE TABLE aplicativos (              -- catálogo fixo (D13)
  id        TEXT PRIMARY KEY,           -- 'instagram'
  nome      TEXT NOT NULL,
  icone     TEXT NOT NULL,
  categoria TEXT NOT NULL CHECK (categoria IN ('DISTRACAO','PRODUTIVIDADE','ESSENCIAL'))
);
CREATE TABLE sessoes_uso (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  app_id     TEXT    NOT NULL REFERENCES aplicativos(id),
  inicio     TEXT    NOT NULL,
  fim        TEXT                       -- NULL = aberta
);
CREATE UNIQUE INDEX uma_sessao_uso_aberta ON sessoes_uso(usuario_id) WHERE fim IS NULL;  -- RN02
CREATE TABLE alarmes (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario_id     INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  app_id         TEXT    NOT NULL REFERENCES aplicativos(id),
  horario        TEXT    NOT NULL,      -- 'HH:MM'
  ativo          INTEGER NOT NULL DEFAULT 1,
  ultimo_disparo TEXT,
  UNIQUE (usuario_id, app_id)           -- RN04: um alarme por app
);
