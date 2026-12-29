#!/usr/bin/env node
// Executor E2E seguro para clone limpo (Linux/macOS/Windows).
// Não cria, altera nem apaga .dev.vars ou .wrangler existentes.

import { spawn, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const isWin = process.platform === 'win32';
const wranglerBin = existsSync(path.resolve('node_modules/.bin/wrangler' + (isWin ? '.cmd' : '')))
  ? path.resolve('node_modules/.bin/wrangler' + (isWin ? '.cmd' : ''))
  : (isWin ? 'npx.cmd' : 'npx');
const wranglerPrefix = wranglerBin.endsWith('npx') || wranglerBin.endsWith('npx.cmd') ? ['wrangler'] : [];

const tmpDir = mkdtempSync(path.join(tmpdir(), 'platao-e2e-'));
const persistDir = path.join(tmpDir, 'state');
const tmpDevVars = path.join(tmpDir, 'dev.vars');
const createdConfig = !existsSync(path.resolve('wrangler.toml'));
const cfgPath = createdConfig ? path.join(tmpDir, 'wrangler.toml') : path.resolve('wrangler.toml');

if (createdConfig) {
  let rawCfg = readFileSync(path.resolve('wrangler.example.toml'), 'utf8');
  const absMain = path.resolve('src/worker.js').replace(/\\/g, '/');
  const absMig = path.resolve('migrations').replace(/\\/g, '/');
  rawCfg = rawCfg.replace(/^main\s*=\s*".*"$/m, `main = "${absMain}"`);
  if (/^migrations_dir\s*=/m.test(rawCfg)) {
    rawCfg = rawCfg.replace(/^migrations_dir\s*=\s*".*"$/m, `migrations_dir = "${absMig}"`);
  } else {
    rawCfg = rawCfg.replace(/\[\[d1_databases\]\]/m, `[[d1_databases]]\nmigrations_dir = "${absMig}"`);
  }
  writeFileSync(cfgPath, rawCfg, 'utf8');
}

writeFileSync(tmpDevVars, 'ADMIN_TOKEN=teste\nSESSION_SECRET=0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef\n', 'utf8');

function runWranglerSync(args) {
  execFileSync(wranglerBin, [...wranglerPrefix, ...args], {
    stdio: 'inherit',
    shell: isWin,
  });
}

let devProc = null;
let exitCode = 1;

try {
  console.log('=== Aplicando migrações D1 em diretório temporário ===');
  runWranglerSync(['d1', 'migrations', 'apply', 'tutor', '--local', '--config', cfgPath, '--persist-to', persistDir]);

  console.log('=== Iniciando wrangler dev local na porta 8787 ===');
  devProc = spawn(
    wranglerBin,
    [
      ...wranglerPrefix,
      'dev',
      '--local',
      '--port', '8787',
      '--config', cfgPath,
      '--persist-to', persistDir,
      '--var', 'ADMIN_TOKEN:teste',
      '--var', 'SESSION_SECRET:0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
    ],
    {
      stdio: 'ignore',
      shell: isWin,
    }
  );

  let ready = false;
  for (let i = 0; i < 60; i++) {
    try {
      await fetch('http://127.0.0.1:8787/');
      ready = true;
      break;
    } catch {
      await new Promise((r) => setTimeout(r, 1000));
    }
  }
  if (!ready) {
    throw new Error('Timeout aguardando wrangler dev em http://127.0.0.1:8787');
  }

  console.log('=== Executando teste.mjs ===');
  execFileSync(process.execPath, ['teste.mjs'], {
    stdio: 'inherit',
    env: {
      ...process.env,
      PLATAO_E2E_CONFIG: cfgPath,
      PLATAO_E2E_PERSIST: persistDir,
      ADMIN_TOKEN: 'teste',
    },
  });
  if (process.env.PLATAO_SKIP_CSP !== '1') {
    // Semeia 1 turma, 1 estudante e 1 tentativa avaliada (não revisada) para o Playwright testar calibração cega, regenerar código e edição de textos
    const seedSql = path.join(tmpDir, 'pw-seed.sql');
    const niveisJson = JSON.stringify({
      valor_final: 100, pontos_escolha: 40, pontos_justificativa: 40,
      criterios: {
        conceitos: { nivel: 2, trecho: 'VPL positivo' },
        dados: { nivel: 2, trecho: 'taxa de desconto' },
        comparacao: { nivel: 2, trecho: 'alternativa A' },
        confronto: { nivel: 2, trecho: 'mantive minha decisão' },
      },
      observacao: 'Boa análise.', feedback_formativo: 'Bom domínio conceitual.',
    }).replace(/'/g, "''");
    writeFileSync(seedSql, `
INSERT OR IGNORE INTO codigos (hash, hash_acesso, id_publico, turma, codigo_exibicao, nome_aluno, email_aluno, sessao_rev)
VALUES ('${'1'.repeat(64)}', '${'1'.repeat(64)}', 'EST-AA11BB22', 'Turma PW', NULL, 'Ana PW', 'ana.pw@ufba.br', 0);
INSERT OR IGNORE INTO sessoes_modulo (codigo_hash, modulo_id, versao, iniciado_em, concluido_em, protocolo)
VALUES ('${'1'.repeat(64)}', 'financeira-1', 1, '2026-12-01T10:00:00.000Z', '2026-12-01T10:20:00.000Z', 'PLT-PW01');
INSERT OR IGNORE INTO tentativas (id, codigo_hash, questao_id, escolha_inicial, justificativa, confronto, origem_confronto, replica, escolha_final, ordem_visual, situacao)
VALUES ('pw-tent-1', '${'1'.repeat(64)}', 'financeira-1:1:q1', 'A', 'Justificativa com VPL positivo e taxa de desconto adequada ao caso.', 'Qual o risco?', 'reserva', 'Mantive minha decisão considerando a alternativa.', 'A', '["A","B"]', 'sugerida');
INSERT OR IGNORE INTO avaliacoes (tentativa_id, modelo, niveis_sugeridos, nota, flag_revisao, motivo_flag, status_ia, tentativas_ia)
VALUES ('pw-tent-1', 'mock-ia', '${niveisJson}', 80, 1, 'revisao_teste_pw', 'concluido', 1);
INSERT OR IGNORE INTO modulos (id, versao, titulo, abre_em, fecha_em, duracao_min, ativo, arquivado)
VALUES ('pw-arq', 1, 'Módulo Arquivado PW', '2025-01-01T00:00:00.000Z', '2025-01-02T00:00:00.000Z', 50, 1, 1);
INSERT OR IGNORE INTO questoes (id, modulo_id, versao, ordem, enunciado, conceitos_chave, justificativa_esperada)
VALUES ('pw-arq:1:q1', 'pw-arq', 1, 1, 'Questão arquivada PW.', 'VPL', 'Justificativa esperada PW.');
INSERT OR IGNORE INTO alternativas (questao_id, letra, texto, valor, confronto) VALUES ('pw-arq:1:q1', 'A', 'Aprovar proposta inicial', 100, 'Por que aprovar?');
INSERT OR IGNORE INTO alternativas (questao_id, letra, texto, valor, confronto) VALUES ('pw-arq:1:q1', 'B', 'Adiar proposta inicial', 0, 'Por que adiar?');
INSERT OR IGNORE INTO codigos (hash, hash_acesso, id_publico, turma, codigo_exibicao, nome_aluno, email_aluno, sessao_rev)
VALUES ('${createHash('sha256').update('ARQ-PW-01').digest('hex')}', '${createHash('sha256').update('ARQ-PW-01').digest('hex')}', 'EST-ARQPW001', 'Turma Arq PW', NULL, 'Aluno Arq', 'arqpw@ufba.br', 0);
INSERT OR IGNORE INTO sessoes_modulo (codigo_hash, modulo_id, versao, iniciado_em, concluido_em, protocolo)
VALUES ('${createHash('sha256').update('ARQ-PW-01').digest('hex')}', 'pw-arq', 1, '2025-01-01T10:00:00.000Z', '2025-01-01T10:15:00.000Z', 'PLT-ARQPW1');
INSERT OR IGNORE INTO tentativas (id, codigo_hash, questao_id, escolha_inicial, justificativa, confronto, origem_confronto, replica, escolha_final, ordem_visual, situacao)
VALUES ('pw-arq-t1', '${createHash('sha256').update('ARQ-PW-01').digest('hex')}', 'pw-arq:1:q1', 'A', 'Justificativa arquivada com VPL positivo.', 'Tem certeza?', 'reserva', 'Sim, confirmo.', 'A', '["A","B"]', 'validada');
INSERT OR IGNORE INTO avaliacoes (tentativa_id, modelo, niveis_sugeridos, nota, flag_revisao, validado_em, status_ia, tentativas_ia)
VALUES ('pw-arq-t1', 'mock-ia', '${niveisJson}', 80, 0, '2025-01-01T11:00:00.000Z', 'validado', 1);
`, 'utf8');
    runWranglerSync(['d1', 'execute', 'tutor', '--local', '--config', cfgPath, '--persist-to', persistDir, '--file', seedSql]);

    console.log('=== Executando scripts/teste-csp-playwright.mjs (Chromium real) ===');
    execFileSync(process.execPath, ['scripts/teste-csp-playwright.mjs'], {
      stdio: 'inherit',
      env: {
        ...process.env,
        PLATAO_URL: 'http://127.0.0.1:8787',
        ADMIN_TOKEN: 'teste',
        PLATAO_PW_SEEDED: '1',
      },
    });
  }
  exitCode = 0;
} catch (err) {
  console.error('Erro no E2E:', err.message);
  exitCode = err.status || 1;
} finally {
  if (devProc) {
    try {
      if (isWin) {
        execFileSync('taskkill', ['/PID', String(devProc.pid), '/T', '/F'], { stdio: 'ignore' });
      } else {
        devProc.kill('SIGTERM');
      }
    } catch {}
  }
  try {
    rmSync(tmpDir, { recursive: true, force: true });
  } catch {}
}

process.exit(exitCode);
