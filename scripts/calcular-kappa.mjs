#!/usr/bin/env node
// Etapa 5 — Calibração científica: Kappa ponderado quadrático de Cohen (Node puro, sem dependências externas).
// Uso (dois arquivos — calibracao cega):
//   node scripts/calcular-kappa.mjs calibracao_docente_cega.csv calibracao_ia_chave.csv
// Uso (arquivo único — compatibilidade):
//   node scripts/calcular-kappa.mjs calibracao.csv

import { readFileSync } from 'node:fs';

const CRITERIOS = ['conceitos', 'dados', 'comparacao', 'confronto'];
const N_CATEGORIAS = 4; // níveis 0, 1, 2, 3
const LIMIAR_APROVACAO = 0.70;

// Parser RFC-4180 que suporta campos entre aspas com múltiplas linhas.
export function parseCsvCompleto(conteudo) {
  const txt = String(conteudo ?? '').replace(/^\uFEFF/, '');
  const primeiraLinhaFim = txt.search(/\r?\n/);
  const amostraCab = primeiraLinhaFim === -1 ? txt : txt.slice(0, primeiraLinhaFim);
  const sep = amostraCab.includes(';') && !amostraCab.includes(',') ? ';' : ',';

  const rows = [];
  let row = [];
  let cur = '';
  let emAspas = false;

  for (let i = 0; i < txt.length; i++) {
    const ch = txt[i];
    if (emAspas) {
      if (ch === '"' && txt[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') emAspas = false;
      else cur += ch;
    } else {
      if (ch === '"') emAspas = true;
      else if (ch === sep) { row.push(cur); cur = ''; }
      else if (ch === '\r') { /* ignora CR antes de LF */ }
      else if (ch === '\n') {
        row.push(cur);
        if (row.some((c) => c.trim() !== '')) rows.push(row);
        row = [];
        cur = '';
      } else {
        cur += ch;
      }
    }
  }
  row.push(cur);
  if (row.some((c) => c.trim() !== '')) rows.push(row);
  return rows;
}

export function calcularKappaQuadratico(pares) {
  const n = pares.length;
  if (n === 0) return null;

  const O = Array.from({ length: N_CATEGORIAS }, () => Array(N_CATEGORIAS).fill(0));
  const histA = Array(N_CATEGORIAS).fill(0);
  const histB = Array(N_CATEGORIAS).fill(0);

  for (const [a, b] of pares) {
    if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || a > 3 || b < 0 || b > 3) continue;
    O[a][b]++;
    histA[a]++;
    histB[b]++;
  }

  const total = histA.reduce((s, v) => s + v, 0);
  if (total === 0) return null;

  const maxDiffSq = (N_CATEGORIAS - 1) ** 2;
  let num = 0;
  let den = 0;

  for (let i = 0; i < N_CATEGORIAS; i++) {
    for (let j = 0; j < N_CATEGORIAS; j++) {
      const w = ((i - j) ** 2) / maxDiffSq;
      const e = (histA[i] * histB[j]) / total;
      num += w * O[i][j];
      den += w * e;
    }
  }

  if (den === 0) return num === 0 ? 1 : 0;
  return Math.round((1 - (num / den)) * 10000) / 10000;
}

export function construirMatrizConfusao(pares) {
  const M = Array.from({ length: N_CATEGORIAS }, () => Array(N_CATEGORIAS).fill(0));
  for (const [a, b] of pares) {
    if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || a > 3 || b < 0 || b > 3) continue;
    M[a][b]++;
  }
  return M;
}

function imprimirMatriz(titulo, M) {
  console.log(`  Matriz de confusão — ${titulo} (linhas=IA, cols=Docente):`);
  console.log('        D0  D1  D2  D3');
  for (let i = 0; i < N_CATEGORIAS; i++) {
    const vals = M[i].map((v) => String(v).padStart(3, ' ')).join(' ');
    console.log(`  IA${i}  ${vals}`);
  }
}

