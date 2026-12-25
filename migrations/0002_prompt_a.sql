-- Migração 0002 — Prompt A (segurança, identidade, concorrência, arquivamento e calibração cega)

-- Item 6: hash_acesso separado do hash imutável, id_publico aleatório e revogação de sessões
ALTER TABLE codigos ADD COLUMN hash_acesso TEXT;
UPDATE codigos SET hash_acesso = hash WHERE hash_acesso IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_codigos_hash_acesso ON codigos (hash_acesso);

ALTER TABLE codigos ADD COLUMN id_publico TEXT;
UPDATE codigos SET id_publico = 'EST-' || upper(hex(randomblob(4))) WHERE id_publico IS NULL OR id_publico = '';
CREATE UNIQUE INDEX IF NOT EXISTS idx_codigos_id_publico ON codigos (id_publico);

ALTER TABLE codigos ADD COLUMN sessao_rev INTEGER NOT NULL DEFAULT 0;
UPDATE codigos SET codigo_exibicao = NULL;

-- Item 4: arquivamento de módulos sem apagar dados
ALTER TABLE modulos ADD COLUMN arquivado INTEGER NOT NULL DEFAULT 0 CHECK (arquivado IN (0, 1));

-- Item 2 e Item 8: ordem visual persistida e lease de reserva para evitar chamadas IA duplicadas
ALTER TABLE tentativas ADD COLUMN ordem_visual TEXT;
ALTER TABLE tentativas ADD COLUMN reservado_em TEXT;

-- Item 8: rate limit de login por IP (somente HMAC)
CREATE TABLE IF NOT EXISTS login_falhas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ip_hmac TEXT NOT NULL,
  criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_login_falhas_ip_data ON login_falhas (ip_hmac, criado_em);

-- Item 10: calibração cega persistida por lote_id e módulo
CREATE TABLE IF NOT EXISTS calibracao_lotes (
  lote_id TEXT PRIMARY KEY,
  modulo_id TEXT NOT NULL,
  criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ativo INTEGER NOT NULL DEFAULT 1 CHECK (ativo IN (0, 1))
);
CREATE INDEX IF NOT EXISTS idx_calibracao_lotes_mod ON calibracao_lotes (modulo_id, ativo);

CREATE TABLE IF NOT EXISTS calibracao_amostras (
  id_amostra TEXT PRIMARY KEY,
  lote_id TEXT NOT NULL REFERENCES calibracao_lotes (lote_id),
  tentativa_id TEXT NOT NULL REFERENCES tentativas (id),
  modulo_id TEXT NOT NULL,
  ordem INTEGER NOT NULL,
  criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_calibracao_amostras_lote ON calibracao_amostras (lote_id, ordem);
