#!/usr/bin/env node
// Executor E2E seguro para clone limpo (Linux/macOS/Windows).
// Não cria, altera nem apaga .dev.vars ou .wrangler existentes.

import { spawn, execFileSync } from 'node:child_process';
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
    console.log('=== Executando scripts/teste-csp-playwright.mjs (Chromium real) ===');
    execFileSync(process.execPath, ['scripts/teste-csp-playwright.mjs'], {
      stdio: 'inherit',
      env: {
        ...process.env,
        PLATAO_URL: 'http://127.0.0.1:8787',
        ADMIN_TOKEN: 'teste',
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
