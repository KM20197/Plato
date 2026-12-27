import { CRITERIOS_RUBRICA, calcularPontuacao, geminiPermitido } from './avaliador.js';

const resposta = (status, corpo) => Response.json(corpo, { status });

export const MAX_ALUNOS_TURMA_PADRAO = 55;
export const MAX_ALUNOS_SEMESTRE_PADRAO = 110;

export async function sha256Hex(texto) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function obterLimitesTurma(env) {
  return {
    maxTurma: Math.max(1, Number(env?.MAX_ALUNOS_TURMA || MAX_ALUNOS_TURMA_PADRAO)),
    maxSemestre: Math.max(1, Number(env?.MAX_ALUNOS_SEMESTRE || MAX_ALUNOS_SEMESTRE_PADRAO)),
  };
}

// Proteção contra CSV Formula Injection (Google Sheets / Excel) + RFC-4180
export function csvCell(valor, sep = ',') {
  if (valor === null || valor === undefined) return '';
  let s = String(valor);
  if (/^[=+\-@\t\r]/.test(s)) {
    s = "'" + s;
  }
  if (s.includes('"') || s.includes('\n') || s.includes('\r') || s.includes(sep)) {
    return '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}

export function gerarCsv(cabecalho, linhas, sep = ',') {
  const bom = '\uFEFF';
  const body = [cabecalho.map((c) => csvCell(c, sep)).join(sep)];
  for (const l of linhas) {
    body.push(l.map((v) => csvCell(v, sep)).join(sep));
  }
  return bom + body.join('\r\n');
}

function parseJsonSeguro(txt) {
  if (!txt) return null;
  try { return JSON.parse(txt); } catch { return null; }
}

function extrairMapaNiveis(jsonTxt) {
  const parsed = parseJsonSeguro(jsonTxt);
  if (!parsed || typeof parsed !== 'object') return null;
  const crits = parsed.criterios || parsed;
  if (!crits || typeof crits !== 'object') return null;
  const out = {};
  for (const c of CRITERIOS_RUBRICA) {
    const raw = crits[c.chave];
    if (raw === undefined || raw === null) return null;
    const nivel = typeof raw === 'number' ? raw : Number(raw.nivel);
    if (!Number.isInteger(nivel) || nivel < 0 || nivel > 3) return null;
    out[c.chave] = {
      nivel,
      trecho: typeof raw === 'object' && raw?.trecho ? String(raw.trecho) : '',
    };
  }
  return { criterios: out, observacao: parsed.observacao ? String(parsed.observacao) : '' };
}

function arredondar1(n) {
  return Math.round(n * 10) / 10;
}

export async function cadastrarCodigos(request, env) {
  let body;
  try { body = await request.json(); } catch { return resposta(400, { erro: 'JSON inválido.' }); }

  const turma = String(body?.turma ?? '').trim();
  const listaAlunos = Array.isArray(body?.alunos) ? body.alunos : null;
  const lista = listaAlunos ? listaAlunos : (Array.isArray(body?.codigos) ? body.codigos : []);
  const forcar = Boolean(body?.forcar);
  if (!turma || turma.length > 60) {
    return resposta(400, { erro: 'Informe um nome de turma válido (até 60 caracteres).' });
  }
  if (!lista.length || lista.length > 150) {
    return resposta(400, { erro: 'Informe entre 1 e 150 códigos por envio.' });
  }

  const registrosUnicos = new Map();
  for (const item of lista) {
    let bruto = '';
    let nomeAluno = null;
    let emailAluno = null;
    let codigoExibicao = null;

    if (item && typeof item === 'object') {
      bruto = String(item.codigo ?? item.hash ?? '').trim().toUpperCase();
      nomeAluno = item.nome_aluno ? String(item.nome_aluno).trim().slice(0, 120) : null;
      emailAluno = item.email_aluno ? String(item.email_aluno).trim().slice(0, 160) : null;
      if (item.codigo && !/^[A-F0-9]{64}$/.test(bruto)) {
        codigoExibicao = bruto;
      } else if (item.codigo_exibicao) {
        codigoExibicao = String(item.codigo_exibicao).trim().toUpperCase().slice(0, 40);
      }
    } else {
      bruto = String(item ?? '').trim().toUpperCase();
      if (bruto && !/^[A-F0-9]{64}$/.test(bruto)) {
        codigoExibicao = bruto;
      }
    }
    if (!bruto) continue;
    const hash = /^[A-F0-9]{64}$/.test(bruto) ? bruto.toLowerCase() : await sha256Hex(bruto);
    registrosUnicos.set(hash, { hash, codigo_exibicao: codigoExibicao, nome_aluno: nomeAluno, email_aluno: emailAluno });
  }
  if (!registrosUnicos.size) {
    return resposta(400, { erro: 'Nenhum código válido encontrado.' });
  }

  const { maxTurma, maxSemestre } = obterLimitesTurma(env);
  const db = env.DB;

  const { n: totalTurmaAtual } = await db.prepare('SELECT COUNT(*) AS n FROM codigos WHERE turma = ?').bind(turma).first();
  const { n: totalSemestreAtual } = await db.prepare('SELECT COUNT(*) AS n FROM codigos').first();
  const { results: existentesRows } = await db.prepare('SELECT hash, hash_acesso, turma, id_publico FROM codigos').all();
  const existentesMap = new Map();
  for (const r of existentesRows) {
    existentesMap.set(r.hash, r);
    if (r.hash_acesso) existentesMap.set(r.hash_acesso, r);
  }

  // Item 5: conflito com código ou hash já existente (em hash ou hash_acesso) retorna 409 e não grava nada.
  const conflitos = [];
  for (const h of registrosUnicos.keys()) {
    const ex = existentesMap.get(h);
    if (ex) {
      conflitos.push({ hash_prefixo: h.slice(0, 10), turma_existente: ex.turma, id_publico: ex.id_publico || null });
    }
  }
  if (conflitos.length) {
    return resposta(409, {
      erro: `${conflitos.length} código(s)/hash(es) já existe(m) no banco. Nenhum registro do lote foi gravado.`,
      conflitos,
    });
  }

  const novos = registrosUnicos.size;

  if (!forcar && (Number(totalTurmaAtual) + novos > maxTurma)) {
    return resposta(400, {
      erro: `Limite da turma excedido: "${turma}" já possui ${totalTurmaAtual} códigos e adicionar ${novos} ultrapassaria o máximo de ${maxTurma} alunos por turma.`,
      limite_turma: maxTurma,
      atual_turma: Number(totalTurmaAtual),
      novos,
    });
  }
  if (!forcar && (Number(totalSemestreAtual) + novos > maxSemestre)) {
    return resposta(400, {
      erro: `Limite semestral excedido: há ${totalSemestreAtual} códigos no banco e adicionar ${novos} ultrapassaria o teto de ${maxSemestre} alunos no semestre. Apague dados antigos ou autorize exceção.`,
      limite_semestre: maxSemestre,
      atual_semestre: Number(totalSemestreAtual),
      novos,
    });
  }

  const gerarIdPublico = () => {
    const arr = new Uint8Array(4);
    crypto.getRandomValues(arr);
    return 'EST-' + [...arr].map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
  };

  const cmds = [];
  const criados = [];
  for (const reg of registrosUnicos.values()) {
    const idPublico = gerarIdPublico();
    criados.push({ hash: reg.hash, id_publico: idPublico });
    cmds.push(
      db.prepare(
        `INSERT INTO codigos (hash, hash_acesso, id_publico, turma, codigo_exibicao, nome_aluno, email_aluno, sessao_rev)
         VALUES (?, ?, ?, ?, NULL, ?, ?, 0)`
      ).bind(reg.hash, reg.hash, idPublico, turma, reg.nome_aluno, reg.email_aluno)
    );
  }
  await db.batch(cmds);

  const novoTotalTurma = Number(totalTurmaAtual) + novos;
  const novoTotalSemestre = Number(totalSemestreAtual) + novos;
  const aviso = novoTotalSemestre >= Math.floor(maxSemestre * 0.9)
    ? `Atenção: ${novoTotalSemestre} de ${maxSemestre} códigos ocupados neste semestre.`
    : null;

  return resposta(201, {
    turma,
    recebidos: registrosUnicos.size,
    novos,
    ja_existiam: 0,
    criados,
    total_turma: novoTotalTurma,
    total_semestre: novoTotalSemestre,
    limite_turma: maxTurma,
    limite_semestre: maxSemestre,
    aviso,
  });
}

export function dataIsoRealValida(str) {
  const s = String(str ?? '').trim();
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return false;
  const ano = Number(m[1]);
  const mes = Number(m[2]);
  const dia = Number(m[3]);
  if (mes < 1 || mes > 12 || dia < 1 || dia > 31) return false;
  const dt = new Date(Date.UTC(ano, mes - 1, dia));
  return dt.getUTCFullYear() === ano && (dt.getUTCMonth() + 1) === mes && dt.getUTCDate() === dia;
}

export async function obterFimSemestreConfigurado(env) {
  try {
    if (env?.DB) {
      const row = await env.DB.prepare("SELECT valor FROM configuracoes WHERE chave = 'fim_semestre'").first();
      if (row?.valor && dataIsoRealValida(row.valor)) {
        return { valor: row.valor, origem: 'd1' };
      }
    }
  } catch { /* fallback para env se tabela ainda não existir */ }
  const envVal = String(env?.FIM_SEMESTRE ?? '').trim();
  if (envVal && !Number.isNaN(Date.parse(envVal))) {
    const iso = envVal.slice(0, 10);
    return { valor: dataIsoRealValida(iso) ? iso : envVal, origem: 'env' };
  }
  return { valor: null, origem: null };
}

export function obterStatusLgpd(env, fimSemestreOverride = undefined) {
  const controlador = String(env?.CONTROLADOR_LGPD ?? '').trim();
  const contato = String(env?.CONTATO_LGPD ?? '').trim();
  const baseLegal = String(env?.BASE_LEGAL_LGPD ?? '').trim();
  const fimSemestreRaw = fimSemestreOverride !== undefined
    ? String(fimSemestreOverride ?? '').trim()
    : String(env?.FIM_SEMESTRE ?? '').trim();
  const fimValido = Boolean(fimSemestreRaw && !Number.isNaN(Date.parse(fimSemestreRaw)));
  const faltando = [];
  if (!controlador) faltando.push('CONTROLADOR_LGPD');
  if (!contato) faltando.push('CONTATO_LGPD');
  if (!baseLegal) faltando.push('BASE_LEGAL_LGPD');
  if (!fimValido) faltando.push('FIM_SEMESTRE');

  let retencaoLimite = null;
  let retencaoVencida = false;
  if (fimValido) {
    const dt = new Date(fimSemestreRaw.length === 10 ? `${fimSemestreRaw}T23:59:59.000Z` : fimSemestreRaw);
    dt.setUTCMonth(dt.getUTCMonth() + 12);
    retencaoLimite = dt.toISOString();
    retencaoVencida = Date.now() > dt.getTime();
  }

  return {
    controlador: controlador || null,
    contato: contato || null,
    base_legal: baseLegal || null,
    fim_semestre: fimValido ? fimSemestreRaw : null,
    retencao_limite: retencaoLimite,
    retencao_vencida: retencaoVencida,
    gemini_ativo: geminiPermitido(env),
    faltando,
  };
}

export async function obterStatusLgpdAsync(env) {
  const cfg = await obterFimSemestreConfigurado(env);
  const st = obterStatusLgpd(env, cfg.valor);
  return { ...st, fim_semestre_origem: cfg.origem };
}

export async function salvarFimSemestre(request, env) {
  let b;
  try { b = await request.json(); } catch { return resposta(400, { erro: 'JSON inválido.' }); }
  const data = String(b?.fim_semestre ?? b?.data ?? '').trim();
  if (!dataIsoRealValida(data)) {
    return resposta(400, { erro: 'Informe uma data real no formato AAAA-MM-DD.' });
  }
  const db = env.DB;
  const anterior = await db.prepare("SELECT valor FROM configuracoes WHERE chave = 'fim_semestre'").first();
  const agora = new Date().toISOString();
  await db.batch([
    db.prepare(
      `INSERT INTO configuracoes (chave, valor, atualizado_em) VALUES ('fim_semestre', ?, ?)
       ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor, atualizado_em = excluded.atualizado_em`
    ).bind(data, agora),
    db.prepare(
      'INSERT INTO log_admin (entidade, entidade_id, acao, dados_anteriores) VALUES (?, ?, ?, ?)'
    ).bind('configuracoes', 'fim_semestre', 'definir_fim_semestre', JSON.stringify({ antes: anterior?.valor ?? null, depois: data })),
  ]);
  const lgpd = await obterStatusLgpdAsync(env);
  return resposta(200, { ok: true, fim_semestre: data, lgpd });
}

export async function excluirAluno(db, idPublico) {
  const reg = await db.prepare('SELECT hash, id_publico, turma FROM codigos WHERE id_publico = ?').bind(idPublico).first();
  if (!reg) return resposta(404, { erro: 'Estudante não encontrado.' });

  const results = await db.batch([
    db.prepare(
      `DELETE FROM calibracao_amostras WHERE tentativa_id IN (
        SELECT id FROM tentativas WHERE codigo_hash = ?
      )`
    ).bind(reg.hash),
    db.prepare(
      `DELETE FROM avaliacoes WHERE tentativa_id IN (
        SELECT id FROM tentativas WHERE codigo_hash = ?
      )`
    ).bind(reg.hash),
    db.prepare('DELETE FROM tentativas WHERE codigo_hash = ?').bind(reg.hash),
    db.prepare('DELETE FROM sessoes_modulo WHERE codigo_hash = ?').bind(reg.hash),
    db.prepare('DELETE FROM codigos WHERE hash = ?').bind(reg.hash),
  ]);
  const ch = (i) => Number(results[i]?.meta?.changes ?? 0);
  return resposta(200, {
    ok: true,
    id_publico: reg.id_publico,
    turma: reg.turma,
    apagados: {
      calibracao_amostras: ch(0),
      avaliacoes: ch(1),
      tentativas: ch(2),
      sessoes_modulo: ch(3),
      codigos: ch(4),
    },
  });
}

export async function editarAluno(request, db, idPublico) {
  let b;
  try { b = await request.json(); } catch { return resposta(400, { erro: 'JSON inválido.' }); }
  const reg = await db.prepare('SELECT hash, id_publico, turma, nome_aluno, email_aluno FROM codigos WHERE id_publico = ?').bind(idPublico).first();
  if (!reg) return resposta(404, { erro: 'Estudante não encontrado.' });
  const nome = b?.nome_aluno !== undefined ? String(b.nome_aluno ?? '').trim().slice(0, 120) : reg.nome_aluno;
  const email = b?.email_aluno !== undefined ? String(b.email_aluno ?? '').trim().slice(0, 160) : reg.email_aluno;
  await db.prepare('UPDATE codigos SET nome_aluno = ?, email_aluno = ? WHERE id_publico = ?')
    .bind(nome || null, email || null, idPublico).run();
  return resposta(200, { ok: true, id_publico: idPublico, nome_aluno: nome || '', email_aluno: email || '' });
}

export async function regenerarCodigoAluno(request, db, idPublico) {
  let b;
  try { b = await request.json(); } catch { return resposta(400, { erro: 'JSON inválido.' }); }
  const novoHash = String(b?.hash_acesso ?? '').trim().toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(novoHash)) {
    return resposta(400, { erro: 'Informe hash_acesso SHA-256 válido (64 hex).' });
  }
  const reg = await db.prepare('SELECT hash, id_publico FROM codigos WHERE id_publico = ?').bind(idPublico).first();
  if (!reg) return resposta(404, { erro: 'Estudante não encontrado.' });
  const colisao = await db.prepare('SELECT id_publico FROM codigos WHERE hash = ? OR hash_acesso = ?').bind(novoHash, novoHash).first();
  if (colisao) return resposta(409, { erro: 'Hash já em uso por outro estudante.' });
  await db.prepare('UPDATE codigos SET hash_acesso = ?, codigo_exibicao = NULL, sessao_rev = sessao_rev + 1 WHERE id_publico = ?')
    .bind(novoHash, idPublico).run();
  return resposta(200, { ok: true, id_publico: idPublico });
}

export async function listarAlunosTurma(db, turma) {
  const { results } = await db.prepare(
    'SELECT id_publico, nome_aluno, email_aluno, turma FROM codigos WHERE turma = ? ORDER BY COALESCE(nome_aluno, id_publico) ASC'
  ).bind(turma).all();
  return resposta(200, { turma, alunos: results });
}

export async function obterTextosModulo(db, moduloId) {
  const m = await db.prepare('SELECT id, versao, titulo FROM modulos WHERE id = ? AND ativo = 1').bind(moduloId).first();
  if (!m) return resposta(404, { erro: 'Módulo ativo não encontrado.' });
  const { results: qs } = await db.prepare(
    'SELECT id, ordem, enunciado, conceitos_chave, justificativa_esperada FROM questoes WHERE modulo_id = ? AND versao = ? ORDER BY ordem ASC'
  ).bind(m.id, m.versao).all();
  const { results: alts } = await db.prepare(
    `SELECT a.questao_id, a.letra, a.texto, a.valor, a.confronto
     FROM alternativas a JOIN questoes q ON q.id = a.questao_id
     WHERE q.modulo_id = ? AND q.versao = ? ORDER BY a.letra ASC`
  ).bind(m.id, m.versao).all();
  const mapA = new Map();
  for (const a of alts) {
    if (!mapA.has(a.questao_id)) mapA.set(a.questao_id, {});
    mapA.get(a.questao_id)[a.letra] = { texto: a.texto, valor: a.valor, confronto: a.confronto };
  }
  return resposta(200, {
    id: m.id,
    versao: m.versao,
    titulo: m.titulo,
    questoes: qs.map((q) => ({
      id: q.id, ordem: q.ordem, enunciado: q.enunciado,
      conceitos_chave: q.conceitos_chave || '', justificativa_esperada: q.justificativa_esperada,
      alternativas: mapA.get(q.id) || {},
    })),
  });
}

export async function regenerarCodigosTurma(request, db, turma) {
  let b;
  try { b = await request.json(); } catch { return resposta(400, { erro: 'JSON inválido.' }); }
  const itens = Array.isArray(b?.alunos) ? b.alunos : [];
  if (!itens.length) return resposta(400, { erro: 'Informe a lista de alunos com id_publico e hash_acesso.' });
  const { results: existentes } = await db.prepare('SELECT hash, hash_acesso, id_publico, turma FROM codigos').all();
  const usados = new Set();
  const pertenceTurma = new Set();
  for (const r of existentes) {
    usados.add(r.hash);
    if (r.hash_acesso) usados.add(r.hash_acesso);
    if (r.turma === turma && r.id_publico) pertenceTurma.add(String(r.id_publico).toUpperCase());
  }
  const cmds = [];
  const invalidos = [];
  const vistos = new Set();
  for (const it of itens) {
    const idPub = String(it?.id_publico ?? '').trim().toUpperCase();
    const novoHash = String(it?.hash_acesso ?? '').trim().toLowerCase();
    if (!idPub || !/^[a-f0-9]{64}$/.test(novoHash)) return resposta(400, { erro: 'id_publico ou hash_acesso inválido.' });
    if (!pertenceTurma.has(idPub)) invalidos.push(idPub);
    if (vistos.has(idPub)) return resposta(400, { erro: `ID duplicado no lote: ${idPub}. Nada foi alterado.` });
    vistos.add(idPub);
    if (usados.has(novoHash)) return resposta(409, { erro: `Conflito de hash detectado para ${idPub}. Nada foi alterado.` });
    usados.add(novoHash);
    cmds.push(
      db.prepare('UPDATE codigos SET hash_acesso = ?, codigo_exibicao = NULL, sessao_rev = sessao_rev + 1 WHERE id_publico = ? AND turma = ?')
        .bind(novoHash, idPub, turma)
    );
  }
  if (invalidos.length) {
    return resposta(400, {
      erro: `Estudante(s) não pertence(m) à turma "${turma}": ${invalidos.join(', ')}. Lote inteiro rejeitado.`,
      invalidos,
    });
  }
  await db.batch(cmds);
  return resposta(200, { ok: true, turma, atualizados: cmds.length });
}

// Item 10: Calibração cega persistida por lote_id e módulo
export async function gerarLoteCalibracao(request, db) {
  let b = {};
  try { b = await request.json(); } catch { /* opcional */ }
  const moduloId = String(b?.modulo_id ?? '').trim();
  const tamanho = Math.min(100, Math.max(1, Number(b?.tamanho || 30)));
  if (!moduloId) return resposta(400, { erro: 'Informe modulo_id.' });

  const { results: elegiveis } = await db.prepare(
    `SELECT t.id AS tentativa_id
     FROM tentativas t
     JOIN questoes q ON q.id = t.questao_id
     JOIN avaliacoes av ON av.tentativa_id = t.id
     WHERE q.modulo_id = ?
       AND t.situacao != 'confronto'
       AND av.niveis_sugeridos IS NOT NULL
       AND av.validado_em IS NULL
     ORDER BY RANDOM()
     LIMIT ?`
  ).bind(moduloId, tamanho).all();

  if (!elegiveis.length) {
    return resposta(404, { erro: 'Nenhuma tentativa elegível (corrigida pela IA e não revisada pelo docente) para este módulo.' });
  }

  const loteArr = new Uint8Array(4);
  crypto.getRandomValues(loteArr);
  const loteId = `LOT-${moduloId.toUpperCase().slice(0, 6)}-${[...loteArr].map((x) => x.toString(16).padStart(2, '0')).join('').toUpperCase()}`;

  const cmds = [
    db.prepare('UPDATE calibracao_lotes SET ativo = 0 WHERE modulo_id = ?').bind(moduloId),
    db.prepare('INSERT INTO calibracao_lotes (lote_id, modulo_id, ativo) VALUES (?, ?, 1)').bind(loteId, moduloId),
  ];

  elegiveis.forEach((row, idx) => {
    const idArr = new Uint8Array(4);
    crypto.getRandomValues(idArr);
    const idAmostra = `AM-${[...idArr].map((x) => x.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
    cmds.push(
      db.prepare('INSERT INTO calibracao_amostras (id_amostra, lote_id, tentativa_id, modulo_id, ordem) VALUES (?, ?, ?, ?, ?)')
        .bind(idAmostra, loteId, row.tentativa_id, moduloId, idx + 1)
    );
  });

  await db.batch(cmds);
  return resposta(201, { ok: true, lote_id: loteId, modulo_id: moduloId, total: elegiveis.length });
}

export async function exportarCalibracaoLote(db, url, tipo) {
  const moduloId = (url.searchParams.get('modulo_id') || '').trim();
  const loteParam = (url.searchParams.get('lote_id') || '').trim();
  const sep = url.searchParams.get('sep') === 'ponto_virgula' ? ';' : ',';

  let lote = null;
  if (loteParam) {
    lote = await db.prepare('SELECT lote_id, modulo_id FROM calibracao_lotes WHERE lote_id = ?').bind(loteParam).first();
  } else if (moduloId) {
    lote = await db.prepare('SELECT lote_id, modulo_id FROM calibracao_lotes WHERE modulo_id = ? AND ativo = 1 ORDER BY criado_em DESC LIMIT 1').bind(moduloId).first();
  } else {
    return resposta(400, { erro: 'Informe modulo_id ou lote_id.' });
  }
  if (!lote) return resposta(404, { erro: 'Nenhum lote de calibração ativo encontrado. Gere um lote primeiro.' });

  const { results } = await db.prepare(
    `SELECT ca.id_amostra, ca.lote_id, q.modulo_id, q.enunciado, q.conceitos_chave, q.justificativa_esperada,
            t.ordem_visual, t.questao_id, t.escolha_inicial, t.justificativa, t.confronto, t.escolha_final, t.replica,
            av.niveis_sugeridos
     FROM calibracao_amostras ca
     JOIN tentativas t ON t.id = ca.tentativa_id
     JOIN questoes q ON q.id = t.questao_id
     JOIN avaliacoes av ON av.tentativa_id = t.id
     WHERE ca.lote_id = ?
     ORDER BY ca.ordem ASC`
  ).bind(lote.lote_id).all();

  if (tipo === 'ia') {
    const cab = ['lote_id', 'id_amostra', 'ia_conceitos', 'ia_dados', 'ia_comparacao', 'ia_confronto'];
    const rows = results.map((r) => {
      const ia = extrairMapaNiveis(r.niveis_sugeridos)?.criterios;
      return [
        r.lote_id, r.id_amostra,
        ia?.conceitos.nivel ?? '', ia?.dados.nivel ?? '', ia?.comparacao.nivel ?? '', ia?.confronto.nivel ?? '',
      ];
    });
    return new Response(gerarCsv(cab, rows, sep), {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="calibracao_ia_chave-${lote.lote_id}.csv"`,
        'Cache-Control': 'no-store',
      },
    });
  }

  // calibracao_docente_cega.csv: NENHUM dado da IA, nem nota; busca alternativas em 1 única consulta agregada
  const { results: todasAlts } = await db.prepare(
    `SELECT DISTINCT a.questao_id, a.letra, a.texto, a.valor
     FROM alternativas a
     JOIN tentativas t ON t.questao_id = a.questao_id
     JOIN calibracao_amostras ca ON ca.tentativa_id = t.id
     WHERE ca.lote_id = ?`
  ).bind(lote.lote_id).all();

  const altsPorQuestao = new Map();
  for (const a of todasAlts) {
    if (!altsPorQuestao.has(a.questao_id)) altsPorQuestao.set(a.questao_id, []);
    altsPorQuestao.get(a.questao_id).push(a);
  }

  const letrasVis = ['A', 'B', 'C', 'D'];
  const rows = results.map((r) => {
    const alts = altsPorQuestao.get(r.questao_id) || [];
    let ordem = null;
    if (r.ordem_visual) { try { ordem = JSON.parse(r.ordem_visual); } catch {} }
    if (!Array.isArray(ordem) || !ordem.length) ordem = alts.map((a) => a.letra).sort();
    const mapa = new Map(alts.map((a) => [a.letra, a]));
    const altsExib = ordem.map((lp, idx) => `${letrasVis[idx]}) ${mapa.get(lp)?.texto || ''}`).join(' | ');
    const visDe = (lp) => { const idx = ordem.indexOf(lp); return idx >= 0 ? `${letrasVis[idx]} (${lp})` : lp; };
    const gab = alts.find((a) => Number(a.valor) === 100);
    return [
      r.lote_id, r.id_amostra, r.modulo_id, r.enunciado, r.conceitos_chave || '', r.justificativa_esperada || '',
      altsExib, gab ? visDe(gab.letra) : '', visDe(r.escolha_inicial), r.justificativa,
      r.confronto || '', visDe(r.escolha_final), r.replica || '',
      '', '', '', '',
    ];
  });
  const cab = [
    'lote_id', 'id_amostra', 'modulo', 'enunciado', 'conceitos_chave', 'justificativa_esperada',
    'alternativas_exibidas', 'gabarito', 'escolha_inicial', 'justificativa', 'confronto', 'decisao_final', 'replica',
    'doc_conceitos', 'doc_dados', 'doc_comparacao', 'doc_confronto',
  ];
  return new Response(gerarCsv(cab, rows, sep), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="calibracao_docente_cega-${lote.lote_id}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}

export async function obterResumoPainel(env, url) {
  const db = env.DB;
  const moduloFiltro = (url.searchParams.get('modulo_id') || '').trim();
  const turmaFiltro = (url.searchParams.get('turma') || '').trim();
  const { maxTurma, maxSemestre } = obterLimitesTurma(env);

  const { results: modulos } = await db.prepare(
    `SELECT m.id, m.versao, m.titulo, m.abre_em, m.fecha_em, m.duracao_min, m.arquivado, m.modo_economico, m.publicado_em,
            (SELECT COUNT(*) FROM questoes q WHERE q.modulo_id = m.id AND q.versao = m.versao) AS total_questoes,
            (SELECT COUNT(*) FROM sessoes_modulo s WHERE s.modulo_id = m.id AND s.versao = m.versao) AS sessoes_iniciadas,
            (SELECT COUNT(*) FROM sessoes_modulo s WHERE s.modulo_id = m.id AND s.versao = m.versao AND s.concluido_em IS NOT NULL) AS sessoes_concluidas,
            (SELECT COUNT(*) FROM tentativas t JOIN questoes q ON q.id = t.questao_id WHERE q.modulo_id = m.id AND q.versao = m.versao AND t.origem_confronto = 'ia') AS confrontos_ia,
            (SELECT COUNT(*) FROM tentativas t JOIN questoes q ON q.id = t.questao_id WHERE q.modulo_id = m.id AND q.versao = m.versao AND t.origem_confronto = 'reserva') AS confrontos_reserva,
            (SELECT ROUND(AVG(av.nota), 1)
             FROM avaliacoes av
             JOIN tentativas t ON t.id = av.tentativa_id
             JOIN questoes q ON q.id = t.questao_id
             WHERE q.modulo_id = m.id AND q.versao = m.versao AND av.nota IS NOT NULL) AS media_nota
     FROM modulos m
     WHERE m.ativo = 1
     ORDER BY m.publicado_em DESC`
  ).all();

  const { results: turmas } = await db.prepare(
    `SELECT c.turma,
            COUNT(DISTINCT c.hash) AS total_codigos,
            COUNT(DISTINCT s.codigo_hash || ':' || s.modulo_id || ':' || s.versao) AS sessoes_iniciadas,
            COUNT(DISTINCT CASE WHEN s.concluido_em IS NOT NULL THEN s.codigo_hash || ':' || s.modulo_id || ':' || s.versao END) AS sessoes_concluidas,
            (SELECT COUNT(*) FROM tentativas t2 JOIN codigos c2 ON c2.hash = t2.codigo_hash WHERE c2.turma = c.turma) AS total_tentativas
     FROM codigos c
     LEFT JOIN sessoes_modulo s ON s.codigo_hash = c.hash
     GROUP BY c.turma
     ORDER BY c.turma ASC`
  ).all();

  const { n: totalCodigosSemestre } = await db.prepare('SELECT COUNT(*) AS n FROM codigos').first();

  const { results: porSit } = await db.prepare('SELECT situacao, COUNT(*) AS total FROM tentativas GROUP BY situacao').all();
  const mapaSit = {};
  for (const r of porSit) mapaSit[r.situacao] = Number(r.total);

  const excecoesRow = await db.prepare(
    `SELECT COUNT(*) AS total FROM avaliacoes av
     JOIN tentativas t ON t.id = av.tentativa_id
     WHERE av.flag_revisao = 1 OR t.situacao = 'sugerida'`
  ).first();
  const contestacoesRow = await db.prepare(
    'SELECT COUNT(*) AS total FROM avaliacoes WHERE contestacao IS NOT NULL AND (validado_em IS NULL OR (contestado_em IS NOT NULL AND validado_em < contestado_em))'
  ).first();

  const dia = new Date().toISOString().slice(0, 10);
  const uso = await db.prepare('SELECT chamadas, neurons_estimados FROM uso_diario_ia WHERE dia = ?').bind(dia).first();
  let ultimoErroIa = null;
  try {
    const errRow = await db.prepare("SELECT valor, atualizado_em FROM configuracoes WHERE chave = 'ultimo_erro_ia'").first();
    if (errRow?.valor) ultimoErroIa = { mensagem: errRow.valor, em: errRow.atualizado_em };
  } catch { /* tabela ainda não migrada */ }

  const where = ["t.situacao != 'confronto'", 't.escolha_final IS NOT NULL'];
  const binds = [];
  if (moduloFiltro) { where.push('q.modulo_id = ?'); binds.push(moduloFiltro); }
  if (turmaFiltro) { where.push('c.turma = ?'); binds.push(turmaFiltro); }

  const { results: tentStats } = await db.prepare(
    `SELECT t.questao_id, q.modulo_id, q.ordem, q.enunciado, t.origem_confronto,
            ai.valor AS valor_inicial, af.valor AS valor_final, av.nota
     FROM tentativas t
     JOIN questoes q ON q.id = t.questao_id
     JOIN modulos m ON m.id = q.modulo_id AND m.versao = q.versao AND m.ativo = 1
     JOIN codigos c ON c.hash = t.codigo_hash
     JOIN alternativas ai ON ai.questao_id = t.questao_id AND ai.letra = t.escolha_inicial
     JOIN alternativas af ON af.questao_id = t.questao_id AND af.letra = t.escolha_final
     LEFT JOIN avaliacoes av ON av.tentativa_id = t.id
     WHERE ${where.join(' AND ')}
     ORDER BY q.modulo_id ASC, q.ordem ASC`
  ).bind(...binds).all();

  const indicadores = {
    total_tentativas: tentStats.length,
    acerto_direto: 0,
    aprendizagem_mediada: 0,
    recuo_sob_pressao: 0,
    mantida_nao_otima: 0,
    queda_parcial: 0,
    media_nota: null,
    avaliadas: 0,
    origem_confronto: { ia: 0, reserva: 0 },
    distribuicao_notas: { b0_39: 0, b40_59: 0, b60_79: 0, b80_100: 0 },
    por_questao: [],
  };

  let somaNotas = 0;
  const mapaQ = new Map();

  for (const r of tentStats) {
    const vi = Number(r.valor_inicial);
    const vf = Number(r.valor_final);
    if (r.origem_confronto === 'ia') indicadores.origem_confronto.ia++;
    else if (r.origem_confronto === 'reserva') indicadores.origem_confronto.reserva++;

    if (!mapaQ.has(r.questao_id)) {
      mapaQ.set(r.questao_id, {
        questao_id: r.questao_id,
        modulo_id: r.modulo_id,
        ordem: r.ordem,
        resumo: String(r.enunciado).slice(0, 90) + (String(r.enunciado).length > 90 ? '…' : ''),
        total: 0,
        acerto_direto: 0,
        aprendizagem_mediada: 0,
        recuo_sob_pressao: 0,
        soma_nota: 0,
        avaliadas: 0,
      });
    }
    const qObj = mapaQ.get(r.questao_id);
    qObj.total++;

    if (vi === 100 && vf === 100) {
      indicadores.acerto_direto++;
      qObj.acerto_direto++;
    } else if (vi < 100 && vf > vi) {
      indicadores.aprendizagem_mediada++;
      qObj.aprendizagem_mediada++;
    } else if (vi === 100 && vf < 100) {
      indicadores.recuo_sob_pressao++;
      qObj.recuo_sob_pressao++;
    } else if (vi > vf) {
      indicadores.queda_parcial++;
    } else {
      indicadores.mantida_nao_otima++;
    }

    if (r.nota !== null && r.nota !== undefined) {
      const n = Number(r.nota);
      somaNotas += n;
      indicadores.avaliadas++;
      qObj.soma_nota += n;
      qObj.avaliadas++;
      if (n < 40) indicadores.distribuicao_notas.b0_39++;
      else if (n < 60) indicadores.distribuicao_notas.b40_59++;
      else if (n < 80) indicadores.distribuicao_notas.b60_79++;
      else indicadores.distribuicao_notas.b80_100++;
    }
  }

  if (indicadores.avaliadas > 0) {
    indicadores.media_nota = arredondar1(somaNotas / indicadores.avaliadas);
  }
  indicadores.por_questao = [...mapaQ.values()].map((q) => ({
    questao_id: q.questao_id,
    modulo_id: q.modulo_id,
    ordem: q.ordem,
    resumo: q.resumo,
    total: q.total,
    acerto_direto: q.acerto_direto,
    aprendizagem_mediada: q.aprendizagem_mediada,
    recuo_sob_pressao: q.recuo_sob_pressao,
    media_nota: q.avaliadas ? arredondar1(q.soma_nota / q.avaliadas) : null,
  }));

  return resposta(200, {
    limites: {
      max_alunos_turma: maxTurma,
      max_alunos_semestre: maxSemestre,
      total_codigos_semestre: Number(totalCodigosSemestre),
    },
    lgpd: await obterStatusLgpdAsync(env),
    modulos,
    turmas,
    fila: {
      situacoes: mapaSit,
      excecoes_pendentes: Number(excecoesRow?.total ?? 0),
      contestacoes_abertas: Number(contestacoesRow?.total ?? 0),
      modelo_ia: env.MODELO_IA || 'não configurado',
      ultimo_erro_ia: ultimoErroIa,
      uso_ia_hoje: {
        dia,
        chamadas: Number(uso?.chamadas ?? 0),
        neurons_estimados: Number(uso?.neurons_estimados ?? 0),
        limite_confronto: Number(env.LIMITE_CONFRONTO_NEURONS || 6500),
        limite_total: Number(env.LIMITE_TOTAL_NEURONS || 9500),
      },
    },
    filtros: { modulo_id: moduloFiltro || null, turma: turmaFiltro || null },
    indicadores,
  });
}

const CLAUSULA_VALIDAR_TODAS = `
  t.situacao != 'confronto'
  AND av.validado_em IS NULL
  AND (av.flag_revisao = 1 OR t.situacao = 'sugerida')
  AND av.nota IS NOT NULL
  AND (av.contestacao IS NULL OR av.contestacao = '')
  AND COALESCE(av.motivo_flag, '') NOT LIKE '%heuristica_prompt_injection%'
  AND COALESCE(av.motivo_flag, '') NOT LIKE '%alerta_manipulacao%'
`;

export async function listarExcecoes(db, url) {
  const filtro = (url.searchParams.get('filtro') || 'pendentes').trim();
  const moduloFiltro = (url.searchParams.get('modulo_id') || '').trim();
  const turmaFiltro = (url.searchParams.get('turma') || '').trim();
  const page = Math.max(1, Number(url.searchParams.get('page') || 1));
  const pageSize = Math.min(100, Math.max(1, Number(url.searchParams.get('pageSize') || 50)));
  const todos = url.searchParams.get('todos') === '1';

  const where = ["t.situacao != 'confronto'"];
  const binds = [];

  if (filtro === 'pendentes') {
    where.push("(av.flag_revisao = 1 OR t.situacao = 'sugerida' OR (av.contestacao IS NOT NULL AND (av.validado_em IS NULL OR (av.contestado_em IS NOT NULL AND av.validado_em < av.contestado_em))))");
  } else if (filtro === 'contestacoes') {
    where.push('av.contestacao IS NOT NULL');
  } else if (filtro === 'validadas') {
    where.push("t.situacao = 'validada'");
  }
  if (moduloFiltro) { where.push('q.modulo_id = ?'); binds.push(moduloFiltro); }
  if (turmaFiltro) { where.push('c.turma = ?'); binds.push(turmaFiltro); }

  const { results } = await db.prepare(
    `SELECT t.id AS tentativa_id, t.codigo_hash, t.ordem_visual, c.turma, c.id_publico, c.nome_aluno, c.email_aluno,
            q.modulo_id, m.titulo AS modulo_titulo,
            q.ordem, q.enunciado, q.conceitos_chave, q.justificativa_esperada,
            t.escolha_inicial, ai.valor AS valor_inicial, ai.texto AS texto_inicial,
            t.escolha_final, af.valor AS valor_final, af.texto AS texto_final,
            t.justificativa, t.confronto, t.origem_confronto, t.replica,
            t.tempo_resposta_seg, t.colou_texto, t.trocas_aba, t.situacao, t.criado_em,
            av.modelo, av.niveis_sugeridos, av.niveis_validados, av.nota,
            av.flag_revisao, av.motivo_flag, av.publicado_em, av.validado_em,
            av.contestacao, av.contestado_em, av.resposta_docente
     FROM tentativas t
     JOIN questoes q ON q.id = t.questao_id
     JOIN modulos m ON m.id = q.modulo_id AND m.versao = q.versao
     JOIN codigos c ON c.hash = t.codigo_hash
     JOIN alternativas ai ON ai.questao_id = t.questao_id AND ai.letra = t.escolha_inicial
     LEFT JOIN alternativas af ON af.questao_id = t.questao_id AND af.letra = t.escolha_final
     LEFT JOIN avaliacoes av ON av.tentativa_id = t.id
     WHERE ${where.join(' AND ')}
     ORDER BY
       CASE WHEN av.contestacao IS NOT NULL AND (av.validado_em IS NULL OR (av.contestado_em IS NOT NULL AND av.validado_em < av.contestado_em)) THEN 0
            WHEN av.flag_revisao = 1 OR t.situacao = 'sugerida' THEN 1
            ELSE 2 END ASC,
       t.criado_em ASC`
  ).bind(...binds).all();

  const letrasVis = ['A', 'B', 'C', 'D'];
  const formatarLetra = (letraPlan, ordemJson) => {
    if (!letraPlan) return '';
    let ordem = null;
    if (ordemJson) { try { ordem = JSON.parse(ordemJson); } catch {} }
    if (!Array.isArray(ordem)) return letraPlan;
    const idx = ordem.indexOf(letraPlan);
    if (idx === -1) return letraPlan;
    return `${letrasVis[idx]} (${letraPlan})`;
  };
  const itens = results.map((r) => ({
    tentativa_id: r.tentativa_id,
    turma: r.turma,
    id_publico: r.id_publico || '',
    codigo_ref: r.id_publico || '',
    codigo_exibicao: r.id_publico || '',
    nome_aluno: r.nome_aluno || '',
    email_aluno: r.email_aluno || '',
    modulo_id: r.modulo_id,
    modulo_titulo: r.modulo_titulo,
    ordem: r.ordem,
    enunciado: r.enunciado,
    conceitos_chave: r.conceitos_chave,
    justificativa_esperada: r.justificativa_esperada,
    escolha_inicial: r.escolha_inicial,
    escolha_inicial_rotulo: formatarLetra(r.escolha_inicial, r.ordem_visual),
    valor_inicial: r.valor_inicial,
    texto_inicial: r.texto_inicial,
    escolha_final: r.escolha_final,
    escolha_final_rotulo: formatarLetra(r.escolha_final, r.ordem_visual),
    valor_final: r.valor_final,
    texto_final: r.texto_final,
    justificativa: r.justificativa,
    confronto: r.confronto,
    origem_confronto: r.origem_confronto,
    replica: r.replica,
    tempo_resposta_seg: r.tempo_resposta_seg,
    colou_texto: Boolean(r.colou_texto),
    trocas_aba: Number(r.trocas_aba || 0),
    situacao: r.situacao,
    criado_em: r.criado_em,
    modelo: r.modelo,
    niveis_sugeridos: extrairMapaNiveis(r.niveis_sugeridos),
    niveis_validados: extrairMapaNiveis(r.niveis_validados),
    nota: r.nota,
    flag_revisao: Boolean(r.flag_revisao),
    motivo_flag: r.motivo_flag,
    publicado_em: r.publicado_em,
    validado_em: r.validado_em,
    contestacao: r.contestacao,
    contestado_em: r.contestado_em,
    resposta_docente: r.resposta_docente || '',
  }));

  const { n: elegiveisValidarTodas } = await db.prepare(
    `SELECT COUNT(*) AS n FROM tentativas t JOIN avaliacoes av ON av.tentativa_id = t.id WHERE ${CLAUSULA_VALIDAR_TODAS}`
  ).first();

  // Item 2 (Prompt B): paginação por aluno (page, pageSize=50, total, totalPages)
  const ordemAlunos = [];
  const seenAlunos = new Set();
  for (const it of itens) {
    const key = it.id_publico || it.codigo_ref;
    if (!seenAlunos.has(key)) {
      seenAlunos.add(key);
      ordemAlunos.push(key);
    }
  }
  const total = ordemAlunos.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const paginaAtual = Math.min(page, totalPages);
  const elegiveisReprocessar = itens.filter((it) => !it.validado_em && (
    it.situacao === 'pendente'
    || it.nota === null
    || it.nota === undefined
    || String(it.motivo_flag || '').includes('falha_validacao_ia')
    || String(it.motivo_flag || '').includes('retry_ia_')
  ));
  const elegiveisIds = elegiveisReprocessar.map((it) => it.tentativa_id);

  let itensPagina = itens;
  if (!todos) {
    const inicio = (paginaAtual - 1) * pageSize;
    const alunosPagina = new Set(ordemAlunos.slice(inicio, inicio + pageSize));
    itensPagina = itens.filter((it) => alunosPagina.has(it.id_publico || it.codigo_ref));
  }

  return resposta(200, {
    filtro,
    page: paginaAtual,
    pageSize,
    total,
    totalPages,
    total_tentativas: itens.length,
    elegiveis_validar_todas: Number(elegiveisValidarTodas || 0),
    elegiveis_reprocessar_total: elegiveisIds.length,
    elegiveis_reprocessar_ids: elegiveisIds,
    itens: itensPagina,
  });
}

export async function validarTentativaDocente(request, db, tentativaId) {
  let body;
  try { body = await request.json(); } catch { return resposta(400, { erro: 'JSON inválido.' }); }

  const reg = await db.prepare(
    `SELECT t.id, t.escolha_final, af.valor AS valor_final, av.niveis_sugeridos, av.publicado_em, av.modelo,
            av.contestacao, av.resposta_docente
     FROM tentativas t
     LEFT JOIN alternativas af ON af.questao_id = t.questao_id AND af.letra = t.escolha_final
     LEFT JOIN avaliacoes av ON av.tentativa_id = t.id
     WHERE t.id = ?`
  ).bind(tentativaId).first();

  if (!reg) return resposta(404, { erro: 'Tentativa não encontrada.' });
  if (!reg.escolha_final || reg.valor_final === null || reg.valor_final === undefined) {
    return resposta(409, { erro: 'Tentativa ainda não possui escolha final concluída.' });
  }

  // Item 1 (Prompt B): resposta_docente obrigatória ao resolver contestação; nunca copia observacao da IA.
  const respostaDocenteRaw = body?.resposta_docente !== undefined ? String(body.resposta_docente ?? '').trim().slice(0, 1000) : '';
  if (reg.contestacao && !respostaDocenteRaw) {
    return resposta(400, { erro: 'A resposta do docente (resposta_docente) é obrigatória ao resolver uma contestação.' });
  }
  const respostaDocenteFinal = respostaDocenteRaw || (reg.resposta_docente || null);

  const sugerido = extrairMapaNiveis(reg.niveis_sugeridos);
  let criteriosEntrada = null;

  if (body?.aprovar_sugestao) {
    if (!sugerido) {
      return resposta(400, { erro: 'Esta tentativa não possui sugestão válida da IA para aprovar. Informe os níveis manualmente.' });
    }
    criteriosEntrada = sugerido.criterios;
  } else {
    const raw = body?.niveis;
    if (!raw || typeof raw !== 'object') {
      return resposta(400, { erro: 'Informe os níveis (0 a 3) dos 4 critérios da rubrica.' });
    }
    criteriosEntrada = {};
    for (const c of CRITERIOS_RUBRICA) {
      const nivel = Number(raw[c.chave]);
      if (!Number.isInteger(nivel) || nivel < 0 || nivel > 3) {
        return resposta(400, { erro: `Nível inválido em "${c.chave}": use inteiro de 0 a 3.` });
      }
      criteriosEntrada[c.chave] = {
        nivel,
        trecho: sugerido?.criterios?.[c.chave]?.trecho || '',
      };
    }
  }

  const calculo = calcularPontuacao(reg.valor_final, criteriosEntrada);
  const obs = String(body?.observacao ?? '').trim().slice(0, 400);
  const niveisValidadosJson = JSON.stringify({
    valor_final: calculo.valor_final,
    pontos_escolha: calculo.pontos_escolha,
    pontos_justificativa: calculo.pontos_justificativa,
    criterios: calculo.criterios,
    observacao: obs,
  });
  const agora = new Date().toISOString();
  const publicadoEm = reg.publicado_em || agora;

  await db.batch([
    db.prepare(
      `INSERT INTO avaliacoes (tentativa_id, modelo, niveis_validados, nota, flag_revisao, motivo_flag, publicado_em, validado_em, resposta_docente, status_ia, ia_lock_em)
       VALUES (?, ?, ?, ?, 0, NULL, ?, ?, ?, 'validado', NULL)
       ON CONFLICT(tentativa_id) DO UPDATE SET
         niveis_validados = excluded.niveis_validados,
         nota = excluded.nota,
         flag_revisao = 0,
         motivo_flag = NULL,
         publicado_em = COALESCE(avaliacoes.publicado_em, excluded.publicado_em),
         validado_em = excluded.validado_em,
         resposta_docente = COALESCE(excluded.resposta_docente, avaliacoes.resposta_docente),
         status_ia = 'validado',
         ia_lock_em = NULL`
    ).bind(reg.id, reg.modelo || 'docente', niveisValidadosJson, calculo.nota, publicadoEm, agora, respostaDocenteFinal),
    db.prepare("UPDATE tentativas SET situacao = 'validada' WHERE id = ?").bind(reg.id),
  ]);

  return resposta(200, {
    ok: true,
    tentativa_id: reg.id,
    nota: calculo.nota,
    pontos_escolha: calculo.pontos_escolha,
    pontos_justificativa: calculo.pontos_justificativa,
    resposta_docente: respostaDocenteFinal || '',
    validado_em: agora,
  });
}

export async function validarTodasContestacoes(db) {
  // Item 1 (Prompt B): apenas exceções técnicas com nota, sem contestação aberta e sem prompt injection/manipulação.
  const { results } = await db.prepare(
    `SELECT t.id AS tentativa_id, av.nota, av.niveis_sugeridos, av.niveis_validados, av.publicado_em,
            af.valor AS valor_final
     FROM tentativas t
     JOIN avaliacoes av ON av.tentativa_id = t.id
     LEFT JOIN alternativas af ON af.questao_id = t.questao_id AND af.letra = t.escolha_final
     WHERE ${CLAUSULA_VALIDAR_TODAS}`
  ).all();

  const agora = new Date().toISOString();
  let validadas = 0;
  let pendentes = 0;
  const cmds = [];

  for (const r of results) {
    const base = extrairMapaNiveis(r.niveis_validados) || extrairMapaNiveis(r.niveis_sugeridos);
    if (r.nota === null || r.nota === undefined || !base || r.valor_final === null || r.valor_final === undefined) {
      pendentes++;
      continue;
    }
    const calculo = calcularPontuacao(r.valor_final, base.criterios);
    const niveisValidadosJson = JSON.stringify({
      valor_final: calculo.valor_final,
      pontos_escolha: calculo.pontos_escolha,
      pontos_justificativa: calculo.pontos_justificativa,
      criterios: calculo.criterios,
      observacao: '',
    });
    cmds.push(
      db.prepare(
        `UPDATE avaliacoes
         SET niveis_validados = ?, nota = ?, flag_revisao = 0, motivo_flag = NULL,
             publicado_em = COALESCE(publicado_em, ?), validado_em = ?, status_ia = 'validado', ia_lock_em = NULL
         WHERE tentativa_id = ?`
      ).bind(niveisValidadosJson, calculo.nota, agora, agora, r.tentativa_id),
      db.prepare("UPDATE tentativas SET situacao = 'validada' WHERE id = ?").bind(r.tentativa_id)
    );
    validadas++;
  }

  if (cmds.length) await db.batch(cmds);
  return resposta(200, {
    total_elegiveis: results.length,
    total_abertas: results.length,
    validadas,
    atualizadas: validadas,
    pendentes,
    pendentes_sem_nota: pendentes,
  });
}

export async function alternarModoEconomico(request, db, moduloId) {
  let b = {};
  try { b = await request.json(); } catch { /* opcional */ }
  const ativo = b?.modo_economico ? 1 : 0;
  const m = await db.prepare('SELECT id, versao FROM modulos WHERE id = ? AND ativo = 1').bind(moduloId).first();
  if (!m) return resposta(404, { erro: 'Módulo ativo não encontrado.' });
  await db.prepare('UPDATE modulos SET modo_economico = ? WHERE id = ? AND versao = ?').bind(ativo, m.id, m.versao).run();
  return resposta(200, { ok: true, modulo_id: m.id, versao: m.versao, modo_economico: Boolean(ativo) });
}

export async function arquivarModulo(request, db, moduloId) {
  let b = {};
  try { b = await request.json(); } catch { /* opcional */ }
  const arquivar = b?.arquivado === undefined ? 1 : (b.arquivado ? 1 : 0);
  const m = await db.prepare('SELECT id, versao FROM modulos WHERE id = ? AND ativo = 1').bind(moduloId).first();
  if (!m) return resposta(404, { erro: 'Módulo ativo não encontrado.' });
  await db.prepare('UPDATE modulos SET arquivado = ? WHERE id = ? AND versao = ?').bind(arquivar, m.id, m.versao).run();
  return resposta(200, { ok: true, modulo_id: m.id, versao: m.versao, arquivado: Boolean(arquivar) });
}

export async function definirPrazoModulo(request, db, moduloId) {
  let b;
  try { b = await request.json(); } catch { return resposta(400, { erro: 'JSON inválido.' }); }
  const fechaEm = typeof b?.fecha_em === 'string' ? b.fecha_em.trim() : '';
  if (!fechaEm || Number.isNaN(Date.parse(fechaEm))) {
    return resposta(400, { erro: 'Informe fecha_em como uma data ISO válida.' });
  }
  const m = await db.prepare('SELECT id, versao, abre_em, fecha_em FROM modulos WHERE id = ? AND ativo = 1').bind(moduloId).first();
  if (!m) return resposta(404, { erro: 'Módulo ativo não encontrado.' });
  // Prompt B Item 7: prorrogar/alterar fecha_em somente antes de ele vencer (depois o gabarito já foi liberado).
  if (m.fecha_em && Date.now() >= Date.parse(m.fecha_em)) {
    return resposta(409, { erro: 'Não é permitido alterar fecha_em após o vencimento, pois o gabarito já foi liberado.' });
  }
  if (m.abre_em && Date.parse(fechaEm) <= Date.parse(m.abre_em)) {
    return resposta(400, { erro: 'fecha_em deve ser posterior a abre_em.' });
  }
  const novoIso = new Date(fechaEm).toISOString();
  await db.batch([
    db.prepare('UPDATE modulos SET fecha_em = ? WHERE id = ? AND versao = ?').bind(novoIso, m.id, m.versao),
    db.prepare(
      'INSERT INTO log_admin (entidade, entidade_id, acao, dados_anteriores) VALUES (?, ?, ?, ?)'
    ).bind('modulo', m.id, 'definir_prazo', JSON.stringify({ fecha_em: m.fecha_em, novo_fecha_em: novoIso })),
  ]);
  return resposta(200, { ok: true, modulo_id: m.id, versao: m.versao, fecha_em: novoIso });
}

export async function editarTextosModulo(request, db, moduloId, detectarAvisosFn) {
  let b;
  try { b = await request.json(); } catch { return resposta(400, { erro: 'JSON inválido.' }); }
  const m = await db.prepare('SELECT id, versao, titulo FROM modulos WHERE id = ? AND ativo = 1').bind(moduloId).first();
  if (!m) return resposta(404, { erro: 'Módulo ativo não encontrado.' });

  const { results: qs } = await db.prepare(
    'SELECT id, ordem, enunciado, conceitos_chave, justificativa_esperada FROM questoes WHERE modulo_id = ? AND versao = ? ORDER BY ordem ASC'
  ).bind(m.id, m.versao).all();
  const { results: alts } = await db.prepare(
    `SELECT a.questao_id, a.letra, a.texto, a.valor, a.confronto
     FROM alternativas a
     JOIN questoes q ON q.id = a.questao_id
     WHERE q.modulo_id = ? AND q.versao = ?`
  ).bind(m.id, m.versao).all();

  const altsPorQ = new Map();
  for (const a of alts) {
    if (!altsPorQ.has(a.questao_id)) altsPorQ.set(a.questao_id, new Map());
    altsPorQ.get(a.questao_id).set(a.letra, a);
  }

  const questoesEdit = Array.isArray(b?.questoes) ? b.questoes : [];
  if (!questoesEdit.length && b?.titulo === undefined) {
    return resposta(400, { erro: 'Informe titulo ou lista de questoes para atualizar.' });
  }

  const snapshotAntes = {
    titulo: m.titulo,
    questoes: qs.map((q) => ({
      id: q.id,
      ordem: q.ordem,
      enunciado: q.enunciado,
      conceitos_chave: q.conceitos_chave,
      justificativa_esperada: q.justificativa_esperada,
      alternativas: Object.fromEntries([...(altsPorQ.get(q.id)?.entries() || [])].map(([l, a]) => [l, { texto: a.texto, valor: a.valor, confronto: a.confronto }])),
    })),
  };

  const cmds = [];
  const novoTitulo = b?.titulo !== undefined ? String(b.titulo ?? '').trim() : m.titulo;
  if (!novoTitulo || novoTitulo.length > 120) {
    return resposta(400, { erro: 'Título do módulo inválido (1 a 120 caracteres).' });
  }
  if (novoTitulo !== m.titulo) {
    cmds.push(db.prepare('UPDATE modulos SET titulo = ? WHERE id = ? AND versao = ?').bind(novoTitulo, m.id, m.versao));
  }

  const qParaValidar = [];
  for (const qe of questoesEdit) {
    const qOrig = qs.find((q) => q.id === qe?.id || Number(q.ordem) === Number(qe?.ordem));
    if (!qOrig) return resposta(400, { erro: `Questão não encontrada: ${qe?.id ?? qe?.ordem}.` });
    const enunciado = qe.enunciado !== undefined ? String(qe.enunciado ?? '').trim() : qOrig.enunciado;
    const conceitos = qe.conceitos_chave !== undefined ? String(qe.conceitos_chave ?? '').trim() : qOrig.conceitos_chave;
    const justEsp = qe.justificativa_esperada !== undefined ? String(qe.justificativa_esperada ?? '').trim() : qOrig.justificativa_esperada;
    if (!enunciado || enunciado.length > 3000) return resposta(400, { erro: `${qOrig.id}: enunciado inválido.` });
    if (conceitos.length > 500) return resposta(400, { erro: `${qOrig.id}: conceitos_chave longo demais.` });
    if (!justEsp || justEsp.length > 2000) return resposta(400, { erro: `${qOrig.id}: justificativa_esperada inválida.` });

    cmds.push(
      db.prepare('UPDATE questoes SET enunciado = ?, conceitos_chave = ?, justificativa_esperada = ? WHERE id = ?')
        .bind(enunciado, conceitos, justEsp, qOrig.id)
    );

    const mapAltsOrig = altsPorQ.get(qOrig.id) || new Map();
    const altObjVal = {};
    for (const [l, aOrig] of mapAltsOrig.entries()) {
      altObjVal[l] = { texto: aOrig.texto, valor: aOrig.valor, confronto: aOrig.confronto };
    }

    if (qe.alternativas !== undefined) {
      if (!qe.alternativas || typeof qe.alternativas !== 'object' || Array.isArray(qe.alternativas)) {
        return resposta(400, { erro: `${qOrig.id}: alternativas inválidas.` });
      }
      const letrasEnv = Object.keys(qe.alternativas).sort();
      const letrasOrig = [...mapAltsOrig.keys()].sort();
      if (letrasEnv.length !== letrasOrig.length || letrasEnv.some((l, i) => l !== letrasOrig[i])) {
        return resposta(400, { erro: `${qOrig.id}: não é permitido alterar a quantidade ou as letras das alternativas.` });
      }
      for (const l of letrasOrig) {
        const aEnv = qe.alternativas[l];
        const aOrig = mapAltsOrig.get(l);
        if (aEnv?.valor !== undefined && Number(aEnv.valor) !== Number(aOrig.valor)) {
          return resposta(400, { erro: `${qOrig.id}: não é permitido alterar o valor da alternativa ${l}.` });
        }
        const texto = aEnv?.texto !== undefined ? String(aEnv.texto ?? '').trim() : aOrig.texto;
        const confronto = aEnv?.confronto !== undefined ? String(aEnv.confronto ?? '').trim() : aOrig.confronto;
        if (!texto || texto.length > 600 || !confronto || confronto.length > 400) {
          return resposta(400, { erro: `${qOrig.id}: texto ou confronto inválido na alternativa ${l}.` });
        }
        altObjVal[l] = { texto, valor: aOrig.valor, confronto };
        cmds.push(
          db.prepare('UPDATE alternativas SET texto = ?, confronto = ? WHERE questao_id = ? AND letra = ?')
            .bind(texto, confronto, qOrig.id, l)
        );
      }
    }
    qParaValidar.push({ id: qOrig.id, enunciado, justificativa_esperada: justEsp, alternativas: altObjVal });
  }

  if (typeof detectarAvisosFn === 'function') {
    const avisos = detectarAvisosFn({ questoes: qParaValidar });
    if (avisos.length && !b?.confirmar_avisos) {
      return resposta(409, {
        erro: 'Encontradas referências a letras (A–D) nos textos editados. Confirme os avisos para salvar.',
        avisos,
        requer_confirmacao: true,
      });
    }
  }

  const snapshotDepois = { titulo: novoTitulo, questoes: qParaValidar };
  cmds.push(
    db.prepare(
      'INSERT INTO log_admin (entidade, entidade_id, acao, dados_anteriores) VALUES (?, ?, ?, ?)'
    ).bind('modulo', m.id, 'editar_textos', JSON.stringify({ antes: snapshotAntes, depois: snapshotDepois }))
  );
  await db.batch(cmds);

  return resposta(200, { ok: true, modulo_id: m.id, versao: m.versao, atualizadas: questoesEdit.length });
}

async function montarDadosNotasModulo(db, moduloId, turmaFiltro) {
  const m = await db.prepare('SELECT id, versao, titulo, abre_em, fecha_em, duracao_min, arquivado FROM modulos WHERE id = ? AND ativo = 1').bind(moduloId).first();
  if (!m) return null;

  const { n: totalQuestoes } = await db.prepare('SELECT COUNT(*) AS n FROM questoes WHERE modulo_id = ? AND versao = ?').bind(m.id, m.versao).first();

  const whereCod = turmaFiltro ? 'WHERE c.turma = ?' : '';
  const bindsCod = turmaFiltro ? [turmaFiltro] : [];
  const { results: alunos } = await db.prepare(
    `SELECT c.hash, c.turma, c.id_publico, c.nome_aluno, c.email_aluno,
            s.iniciado_em, s.concluido_em, s.protocolo
     FROM codigos c
     LEFT JOIN sessoes_modulo s ON s.codigo_hash = c.hash AND s.modulo_id = ? AND s.versao = ?
     ${whereCod}
     ORDER BY c.turma ASC, COALESCE(c.nome_aluno, c.id_publico) ASC`
  ).bind(m.id, m.versao, ...bindsCod).all();

  const whereTent = turmaFiltro ? 'AND c.turma = ?' : '';
  const { results: tents } = await db.prepare(
    `SELECT t.codigo_hash, t.situacao, ai.valor AS valor_inicial, af.valor AS valor_final,
            av.nota, av.flag_revisao
     FROM tentativas t
     JOIN questoes q ON q.id = t.questao_id
     JOIN codigos c ON c.hash = t.codigo_hash
     JOIN alternativas ai ON ai.questao_id = t.questao_id AND ai.letra = t.escolha_inicial
     LEFT JOIN alternativas af ON af.questao_id = t.questao_id AND af.letra = t.escolha_final
     LEFT JOIN avaliacoes av ON av.tentativa_id = t.id
     WHERE q.modulo_id = ? AND q.versao = ? ${whereTent}`
  ).bind(m.id, m.versao, ...bindsCod).all();

  const porAluno = new Map();
  for (const t of tents) {
    if (!porAluno.has(t.codigo_hash)) {
      porAluno.set(t.codigo_hash, {
        respondidas: 0, avaliadas: 0, pendentes: 0, excecoes: 0,
        acerto_direto: 0, aprendizagem_mediada: 0, recuo_sob_pressao: 0,
        soma_nota: 0,
      });
    }
    const a = porAluno.get(t.codigo_hash);
    if (t.situacao !== 'confronto') a.respondidas++;
    if (t.situacao === 'pendente') a.pendentes++;
    if (t.flag_revisao === 1 || t.situacao === 'sugerida') a.excecoes++;
    if (t.nota !== null && t.nota !== undefined && ['publicada', 'validada'].includes(t.situacao)) {
      a.avaliadas++;
      a.soma_nota += Number(t.nota);
    }
    if (t.valor_final !== null && t.valor_final !== undefined && t.situacao !== 'confronto') {
      const vi = Number(t.valor_inicial);
      const vf = Number(t.valor_final);
      if (vi === 100 && vf === 100) a.acerto_direto++;
      else if (vi < 100 && vf > vi) a.aprendizagem_mediada++;
      else if (vi === 100 && vf < 100) a.recuo_sob_pressao++;
    }
  }

  const totalQ = Number(totalQuestoes || 5);
  const agora = Date.now();
  const linhas = alunos.map((al) => {
    const st = porAluno.get(al.hash) || {
      respondidas: 0, avaliadas: 0, pendentes: 0, excecoes: 0,
      acerto_direto: 0, aprendizagem_mediada: 0, recuo_sob_pressao: 0, soma_nota: 0,
    };
    const calc = calcularStatusENotaModulo({
      totalQuestoes: totalQ,
      respondidas: st.respondidas,
      avaliadas: st.avaliadas,
      pendentes: st.pendentes,
      excecoes: st.excecoes,
      somaNota: st.soma_nota,
      iniciadoEm: al.iniciado_em,
      concluidoEm: al.concluido_em,
      duracaoMin: m.duracao_min,
      fechaEm: m.fecha_em,
      agoraMs: agora,
    });
    const status = calc.status;
    const notaModulo = calc.nota_modulo;
    const notaParcial = calc.nota_parcial;
    return {
      turma: al.turma,
      id_publico: al.id_publico || '',
      codigo_exibicao: al.id_publico || '',
      nome_aluno: al.nome_aluno || '',
      email_aluno: al.email_aluno || '',
      modulo_id: m.id,
      status_modulo: status,
      protocolo: al.protocolo || '',
      iniciado_em: al.iniciado_em || '',
      concluido_em: al.concluido_em || '',
      questoes_respondidas: st.respondidas,
      questoes_avaliadas: st.avaliadas,
      questoes_excecao: st.excecoes,
      acerto_direto: st.acerto_direto,
      aprendizagem_mediada: st.aprendizagem_mediada,
      recuo_sob_pressao: st.recuo_sob_pressao,
      nota_modulo: notaModulo,
      nota_parcial: notaParcial,
    };
  });

  return { modulo: m, total_questoes: totalQ, linhas };
}

const TOLERANCIA_REPLICA_MS = 60 * 1000;

export function calcularLiberacaoIso(fechaEm) {
  if (!fechaEm) return null;
  const ms = Date.parse(fechaEm);
  if (Number.isNaN(ms)) return null;
  return new Date(ms + TOLERANCIA_REPLICA_MS).toISOString();
}

export function calcularStatusENotaModulo({
  totalQuestoes,
  respondidas = 0,
  avaliadas = 0,
  pendentes = 0,
  excecoes = 0,
  somaNota = 0,
  iniciadoEm = null,
  concluidoEm = null,
  duracaoMin = 50,
  fechaEm = null,
  agoraMs = Date.now(),
}) {
  const totalQ = Math.max(1, Number(totalQuestoes || 5));
  const fechaMs = fechaEm ? Date.parse(fechaEm) : null;
  const liberacaoMs = fechaMs !== null && !Number.isNaN(fechaMs) ? fechaMs + TOLERANCIA_REPLICA_MS : null;
  const moduloLiberado = liberacaoMs !== null && agoraMs >= liberacaoMs;
  const tempoIndEsgotado = Boolean(iniciadoEm && agoraMs > Math.min(
    Date.parse(iniciadoEm) + Number(duracaoMin || 50) * 60 * 1000,
    fechaMs ?? Infinity
  ) + TOLERANCIA_REPLICA_MS);
  const prazoFechadoParaAluno = moduloLiberado || tempoIndEsgotado;

  let status = 'nao_iniciado';
  let notaModulo = null;
  if (excecoes > 0) {
    status = 'em_revisao';
  } else if (pendentes > 0) {
    status = 'em_avaliacao';
  } else if (concluidoEm && avaliadas >= totalQ) {
    status = 'avaliado';
    notaModulo = arredondar1(somaNota / totalQ);
  } else if (prazoFechadoParaAluno) {
    status = respondidas === 0 && !iniciadoEm ? 'nao_entregue' : 'avaliado';
    notaModulo = arredondar1(somaNota / totalQ);
  } else if (concluidoEm) {
    status = 'em_avaliacao';
  } else if (iniciadoEm) {
    status = 'em_andamento';
  }
  const notaParcial = avaliadas > 0 && avaliadas < totalQ ? arredondar1(somaNota / avaliadas) : null;
  return { status, nota_modulo: notaModulo, nota_parcial: notaParcial, modulo_liberado: moduloLiberado };
}

export function calcularMediaConsolidada(modulosElegiveis, mapaNotasPorModulo) {
  if (!modulosElegiveis.length) {
    return { media_geral: null, consolidado: false, status: 'pendente' };
  }
  let bloqueado = false;
  let soma = 0;
  for (const m of modulosElegiveis) {
    const info = mapaNotasPorModulo?.[m.id];
    if (info && (info.status === 'em_revisao' || info.status === 'em_avaliacao' || info.status === 'em_andamento')) {
      bloqueado = true;
      break;
    }
    soma += info && info.nota !== null && info.nota !== undefined ? Number(info.nota) : 0;
  }
  if (bloqueado) {
    return { media_geral: null, consolidado: false, status: 'em_avaliacao' };
  }
  return { media_geral: arredondar1(soma / modulosElegiveis.length), consolidado: true, status: 'consolidado' };
}

export async function carregarMatrizNotas(db, turmaFiltro = '', agoraMs = Date.now()) {
  // Query 1: todos os módulos ativos
  const { results: modulos } = await db.prepare(
    `SELECT m.id, m.versao, m.titulo, m.abre_em, m.fecha_em, m.duracao_min, m.arquivado,
            (SELECT COUNT(*) FROM questoes q WHERE q.modulo_id = m.id AND q.versao = m.versao) AS total_questoes
     FROM modulos m
     WHERE m.ativo = 1
     ORDER BY m.publicado_em ASC`
  ).all();

  const whereCod = turmaFiltro ? 'WHERE turma = ?' : '';
  const bindsCod = turmaFiltro ? [turmaFiltro] : [];
  // Query 2: estudantes
  const { results: alunos } = await db.prepare(
    `SELECT hash, turma, id_publico, nome_aluno, email_aluno FROM codigos ${whereCod} ORDER BY turma ASC, COALESCE(nome_aluno, id_publico) ASC`
  ).bind(...bindsCod).all();

  const whereJoin = turmaFiltro ? 'AND c.turma = ?' : '';
  const bindsJoin = turmaFiltro ? [turmaFiltro] : [];
  // Query 3: sessões
  const { results: sessoes } = await db.prepare(
    `SELECT s.codigo_hash, s.modulo_id, s.versao, s.iniciado_em, s.concluido_em, s.protocolo
     FROM sessoes_modulo s
     JOIN modulos m ON m.id = s.modulo_id AND m.versao = s.versao AND m.ativo = 1
     JOIN codigos c ON c.hash = s.codigo_hash
     WHERE 1=1 ${whereJoin}`
  ).bind(...bindsJoin).all();

  // Query 4: agregação de tentativas/avaliações por (aluno, módulo)
  const { results: agregados } = await db.prepare(
    `SELECT t.codigo_hash, q.modulo_id, q.versao,
            SUM(CASE WHEN t.situacao != 'confronto' THEN 1 ELSE 0 END) AS respondidas,
            SUM(CASE WHEN t.situacao = 'pendente' THEN 1 ELSE 0 END) AS pendentes,
            SUM(CASE WHEN av.flag_revisao = 1 OR t.situacao = 'sugerida' THEN 1 ELSE 0 END) AS excecoes,
            SUM(CASE WHEN av.nota IS NOT NULL AND t.situacao IN ('publicada', 'validada') THEN 1 ELSE 0 END) AS avaliadas,
            SUM(CASE WHEN av.nota IS NOT NULL AND t.situacao IN ('publicada', 'validada') THEN av.nota ELSE 0 END) AS soma_nota
     FROM modulos m
     JOIN questoes q ON q.modulo_id = m.id AND q.versao = m.versao
     JOIN tentativas t ON t.questao_id = q.id
     JOIN codigos c ON c.hash = t.codigo_hash
     LEFT JOIN avaliacoes av ON av.tentativa_id = t.id
     WHERE m.ativo = 1 ${whereJoin}
     GROUP BY t.codigo_hash, q.modulo_id, q.versao`
  ).bind(...bindsJoin).all();

  const sesMap = new Map();
  for (const s of sessoes) sesMap.set(`${s.codigo_hash}:${s.modulo_id}`, s);
  const aggMap = new Map();
  for (const a of agregados) aggMap.set(`${a.codigo_hash}:${a.modulo_id}`, a);

  const modulosElegiveisMedia = modulos.filter((m) => {
    if (Number(m.arquivado || 0) === 1 || !m.fecha_em) return false;
    const libMs = Date.parse(m.fecha_em) + TOLERANCIA_REPLICA_MS;
    return !Number.isNaN(libMs) && agoraMs >= libMs;
  });

  const linhas = alunos.map((al) => {
    const porMod = {};
    for (const m of modulos) {
      const ses = sesMap.get(`${al.hash}:${m.id}`);
      const agg = aggMap.get(`${al.hash}:${m.id}`);
      const calc = calcularStatusENotaModulo({
        totalQuestoes: m.total_questoes,
        respondidas: Number(agg?.respondidas || 0),
        avaliadas: Number(agg?.avaliadas || 0),
        pendentes: Number(agg?.pendentes || 0),
        excecoes: Number(agg?.excecoes || 0),
        somaNota: Number(agg?.soma_nota || 0),
        iniciadoEm: ses?.iniciado_em || null,
        concluidoEm: ses?.concluido_em || null,
        duracaoMin: m.duracao_min,
        fechaEm: m.fecha_em,
        agoraMs,
      });
      porMod[m.id] = { nota: calc.nota_modulo, status: calc.status, protocolo: ses?.protocolo || '' };
    }
    const med = calcularMediaConsolidada(modulosElegiveisMedia, porMod);
    return {
      turma: al.turma,
      id_publico: al.id_publico || '',
      nome_aluno: al.nome_aluno || '',
      email_aluno: al.email_aluno || '',
      modulos: porMod,
      media_geral: med.media_geral,
      consolidado: med.consolidado,
      status: med.status,
    };
  });

  return { modulos, modulos_elegiveis: modulosElegiveisMedia, linhas };
}

export async function exportarNotasJson(db, url) {
  const moduloId = (url.searchParams.get('modulo_id') || '').trim();
  const turmaFiltro = (url.searchParams.get('turma') || '').trim();

  if (moduloId) {
    const dados = await montarDadosNotasModulo(db, moduloId, turmaFiltro);
    if (!dados) return resposta(404, { erro: 'Módulo ativo não encontrado.' });
    return resposta(200, dados);
  }

  const matriz = await carregarMatrizNotas(db, turmaFiltro);
  return resposta(200, { modulos: matriz.modulos, linhas: matriz.linhas });
}

export async function calcularMediasGerais(db, turmaFiltro = '', agoraIso = new Date().toISOString()) {
  const matriz = await carregarMatrizNotas(db, turmaFiltro, Date.parse(agoraIso));
  return matriz.linhas.map((l) => ({
    nome_aluno: l.nome_aluno,
    email_aluno: l.email_aluno,
    codigo: l.id_publico,
    turma: l.turma,
    media_geral: l.media_geral,
    consolidado: l.consolidado,
    status: l.status,
  }));
}

export async function exportarNotasCsv(db, url) {
  const formato = (url.searchParams.get('formato') || 'modulo').trim();
  const moduloId = (url.searchParams.get('modulo_id') || '').trim();
  const turmaFiltro = (url.searchParams.get('turma') || '').trim();
  const escala = Number(url.searchParams.get('escala') || 100) === 10 ? 10 : 100;
  const sep = url.searchParams.get('sep') === 'ponto_virgula' ? ';' : ',';
  const aplicarEscala = (n) => (n === null || n === undefined ? null : (escala === 10 ? arredondar1(Number(n) / 10) : Number(n)));
  const fmtNum = (n) => (n === null || n === undefined ? '' : (sep === ';' ? String(n).replace('.', ',') : String(n)));

  if (formato === 'classroom') {
    if (!moduloId) {
      const medias = await calcularMediasGerais(db, turmaFiltro);
      const cab = ['Nome', 'E-mail', 'Código', 'Turma', 'Nota do Módulo', 'Status'];
      const rows = medias.map((reg) => [
        reg.nome_aluno, reg.email_aluno, reg.codigo, reg.turma,
        fmtNum(aplicarEscala(reg.media_geral)),
        reg.status,
      ]);
      const csv = gerarCsv(cab, rows, sep);
      return new Response(csv, {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="platao-classroom-media-geral-${turmaFiltro || 'todas'}.csv"`,
          'Cache-Control': 'no-store',
        },
      });
    }

    const dados = await montarDadosNotasModulo(db, moduloId, turmaFiltro);
    if (!dados) return resposta(404, { erro: 'Módulo ativo não encontrado.' });
    const cab = [
      'Nome', 'E-mail', 'Código', 'Turma', 'Módulo', 'Protocolo',
      'Nota do Módulo', 'Status', 'Acerto Direto', 'Aprendizagem Mediada', 'Recuo sob Pressão',
    ];
    const rows = dados.linhas.map((l) => [
      l.nome_aluno, l.email_aluno, l.id_publico || l.codigo_exibicao || '', l.turma, l.modulo_id, l.protocolo,
      fmtNum(aplicarEscala(l.nota_modulo)), l.status_modulo,
      l.acerto_direto, l.aprendizagem_mediada, l.recuo_sob_pressao,
    ]);
    const csv = gerarCsv(cab, rows, sep);
    return new Response(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="platao-classroom-${moduloId}-${turmaFiltro || 'todas'}.csv"`,
        'Cache-Control': 'no-store',
      },
    });
  }

  if (formato === 'calibracao') {
    return resposta(400, {
      erro: 'O formato único "calibracao" foi removido. Use /api/admin/calibracao/gerar e baixe os arquivos separados em /api/admin/calibracao/docente e /api/admin/calibracao/ia.',
    });
  }

  if (formato === 'matriz') {
    const matriz = await carregarMatrizNotas(db, turmaFiltro);
    const cab = ['turma', 'id_publico'];
    for (const m of matriz.modulos) {
      cab.push(`${m.id}_nota`, `${m.id}_protocolo`, `${m.id}_status`);
    }
    cab.push('media_geral');

    const rows = matriz.linhas.map((reg) => {
      const linha = [reg.turma, reg.id_publico];
      for (const m of matriz.modulos) {
        const d = reg.modulos[m.id];
        linha.push(fmtNum(d?.nota), d?.protocolo || '', d?.status || 'nao_iniciado');
      }
      linha.push(fmtNum(reg.media_geral));
      return linha;
    });

    const csv = gerarCsv(cab, rows, sep);
    return new Response(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="platao-notas-matriz-${turmaFiltro || 'todas'}.csv"`,
        'Cache-Control': 'no-store',
      },
    });
  }

  if (!moduloId) return resposta(400, { erro: 'Informe modulo_id para exportar por módulo.' });
  const dados = await montarDadosNotasModulo(db, moduloId, turmaFiltro);
  if (!dados) return resposta(404, { erro: 'Módulo ativo não encontrado.' });

  const cab = [
    'turma', 'id_publico', 'modulo_id', 'status_modulo', 'protocolo',
    'iniciado_em', 'concluido_em', 'questoes_respondidas', 'questoes_avaliadas',
    'questoes_excecao', 'acerto_direto', 'aprendizagem_mediada', 'recuo_sob_pressao',
    'nota_modulo', 'nota_parcial',
  ];
  const rows = dados.linhas.map((l) => [
    l.turma, l.id_publico, l.modulo_id, l.status_modulo, l.protocolo,
    l.iniciado_em, l.concluido_em, l.questoes_respondidas, l.questoes_avaliadas,
    l.questoes_excecao, l.acerto_direto, l.aprendizagem_mediada, l.recuo_sob_pressao,
    fmtNum(l.nota_modulo), fmtNum(l.nota_parcial),
  ]);
  const csv = gerarCsv(cab, rows, sep);
  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="platao-notas-${moduloId}-${turmaFiltro || 'todas'}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}

export async function apagarRespostas(request, db) {
  let b;
  try { b = await request.json(); } catch { return resposta(400, { erro: 'JSON inválido.' }); }

  const escopo = String(b?.escopo ?? '').trim();
  const moduloId = String(b?.modulo_id ?? '').trim();
  const turma = String(b?.turma ?? '').trim();
  const apagarCodigos = Boolean(b?.apagar_codigos);
  const exportouBackup = Boolean(b?.exportou_backup);
  const confirmacao = String(b?.confirmacao ?? '').trim().toUpperCase();

  if (!['modulo', 'turma', 'tudo'].includes(escopo)) {
    return resposta(400, { erro: 'Escopo inválido. Use "modulo", "turma" ou "tudo".' });
  }
  if (!exportouBackup) {
    return resposta(400, { erro: 'Confirme que você já exportou o backup CSV das notas antes de apagar.' });
  }
  const fraseEsperada = escopo === 'tudo' ? 'APAGAR TUDO' : 'APAGAR';
  if (confirmacao !== fraseEsperada) {
    return resposta(400, { erro: `Confirmação inválida. Digite exatamente "${fraseEsperada}".` });
  }

  let cmds = [];
  let idxAv = 0, idxTent = 0, idxSes = 0, idxCod = -1;
  if (escopo === 'modulo') {
    if (!moduloId) return resposta(400, { erro: 'Informe o modulo_id.' });
    if (apagarCodigos) return resposta(400, { erro: 'Não é possível apagar códigos ao limpar apenas um módulo.' });
    cmds = [
      db.prepare('DELETE FROM calibracao_amostras WHERE modulo_id = ?').bind(moduloId),
      db.prepare('DELETE FROM calibracao_lotes WHERE modulo_id = ?').bind(moduloId),
      db.prepare(
        `DELETE FROM avaliacoes WHERE tentativa_id IN (
          SELECT t.id FROM tentativas t JOIN questoes q ON q.id = t.questao_id WHERE q.modulo_id = ?
        )`
      ).bind(moduloId),
      db.prepare(
        `DELETE FROM tentativas WHERE questao_id IN (
          SELECT id FROM questoes WHERE modulo_id = ?
        )`
      ).bind(moduloId),
      db.prepare('DELETE FROM sessoes_modulo WHERE modulo_id = ?').bind(moduloId),
    ];
    idxAv = 2; idxTent = 3; idxSes = 4;
  } else if (escopo === 'turma') {
    if (!turma) return resposta(400, { erro: 'Informe o nome da turma.' });
    cmds = [
      db.prepare(
        `DELETE FROM calibracao_amostras WHERE tentativa_id IN (
          SELECT t.id FROM tentativas t JOIN codigos c ON c.hash = t.codigo_hash WHERE c.turma = ?
        )`
      ).bind(turma),
      db.prepare(
        `DELETE FROM avaliacoes WHERE tentativa_id IN (
          SELECT t.id FROM tentativas t JOIN codigos c ON c.hash = t.codigo_hash WHERE c.turma = ?
        )`
      ).bind(turma),
      db.prepare(
        `DELETE FROM tentativas WHERE codigo_hash IN (
          SELECT hash FROM codigos WHERE turma = ?
        )`
      ).bind(turma),
      db.prepare(
        `DELETE FROM sessoes_modulo WHERE codigo_hash IN (
          SELECT hash FROM codigos WHERE turma = ?
        )`
      ).bind(turma),
    ];
    idxAv = 1; idxTent = 2; idxSes = 3;
    if (apagarCodigos) {
      cmds.push(db.prepare('DELETE FROM codigos WHERE turma = ?').bind(turma));
      idxCod = 4;
    }
  } else {
    cmds = [
      db.prepare('DELETE FROM calibracao_amostras'),
      db.prepare('DELETE FROM calibracao_lotes'),
      db.prepare('DELETE FROM avaliacoes'),
      db.prepare('DELETE FROM tentativas'),
      db.prepare('DELETE FROM sessoes_modulo'),
    ];
    idxAv = 2; idxTent = 3; idxSes = 4;
    if (apagarCodigos) {
      cmds.push(db.prepare('DELETE FROM codigos'));
      idxCod = 5;
    }
  }

  const results = await db.batch(cmds);
  const ch = (i) => (i >= 0 ? Number(results[i]?.meta?.changes ?? 0) : 0);

  return resposta(200, {
    ok: true,
    escopo,
    modulo_id: escopo === 'modulo' ? moduloId : null,
    turma: escopo === 'turma' ? turma : null,
    apagados: {
      avaliacoes: ch(idxAv),
      tentativas: ch(idxTent),
      sessoes_modulo: ch(idxSes),
      codigos: idxCod >= 0 ? ch(idxCod) : 0,
    },
  });
}
