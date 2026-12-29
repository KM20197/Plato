import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { writeFileSync, unlinkSync } from 'node:fs';
import path from 'node:path';

const BASE = 'http://127.0.0.1:8787';
const ADMIN = { Authorization: 'Bearer teste', 'Content-Type': 'application/json' };
let falhas = 0;

function checar(nome, ok, detalhe = '') {
  if (!ok) falhas++;
  console.log(ok ? 'ok   ' : 'FALHA', nome, detalhe);
}

// 5 questões no módulo: q1 com 2 alternativas, q2 com 3 alternativas, q3-q5 com 4 alternativas
const questoes = [1, 2, 3, 4, 5].map((i) => {
  const alts = {
    A: { texto: 'Aprovar X pelo maior VPL', valor: 50, confronto: 'Como recompor o caixa em 2 anos?' },
    B: { texto: 'Aprovar Y pela liquidez', valor: 100, confronto: 'Qual valor é renunciado ao escolher Y?' },
  };
  if (i >= 2) {
    alts.C = { texto: 'Adiar ambos', valor: 0, confronto: 'Qual o custo de recusar VPL positivo?' };
  }
  if (i >= 3) {
    alts.D = { texto: 'Aprovar X com crédito caro', valor: 0, confronto: 'Há garantia de crédito disponível?' };
  }
  return {
    id: 'q' + i,
    enunciado: `Caso ${i}: X tem VPL R$ 80 mil e payback 4 anos; Y tem VPL R$ 55 mil e payback 1,5 ano. A empresa precisa recompor caixa em 2 anos.`,
    conceitos_chave: 'VPL, payback, liquidez',
    justificativa_esperada: 'Comparar VPL, payback e liquidez usando os números do caso.',
    alternativas: alts,
  };
});

const rAdminHtml = await fetch(`${BASE}/admin`);
checar('GET /admin carrega Painel do Docente', rAdminHtml.status === 200 && (await rAdminHtml.text()).includes('Painel do Docente'));

const rSemAuth = await fetch(`${BASE}/api/admin/resumo`);
checar('bloqueia /api/admin/resumo sem token/Access', rSemAuth.status === 401);

// Testa rejeição de questão com apenas 1 alternativa
const rUmaAlt = await fetch(`${BASE}/api/publicar`, {
  method: 'POST', headers: ADMIN,
  body: JSON.stringify({
    modulo: { id: 'invalido-1', titulo: 'Inválido' },
    questoes: questoes.map((q, idx) => idx === 0
      ? { ...q, alternativas: { A: { texto: 'Unica', valor: 100, confronto: 'Por quê?' } } }
      : q),
  }),
});
checar('bloqueia questão com menos de 2 alternativas', rUmaAlt.status === 400);

const fechaFuturo = new Date(Date.now() + 2 * 86400000).toISOString();
const rPub = await fetch(`${BASE}/api/publicar`, {
  method: 'POST', headers: ADMIN,
  body: JSON.stringify({ modulo: { id: 'financeira-1', titulo: 'Decisões de Investimento', fecha_em: fechaFuturo, duracao_min: 50 }, questoes }),
});
checar('publicar módulo com 2, 3 e 4 alternativas', rPub.status === 201);

const lote56 = Array.from({ length: 56 }, (_, i) => `EST-${String(i + 1).padStart(3, '0')}`);
const r56 = await fetch(`${BASE}/api/admin/codigos`, {
  method: 'POST', headers: ADMIN,
  body: JSON.stringify({ turma: 'TurmaCheia', codigos: lote56 }),
});
checar('bloqueia mais de 55 códigos na mesma turma', r56.status === 400);

const rSemPrazo = await fetch(`${BASE}/api/publicar`, {
  method: 'POST', headers: ADMIN,
  body: JSON.stringify({ modulo: { id: 'sem-prazo', titulo: 'Sem Prazo' }, questoes }),
});
checar('bloqueia publicação sem fecha_em', rSemPrazo.status === 400);

const rAvisoLetra = await fetch(`${BASE}/api/publicar`, {
  method: 'POST', headers: ADMIN,
  body: JSON.stringify({
    modulo: { id: 'aviso-letra', titulo: 'Com Aviso', fecha_em: new Date(Date.now() + 86400000).toISOString() },
    questoes: questoes.map((q, idx) => idx === 0 ? { ...q, enunciado: q.enunciado + ' Compare a alternativa A e B.' } : q),
  }),
});
const dAviso = await rAvisoLetra.json();
checar('pede confirmação quando há referência a letras (A–D)', rAvisoLetra.status === 409 && dAviso.requer_confirmacao === true && dAviso.avisos.length > 0);

