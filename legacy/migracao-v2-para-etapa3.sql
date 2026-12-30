-- Migração incremental do schema v2 (Etapa 1 v2 / Etapa 2) para Etapa 3
-- Execute apenas se o banco D1 já foi criado com o schema.sql da Etapa 1 v2.
-- Bancos novos podem executar diretamente o schema.sql da Etapa 3.
ALTER TABLE avaliacoes ADD COLUMN tentativas_ia INTEGER NOT NULL DEFAULT 0;
