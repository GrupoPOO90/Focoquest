-- M2 (Rafael) — RN05, RN06, RN08: perfis de bloqueio, pausas e tentativas bloqueadas
CREATE TABLE perfis_bloqueio (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario_id  INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  nome        TEXT    NOT NULL,
  inicio      TEXT    NOT NULL,         -- 'HH:MM'
  fim         TEXT    NOT NULL,         -- fim < inicio = cruza a meia-noite
  dias_semana TEXT    NOT NULL,         -- '1,2,3,4,5' (0 = domingo)
  ativo       INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE perfil_bloqueio_apps (
  perfil_id INTEGER NOT NULL REFERENCES perfis_bloqueio(id) ON DELETE CASCADE,
  app_id    TEXT    NOT NULL REFERENCES aplicativos(id),
  PRIMARY KEY (perfil_id, app_id)
);
CREATE TABLE pausas_bloqueio (          -- RN06
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  perfil_id INTEGER NOT NULL REFERENCES perfis_bloqueio(id) ON DELETE CASCADE,
  inicio    TEXT    NOT NULL,
  fim       TEXT    NOT NULL
);
CREATE TABLE tentativas_bloqueadas (    -- RN08
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario_id   INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  app_id       TEXT    NOT NULL REFERENCES aplicativos(id),
  motivo       TEXT    NOT NULL CHECK (motivo IN ('FOCO','AGENDA','META')),
  ocorrida_em  TEXT    NOT NULL,
  ignorada_em  TEXT,
  liberado_ate TEXT
);
