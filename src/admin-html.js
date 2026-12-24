export const ADMIN_HTML = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#1b365d">
<title>Platão — Painel do Docente</title>
<style>
  :root {
    --navy:#1b365d; --teal:#2a6f7b; --bg:#f4f6f9; --card:#fff;
    --txt:#1f2933; --muted:#5c6670; --bd:#d5dce4;
    --ok:#157347; --ok-bg:#dff5e9; --warn:#9a5b13; --warn-bg:#fef3dc;
    --err:#b42318; --err-bg:#fdeaea; --soft:#edf4f6;
  }
  * { box-sizing:border-box; }
  body { margin:0; font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif; background:var(--bg); color:var(--txt); line-height:1.45; }
  header { background:var(--navy); color:#fff; padding:13px 18px; display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:10px; }
  header h1 { margin:0; font-size:1.08rem; }
  header small { opacity:.85; font-size:.82rem; display:block; }
  main { max-width:1060px; margin:18px auto; padding:0 14px 60px; }
  .tabs { display:flex; gap:6px; flex-wrap:wrap; margin-bottom:16px; }
  .tab { background:#fff; color:var(--navy); border:1.5px solid var(--bd); padding:9px 14px; border-radius:8px; font-weight:600; cursor:pointer; font-size:.92rem; }
  .tab.active { background:var(--navy); color:#fff; border-color:var(--navy); }
  .card { background:var(--card); border:1px solid var(--bd); border-radius:12px; padding:18px; margin-bottom:14px; box-shadow:0 2px 6px rgba(15,23,42,.04); }
  .card.danger { border-color:#f0b4ae; background:#fffafa; }
  .grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(195px,1fr)); gap:12px; margin-bottom:14px; }
  .kpi { background:var(--card); border:1px solid var(--bd); border-radius:10px; padding:14px; }
  .kpi .lbl { font-size:.82rem; color:var(--muted); margin-bottom:4px; }
  .kpi .val { font-size:1.45rem; font-weight:700; color:var(--navy); }
  .kpi .sub { font-size:.8rem; color:var(--muted); margin-top:2px; }
  .row { display:flex; gap:10px; flex-wrap:wrap; align-items:center; justify-content:space-between; }
  .row-left { display:flex; gap:10px; flex-wrap:wrap; align-items:center; }
  .muted { color:var(--muted); font-size:.88rem; }
  .badge { display:inline-block; padding:2px 8px; border-radius:999px; font-size:.77rem; font-weight:600; background:#e8eef5; color:var(--navy); }
  .badge.ok { background:var(--ok-bg); color:var(--ok); }
  .badge.warn { background:var(--warn-bg); color:var(--warn); }
  .badge.err { background:var(--err-bg); color:var(--err); }
  input[type=text], input[type=password], input[type=number], select, textarea {
    padding:9px 11px; border:1.5px solid var(--bd); border-radius:8px; font:inherit; background:#fff; max-width:100%;
  }
  textarea { width:100%; min-height:86px; resize:vertical; }
  button { background:var(--navy); color:#fff; border:0; border-radius:8px; padding:9px 14px; font:inherit; font-weight:600; cursor:pointer; font-size:.9rem; }
  button.sec { background:#fff; color:var(--navy); border:1.5px solid var(--navy); }
  button.teal { background:var(--teal); }
  button.danger { background:var(--err); color:#fff; }
  button:disabled { opacity:.5; cursor:not-allowed; }
  table { width:100%; border-collapse:collapse; font-size:.87rem; }
  th, td { border-top:1px solid var(--bd); padding:8px 6px; text-align:left; vertical-align:top; }
  th { color:var(--navy); font-weight:600; background:#f8fafc; border-top:0; }
  .scroll-x { overflow-x:auto; }
  .callout { background:var(--soft); border-left:4px solid var(--teal); padding:10px 12px; border-radius:6px; margin:10px 0; font-size:.9rem; }
  .callout.warn { background:var(--warn-bg); border-left-color:var(--warn); }
  .callout.err { background:var(--err-bg); border-left-color:var(--err); }
  .callout.ok { background:var(--ok-bg); border-left-color:var(--ok); }
  .bar-bg { background:#e6ecf2; border-radius:6px; height:10px; overflow:hidden; margin-top:6px; }
  .bar-fill { background:var(--teal); height:100%; border-radius:6px; }
  .bar-fill.warn { background:var(--warn); }
  .bar-fill.err { background:var(--err); }
  .rev-card { border:1px solid var(--bd); border-radius:10px; padding:15px; margin-bottom:14px; background:#fff; }
  .rev-grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; margin:10px 0; }
  .rub-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(210px,1fr)); gap:10px; margin:10px 0; }
  .rub-box { border:1px solid var(--bd); border-radius:8px; padding:9px; background:#f9fbfd; font-size:.86rem; }
  .msg-ok { color:var(--ok); font-weight:600; margin-top:8px; }
  .msg-err { color:var(--err); font-weight:600; margin-top:8px; }
  .mono { font-family:ui-monospace,SFMono-Regular,Consolas,monospace; font-size:.84rem; }
  .hide { display:none !important; }
  @media (max-width:720px) { .rev-grid { grid-template-columns:1fr; } header button { padding:7px 10px; font-size:.83rem; } }
</style>
</head>
<body>
<header>
  <div>
    <h1>Platão · Painel do Docente</h1>
    <small id="authLabel">Verificando acesso…</small>
  </div>
  <div class="row-left">
    <a href="/" style="color:#d8e6f3;font-size:.85rem;text-decoration:none;margin-right:6px">Área do aluno</a>
    <button id="btnAtualizar" class="sec hide" type="button" style="background:transparent;color:#fff;border-color:#fff">Atualizar</button>
    <button id="btnSair" class="sec hide" type="button" style="background:transparent;color:#fff;border-color:#fff">Sair</button>
  </div>
</header>

<main>
  <section id="viewLogin" class="card hide" style="max-width:480px;margin:30px auto">
    <h2>Acesso ao Painel do Docente</h2>
    <p class="muted">Informe o <strong>ADMIN_TOKEN</strong> configurado nos segredos da Cloudflare. Ele fica guardado apenas nesta aba (<code>sessionStorage</code>) e é apagado ao clicar em Sair.</p>
    <form id="fLogin">
      <label><strong>ADMIN_TOKEN</strong><br>
        <input id="tokInput" type="password" autocomplete="off" style="width:100%;margin-top:4px" required>
      </label>
      <div style="margin-top:12px">
        <button type="submit">Entrar no painel</button>
      </div>
      <div id="loginErr" class="msg-err"></div>
    </form>
  </section>

  <section id="viewApp" class="hide">
    <nav class="tabs" role="tablist">
      <button class="tab active" data-tab="resumo" type="button">Indicadores e Fila</button>
      <button class="tab" data-tab="revisao" type="button">Exceções e Contestações <span id="badgeExc" class="badge warn hide">0</span></button>
      <button class="tab" data-tab="codigos" type="button">Turmas e Códigos</button>
      <button class="tab" data-tab="exportar" type="button">Notas, Drive e Classroom</button>
      <button class="tab" data-tab="limpeza" type="button">Apagar Respostas</button>
    </nav>

    <div id="globalMsg"></div>

    <div id="tab-resumo">
      <div class="card">
        <div class="row">
          <div class="row-left">
            <label class="muted">Módulo:
              <select id="filtMod"><option value="">Todos os módulos ativos</option></select>
            </label>
            <label class="muted">Turma:
              <select id="filtTurma"><option value="">Todas as turmas</option></select>
            </label>
          </div>
          <div class="row-left">
            <button id="btnProcessarFila" class="teal" type="button">Processar fila de IA agora</button>
          </div>
        </div>
        <div id="filaMsg"></div>
      </div>

      <div id="kpiGrid" class="grid"></div>

      <div class="card">
        <h3 style="margin-top:0">Trajetórias de decisão (sem IA)</h3>
        <div id="trajBox" class="grid" style="margin-bottom:4px"></div>
        <div id="distBox" style="margin-top:12px"></div>
      </div>

      <div class="card">
        <h3 style="margin-top:0">Desempenho por questão</h3>
        <div class="scroll-x"><table id="tblQuestoes"><thead><tr><th>Módulo</th><th>Q</th><th>Resumo do caso</th><th>Resp.</th><th>Acerto direto</th><th>Apr. mediada</th><th>Recuo</th><th>Média</th></tr></thead><tbody></tbody></table></div>
      </div>

      <div class="card">
        <h3 style="margin-top:0">Módulos ativos</h3>
        <div class="scroll-x"><table id="tblModulos"><thead><tr><th>ID</th><th>Título</th><th>Prazo</th><th>Iniciadas</th><th>Concluídas</th><th>Média</th></tr></thead><tbody></tbody></table></div>
      </div>
    </div>

    <div id="tab-revisao" class="hide">
      <div class="card">
        <div class="row">
          <div class="row-left">
            <label class="muted">Exibir:
              <select id="revFiltro">
                <option value="pendentes">Pendentes (exceções + contestações)</option>
                <option value="contestacoes">Todas as contestações</option>
                <option value="validadas">Já validadas pelo docente</option>
                <option value="todas">Todas as tentativas concluídas</option>
              </select>
            </label>
            <label class="muted">Módulo:
              <select id="revMod"><option value="">Todos</option></select>
            </label>
            <label class="muted">Turma:
              <select id="revTurma"><option value="">Todas</option></select>
            </label>
          </div>
          <button id="btnRecarregarRev" class="sec" type="button">Recarregar fila</button>
        </div>
      </div>
      <div id="revLista"></div>
    </div>

    <div id="tab-codigos" class="hide">
      <div class="card">
        <h3 style="margin-top:0">Capacidade do semestre</h3>
        <div id="limitesInfo"></div>
        <div class="scroll-x" style="margin-top:10px">
          <table id="tblTurmas"><thead><tr><th>Turma</th><th>Códigos cadastrados</th><th>Sessões iniciadas</th><th>Sessões concluídas</th><th>Tentativas</th></tr></thead><tbody></tbody></table>
        </div>
      </div>

      <div class="card">
        <h3 style="margin-top:0">Gerar códigos pseudonimizados (máx. 55 por turma)</h3>
        <p class="muted">Os códigos são sorteados <strong>no seu navegador</strong>. Apenas os hashes SHA-256 são enviados para a Cloudflare. Logo em seguida é baixado automaticamente o arquivo <strong>mapa-privado-&lt;turma&gt;.csv</strong> para você guardar no seu computador ou Google Drive e associar os nomes/e-mails sem enviá-los ao servidor.</p>
        <form id="fGerarCod">
          <div class="row-left" style="margin-bottom:10px">
            <label>Turma<br><input id="codTurma" type="text" placeholder="Ex.: ADM-2026-2A" maxlength="60" required></label>
            <label>Prefixo<br><input id="codPrefixo" type="text" value="PLT" maxlength="8" style="width:110px"></label>
            <label>Quantidade<br><input id="codQtd" type="number" min="1" max="55" value="55" style="width:95px" required></label>
          </div>
          <label class="muted" style="display:flex;gap:6px;align-items:center;margin-bottom:10px">
            <input id="codForcar" type="checkbox"> Autorizar exceção caso ultrapasse 55/turma ou 110/semestre (ex.: transferência)
          </label>
          <button type="submit">Gerar códigos e baixar mapa privado CSV</button>
          <div id="codMsg"></div>
        </form>
      </div>

      <div class="card">
        <h3 style="margin-top:0">Ou cadastrar códigos existentes manualmente (1 por linha)</h3>
        <form id="fImpCod">
          <div class="row-left" style="margin-bottom:8px">
            <label>Turma<br><input id="impTurma" type="text" placeholder="Ex.: ADM-2026-2A" maxlength="60" required></label>
          </div>
          <textarea id="impLista" placeholder="ALUNO-001&#10;ALUNO-002&#10;..." required></textarea>
          <div style="margin-top:8px">
            <button class="sec" type="submit">Enviar hashes para o servidor</button>
          </div>
          <div id="impMsg"></div>
        </form>
      </div>
    </div>

    <div id="tab-exportar" class="hide">
      <div class="card">
        <h3 style="margin-top:0">1. Baixar CSV pseudonimizado (Google Drive / Sheets / Excel)</h3>
        <p class="muted">As notas só entram na coluna <code>nota_modulo</code> quando todas as questões do módulo foram avaliadas (evita importar nota incompleta). O CSV usa UTF-8 com BOM para preservar acentos no Google Sheets e no Excel.</p>
        <div class="row-left" style="margin-bottom:10px">
          <label>Formato<br>
            <select id="expFormato">
              <option value="modulo">Por módulo (com trajetórias)</option>
              <option value="matriz">Matriz consolidada (todos os módulos)</option>
              <option value="calibracao">Amostra de calibração às cegas (Etapa 5)</option>
            </select>
          </label>
          <label>Módulo<br><select id="expMod"><option value="">Selecione…</option></select></label>
          <label>Turma<br><select id="expTurma"><option value="">Todas as turmas</option></select></label>
          <label>Separador<br>
            <select id="expSep">
              <option value="virgula">Vírgula (,) — Google Sheets / Drive / Classroom</option>
              <option value="ponto_virgula">Ponto e vírgula (;) — Excel pt-BR</option>
            </select>
          </label>
        </div>
        <button id="btnBaixarCsv" type="button">Baixar CSV</button>
        <div id="expMsg"></div>
      </div>

      <div class="card">
        <h3 style="margin-top:0">2. Cruzamento local para Google Classroom (nomes nunca vão ao servidor)</h3>
        <p class="muted">Selecione abaixo o arquivo <strong>mapa-privado-&lt;turma&gt;.csv</strong> salvo no seu computador/Drive (colunas <code>codigo,hash_sha256,turma,email_classroom,nome_aluno</code>). O cruzamento acontece 100% na memória do seu navegador e gera o CSV pronto para importar no Google Classroom ou abrir no Google Sheets.</p>
        <div class="row-left" style="margin-bottom:10px">
          <label>Arquivo mapa privado (.csv)<br><input id="clsMapaFile" type="file" accept=".csv,text/csv"></label>
          <label>Módulo<br><select id="clsMod"><option value="">Média geral (todos)</option></select></label>
          <label>Escala<br>
            <select id="clsEscala">
              <option value="100">0 a 100</option>
              <option value="10">0 a 10</option>
            </select>
          </label>
        </div>
        <button id="btnCruzarClassroom" class="teal" type="button">Gerar CSV pronto para Google Classroom</button>
        <div id="clsMsg"></div>
        <div class="callout" style="margin-top:12px">
          <strong>Prefere cruzar dentro de uma Planilha Google privada no Drive?</strong><br>
          Importe o CSV baixado em uma aba <code>notas</code> e use no seu mapa privado (supondo <code>hash_sha256</code> na coluna B):<br>
          <code class="mono">=IFERROR(XLOOKUP(B2; notas!B:B; notas!N:N); "")</code> (ou em português: <code class="mono">=SEERRO(PROCX(B2; notas!B:B; notas!N:N); "")</code>).
        </div>
      </div>
    </div>

    <div id="tab-limpeza" class="hide">
      <div class="card danger">
        <h3 style="margin-top:0;color:var(--err)">Apagar respostas dos estudantes (ação irreversível)</h3>
        <p>Use ao encerrar o semestre letivo (ou para limpar dados de teste do piloto) após exportar e conferir o backup das notas no Google Drive. Os enunciados, alternativas e gabaritos publicados <strong>não são apagados</strong>.</p>
        <form id="fApagar">
          <div class="row-left" style="margin-bottom:10px">
            <label>Escopo da exclusão<br>
              <select id="delEscopo">
                <option value="turma">Uma turma específica</option>
                <option value="modulo">Um módulo específico</option>
                <option value="tudo">Todas as respostas do semestre</option>
              </select>
            </label>
            <label id="lblDelTurma">Turma<br><select id="delTurma"><option value="">Selecione…</option></select></label>
            <label id="lblDelMod" class="hide">Módulo<br><select id="delMod"><option value="">Selecione…</option></select></label>
          </div>
          <div id="wrapDelCodigos" style="margin-bottom:10px">
            <label style="display:flex;gap:8px;align-items:flex-start;cursor:pointer">
              <input id="delCodigos" type="checkbox" style="margin-top:3px">
              <span>Apagar também os códigos pseudonimizados (recomendado na virada de semestre para liberar o limite de 110 estudantes).</span>
            </label>
          </div>
          <div style="margin-bottom:10px">
            <label style="display:flex;gap:8px;align-items:flex-start;cursor:pointer">
              <input id="delBackup" type="checkbox" required style="margin-top:3px">
              <span>Confirmo que já exportei e salvei o backup CSV das notas no Google Drive / computador.</span>
            </label>
          </div>
          <div style="margin-bottom:12px">
            <label><strong id="delFraseLabel">Digite APAGAR para confirmar</strong><br>
              <input id="delConfirm" type="text" autocomplete="off" placeholder="APAGAR" style="width:240px;margin-top:4px" required>
            </label>
          </div>
          <button class="danger" type="submit">Apagar permanentemente</button>
          <div id="delMsg"></div>
        </form>
      </div>
    </div>
  </section>
</main>

<script>
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const CRITERIOS = [
  { chave: 'conceitos', rotulo: 'Conceitos da disciplina', max: 20 },
  { chave: 'dados', rotulo: 'Dados concretos do caso', max: 15 },
  { chave: 'comparacao', rotulo: 'Comparação / trade-off', max: 10 },
  { chave: 'confronto', rotulo: 'Resposta ao confronto', max: 15 },
];
const ALFABETO_COD = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

let estado = {
  token: sessionStorage.getItem('platao_admin_token') || '',
  usandoAccess: false,
  resumo: null,
  abaAtiva: 'resumo',
};

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (m) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));
}

function setMsg(el, tipo, texto) {
  if (!el) return;
  if (!texto) { el.innerHTML = ''; return; }
  el.innerHTML = '<div class="callout ' + tipo + '">' + esc(texto) + '</div>';
}

async function api(url, opts = {}) {
  const headers = { ...(opts.headers || {}) };
  if (opts.body && !headers['Content-Type']) headers['Content-Type'] = 'application/json';
  if (estado.token) headers.Authorization = 'Bearer ' + estado.token;
  const r = await fetch(url, { ...opts, headers });
  if (r.status === 401) {
    estado.token = '';
    estado.usandoAccess = false;
    sessionStorage.removeItem('platao_admin_token');
    mostrarLogin('Sessão não autenticada ou token inválido.');
    throw new Error('Autenticação necessária.');
  }
  const ct = r.headers.get('Content-Type') || '';
  if (ct.includes('text/csv')) {
    if (!r.ok) throw new Error('Falha ao gerar CSV (' + r.status + ')');
    return r;
  }
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.erro || 'Erro na requisição (' + r.status + ')');
  return data;
}

function mostrarLogin(erro = '') {
  $('#viewApp').classList.add('hide');
  $('#btnAtualizar').classList.add('hide');
  $('#btnSair').classList.add('hide');
  $('#viewLogin').classList.remove('hide');
  $('#authLabel').textContent = 'Autenticação necessária';
  $('#loginErr').textContent = erro;
}

function mostrarApp() {
  $('#viewLogin').classList.add('hide');
  $('#viewApp').classList.remove('hide');
  $('#btnAtualizar').classList.remove('hide');
  $('#btnSair').classList.toggle('hide', estado.usandoAccess && !estado.token);
  $('#authLabel').textContent = estado.usandoAccess
    ? 'Autenticado via Cloudflare Access'
    : 'Autenticado via ADMIN_TOKEN (sessão temporária)';
}

async function inicializar() {
  try {
    const r = await fetch('/api/admin/resumo', {
      headers: estado.token ? { Authorization: 'Bearer ' + estado.token } : {},
    });
    if (r.ok) {
      estado.usandoAccess = !estado.token;
      estado.resumo = await r.json();
      mostrarApp();
      renderResumo(estado.resumo);
      return;
    }
    if (estado.token) {
      estado.token = '';
      sessionStorage.removeItem('platao_admin_token');
    }
    mostrarLogin();
  } catch {
    mostrarLogin('Não foi possível conectar ao servidor.');
  }
}

$('#fLogin').onsubmit = async (e) => {
  e.preventDefault();
  $('#loginErr').textContent = '';
  const tok = $('#tokInput').value.trim();
  if (!tok) return;
  estado.token = tok;
  sessionStorage.setItem('platao_admin_token', tok);
  try {
    estado.resumo = await api('/api/admin/resumo');
    estado.usandoAccess = false;
    $('#tokInput').value = '';
    mostrarApp();
    renderResumo(estado.resumo);
  } catch (err) {
    $('#loginErr').textContent = err.message;
  }
};

$('#btnSair').onclick = () => {
  sessionStorage.removeItem('platao_admin_token');
  estado.token = '';
  estado.usandoAccess = false;
  mostrarLogin();
};

$('#btnAtualizar').onclick = () => recarregarAbaAtiva();

$$('.tab').forEach((btn) => {
  btn.onclick = () => {
    estado.abaAtiva = btn.dataset.tab;
    $$('.tab').forEach((b) => b.classList.toggle('active', b === btn));
    ['resumo', 'revisao', 'codigos', 'exportar', 'limpeza'].forEach((t) => {
      $('#tab-' + t).classList.toggle('hide', t !== estado.abaAtiva);
    });
    recarregarAbaAtiva();
  };
});

async function recarregarAbaAtiva() {
  setMsg($('#globalMsg'), '', '');
  if (estado.abaAtiva === 'revisao') {
    await carregarResumo();
    await carregarRevisao();
  } else {
    await carregarResumo();
  }
}

function preencherSelects(resumo) {
  const mods = resumo.modulos || [];
  const turmas = resumo.turmas || [];

  const sync = (sel, opts, firstLabel) => {
    const cur = sel.value;
    sel.innerHTML = (firstLabel !== null ? '<option value="">' + esc(firstLabel) + '</option>' : '')
      + opts.map((o) => '<option value="' + esc(o.v) + '">' + esc(o.t) + '</option>').join('');
    if ([...sel.options].some((o) => o.value === cur)) sel.value = cur;
  };

  const modOpts = mods.map((m) => ({ v: m.id, t: m.id + ' — ' + m.titulo }));
  const turmaOpts = turmas.map((t) => ({ v: t.turma, t: t.turma + ' (' + t.total_codigos + ')' }));

  sync($('#filtMod'), modOpts, 'Todos os módulos ativos');
  sync($('#filtTurma'), turmaOpts, 'Todas as turmas');
  sync($('#revMod'), modOpts, 'Todos');
  sync($('#revTurma'), turmaOpts, 'Todas');
  sync($('#expMod'), modOpts, 'Selecione…');
  sync($('#expTurma'), turmaOpts, 'Todas as turmas');
  sync($('#clsMod'), modOpts, 'Média geral (todos)');
  sync($('#delMod'), modOpts, 'Selecione…');
  sync($('#delTurma'), turmaOpts, 'Selecione…');

  if (!$('#expMod').value && mods.length) $('#expMod').value = mods[0].id;
}

async function carregarResumo() {
  try {
    const q = new URLSearchParams();
    if ($('#filtMod').value) q.set('modulo_id', $('#filtMod').value);
    if ($('#filtTurma').value) q.set('turma', $('#filtTurma').value);
    const qs = q.toString() ? '?' + q.toString() : '';
    const d = await api('/api/admin/resumo' + qs);
    estado.resumo = d;
    renderResumo(d);
  } catch (err) {
    setMsg($('#globalMsg'), 'err', err.message);
  }
}

$('#filtMod').onchange = carregarResumo;
$('#filtTurma').onchange = carregarResumo;

function renderResumo(d) {
  preencherSelects(d);
  const sit = d.fila.situacoes || {};
  const uso = d.fila.uso_ia_hoje || { chamadas: 0, neurons_estimados: 0, limite_total: 9500 };
  const pctUso = Math.min(100, Math.round((uso.neurons_estimados / Math.max(1, uso.limite_total)) * 100));
  const exc = d.fila.excecoes_pendentes || 0;
  const cont = d.fila.contestacoes_abertas || 0;

  const badgeExc = $('#badgeExc');
  badgeExc.textContent = String(exc);
  badgeExc.classList.toggle('hide', exc === 0);

  $('#kpiGrid').innerHTML = \`
    <div class="kpi">
      <div class="lbl">Estudantes cadastrados</div>
      <div class="val">\${d.limites.total_codigos_semestre} / \${d.limites.max_alunos_semestre}</div>
      <div class="sub">Máx. \${d.limites.max_alunos_turma} por turma</div>
    </div>
    <div class="kpi">
      <div class="lbl">Fila de correção</div>
      <div class="val">\${sit.pendente || 0} <span class="muted" style="font-size:.9rem;font-weight:400">pendentes</span></div>
      <div class="sub">Publicadas: \${sit.publicada || 0} · Validadas: \${sit.validada || 0}</div>
    </div>
    <div class="kpi">
      <div class="lbl">Atenção docente</div>
      <div class="val" style="color:\${exc ? 'var(--warn)' : 'var(--ok)'}">\${exc}</div>
      <div class="sub">Contestações abertas: \${cont}</div>
    </div>
    <div class="kpi">
      <div class="lbl">IA hoje (estimativa)</div>
      <div class="val">\${uso.neurons_estimados} <span class="muted" style="font-size:.85rem;font-weight:400">/ \${uso.limite_total}</span></div>
      <div class="sub">\${uso.chamadas} chamadas · \${esc(d.fila.modelo_ia)}</div>
      <div class="bar-bg"><div class="bar-fill \${pctUso > 85 ? 'err' : (pctUso > 65 ? 'warn' : '')}" style="width:\${pctUso}%"></div></div>
    </div>\`;

  const ind = d.indicadores;
  const tot = Math.max(1, ind.total_tentativas);
  const pct = (v) => ind.total_tentativas ? Math.round((v / tot) * 100) + '%' : '—';

  $('#trajBox').innerHTML = \`
    <div class="kpi"><div class="lbl">Acerto direto</div><div class="val" style="color:var(--ok)">\${ind.acerto_direto}</div><div class="sub">\${pct(ind.acerto_direto)} de \${ind.total_tentativas}</div></div>
    <div class="kpi"><div class="lbl">Aprendizagem mediada</div><div class="val" style="color:var(--teal)">\${ind.aprendizagem_mediada}</div><div class="sub">\${pct(ind.aprendizagem_mediada)} aprimoraram</div></div>
    <div class="kpi"><div class="lbl">Recuo sob pressão</div><div class="val" style="color:var(--err)">\${ind.recuo_sob_pressao}</div><div class="sub">\${pct(ind.recuo_sob_pressao)} recuaram</div></div>
    <div class="kpi"><div class="lbl">Média geral</div><div class="val">\${ind.media_nota !== null ? ind.media_nota.toFixed(1) : '—'}</div><div class="sub">\${ind.avaliadas} avaliadas · IA: \${ind.origem_confronto.ia} / Reserva: \${ind.origem_confronto.reserva}</div></div>\`;

  const dist = ind.distribuicao_notas;
  $('#distBox').innerHTML = \`
    <div class="muted"><strong>Distribuição das notas:</strong>
      0–39: <span class="badge err">\${dist.b0_39}</span> ·
      40–59: <span class="badge warn">\${dist.b40_59}</span> ·
      60–79: <span class="badge">\${dist.b60_79}</span> ·
      80–100: <span class="badge ok">\${dist.b80_100}</span>
    </div>\`;

  const tbQ = $('#tblQuestoes tbody');
  tbQ.innerHTML = ind.por_questao.length
    ? ind.por_questao.map((q) => \`<tr>
        <td>\${esc(q.modulo_id)}</td>
        <td>Q\${q.ordem}</td>
        <td>\${esc(q.resumo)}</td>
        <td>\${q.total}</td>
        <td>\${q.acerto_direto}</td>
        <td>\${q.aprendizagem_mediada}</td>
        <td>\${q.recuo_sob_pressao}</td>
        <td>\${q.media_nota !== null ? q.media_nota.toFixed(1) : '—'}</td>
      </tr>\`).join('')
    : '<tr><td colspan="8" class="muted">Nenhuma tentativa concluída para o filtro selecionado.</td></tr>';

  const tbM = $('#tblModulos tbody');
  tbM.innerHTML = d.modulos.length
    ? d.modulos.map((m) => \`<tr>
        <td class="mono">\${esc(m.id)} (v\${m.versao})</td>
        <td>\${esc(m.titulo)}</td>
        <td>\${m.fecha_em ? new Date(m.fecha_em).toLocaleString('pt-BR') : 'Sem limite'}</td>
        <td>\${m.sessoes_iniciadas}</td>
        <td>\${m.sessoes_concluidas}</td>
        <td>\${m.media_nota !== null && m.media_nota !== undefined ? Number(m.media_nota).toFixed(1) : '—'}</td>
      </tr>\`).join('')
    : '<tr><td colspan="6" class="muted">Nenhum módulo publicado.</td></tr>';

  const limPct = Math.min(100, Math.round((d.limites.total_codigos_semestre / Math.max(1, d.limites.max_alunos_semestre)) * 100));
  $('#limitesInfo').innerHTML = \`
    <div class="row"><span>Total no semestre: <strong>\${d.limites.total_codigos_semestre} / \${d.limites.max_alunos_semestre}</strong></span><span class="muted">Máximo \${d.limites.max_alunos_turma} por turma</span></div>
    <div class="bar-bg"><div class="bar-fill \${limPct > 90 ? 'warn' : ''}" style="width:\${limPct}%"></div></div>\`;

  const tbT = $('#tblTurmas tbody');
  tbT.innerHTML = d.turmas.length
    ? d.turmas.map((t) => \`<tr>
        <td><strong>\${esc(t.turma)}</strong></td>
        <td>\${t.total_codigos} / \${d.limites.max_alunos_turma}</td>
        <td>\${t.sessoes_iniciadas}</td>
        <td>\${t.sessoes_concluidas}</td>
        <td>\${t.total_tentativas}</td>
      </tr>\`).join('')
    : '<tr><td colspan="5" class="muted">Nenhuma turma cadastrada ainda.</td></tr>';
}

$('#btnProcessarFila').onclick = async () => {
  const btn = $('#btnProcessarFila');
  btn.disabled = true;
  setMsg($('#filaMsg'), '', '');
  try {
    const r = await api('/api/admin/processar-fila', { method: 'POST', body: JSON.stringify({ limite: 5 }) });
    setMsg($('#filaMsg'), r.motivo === 'cota_diaria_atingida' ? 'warn' : 'ok',
      'Fila processada: ' + r.processadas + ' analisadas (' + r.publicadas + ' publicadas, ' + r.excecoes + ' exceções, ' + r.erros + ' erros, ' + r.adiadas + ' adiadas).'
      + (r.motivo ? ' Motivo: ' + r.motivo + '.' : ''));
    await carregarResumo();
  } catch (err) {
    setMsg($('#filaMsg'), 'err', err.message);
  } finally {
    btn.disabled = false;
  }
};

$('#btnRecarregarRev').onclick = carregarRevisao;
$('#revFiltro').onchange = carregarRevisao;
$('#revMod').onchange = carregarRevisao;
$('#revTurma').onchange = carregarRevisao;

async function carregarRevisao() {
  const box = $('#revLista');
  box.innerHTML = '<div class="card">Carregando tentativas…</div>';
  const q = new URLSearchParams({ filtro: $('#revFiltro').value });
  if ($('#revMod').value) q.set('modulo_id', $('#revMod').value);
  if ($('#revTurma').value) q.set('turma', $('#revTurma').value);
  try {
    const d = await api('/api/admin/excecoes?' + q.toString());
    if (!d.itens.length) {
      box.innerHTML = '<div class="card"><p class="muted" style="margin:0">Nenhuma tentativa encontrada neste filtro.</p></div>';
      return;
    }
    box.innerHTML = d.itens.map((it) => {
      const base = it.niveis_validados || it.niveis_sugeridos;
      const flags = [];
      if (it.motivo_flag) flags.push('<span class="badge warn">' + esc(it.motivo_flag) + '</span>');
      if (it.contestacao && !it.validado_em) flags.push('<span class="badge err">Contestação aberta</span>');
      if (it.validado_em) flags.push('<span class="badge ok">Validada</span>');
      const anomalias = [];
      if (it.tempo_resposta_seg !== null) anomalias.push(it.tempo_resposta_seg + 's');
      if (it.colou_texto) anomalias.push('colou texto');
      if (it.trocas_aba > 0) anomalias.push(it.trocas_aba + ' trocas de aba');

      return \`<article class="rev-card" data-tid="\${esc(it.tentativa_id)}">
        <div class="row">
          <div>
            <strong>\${esc(it.modulo_id)} · Q\${it.ordem}</strong>
            <span class="muted"> · Turma \${esc(it.turma)} · Ref. <span class="mono">\${esc(it.codigo_ref)}</span></span>
          </div>
          <div class="row-left">
            \${flags.join(' ')}
            <span class="badge">Nota: \${it.nota !== null && it.nota !== undefined ? Number(it.nota).toFixed(1) : '—'}</span>
          </div>
        </div>
        \${it.contestacao ? '<div class="callout err"><strong>Contestação do estudante:</strong> ' + esc(it.contestacao) + '</div>' : ''}
        <p class="muted" style="margin:8px 0 4px"><strong>Caso:</strong> \${esc(it.enunciado)}</p>
        <p class="muted" style="margin:0 0 8px"><strong>Gabarito esperado:</strong> \${esc(it.justificativa_esperada)}\${it.conceitos_chave ? ' <em>(Conceitos: ' + esc(it.conceitos_chave) + ')</em>' : ''}</p>
        <div class="rev-grid">
          <div class="callout" style="margin:0">
            <strong>Escolha inicial: \${esc(it.escolha_inicial)} (valor \${it.valor_inicial})</strong><br>
            <span>\${esc(it.justificativa)}</span>
          </div>
          <div class="callout" style="margin:0;border-left-color:var(--navy)">
            <strong>Confronto (\${esc(it.origem_confronto || '—')}):</strong> \${esc(it.confronto)}<br>
            <strong>Escolha final: \${esc(it.escolha_final)} (valor \${it.valor_final})</strong><br>
            <span>\${esc(it.replica)}</span>
          </div>
        </div>
        <p class="muted" style="margin:6px 0">Telemetria: \${anomalias.length ? esc(anomalias.join(' · ')) : 'sem alertas'} · Modelo IA: \${esc(it.modelo || '—')}</p>
        <div class="rub-grid">
          \${CRITERIOS.map((c) => {
            const sug = it.niveis_sugeridos?.criterios?.[c.chave];
            const val = base?.criterios?.[c.chave]?.nivel ?? 0;
            return \`<div class="rub-box">
              <div class="row"><strong>\${c.rotulo}</strong><span class="muted">/\${c.max} pts</span></div>
              \${sug ? '<div class="muted" style="margin:3px 0">IA: nível ' + sug.nivel + (sug.trecho ? ' · “' + esc(sug.trecho) + '”' : '') + '</div>' : '<div class="muted">Sem sugestão da IA</div>'}
              <label class="muted">Nota docente:
                <select data-niv="\${c.chave}" style="padding:4px 8px;margin-top:4px">
                  \${[0,1,2,3].map((n) => '<option value="' + n + '"' + (n === val ? ' selected' : '') + '>' + n + ' / 3</option>').join('')}
                </select>
              </label>
            </div>\`;
          }).join('')}
        </div>
        <label class="muted">Observação do docente (opcional)<br>
          <input type="text" data-obs style="width:100%;margin-top:3px" maxlength="400" value="\${esc(it.niveis_validados?.observacao || '')}" placeholder="Ex.: Ajustado critério de dados após conferir cálculo citado.">
        </label>
        <div class="row" style="margin-top:10px">
          <span class="muted" data-rev-msg></span>
          <div class="row-left">
            \${it.niveis_sugeridos ? '<button class="sec" type="button" data-aprovar>Aprovar sugestão da IA</button>' : ''}
            <button type="button" data-salvar>Salvar validação docente</button>
          </div>
        </div>
      </article>\`;
    }).join('');

    box.querySelectorAll('.rev-card').forEach((card) => {
      const tid = card.dataset.tid;
      const msgEl = card.querySelector('[data-rev-msg]');
      const btnAprovar = card.querySelector('[data-aprovar]');
      const btnSalvar = card.querySelector('[data-salvar]');

      if (btnAprovar) {
        btnAprovar.onclick = async () => {
          btnAprovar.disabled = true; btnSalvar.disabled = true;
          try {
            const obs = card.querySelector('[data-obs]').value.trim();
            const r = await api('/api/admin/avaliacoes/' + encodeURIComponent(tid) + '/validar', {
              method: 'POST', body: JSON.stringify({ aprovar_sugestao: true, observacao: obs }),
            });
            msgEl.textContent = 'Aprovada! Nota final: ' + r.nota.toFixed(1);
            msgEl.className = 'msg-ok';
            setTimeout(() => { carregarRevisao(); carregarResumo(); }, 500);
          } catch (err) {
            msgEl.textContent = err.message; msgEl.className = 'msg-err';
            btnAprovar.disabled = false; btnSalvar.disabled = false;
          }
        };
      }

      btnSalvar.onclick = async () => {
        btnSalvar.disabled = true; if (btnAprovar) btnAprovar.disabled = true;
        try {
          const niveis = {};
          CRITERIOS.forEach((c) => { niveis[c.chave] = Number(card.querySelector('[data-niv="' + c.chave + '"]').value); });
          const obs = card.querySelector('[data-obs]').value.trim();
          const r = await api('/api/admin/avaliacoes/' + encodeURIComponent(tid) + '/validar', {
            method: 'POST', body: JSON.stringify({ niveis, observacao: obs }),
          });
          msgEl.textContent = 'Salvo! Nota final: ' + r.nota.toFixed(1);
          msgEl.className = 'msg-ok';
          setTimeout(() => { carregarRevisao(); carregarResumo(); }, 500);
        } catch (err) {
          msgEl.textContent = err.message; msgEl.className = 'msg-err';
          btnSalvar.disabled = false; if (btnAprovar) btnAprovar.disabled = false;
        }
      };
    });
  } catch (err) {
    box.innerHTML = '<div class="card"><p class="msg-err">' + esc(err.message) + '</p></div>';
  }
}

async function sha256HexBrowser(txt) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function blocoAleatorio(n) {
  const arr = new Uint8Array(n);
  crypto.getRandomValues(arr);
  return [...arr].map((b) => ALFABETO_COD[b % ALFABETO_COD.length]).join('');
}

function csvCellLocal(v, sep = ',') {
  let s = String(v ?? '');
  if (/^[=+\\-@\\t\\r]/.test(s)) s = "'" + s;
  if (s.includes('"') || s.includes('\\n') || s.includes('\\r') || s.includes(sep)) {
    return '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}

function baixarArquivo(nome, conteudo, mime = 'text/csv;charset=utf-8') {
  const blob = new Blob([conteudo], { type: mime });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = nome;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}

$('#fGerarCod').onsubmit = async (e) => {
  e.preventDefault();
  setMsg($('#codMsg'), '', '');
  const turma = $('#codTurma').value.trim();
  const prefixo = ($('#codPrefixo').value.trim().toUpperCase().replace(/[^A-Z0-9]/g, '') || 'PLT');
  const qtd = Number($('#codQtd').value);
  const forcar = $('#codForcar').checked;
  if (!turma || !Number.isInteger(qtd) || qtd < 1) return;

  const usados = new Set();
  const pares = [];
  while (pares.length < qtd) {
    const cod = prefixo + '-' + blocoAleatorio(4) + '-' + blocoAleatorio(4);
    if (usados.has(cod)) continue;
    usados.add(cod);
    pares.push({ cod, hash: await sha256HexBrowser(cod.toUpperCase()) });
  }

  try {
    const r = await api('/api/admin/codigos', {
      method: 'POST',
      body: JSON.stringify({ turma, codigos: pares.map((p) => p.hash), forcar }),
    });
    const slug = turma.replace(/[^a-zA-Z0-9_-]/g, '_');
    const linhas = ['codigo,hash_sha256,turma,email_classroom,nome_aluno']
      .concat(pares.map((p) => [csvCellLocal(p.cod), p.hash, csvCellLocal(turma), '', ''].join(',')));
    baixarArquivo('mapa-privado-' + slug + '.csv', '\\uFEFF' + linhas.join('\\r\\n'));

    setMsg($('#codMsg'), r.aviso ? 'warn' : 'ok',
      r.novos + ' códigos cadastrados para "' + turma + '" (total turma: ' + r.total_turma + '/' + r.limite_turma + ' · semestre: ' + r.total_semestre + '/' + r.limite_semestre + '). Mapa privado CSV baixado!' + (r.aviso ? ' ' + r.aviso : ''));
    await carregarResumo();
  } catch (err) {
    setMsg($('#codMsg'), 'err', err.message);
  }
};

$('#fImpCod').onsubmit = async (e) => {
  e.preventDefault();
  setMsg($('#impMsg'), '', '');
  const turma = $('#impTurma').value.trim();
  const raw = $('#impLista').value.split(/\\r?\\n/).map((s) => s.trim().toUpperCase()).filter(Boolean);
  if (!turma || !raw.length) return;
  try {
    const hashes = await Promise.all(raw.map((c) => /^[A-F0-9]{64}$/.test(c) ? c.toLowerCase() : sha256HexBrowser(c)));
    const r = await api('/api/admin/codigos', { method: 'POST', body: JSON.stringify({ turma, codigos: hashes }) });
    setMsg($('#impMsg'), 'ok', r.novos + ' novos códigos adicionados (' + r.ja_existiam + ' já existiam). Total turma: ' + r.total_turma + '/' + r.limite_turma + '.');
    $('#impLista').value = '';
    await carregarResumo();
  } catch (err) {
    setMsg($('#impMsg'), 'err', err.message);
  }
};

$('#expFormato').onchange = () => {
  $('#expMod').disabled = $('#expFormato').value === 'matriz';
};

$('#btnBaixarCsv').onclick = async () => {
  setMsg($('#expMsg'), '', '');
  const formato = $('#expFormato').value;
  const mod = $('#expMod').value;
  const turma = $('#expTurma').value;
  const sep = $('#expSep').value;
  if (formato === 'modulo' && !mod) {
    setMsg($('#expMsg'), 'err', 'Selecione um módulo.');
    return;
  }
  const q = new URLSearchParams({ formato, sep });
  if (mod) q.set('modulo_id', mod);
  if (turma) q.set('turma', turma);
  try {
    const r = await api('/api/admin/exportar/notas?' + q.toString());
    const blob = await r.blob();
    const disp = r.headers.get('Content-Disposition') || '';
    const m = /filename="([^"]+)"/.exec(disp);
    const fname = m ? m[1] : ('platao-' + formato + '.csv');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = fname;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    setMsg($('#expMsg'), 'ok', 'Arquivo "' + fname + '" baixado. Pode importar diretamente no Google Drive / Sheets.');
  } catch (err) {
    setMsg($('#expMsg'), 'err', err.message);
  }
};

function parseCsvLinha(linha, sep) {
  const out = [];
  let cur = '', emAspas = false;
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

$('#btnCruzarClassroom').onclick = async () => {
  setMsg($('#clsMsg'), '', '');
  const file = $('#clsMapaFile').files?.[0];
  if (!file) { setMsg($('#clsMsg'), 'err', 'Selecione o arquivo mapa-privado CSV.'); return; }
  const mod = $('#clsMod').value;
  const escala = Number($('#clsEscala').value);
  try {
    const txt = (await file.text()).replace(/^\\uFEFF/, '');
    const linhasTxt = txt.split(/\\r?\\n/).filter((l) => l.trim() !== '');
    if (linhasTxt.length < 2) throw new Error('CSV privado vazio ou sem cabeçalho.');
    const sep = linhasTxt[0].includes(';') && !linhasTxt[0].includes(',') ? ';' : ',';
    const cab = parseCsvLinha(linhasTxt[0], sep).map((c) => c.trim().toLowerCase());
    const idxHash = cab.indexOf('hash_sha256');
    const idxCod = cab.indexOf('codigo');
    const idxEmail = cab.indexOf('email_classroom');
    const idxNome = cab.indexOf('nome_aluno');
    if (idxHash === -1 && idxCod === -1) {
      throw new Error('O CSV precisa ter a coluna "hash_sha256" ou "codigo".');
    }

    const q = new URLSearchParams();
    if (mod) q.set('modulo_id', mod);
    const dados = await api('/api/admin/exportar/notas-json' + (q.toString() ? '?' + q.toString() : ''));
    const mapaSrv = new Map(dados.linhas.map((l) => [l.codigo_hash, l]));

    const saida = ['Email,Nome,Turma,Protocolo,Nota,Status,Acerto_Direto,Aprendizagem_Mediada,Recuo_Sob_Pressao'];
    let casados = 0;
    for (let i = 1; i < linhasTxt.length; i++) {
      const cols = parseCsvLinha(linhasTxt[i], sep);
      let h = idxHash !== -1 ? (cols[idxHash] || '').trim().toLowerCase() : '';
      if (!h && idxCod !== -1 && cols[idxCod]) {
        h = await sha256HexBrowser(cols[idxCod].trim().toUpperCase());
      }
      const reg = mapaSrv.get(h);
      if (!reg) continue;
      casados++;
      const notaBruta = mod ? reg.nota_modulo : reg.media_geral;
      const notaEsc = notaBruta !== null && notaBruta !== undefined
        ? (escala === 10 ? (Math.round((notaBruta / 10) * 10) / 10) : notaBruta)
        : '';
      const email = idxEmail !== -1 ? (cols[idxEmail] || '').trim() : '';
      const nome = idxNome !== -1 ? (cols[idxNome] || '').trim() : '';
      saida.push([
        csvCellLocal(email), csvCellLocal(nome), csvCellLocal(reg.turma),
        csvCellLocal(mod ? (reg.protocolo || '') : ''),
        notaEsc,
        csvCellLocal(mod ? (reg.status_modulo || '') : 'consolidado'),
        mod ? reg.acerto_direto : '',
        mod ? reg.aprendizagem_mediada : '',
        mod ? reg.recuo_sob_pressao : '',
      ].join(','));
    }

    const fname = 'classroom-' + (mod || 'media-geral') + '.csv';
    baixarArquivo(fname, '\\uFEFF' + saida.join('\\r\\n'));
    setMsg($('#clsMsg'), 'ok', casados + ' registros cruzados localmente (nenhum nome ou e-mail foi enviado ao servidor). Arquivo "' + fname + '" baixado!');
  } catch (err) {
    setMsg($('#clsMsg'), 'err', err.message);
  }
};

$('#delEscopo').onchange = () => {
  const escopo = $('#delEscopo').value;
  $('#lblDelTurma').classList.toggle('hide', escopo !== 'turma');
  $('#lblDelMod').classList.toggle('hide', escopo !== 'modulo');
  $('#wrapDelCodigos').classList.toggle('hide', escopo === 'modulo');
  if (escopo === 'modulo') $('#delCodigos').checked = false;
  const frase = escopo === 'tudo' ? 'APAGAR TUDO' : 'APAGAR';
  $('#delFraseLabel').textContent = 'Digite ' + frase + ' para confirmar';
  $('#delConfirm').placeholder = frase;
};

$('#fApagar').onsubmit = async (e) => {
  e.preventDefault();
  setMsg($('#delMsg'), '', '');
  const escopo = $('#delEscopo').value;
  const payload = {
    escopo,
    turma: escopo === 'turma' ? $('#delTurma').value : '',
    modulo_id: escopo === 'modulo' ? $('#delMod').value : '',
    apagar_codigos: escopo !== 'modulo' && $('#delCodigos').checked,
    exportou_backup: $('#delBackup').checked,
    confirmacao: $('#delConfirm').value.trim(),
  };
  try {
    const r = await api('/api/admin/apagar-respostas', { method: 'POST', body: JSON.stringify(payload) });
    const ap = r.apagados;
    setMsg($('#delMsg'), 'ok',
      'Exclusão concluída: ' + ap.avaliacoes + ' avaliações, ' + ap.tentativas + ' tentativas, ' + ap.sessoes_modulo + ' sessões'
      + (ap.codigos ? ' e ' + ap.codigos + ' códigos' : '') + ' apagados.');
    $('#delConfirm').value = '';
    $('#delBackup').checked = false;
    await carregarResumo();
  } catch (err) {
    setMsg($('#delMsg'), 'err', err.message);
  }
};

inicializar();
</script>
</body>
</html>`;
