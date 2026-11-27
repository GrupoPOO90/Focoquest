-- M5 (RPG) — RN18, RN20: missões e conquistas obtidas
CREATE TABLE missoes (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario_id        INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  periodo           TEXT    NOT NULL CHECK (periodo IN ('DIARIA','SEMANAL')),
  tipo              TEXT    NOT NULL,   -- 'MINUTOS_FOCO', 'DIAS_SEM_ESTOURAR', 'SEM_PAUSA_IGNORADA'
  alvo              INTEGER NOT NULL CHECK (alvo > 0),
  progresso         INTEGER NOT NULL DEFAULT 0,
  recompensa_xp     INTEGER NOT NULL,
  recompensa_moedas INTEGER NOT NULL,
  inicio            TEXT    NOT NULL,
  fim               TEXT    NOT NULL,
  estado            TEXT    NOT NULL CHECK (estado IN ('ATIVA','CONCLUIDA','EXPIRADA'))
);
CREATE TABLE conquistas_usuario (
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  codigo     TEXT    NOT NULL,
  obtida_em  TEXT    NOT NULL,
  PRIMARY KEY (usuario_id, codigo)      -- RN20: uma vez só
);
