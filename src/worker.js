import { APP_HTML, MANIFEST_JSON } from './app-html.js';
import { ADMIN_HTML } from './admin-html.js';
import { ICON_192_BASE64, ICON_512_BASE64 } from './icons.js';
import { gerarConfronto } from './confronto.js';
import { CRITERIOS_RUBRICA, processarFila, avaliarUmaTentativa, reprocessarTentativaComIA } from './avaliador.js';
import {
  alternarModoEconomico,
  apagarRespostas,
  arquivarModulo,
  cadastrarCodigos,
  definirPrazoModulo,
  editarAluno,
  editarTextosModulo,
  excluirAluno,
  exportarCalibracaoLote,
  exportarNotasCsv,
  exportarNotasJson,
  gerarLoteCalibracao,
  listarAlunosTurma,
  listarExcecoes,
  obterResumoPainel,
  obterStatusLgpdAsync,
  obterTextosModulo,
  regenerarCodigoAluno,
  regenerarCodigosTurma,
  salvarFimSemestre,
  validarTentativaDocente,
  validarTodasContestacoes,
} from './admin.js';

const QUESTOES_POR_MODULO = 5;
const MIN_ALTERNATIVAS = 2;
const LETRAS = ['A', 'B', 'C', 'D'];
const TTL_SESSAO_SEG = 4 * 60 * 60;
const TOLERANCIA_INICIAL_MS = 10 * 1000;
const TOLERANCIA_REPLICA_MS = 60 * 1000;
const JANELA_CONTESTACAO_MS = 7 * 24 * 60 * 60 * 1000;

const resposta = (status, corpo) => Response.json(corpo, { status });
const enc = new TextEncoder();
const dec = new TextDecoder();

let jwksCache = { url: '', exp: 0, keys: [] };

