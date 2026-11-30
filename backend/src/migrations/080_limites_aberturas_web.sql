CREATE TABLE limites_aberturas_web (
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  tipo TEXT NOT NULL CHECK (tipo IN ('sites', 'palavras')),
  valor TEXT NOT NULL,
  quantidade INTEGER NOT NULL CHECK (quantidade > 0),
  PRIMARY KEY (usuario_id, tipo, valor)
);

CREATE TABLE aberturas_web (
  usuario_id INTEGER NOT NULL,
  tipo TEXT NOT NULL,
  valor TEXT NOT NULL,
  dia TEXT NOT NULL,
  quantidade INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (usuario_id, tipo, valor, dia),
  FOREIGN KEY (usuario_id, tipo, valor) REFERENCES limites_aberturas_web(usuario_id, tipo, valor) ON DELETE CASCADE
);
