#!/usr/bin/env node
// Etapa 5 — Calibração científica: Kappa ponderado quadrático de Cohen (Node puro, sem dependências externas).
// Uso: node scripts/calcular-kappa.mjs caminho/para/calibracao.csv

import { readFileSync } from 'node:fs';

const CRITERIOS = ['conceitos', 'dados', 'comparacao', 'confronto'];
const N_CATEGORIAS = 4; // níveis 0, 1, 2, 3
const LIMIAR_APROVACAO = 0.70;

function parseCsvLinha(linha, sep) {
  const out = [];
  let cur = '';
  let emAspas = false;
  for (let i = 0; i < linha.length; i++) {
    const ch = linha[i];
    if (emAspas) {
      if (ch === '"' && linha[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') emAspas = false;
      else cur += ch;
    } else {
      if (ch === '"') emAspas = true;
      else if (ch === sep) { out.push(cur); cur = ''; }
      else cur += ch;
    }
  }
  out.push(cur);
  return out;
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

export function analisarCsvCalibracao(conteudoCsv) {
  const limpo = String(conteudoCsv ?? '').replace(/^\uFEFF/, '');
  const linhas = limpo.split(/\r?\n/).filter((l) => l.trim() !== '');
  if (linhas.length < 2) {
    throw new Error('CSV vazio ou sem linhas de dados.');
  }
  const sep = linhas[0].includes(';') && !linhas[0].includes(',') ? ';' : ',';
  const cab = parseCsvLinha(linhas[0], sep).map((c) => c.trim().toLowerCase());

  const idx = {};
  for (const c of CRITERIOS) {
    const iIa = cab.indexOf(`ia_${c}`);
    const iDoc = cab.indexOf(`doc_${c}`);
    if (iIa === -1 || iDoc === -1) {
      throw new Error(`Colunas obrigatórias ausentes para "${c}": espere ia_${c} e doc_${c}.`);
    }
    idx[c] = { ia: iIa, doc: iDoc };
  }

  const porCriterio = Object.fromEntries(CRITERIOS.map((c) => [c, []]));
  const todosPares = [];

  for (let i = 1; i < linhas.length; i++) {
    const cols = parseCsvLinha(linhas[i], sep);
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

  const resultados = {};
  for (const c of CRITERIOS) {
    const k = calcularKappaQuadratico(porCriterio[c]);
    const abaixo = k !== null && k < LIMIAR_APROVACAO;
    resultados[c] = {
      n: porCriterio[c].length,
      kappa: k,
      abaixo_limiar: abaixo,
      matriz: construirMatrizConfusao(porCriterio[c]),
    };
  }
  const kappaGlobal = calcularKappaQuadratico(todosPares);
  const criteriosAbaixo = CRITERIOS.filter((c) => resultados[c].abaixo_limiar);
  const parecer = (kappaGlobal !== null && kappaGlobal >= LIMIAR_APROVACAO && criteriosAbaixo.length === 0)
    ? 'Aprovado'
    : 'Requer ajuste de prompt/modelo';

  return { criterios: resultados, criterios_abaixo: criteriosAbaixo, global: { n: todosPares.length, kappa: kappaGlobal }, parecer };
}

const isMain = process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop());
if (isMain && process.argv[2]) {
  const arq = process.argv[2];
  const rel = analisarCsvCalibracao(readFileSync(arq, 'utf8'));
  console.log('=== Calibração Platão — Kappa Ponderado Quadrático de Cohen ===');
  for (const c of CRITERIOS) {
    const r = rel.criterios[c];
    const fmt = r.kappa === null ? '—' : r.kappa.toFixed(4);
    const alerta = r.abaixo_limiar ? '  [ABAIXO DE 0.70 — ajustar prompt]' : '';
    console.log(`- ${c.padEnd(12)} : κ = ${fmt} (n = ${r.n})${alerta}`);
    imprimirMatriz(c, r.matriz);
  }
  console.log('--------------------------------------------------------------');
  const fmtG = rel.global.kappa === null ? '—' : rel.global.kappa.toFixed(4);
  console.log(`GLOBAL         : κ = ${fmtG} (n = ${rel.global.n} pares)`);
  console.log(`PARECER        : ${rel.parecer} (limiar: >= ${LIMIAR_APROVACAO.toFixed(2)})`);
}
