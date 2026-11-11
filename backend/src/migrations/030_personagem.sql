-- M4 (RPG) — RN14, RN15, RN16, RN17: personagem, catálogo da loja e inventário
-- Simplificação 4 do CLAUDE.md: tabela personagens no lugar de lancamentos_personagem.
CREATE TABLE personagens (
  usuario_id INTEGER PRIMARY KEY REFERENCES usuarios(id) ON DELETE CASCADE,
  xp_total   INTEGER NOT NULL DEFAULT 0,
  xp_hoje    INTEGER NOT NULL DEFAULT 0,
  dia_do_xp  TEXT,                       -- dia local ('YYYY-MM-DD') a que xp_hoje se refere
  hp         INTEGER NOT NULL DEFAULT 100 CHECK (hp BETWEEN 0 AND 100),
  moedas     INTEGER NOT NULL DEFAULT 0 CHECK (moedas >= 0),
  exausto    INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE itens (                    -- catálogo da loja no seed (D21)
  id     TEXT    PRIMARY KEY,
  nome   TEXT    NOT NULL,
  tipo   TEXT    NOT NULL CHECK (tipo IN ('COSMETICO','POCAO')),
  espaco TEXT,                          -- 'CABECA', 'ARMA', 'CAPA'; NULL na poção
  preco  INTEGER NOT NULL CHECK (preco > 0)
);
CREATE TABLE inventario (
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  item_id    TEXT    NOT NULL REFERENCES itens(id),
  quantidade INTEGER NOT NULL DEFAULT 1 CHECK (quantidade >= 0),
  equipado   INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (usuario_id, item_id)
);
