import assert from 'node:assert/strict';
import { csvCell, gerarCsv, obterLimitesTurma, obterStatusLgpd } from './src/admin.js';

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

caso('obterStatusLgpd sinaliza variáveis ausentes e calcula retenção de 12 meses', () => {
  const vazio = obterStatusLgpd({});
  assert.equal(vazio.faltando.length, 4);
  assert.equal(vazio.retencao_vencida, false);
  assert.equal(vazio.gemini_ativo, false);

  const vencido = obterStatusLgpd({
    CONTROLADOR_LGPD: 'UFBA',
    CONTATO_LGPD: 'dpo@ufba.br',
    BASE_LEGAL_LGPD: 'Art. 7º, III',
    FIM_SEMESTRE: '2020-12-31T23:59:59.000Z',
    GEMINI_PLANO_PAGO: 'true',
  });
  assert.equal(vencido.faltando.length, 0);
  assert.equal(vencido.retencao_vencida, true);
  assert.equal(vencido.gemini_ativo, true);
});

console.log('falhas (teste-admin):', falhas);
if (falhas > 0) process.exit(1);