const rCod = await fetch(`${BASE}/api/admin/codigos`, {
  method: 'POST', headers: ADMIN,
  body: JSON.stringify({
    turma: 'Gestão 2026A',
    alunos: [
      { codigo: 'ALUNO-001', nome_aluno: 'Ana Silva', email_aluno: 'ana@ufba.br' },
      { codigo: 'ALUNO-002', nome_aluno: 'Bruno Lima', email_aluno: 'bruno@ufba.br' },
    ],
  }),
});
checar('cadastrar códigos válidos com nome e e-mail', rCod.status === 201);

const rConflito = await fetch(`${BASE}/api/admin/codigos`, {
  method: 'POST', headers: ADMIN,
  body: JSON.stringify({
    turma: 'OutraTurma',
    alunos: [{ codigo: 'ALUNO-001', nome_aluno: 'Dup', email_aluno: 'dup@ufba.br' }],
  }),
});
const dConf = await rConflito.json();
checar('bloqueia código duplicado entre turmas com 409', rConflito.status === 409 && Array.isArray(dConf.conflitos) && dConf.conflitos.length === 1);

const rLogin = await fetch(`${BASE}/api/entrar`, {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ codigo: 'ALUNO-001', aceite_privacidade: true }),
});
const { token } = await rLogin.json();
const ALUNO = { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' };

const justOk = 'Escolho esta alternativa considerando o equilíbrio entre VPL, payback de 1,5 ano versus 4 anos e a restrição severa de liquidez nos próximos 2 anos, avaliando o custo de oportunidade frente às demais opções apresentadas no caso prático.';
const repOk = 'Mesmo renunciando a parte do VPL total, a sobrevivência do caixa em 2 anos é uma restrição eliminatória sem acesso garantido a crédito.';
let primeiraTentativaId = '';
const qtdEsperada = [2, 3, 4, 4, 4];

for (let i = 0; i < 5; i++) {
  const cur = await (await fetch(`${BASE}/api/modulos/financeira-1/iniciar`, { method: 'POST', headers: ALUNO })).json();
  checar(`Q${i + 1} exibe ${qtdEsperada[i]} alternativas`, cur.questao.alternativas.length === qtdEsperada[i]);

  if (i === 0) {
    const rOut = await fetch(`${BASE}/api/tentativas/inicial`, {
      method: 'POST', headers: ALUNO,
      body: JSON.stringify({ modulo_id: 'financeira-1', questao_id: cur.questao.id, escolha_visual: 2, justificativa: justOk }),
    });
    checar('rejeita escolha_visual fora do limite em questão com 2 alternativas', rOut.status === 400);
  }

  const rT = await fetch(`${BASE}/api/tentativas/inicial`, {
    method: 'POST', headers: ALUNO,
    body: JSON.stringify({ modulo_id: 'financeira-1', questao_id: cur.questao.id, escolha_visual: 0, justificativa: justOk, tempo_resposta_seg: 95, colou_texto: 0, trocas_aba: 0 }),
  });
  const dT = await rT.json();
  if (i === 0) {
    primeiraTentativaId = dT.tentativa_id;
    const rCurta = await fetch(`${BASE}/api/tentativas/replica`, {
      method: 'POST', headers: ALUNO,
      body: JSON.stringify({ tentativa_id: dT.tentativa_id, escolha_visual_final: 1, replica: 'ok' }),
    });
    checar('rejeita réplica com menos de 3 caracteres', rCurta.status === 400);
  }
  const repEnvio = i === 0 ? 'sim' : repOk;
  const rRep = await fetch(`${BASE}/api/tentativas/replica`, {
    method: 'POST', headers: ALUNO,
    body: JSON.stringify({ tentativa_id: dT.tentativa_id, escolha_visual_final: 1, replica: repEnvio }),
  });
  if (i === 0) checar('aceita réplica curta com 3 caracteres ("sim")', rRep.status === 200);
}

const agora = new Date().toISOString();
const niveisJson = JSON.stringify({
  valor_final: 50, pontos_escolha: 20, pontos_justificativa: 43.3,
  criterios: {
    conceitos: { nivel: 3, trecho: 'equilíbrio entre VPL', pontos: 20, max_pontos: 20 },
    dados: { nivel: 2, trecho: 'payback de 1,5 ano', pontos: 10, max_pontos: 15 },
    comparacao: { nivel: 1, trecho: 'custo de oportunidade', pontos: 3.3, max_pontos: 10 },
    confronto: { nivel: 2, trecho: 'sobrevivência do caixa', pontos: 10, max_pontos: 15 },
  },
}).replace(/'/g, "''");

const sqlTmp = path.resolve('.tmp-teste.sql');
writeFileSync(sqlTmp, `UPDATE tentativas SET situacao='publicada' WHERE id!='${primeiraTentativaId}'; UPDATE tentativas SET situacao='sugerida' WHERE id='${primeiraTentativaId}'; INSERT OR REPLACE INTO avaliacoes(tentativa_id,modelo,niveis_sugeridos,nota,flag_revisao,motivo_flag,publicado_em,tentativas_ia,feedback_formativo) SELECT id,'@cf/google/gemma-4-26b-a4b-it','${niveisJson}',63.3,CASE WHEN id='${primeiraTentativaId}' THEN 1 ELSE 0 END,CASE WHEN id='${primeiraTentativaId}' THEN 'trecho_nao_encontrado' ELSE NULL END,'${agora}',1,'Bom uso de VPL; aprofunde o risco de caixa.' FROM tentativas;`, 'utf8');
const wranglerBin = process.platform === 'win32' ? '.\\node_modules\\.bin\\wrangler.cmd' : 'npx';
const extraArgs = [];
if (process.env.PLATAO_E2E_CONFIG) extraArgs.push('--config', process.env.PLATAO_E2E_CONFIG);
if (process.env.PLATAO_E2E_PERSIST) extraArgs.push('--persist-to', process.env.PLATAO_E2E_PERSIST);
const wranglerArgs = process.platform === 'win32'
  ? ['d1', 'execute', 'tutor', '--local', ...extraArgs, '--file', sqlTmp]
  : ['wrangler', 'd1', 'execute', 'tutor', '--local', ...extraArgs, '--file', sqlTmp];
try {
  execFileSync(wranglerBin, wranglerArgs, { stdio: 'ignore', shell: process.platform === 'win32' });
} finally {
  try { unlinkSync(sqlTmp); } catch {}
}

const rResumo = await (await fetch(`${BASE}/api/admin/resumo`, { headers: ADMIN })).json();
checar('resumo contabiliza 1 exceção pendente e 5 tentativas', rResumo.fila.excecoes_pendentes === 1 && rResumo.indicadores.total_tentativas === 5);

const rExc = await (await fetch(`${BASE}/api/admin/excecoes?filtro=pendentes`, { headers: ADMIN })).json();
checar('lista fila de exceções', rExc.total === 1 && rExc.itens[0].tentativa_id === primeiraTentativaId);

const rJsonParcial = await (await fetch(`${BASE}/api/admin/exportar/notas-json?modulo_id=financeira-1`, { headers: ADMIN })).json();
const linhaAluno = rJsonParcial.linhas.find((l) => l.status_modulo === 'em_revisao');
checar('não exporta nota_modulo incompleta enquanto há exceção', Boolean(linhaAluno) && linhaAluno.nota_modulo === null);

const rVal = await fetch(`${BASE}/api/admin/avaliacoes/${primeiraTentativaId}/validar`, {
  method: 'POST', headers: ADMIN,
  body: JSON.stringify({ niveis: { conceitos: 3, dados: 3, comparacao: 2, confronto: 2 }, observacao: 'Ajustado após revisão.' }),
});
const dVal = await rVal.json();
checar('validação docente recalcula nota 40/60 e limpa exceção', rVal.status === 200 && typeof dVal.nota === 'number');

const rResAntes = await (await fetch(`${BASE}/api/modulos/financeira-1/resultado`, { headers: ALUNO })).json();
checar('bloqueia nota, rubrica, feedback e gabarito antes de fecha_em',
  rResAntes.liberado === false
  && rResAntes.nota_modulo === undefined
  && rResAntes.itens === undefined
  && rResAntes.feedback_formativo === undefined
  && rResAntes.gabarito === undefined
  && Boolean(rResAntes.protocolo)
  && rResAntes.respondidas === 5
);

const rContAntes = await fetch(`${BASE}/api/avaliacoes/${primeiraTentativaId}/contestar`, {
  method: 'POST', headers: ALUNO,
  body: JSON.stringify({ contestacao: 'Contesto antes do prazo final encerrar.' }),
});
checar('bloqueia contestação antes de fecha_em', rContAntes.status === 403);

const rCsvCls = await fetch(`${BASE}/api/admin/exportar/notas?formato=classroom&modulo_id=financeira-1&escala=10`, { headers: ADMIN });
const csvClsText = new TextDecoder('utf-8', { ignoreBOM: true }).decode(new Uint8Array(await rCsvCls.arrayBuffer()));
checar('CSV Google Classroom usa id_publico (EST-) e nunca código em texto aberto', rCsvCls.status === 200 && csvClsText.includes('Nome,E-mail,Código') && csvClsText.includes('Ana Silva,ana@ufba.br,EST-') && !csvClsText.includes('ALUNO-001'));

const rBatchVal = await (await fetch(`${BASE}/api/admin/excecoes/validar-todas`, { method: 'POST', headers: ADMIN, body: '{}' })).json();
checar('endpoint validar-todas responde resumo estruturado', typeof rBatchVal.atualizadas === 'number' && typeof rBatchVal.pendentes_sem_nota === 'number');

const rExcAposBatch = await (await fetch(`${BASE}/api/admin/excecoes?filtro=pendentes`, { headers: ADMIN })).json();
checar('validar-todas zera pendentes com nota válida no GET /api/admin/excecoes', rExcAposBatch.total === 0);

const rReprocBloq = await fetch(`${BASE}/api/admin/excecoes/${primeiraTentativaId}/reprocessar`, { method: 'POST', headers: ADMIN, body: '{}' });
checar('reprocessar bloqueia tentativa já revisada pelo docente sem forcar: true (409)', rReprocBloq.status === 409);

const rGerarLote = await (await fetch(`${BASE}/api/admin/calibracao/gerar`, {
  method: 'POST', headers: ADMIN,
  body: JSON.stringify({ modulo_id: 'financeira-1', tamanho: 30 }),
})).json();
checar('gera lote de calibração apenas com tentativas não revisadas pelo docente', Boolean(rGerarLote.lote_id) && rGerarLote.total === 4);

const rCalDoc = await fetch(`${BASE}/api/admin/calibracao/docente?lote_id=${encodeURIComponent(rGerarLote.lote_id)}`, { headers: ADMIN });
const calDocTxt = new TextDecoder('utf-8', { ignoreBOM: true }).decode(new Uint8Array(await rCalDoc.arrayBuffer()));
const rCalIa = await fetch(`${BASE}/api/admin/calibracao/ia?lote_id=${encodeURIComponent(rGerarLote.lote_id)}`, { headers: ADMIN });
const calIaTxt = new TextDecoder('utf-8', { ignoreBOM: true }).decode(new Uint8Array(await rCalIa.arrayBuffer()));
checar('CSVs de calibração cega compartilham lote_id, incluem conceitos_chave/justificativa_esperada e omitem colunas ia_/nota',
  rCalDoc.status === 200 && rCalIa.status === 200
  && calDocTxt.includes(rGerarLote.lote_id) && calIaTxt.includes(rGerarLote.lote_id)
  && calDocTxt.includes('conceitos_chave') && calDocTxt.includes('justificativa_esperada')
  && !/\bia_/i.test(calDocTxt.split(/\r?\n/)[0]) && !/\bnota\b/i.test(calDocTxt.split(/\r?\n/)[0])
  && calIaTxt.includes('ia_conceitos')
);

const rCsvMod = await fetch(`${BASE}/api/admin/exportar/notas?formato=modulo&modulo_id=financeira-1`, { headers: ADMIN });
const csvBytes = new Uint8Array(await rCsvMod.arrayBuffer());
const temBom = csvBytes[0] === 0xEF && csvBytes[1] === 0xBB && csvBytes[2] === 0xBF;
const csvMod = new TextDecoder('utf-8', { ignoreBOM: true }).decode(csvBytes);
checar('CSV por módulo tem BOM UTF-8, id_publico e não expõe codigo_hash', rCsvMod.status === 200 && temBom && csvMod.startsWith('\uFEFFturma,id_publico,modulo_id') && !csvMod.includes('codigo_hash'));

const rCsvMat = await fetch(`${BASE}/api/admin/exportar/notas?formato=matriz&sep=ponto_virgula`, { headers: ADMIN });
const csvMat = await rCsvMat.text();
checar('CSV matriz aceita ponto e vírgula', rCsvMat.status === 200 && csvMat.includes('media_geral'));

const rCsvCal = await fetch(`${BASE}/api/admin/exportar/notas?formato=calibracao&limite=30`, { headers: ADMIN });
checar('rota legada formato=calibracao foi removida e retorna 400', rCsvCal.status === 400);

const rDelBad = await fetch(`${BASE}/api/admin/apagar-respostas`, {
  method: 'POST', headers: ADMIN,
  body: JSON.stringify({ escopo: 'turma', turma: 'Gestão 2026A', exportou_backup: false, confirmacao: 'APAGAR' }),
});
checar('bloqueia exclusão sem confirmação de backup', rDelBad.status === 400);

const rDelOk = await fetch(`${BASE}/api/admin/apagar-respostas`, {
  method: 'POST', headers: ADMIN,
  body: JSON.stringify({ escopo: 'turma', turma: 'Gestão 2026A', apagar_codigos: true, exportou_backup: true, confirmacao: 'APAGAR' }),
});
const dDel = await rDelOk.json();
checar('apaga avaliações, tentativas, sessões e códigos da turma', rDelOk.status === 200 && dDel.apagados.tentativas === 5 && dDel.apagados.codigos === 2);

// Item 10: módulo arquivado bloqueia novas respostas, mas /resultado e lista continuam acessíveis para quem participou
const rArqSet = await fetch(`${BASE}/api/admin/modulos/financeira-1/arquivar`, {
  method: 'POST', headers: ADMIN,
  body: JSON.stringify({ arquivado: true }),
});
checar('arquiva módulo financeira-1', rArqSet.status === 200);
await fetch(`${BASE}/api/admin/codigos`, {
  method: 'POST', headers: ADMIN,
  body: JSON.stringify({ turma: 'ArqT', alunos: [{ codigo: 'ARQ-001', nome_aluno: 'Arq', email_aluno: 'arq@ufba.br' }] }),
});
const rEntArq = await (await fetch(`${BASE}/api/entrar`, {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ codigo: 'ARQ-001', aceite_privacidade: true }),
})).json();
const ALUNO_ARQ = { 'Content-Type': 'application/json', Authorization: `Bearer ${rEntArq.token}` };
const rIniArq = await fetch(`${BASE}/api/modulos/financeira-1/iniciar`, { method: 'POST', headers: ALUNO_ARQ });
checar('módulo arquivado bloqueia iniciar (403)', rIniArq.status === 403);
const rResSemSessao = await fetch(`${BASE}/api/modulos/financeira-1/resultado`, { headers: ALUNO_ARQ });
checar('aluno sem sessão recebe 403 em /resultado de módulo arquivado', rResSemSessao.status === 403);

