import assert from 'node:assert/strict';
import { csvCell, gerarCsv, obterLimitesTurma } from './src/admin.js';

let falhas = 0;
function caso(nome, fn) {
  try { fn(); console.log('ok   ', nome); }
  catch (e) { falhas++; console.error('FALHA', nome, '->', e.message); }
}

caso('limites padrão são 55 por turma e 110 por semestre', () => {
  const l = obterLimitesTurma({});
  assert.equal(l.maxTurma, 55);
  assert.equal(l.maxSemestre, 110);
});

caso('csvCell protege contra formula injection e escapa aspas/vírgula', () => {
  assert.equal(csvCell('=SUM(A1:A2)', ','), "'=SUM(A1:A2)");
  assert.equal(csvCell('+cmd', ','), "'+cmd");
  assert.equal(csvCell('Silva, "João"', ','), '"Silva, ""João"""');
  assert.equal(csvCell('Gestão 2026A', ';'), 'Gestão 2026A');
});

caso('gerarCsv inclui BOM UTF-8 e separador escolhido', () => {
  const csv = gerarCsv(['turma', 'nota'], [['Gestão', '82,5']], ';');
  assert.ok(csv.startsWith('\uFEFFturma;nota\r\nGestão;82,5'));
});

console.log('falhas (teste-admin):', falhas);
if (falhas > 0) process.exit(1);
