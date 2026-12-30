import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';

const RAIZ = path.resolve(import.meta.dirname, '..');
const DIR_MIGRATIONS = path.join(RAIZ, 'migrations');
const ARQ_SNAPSHOT = path.join(RAIZ, 'tests', 'fixtures', 'schema-esperado.json');

function normalizarSql(sql) {
  return String(sql ?? '')
    .replace(/--[^\r\n]*/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extrairSchemaDaCadeia(dirMigrations = DIR_MIGRATIONS) {
  const arquivos = readdirSync(dirMigrations)
    .filter((f) => f.endsWith('.sql'))
    .sort();
  assert.ok(arquivos.length > 0, 'Nenhuma migração encontrada em migrations/');

  const db = new DatabaseSync(':memory:');
  try {
    for (const arq of arquivos) {
      db.exec(readFileSync(path.join(dirMigrations, arq), 'utf8'));
    }

    const objetos = db.prepare(
      "SELECT type, name, tbl_name, sql FROM sqlite_master WHERE type IN ('table', 'index') AND name NOT LIKE 'sqlite_%' ORDER BY type, name"
    ).all();

    const tabelas = {};
    const indices = {};

    for (const obj of objetos) {
      if (obj.type === 'table') {
        const colunas = db.prepare(`PRAGMA table_info("${obj.name}")`).all().map((c) => ({
          name: c.name,
          type: c.type,
          notnull: c.notnull,
          dflt_value: c.dflt_value,
          pk: c.pk,
        }));
        const foreignKeys = db.prepare(`PRAGMA foreign_key_list("${obj.name}")`).all().map((f) => ({
          id: f.id,
          seq: f.seq,
          table: f.table,
          from: f.from,
          to: f.to,
        }));
        tabelas[obj.name] = {
          sql: normalizarSql(obj.sql),
          colunas,
          foreign_keys: foreignKeys,
        };
      } else {
        indices[obj.name] = {
          tbl_name: obj.tbl_name,
          sql: normalizarSql(obj.sql),
        };
      }
    }

    return {
      migrations: arquivos,
      tabelas,
      indices,
    };
  } finally {
    db.close();
  }
}

function verificarAusenciaReferenciaSchemaSql() {
  const permitidos = new Set([
    'tests/schema-equivalencia.mjs',
    'CHANGELOG.md',
  ]);
  const saida = execFileSync('git', ['ls-files'], { cwd: RAIZ, encoding: 'utf8' });
  const arquivos = saida.split(/\r?\n/).filter(Boolean);
  const violacoes = [];

  for (const rel of arquivos) {
    if (permitidos.has(rel)) continue;
    if (rel.startsWith('legacy/')) continue;
    if (rel.endsWith('.png') || rel.endsWith('.svg')) continue;
    const conteudo = readFileSync(path.join(RAIZ, rel), 'utf8');
    if (conteudo.includes('schema.sql')) {
      violacoes.push(rel);
    }
  }

  assert.equal(
    violacoes.length,
    0,
    `Referência(s) indevida(s) a "schema.sql" encontrada(s): ${violacoes.join(', ')}`
  );
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename);
if (isMain) {
  const dirCustom = process.env.PLATAO_MIGRATIONS_DIR || DIR_MIGRATIONS;
  const atual = extrairSchemaDaCadeia(dirCustom);

  if (process.argv.includes('--update-snapshot')) {
    writeFileSync(ARQ_SNAPSHOT, JSON.stringify(atual, null, 2) + '\n', 'utf8');
    console.log('ok    snapshot atualizado:', ARQ_SNAPSHOT);
    process.exit(0);
  }

  const esperado = JSON.parse(readFileSync(ARQ_SNAPSHOT, 'utf8'));
  assert.deepEqual(
    atual,
    esperado,
    'Schema resultante de migrations/ diverge do snapshot tests/fixtures/schema-esperado.json'
  );
  console.log('ok    schema de migrations/ (0001-0005) corresponde exatamente ao snapshot');

  if (!process.env.PLATAO_SKIP_REF_CHECK) {
    verificarAusenciaReferenciaSchemaSql();
    console.log('ok    nenhum arquivo ativo referencia schema.sql');
  }
}
