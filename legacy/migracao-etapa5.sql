-- Migração Etapa 5: feedback formativo imediato + dados do aluno para exportação direta (Opção B)
-- Executar apenas as colunas ausentes (verificado via PRAGMA table_info antes de aplicar).
ALTER TABLE codigos ADD COLUMN codigo_exibicao TEXT;
ALTER TABLE codigos ADD COLUMN nome_aluno TEXT;
ALTER TABLE codigos ADD COLUMN email_aluno TEXT;
ALTER TABLE avaliacoes ADD COLUMN feedback_formativo TEXT;
