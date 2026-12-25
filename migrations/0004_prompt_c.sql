-- Migração 0004 — Prompt C (configurações editáveis no /admin, incluindo fim_semestre)
CREATE TABLE IF NOT EXISTS configuracoes (
  chave TEXT PRIMARY KEY,
  valor TEXT NOT NULL,
  atualizado_em TEXT NOT NULL
);
