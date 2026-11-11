-- M3 (Vitória) — RN09, RN10, RN11, RN13: metas diárias, sessões de foco, dias cumpridos e amizades
CREATE TABLE limites_diarios (
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  app_id     TEXT    NOT NULL REFERENCES aplicativos(id),
  minutos    INTEGER NOT NULL CHECK (minutos > 0),
  PRIMARY KEY (usuario_id, app_id)
);
CREATE TABLE sessoes_foco (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario_id   INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  modo         TEXT    NOT NULL CHECK (modo IN ('POMODORO_25','POMODORO_50')),
  estado       TEXT    NOT NULL CHECK (estado IN ('FOCO','PAUSA','CONCLUIDA','INTERROMPIDA')),
  inicio       TEXT    NOT NULL,
  encerrada_em TEXT,
  minutos_foco INTEGER NOT NULL DEFAULT 0
);
CREATE UNIQUE INDEX uma_sessao_foco_ativa ON sessoes_foco(usuario_id) WHERE estado IN ('FOCO','PAUSA');  -- RN11
CREATE TABLE dias_cumpridos (
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  dia        TEXT    NOT NULL,          -- 'YYYY-MM-DD' local
  PRIMARY KEY (usuario_id, dia)
);
CREATE TABLE amizades (                 -- opcional (RN13)
  usuario_a INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  usuario_b INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  desde     TEXT    NOT NULL,
  PRIMARY KEY (usuario_a, usuario_b),
  CHECK (usuario_a < usuario_b)
);
