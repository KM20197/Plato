-- Platão — Baseline do schema atual (v1.0.0)
-- Todas as instruções usam IF NOT EXISTS, sem ALTER TABLE.
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS modulos (
  id TEXT NOT NULL,
  versao INTEGER NOT NULL,
  titulo TEXT NOT NULL,
  abre_em TEXT,
  fecha_em TEXT,
  duracao_min INTEGER NOT NULL DEFAULT 50 CHECK (duracao_min BETWEEN 10 AND 240),
  ativo INTEGER NOT NULL DEFAULT 1 CHECK (ativo IN (0, 1)),
  publicado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id, versao)
);

CREATE TABLE IF NOT EXISTS questoes (
  id TEXT PRIMARY KEY,
  modulo_id TEXT NOT NULL,
  versao INTEGER NOT NULL,
  ordem INTEGER NOT NULL DEFAULT 1,
  enunciado TEXT NOT NULL,
  conceitos_chave TEXT NOT NULL DEFAULT '',
  justificativa_esperada TEXT NOT NULL,
  FOREIGN KEY (modulo_id, versao) REFERENCES modulos (id, versao)
);

CREATE TABLE IF NOT EXISTS alternativas (
  questao_id TEXT NOT NULL REFERENCES questoes (id),
  letra TEXT NOT NULL CHECK (letra IN ('A', 'B', 'C', 'D')),
  texto TEXT NOT NULL,
  valor INTEGER NOT NULL CHECK (valor IN (0, 50, 100)),
  confronto TEXT NOT NULL,
  PRIMARY KEY (questao_id, letra)
);

CREATE TABLE IF NOT EXISTS codigos (
  hash TEXT PRIMARY KEY,
  turma TEXT NOT NULL,
  codigo_exibicao TEXT,
  nome_aluno TEXT,
  email_aluno TEXT,
  criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sessoes_modulo (
  codigo_hash TEXT NOT NULL REFERENCES codigos (hash),
  modulo_id TEXT NOT NULL,
  versao INTEGER NOT NULL,
  iniciado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  concluido_em TEXT,
  protocolo TEXT,
  PRIMARY KEY (codigo_hash, modulo_id, versao),
  FOREIGN KEY (modulo_id, versao) REFERENCES modulos (id, versao)
);

CREATE TABLE IF NOT EXISTS tentativas (
  id TEXT PRIMARY KEY,
  codigo_hash TEXT NOT NULL REFERENCES codigos (hash),
  questao_id TEXT NOT NULL REFERENCES questoes (id),
  escolha_inicial TEXT NOT NULL CHECK (escolha_inicial IN ('A', 'B', 'C', 'D')),
  justificativa TEXT NOT NULL,
  confronto TEXT,
  origem_confronto TEXT CHECK (origem_confronto IN ('ia', 'reserva')),
  replica TEXT,
  escolha_final TEXT CHECK (escolha_final IN ('A', 'B', 'C', 'D')),
  tempo_resposta_seg INTEGER,
  colou_texto INTEGER NOT NULL DEFAULT 0 CHECK (colou_texto IN (0, 1)),
  trocas_aba INTEGER NOT NULL DEFAULT 0,
  situacao TEXT NOT NULL DEFAULT 'confronto'
    CHECK (situacao IN ('confronto', 'pendente', 'sugerida', 'publicada', 'validada')),
  criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (codigo_hash, questao_id)
);

CREATE TABLE IF NOT EXISTS avaliacoes (
  tentativa_id TEXT PRIMARY KEY REFERENCES tentativas (id),
  modelo TEXT,
  niveis_sugeridos TEXT,
  niveis_validados TEXT,
  nota REAL,
  flag_revisao INTEGER NOT NULL DEFAULT 0 CHECK (flag_revisao IN (0, 1)),
  motivo_flag TEXT,
  publicado_em TEXT,
  validado_em TEXT,
  contestacao TEXT,
  contestado_em TEXT,
  tentativas_ia INTEGER NOT NULL DEFAULT 0,
  feedback_formativo TEXT
);

CREATE TABLE IF NOT EXISTS uso_diario_ia (
  dia TEXT PRIMARY KEY,
  chamadas INTEGER NOT NULL DEFAULT 0,
  neurons_estimados INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_modulos_ativo ON modulos (ativo, id);
CREATE INDEX IF NOT EXISTS idx_questoes_modulo_versao ON questoes (modulo_id, versao, ordem);
CREATE INDEX IF NOT EXISTS idx_sessoes_codigo ON sessoes_modulo (codigo_hash);
CREATE INDEX IF NOT EXISTS idx_tentativas_situacao ON tentativas (situacao);
CREATE INDEX IF NOT EXISTS idx_tentativas_questao ON tentativas (questao_id);
CREATE INDEX IF NOT EXISTS idx_tentativas_codigo ON tentativas (codigo_hash);
CREATE INDEX IF NOT EXISTS idx_avaliacoes_flag ON avaliacoes (flag_revisao);