function finalizarRelatorio(porCriterio, todosPares, loteId = null) {
  const resultados = {};
  for (const c of CRITERIOS) {
    const k = calcularKappaQuadratico(porCriterio[c]);
    const abaixo = k !== null && k < LIMIAR_APROVACAO;
    resultados[c] = {
      n: porCriterio[c].length,
      kappa: k,
      abaixo_limiar: abaixo,
      parecer: (k !== null && k >= LIMIAR_APROVACAO) ? 'Aprovado' : 'Requer ajuste de prompt/modelo',
      matriz: construirMatrizConfusao(porCriterio[c]),
    };
  }
  const kappaGlobal = calcularKappaQuadratico(todosPares);
  const criteriosAbaixo = CRITERIOS.filter((c) => resultados[c].abaixo_limiar);
  const parecer = (kappaGlobal !== null && kappaGlobal >= LIMIAR_APROVACAO && criteriosAbaixo.length === 0)
    ? 'Aprovado'
    : 'Requer ajuste de prompt/modelo';

  return { lote_id: loteId, criterios: resultados, criterios_abaixo: criteriosAbaixo, global: { n: todosPares.length, kappa: kappaGlobal }, parecer };
}

export function analisarDoisCsvsCalibracao(csvDocente, csvIa) {
  const rowsDoc = parseCsvCompleto(csvDocente);
  const rowsIa = parseCsvCompleto(csvIa);
  if (rowsDoc.length < 2 || rowsIa.length < 2) {
    throw new Error('Ambos os CSVs devem conter cabeçalho e ao menos uma linha de dados.');
  }

  const cabDoc = rowsDoc[0].map((c) => c.trim().toLowerCase());
  const cabIa = rowsIa[0].map((c) => c.trim().toLowerCase());

  // Aborta se o CSV do docente contiver qualquer coluna ia_
  const colIaNoDoc = cabDoc.filter((c) => c.startsWith('ia_'));
  if (colIaNoDoc.length) {
    throw new Error(`CSV do docente não é cego! Encontrada(s) coluna(s) da IA: ${colIaNoDoc.join(', ')}.`);
  }

  const iIdDoc = cabDoc.indexOf('id_amostra');
  const iLoteDoc = cabDoc.indexOf('lote_id');
  const iIdIa = cabIa.indexOf('id_amostra');
  const iLoteIa = cabIa.indexOf('lote_id');
  if (iIdDoc === -1 || iIdIa === -1) throw new Error('Coluna "id_amostra" obrigatória nos dois arquivos.');

  // Valida que os dois arquivos pertencem ao mesmo lote_id
  let loteId = null;
  if (iLoteDoc !== -1 && iLoteIa !== -1) {
    const lotesDoc = [...new Set(rowsDoc.slice(1).map((r) => (r[iLoteDoc] ?? '').trim()).filter(Boolean))];
    const lotesIa = [...new Set(rowsIa.slice(1).map((r) => (r[iLoteIa] ?? '').trim()).filter(Boolean))];
    if (lotesDoc.length !== 1 || lotesIa.length !== 1 || lotesDoc[0] !== lotesIa[0]) {
      throw new Error(`Lotes incompatíveis! Docente: [${lotesDoc.join(', ')}] vs IA: [${lotesIa.join(', ')}].`);
    }
    loteId = lotesDoc[0];
  }

  const mapaIa = new Map();
  for (const r of rowsIa.slice(1)) {
    const id = (r[iIdIa] ?? '').trim();
    if (!id) continue;
    const vals = {};
    for (const c of CRITERIOS) {
      const idx = cabIa.indexOf(`ia_${c}`);
      if (idx === -1) throw new Error(`Coluna "ia_${c}" ausente no CSV da IA.`);
      vals[c] = (r[idx] ?? '').trim();
    }
    mapaIa.set(id, vals);
  }

  const porCriterio = Object.fromEntries(CRITERIOS.map((c) => [c, []]));
  const todosPares = [];

  for (const r of rowsDoc.slice(1)) {
    const id = (r[iIdDoc] ?? '').trim();
    const rowIa = mapaIa.get(id);
    if (!id || !rowIa) continue;
    for (const c of CRITERIOS) {
      const idxDoc = cabDoc.indexOf(`doc_${c}`);
      if (idxDoc === -1) throw new Error(`Coluna "doc_${c}" ausente no CSV do docente.`);
      const rawDoc = (r[idxDoc] ?? '').trim();
      const rawIa = rowIa[c];
      if (rawDoc === '' || rawIa === '') continue;
      const doc = Number(rawDoc);
      const ia = Number(rawIa);
      if (Number.isInteger(ia) && Number.isInteger(doc) && ia >= 0 && ia <= 3 && doc >= 0 && doc <= 3) {
        porCriterio[c].push([ia, doc]);
        todosPares.push([ia, doc]);
      }
    }
  }

  return finalizarRelatorio(porCriterio, todosPares, loteId);
}

