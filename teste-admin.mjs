import assert from 'node:assert/strict';
import { calcularLiberacaoIso, calcularMediasGerais, calcularStatusENotaModulo, carregarMatrizNotas, csvCell, dataIsoRealValida, exportarCalibracaoLote, gerarCsv, obterLimitesTurma, obterStatusLgpd, obterStatusLgpdAsync, regenerarCodigosTurma, salvarFimSemestre } from './src/admin.js';
import { APP_HTML } from './src/app-html.js';
import { ADMIN_HTML } from './src/admin-html.js';

let falhas = 0;
const pendentes = [];
function caso(nome, fn) {
  const p = Promise.resolve().then(fn).then(
    () => console.log('ok   ', nome),
    (e) => { falhas++; console.error('FALHA', nome, '->', e.message); }
  );
  pendentes.push(p);
  return p;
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
    GEMINI_API_KEY: 'chave-teste',
    GEMINI_MODEL: 'gemini-flash',
  });
  assert.equal(vencido.faltando.length, 0);
  assert.equal(vencido.retencao_vencida, true);
  assert.equal(vencido.gemini_ativo, true);

  const semChave = obterStatusLgpd({ GEMINI_PLANO_PAGO: 'true' });
  assert.equal(semChave.gemini_ativo, false);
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
  assert.ok(APP_HTML.includes('notas sem alerta são publicadas automaticamente sem revisão docente prévia'));
  assert.ok(!/<[a-z][^>]*\sonclick\s*=/i.test(APP_HTML));
  assert.ok(ADMIN_HTML.includes('id="btnLgpdBadge"'));
  assert.ok(ADMIN_HTML.includes('id="inpFimSemestre"'));
  assert.ok(!ADMIN_HTML.includes('id="lgpdAlerta"'));
});

caso('calcularMediasGerais e carregarMatrizNotas usam <= 4 consultas para 15 módulos e coincidem em 3 cenários', async () => {
  const mkDb = (modulos, agregados) => {
    let queries = 0;
    return {
      getQueries: () => queries,
      prepare(sql) {
        queries++;
        return {
          bind() { return this; },
          async all() {
            if (sql.includes('FROM modulos m') && !sql.includes('GROUP BY')) return { results: modulos };
            if (sql.includes('FROM codigos')) return { results: [{ hash: 'h1', turma: 'T1', id_publico: 'EST-AAAAAAAA', nome_aluno: 'Ana', email_aluno: 'ana@ufba.br' }] };
            if (sql.includes('FROM sessoes_modulo')) return { results: [] };
            return { results: agregados };
          },
        };
      },
    };
  };
  const passado = '2025-01-01T00:00:00.000Z';
  const mods15 = Array.from({ length: 15 }, (_, i) => ({ id: `m-${i + 1}`, versao: 1, titulo: `M${i + 1}`, fecha_em: passado, duracao_min: 50, arquivado: 0, total_questoes: 5 }));
  const aggs15 = Array.from({ length: 15 }, (_, i) => ({ codigo_hash: 'h1', modulo_id: `m-${i + 1}`, versao: 1, respondidas: 5, pendentes: 0, excecoes: 0, avaliadas: 5, soma_nota: 400 }));
  const db15 = mkDb(mods15, aggs15);
  const mat15 = await carregarMatrizNotas(db15, '');
  assert.ok(db15.getQueries() <= 4, `Esperado <= 4 queries, obteve ${db15.getQueries()}`);
  assert.equal(mat15.linhas[0].media_geral, 80);

  // Cenário 2: 1 exceção -> média em branco (null), status em_avaliacao
  const aggsExc = [...aggs15];
  aggsExc[0] = { ...aggsExc[0], excecoes: 1 };
  const medExc = await calcularMediasGerais(mkDb(mods15, aggsExc), '');
  assert.equal(medExc[0].media_geral, null);
  assert.equal(medExc[0].status, 'em_avaliacao');

  // Cenário 3: módulo arquivado excluído da média
  const modsArq = [
    { id: 'm-1', versao: 1, titulo: 'M1', fecha_em: passado, duracao_min: 50, arquivado: 0, total_questoes: 5 },
    { id: 'm-2', versao: 1, titulo: 'M2', fecha_em: passado, duracao_min: 50, arquivado: 1, total_questoes: 5 },
  ];
  const aggsArq = [{ codigo_hash: 'h1', modulo_id: 'm-1', versao: 1, respondidas: 5, pendentes: 0, excecoes: 0, avaliadas: 5, soma_nota: 450 }];
  const medArq = await calcularMediasGerais(mkDb(modsArq, aggsArq), '');
  assert.equal(medArq[0].media_geral, 90);
});

