export const MANIFEST_JSON = JSON.stringify({
  name: 'Platão — Tutor de Decisões em Administração',
  short_name: 'Platão',
  start_url: '/',
  display: 'standalone',
  background_color: '#eaf4ee',
  theme_color: '#1f6f54',
});

export const APP_HTML = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#1f6f54">
<link rel="manifest" href="/manifest.webmanifest">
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
  .hide { display:none; }
  @media (max-width:520px) { .card { padding:15px; } button { width:100%; } header button { width:auto; padding:7px 10px; font-size:.85rem; } }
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
let estado = { token: sessionStorage.getItem('platao_token'), turma: sessionStorage.getItem('platao_turma') || '' };

function sair() {
  clearInterval(timerId);
  sessionStorage.clear();
  estado = { token: null, turma: '' };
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
      <p class="muted">Informe o código individual fornecido pelo docente. Em computadores do laboratório, clique sempre em <strong>Sair e limpar sessão</strong> ao finalizar.</p>
      <form id="fLogin" novalidate>
        <label><strong>Código da disciplina</strong><br><input id="codigo" type="text" autocomplete="off" placeholder="Ex.: ADM-2026-042" required></label>
        <div class="callout" style="font-size:.9rem">
          <label style="display:flex;gap:8px;align-items:flex-start;cursor:pointer">
            <input id="aceite" type="checkbox" required style="margin-top:4px">
            <span>Estou ciente de que este sistema utiliza código pseudonimizado (LGPD — sem armazenar nome, e-mail ou matrícula no servidor), que não devo escrever dados pessoais nas justificativas e que minhas respostas serão pré-avaliadas por IA com direito de contestação em 7 dias.</span>
          </label>
        </div>
        <button type="submit">Entrar</button>
        <div id="msg" class="err"></div>
      </form>
    </section>\`;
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
      estado.token = res.token; estado.turma = res.turma;
      sessionStorage.setItem('platao_token', res.token);
      sessionStorage.setItem('platao_turma', res.turma);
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
      const prazo = m.fecha_em ? new Date(m.fecha_em).toLocaleString('pt-BR') : 'Sem data limite';
      const badgeClass = m.concluido ? 'ok' : (m.aberto ? '' : 'warn');
      const statusTxt = m.concluido ? 'Concluído (' + m.respondidas + '/' + m.total_questoes + ')' : (m.aberto ? (m.iniciado ? 'Em andamento (' + m.respondidas + '/' + m.total_questoes + ')' : 'Disponível') : 'Fechado / Aguardando abertura');
      return \`<article class="card">
        <div class="row"><strong>\${esc(m.titulo)}</strong><span class="badge \${badgeClass}">\${statusTxt}</span></div>
        <p class="muted" style="margin:6px 0">Prazo geral: \${prazo} · Janela individual após iniciar: \${m.duracao_min} min</p>
        \${m.protocolo ? '<p class="muted">Protocolo de entrega: <strong>' + esc(m.protocolo) + '</strong></p>' : ''}
        <div class="row">
          \${(!m.concluido && m.aberto) ? '<button data-iniciar="' + esc(m.id) + '">' + (m.iniciado ? 'Continuar módulo' : 'Iniciar módulo') + '</button>' : ''}
          \${m.concluido ? '<button class="sec" data-res="' + esc(m.id) + '">Ver protocolo / resultado</button>' : ''}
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

function iniciarCronometro(expiraEm) {
  clearInterval(timerId);
  const el = $('#timer');
  if (!el || !expiraEm) return;
  const fim = Date.parse(expiraEm);
  const tick = () => {
    const rest = Math.max(0, Math.floor((fim - Date.now()) / 1000));
    const min = String(Math.floor(rest / 60)).padStart(2, '0');
    const seg = String(rest % 60).padStart(2, '0');
    el.textContent = 'Tempo restante: ' + min + ':' + seg;
    if (rest === 0) clearInterval(timerId);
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
              <input type="radio" name="alt" value="\${a.indice_visual}" required>
              <span><strong>\${a.rotulo})</strong> \${esc(a.texto)}</span>
            </label>\`).join('')}
        </div>
        <label style="display:block;margin-top:12px">
          <strong>Justificativa da escolha (200 a 1.000 caracteres)</strong>
          <textarea id="just" minlength="200" maxlength="1000" required placeholder="Explique sua decisão relacionando os conceitos da disciplina e os dados concretos do caso..."></textarea>
        </label>
        <div class="row" style="margin-top:6px">
          <span id="cont" class="muted">0 / 1000 caracteres (mínimo 200)</span>
          <button type="submit">Enviar justificativa</button>
        </div>
        <div id="msg" class="err"></div>
      </form>
    </section>\`;
  iniciarCronometro(d.expira_em);
  const just = $('#just');
  just.addEventListener('paste', () => { colou = 1; });
  just.addEventListener('input', () => { $('#cont').textContent = just.value.trim().length + ' / 1000 caracteres (mínimo 200)'; });

  $('#fQ').onsubmit = async (e) => {
    e.preventDefault();
    $('#msg').textContent = '';
    const escolhido = app.querySelector('input[name=alt]:checked');
    if (!escolhido) {
      $('#msg').textContent = 'Selecione uma alternativa antes de enviar sua justificativa.';
      return;
    }
    const justTxt = just.value.trim();
    if (justTxt.length < 200) {
      $('#msg').textContent = 'A justificativa deve ter pelo menos 200 caracteres (você digitou ' + justTxt.length + ').';
      just.focus();
      return;
    }
    if (justTxt.length > 1000) {
      $('#msg').textContent = 'A justificativa deve ter no máximo 1.000 caracteres (você digitou ' + justTxt.length + ').';
      just.focus();
      return;
    }
    const btn = e.target.querySelector('button[type=submit]');
    btn.disabled = true;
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
      renderConfronto(moduloId, { ...d, etapa: 'confronto', tentativa_id: res.tentativa_id, confronto: res.confronto, escolha_visual_inicial: Number(escolhido.value) });
    } catch (err) {
      btn.disabled = false;
      $('#msg').textContent = err.message;
    }
  };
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
              <input type="radio" name="altFinal" value="\${a.indice_visual}" \${a.indice_visual === d.escolha_visual_inicial ? 'checked' : ''} required>
              <span><strong>\${a.rotulo})</strong> \${esc(a.texto)} \${a.indice_visual === d.escolha_visual_inicial ? '<em class="muted">(sua escolha inicial)</em>' : ''}</span>
            </label>\`).join('')}
        </div>
        <div class="callout">
          <strong>Questionamento do Platão:</strong><br>\${esc(d.confronto)}
        </div>
        <label style="display:block;margin-top:12px">
          <strong>Réplica ao confronto (3 a 800 caracteres)</strong>
          <textarea id="rep" minlength="3" maxlength="800" required placeholder="Responda ao questionamento do tutor (ex.: sim/não, defendendo sua decisão ou explicando por que mudou)..."></textarea>
        </label>
        <div class="row" style="margin-top:6px">
          <span id="contR" class="muted">0 / 800 caracteres (mínimo 3)</span>
          <button type="submit">Confirmar decisão final</button>
        </div>
        <div id="msg" class="err"></div>
      </form>
    </section>\`;
  iniciarCronometro(d.expira_em);
  const rep = $('#rep');
  rep.addEventListener('input', () => { $('#contR').textContent = rep.value.trim().length + ' / 800 caracteres (mínimo 3)'; });

  $('#fRep').onsubmit = async (e) => {
    e.preventDefault();
    $('#msg').textContent = '';
    const altSel = app.querySelector('input[name=altFinal]:checked');
    if (!altSel) {
      $('#msg').textContent = 'Selecione sua alternativa final antes de confirmar.';
      return;
    }
    const repTxt = rep.value.trim();
    if (repTxt.length < 3) {
      $('#msg').textContent = 'A réplica deve ter pelo menos 3 caracteres (você digitou ' + repTxt.length + ').';
      rep.focus();
      return;
    }
    if (repTxt.length > 800) {
      $('#msg').textContent = 'A réplica deve ter no máximo 800 caracteres (você digitou ' + repTxt.length + ').';
      rep.focus();
      return;
    }
    const escolhaFinal = Number(altSel.value);
    const btn = e.target.querySelector('button[type=submit]');
    btn.disabled = true;
    try {
      const res = await api('/api/tentativas/replica', {
        method: 'POST',
        body: JSON.stringify({ tentativa_id: d.tentativa_id, escolha_visual_final: escolhaFinal, replica: repTxt }),
      });
      if (res.concluido) renderProtocolo(res, moduloId);
      else iniciarModulo(moduloId);
    } catch (err) {
      btn.disabled = false;
      $('#msg').textContent = err.message;
    }
  };
}

async function renderProtocolo(d, moduloId) {
  clearInterval(timerId);
  const modId = moduloId || d.modulo_id || '';
  app.innerHTML = \`
    <section class="card">
      <span class="badge ok">Módulo concluído</span>
      <h2>Entrega registrada com sucesso</h2>
      <p>Guarde ou copie o protocolo verificável abaixo caso precise comprovar a entrega no Google Classroom.</p>
      <p class="proto" id="protoTxt">\${esc(d.protocolo)}</p>
      <div class="row" style="margin-top:14px">
        <button id="btnCopiar" type="button">Copiar protocolo</button>
        <button class="sec" id="btnInicio" type="button">Voltar aos módulos</button>
      </div>
      <div id="statusFeedback" class="callout" style="margin-top:16px">
        <strong>Avaliação imediata:</strong> finalizando a análise das suas justificativas…
      </div>
    </section>\`;
  $('#btnCopiar').onclick = async () => {
    await navigator.clipboard?.writeText(d.protocolo);
    $('#btnCopiar').textContent = 'Protocolo copiado!';
  };
  $('#btnInicio').onclick = renderModulos;

  if (!modId) return;
  for (let tentativa = 0; tentativa < 6; tentativa++) {
    try {
      const r = await api('/api/modulos/' + encodeURIComponent(modId) + '/resultado');
      if (r.liberado) {
        renderResultadoHtml(modId, r);
        return;
      }
      if (!r.em_processamento) {
        const box = $('#statusFeedback');
        if (box) box.innerHTML = '<strong>Status:</strong> ' + esc(r.mensagem || 'Aguardando revisão docente.');
        return;
      }
    } catch {
      return;
    }
    await new Promise((ok) => setTimeout(ok, 2500));
  }
  const box = $('#statusFeedback');
  if (box) {
    box.innerHTML = '<strong>Quase lá!</strong> Suas respostas ainda estão sendo processadas em segundo plano. Clique em <em>Ver protocolo / resultado</em> em alguns instantes.';
  }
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
        \${it.contestacao ? '<p class="muted" style="margin-top:8px"><em>Contestação registrada: ' + esc(it.contestacao) + '</em></p>' : (it.pode_contestar ? \`
          <details style="margin-top:8px"><summary style="cursor:pointer;color:var(--primary);font-weight:600">Contestar esta avaliação (prazo de 7 dias)</summary>
            <textarea data-ct="\${esc(it.tentativa_id)}" minlength="20" maxlength="1000" placeholder="Indique qual critério da rubrica você contesta e o trecho da sua resposta (20 a 1.000 caracteres)..."></textarea>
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
      app.innerHTML = \`<section class="card">
        <h2>\${esc(r.titulo)}</h2>
        <p class="muted">\${esc(r.mensagem)}</p>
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