function tokenIgual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function toBase64Url(str) {
  const bytes = enc.encode(str);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64UrlBytes(b64u) {
  const pad = b64u.length % 4 ? '='.repeat(4 - (b64u.length % 4)) : '';
  const bin = atob(b64u.replace(/-/g, '+').replace(/_/g, '/') + pad);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

function fromBase64Url(b64u) {
  return dec.decode(fromBase64UrlBytes(b64u));
}

async function sha256Hex(texto) {
  const buf = await crypto.subtle.digest('SHA-256', enc.encode(texto));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function hmacHex(segredo, texto) {
  const key = await crypto.subtle.importKey('raw', enc.encode(segredo), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(texto));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// Item 8 / Prompt B Item 3: SESSION_SECRET estrito, sem fallback (nunca ADMIN_TOKEN).
function segredoSessao(env) {
  return String(env?.SESSION_SECRET ?? '').trim();
}

async function criarTokenSessao(env, payload) {
  const segredo = segredoSessao(env);
  if (!segredo) throw new Error('SESSION_SECRET não configurado no servidor.');
  const corpo = toBase64Url(JSON.stringify(payload));
  const ass = await hmacHex(segredo, corpo);
  return `${corpo}.${ass}`;
}

async function verificarTokenSessao(request, env) {
  const auth = request.headers.get('Authorization') ?? '';
  if (!auth.startsWith('Bearer ')) return null;
  const [corpo, ass] = auth.slice(7).split('.');
  const segredo = segredoSessao(env);
  if (!corpo || !ass || !segredo) return null;
  const esperada = await hmacHex(segredo, corpo);
  if (!tokenIgual(ass, esperada)) return null;
  try {
    const dados = JSON.parse(fromBase64Url(corpo));
    if (!dados.hash || !dados.exp || dados.exp < Math.floor(Date.now() / 1000)) return null;
    // Item 6: verifica revogação de sessão após regenerar código
    const reg = await env.DB.prepare('SELECT sessao_rev, id_publico FROM codigos WHERE hash = ?').bind(dados.hash).first();
    if (!reg) return null;
    if (Number(dados.rev ?? 0) !== Number(reg.sessao_rev ?? 0)) return null;
    return { ...dados, id_publico: reg.id_publico || dados.id_publico || '' };
  } catch {
    return null;
  }
}

async function verificarCloudflareAccessJwt(request, env) {
  const team = String(env.ACCESS_TEAM_DOMAIN ?? '').trim().replace(/^https?:\/\//, '').replace(/\/+$/, '');
  const aud = String(env.ACCESS_AUD ?? '').trim();
  const jwt = request.headers.get('Cf-Access-Jwt-Assertion');
  if (!team || !aud || !jwt) return false;

  const partes = jwt.split('.');
  if (partes.length !== 3) return false;
  try {
    const header = JSON.parse(fromBase64Url(partes[0]));
    const payload = JSON.parse(fromBase64Url(partes[1]));
    if (header.alg !== 'RS256' || !header.kid) return false;

    const agora = Math.floor(Date.now() / 1000);
    if (typeof payload.exp !== 'number' || payload.exp < agora) return false;
    if (typeof payload.nbf === 'number' && payload.nbf > agora + 30) return false;
    const audOk = Array.isArray(payload.aud) ? payload.aud.includes(aud) : payload.aud === aud;
    if (!audOk) return false;
    const issEsperado = `https://${team}`;
    if (payload.iss !== issEsperado) return false;

    const permitidos = String(env.ACCESS_ALLOWED_EMAILS ?? '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
    if (permitidos.length > 0 && !permitidos.includes(String(payload.email ?? '').toLowerCase())) {
      return false;
    }

    const certsUrl = `${issEsperado}/cdn-cgi/access/certs`;
    if (jwksCache.url !== certsUrl || jwksCache.exp < agora || !jwksCache.keys.length) {
      const r = await fetch(certsUrl);
      if (!r.ok) return false;
      const data = await r.json();
      jwksCache = { url: certsUrl, exp: agora + 3600, keys: Array.isArray(data?.keys) ? data.keys : [] };
    }
    const jwk = jwksCache.keys.find((k) => k.kid === header.kid);
    if (!jwk) return false;

    const key = await crypto.subtle.importKey(
      'jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']
    );
    const sigBytes = fromBase64UrlBytes(partes[2]);
    return await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, sigBytes, enc.encode(`${partes[0]}.${partes[1]}`));
  } catch {
    return false;
  }
}

function bearerAdminValido(request, env) {
  const esperado = env.ADMIN_TOKEN ? `Bearer ${env.ADMIN_TOKEN}` : '';
  return Boolean(esperado && tokenIgual(request.headers.get('Authorization') ?? '', esperado));
}

async function autenticarAdmin(request, env) {
  if (bearerAdminValido(request, env)) {
    return true;
  }
  return await verificarCloudflareAccessJwt(request, env);
}

// Item 7: CSRF em mutações de /api/admin/* e /api/publicar sem Bearer válido
function verificarCsrfAdmin(request, env, url) {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method)) return true;
  if (bearerAdminValido(request, env)) return true;
  const origin = request.headers.get('Origin') ?? '';
  const ct = (request.headers.get('Content-Type') ?? '').toLowerCase();
  return origin === url.origin && ct.startsWith('application/json');
}

async function ordemAlternativas(codigoHash, questaoId, letrasPresentes = LETRAS) {
  const h = await sha256Hex(`${codigoHash}|${questaoId}`);
  const arr = LETRAS.filter((l) => letrasPresentes.includes(l));
  for (let i = arr.length - 1; i > 0; i--) {
    const byte = parseInt(h.slice((arr.length - 1 - i) * 2, (arr.length - i) * 2), 16);
    const j = byte % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

async function gerarProtocolo(env, codigoHash, moduloId, versao) {
  const mac = await hmacHex(segredoSessao(env), `${codigoHash}:${moduloId}:${versao}`);
  const slug = moduloId.replace(/[^a-z0-9]/gi, '').slice(0, 4).toUpperCase();
  return `PLT-${slug}-${mac.slice(0, 8).toUpperCase()}`;
}

function gerarNonce() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

function respostaHtmlComSeguranca(html) {
  const nonce = gerarNonce();
  const comNonce = html.replace('<script>', `<script nonce="${nonce}">`);
  return new Response(comNonce, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Content-Security-Policy': `default-src 'self'; script-src 'nonce-${nonce}'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'`,
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'same-origin',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    },
  });
}

function servirIconePng(base64) {
  const bin = atob(base64);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new Response(bytes, {
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=86400',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

export default {
  async fetch(request, env, ctx) {
    try {
      const url = new URL(request.url);
      const path = url.pathname;
      const method = request.method;

      if (method === 'GET' && path === '/') {
        return respostaHtmlComSeguranca(APP_HTML);
      }
      if (method === 'GET' && (path === '/admin' || path === '/admin/')) {
        return respostaHtmlComSeguranca(ADMIN_HTML);
      }
      if (method === 'GET' && path === '/manifest.webmanifest') {
        return new Response(MANIFEST_JSON, {
          headers: {
            'Content-Type': 'application/manifest+json; charset=utf-8',
            'X-Content-Type-Options': 'nosniff',
          },
        });
      }
      if (method === 'GET' && path === '/icon-192.png') return servirIconePng(ICON_192_BASE64);
      if (method === 'GET' && path === '/icon-512.png') return servirIconePng(ICON_512_BASE64);
    if (method === 'GET' && path === '/api/privacidade') {
      const lgpd = await obterStatusLgpdAsync(env);
      return resposta(200, {
        controlador: lgpd.controlador,
        contato: lgpd.contato,
        base_legal: lgpd.base_legal,
        fim_semestre: lgpd.fim_semestre,
        retencao_limite: lgpd.retencao_limite,
        gemini_ativo: lgpd.gemini_ativo,
        dados_tratados: ['nome', 'e-mail', 'respostas', 'telemetria', 'IP (HMAC)'],
      });
    }

    if (path === '/api/publicar') {
      if (method !== 'POST') return resposta(405, { erro: 'Use POST.' });
      if (!(await autenticarAdmin(request, env))) return resposta(401, { erro: 'Token inválido.' });
      if (!verificarCsrfAdmin(request, env, url)) return resposta(403, { erro: 'Requisição bloqueada pela proteção CSRF (Origin/Content-Type inválidos).' });
      let dados;
      try { dados = await request.json(); } catch { return resposta(400, { erro: 'JSON inválido.' }); }
      const erros = validarModulo(dados);
      if (erros.length) return resposta(400, { erro: erros.join(' ') });
      const avisos = detectarAvisosLetras(dados);
      if (avisos.length && !dados?.confirmar_avisos) {
        return resposta(409, {
          erro: 'Encontradas referências a letras (A–D) nos textos. Confirme os avisos para publicar mesmo assim.',
          avisos,
          requer_confirmacao: true,
        });
      }
      try { return await publicarModulo(env.DB, dados); }
      catch (e) { console.error(e); return resposta(500, { erro: 'Falha ao gravar. Nada foi publicado.' }); }
    }

    if (path.startsWith('/api/admin/')) {
      if (!(await autenticarAdmin(request, env))) return resposta(401, { erro: 'Autenticação administrativa necessária.' });
      if (!verificarCsrfAdmin(request, env, url)) return resposta(403, { erro: 'Requisição bloqueada pela proteção CSRF (Origin/Content-Type inválidos).' });

      if (path === '/api/admin/codigos' && method === 'POST') return await cadastrarCodigos(request, env);
      if (path === '/api/admin/resumo' && method === 'GET') return await obterResumoPainel(env, url);
      if (path === '/api/admin/configuracoes/fim-semestre' && (method === 'PATCH' || method === 'POST')) return await salvarFimSemestre(request, env);
      if (path === '/api/admin/excecoes' && method === 'GET') return await listarExcecoes(env.DB, url);
      if (path === '/api/admin/excecoes/validar-todas' && method === 'POST') return await validarTodasContestacoes(env.DB);
      const mRep = /^\/api\/admin\/excecoes\/([a-zA-Z0-9_-]+)\/reprocessar$/.exec(path);
      if (mRep && method === 'POST') {
        let body = {};
        try { body = await request.json(); } catch { /* corpo opcional */ }
        const res = await reprocessarTentativaComIA(env, mRep[1], { forcar: Boolean(body?.forcar) });
        if (res.status === 'nao_encontrada') return resposta(404, { erro: 'Tentativa não encontrada.' });
        if (res.status === 'incompleta') return resposta(409, { erro: 'Tentativa ainda não concluiu a réplica.' });
        if (res.status === 'ja_validada') return resposta(409, { erro: 'Tentativa já revisada pelo docente. Envie forcar: true para reprocessar.', requer_forcar: true });
        return resposta(200, res);
      }
      if (path === '/api/admin/calibracao/gerar' && method === 'POST') return await gerarLoteCalibracao(request, env.DB);
      if (path === '/api/admin/calibracao/docente' && method === 'GET') return await exportarCalibracaoLote(env.DB, url, 'docente');
      if (path === '/api/admin/calibracao/ia' && method === 'GET') return await exportarCalibracaoLote(env.DB, url, 'ia');
      if (path === '/api/admin/exportar/notas' && method === 'GET') return await exportarNotasCsv(env.DB, url);
      if (path === '/api/admin/exportar/notas-json' && method === 'GET') return await exportarNotasJson(env.DB, url);
      if (path === '/api/admin/apagar-respostas' && method === 'POST') return await apagarRespostas(request, env.DB);
      if (path === '/api/admin/status-fila' && method === 'GET') return await statusFila(env.DB);
      if (path === '/api/admin/processar-fila' && method === 'POST') {
        let body = {};
        try { body = await request.json(); } catch { /* corpo opcional */ }
        const limiteLote = body?.limite ? Number(body.limite) : undefined;
        const resumo = await processarFila(env, { limiteLote });
        return resposta(200, resumo);
      }
      const mRegAl = /^\/api\/admin\/alunos\/(EST-[A-F0-9]{8})\/regenerar-codigo$/i.exec(path);
      if (mRegAl && method === 'POST') return await regenerarCodigoAluno(request, env.DB, mRegAl[1].toUpperCase());
      const mAlunosTurma = /^\/api\/admin\/turmas\/([^/]+)\/alunos$/.exec(path);
      if (mAlunosTurma && method === 'GET') return await listarAlunosTurma(env.DB, decodeURIComponent(mAlunosTurma[1]));
      const mRegTurma = /^\/api\/admin\/turmas\/([^/]+)\/regenerar-codigos$/.exec(path);
      if (mRegTurma && method === 'POST') return await regenerarCodigosTurma(request, env.DB, decodeURIComponent(mRegTurma[1]));
      const mEditAl = /^\/api\/admin\/alunos\/(EST-[A-F0-9]{8})$/i.exec(path);
      if (mEditAl && (method === 'PATCH' || method === 'POST')) return await editarAluno(request, env.DB, mEditAl[1].toUpperCase());
      if (mEditAl && method === 'DELETE') return await excluirAluno(env.DB, mEditAl[1].toUpperCase());
      const mEco = /^\/api\/admin\/modulos\/([a-z0-9-]+)\/modo-economico$/.exec(path);
      if (mEco && method === 'POST') return await alternarModoEconomico(request, env.DB, mEco[1]);
      const mArq = /^\/api\/admin\/modulos\/([a-z0-9-]+)\/arquivar$/.exec(path);
      if (mArq && method === 'POST') return await arquivarModulo(request, env.DB, mArq[1]);
      const mPrazo = /^\/api\/admin\/modulos\/([a-z0-9-]+)\/prazo$/.exec(path);
      if (mPrazo && method === 'POST') return await definirPrazoModulo(request, env.DB, mPrazo[1]);
      const mTextos = /^\/api\/admin\/modulos\/([a-z0-9-]+)\/textos$/.exec(path);
      if (mTextos && method === 'GET') return await obterTextosModulo(env.DB, mTextos[1]);
      if (mTextos && (method === 'POST' || method === 'PATCH')) return await editarTextosModulo(request, env.DB, mTextos[1], detectarAvisosLetras);
      const mVal = /^\/api\/admin\/avaliacoes\/([a-zA-Z0-9_-]+)\/validar$/.exec(path);
      if (mVal && method === 'POST') return await validarTentativaDocente(request, env.DB, mVal[1]);

      return resposta(404, { erro: 'Rota administrativa inexistente.' });
    }

    if (path === '/api/entrar' && method === 'POST') {
      const segredo = segredoSessao(env);
      if (!segredo) return resposta(500, { erro: 'SESSION_SECRET não configurado no servidor.' });
      let body;
      try { body = await request.json(); } catch { return resposta(400, { erro: 'JSON inválido.' }); }
      const codigo = String(body?.codigo ?? '').trim().toUpperCase();
      if (!body?.aceite_privacidade) return resposta(400, { erro: 'É obrigatório confirmar ciência do aviso de privacidade e IA.' });
      if (!codigo) return resposta(400, { erro: 'Informe o código individual.' });

      // Rate limit: 100 falhas por IP (somente HMAC) em 15 minutos; limpa registros > 24h.
      const ipBruto = request.headers.get('CF-Connecting-IP') || request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() || 'desconhecido';
      const ipHmac = await hmacHex(segredo, ipBruto);
      await env.DB.prepare("DELETE FROM login_falhas WHERE criado_em < datetime('now', '-24 hours')").run();
      const { n: falhas } = await env.DB.prepare(
        "SELECT COUNT(*) AS n FROM login_falhas WHERE ip_hmac = ? AND criado_em >= datetime('now', '-15 minutes')"
      ).bind(ipHmac).first();
      if (Number(falhas || 0) >= 100) {
        return new Response(JSON.stringify({ erro: 'Muitas tentativas inválidas. Aguarde 15 minutos.' }), {
          status: 429,
          headers: { 'Content-Type': 'application/json', 'Retry-After': '900' },
        });
      }

      // Item 6: login consulta EXCLUSIVAMENTE hash_acesso (nunca hash).
      const hash = await sha256Hex(codigo);
      const reg = await env.DB.prepare('SELECT hash, turma, id_publico, sessao_rev FROM codigos WHERE hash_acesso = ?').bind(hash).first();
      if (!reg) {
        await env.DB.prepare('INSERT INTO login_falhas (ip_hmac) VALUES (?)').bind(ipHmac).run();
        return resposta(401, { erro: 'Código não encontrado.' });
      }
      const exp = Math.floor(Date.now() / 1000) + TTL_SESSAO_SEG;
      const token = await criarTokenSessao(env, {
        hash: reg.hash,
        turma: reg.turma,
        id_publico: reg.id_publico || '',
        rev: Number(reg.sessao_rev ?? 0),
        exp,
      });
      return resposta(200, {
        token,
        turma: reg.turma,
        id_publico: reg.id_publico || '',
        expira_em: new Date(exp * 1000).toISOString(),
      });
    }

    const sessao = await verificarTokenSessao(request, env);
    if (!sessao) return resposta(401, { erro: 'Autenticação necessária.' });

    if (path === '/api/modulos' && method === 'GET') return await listarModulos(env.DB, sessao);

    const mIniciar = /^\/api\/modulos\/([a-z0-9-]+)\/iniciar$/.exec(path);
    if (mIniciar && method === 'POST') return await iniciarOuRetomarModulo(env, sessao, mIniciar[1]);

    if (path === '/api/tentativas/inicial' && method === 'POST') return await registrarEscolhaInicial(request, env, sessao);
    if (path === '/api/tentativas/replica' && method === 'POST') return await registrarReplicaFinal(request, env, sessao, ctx);

    const mRes = /^\/api\/modulos\/([a-z0-9-]+)\/resultado$/.exec(path);
    if (mRes && method === 'GET') return await consultarResultado(env.DB, sessao, mRes[1]);

    const mCont = /^\/api\/avaliacoes\/([a-zA-Z0-9_-]+)\/contestar$/.exec(path);
    if (mCont && method === 'POST') return await contestarAvaliacao(request, env.DB, sessao, mCont[1]);

    return resposta(404, { erro: 'Rota inexistente.' });
    } catch (err) {
      console.error('Erro inesperado no Worker:', err);
      return resposta(500, { erro: 'Erro interno do servidor.' });
    }
  },

  async scheduled(_event, env, ctx) {
    ctx.waitUntil(processarFila(env));
  },
};

// ---------------- ETAPA 1 (v2) ----------------

// Item 2: Aviso sem flag /i global, sem "item", cobrindo listas (A e C, A, B e C, A ou D, A/B).
const REGEX_REF_LETRA = /(?:[Aa]lternativas?|[Oo]p[çc](?:[ãa]o|[õo]es)|[Ll]etras?)\s+[A-D](?:(?:\s*(?:,|\/|\be\b|\bou\b)\s*)[A-D])*(?![a-zA-ZÀ-ÿ])/g;

function detectarAvisosLetras(d) {
  const avisos = [];
  const checar = (campo, txt) => {
    const matches = String(txt ?? '').match(REGEX_REF_LETRA);
    if (matches?.length) {
      avisos.push(`${campo}: "${[...new Set(matches)].join('", "')}"`);
    }
  };
  for (const q of (Array.isArray(d?.questoes) ? d.questoes : [])) {
    const id = q?.id || '?';
    checar(`${id}.enunciado`, q?.enunciado);
    checar(`${id}.justificativa_esperada`, q?.justificativa_esperada);
    for (const l of LETRAS) {
      const a = q?.alternativas?.[l];
      if (!a) continue;
      checar(`${id}.alt_${l}.texto`, a.texto);
      checar(`${id}.alt_${l}.confronto`, a.confronto);
    }
  }
  return avisos;
}

const REGEX_ISO_COM_FUSO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/;

function validarModulo(d) {
  const erros = [];
  const texto = (v, max) => typeof v === 'string' && v.trim() !== '' && v.length <= max;
  if (!/^[a-z0-9-]{1,40}$/.test(d?.modulo?.id ?? '')) erros.push('Id do módulo: use minúsculas, números e hífen.');
  if (!texto(d?.modulo?.titulo, 120)) erros.push('Título do módulo ausente.');
  const { abre_em: a1, fecha_em: f1, duracao_min: dur } = d?.modulo ?? {};
  if (!f1 || typeof f1 !== 'string' || !REGEX_ISO_COM_FUSO.test(f1.trim()) || Number.isNaN(Date.parse(f1))) {
    erros.push('fecha_em é obrigatório e deve estar em ISO 8601 com fuso explícito (Z ou ±HH:MM).');
  }
  if (a1 && (typeof a1 !== 'string' || !REGEX_ISO_COM_FUSO.test(a1.trim()) || Number.isNaN(Date.parse(a1)))) {
    erros.push('abre_em deve estar em ISO 8601 com fuso explícito (Z ou ±HH:MM).');
  }
  if (a1 && f1 && !Number.isNaN(Date.parse(a1)) && !Number.isNaN(Date.parse(f1)) && Date.parse(f1) <= Date.parse(a1)) {
    erros.push('fecha_em deve ser posterior a abre_em.');
  }
  const durNum = dur === undefined || dur === null ? 50 : dur;
  if (!Number.isInteger(durNum) || durNum < 10 || durNum > 240) erros.push('duracao_min deve ser inteiro entre 10 e 240.');
  const qs = Array.isArray(d?.questoes) ? d.questoes : [];
  if (qs.length !== QUESTOES_POR_MODULO) erros.push(`O módulo exige ${QUESTOES_POR_MODULO} questões; há ${qs.length}.`);
  const ids = new Set();
  for (const q of qs) {
    const n = q?.id;
    if (!texto(n, 20) || ids.has(n)) erros.push(`Id de questão ausente ou repetido: ${n}.`);
    ids.add(n);
    if (!texto(q?.enunciado, 3000)) erros.push(`${n}: enunciado ausente ou longo.`);
    if (q?.conceitos_chave !== undefined && (typeof q.conceitos_chave !== 'string' || q.conceitos_chave.length > 500)) {
      erros.push(`${n}: conceitos_chave inválido ou longo.`);
    }
    if (!texto(q?.justificativa_esperada, 2000)) erros.push(`${n}: justificativa_esperada ausente ou longa.`);
    const altObj = q?.alternativas;
    if (!altObj || typeof altObj !== 'object' || Array.isArray(altObj)) {
      erros.push(`${n}: alternativas ausentes.`);
      continue;
    }
    const chavesInvalidas = Object.keys(altObj).filter((k) => !LETRAS.includes(k));
    if (chavesInvalidas.length) erros.push(`${n}: letras inválidas nas alternativas (${chavesInvalidas.join(', ')}). Use apenas A, B, C ou D.`);
    const presentes = LETRAS.filter((l) => altObj[l] !== undefined && altObj[l] !== null);
    if (presentes.length < MIN_ALTERNATIVAS || presentes.length > LETRAS.length) {
      erros.push(`${n}: informe entre ${MIN_ALTERNATIVAS} e ${LETRAS.length} alternativas; há ${presentes.length}.`);
    }
    for (const l of presentes) {
      const a = altObj[l];
      if (!texto(a?.texto, 600) || !texto(a?.confronto, 400)) erros.push(`${n}: alternativa ${l} sem texto ou confronto.`);
      if (![0, 50, 100].includes(a?.valor)) erros.push(`${n}: valor_${l} deve ser 0, 50 ou 100.`);
    }
    if (presentes.filter((l) => altObj[l]?.valor === 100).length !== 1) erros.push(`${n}: exatamente uma alternativa vale 100.`);
  }
  return erros;
}

async function publicarModulo(db, { modulo, questoes }) {
  const { v } = await db.prepare('SELECT COALESCE(MAX(versao),0) AS v FROM modulos WHERE id = ?').bind(modulo.id).first();
  const usado = await db.prepare('SELECT 1 FROM tentativas t JOIN questoes q ON q.id = t.questao_id WHERE q.modulo_id = ? LIMIT 1').bind(modulo.id).first();
  if (usado) return resposta(409, { erro: 'O módulo já tem respostas. Publique com outro id.' });
  const versao = v + 1;
  const duracao = Number.isInteger(modulo.duracao_min) ? modulo.duracao_min : 50;
  const abreUtc = modulo.abre_em ? new Date(modulo.abre_em).toISOString() : null;
  const fechaUtc = modulo.fecha_em ? new Date(modulo.fecha_em).toISOString() : null;
  const cmds = [
    db.prepare('UPDATE modulos SET ativo = 0 WHERE id = ?').bind(modulo.id),
    db.prepare('INSERT INTO modulos (id, versao, titulo, abre_em, fecha_em, duracao_min, ativo) VALUES (?,?,?,?,?,?,1)')
      .bind(modulo.id, versao, modulo.titulo.trim(), abreUtc, fechaUtc, duracao),
  ];
  for (let idx = 0; idx < questoes.length; idx++) {
    const q = questoes[idx];
    const qid = `${modulo.id}:${versao}:${q.id}`;
    cmds.push(
      db.prepare('INSERT INTO questoes (id, modulo_id, versao, ordem, enunciado, conceitos_chave, justificativa_esperada) VALUES (?,?,?,?,?,?,?)')
        .bind(qid, modulo.id, versao, idx + 1, q.enunciado.trim(), (q.conceitos_chave || '').trim(), q.justificativa_esperada.trim())
    );
    for (const l of LETRAS) {
      const a = q.alternativas?.[l];
      if (!a) continue;
      cmds.push(db.prepare('INSERT INTO alternativas (questao_id, letra, texto, valor, confronto) VALUES (?,?,?,?,?)')
        .bind(qid, l, a.texto.trim(), a.valor, a.confronto.trim()));
    }
  }
  await db.batch(cmds);
  return resposta(201, { modulo: modulo.id, versao, questoes: questoes.length, duracao_min: duracao });
}

// ---------------- ETAPA 2 (FLUXO DO ALUNO) ----------------

function estaAberto(m, agoraMs) {
  if (m.abre_em && agoraMs < Date.parse(m.abre_em)) return false;
  if (m.fecha_em && agoraMs > Date.parse(m.fecha_em)) return false;
  return true;
}

async function listarModulos(db, sessao) {
  const agora = Date.now();
  const { results } = await db.prepare(
    `SELECT m.id, m.versao, m.titulo, m.abre_em, m.fecha_em, m.duracao_min, m.arquivado,
            s.iniciado_em, s.concluido_em, s.protocolo,
            (SELECT COUNT(*) FROM questoes q WHERE q.modulo_id = m.id AND q.versao = m.versao) AS total_questoes,
            (SELECT COUNT(*) FROM tentativas t JOIN questoes q ON q.id = t.questao_id
              WHERE q.modulo_id = m.id AND q.versao = m.versao AND t.codigo_hash = ? AND t.situacao != 'confronto') AS respondidas
     FROM modulos m
     LEFT JOIN sessoes_modulo s ON s.modulo_id = m.id AND s.versao = m.versao AND s.codigo_hash = ?
     WHERE m.ativo = 1 AND (m.arquivado = 0 OR s.iniciado_em IS NOT NULL)
     ORDER BY m.publicado_em DESC`
  ).bind(sessao.hash, sessao.hash).all();

  return resposta(200, {
    modulos: results.map((m) => {
      const fechaMs = m.fecha_em ? Date.parse(m.fecha_em) : null;
      const liberacaoMs = fechaMs !== null ? fechaMs + TOLERANCIA_REPLICA_MS : null;
      const liberado = liberacaoMs !== null && agora >= liberacaoMs;
      const expiraIndMs = m.iniciado_em
        ? Math.min(Date.parse(m.iniciado_em) + Number(m.duracao_min || 50) * 60 * 1000, fechaMs ?? Infinity)
        : null;
      const tempoEsgotado = expiraIndMs !== null && agora > expiraIndMs + TOLERANCIA_REPLICA_MS;
      return {
        id: m.id,
        titulo: m.titulo,
        abre_em: m.abre_em,
        fecha_em: m.fecha_em,
        liberacao_em: liberacaoMs !== null ? new Date(liberacaoMs).toISOString() : null,
        duracao_min: m.duracao_min,
        arquivado: Number(m.arquivado || 0) === 1,
        aberto: Number(m.arquivado || 0) === 1 ? false : estaAberto(m, agora),
        iniciado: Boolean(m.iniciado_em),
        concluido: Boolean(m.concluido_em),
        tempo_esgotado: tempoEsgotado,
        liberado,
        pode_ver_resultado: Boolean(m.concluido_em || tempoEsgotado || liberado),
        protocolo: m.protocolo,
        respondidas: m.respondidas,
        total_questoes: m.total_questoes,
      };
    }),
  });
}

async function iniciarOuRetomarModulo(env, sessao, moduloId) {
  const db = env.DB;
  const m = await db.prepare('SELECT * FROM modulos WHERE id = ? AND ativo = 1').bind(moduloId).first();
  if (!m) return resposta(404, { erro: 'Módulo não encontrado.' });
  if (Number(m.arquivado || 0) === 1) return resposta(403, { erro: 'Este módulo está arquivado e não aceita novas respostas.' });

  let ses = await db.prepare(
    'SELECT * FROM sessoes_modulo WHERE codigo_hash = ? AND modulo_id = ? AND versao = ?'
  ).bind(sessao.hash, m.id, m.versao).first();

  if (ses?.concluido_em) {
    return resposta(200, { concluido: true, protocolo: ses.protocolo, modulo_titulo: m.titulo });
  }

  const agora = Date.now();
  if (!estaAberto(m, agora)) {
    return resposta(403, { erro: 'Este módulo está fora do período de abertura.' });
  }

  if (!ses) {
    const iniciadoEm = new Date(agora).toISOString();
    await db.prepare(
      'INSERT OR IGNORE INTO sessoes_modulo (codigo_hash, modulo_id, versao, iniciado_em) VALUES (?,?,?,?)'
    ).bind(sessao.hash, m.id, m.versao, iniciadoEm).run();
    ses = await db.prepare(
      'SELECT * FROM sessoes_modulo WHERE codigo_hash = ? AND modulo_id = ? AND versao = ?'
    ).bind(sessao.hash, m.id, m.versao).first();
  }

  const expiraMs = Math.min(
    Date.parse(ses.iniciado_em) + m.duracao_min * 60 * 1000,
    m.fecha_em ? Date.parse(m.fecha_em) : Infinity
  );
  const { results: qs } = await db.prepare(
    'SELECT id, ordem, enunciado FROM questoes WHERE modulo_id = ? AND versao = ? ORDER BY ordem ASC'
  ).bind(m.id, m.versao).all();

  const { results: tents } = await db.prepare(
    `SELECT t.id, t.questao_id, t.escolha_inicial, t.confronto, t.situacao
     FROM tentativas t JOIN questoes q ON q.id = t.questao_id
     WHERE t.codigo_hash = ? AND q.modulo_id = ? AND q.versao = ?`
  ).bind(sessao.hash, m.id, m.versao).all();

  const mapaT = new Map(tents.map((t) => [t.questao_id, t]));
  const pendente = qs.find((q) => {
    const t = mapaT.get(q.id);
    return !t || t.situacao === 'confronto';
  });
  const tPend = pendente ? mapaT.get(pendente.id) : null;
  const tolMs = (tPend && tPend.situacao === 'confronto' && tPend.confronto) ? TOLERANCIA_REPLICA_MS : 0;
  if (pendente && agora > expiraMs + tolMs) {
    return resposta(403, { erro: 'Tempo individual deste módulo encerrado.' });
  }

  if (!pendente) {
    const protocolo = await gerarProtocolo(env, sessao.hash, m.id, m.versao);
    await db.prepare(
      'UPDATE sessoes_modulo SET concluido_em = ?, protocolo = ? WHERE codigo_hash = ? AND modulo_id = ? AND versao = ?'
    ).bind(new Date(agora).toISOString(), protocolo, sessao.hash, m.id, m.versao).run();
    return resposta(200, { concluido: true, protocolo, modulo_titulo: m.titulo });
  }

  const { results: alts } = await db.prepare(
    'SELECT letra, texto FROM alternativas WHERE questao_id = ?'
  ).bind(pendente.id).all();
  const ordem = await ordemAlternativas(sessao.hash, pendente.id, alts.map((a) => a.letra));
  const mapaAlt = new Map(alts.map((a) => [a.letra, a.texto]));
  const alternativasVisuais = ordem.map((letraReal, idx) => ({
    indice_visual: idx,
    rotulo: LETRAS[idx],
    texto: mapaAlt.get(letraReal),
  }));

  const tExist = mapaT.get(pendente.id);
  const basePayload = {
    concluido: false,
    modulo_titulo: m.titulo,
    indice: pendente.ordem,
    total: qs.length,
    expira_em: new Date(expiraMs).toISOString(),
    questao: { id: pendente.id, enunciado: pendente.enunciado, alternativas: alternativasVisuais },
  };

  if (tExist && tExist.situacao === 'confronto' && tExist.confronto) {
    return resposta(200, {
      ...basePayload,
      etapa: 'confronto',
      tentativa_id: tExist.id,
      confronto: tExist.confronto,
      escolha_visual_inicial: ordem.indexOf(tExist.escolha_inicial),
    });
  }

  return resposta(200, { ...basePayload, etapa: 'inicial' });
}

async function registrarEscolhaInicial(request, env, sessao) {
  const db = env.DB;
  let b;
  try { b = await request.json(); } catch { return resposta(400, { erro: 'JSON inválido.' }); }

  const { modulo_id, questao_id, escolha_visual, justificativa, tempo_resposta_seg, colou_texto, trocas_aba } = b ?? {};
  const just = String(justificativa ?? '').trim();
  if (!Number.isInteger(escolha_visual) || escolha_visual < 0 || escolha_visual > 3) {
    return resposta(400, { erro: 'Alternativa inválida.' });
  }
  if (just.length < 200 || just.length > 1000) {
    return resposta(400, { erro: 'A justificativa deve ter entre 200 e 1.000 caracteres.' });
  }

  const q = await db.prepare(
    `SELECT q.id, q.modulo_id, q.versao, q.enunciado, m.duracao_min, m.fecha_em, m.modo_economico, m.arquivado, s.iniciado_em, s.concluido_em
     FROM questoes q
     JOIN modulos m ON m.id = q.modulo_id AND m.versao = q.versao AND m.ativo = 1
     JOIN sessoes_modulo s ON s.modulo_id = m.id AND s.versao = m.versao AND s.codigo_hash = ?
     WHERE q.id = ? AND q.modulo_id = ?`
  ).bind(sessao.hash, questao_id, modulo_id).first();

  if (!q) return resposta(404, { erro: 'Sessão ou questão não encontrada.' });
  if (Number(q.arquivado || 0) === 1) return resposta(403, { erro: 'Este módulo está arquivado e não aceita novas respostas.' });
  if (q.concluido_em) return resposta(409, { erro: 'Módulo já concluído.' });

  const expiraMs = Math.min(Date.parse(q.iniciado_em) + q.duracao_min * 60 * 1000, q.fecha_em ? Date.parse(q.fecha_em) : Infinity);
  if (Date.now() > expiraMs + TOLERANCIA_INICIAL_MS) return resposta(403, { erro: 'Tempo individual encerrado.' });

  const { results: alts } = await db.prepare('SELECT letra, texto, confronto FROM alternativas WHERE questao_id = ?').bind(q.id).all();
  const ordem = await ordemAlternativas(sessao.hash, q.id, alts.map((a) => a.letra));
  if (escolha_visual < 0 || escolha_visual >= ordem.length) {
    return resposta(400, { erro: 'Alternativa inválida para esta questão.' });
  }
  const letraReal = ordem[escolha_visual];
  const escolhida = alts.find((a) => a.letra === letraReal);
  const outras = alts.filter((a) => a.letra !== letraReal);

  // Item 8: reserva atômica no D1 ANTES de chamar a IA (UNIQUE + meta.changes === 1; lease de 2 min)
  const agoraIso = new Date().toISOString();
  const limiteLeaseIso = new Date(Date.now() - 2 * 60 * 1000).toISOString();
  let tentativaId = crypto.randomUUID();

  const resIns = await db.prepare(
    `INSERT OR IGNORE INTO tentativas
      (id, codigo_hash, questao_id, escolha_inicial, justificativa, confronto, origem_confronto, ordem_visual, reservado_em, tempo_resposta_seg, colou_texto, trocas_aba, situacao)
     VALUES (?,?,?,?,?, NULL, NULL, ?, ?, ?, ?, ?, 'confronto')`
  ).bind(
    tentativaId, sessao.hash, q.id, letraReal, just, JSON.stringify(ordem), agoraIso,
    Number.isFinite(Number(tempo_resposta_seg)) ? Math.max(0, Math.round(Number(tempo_resposta_seg))) : null,
    colou_texto ? 1 : 0,
    Number.isFinite(Number(trocas_aba)) ? Math.max(0, Math.round(Number(trocas_aba))) : 0
  ).run();

  if (!resIns?.meta?.changes) {
    const existente = await db.prepare(
      'SELECT id, confronto, reservado_em FROM tentativas WHERE codigo_hash = ? AND questao_id = ?'
    ).bind(sessao.hash, q.id).first();
    if (!existente || existente.confronto) {
      return resposta(409, { erro: 'Esta questão já possui escolha inicial registrada.' });
    }
    if (existente.reservado_em && existente.reservado_em > limiteLeaseIso) {
      return resposta(409, { erro: 'Envio já em processamento. Aguarde alguns segundos.' });
    }
    // Reserva expirada (> 2 min): retoma atomicamente
    const resRec = await db.prepare(
      `UPDATE tentativas SET escolha_inicial = ?, justificativa = ?, ordem_visual = ?, reservado_em = ?
       WHERE id = ? AND confronto IS NULL AND (reservado_em IS NULL OR reservado_em <= ?)`
    ).bind(letraReal, just, JSON.stringify(ordem), agoraIso, existente.id, limiteLeaseIso).run();
    if (!resRec?.meta?.changes) {
      return resposta(409, { erro: 'Envio já em processamento. Aguarde alguns segundos.' });
    }
    tentativaId = existente.id;
  }

  let conf;
  try {
    conf = await gerarConfronto(env, {
      enunciado: q.enunciado,
      alternativaLetra: LETRAS[escolha_visual],
      alternativaTexto: escolhida.texto,
      outrasAlternativas: outras.map((o) => ({ letra: LETRAS[ordem.indexOf(o.letra)], texto: o.texto })),
      justificativa: just,
      confrontoReserva: escolhida.confronto,
      modoEconomico: Boolean(q.modo_economico),
    });
  } catch {
    conf = { texto: escolhida.confronto, origem: 'reserva' };
  }

  await db.prepare(
    'UPDATE tentativas SET confronto = ?, origem_confronto = ?, reservado_em = NULL WHERE id = ? AND confronto IS NULL'
  ).bind(conf.texto, conf.origem, tentativaId).run();

  return resposta(201, { tentativa_id: tentativaId, confronto: conf.texto, origem_confronto: conf.origem });
}

async function registrarReplicaFinal(request, env, sessao, ctx) {
  const db = env.DB;
  let b;
  try { b = await request.json(); } catch { return resposta(400, { erro: 'JSON inválido.' }); }

  const { tentativa_id, escolha_visual_final, replica } = b ?? {};
  const rep = String(replica ?? '').trim();
  if (!Number.isInteger(escolha_visual_final) || escolha_visual_final < 0 || escolha_visual_final > 3) {
    return resposta(400, { erro: 'Escolha final inválida.' });
  }
  if (rep.length < 3 || rep.length > 800) {
    return resposta(400, { erro: 'A réplica deve ter entre 3 e 800 caracteres.' });
  }

  const t = await db.prepare(
    `SELECT t.id, t.questao_id, t.situacao, q.modulo_id, q.versao,
            m.duracao_min, m.fecha_em, m.arquivado, s.iniciado_em
     FROM tentativas t
     JOIN questoes q ON q.id = t.questao_id
     JOIN modulos m ON m.id = q.modulo_id AND m.versao = q.versao
     JOIN sessoes_modulo s ON s.modulo_id = m.id AND s.versao = m.versao AND s.codigo_hash = t.codigo_hash
     WHERE t.id = ? AND t.codigo_hash = ?`
  ).bind(tentativa_id, sessao.hash).first();

  if (!t) return resposta(404, { erro: 'Tentativa não encontrada.' });
  if (Number(t.arquivado || 0) === 1) return resposta(403, { erro: 'Este módulo está arquivado e não aceita novas respostas.' });
  if (t.situacao !== 'confronto') return resposta(409, { erro: 'Réplica já registrada para esta questão.' });

  const expiraMs = Math.min(Date.parse(t.iniciado_em) + t.duracao_min * 60 * 1000, t.fecha_em ? Date.parse(t.fecha_em) : Infinity);
  if (Date.now() > expiraMs + TOLERANCIA_REPLICA_MS) {
    return resposta(403, { erro: 'Tempo individual encerrado.' });
  }

  const { results: altsFinal } = await db.prepare('SELECT letra FROM alternativas WHERE questao_id = ?').bind(t.questao_id).all();
  const ordem = await ordemAlternativas(sessao.hash, t.questao_id, altsFinal.map((a) => a.letra));
  if (escolha_visual_final < 0 || escolha_visual_final >= ordem.length) {
    return resposta(400, { erro: 'Escolha final inválida para esta questão.' });
  }
  const letraFinal = ordem[escolha_visual_final];

  const resUpd = await db.prepare(
    `UPDATE tentativas SET replica = ?, escolha_final = ?, situacao = 'pendente'
     WHERE id = ? AND codigo_hash = ? AND situacao = 'confronto' AND confronto IS NOT NULL`
  ).bind(rep, letraFinal, t.id, sessao.hash).run();
  if (!resUpd?.meta?.changes) {
    return resposta(409, { erro: 'Réplica já registrada ou confronto ainda não concluído.' });
  }

  if (ctx && typeof ctx.waitUntil === 'function') {
    ctx.waitUntil(avaliarUmaTentativa(env, t.id).catch((e) => console.error('Falha na avaliação imediata:', e)));
  }

  const { total } = await db.prepare('SELECT COUNT(*) AS total FROM questoes WHERE modulo_id = ? AND versao = ?').bind(t.modulo_id, t.versao).first();
  const { feitas } = await db.prepare(
    `SELECT COUNT(*) AS feitas FROM tentativas t JOIN questoes q ON q.id = t.questao_id
     WHERE t.codigo_hash = ? AND q.modulo_id = ? AND q.versao = ? AND t.situacao != 'confronto'`
  ).bind(sessao.hash, t.modulo_id, t.versao).first();

  if (feitas >= total) {
    const protocolo = await gerarProtocolo(env, sessao.hash, t.modulo_id, t.versao);
    await db.prepare(
      'UPDATE sessoes_modulo SET concluido_em = ?, protocolo = ? WHERE codigo_hash = ? AND modulo_id = ? AND versao = ?'
    ).bind(new Date().toISOString(), protocolo, sessao.hash, t.modulo_id, t.versao).run();
    return resposta(200, { concluido: true, protocolo });
  }

  return resposta(200, { concluido: false, feitas, total });
}

async function consultarResultado(db, sessao, moduloId) {
  const m = await db.prepare('SELECT * FROM modulos WHERE id = ? AND ativo = 1').bind(moduloId).first();
  if (!m) return resposta(404, { erro: 'Módulo não encontrado.' });

  const ses = await db.prepare(
    'SELECT * FROM sessoes_modulo WHERE codigo_hash = ? AND modulo_id = ? AND versao = ?'
  ).bind(sessao.hash, m.id, m.versao).first();

  if (Number(m.arquivado || 0) === 1 && !ses) {
    return resposta(403, { erro: 'Módulo arquivado sem participação registrada.' });
  }

  const agora = Date.now();
  const fechaMs = m.fecha_em ? Date.parse(m.fecha_em) : null;
  const liberacaoMs = fechaMs !== null ? fechaMs + TOLERANCIA_REPLICA_MS : null;
  const liberacaoIso = liberacaoMs !== null ? new Date(liberacaoMs).toISOString() : null;
  const prazoEncerrado = liberacaoMs !== null && agora >= liberacaoMs;
  const expiraIndMs = ses?.iniciado_em
    ? Math.min(Date.parse(ses.iniciado_em) + Number(m.duracao_min || 50) * 60 * 1000, fechaMs ?? Infinity)
    : null;
  const tempoIndEsgotado = expiraIndMs !== null && agora > expiraIndMs + TOLERANCIA_REPLICA_MS;

  if (!prazoEncerrado && !ses?.concluido_em && !tempoIndEsgotado) {
    return resposta(403, { erro: 'Módulo ainda não concluído.' });
  }

  // Antes da liberação, NENHUMA rota do aluno devolve nota, pontos, níveis, trechos, trajetória, gabarito, feedback ou observação.
  if (!prazoEncerrado) {
    const { n: totalQ } = await db.prepare('SELECT COUNT(*) AS n FROM questoes WHERE modulo_id = ? AND versao = ?').bind(m.id, m.versao).first();
    const { n: respQ } = await db.prepare(
      `SELECT COUNT(*) AS n FROM tentativas t JOIN questoes q ON q.id = t.questao_id
       WHERE t.codigo_hash = ? AND q.modulo_id = ? AND q.versao = ? AND t.situacao != 'confronto'`
    ).bind(sessao.hash, m.id, m.versao).first();
    return resposta(200, {
      liberado: false,
      titulo: m.titulo,
      protocolo: ses?.protocolo || null,
      respondidas: Number(respQ || 0),
      total_questoes: Number(totalQ || 0),
      fecha_em: m.fecha_em || null,
      liberacao_em: liberacaoIso,
      libera_em: liberacaoIso,
      mensagem: m.fecha_em
        ? 'Envio confirmado. Notas, rubrica, feedback e gabarito serão liberados após o encerramento do prazo.'
        : 'Envio confirmado. Aguardando definição de prazo pelo docente para liberação de notas e gabarito.',
    });
  }

  const gabaritoLiberado = true;

  // Busca TODAS as questões do módulo (inclusive sem sessão ou sem réplica enviada)
  const { results } = await db.prepare(
    `SELECT q.id AS questao_id, q.ordem, q.justificativa_esperada,
            t.id AS tentativa_id, t.escolha_inicial, t.escolha_final, t.situacao,
            ai.valor AS valor_inicial, af.valor AS valor_final,
            ac.texto AS texto_correto,
            av.nota, av.niveis_sugeridos, av.niveis_validados, av.publicado_em, av.validado_em, av.contestacao,
            av.resposta_docente, av.feedback_formativo
     FROM questoes q
     LEFT JOIN tentativas t ON t.questao_id = q.id AND t.codigo_hash = ?
     LEFT JOIN alternativas ai ON ai.questao_id = q.id AND ai.letra = t.escolha_inicial
     LEFT JOIN alternativas af ON af.questao_id = q.id AND af.letra = t.escolha_final
     LEFT JOIN alternativas ac ON ac.questao_id = q.id AND ac.valor = 100
     LEFT JOIN avaliacoes av ON av.tentativa_id = t.id
     WHERE q.modulo_id = ? AND q.versao = ?
     ORDER BY q.ordem ASC`
  ).bind(sessao.hash, m.id, m.versao).all();

  const entregues = results.filter((r) => r.tentativa_id && r.situacao !== 'confronto');
  const pendentes = entregues.filter((r) => r.situacao === 'pendente').length;
  const emRevisao = entregues.filter((r) => r.nota === null || !['publicada', 'validada'].includes(r.situacao)).length;
  if (emRevisao > 0) {
    return resposta(200, {
      liberado: false,
      status: 'em_avaliacao',
      titulo: m.titulo,
      protocolo: ses?.protocolo || null,
      respondidas: entregues.length,
      total_questoes: results.length,
      fecha_em: m.fecha_em,
      liberacao_em: liberacaoIso,
      libera_em: liberacaoIso,
      mensagem: pendentes > 0
        ? 'Suas respostas ainda estão em avaliação. Volte em breve.'
        : 'Suas justificativas estão em revisão docente. Volte em breve.',
    });
  }

  const somaNotas = results.reduce((acc, r) => {
    const concluida = r.tentativa_id && r.situacao !== 'confronto' && r.nota !== null;
    return acc + (concluida ? Number(r.nota) : 0);
  }, 0);
  const notaModulo = results.length ? Math.round((somaNotas / results.length) * 10) / 10 : 0;

  const itens = results.map((r) => {
    const respondida = Boolean(r.tentativa_id && r.situacao !== 'confronto');
    if (!respondida) {
      return {
        tentativa_id: null,
        nota: 0,
        sem_resposta: true,
        trajetoria: 'Sem réplica enviada (nota 0)',
        revisado_docente: false,
        pontos_escolha: 0,
        pontos_justificativa: 0,
        criterios: [],
        feedback_formativo: 'Questão não finalizada dentro do prazo.',
        contestacao: null,
        resposta_docente: null,
        pode_contestar: false,
        gabarito: {
          texto_correto: r.texto_correto || '',
          justificativa_esperada: r.justificativa_esperada || '',
        },
      };
    }

    let trajetoria = 'Decisão mantida';
    if (r.valor_inicial === 100 && r.valor_final === 100) trajetoria = 'Acerto direto (manteve sob confronto)';
    else if (r.valor_inicial < 100 && r.valor_final > r.valor_inicial) trajetoria = 'Aprendizagem mediada (aprimorou após confronto)';
    else if (r.valor_inicial === 100 && r.valor_final < 100) trajetoria = 'Recuo sob pressão (alterou acerto inicial)';

    const baseDatas = [liberacaoIso, r.publicado_em, r.validado_em].filter(Boolean).map((d) => Date.parse(d));
    const refMs = baseDatas.length ? Math.max(...baseDatas) : null;
    const podeContestar = refMs !== null && !r.contestacao && (agora - refMs <= JANELA_CONTESTACAO_MS);
    let pontosEscolha = null;
    let pontosJustificativa = null;
    let criterios = [];
    let feedbackFormativo = r.feedback_formativo || '';
    const baseJson = r.niveis_validados || r.niveis_sugeridos;
    if (baseJson) {
      try {
        const parsed = JSON.parse(baseJson);
        if (!feedbackFormativo && parsed?.feedback_formativo) {
          feedbackFormativo = String(parsed.feedback_formativo);
        }
        const mapaCrits = parsed?.criterios || parsed;
        if (mapaCrits && typeof mapaCrits === 'object') {
          let somaJ = 0;
          criterios = CRITERIOS_RUBRICA.map((c) => {
            const raw = mapaCrits[c.chave];
            const nivel = typeof raw === 'number' ? raw : Number(raw?.nivel ?? 0);
            const trecho = typeof raw === 'object' && raw?.trecho ? String(raw.trecho) : '';
            const ptsBruto = (nivel / 3) * c.max_pontos;
            somaJ += ptsBruto;
            return {
              chave: c.chave,
              rotulo: c.rotulo,
              nivel,
              max_pontos: c.max_pontos,
              pontos: Math.round(ptsBruto * 10) / 10,
              trecho,
            };
          });
          pontosEscolha = Math.round(((Number(r.valor_final) / 100) * 40) * 10) / 10;
          pontosJustificativa = Math.round(somaJ * 10) / 10;
        }
      } catch { /* mantém apenas a nota total se JSON legado */ }
    }
    const item = {
      tentativa_id: r.tentativa_id,
      nota: r.nota,
      trajetoria,
      revisado_docente: Boolean(r.validado_em),
      pontos_escolha: pontosEscolha,
      pontos_justificativa: pontosJustificativa,
      criterios,
      feedback_formativo: feedbackFormativo,
      contestacao: r.contestacao,
      resposta_docente: r.resposta_docente || null,
      pode_contestar: podeContestar,
    };
    if (gabaritoLiberado) {
      item.gabarito = {
        texto_correto: r.texto_correto || '',
        justificativa_esperada: r.justificativa_esperada || '',
      };
    }
    return item;
  });

  return resposta(200, {
    liberado: true,
    gabarito_liberado: gabaritoLiberado,
    fecha_em: m.fecha_em,
    liberacao_em: liberacaoIso,
    titulo: m.titulo,
    protocolo: ses?.protocolo || null,
    nota_modulo: notaModulo,
    itens,
  });
}

async function contestarAvaliacao(request, db, sessao, tentativaId) {
  let b;
  try { b = await request.json(); } catch { return resposta(400, { erro: 'JSON inválido.' }); }
  const txt = String(b?.contestacao ?? '').trim();
  if (txt.length < 20 || txt.length > 1000) return resposta(400, { erro: 'A contestação deve ter entre 20 e 1.000 caracteres.' });

  const reg = await db.prepare(
    `SELECT av.tentativa_id, av.publicado_em, av.validado_em, av.contestacao, t.situacao, m.fecha_em
     FROM avaliacoes av
     JOIN tentativas t ON t.id = av.tentativa_id
     JOIN questoes q ON q.id = t.questao_id
     JOIN modulos m ON m.id = q.modulo_id AND m.versao = q.versao
     WHERE av.tentativa_id = ? AND t.codigo_hash = ?`
  ).bind(tentativaId, sessao.hash).first();

  if (!reg || !['publicada', 'validada'].includes(reg.situacao)) return resposta(404, { erro: 'Avaliação não disponível para contestação.' });
  if (reg.contestacao) return resposta(409, { erro: 'Contestação já registrada.' });
  if (!reg.fecha_em || Date.now() < Date.parse(reg.fecha_em) + TOLERANCIA_REPLICA_MS) {
    return resposta(403, { erro: 'Contestações só são permitidas após a liberação do módulo (fecha_em + 60 s).' });
  }
  const liberacaoIso = new Date(Date.parse(reg.fecha_em) + TOLERANCIA_REPLICA_MS).toISOString();
  const baseDatas = [liberacaoIso, reg.publicado_em, reg.validado_em].filter(Boolean).map((d) => Date.parse(d));
  const refMs = Math.max(...baseDatas);
  if (Date.now() - refMs > JANELA_CONTESTACAO_MS) {
    return resposta(403, { erro: 'Prazo de 7 dias para contestação encerrado.' });
  }

  await db.prepare(
    `UPDATE avaliacoes SET contestacao = ?, contestado_em = ?, flag_revisao = 1, motivo_flag = 'contestacao_aluno'
     WHERE tentativa_id = ?`
  ).bind(txt, new Date().toISOString(), tentativaId).run();

  return resposta(200, { ok: true, mensagem: 'Contestação registrada para revisão do docente.' });
}

async function statusFila(db) {
  const { results: porSit } = await db.prepare(
    'SELECT situacao, COUNT(*) AS total FROM tentativas GROUP BY situacao'
  ).all();
  const excecoes = await db.prepare(
    'SELECT COUNT(*) AS total FROM avaliacoes WHERE flag_revisao = 1'
  ).first();
  const contestacoes = await db.prepare(
    'SELECT COUNT(*) AS total FROM avaliacoes WHERE contestacao IS NOT NULL AND (validado_em IS NULL OR (contestado_em IS NOT NULL AND validado_em < contestado_em))'
  ).first();
  const dia = new Date().toISOString().slice(0, 10);
  const uso = await db.prepare(
    'SELECT chamadas, neurons_estimados FROM uso_diario_ia WHERE dia = ?'
  ).bind(dia).first();
  const mapaSit = {};
  for (const r of porSit) mapaSit[r.situacao] = r.total;
  return resposta(200, {
    situacoes: mapaSit,
    excecoes_sinalizadas: excecoes?.total ?? 0,
    contestacoes_abertas: contestacoes?.total ?? 0,
    uso_ia_hoje: { dia, chamadas: uso?.chamadas ?? 0, neurons_estimados: uso?.neurons_estimados ?? 0 },
  });
}