caso('exportarCalibracaoLote usa consultas agregadas (sem N+1) e inclui conceitos_chave/justificativa_esperada', async () => {
  let queries = 0;
  const mockDb = {
    prepare(sql) {
      queries++;
      return {
        bind() { return this; },
        async first() { return { lote_id: 'LOT-TEST-1', modulo_id: 'm1' }; },
        async all() {
          if (sql.includes('FROM calibracao_amostras ca')) {
            return {
              results: Array.from({ length: 10 }, (_, i) => ({
                id_amostra: `AM-${i}`, lote_id: 'LOT-TEST-1', modulo_id: 'm1',
                enunciado: 'E', conceitos_chave: 'VPL', justificativa_esperada: 'Esp',
                ordem_visual: '["A","B"]', questao_id: `q-${i}`,
                escolha_inicial: 'A', justificativa: 'J', confronto: 'C',
                escolha_final: 'B', replica: 'R', niveis_sugeridos: null,
              })),
            };
          }
          return {
            results: Array.from({ length: 10 }, (_, i) => [
              { questao_id: `q-${i}`, letra: 'A', texto: 'TA', valor: 0 },
              { questao_id: `q-${i}`, letra: 'B', texto: 'TB', valor: 100 },
            ]).flat(),
          };
        },
      };
    },
  };
  const res = await exportarCalibracaoLote(mockDb, new URL('http://localhost/api/admin/calibracao/docente?lote_id=LOT-TEST-1'), 'docente');
  const txt = await res.text();
  const cab = txt.replace(/^\uFEFF/, '').split(/\r?\n/)[0];
  assert.equal(res.status, 200);
  assert.equal(queries, 3); // 1 lote + 1 amostras + 1 alternativas agregadas (sem N+1)
  assert.ok(cab.includes('conceitos_chave') && cab.includes('justificativa_esperada'));
  assert.ok(!/\bia_/i.test(cab) && !/\bnota\b/i.test(cab));
});

caso('regenerarCodigosTurma rejeita lote inteiro se um ID não pertencer à turma', async () => {
  let batchChamado = false;
  const mockDb = {
    prepare() {
      return {
        bind() { return this; },
        async all() {
          return {
            results: [
              { hash: 'a'.repeat(64), hash_acesso: 'a'.repeat(64), id_publico: 'EST-00000001', turma: 'T1' },
              { hash: 'b'.repeat(64), hash_acesso: 'b'.repeat(64), id_publico: 'EST-00000002', turma: 'T2' },
            ],
          };
        },
      };
    },
    async batch() { batchChamado = true; return []; },
  };
  const req = new Request('http://localhost/api/admin/turmas/T1/regenerar-codigos', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      alunos: [
        { id_publico: 'EST-00000001', hash_acesso: 'c'.repeat(64) },
        { id_publico: 'EST-00000002', hash_acesso: 'd'.repeat(64) },
      ],
    }),
  });
  const res = await regenerarCodigosTurma(req, mockDb, 'T1');
  assert.equal(res.status, 400);
  assert.equal(batchChamado, false);
});

caso('liberacao_em adiciona 60 s a fecha_em e nota não libera antes da tolerância', () => {
  const fecha = '2026-12-31T23:59:00.000Z';
  assert.equal(calcularLiberacaoIso(fecha), '2027-01-01T00:00:00.000Z');
  const antes = calcularStatusENotaModulo({
    totalQuestoes: 5, respondidas: 0, avaliadas: 0, fechaEm: fecha,
    agoraMs: Date.parse('2026-12-31T23:59:30.000Z'),
  });
  assert.equal(antes.modulo_liberado, false);
  const depois = calcularStatusENotaModulo({
    totalQuestoes: 5, respondidas: 0, avaliadas: 0, fechaEm: fecha,
    agoraMs: Date.parse('2027-01-01T00:00:00.000Z'),
  });
  assert.equal(depois.modulo_liberado, true);
  assert.equal(depois.nota_modulo, 0);
});

caso('módulo aberto com fuso -03:00 não entra na média', () => {
  // 2026-12-27T10:00:00-03:00 == 2026-12-27T13:00:00.000Z
  const fechaBr = '2026-12-27T10:00:00-03:00';
  const agoraAntesUtc = Date.parse('2026-12-27T12:30:00.000Z');
  const st = calcularStatusENotaModulo({
    totalQuestoes: 5, respondidas: 0, avaliadas: 0, fechaEm: fechaBr, agoraMs: agoraAntesUtc,
  });
  assert.equal(st.modulo_liberado, false);
  assert.equal(st.nota_modulo, null);
});

await Promise.all(pendentes);
console.log('falhas (teste-admin):', falhas);
if (falhas > 0) process.exit(1);
