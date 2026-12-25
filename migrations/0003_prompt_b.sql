-- Migração 0003 — Prompt B (resposta docente, modo econômico, locking paralelo e log administrativo)

-- Item 1: resposta obrigatória do docente ao resolver contestação
ALTER TABLE avaliacoes ADD COLUMN resposta_docente TEXT;

-- Item 4: modo econômico de confronto por módulo e uso real de tokens
ALTER TABLE modulos ADD COLUMN modo_economico INTEGER NOT NULL DEFAULT 0 CHECK (modo_economico IN (0, 1));
ALTER TABLE uso_diario_ia ADD COLUMN tokens_entrada INTEGER NOT NULL DEFAULT 0;
ALTER TABLE uso_diario_ia ADD COLUMN tokens_saida INTEGER NOT NULL DEFAULT 0;

-- Item 5: locking paralelo para correção por IA (expiração de 5 min)
ALTER TABLE avaliacoes ADD COLUMN status_ia TEXT NOT NULL DEFAULT 'pendente';
ALTER TABLE avaliacoes ADD COLUMN ia_lock_em TEXT;
UPDATE avaliacoes SET status_ia = 'concluido' WHERE nota IS NOT NULL AND validado_em IS NULL AND status_ia = 'pendente';
UPDATE avaliacoes SET status_ia = 'validado' WHERE validado_em IS NOT NULL AND status_ia = 'pendente';
CREATE INDEX IF NOT EXISTS idx_avaliacoes_status_ia ON avaliacoes (status_ia, ia_lock_em);

-- Item 7: auditoria de edição de textos após respostas
CREATE TABLE IF NOT EXISTS log_admin (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  acao TEXT NOT NULL,
  entidade TEXT NOT NULL,
  entidade_id TEXT NOT NULL,
  dados_anteriores TEXT,
  criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_log_admin_entidade ON log_admin (entidade, entidade_id);