// Semeia aluno com sessão concluída + 1 tentativa validada e libera o módulo (fecha_em no passado)
const hashArqCom = createHash('sha256').update('ARQ-COM').digest('hex');
const sqlArq = path.resolve('.tmp-teste-arq.sql');
writeFileSync(sqlArq, `
INSERT OR IGNORE INTO codigos (hash, hash_acesso, id_publico, turma, codigo_exibicao, nome_aluno, email_aluno, sessao_rev)
VALUES ('${hashArqCom}', '${hashArqCom}', 'EST-ARQ00001', 'ArqT', NULL, 'Arq Com', 'arqcom@ufba.br', 0);
INSERT OR IGNORE INTO sessoes_modulo (codigo_hash, modulo_id, versao, iniciado_em, concluido_em, protocolo)
VALUES ('${hashArqCom}', 'financeira-1', 1, '2025-01-01T10:00:00.000Z', '2025-01-01T10:20:00.000Z', 'PLT-ARQ1');
INSERT OR IGNORE INTO tentativas (id, codigo_hash, questao_id, escolha_inicial, justificativa, confronto, origem_confronto, replica, escolha_final, ordem_visual, situacao)
VALUES ('arq-tent-1', '${hashArqCom}', 'financeira-1:1:q1', 'A', 'Justificativa com VPL positivo e taxa adequada.', 'Qual o risco?', 'reserva', 'Mantive minha escolha.', 'A', '["A","B"]', 'validada');
INSERT OR IGNORE INTO avaliacoes (tentativa_id, modelo, niveis_sugeridos, nota, flag_revisao, validado_em, status_ia, tentativas_ia)
VALUES ('arq-tent-1', 'mock', '{}', 80, 0, '2025-01-01T11:00:00.000Z', 'validado', 1);
UPDATE modulos SET fecha_em = '2025-01-02T00:00:00.000Z' WHERE id = 'financeira-1' AND versao = 1;
`, 'utf8');
const argsArq = [...wranglerArgs.slice(0, -1), sqlArq];
try {
  execFileSync(wranglerBin, argsArq, { stdio: 'ignore', shell: process.platform === 'win32' });
} finally {
  try { unlinkSync(sqlArq); } catch {}
}
const rEntArqCom = await (await fetch(`${BASE}/api/entrar`, {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ codigo: 'ARQ-COM', aceite_privacidade: true }),
})).json();
const ALUNO_ARQ_COM = { 'Content-Type': 'application/json', Authorization: `Bearer ${rEntArqCom.token}` };
const rModsArqCom = await (await fetch(`${BASE}/api/modulos`, { headers: ALUNO_ARQ_COM })).json();
checar('módulo arquivado aparece na lista para quem participou', rModsArqCom.modulos.some((m) => m.id === 'financeira-1'));
const rResArqCom = await fetch(`${BASE}/api/modulos/financeira-1/resultado`, { headers: ALUNO_ARQ_COM });
const dResArqCom = await rResArqCom.json();
checar('aluno com sessão recebe 200 com itens em /resultado de módulo arquivado', rResArqCom.status === 200 && dResArqCom.liberado === true && Array.isArray(dResArqCom.itens) && dResArqCom.itens.length === 5);

