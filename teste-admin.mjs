import assert from 'node:assert/strict';
import { calcularMediasGerais, csvCell, dataIsoRealValida, gerarCsv, obterLimitesTurma, obterStatusLgpd, obterStatusLgpdAsync, salvarFimSemestre } from './src/admin.js';
import { APP_HTML } from './src/app-html.js';
import { ADMIN_HTML } from './src/admin-html.js';

let falhas = 0;
async function caso(nome, fn) {
  try { await fn(); console.log('ok   ', nome); }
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

caso('dataIsoRealValida valida calendário real AAAA-MM-DD', () => {
  assert.equal(dataIsoRealValida('2026-12-31'), true);
  assert.equal(dataIsoRealValida('2028-02-29'), true);
  assert.equal(dataIsoRealValida('2026-02-30'), false);
  assert.equal(dataIsoRealValida('2026-13-01'), false);
  assert.equal(dataIsoRealValida('31/12/2026'), false);
  assert.equal(dataIsoRealValida(''), false);
});

caso('obterStatusLgpdAsync prioriza D1 configuracoes sobre env.FIM_SEMESTRE e salvarFimSemestre rejeita inválida', async () => {
  const mockDb = {
    prepare(sql) {
      return {
        async first() {
          if (sql.includes('configuracoes')) return { valor: '2027-07-31' };
          return null;
        },
      };
    },
  };
  const st = await obterStatusLgpdAsync({
    DB: mockDb,
    CONTROLADOR_LGPD: 'UFBA',
    CONTATO_LGPD: 'rcmello@ufba.br',
    BASE_LEGAL_LGPD: 'Art. 7º',
    FIM_SEMESTRE: '2025-12-31',
  });
  assert.equal(st.fim_semestre, '2027-07-31');
  assert.equal(st.fim_semestre_origem, 'd1');

  const reqBad = new Request('http://localhost/api/admin/configuracoes/fim-semestre', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fim_semestre: '2026-02-30' }),
  });
  const resBad = await salvarFimSemestre(reqBad, { DB: mockDb });
  assert.equal(resBad.status, 400);
});

caso('tela do aluno tem texto curto no checkbox, modal art. 9º e sem onclick inline', () => {
  assert.ok(APP_HTML.includes('Estou ciente do <button id="btnAbrirLgpd" class="link-btn" type="button">Aviso de Privacidade (LGPD)</button> sobre o uso de dados.'));
  assert.ok(APP_HTML.includes('id="modalLgpd"'));
  assert.ok(APP_HTML.includes('Aviso de Privacidade (LGPD, art. 9º)'));
  assert.ok(APP_HTML.includes('não insira dados pessoais de terceiros nas justificativas'));
  assert.ok(!/<[a-z][^>]*\sonclick\s*=/i.test(APP_HTML));
  assert.ok(ADMIN_HTML.includes('id="btnLgpdBadge"'));
  assert.ok(ADMIN_HTML.includes('id="inpFimSemestre"'));
  assert.ok(!ADMIN_HTML.includes('id="lgpdAlerta"'));
});

caso('calcularMediasGerais agrega 15 módulos em no máximo 2 consultas SQL', async () => {
  let queries = 0;
  const mockDb = {
    prepare(sql) {
      queries++;
      return {
        bind() { return this; },
        async all() {
          if (sql.includes('FROM codigos c') && sql.includes('total_modulos')) {
            return { results: [{ hash: 'h1', turma: 'T1', id_publico: 'EST-AAAAAAAA', nome_aluno: 'Ana', email_aluno: 'ana@ufba.br', total_modulos: 15 }] };
          }
          const rows = Array.from({ length: 15 }, (_, i) => ({
            codigo_hash: 'h1',
            modulo_id: `m-${i + 1}`,
            pendentes: 0,
            excecoes: 0,
            soma_nota: 400,
            total_questoes: 5,
          }));
          return { results: rows };
        },
      };
    },
  };
  const medias = await calcularMediasGerais(mockDb, '');
  assert.equal(queries, 2);
  assert.equal(medias.length, 1);
  assert.equal(medias[0].media_geral, 80);
  assert.equal(medias[0].status, 'consolidado');
});

console.log('falhas (teste-admin):', falhas);
if (falhas > 0) process.exit(1);
