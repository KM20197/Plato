export const ADMIN_HTML = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#1b365d">
<title>Platão — Painel do Docente</title>
<link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png">
<link rel="apple-touch-icon" sizes="192x192" href="/icon-192.png">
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
  .modal-bg { position:fixed; inset:0; background:rgba(15,23,42,.55); display:flex; align-items:center; justify-content:center; padding:16px; z-index:999; }
  .modal-box { background:#fff; border-radius:12px; padding:22px; max-width:420px; width:100%; box-shadow:0 12px 32px rgba(15,23,42,.25); text-align:center; }
  #qrSvgWrap svg { width:260px; height:260px; max-width:100%; height:auto; display:block; margin:12px auto; border:1px solid var(--bd); border-radius:8px; background:#fff; }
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
    <button id="btnLgpdBadge" class="badge warn hide" type="button" style="border:0;cursor:pointer;padding:6px 11px;font-size:.82rem">LGPD pendente</button>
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
        <div class="scroll-x"><table id="tblModulos"><thead><tr><th>ID</th><th>Título</th><th>Prazo</th><th>Iniciadas</th><th>Concluídas</th><th>Média</th><th>IA × Reserva</th><th>Ações</th></tr></thead><tbody></tbody></table></div>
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
          <div class="row-left">
            <button id="btnValidarTodas" class="teal" type="button">Validar exceções técnicas (0)</button>
            <button id="btnReprocessarTodas" class="sec" type="button" disabled>Reprocessar pendentes com IA (0)</button>
            <button id="btnPararLoteIA" class="danger hide" type="button">Parar</button>
            <button id="btnRecarregarRev" class="sec" type="button">Recarregar fila</button>
          </div>
        </div>
        <div id="revBatchMsg"></div>
        <div id="revLoteWrap" class="hide" style="margin-top:8px">
          <div class="muted" id="revLoteTexto"></div>
          <div class="bar-bg"><div id="revLoteBar" class="bar-fill" style="width:0%"></div></div>
        </div>
      </div>
      <div class="card">
        <div class="row" style="margin-bottom:8px">
          <p class="muted" style="margin:0">Clique no <strong>código do estudante</strong> para abrir suas exceções, contestações e o formulário de validação.</p>
          <div class="row-left" id="revPager">
            <button id="btnRevPrev" class="sec" type="button" style="padding:4px 10px;font-size:.82rem">Anterior</button>
            <span id="revPageInfo" class="muted">Página 1 / 1</span>
            <button id="btnRevNext" class="sec" type="button" style="padding:4px 10px;font-size:.82rem">Próxima</button>
          </div>
        </div>
        <div class="scroll-x">
          <table id="tblRevEstudantes">
            <thead><tr><th>Código do Estudante</th><th>Nome / E-mail</th><th>Turma</th><th>Exceções</th><th>Contestações</th><th>Status</th><th>Ação IA</th></tr></thead>
            <tbody></tbody>
          </table>
        </div>
      </div>
      <div id="revLista"></div>
    </div>

    <div id="tab-codigos" class="hide">
      <div class="card">
        <h3 style="margin-top:0">Capacidade do semestre</h3>
        <div id="limitesInfo"></div>
        <div class="scroll-x" style="margin-top:10px">
          <table id="tblTurmas"><thead><tr><th>Turma</th><th>Códigos cadastrados</th><th>Sessões iniciadas</th><th>Sessões concluídas</th><th>Tentativas</th><th>Ações</th></tr></thead><tbody></tbody></table>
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
        <h3 style="margin-top:0">Cadastrar turma com geração automática de códigos (1 aluno por linha)</h3>
        <p class="muted">Cole uma linha por estudante no formato <code>Nome, E-mail</code>. Todos os códigos (8 caracteres aleatórios) são gerados <strong>no seu navegador</strong>; apenas os hashes SHA-256 são enviados ao servidor, e o CSV de distribuição é montado em memória para download imediato.</p>
        <form id="fImpCod">
          <div class="row-left" style="margin-bottom:8px">
            <label>Turma<br><input id="impTurma" type="text" placeholder="Ex.: ADM-2026-2A" maxlength="60" required></label>
            <label>Prefixo<br><input id="impPrefixo" type="text" value="PLT" maxlength="8" style="width:110px"></label>
          </div>
          <textarea id="impLista" placeholder="Ana Silva, ana@ufba.br&#10;Bruno Lima, bruno@ufba.br" required></textarea>
          <div style="margin-top:8px" class="row-left">
            <button type="submit">Gerar códigos, salvar turma e baixar CSV</button>
            <label class="muted" style="display:flex;gap:6px;align-items:center">
              <input id="impForcar" type="checkbox"> Autorizar exceção (acima de 55/turma ou 110/semestre)
            </label>
          </div>
          <div id="impMsg"></div>
        </form>
      </div>
    </div>

    <div id="tab-exportar" class="hide">
      <div class="card">
        <h3 style="margin-top:0">Exportação única pronta para Google Classroom / Sheets</h3>
        <p class="muted">Baixe uma única planilha já associada ao estudante (<strong>Nome, E-mail, Código, Nota do Módulo e Status</strong>), pronta para importar no Google Classroom ou abrir no Google Sheets / Excel (UTF-8 com BOM). A nota só é preenchida quando todas as questões do módulo foram avaliadas.</p>
        <div class="row-left" style="margin-bottom:12px">
          <label>Formato<br>
            <select id="expFormato">
              <option value="classroom">Google Classroom (Nome, E-mail, Código, Nota, Status)</option>
              <option value="modulo">Completo por módulo (com trajetórias)</option>
              <option value="matriz">Matriz consolidada (todos os módulos)</option>
            </select>
          </label>
          <label>Módulo<br><select id="expMod"><option value="">Média geral (todos os módulos)</option></select></label>
          <label>Turma<br><select id="expTurma"><option value="">Todas as turmas</option></select></label>
          <label>Escala<br>
            <select id="expEscala">
              <option value="100">0 a 100</option>
              <option value="10">0 a 10</option>
            </select>
          </label>
          <label>Separador<br>
            <select id="expSep">
              <option value="virgula">Vírgula (,) — Google Classroom / Sheets</option>
              <option value="ponto_virgula">Ponto e vírgula (;) — Excel pt-BR</option>
            </select>
          </label>
        </div>
        <button id="btnBaixarCsv" class="teal" type="button">Baixar planilha pronta para Google Classroom</button>
        <div id="expMsg"></div>
      </div>

      <div class="card">
        <h3 style="margin-top:0">Calibração científica às cegas (Etapa 5)</h3>
        <p class="muted">Gere uma amostra aleatória de até 30 respostas corrigidas pela IA (não revisadas pelo docente) e baixe os dois CSVs separados do mesmo lote: o arquivo <strong>docente (cego)</strong> nunca inclui níveis da IA nem notas.</p>
        <div class="row-left" style="margin-bottom:12px">
          <label>Módulo<br><select id="calMod"><option value="">Selecione um módulo…</option></select></label>
        </div>
        <div class="row-left" style="gap:8px;flex-wrap:wrap">
          <button id="btnCalGerar" type="button">Gerar nova amostra</button>
          <button id="btnCalBaixarNovamente" class="sec" type="button">Baixar novamente</button>
          <button id="btnCalDocente" class="teal" type="button">Baixar CSV docente (cego)</button>
          <button id="btnCalIa" class="sec" type="button">Baixar chave da IA</button>
        </div>
        <div id="calMsg"></div>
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

<div id="qrModal" class="modal-bg hide" role="dialog" aria-modal="true" aria-labelledby="qrTitle">
  <div class="modal-box">
    <h3 id="qrTitle" style="margin-top:0;color:var(--navy)">QR Code do Módulo</h3>
    <div id="qrSvgWrap"></div>
    <p class="mono" id="qrUrlTxt" style="word-break:break-all;background:#f4f6f9;padding:8px;border-radius:6px;margin:8px 0"></p>
    <div class="row" style="justify-content:center;margin-top:12px">
      <button id="btnQrCopiar" type="button">Copiar link</button>
      <button id="btnQrBaixar" class="teal" type="button">Baixar SVG</button>
      <button id="btnQrFechar" class="sec" type="button">Fechar</button>
    </div>
    <div id="qrMsg" class="muted" style="margin-top:8px"></div>
  </div>
</div>

<div id="modalLgpdAdmin" class="modal-bg hide" role="dialog" aria-modal="true" aria-labelledby="lgpdAdminTitulo">
  <div class="modal-box" style="max-width:480px;text-align:left">
    <div class="row" style="margin-bottom:8px">
      <h3 id="lgpdAdminTitulo" style="margin:0">Conformidade LGPD</h3>
      <button id="btnLgpdFechar" class="sec" type="button" style="padding:4px 10px">Fechar</button>
    </div>
    <div id="lgpdStatusLista" style="margin-bottom:10px"></div>
    <div id="lgpdRetencaoTxt" style="font-size:.88rem;margin-bottom:12px"></div>
    <div style="border-top:1px solid var(--bd);padding-top:12px">
      <label for="inpFimSemestre"><strong>Fim do semestre (FIM_SEMESTRE)</strong></label>
      <div class="row-left" style="margin-top:6px">
        <input id="inpFimSemestre" type="date">
        <button id="btnSalvarFimSem" type="button">Salvar data</button>
      </div>
      <div class="row-left" style="margin-top:8px">
        <button id="btnAtalhoSem1" class="sec" type="button" style="padding:4px 9px;font-size:.8rem">Fim 1º sem. 31/07</button>
        <button id="btnAtalhoSem2" class="sec" type="button" style="padding:4px 9px;font-size:.8rem">Fim 2º sem. 31/12</button>
      </div>
      <div id="lgpdModalMsg"></div>
    </div>
  </div>
</div>
<div id="modalEditarTextos" class="modal-bg hide" role="dialog" aria-modal="true" aria-labelledby="editTxtTitulo">
  <div class="modal-box" style="max-width:720px;max-height:90vh;overflow-y:auto;text-align:left">
    <div class="row" style="margin-bottom:8px">
      <h3 id="editTxtTitulo" style="margin:0">Editar textos do módulo</h3>
      <button id="btnEditTxtFechar" class="sec" type="button" style="padding:4px 10px">Fechar</button>
    </div>
    <div id="editTxtBody"></div>
    <div id="editTxtMsg" style="margin:8px 0"></div>
    <div class="row-left">
      <button id="btnEditTxtSalvar" type="button">Salvar textos</button>
    </div>
  </div>
</div>
<div id="modalRegenCod" class="modal-bg hide" role="dialog" aria-modal="true" aria-labelledby="regenCodTitulo">
  <div class="modal-box" style="max-width:460px;text-align:left">
    <div class="row" style="margin-bottom:8px">
      <h3 id="regenCodTitulo" style="margin:0">Novo código de acesso (exibido uma vez)</h3>
      <button id="btnRegenFechar" class="sec" type="button" style="padding:4px 10px">Fechar</button>
    </div>
    <p class="muted" style="margin-top:0">Guarde ou envie ao estudante agora. Apenas o hash SHA-256 foi salvo no servidor.</p>
    <div id="regenCodConteudo" class="mono" style="padding:10px;border:1px solid var(--bd);border-radius:8px;background:#f8fafc;margin-bottom:10px"></div>
    <button id="btnRegenBaixarCsv" class="teal" type="button">Baixar CSV</button>
  </div>
</div>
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
  sync($('#expMod'), modOpts, 'Média geral (todos)');
  sync($('#calMod'), modOpts, 'Selecione um módulo…');
  sync($('#expTurma'), turmaOpts, 'Todas as turmas');
  sync($('#delMod'), modOpts, 'Selecione…');
  sync($('#delTurma'), turmaOpts, 'Selecione…');

  if (!$('#expMod').value && mods.length) $('#expMod').value = mods[0].id;
  if (!$('#calMod').value && mods.length) $('#calMod').value = mods[0].id;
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

function renderLgpdBadge(lgpd) {
  const btn = $('#btnLgpdBadge');
  if (!btn || !lgpd) return;
  const pendente = Array.isArray(lgpd.faltando) && lgpd.faltando.length > 0;
  btn.classList.remove('hide', 'ok', 'warn', 'err');
  if (lgpd.retencao_vencida) {
    btn.classList.add('err');
    btn.textContent = 'LGPD · retenção vencida';
  } else if (pendente) {
    btn.classList.add('warn');
    btn.textContent = 'LGPD pendente';
  } else {
    btn.classList.add('ok');
    btn.textContent = 'LGPD ativa';
  }
}

function renderResumo(d) {
  preencherSelects(d);
  renderLgpdBadge(d.lgpd);
  if (d.fila?.ultimo_erro_ia?.mensagem) {
    setMsg($('#filaMsg'), 'warn', 'Último erro de serviço/cota da IA (' + new Date(d.fila.ultimo_erro_ia.em).toLocaleString('pt-BR') + '): ' + d.fila.ultimo_erro_ia.mensagem);
  }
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
        <td>\${m.fecha_em ? new Date(m.fecha_em).toLocaleString('pt-BR') : '<span class="badge warn">Sem prazo</span>'}
          <button type="button" class="sec" data-prazo-mod="\${esc(m.id)}" data-prazo-atual="\${esc(m.fecha_em || '')}" style="padding:3px 7px;font-size:.76rem;margin-left:4px">Definir prazo</button>
        </td>
        <td>\${m.sessoes_iniciadas}</td>
        <td>\${m.sessoes_concluidas}</td>
        <td>\${m.media_nota !== null && m.media_nota !== undefined ? Number(m.media_nota).toFixed(1) : '—'}</td>
        <td>\${m.confrontos_ia ?? 0} / \${m.confrontos_reserva ?? 0}\${m.modo_economico ? ' <span class="badge warn">Econ.</span>' : ''}</td>
        <td><button type="button" class="sec" data-qr-mod="\${esc(m.id)}" data-qr-tit="\${esc(m.titulo)}" style="padding:5px 9px;font-size:.82rem">QR Code</button>
          <button type="button" class="sec" data-edit-txt="\${esc(m.id)}" style="padding:5px 9px;font-size:.82rem;margin-left:4px">Editar textos</button>
          <button type="button" class="sec" data-eco-mod="\${esc(m.id)}" data-eco-atual="\${m.modo_economico ? '1' : '0'}" style="padding:5px 9px;font-size:.82rem;margin-left:4px">\${m.modo_economico ? 'Desativar Econ.' : 'Modo Econ.'}</button>
          <button type="button" class="sec" data-arq-mod="\${esc(m.id)}" data-arq-atual="\${m.arquivado ? '1' : '0'}" style="padding:5px 9px;font-size:.82rem;margin-left:4px">\${m.arquivado ? 'Desarquivar' : 'Arquivar'}</button></td>
      </tr>\`).join('')
    : '<tr><td colspan="8" class="muted">Nenhum módulo publicado.</td></tr>';

  tbM.querySelectorAll('[data-eco-mod]').forEach((b) => {
    b.onclick = async () => {
      const modId = b.dataset.ecoMod;
      const prox = b.dataset.ecoAtual !== '1';
      try {
        await api('/api/admin/modulos/' + encodeURIComponent(modId) + '/modo-economico', {
          method: 'POST', body: JSON.stringify({ modo_economico: prox }),
        });
        await carregarResumo();
      } catch (err) { alert(err.message); }
    };
  });

  tbM.querySelectorAll('[data-arq-mod]').forEach((b) => {
    b.onclick = async () => {
      const modId = b.dataset.arqMod;
      const prox = b.dataset.arqAtual !== '1';
      if (!confirm((prox ? 'Arquivar' : 'Desarquivar') + ' o módulo ' + modId + '? (Nenhum dado será apagado.)')) return;
      try {
        await api('/api/admin/modulos/' + encodeURIComponent(modId) + '/arquivar', {
          method: 'POST', body: JSON.stringify({ arquivado: prox }),
        });
        await carregarResumo();
      } catch (err) { alert(err.message); }
    };
  });

  tbM.querySelectorAll('[data-prazo-mod]').forEach((b) => {
    b.onclick = async () => {
      const modId = b.dataset.prazoMod;
      const atual = b.dataset.prazoAtual ? b.dataset.prazoAtual.slice(0, 16) : '';
      const val = prompt('Informe o prazo final (fecha_em) em formato ISO ou AAAA-MM-DDTHH:MM (ex.: 2026-12-31T23:59):', atual);
      if (!val) return;
      const dt = new Date(val.trim());
      if (isNaN(dt.getTime())) { alert('Data inválida.'); return; }
      try {
        await api('/api/admin/modulos/' + encodeURIComponent(modId) + '/prazo', {
          method: 'POST', body: JSON.stringify({ fecha_em: dt.toISOString() }),
        });
        await carregarResumo();
      } catch (err) {
        alert(err.message);
      }
    };
  });

  tbM.querySelectorAll('[data-qr-mod]').forEach((b) => {
    b.onclick = () => abrirQrModal(b.dataset.qrMod, b.dataset.qrTit);
  });
  tbM.querySelectorAll('[data-edit-txt]').forEach((b) => {
    b.onclick = () => abrirModalEditarTextos(b.dataset.editTxt);
  });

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
        <td><button type="button" class="sec" data-regen-turma="\${esc(t.turma)}" style="padding:4px 9px;font-size:.8rem">Regenerar códigos</button></td>
      </tr>\`).join('')
    : '<tr><td colspan="6" class="muted">Nenhuma turma cadastrada ainda.</td></tr>';
  tbT.querySelectorAll('[data-regen-turma]').forEach((b) => {
    b.onclick = () => regenerarTurmaUI(b.dataset.regenTurma);
  });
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

let revItensCache = [];
let revElegiveisIds = [];
let revPage = 1;
let revTotalPages = 1;
let revCodigoSelecionado = '';
let revPararLote = false;

function elegivelReprocessarIA(it) {
  if (it.validado_em) return false; // Item 3: exclui tentativas revisadas pelo docente
  return it.situacao === 'pendente'
    || it.nota === null
    || it.nota === undefined
    || String(it.motivo_flag || '').includes('falha_validacao_ia')
    || String(it.motivo_flag || '').includes('retry_ia_');
}

async function executarLoteReprocessamentoIA(itensAlvo, rotuloOrigem) {
  if (!itensAlvo.length) return;
  revPararLote = false;
  const btnTodas = $('#btnReprocessarTodas');
  const btnVal = $('#btnValidarTodas');
  const btnParar = $('#btnPararLoteIA');
  const wrap = $('#revLoteWrap');
  const txt = $('#revLoteTexto');
  const bar = $('#revLoteBar');

  btnTodas.disabled = true;
  btnVal.disabled = true;
  btnParar.classList.remove('hide');
  wrap.classList.remove('hide');
  setMsg($('#revBatchMsg'), '', '');

  let resolvidas = 0;
  let falhas = 0;
  const total = itensAlvo.length;

  for (let i = 0; i < total; i++) {
    if (revPararLote) {
      txt.textContent = 'Interrompido após ' + i + ' de ' + total + ' · ' + resolvidas + ' resolvida(s) · ' + falhas + ' falha(s).';
      break;
    }
    const it = itensAlvo[i];
    txt.textContent = 'Processando ' + (i + 1) + ' de ' + total + ' (' + (rotuloOrigem || (it.codigo_exibicao || it.codigo_ref)) + ' · Q' + it.ordem + ') · ' + resolvidas + ' resolvida(s) · ' + falhas + ' falha(s)';
    bar.style.width = Math.round(((i + 1) / total) * 100) + '%';
    try {
      const r = await api('/api/admin/excecoes/' + encodeURIComponent(it.tentativa_id) + '/reprocessar', { method: 'POST', body: '{}' });
      if (r.status === 'ok') resolvidas++;
      else falhas++;
    } catch {
      falhas++;
    }
  }

  btnParar.classList.add('hide');
  btnVal.disabled = false;
  setMsg($('#revBatchMsg'), falhas > 0 ? 'warn' : 'ok',
    'Reprocessamento concluído: ' + resolvidas + ' resolvida(s) · ' + falhas + ' falha(s) de ' + total + ' tentativa(s).');
  await carregarRevisao();
  await carregarResumo();
}

$('#btnPararLoteIA').onclick = () => { revPararLote = true; };

$('#btnReprocessarTodas').onclick = () => {
  if (!revElegiveisIds.length) return;
  if (!confirm('Reprocessar ' + revElegiveisIds.length + ' tentativa(s) elegível(eis) do filtro (todas as páginas) individualmente via IA?')) return;
  const alvos = revElegiveisIds.map((id) => ({ tentativa_id: id, ordem: '?', codigo_ref: id.slice(0, 8) }));
  executarLoteReprocessamentoIA(alvos, 'Lote geral');
};

$('#btnRevPrev').onclick = () => { if (revPage > 1) { revPage--; carregarRevisao(); } };
$('#btnRevNext').onclick = () => { if (revPage < revTotalPages) { revPage++; carregarRevisao(); } };

$('#btnValidarTodas').onclick = async () => {
  if (!confirm('Confirmar validação em lote de todas as contestações e exceções pendentes que já possuem nota válida?')) return;
  const btn = $('#btnValidarTodas');
  btn.disabled = true;
  setMsg($('#revBatchMsg'), '', '');
  try {
    const r = await api('/api/admin/excecoes/validar-todas', { method: 'POST', body: '{}' });
    const qtdVal = r.atualizadas ?? r.validadas ?? 0;
    const qtdPend = r.pendentes_sem_nota ?? r.pendentes ?? 0;
    setMsg($('#revBatchMsg'), qtdPend > 0 ? 'warn' : 'ok',
      'Validação em lote concluída: ' + qtdVal + ' validada(s), ' + qtdPend + ' pendente(s) sem nota válida (use Reprocessar com IA) de ' + r.total_abertas + ' item(ns).');
    await carregarRevisao();
    await carregarResumo();
  } catch (err) {
    setMsg($('#revBatchMsg'), 'err', err.message);
  } finally {
    btn.disabled = false;
  }
};

function renderDetalhesEstudante(codigoKey) {
  const box = $('#revLista');
  if (!codigoKey) {
    box.innerHTML = '';
    return;
  }
  const itens = revItensCache.filter((it) => (it.codigo_exibicao || it.codigo_ref) === codigoKey);
  if (!itens.length) {
    box.innerHTML = '';
    return;
  }
  const primeiro = itens[0];
  const cabecalho = '<div class="card" style="background:var(--soft)"><div class="row"><div><strong>Detalhes do estudante:</strong> <span class="mono">' + esc(codigoKey) + '</span>'
    + (primeiro.nome_aluno ? ' · ' + esc(primeiro.nome_aluno) : '')
    + (primeiro.email_aluno ? ' (' + esc(primeiro.email_aluno) + ')' : '')
    + '</div><button id="btnFecharDet" class="sec" type="button">Fechar detalhes</button></div></div>';

  box.innerHTML = cabecalho + itens.map((it) => {
    const base = it.niveis_validados || it.niveis_sugeridos;
    const flags = [];
    if (it.motivo_flag) flags.push('<span class="badge warn">' + esc(it.motivo_flag) + '</span>');
    if (it.contestacao && !it.validado_em) flags.push('<span class="badge err">Contestação aberta</span>');
    if (it.validado_em) flags.push('<span class="badge ok">Validada</span>');
    const anomalias = [];
    if (it.tempo_resposta_seg !== null) anomalias.push(it.tempo_resposta_seg + 's');
    if (it.colou_texto) anomalias.push('colou texto');
    if (it.trocas_aba > 0) anomalias.push(it.trocas_aba + ' trocas de aba');

    return \`<article class="rev-card" data-tid="\${esc(it.tentativa_id)}" data-validada="\${it.validado_em ? '1' : '0'}">
      <div class="row">
        <div>
          <strong>\${esc(it.modulo_id)} · Q\${it.ordem}</strong>
          <span class="muted"> · Turma \${esc(it.turma)} · Cód. <span class="mono">\${esc(it.codigo_exibicao || it.codigo_ref)}</span></span>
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
          <strong>Escolha inicial: \${esc(it.escolha_inicial_rotulo || it.escolha_inicial)} (valor \${it.valor_inicial})</strong><br>
          <span>\${esc(it.justificativa)}</span>
        </div>
        <div class="callout" style="margin:0;border-left-color:var(--navy)">
          <strong>Confronto (\${esc(it.origem_confronto || '—')}):</strong> \${esc(it.confronto)}<br>
          <strong>Escolha final: \${esc(it.escolha_final_rotulo || it.escolha_final)} (valor \${it.valor_final})</strong><br>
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
      <label class="muted">Resposta do docente ao estudante (\${it.contestacao ? 'obrigatória para contestação' : 'opcional'})<br>
        <input type="text" data-resp-doc style="width:100%;margin-top:3px" maxlength="1000" value="\${esc(it.resposta_docente || '')}" placeholder="Ex.: Revisado conforme o critério de dados do caso.">
      </label>
      <label class="muted" style="display:block;margin-top:6px">Observação interna (opcional)<br>
        <input type="text" data-obs style="width:100%;margin-top:3px" maxlength="400" value="\${esc(it.niveis_validados?.observacao || '')}" placeholder="Ex.: Nota interna de auditoria.">
      </label>
      <div class="row" style="margin-top:10px">
        <span class="muted" data-rev-msg></span>
        <div class="row-left">
          <button class="sec" type="button" data-reprocessar>Reprocessar com IA</button>
          \${it.niveis_sugeridos ? '<button class="sec" type="button" data-aprovar>Aprovar sugestão da IA</button>' : ''}
          <button type="button" data-salvar>Salvar validação docente</button>
        </div>
      </div>
    </article>\`;
  }).join('');

  $('#btnFecharDet').onclick = () => {
    revCodigoSelecionado = '';
    renderDetalhesEstudante('');
  };

  box.querySelectorAll('.rev-card').forEach((card) => {
    const tid = card.dataset.tid;
    const msgEl = card.querySelector('[data-rev-msg]');
    const btnRep = card.querySelector('[data-reprocessar]');
    const btnAprovar = card.querySelector('[data-aprovar]');
    const btnSalvar = card.querySelector('[data-salvar]');

    if (btnRep) {
      btnRep.onclick = async () => {
        const jaVal = Boolean(card.dataset.validada === '1');
        if (jaVal && !confirm('Esta tentativa já foi revisada pelo docente. Forçar reprocessamento com IA? A validação atual só será limpa se a IA responder com sucesso.')) {
          return;
        }
        btnRep.disabled = true;
        if (btnAprovar) btnAprovar.disabled = true;
        btnSalvar.disabled = true;
        try {
          const r = await api('/api/admin/excecoes/' + encodeURIComponent(tid) + '/reprocessar', {
            method: 'POST', body: JSON.stringify({ forcar: jaVal }),
          });
          msgEl.textContent = r.status === 'ok' ? ('Reprocessada! Nova nota: ' + r.nota.toFixed(1)) : ('Retorno: ' + (r.erro || r.motivo || r.status));
          msgEl.className = r.status === 'ok' ? 'msg-ok' : 'msg-err';
          setTimeout(() => { carregarRevisao(); carregarResumo(); }, 600);
        } catch (err) {
          msgEl.textContent = err.message; msgEl.className = 'msg-err';
          btnRep.disabled = false;
          if (btnAprovar) btnAprovar.disabled = false;
          btnSalvar.disabled = false;
        }
      };
    }

    if (btnAprovar) {
      btnAprovar.onclick = async () => {
        btnAprovar.disabled = true; btnSalvar.disabled = true;
        try {
          const obs = card.querySelector('[data-obs]').value.trim();
          const resposta_docente = card.querySelector('[data-resp-doc]').value.trim();
          const r = await api('/api/admin/avaliacoes/' + encodeURIComponent(tid) + '/validar', {
            method: 'POST', body: JSON.stringify({ aprovar_sugestao: true, observacao: obs, resposta_docente }),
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
        const resposta_docente = card.querySelector('[data-resp-doc]').value.trim();
        const r = await api('/api/admin/avaliacoes/' + encodeURIComponent(tid) + '/validar', {
          method: 'POST', body: JSON.stringify({ niveis, observacao: obs, resposta_docente }),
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
}

async function carregarRevisao() {
  const tbody = $('#tblRevEstudantes tbody');
  const btnTodas = $('#btnReprocessarTodas');
  const btnVal = $('#btnValidarTodas');
  tbody.innerHTML = '<tr><td colspan="7" class="muted">Carregando estudantes…</td></tr>';
  const q = new URLSearchParams({ filtro: $('#revFiltro').value, page: String(revPage), pageSize: '50' });
  if ($('#revMod').value) q.set('modulo_id', $('#revMod').value);
  if ($('#revTurma').value) q.set('turma', $('#revTurma').value);
  try {
    const d = await api('/api/admin/excecoes?' + q.toString());
    revItensCache = d.itens || [];
    revElegiveisIds = Array.isArray(d.elegiveis_reprocessar_ids) ? d.elegiveis_reprocessar_ids : revItensCache.filter(elegivelReprocessarIA).map((x) => x.tentativa_id);
    revPage = d.page || 1;
    revTotalPages = d.totalPages || 1;
    $('#revPageInfo').textContent = 'Página ' + revPage + ' / ' + revTotalPages + ' (' + (d.total ?? 0) + ' alunos)';
    $('#btnRevPrev').disabled = revPage <= 1;
    $('#btnRevNext').disabled = revPage >= revTotalPages;
    const totalElegiveis = d.elegiveis_reprocessar_total ?? revElegiveisIds.length;
    btnTodas.textContent = 'Reprocessar pendentes com IA (' + totalElegiveis + ')';
    btnTodas.disabled = totalElegiveis === 0;
    const qtdValTodas = d.elegiveis_validar_todas ?? 0;
    btnVal.textContent = 'Validar exceções técnicas (' + qtdValTodas + ')';
    btnVal.disabled = qtdValTodas === 0;

    if (!revItensCache.length) {
      tbody.innerHTML = '<tr><td colspan="7" class="muted">Nenhuma tentativa encontrada neste filtro.</td></tr>';
      revCodigoSelecionado = '';
      renderDetalhesEstudante('');
      return;
    }

    const grupos = new Map();
    for (const it of revItensCache) {
      const cod = it.codigo_exibicao || it.codigo_ref;
      if (!grupos.has(cod)) {
        grupos.set(cod, {
          codigo: cod,
          nome_aluno: it.nome_aluno || '',
          email_aluno: it.email_aluno || '',
          turma: it.turma,
          excecoes: 0,
          contestacoes: 0,
          pendentes: 0,
          elegiveisIA: [],
        });
      }
      const g = grupos.get(cod);
      if (it.flag_revisao || it.situacao === 'sugerida') g.excecoes++;
      if (it.contestacao && !it.validado_em) g.contestacoes++;
      if (!it.validado_em && (it.flag_revisao || it.situacao === 'sugerida' || it.contestacao)) g.pendentes++;
      if (elegivelReprocessarIA(it)) g.elegiveisIA.push(it);
    }

    tbody.innerHTML = [...grupos.values()].map((g) => {
      const ident = [g.nome_aluno, g.email_aluno].filter(Boolean).join(' · ') || '—';
      const statusBadge = g.contestacoes > 0
        ? '<span class="badge err">Contestação aberta</span>'
        : (g.pendentes > 0 ? '<span class="badge warn">Pendente</span>' : '<span class="badge ok">Validada</span>');
      const acaoIA = g.elegiveisIA.length
        ? '<button type="button" class="sec" data-rep-cod="' + esc(g.codigo) + '" style="padding:4px 9px;font-size:.82rem">Reprocessar IA (' + g.elegiveisIA.length + ')</button>'
        : '';
      const acaoEdit = '<button type="button" class="sec" data-edit-cod="' + esc(g.codigo) + '" data-edit-nome="' + esc(g.nome_aluno) + '" data-edit-email="' + esc(g.email_aluno) + '" style="padding:4px 8px;font-size:.8rem;margin-left:4px">Editar</button>';
      const acaoRegen = '<button type="button" class="sec" data-regen-cod="' + esc(g.codigo) + '" data-regen-turma="' + esc(g.turma) + '" style="padding:4px 8px;font-size:.8rem;margin-left:4px">Regenerar código</button>';
      const acaoDel = '<button type="button" class="danger" data-del-cod="' + esc(g.codigo) + '" style="padding:4px 8px;font-size:.8rem;margin-left:4px">Excluir</button>';
      return \`<tr>
        <td><button type="button" class="sec" data-sel-cod="\${esc(g.codigo)}" style="padding:5px 10px;font-size:.84rem"><span class="mono">\${esc(g.codigo)}</span></button></td>
        <td>\${esc(ident)}</td>
        <td>\${esc(g.turma)}</td>
        <td>\${g.excecoes}</td>
        <td>\${g.contestacoes}</td>
        <td>\${statusBadge}</td>
        <td>\${acaoIA}\${acaoEdit}\${acaoRegen}\${acaoDel}</td>
      </tr>\`;
    }).join('');

    tbody.querySelectorAll('[data-edit-cod]').forEach((b) => {
      b.onclick = async () => {
        const cod = b.dataset.editCod;
        const nome = prompt('Novo nome do estudante (' + cod + '):', b.dataset.editNome || '');
        if (nome === null) return;
        const email = prompt('Novo e-mail do estudante (' + cod + '):', b.dataset.editEmail || '');
        if (email === null) return;
        try {
          await api('/api/admin/alunos/' + encodeURIComponent(cod), {
            method: 'PATCH', body: JSON.stringify({ nome_aluno: nome, email_aluno: email }),
          });
          await carregarRevisao();
        } catch (err) { alert(err.message); }
      };
    });

    tbody.querySelectorAll('[data-regen-cod]').forEach((b) => {
      b.onclick = () => regenerarAlunoUI(b.dataset.regenCod, b.dataset.regenTurma);
    });
    tbody.querySelectorAll('[data-del-cod]').forEach((b) => {
      b.onclick = async () => {
        const cod = b.dataset.delCod;
        if (!confirm('Excluir definitivamente o estudante ' + cod + ' e TODAS as suas respostas, avaliações e amostras de calibração? (LGPD art. 18 — ação irreversível)')) return;
        try {
          await api('/api/admin/alunos/' + encodeURIComponent(cod), { method: 'DELETE' });
          await carregarResumo();
          await carregarRevisao();
        } catch (err) { alert(err.message); }
      };
    });

    tbody.querySelectorAll('[data-sel-cod]').forEach((b) => {
      b.onclick = () => {
        revCodigoSelecionado = b.dataset.selCod;
        renderDetalhesEstudante(revCodigoSelecionado);
      };
    });

    tbody.querySelectorAll('[data-rep-cod]').forEach((b) => {
      b.onclick = () => {
        const cod = b.dataset.repCod;
        const g = grupos.get(cod);
        if (!g || !g.elegiveisIA.length) return;
        if (!confirm('Reprocessar ' + g.elegiveisIA.length + ' tentativa(s) de ' + cod + ' individualmente via IA?')) return;
        executarLoteReprocessamentoIA(g.elegiveisIA, cod);
      };
    });

    if (revCodigoSelecionado && grupos.has(revCodigoSelecionado)) {
      renderDetalhesEstudante(revCodigoSelecionado);
    } else {
      revCodigoSelecionado = '';
      renderDetalhesEstudante('');
    }
  } catch (err) {
    tbody.innerHTML = '<tr><td colspan="7" class="msg-err">' + esc(err.message) + '</td></tr>';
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
    const linhas = ['id_publico,codigo,turma,email_classroom,nome_aluno']
      .concat(pares.map((p) => {
        const criado = (r.criados || []).find((c) => c.hash === p.hash);
        return [csvCellLocal(criado?.id_publico || ''), csvCellLocal(p.cod), csvCellLocal(turma), '', ''].join(',');
      }));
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
  const prefixo = ($('#impPrefixo').value.trim().toUpperCase().replace(/[^A-Z0-9]/g, '') || 'PLT');
  const forcar = $('#impForcar').checked;
  const raw = $('#impLista').value.split(/\\r?\\n/).map((s) => s.trim()).filter(Boolean);
  if (!turma || !raw.length) return;
  try {
    const usados = new Set();
    const alunos = [];
    for (const linha of raw) {
      const sep = linha.includes(';') ? ';' : ',';
      const cols = linha.split(sep).map((c) => c.trim());
      let cod = '';
      do {
        cod = prefixo + '-' + blocoAleatorio(4) + '-' + blocoAleatorio(4);
      } while (usados.has(cod));
      usados.add(cod);
      const hash = await sha256HexBrowser(cod.toUpperCase());
      alunos.push({ nome_aluno: cols[0] || '', email_aluno: cols[1] || '', cod, hash });
    }
    const r = await api('/api/admin/codigos', {
      method: 'POST',
      body: JSON.stringify({
        turma,
        alunos: alunos.map((a) => ({ nome_aluno: a.nome_aluno, email_aluno: a.email_aluno, hash: a.hash })),
        forcar,
      }),
    });
    const mapaId = new Map((r.criados || []).map((c) => [c.hash, c.id_publico]));
    const slug = turma.replace(/[^a-zA-Z0-9_-]/g, '_');
    const linhasCsv = ['ID Público,Nome,E-mail,Código de Acesso,Turma']
      .concat(alunos.map((a) => [csvCellLocal(mapaId.get(a.hash) || ''), csvCellLocal(a.nome_aluno), csvCellLocal(a.email_aluno), csvCellLocal(a.cod), csvCellLocal(turma)].join(',')));
    baixarArquivo('codigos-' + slug + '.csv', '\\uFEFF' + linhasCsv.join('\\r\\n'));
    setMsg($('#impMsg'), 'ok', r.novos + ' novos alunos cadastrados. Total turma: ' + r.total_turma + '/' + r.limite_turma + '. CSV de distribuição baixado (guarde em local seguro)!');
    $('#impLista').value = '';
    await carregarResumo();
  } catch (err) {
    setMsg($('#impMsg'), 'err', err.message);
  }
};

$('#expFormato').onchange = () => {
  const f = $('#expFormato').value;
  $('#expMod').disabled = f === 'matriz';
  $('#expEscala').disabled = f !== 'classroom';
};

$('#btnBaixarCsv').onclick = async () => {
  setMsg($('#expMsg'), '', '');
  const formato = $('#expFormato').value;
  const mod = $('#expMod').value;
  const turma = $('#expTurma').value;
  const sep = $('#expSep').value;
  const escala = $('#expEscala').value;
  if (formato === 'modulo' && !mod) {
    setMsg($('#expMsg'), 'err', 'Selecione um módulo.');
    return;
  }
  const q = new URLSearchParams({ formato, sep, escala });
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
    setMsg($('#expMsg'), 'ok', 'Arquivo "' + fname + '" baixado e pronto para uso.');
  } catch (err) {
    setMsg($('#expMsg'), 'err', err.message);
  }
};

async function baixarCalibracaoCsv(tipo) {
  const mod = $('#calMod').value;
  if (!mod) { setMsg($('#calMsg'), 'err', 'Selecione um módulo.'); return; }
  const sep = $('#expSep').value;
  const q = new URLSearchParams({ modulo_id: mod, sep });
  const r = await api('/api/admin/calibracao/' + tipo + '?' + q.toString());
  const blob = await r.blob();
  const disp = r.headers.get('Content-Disposition') || '';
  const m = /filename="([^"]+)"/.exec(disp);
  const fname = m ? m[1] : ('calibracao-' + tipo + '.csv');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = fname;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  setMsg($('#calMsg'), 'ok', 'Arquivo "' + fname + '" baixado.');
}

$('#btnCalGerar').addEventListener('click', async () => {
  const mod = $('#calMod').value;
  if (!mod) { setMsg($('#calMsg'), 'err', 'Selecione um módulo.'); return; }
  setMsg($('#calMsg'), '', '');
  try {
    const r = await api('/api/admin/calibracao/gerar', {
      method: 'POST',
      body: JSON.stringify({ modulo_id: mod, tamanho: 30 }),
    });
    setMsg($('#calMsg'), 'ok', 'Nova amostra gerada: lote ' + r.lote_id + ' (' + r.total + ' resposta(s)). Baixe os dois CSVs separados.');
  } catch (err) {
    setMsg($('#calMsg'), 'err', err.message);
  }
});
$('#btnCalBaixarNovamente').addEventListener('click', async () => {
  try { await baixarCalibracaoCsv('docente'); } catch (err) { setMsg($('#calMsg'), 'err', err.message); }
});
$('#btnCalDocente').addEventListener('click', async () => {
  try { await baixarCalibracaoCsv('docente'); } catch (err) { setMsg($('#calMsg'), 'err', err.message); }
});
$('#btnCalIa').addEventListener('click', async () => {
  try { await baixarCalibracaoCsv('ia'); } catch (err) { setMsg($('#calMsg'), 'err', err.message); }
});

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

// Gerador original (MIT) de QR Code em SVG puro — Byte mode, ECC Nível L, Versões 1 a 6 (até 134 bytes)
const QR_GF_EXP = new Uint8Array(512);
const QR_GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    QR_GF_EXP[i] = x;
    QR_GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) QR_GF_EXP[i] = QR_GF_EXP[i - 255];
})();

function qrGfMul(a, b) {
  return (a === 0 || b === 0) ? 0 : QR_GF_EXP[QR_GF_LOG[a] + QR_GF_LOG[b]];
}

function qrRsGenPoly(deg) {
  let poly = [1];
  for (let i = 0; i < deg; i++) {
    const next = new Array(poly.length + 1).fill(0);
    const factor = QR_GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= qrGfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function qrRsEncode(data, ecLen) {
  const gen = qrRsGenPoly(ecLen);
  const res = new Uint8Array(ecLen);
  for (let i = 0; i < data.length; i++) {
    const coef = data[i] ^ res[0];
    res.copyWithin(0, 1);
    res[ecLen - 1] = 0;
    if (coef !== 0) {
      for (let j = 0; j < ecLen; j++) res[j] ^= qrGfMul(gen[j + 1], coef);
    }
  }
  return res;
}

// [version, dataCodewords, ecPerBlock, numBlocks, alignPositions]
const QR_SPECS_L = [
  null,
  [1, 19, 7, 1, []],
  [2, 34, 10, 1, [6, 18]],
  [3, 55, 15, 1, [6, 22]],
  [4, 80, 20, 1, [6, 26]],
  [5, 108, 26, 1, [6, 30]],
  [6, 136, 18, 2, [6, 34]],
];

function gerarQrSvg(texto) {
  const bytes = new TextEncoder().encode(String(texto));
  let spec = null;
  for (let v = 1; v < QR_SPECS_L.length; v++) {
    if (bytes.length + 2 <= QR_SPECS_L[v][1]) { spec = QR_SPECS_L[v]; break; }
  }
  if (!spec) throw new Error('Texto longo demais para QR Code V1-V6.');
  const [ver, dataCap, ecLen, blocks, align] = spec;
  const size = ver * 4 + 17;

  // Monta bitstream (modo Byte 0100 + tamanho 8 bits + dados + terminador + padding)
  const bits = [];
  const pushBits = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
  pushBits(0b0100, 4);
  pushBits(bytes.length, 8);
  for (const b of bytes) pushBits(b, 8);
  pushBits(0, Math.min(4, dataCap * 8 - bits.length));
  while (bits.length % 8 !== 0) bits.push(0);
  const codewords = [];
  for (let i = 0; i < bits.length; i += 8) {
    let cw = 0;
    for (let j = 0; j < 8; j++) cw = (cw << 1) | bits[i + j];
    codewords.push(cw);
  }
  const padBytes = [0xec, 0x11];
  for (let p = 0; codewords.length < dataCap; p++) codewords.push(padBytes[p % 2]);

  // Divide em blocos e gera ECC
  const dataPerBlock = dataCap / blocks;
  const dataBlocks = [], ecBlocks = [];
  for (let b = 0; b < blocks; b++) {
    const slice = codewords.slice(b * dataPerBlock, (b + 1) * dataPerBlock);
    dataBlocks.push(slice);
    ecBlocks.push(qrRsEncode(slice, ecLen));
  }
  const finalBytes = [];
  for (let i = 0; i < dataPerBlock; i++) for (let b = 0; b < blocks; b++) finalBytes.push(dataBlocks[b][i]);
  for (let i = 0; i < ecLen; i++) for (let b = 0; b < blocks; b++) finalBytes.push(ecBlocks[b][i]);

  // Matriz + padrões funcionais
  const mat = Array.from({ length: size }, () => Array(size).fill(null));
  const reserved = Array.from({ length: size }, () => Array(size).fill(false));
  const setMod = (r, c, v, res = true) => {
    if (r < 0 || c < 0 || r >= size || c >= size) return;
    mat[r][c] = v ? 1 : 0;
    if (res) reserved[r][c] = true;
  };
  const placeFinder = (r0, c0) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const inB = r >= 0 && r <= 6 && c >= 0 && c <= 6;
        const dark = inB && (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
        setMod(r0 + r, c0 + c, dark);
      }
    }
  };
  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);
  for (let i = 8; i < size - 8; i++) {
    setMod(6, i, i % 2 === 0);
    setMod(i, 6, i % 2 === 0);
  }
  setMod(size - 8, 8, true); // dark module
  if (align.length) {
    for (const r of align) {
      for (const c of align) {
        if (reserved[r][c]) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
            setMod(r + dr, c + dc, dark);
          }
        }
      }
    }
  }
  // Reserva formato
  for (let i = 0; i < 9; i++) { reserved[8][i] = true; reserved[i][8] = true; }
  for (let i = 0; i < 8; i++) { reserved[8][size - 1 - i] = true; reserved[size - 1 - i][8] = true; }

  // Preenche bits em ziguezague + máscara 0 ((r+c)%2==0)
  const bitStream = [];
  for (const byte of finalBytes) for (let i = 7; i >= 0; i--) bitStream.push((byte >>> i) & 1);
  let bi = 0;
  let up = true;
  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col--;
    for (let step = 0; step < size; step++) {
      const r = up ? (size - 1 - step) : step;
      for (let dc = 0; dc < 2; dc++) {
        const c = col - dc;
        if (!reserved[r][c]) {
          const bit = bi < bitStream.length ? bitStream[bi++] : 0;
          mat[r][c] = bit ^ (((r + c) % 2 === 0) ? 1 : 0);
        }
      }
    }
    up = !up;
  }

  // Format info para ECC L (01) + máscara 0 (000) com BCH + máscara 101010000010010 -> 0x77c4
  const fmt = 0x77c4;
  for (let i = 0; i < 15; i++) {
    const bit = (fmt >>> i) & 1;
    if (i < 6) mat[i][8] = bit;
    else if (i < 8) mat[i + 1][8] = bit;
    else mat[size - 15 + i][8] = bit;

    if (i < 8) mat[8][size - 1 - i] = bit;
    else if (i < 9) mat[8][15 - i] = bit;
    else mat[8][14 - i] = bit;
  }

  const quiet = 4;
  const dim = size + quiet * 2;
  let path = '';
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (mat[r][c]) path += 'M' + (c + quiet) + ',' + (r + quiet) + 'h1v1h-1z';
    }
  }
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + dim + ' ' + dim + '" shape-rendering="crispEdges"><rect width="' + dim + '" height="' + dim + '" fill="#ffffff"/><path d="' + path + '" fill="#162b22"/></svg>';
}

let qrAtual = { modId: '', url: '', svg: '' };
function abrirQrModal(modId, titulo) {
  const url = window.location.origin + '/?modulo=' + encodeURIComponent(modId);
  const svg = gerarQrSvg(url);
  qrAtual = { modId, url, svg };
  $('#qrTitle').textContent = 'QR Code · ' + titulo;
  $('#qrSvgWrap').innerHTML = svg;
  $('#qrUrlTxt').textContent = url;
  $('#qrMsg').textContent = '';
  $('#qrModal').classList.remove('hide');
}
$('#btnQrFechar').onclick = () => $('#qrModal').classList.add('hide');
$('#qrModal').onclick = (e) => { if (e.target === $('#qrModal')) $('#qrModal').classList.add('hide'); };
$('#btnQrCopiar').onclick = async () => {
  await navigator.clipboard?.writeText(qrAtual.url);
  $('#qrMsg').textContent = 'Link copiado para a área de transferência!';
};
$('#btnQrBaixar').onclick = () => {
  baixarArquivo('qrcode-' + qrAtual.modId + '.svg', qrAtual.svg, 'image/svg+xml;charset=utf-8');
  $('#qrMsg').textContent = 'Arquivo SVG baixado!';
};

function abrirLgpdModal() {
  const lgpd = estado.resumo?.lgpd || {};
  const linha = (nome, val) => '<div class="row" style="padding:5px 0;border-bottom:1px solid var(--bd);text-align:left"><span class="mono">' + esc(nome) + '</span><span>' + (val ? '<span class="badge ok">OK</span>' : '<span class="badge warn">Pendente</span>') + '</span></div>';
  $('#lgpdStatusLista').innerHTML = [
    linha('CONTROLADOR_LGPD', lgpd.controlador),
    linha('CONTATO_LGPD', lgpd.contato),
    linha('BASE_LEGAL_LGPD', lgpd.base_legal),
    linha('FIM_SEMESTRE', lgpd.fim_semestre),
  ].join('');
  const retEl = $('#lgpdRetencaoTxt');
  if (lgpd.retencao_limite) {
    retEl.innerHTML = lgpd.retencao_vencida
      ? '<span class="badge err">Vencida</span> Retenção venceu em ' + new Date(lgpd.retencao_limite).toLocaleDateString('pt-BR') + '. Nenhum dado foi apagado automaticamente; exclua manualmente em <strong>Apagar Respostas</strong>.'
      : '<span class="badge ok">Regular</span> Retenção até ' + new Date(lgpd.retencao_limite).toLocaleDateString('pt-BR') + ' (+12 meses após o fim do semestre).';
  } else {
    retEl.innerHTML = '<span class="muted">Defina a data de fim do semestre abaixo para calcular a retenção (+12 meses).</span>';
  }
  $('#inpFimSemestre').value = lgpd.fim_semestre ? String(lgpd.fim_semestre).slice(0, 10) : '';
  $('#lgpdModalMsg').textContent = '';
  $('#modalLgpdAdmin').classList.remove('hide');
}
$('#btnLgpdBadge').addEventListener('click', abrirLgpdModal);
$('#btnLgpdFechar').addEventListener('click', () => $('#modalLgpdAdmin').classList.add('hide'));
$('#modalLgpdAdmin').addEventListener('click', (e) => { if (e.target === $('#modalLgpdAdmin')) $('#modalLgpdAdmin').classList.add('hide'); });
$('#btnAtalhoSem1').addEventListener('click', () => {
  const y = new Date().getFullYear();
  $('#inpFimSemestre').value = y + '-07-31';
});
$('#btnAtalhoSem2').addEventListener('click', () => {
  const y = new Date().getFullYear();
  $('#inpFimSemestre').value = y + '-12-31';
});
$('#btnSalvarFimSem').addEventListener('click', async () => {
  const data = $('#inpFimSemestre').value.trim();
  const msg = $('#lgpdModalMsg');
  msg.textContent = '';
  if (!data) { msg.className = 'msg-err'; msg.textContent = 'Selecione uma data válida.'; return; }
  try {
    const r = await api('/api/admin/configuracoes/fim-semestre', {
      method: 'PATCH', body: JSON.stringify({ fim_semestre: data }),
    });
    if (estado.resumo) estado.resumo.lgpd = r.lgpd;
    renderLgpdBadge(r.lgpd);
    abrirLgpdModal();
    $('#lgpdModalMsg').className = 'msg-ok';
    $('#lgpdModalMsg').textContent = 'Data salva com sucesso (' + data + ').';
  } catch (err) {
    msg.className = 'msg-err';
    msg.textContent = err.message;
  }
});

let regenCsvAtual = { nome: '', conteudo: '' };
async function regenerarAlunoUI(idPublico, turma) {
  if (!confirm('Regenerar o código de acesso de ' + idPublico + '? As sessões abertas do código antigo serão encerradas.')) return;
  try {
    const novoCodigo = 'PLT-' + blocoAleatorio(8);
    const hashAcesso = await sha256HexBrowser(novoCodigo);
    await api('/api/admin/alunos/' + encodeURIComponent(idPublico) + '/regenerar-codigo', {
      method: 'POST', body: JSON.stringify({ hash_acesso: hashAcesso }),
    });
    regenCsvAtual = {
      nome: 'novo-codigo-' + idPublico + '.csv',
      conteudo: '\\uFEFFID Público,Turma,Novo Código\\r\\n' + [csvCellLocal(idPublico), csvCellLocal(turma), csvCellLocal(novoCodigo)].join(','),
    };
    $('#regenCodConteudo').textContent = idPublico + ' -> ' + novoCodigo;
    $('#modalRegenCod').classList.remove('hide');
  } catch (err) { alert(err.message); }
}

async function regenerarTurmaUI(turma) {
  if (!confirm('Regenerar os códigos de acesso de TODA a turma "' + turma + '"? As sessões abertas serão encerradas.')) return;
  try {
    const { alunos } = await api('/api/admin/turmas/' + encodeURIComponent(turma) + '/alunos');
    if (!alunos.length) { alert('Nenhum estudante encontrado nessa turma.'); return; }
    const pares = [];
    for (const al of alunos) {
      const cod = 'PLT-' + blocoAleatorio(8);
      const h = await sha256HexBrowser(cod);
      pares.push({ id_publico: al.id_publico, nome: al.nome_aluno || '', email: al.email_aluno || '', cod, hash_acesso: h });
    }
    await api('/api/admin/turmas/' + encodeURIComponent(turma) + '/regenerar-codigos', {
      method: 'POST',
      body: JSON.stringify({ alunos: pares.map((p) => ({ id_publico: p.id_publico, hash_acesso: p.hash_acesso })) }),
    });
    const linhas = ['ID Público,Nome,E-mail,Novo Código,Turma']
      .concat(pares.map((p) => [csvCellLocal(p.id_publico), csvCellLocal(p.nome), csvCellLocal(p.email), csvCellLocal(p.cod), csvCellLocal(turma)].join(',')));
    regenCsvAtual = {
      nome: 'novos-codigos-' + turma.replace(/[^a-zA-Z0-9_-]/g, '_') + '.csv',
      conteudo: '\\uFEFF' + linhas.join('\\r\\n'),
    };
    $('#regenCodConteudo').textContent = pares.length + ' código(s) regenerado(s) para "' + turma + '". Baixe o CSV agora.';
    $('#modalRegenCod').classList.remove('hide');
  } catch (err) { alert(err.message); }
}
$('#btnRegenFechar').addEventListener('click', () => {
  $('#modalRegenCod').classList.add('hide');
  $('#regenCodConteudo').textContent = '';
});
$('#btnRegenBaixarCsv').addEventListener('click', () => {
  if (regenCsvAtual.conteudo) baixarArquivo(regenCsvAtual.nome, regenCsvAtual.conteudo, 'text/csv;charset=utf-8');
});

let editModAtual = null;
async function abrirModalEditarTextos(modId) {
  try {
    const d = await api('/api/admin/modulos/' + encodeURIComponent(modId) + '/textos');
    editModAtual = d;
    $('#editTxtTitulo').textContent = 'Editar textos · ' + d.id;
    let html = '<label><strong>Título do módulo</strong><br><input id="etTitulo" type="text" style="width:100%" value="' + esc(d.titulo) + '"></label>';
    for (const q of d.questoes) {
      html += '<div class="card" style="margin:10px 0;padding:12px" data-et-qid="' + esc(q.id) + '">'
        + '<strong>Questão ' + q.ordem + '</strong>'
        + '<label style="display:block;margin-top:6px">Enunciado<textarea class="et-enun" style="width:100%;min-height:60px">' + esc(q.enunciado) + '</textarea></label>'
        + '<label style="display:block;margin-top:6px">Conceitos-chave<input class="et-conc" type="text" style="width:100%" value="' + esc(q.conceitos_chave) + '"></label>'
        + '<label style="display:block;margin-top:6px">Justificativa esperada<textarea class="et-just" style="width:100%;min-height:55px">' + esc(q.justificativa_esperada) + '</textarea></label>';
      for (const [letra, alt] of Object.entries(q.alternativas)) {
        html += '<div style="margin-top:6px;padding-left:8px;border-left:2px solid var(--bd)" data-et-letra="' + esc(letra) + '">'
          + '<small class="muted">Alt. ' + esc(letra) + ' (valor ' + alt.valor + ')</small>'
          + '<input class="et-alt-txt" type="text" style="width:100%;margin-top:2px" value="' + esc(alt.texto) + '">'
          + '<input class="et-alt-conf" type="text" style="width:100%;margin-top:2px" value="' + esc(alt.confronto) + '">'
          + '</div>';
      }
      html += '</div>';
    }
    $('#editTxtBody').innerHTML = html;
    setMsg($('#editTxtMsg'), '', '');
    $('#modalEditarTextos').classList.remove('hide');
  } catch (err) { alert(err.message); }
}
$('#btnEditTxtFechar').addEventListener('click', () => $('#modalEditarTextos').classList.add('hide'));
$('#btnEditTxtSalvar').addEventListener('click', async () => {
  if (!editModAtual) return;
  const payload = {
    titulo: $('#etTitulo').value.trim(),
    questoes: [...$('#editTxtBody').querySelectorAll('[data-et-qid]')].map((el) => {
      const alts = {};
      el.querySelectorAll('[data-et-letra]').forEach((ael) => {
        alts[ael.dataset.etLetra] = {
          texto: ael.querySelector('.et-alt-txt').value.trim(),
          confronto: ael.querySelector('.et-alt-conf').value.trim(),
        };
      });
      return {
        id: el.dataset.etQid,
        enunciado: el.querySelector('.et-enun').value.trim(),
        conceitos_chave: el.querySelector('.et-conc').value.trim(),
        justificativa_esperada: el.querySelector('.et-just').value.trim(),
        alternativas: alts,
      };
    }),
  };
  try {
    await api('/api/admin/modulos/' + encodeURIComponent(editModAtual.id) + '/textos', {
      method: 'PATCH', body: JSON.stringify(payload),
    });
    setMsg($('#editTxtMsg'), 'ok', 'Textos salvos com sucesso.');
    await carregarResumo();
  } catch (err) {
    if (err.message && err.message.includes('referências a letras')) {
      if (confirm(err.message + '\\n\\nDeseja confirmar os avisos e salvar mesmo assim?')) {
        try {
          await api('/api/admin/modulos/' + encodeURIComponent(editModAtual.id) + '/textos', {
            method: 'PATCH', body: JSON.stringify({ ...payload, confirmar_avisos: true }),
          });
          setMsg($('#editTxtMsg'), 'ok', 'Textos salvos com confirmação de avisos.');
          await carregarResumo();
        } catch (err2) { setMsg($('#editTxtMsg'), 'err', err2.message); }
      }
    } else {
      setMsg($('#editTxtMsg'), 'err', err.message);
    }
  }
});

inicializar();
</script>
</body>
</html>`;
