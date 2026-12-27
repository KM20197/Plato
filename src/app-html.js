export const MANIFEST_JSON = JSON.stringify({
  name: 'Platão — Tutor de Decisões em Administração',
  short_name: 'Platão',
  start_url: '/',
  display: 'standalone',
  background_color: '#eaf4ee',
  theme_color: '#1f6f54',
  icons: [
    { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
    { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
  ],
});

export const APP_HTML = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#1f6f54">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png">
<link rel="apple-touch-icon" sizes="192x192" href="/icon-192.png">
<title>Platão — Tutor de Decisões</title>
<style>
  :root { --primary:#1f6f54; --primary-dark:#17553f; --bg:#eaf4ee; --card:#ffffff; --txt:#162b22; --muted:#486357; --bd:#cfe3d7; --soft:#e3f1e9; --warn:#9a5b13; --err:#b42318; --ok:#157347; }
  * { box-sizing:border-box; }
  body { margin:0; font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif; background:var(--bg); color:var(--txt); line-height:1.5; }
  header { background:var(--primary); color:#fff; padding:14px 18px; display:flex; justify-content:space-between; align-items:center; gap:12px; box-shadow:0 2px 6px rgba(22,43,34,.08); }
  header h1 { margin:0; font-size:1.1rem; }
  main { max-width:740px; margin:20px auto; padding:0 14px 48px; }
  .card { background:var(--card); border:1px solid var(--bd); border-radius:12px; padding:20px; margin-bottom:16px; box-shadow:0 2px 8px rgba(22,43,34,.05); }
  .muted { color:var(--muted); font-size:.92rem; }
  .badge { display:inline-block; padding:3px 9px; border-radius:999px; font-size:.8rem; font-weight:600; background:var(--soft); color:var(--primary); }
  .badge.ok { background:#d4f0df; color:var(--ok); }
  .badge.warn { background:#fef3dc; color:var(--warn); }
  label.opt { display:flex; gap:10px; align-items:flex-start; border:1.5px solid var(--bd); border-radius:10px; padding:12px; margin:8px 0; cursor:pointer; background:#fff; transition:border-color .15s, background .15s; }
  label.opt:has(input:checked) { border-color:var(--primary); background:var(--soft); }
  input[type=text], textarea { width:100%; padding:11px 12px; border:1.5px solid var(--bd); border-radius:8px; font:inherit; color:var(--txt); background:#fff; }
  input[type=text]:focus, textarea:focus { outline:none; border-color:var(--primary); }
  textarea { min-height:120px; resize:vertical; }
  button { background:var(--primary); color:#fff; border:0; border-radius:8px; padding:11px 16px; font:inherit; font-weight:600; cursor:pointer; }
  button:hover { background:var(--primary-dark); }
  button.sec { background:#fff; color:var(--primary); border:1.5px solid var(--primary); }
  button.sec:hover { background:var(--soft); }
  header button.sec { background:transparent; color:#fff; border-color:#fff; }
  header button.sec:hover { background:rgba(255,255,255,.14); }
  button:disabled { opacity:.5; cursor:not-allowed; }
  .row { display:flex; gap:10px; flex-wrap:wrap; align-items:center; justify-content:space-between; }
  .callout { background:var(--soft); border-left:4px solid var(--primary); padding:12px 14px; border-radius:6px; margin:12px 0; }
  .callout.gabarito { background:#fff; border:1px solid var(--bd); border-left:4px solid var(--ok); }
  .feedback-box { background:#f4faf6; border:1px solid var(--bd); border-radius:8px; padding:10px 12px; margin:8px 0; font-size:.92rem; }
  .rubrica { width:100%; border-collapse:collapse; margin-top:8px; font-size:.88rem; }
  .rubrica th, .rubrica td { border-top:1px solid var(--bd); padding:6px 4px; text-align:left; vertical-align:top; }
  .rubrica th { color:var(--primary); font-weight:600; }
  .quote { font-style:italic; color:var(--muted); display:block; margin-top:2px; font-size:.83rem; }
  .err { color:var(--err); font-weight:600; margin-top:8px; }
  .proto { font-family:ui-monospace,monospace; font-size:1.25rem; letter-spacing:1px; background:var(--soft); color:var(--primary-dark); padding:10px 14px; border-radius:8px; display:inline-block; border:1px solid var(--bd); }
  .hide { display:none !important; }
  .link-btn { background:none; border:0; padding:0; color:var(--primary); font:inherit; font-weight:600; text-decoration:underline; cursor:pointer; width:auto; }
  .link-btn:hover { background:none; color:var(--primary-dark); }
  .modal-bg { position:fixed; inset:0; background:rgba(22,43,34,.55); display:flex; align-items:center; justify-content:center; padding:16px; z-index:999; }
  .modal-box { background:#fff; border-radius:12px; padding:20px; max-width:560px; width:100%; max-height:88vh; overflow-y:auto; box-shadow:0 12px 32px rgba(22,43,34,.25); color:var(--txt); }
  @media (max-width:520px) { .card { padding:15px; } button { width:100%; } .link-btn { width:auto; } header button { width:auto; padding:7px 10px; font-size:.85rem; } }
</style>
</head>
<body>
<header>
  <h1>Platão · Tutor de Decisões</h1>
  <button id="btnSair" class="sec hide" type="button">Sair e limpar sessão</button>
</header>
<main id="app"></main>
<script>
const $ = (s) => document.querySelector(s);
const app = $('#app');
const btnSair = $('#btnSair');
let timerId = null;
const urlParams = new URLSearchParams(window.location.search);
let moduloDesejado = (urlParams.get('modulo') || '').trim();
let estado = {
  token: sessionStorage.getItem('platao_token'),
  turma: sessionStorage.getItem('platao_turma') || '',
  idPublico: sessionStorage.getItem('platao_id_publico') || '',
};

// Item 9: limpa chaves antigas de rascunho que usavam código em vez de id_publico
try {
  sessionStorage.removeItem('platao_codigo_key');
  for (let i = localStorage.length - 1; i >= 0; i--) {
    const k = localStorage.key(i);
    if (k && k.startsWith('platao_draft:') && !k.startsWith('platao_draft:v2:')) {
      localStorage.removeItem(k);
    }
  }
} catch {}

function draftKey(questaoId, etapa) {
  const who = estado.idPublico || 'anon';
  return 'platao_draft:v2:' + who + ':' + questaoId + ':' + etapa;
}

function limparTodosRascunhos() {
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k && k.startsWith('platao_draft:')) localStorage.removeItem(k);
    }
  } catch {}
}

function salvarDraft(questaoId, etapa, dados) {
  try { localStorage.setItem(draftKey(questaoId, etapa), JSON.stringify(dados)); } catch {}
}

function carregarDraft(questaoId, etapa) {
  try {
    const raw = localStorage.getItem(draftKey(questaoId, etapa));
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

function limparDraft(questaoId, etapa) {
  try { localStorage.removeItem(draftKey(questaoId, etapa)); } catch {}
}

function sair() {
  clearInterval(timerId);
  limparTodosRascunhos();
  sessionStorage.clear();
  estado = { token: null, turma: '', idPublico: '' };
  renderLogin();
}
btnSair.addEventListener('click', sair);

async function api(url, opts = {}) {
  const headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) };
  if (estado.token) headers.Authorization = 'Bearer ' + estado.token;
  const r = await fetch(url, { ...opts, headers });
  const data = await r.json().catch(() => ({}));
  if (r.status === 401 && estado.token) { sair(); throw new Error('Sessão expirada. Entre novamente.'); }
  if (!r.ok) throw new Error(data.erro || 'Erro na requisição (' + r.status + ')');
  return data;
}

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (m) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));
}

function renderLogin() {
  clearInterval(timerId);
  btnSair.classList.add('hide');
  app.innerHTML = \`
    <section class="card">
      <h2>Acesso do Estudante</h2>
      \${moduloDesejado ? '<div class="callout"><strong>Módulo selecionado pelo link/QR Code:</strong> <span class="badge">' + esc(moduloDesejado) + '</span> — informe seu código para acessá-lo diretamente.</div>' : ''}
      <p class="muted">Informe o código individual fornecido pelo docente. Em computadores do laboratório, clique sempre em <strong>Sair e limpar sessão</strong> ao finalizar.</p>
      <form id="fLogin" novalidate>
        <label><strong>Código da disciplina</strong><br><input id="codigo" type="text" autocomplete="off" placeholder="Ex.: ADM-2026-042"></label>
        <div class="callout" style="font-size:.9rem">
          <label style="display:flex;gap:8px;align-items:center;cursor:pointer">
            <input id="aceite" type="checkbox">
            <span>Estou ciente do <button id="btnAbrirLgpd" class="link-btn" type="button">Aviso de Privacidade (LGPD)</button> sobre o uso de dados.</span>
          </label>
        </div>
        <button type="submit">Entrar</button>
        <div id="msg" class="err"></div>
      </form>
    </section>
    <div id="modalLgpd" class="modal-bg hide" role="dialog" aria-modal="true" aria-labelledby="lgpdModalTitulo">
      <div class="modal-box">
        <div class="row" style="margin-bottom:8px">
          <h3 id="lgpdModalTitulo" style="margin:0">Aviso de Privacidade (LGPD, art. 9º)</h3>
          <button id="btnFecharLgpd" class="sec" type="button" style="padding:5px 10px;width:auto">Fechar</button>
        </div>
        <div style="font-size:.92rem">
          <p><strong>Dados tratados:</strong> nome, e-mail, respostas, telemetria de uso e IP em forma de HMAC. O código individual de acesso é armazenado apenas como hash SHA-256.</p>
          <p><strong>Finalidade e forma:</strong> condução de atividades acadêmicas e avaliação formativa. A inteligência artificial lê suas justificativas e réplicas, gera a pergunta de confronto e atribui níveis na rubrica; notas sem alerta são publicadas automaticamente sem revisão docente prévia. Você pode solicitar revisão humana a qualquer momento pela funcionalidade de contestação em até 7 dias após a liberação do módulo.</p>
          <p><strong>Controlador e contato:</strong> <span id="lgpdInfo">a definir pela instituição</span>.</p>
          <p><strong>Base legal:</strong> <span id="lgpdBaseLegal">a definir pela instituição</span>.</p>
          <p><strong>Compartilhamento e transferência internacional:</strong> infraestrutura Cloudflare (e Google Gemini apenas se ativado no plano pago), podendo envolver transferência internacional de dados conforme os termos vigentes dos provedores.</p>
          <p><strong>Retenção:</strong> 12 meses após o fim do semestre (<span id="lgpdFimSemestre">a definir</span>).</p>
          <p><strong>Direitos do titular (art. 18 da LGPD):</strong> acesso, correção e exclusão podem ser solicitados junto ao controlador.</p>
          <p class="muted"><strong>Lembrete:</strong> não insira dados pessoais de terceiros nas justificativas.</p>
        </div>
      </div>
    </div>\`;
  const modalLgpd = $('#modalLgpd');
  const fecharLgpd = () => modalLgpd.classList.add('hide');
  $('#btnAbrirLgpd').addEventListener('click', (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    modalLgpd.classList.remove('hide');
    $('#btnFecharLgpd').focus();
  });
  $('#btnFecharLgpd').addEventListener('click', fecharLgpd);
  modalLgpd.addEventListener('click', (ev) => { if (ev.target === modalLgpd) fecharLgpd(); });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && !modalLgpd.classList.contains('hide')) fecharLgpd(); });
  fetch('/api/privacidade').then((r) => r.ok ? r.json() : null).then((p) => {
    if (!p) return;
    const elInfo = $('#lgpdInfo');
    if (elInfo && (p.controlador || p.contato)) {
      elInfo.textContent = [p.controlador, p.contato].filter(Boolean).join(' · ');
    }
    const elBase = $('#lgpdBaseLegal');
    if (elBase && p.base_legal) elBase.textContent = p.base_legal;
    const elFim = $('#lgpdFimSemestre');
    if (elFim && p.fim_semestre) {
      const dt = new Date(p.fim_semestre.length === 10 ? p.fim_semestre + 'T12:00:00Z' : p.fim_semestre);
      elFim.textContent = dt.toLocaleDateString('pt-BR');
    }
  }).catch(() => {});
  $('#fLogin').onsubmit = async (e) => {
    e.preventDefault();
    $('#msg').textContent = '';
    const codigoVal = $('#codigo').value.trim();
    if (!codigoVal) {
      $('#msg').textContent = 'Informe o código individual fornecido pelo docente.';
      $('#codigo').focus();
      return;
    }
    if (!$('#aceite').checked) {
      $('#msg').textContent = 'É necessário confirmar ciência do aviso de privacidade e IA para continuar.';
      $('#aceite').focus();
      return;
    }
    try {
      const res = await api('/api/entrar', { method: 'POST', body: JSON.stringify({ codigo: codigoVal, aceite_privacidade: true }) });
      estado.token = res.token; estado.turma = res.turma; estado.idPublico = res.id_publico || '';
      sessionStorage.setItem('platao_token', res.token);
      sessionStorage.setItem('platao_turma', res.turma);
      sessionStorage.setItem('platao_id_publico', estado.idPublico);
      renderModulos();
    } catch (err) { $('#msg').textContent = err.message; }
  };
}

async function renderModulos() {
  clearInterval(timerId);
  btnSair.classList.remove('hide');
  app.innerHTML = '<div class="card">Carregando módulos...</div>';
  try {
    const { modulos } = await api('/api/modulos');
    if (!modulos.length) {
      app.innerHTML = '<div class="card"><p>Nenhum módulo publicado no momento.</p></div>';
      return;
    }
    app.innerHTML = '<h2 style="margin-top:0">Módulos · Turma ' + esc(estado.turma) + '</h2>' + modulos.map((m) => {
      const destacado = moduloDesejado && m.id === moduloDesejado;
      const prazo = m.fecha_em ? new Date(m.fecha_em).toLocaleString('pt-BR') : 'Sem data limite';
      const badgeClass = m.concluido ? 'ok' : (m.aberto ? '' : 'warn');
      const statusTxt = m.concluido ? 'Concluído (' + m.respondidas + '/' + m.total_questoes + ')' : (m.arquivado ? 'Arquivado' : (m.aberto ? (m.iniciado ? 'Em andamento (' + m.respondidas + '/' + m.total_questoes + ')' : 'Disponível') : 'Fechado / Aguardando abertura'));
      const estiloCard = destacado ? ' style="border:2px solid var(--primary);box-shadow:0 4px 14px rgba(31,111,84,.16)"' : '';
      return \`<article class="card"\${estiloCard}>
        <div class="row"><strong>\${esc(m.titulo)}\${destacado ? ' <span class="badge ok">Selecionado</span>' : ''}</strong><span class="badge \${badgeClass}">\${statusTxt}</span></div>
        <p class="muted" style="margin:6px 0">Prazo geral: \${prazo} · Janela individual após iniciar: \${m.duracao_min} min</p>
        \${m.protocolo ? '<p class="muted">Protocolo de entrega: <strong>' + esc(m.protocolo) + '</strong></p>' : ''}
        <div class="row">
          \${(!m.concluido && m.aberto && !m.tempo_esgotado) ? '<button data-iniciar="' + esc(m.id) + '">' + (m.iniciado ? 'Continuar módulo' : 'Iniciar módulo') + '</button>' : ''}
          \${(m.concluido || m.pode_ver_resultado) ? '<button class="sec" data-res="' + esc(m.id) + '">Ver protocolo / resultado</button>' : ''}
        </div>
      </article>\`;
    }).join('');
    app.querySelectorAll('[data-iniciar]').forEach((b) => b.onclick = () => iniciarModulo(b.dataset.iniciar));
    app.querySelectorAll('[data-res]').forEach((b) => b.onclick = () => verResultado(b.dataset.res));
  } catch (err) {
    app.innerHTML = '<div class="card"><p class="err">' + esc(err.message) + '</p></div>';
  }
}

async function iniciarModulo(moduloId) {
  app.innerHTML = '<div class="card">Preparando questão...</div>';
  try {
    const dados = await api('/api/modulos/' + encodeURIComponent(moduloId) + '/iniciar', { method: 'POST', body: '{}' });
    if (dados.concluido) return renderProtocolo(dados);
    if (dados.etapa === 'confronto') return renderConfronto(moduloId, dados);
    renderQuestao(moduloId, dados);
  } catch (err) {
    app.innerHTML = '<div class="card"><p class="err">' + esc(err.message) + '</p><button class="sec" id="voltar">Voltar</button></div>';
    $('#voltar').onclick = renderModulos;
  }
}

function iniciarCronometro(expiraEm, aoExpirar) {
  clearInterval(timerId);
  const el = $('#timer');
  if (!el || !expiraEm) return;
  const fim = Date.parse(expiraEm);
  let disparou = false;
  const tick = () => {
    const rest = Math.max(0, Math.floor((fim - Date.now()) / 1000));
    const min = String(Math.floor(rest / 60)).padStart(2, '0');
    const seg = String(rest % 60).padStart(2, '0');
    el.textContent = rest === 0 ? 'Tempo esgotado' : ('Tempo restante: ' + min + ':' + seg);
    if (rest === 0 && !disparou) {
      disparou = true;
      clearInterval(timerId);
      if (typeof aoExpirar === 'function') aoExpirar();
    }
  };
  tick();
  timerId = setInterval(tick, 1000);
}

function renderQuestao(moduloId, d) {
  const inicioTs = Date.now();
  let colou = 0, trocas = 0;
  const onVis = () => { if (document.hidden) trocas++; };
  document.addEventListener('visibilitychange', onVis);

  app.innerHTML = \`
    <section class="card">
      <div class="row">
        <span class="badge">Questão \${d.indice} de \${d.total}</span>
        <span id="timer" class="badge warn"></span>
      </div>
      <h2 style="margin-bottom:8px">\${esc(d.modulo_titulo)}</h2>
      <p>\${esc(d.questao.enunciado)}</p>
      <form id="fQ" novalidate>
        <div>
          \${d.questao.alternativas.map((a) => \`
            <label class="opt">
              <input type="radio" name="alt" value="\${a.indice_visual}">
              <span><strong>\${a.rotulo})</strong> \${esc(a.texto)}</span>
            </label>\`).join('')}
        </div>
        <label style="display:block;margin-top:12px">
          <strong>Justificativa da escolha (200 a 1.000 caracteres)</strong>
          <textarea id="just" maxlength="1000" placeholder="Explique sua decisão relacionando os conceitos da disciplina e os dados concretos do caso..."></textarea>
        </label>
        <div class="row" style="margin-top:6px">
          <span id="cont" class="muted">0 / 1000 caracteres (mínimo 200)</span>
          <button type="submit">Enviar justificativa</button>
        </div>
        <div id="msg" class="err"></div>
      </form>
    </section>\`;
  const just = $('#just');
  const draft = carregarDraft(d.questao.id, 'inicial');
  if (draft) {
    if (draft.texto) just.value = draft.texto;
    if (draft.escolha !== null && draft.escolha !== undefined) {
      const rdo = app.querySelector('input[name=alt][value="' + draft.escolha + '"]');
      if (rdo) rdo.checked = true;
    }
    $('#cont').textContent = just.value.trim().length + ' / 1000 caracteres (mínimo 200)';
  }
  const persistirInicial = () => {
    const esc = app.querySelector('input[name=alt]:checked');
    salvarDraft(d.questao.id, 'inicial', { escolha: esc ? Number(esc.value) : null, texto: just.value });
  };
  app.querySelectorAll('input[name=alt]').forEach((r) => r.addEventListener('change', persistirInicial));
  just.addEventListener('paste', () => { colou = 1; });
  just.addEventListener('input', () => {
    $('#cont').textContent = just.value.trim().length + ' / 1000 caracteres (mínimo 200)';
    persistirInicial();
  });

  const enviarInicial = async (autoEnvio) => {
    $('#msg').textContent = '';
    const escolhido = app.querySelector('input[name=alt]:checked');
    const justTxt = just.value.trim();
    if (!escolhido || justTxt.length < 200 || justTxt.length > 1000) {
      if (autoEnvio) {
        app.querySelectorAll('input[name=alt], #just, #fQ button[type=submit]').forEach((el) => { el.disabled = true; });
        $('#msg').textContent = 'Tempo esgotado! Seu rascunho foi preservado localmente neste navegador, mas não atingiu o mínimo de 200 caracteres/alternativa para envio automático.';
      } else {
        if (!escolhido) $('#msg').textContent = 'Selecione uma alternativa antes de enviar sua justificativa.';
        else if (justTxt.length < 200) { $('#msg').textContent = 'A justificativa deve ter pelo menos 200 caracteres (você digitou ' + justTxt.length + ').'; just.focus(); }
        else { $('#msg').textContent = 'A justificativa deve ter no máximo 1.000 caracteres (você digitou ' + justTxt.length + ').'; just.focus(); }
      }
      return;
    }
    const btn = $('#fQ button[type=submit]');
    btn.disabled = true;
    if (autoEnvio) $('#msg').textContent = 'Tempo esgotado — enviando automaticamente sua resposta preenchida…';
    try {
      document.removeEventListener('visibilitychange', onVis);
      const res = await api('/api/tentativas/inicial', {
        method: 'POST',
        body: JSON.stringify({
          modulo_id: moduloId,
          questao_id: d.questao.id,
          escolha_visual: Number(escolhido.value),
          justificativa: justTxt,
          tempo_resposta_seg: Math.max(1, Math.round((Date.now() - inicioTs) / 1000)),
          colou_texto: colou,
          trocas_aba: trocas,
        }),
      });
      limparDraft(d.questao.id, 'inicial');
      renderConfronto(moduloId, { ...d, etapa: 'confronto', tentativa_id: res.tentativa_id, confronto: res.confronto, escolha_visual_inicial: Number(escolhido.value) });
    } catch (err) {
      btn.disabled = false;
      $('#msg').textContent = err.message;
    }
  };

  iniciarCronometro(d.expira_em, () => enviarInicial(true));
  $('#fQ').onsubmit = (e) => { e.preventDefault(); enviarInicial(false); };
}

function renderConfronto(moduloId, d) {
  app.innerHTML = \`
    <section class="card">
      <div class="row">
        <span class="badge">Confronto Socrático · Questão \${d.indice} de \${d.total}</span>
        <span id="timer" class="badge warn"></span>
      </div>
      <h2 style="margin-bottom:8px">\${esc(d.modulo_titulo)}</h2>
      <p>\${esc(d.questao.enunciado)}</p>
      <form id="fRep" novalidate>
        <p><strong>Sua decisão final: após refletir, você mantém sua alternativa ou prefere alterá-la?</strong></p>
        <div>
          \${d.questao.alternativas.map((a) => \`
            <label class="opt">
              <input type="radio" name="altFinal" value="\${a.indice_visual}" \${a.indice_visual === d.escolha_visual_inicial ? 'checked' : ''}>
              <span><strong>\${a.rotulo})</strong> \${esc(a.texto)} \${a.indice_visual === d.escolha_visual_inicial ? '<em class="muted">(sua escolha inicial)</em>' : ''}</span>
            </label>\`).join('')}
        </div>
        <div class="callout">
          <strong>Questionamento do Platão:</strong><br>\${esc(d.confronto)}
        </div>
        <label style="display:block;margin-top:12px">
          <strong>Réplica ao confronto (3 a 800 caracteres)</strong>
          <textarea id="rep" maxlength="800" placeholder="Responda ao questionamento do tutor (ex.: sim/não, defendendo sua decisão ou explicando por que mudou)..."></textarea>
        </label>
        <div class="row" style="margin-top:6px">
          <span id="contR" class="muted">0 / 800 caracteres (mínimo 3)</span>
          <button type="submit">Confirmar decisão final</button>
        </div>
        <div id="msg" class="err"></div>
      </form>
    </section>\`;
  const rep = $('#rep');
  const draftRep = carregarDraft(d.questao.id, 'replica');
  if (draftRep) {
    if (draftRep.texto) rep.value = draftRep.texto;
    if (draftRep.escolha !== null && draftRep.escolha !== undefined) {
      const rdo = app.querySelector('input[name=altFinal][value="' + draftRep.escolha + '"]');
      if (rdo) rdo.checked = true;
    }
    $('#contR').textContent = rep.value.trim().length + ' / 800 caracteres (mínimo 3)';
  }
  const persistirReplica = () => {
    const sel = app.querySelector('input[name=altFinal]:checked');
    salvarDraft(d.questao.id, 'replica', { escolha: sel ? Number(sel.value) : null, texto: rep.value });
  };
  app.querySelectorAll('input[name=altFinal]').forEach((r) => r.addEventListener('change', persistirReplica));
  rep.addEventListener('input', () => {
    $('#contR').textContent = rep.value.trim().length + ' / 800 caracteres (mínimo 3)';
    persistirReplica();
  });

  const enviarReplica = async (autoEnvio) => {
    $('#msg').textContent = '';
    const altSel = app.querySelector('input[name=altFinal]:checked');
    const repTxt = rep.value.trim();
    if (!altSel || repTxt.length < 3 || repTxt.length > 800) {
      if (autoEnvio) {
        app.querySelectorAll('input[name=altFinal], #rep, #fRep button[type=submit]').forEach((el) => { el.disabled = true; });
        $('#msg').textContent = 'Tempo esgotado! Seu rascunho foi salvo localmente neste navegador, mas não atingiu o mínimo de 3 caracteres/alternativa para envio automático.';
      } else {
        if (!altSel) $('#msg').textContent = 'Selecione sua alternativa final antes de confirmar.';
        else if (repTxt.length < 3) { $('#msg').textContent = 'A réplica deve ter pelo menos 3 caracteres (você digitou ' + repTxt.length + ').'; rep.focus(); }
        else { $('#msg').textContent = 'A réplica deve ter no máximo 800 caracteres (você digitou ' + repTxt.length + ').'; rep.focus(); }
      }
      return;
    }
    const escolhaFinal = Number(altSel.value);
    const btn = $('#fRep button[type=submit]');
    btn.disabled = true;
    if (autoEnvio) $('#msg').textContent = 'Tempo esgotado — enviando automaticamente sua decisão final…';
    try {
      const res = await api('/api/tentativas/replica', {
        method: 'POST',
        body: JSON.stringify({ tentativa_id: d.tentativa_id, escolha_visual_final: escolhaFinal, replica: repTxt }),
      });
      limparDraft(d.questao.id, 'replica');
      if (res.concluido) renderProtocolo(res, moduloId);
      else iniciarModulo(moduloId);
    } catch (err) {
      btn.disabled = false;
      $('#msg').textContent = err.message;
    }
  };

  // Item 9: na etapa de réplica, o cronômetro conta a tolerância de 60s e não abre bloqueado.
  const expiraReplica = d.expira_em ? new Date(Date.parse(d.expira_em) + 60000).toISOString() : d.expira_em;
  iniciarCronometro(expiraReplica, () => enviarReplica(true));
  $('#fRep').onsubmit = (e) => { e.preventDefault(); enviarReplica(false); };
}

async function renderProtocolo(d) {
  clearInterval(timerId);
  app.innerHTML = \`
    <section class="card">
      <span class="badge ok">Módulo concluído</span>
      <h2>Entrega registrada com sucesso</h2>
      <p>Guarde ou copie o protocolo verificável abaixo caso precise comprovar a entrega no Google Classroom. Notas, feedback formativo e gabarito serão liberados somente após o encerramento do prazo geral do módulo.</p>
      <p class="proto" id="protoTxt">\${esc(d.protocolo)}</p>
      <div class="row" style="margin-top:14px">
        <button id="btnCopiar" type="button">Copiar protocolo</button>
        <button class="sec" id="btnInicio" type="button">Voltar aos módulos</button>
      </div>
    </section>\`;
  $('#btnCopiar').onclick = async () => {
    await navigator.clipboard?.writeText(d.protocolo);
    $('#btnCopiar').textContent = 'Protocolo copiado!';
  };
  $('#btnInicio').onclick = renderModulos;
}

function renderResultadoHtml(moduloId, r) {
  app.innerHTML = \`<section class="card">
    <div class="row"><h2>\${esc(r.titulo)}</h2><span class="badge ok">Nota: \${r.nota_modulo.toFixed(1)} / 100</span></div>
    <p class="muted">Protocolo: <span class="proto" style="font-size:.95rem;padding:4px 9px">\${esc(r.protocolo)}</span></p>
    \${!r.gabarito_liberado ? '<div class="callout"><strong>Aprendizagem processual:</strong> sua nota e o feedback formativo estão disponíveis imediatamente. O gabarito comentado será liberado após o encerramento do prazo geral do módulo.</div>' : ''}
    \${r.itens.map((it, idx) => \`
      <div class="callout">
        <div class="row">
          <strong>Questão \${idx + 1} · Nota: \${it.nota !== null ? it.nota.toFixed(1) : 'Em revisão'} / 100</strong>
          \${it.revisado_docente ? '<span class="badge ok">Revisada pelo docente</span>' : '<span class="badge">Correção automatizada</span>'}
        </div>
        <p class="muted" style="margin:4px 0">Trajetória: \${esc(it.trajetoria)}</p>
        \${it.pontos_escolha !== null && it.pontos_escolha !== undefined ? '<p class="muted" style="margin:2px 0">Escolha final: <strong>' + Number(it.pontos_escolha).toFixed(1) + ' / 40</strong> · Justificativa e réplica: <strong>' + Number(it.pontos_justificativa ?? 0).toFixed(1) + ' / 60</strong></p>' : ''}
        \${it.feedback_formativo ? '<div class="feedback-box"><strong>Feedback formativo:</strong> ' + esc(it.feedback_formativo) + '</div>' : ''}
        \${Array.isArray(it.criterios) && it.criterios.length ? \`
          <table class="rubrica">
            <thead><tr><th>Critério</th><th>Nível</th><th>Pts</th></tr></thead>
            <tbody>
              \${it.criterios.map((c) => \`
                <tr>
                  <td>\${esc(c.rotulo)}\${c.trecho ? '<span class="quote">“' + esc(c.trecho) + '”</span>' : ''}</td>
                  <td>\${c.nivel}/3</td>
                  <td>\${Number(c.pontos).toFixed(1)}/\${c.max_pontos}</td>
                </tr>\`).join('')}
            </tbody>
          </table>\` : ''}
        \${r.gabarito_liberado && it.gabarito ? \`
          <div class="callout gabarito" style="margin-top:10px">
            <strong>Gabarito comentado:</strong> \${esc(it.gabarito.texto_correto)}<br>
            <span class="muted">\${esc(it.gabarito.justificativa_esperada)}</span>
          </div>\` : ''}
        \${it.resposta_docente ? '<div class="callout gabarito" style="margin-top:8px"><strong>Resposta do docente:</strong> ' + esc(it.resposta_docente) + '</div>' : ''}
        \${it.contestacao ? '<p class="muted" style="margin-top:8px"><em>Contestação registrada: ' + esc(it.contestacao) + '</em></p>' : (it.pode_contestar ? \`
          <details style="margin-top:8px"><summary style="cursor:pointer;color:var(--primary);font-weight:600">Contestar esta avaliação (prazo de 7 dias)</summary>
            <textarea data-ct="\${esc(it.tentativa_id)}" maxlength="1000" placeholder="Indique qual critério da rubrica você contesta e o trecho da sua resposta (20 a 1.000 caracteres)..."></textarea>
            <div class="err" data-ct-err="\${esc(it.tentativa_id)}"></div>
            <button data-enviar-ct="\${esc(it.tentativa_id)}" type="button" style="margin-top:6px">Enviar contestação</button>
          </details>\` : '')}
      </div>\`).join('')}
    <button class="sec" id="voltar">Voltar aos módulos</button>
  </section>\`;
  $('#voltar').onclick = renderModulos;
  app.querySelectorAll('[data-enviar-ct]').forEach((b) => b.onclick = async () => {
    const tid = b.dataset.enviarCt;
    const txt = app.querySelector('[data-ct="' + tid + '"]').value.trim();
    const errEl = app.querySelector('[data-ct-err="' + tid + '"]');
    errEl.textContent = '';
    if (txt.length < 20 || txt.length > 1000) {
      errEl.textContent = 'A contestação deve ter entre 20 e 1.000 caracteres.';
      return;
    }
    b.disabled = true;
    try {
      await api('/api/avaliacoes/' + encodeURIComponent(tid) + '/contestar', { method: 'POST', body: JSON.stringify({ contestacao: txt }) });
      verResultado(moduloId);
    } catch (err) {
      b.disabled = false;
      errEl.textContent = err.message;
    }
  });
}

async function verResultado(moduloId) {
  app.innerHTML = '<div class="card">Consultando resultado...</div>';
  try {
    const r = await api('/api/modulos/' + encodeURIComponent(moduloId) + '/resultado');
    if (!r.liberado) {
      const liberaTxt = r.libera_em ? ('Liberação prevista em: ' + new Date(r.libera_em).toLocaleString('pt-BR')) : 'Aguardando definição de prazo pelo docente.';
      const progressoTxt = (r.total_questoes !== undefined && r.respondidas !== undefined)
        ? ('Questões enviadas: ' + r.respondidas + '/' + r.total_questoes) : '';
      app.innerHTML = \`<section class="card">
        <h2>\${esc(r.titulo)}</h2>
        <p class="muted">\${esc(r.mensagem)}</p>
        <p class="muted">\${esc(liberaTxt)}\${progressoTxt ? ' · ' + esc(progressoTxt) : ''}</p>
        <p>Protocolo de entrega: <span class="proto">\${esc(r.protocolo)}</span></p>
        <button class="sec" id="voltar">Voltar</button>
      </section>\`;
      $('#voltar').onclick = renderModulos;
      return;
    }
    renderResultadoHtml(moduloId, r);
  } catch (err) {
    app.innerHTML = '<div class="card"><p class="err">' + esc(err.message) + '</p><button class="sec" id="voltar">Voltar</button></div>';
    $('#voltar').onclick = renderModulos;
  }
}

estado.token ? renderModulos() : renderLogin();
</script>
</body>
</html>`;