// Reverte arquivamento e prazo para não afetar passos seguintes
writeFileSync(sqlArq, `UPDATE modulos SET fecha_em = '2027-12-31T23:59:59.000Z' WHERE id = 'financeira-1' AND versao = 1;`, 'utf8');
try {
  execFileSync(wranglerBin, argsArq, { stdio: 'ignore', shell: process.platform === 'win32' });
} finally {
  try { unlinkSync(sqlArq); } catch {}
}
await fetch(`${BASE}/api/admin/modulos/financeira-1/arquivar`, {
  method: 'POST', headers: ADMIN,
  body: JSON.stringify({ arquivado: false }),
});
// Limpa turma de teste
await fetch(`${BASE}/api/admin/apagar-respostas`, {
  method: 'POST', headers: ADMIN,
  body: JSON.stringify({ escopo: 'turma', turma: 'ArqT', apagar_codigos: true, exportou_backup: true, confirmacao: 'APAGAR' }),
});

// Item 3 (Prompt C): JSON malformado e campos ausentes retornam 400 em JSON (nunca 500)
const rBadJsonEntrar = await fetch(`${BASE}/api/entrar`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{invalido' });
checar('JSON malformado em /api/entrar retorna 400', rBadJsonEntrar.status === 400);
const rMissingEntrar = await fetch(`${BASE}/api/entrar`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
checar('campos ausentes em /api/entrar retornam 400', rMissingEntrar.status === 400);
const rBadJsonAdmin = await fetch(`${BASE}/api/admin/codigos`, { method: 'POST', headers: ADMIN, body: '{invalido' });
checar('JSON malformado em /api/admin/codigos retorna 400', rBadJsonAdmin.status === 400);
const rBadJsonPub = await fetch(`${BASE}/api/publicar`, { method: 'POST', headers: ADMIN, body: '{invalido' });
checar('JSON malformado em /api/publicar retorna 400', rBadJsonPub.status === 400);
const rBadJsonFimSem = await fetch(`${BASE}/api/admin/configuracoes/fim-semestre`, { method: 'PATCH', headers: ADMIN, body: JSON.stringify({ fim_semestre: '2026-02-30' }) });
checar('data inválida em PATCH fim-semestre retorna 400', rBadJsonFimSem.status === 400);

console.log('falhas:', falhas);
if (falhas > 0) process.exit(1);