export function analisarCsvCalibracao(conteudoCsv) {
  const rows = parseCsvCompleto(conteudoCsv);
  if (rows.length < 2) throw new Error('CSV vazio ou sem linhas de dados.');
  const cab = rows[0].map((c) => c.trim().toLowerCase());
  const idx = {};
  for (const c of CRITERIOS) {
    const iIa = cab.indexOf(`ia_${c}`);
    const iDoc = cab.indexOf(`doc_${c}`);
    if (iIa === -1 || iDoc === -1) throw new Error(`Colunas obrigatórias ausentes para "${c}": espere ia_${c} e doc_${c}.`);
    idx[c] = { ia: iIa, doc: iDoc };
  }
  const porCriterio = Object.fromEntries(CRITERIOS.map((c) => [c, []]));
  const todosPares = [];
  for (const cols of rows.slice(1)) {
    for (const c of CRITERIOS) {
      const rawIa = (cols[idx[c].ia] ?? '').trim();
      const rawDoc = (cols[idx[c].doc] ?? '').trim();
      if (rawIa === '' || rawDoc === '') continue;
      const ia = Number(rawIa);
      const doc = Number(rawDoc);
      if (Number.isInteger(ia) && Number.isInteger(doc) && ia >= 0 && ia <= 3 && doc >= 0 && doc <= 3) {
        porCriterio[c].push([ia, doc]);
        todosPares.push([ia, doc]);
      }
    }
  }
  return finalizarRelatorio(porCriterio, todosPares, null);
}

const isMain = process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop());
if (isMain && process.argv[2]) {
  const rel = process.argv[3]
    ? analisarDoisCsvsCalibracao(readFileSync(process.argv[2], 'utf8'), readFileSync(process.argv[3], 'utf8'))
    : analisarCsvCalibracao(readFileSync(process.argv[2], 'utf8'));

  console.log('=== Calibração Platão — Kappa Ponderado Quadrático de Cohen ===');
  if (rel.lote_id) console.log(`Lote: ${rel.lote_id}`);
  for (const c of CRITERIOS) {
    const r = rel.criterios[c];
    const fmt = r.kappa === null ? '—' : r.kappa.toFixed(4);
    const alerta = r.abaixo_limiar ? '  [ABAIXO DE 0.70 — ajustar prompt]' : '';
    console.log(`- ${c.padEnd(12)} : κ = ${fmt} (n = ${r.n}) · ${r.parecer}${alerta}`);
    imprimirMatriz(c, r.matriz);
  }
  console.log('--------------------------------------------------------------');
  const fmtG = rel.global.kappa === null ? '—' : rel.global.kappa.toFixed(4);
  console.log(`GLOBAL         : κ = ${fmtG} (n = ${rel.global.n} pares)`);
  console.log(`PARECER        : ${rel.parecer} (limiar: >= ${LIMIAR_APROVACAO.toFixed(2)})`);
}
