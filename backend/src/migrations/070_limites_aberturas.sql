CREATE TABLE limites_aberturas (
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  app_id TEXT NOT NULL REFERENCES aplicativos(id),
  quantidade INTEGER NOT NULL CHECK (quantidade > 0),
  PRIMARY KEY (usuario_id, app_id)
);
