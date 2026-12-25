var LETRAS = ['A', 'B', 'C', 'D'];

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Tutor')
    .addItem('Criar modelo', 'criarModelo')
    .addItem('Publicar módulo', 'publicarModulo').addToUi();
}

function cabecalho_() {
  var c = ['modulo', 'id', 'enunciado'];
  LETRAS.forEach(function (l) { c.push('alt_' + l, 'valor_' + l, 'confronto_' + l); });
  return c.concat(['conceitos_chave', 'justificativa_esperada']);
}

function criarModelo() {
  criarAba_('modulos', ['id', 'titulo', 'abre_em', 'fecha_em', 'duracao_min'],
    ['financeira-1', 'Decisões de investimento', '', '', 50]);
  criarAba_('questoes', cabecalho_(), ['financeira-1', 'q1',
    'Projetos excludentes, de mesmo investimento. X: VPL de R$ 80 mil, payback de 4 anos. Y: VPL de R$ 55 mil, payback de 1,5 ano. A empresa tem crédito limitado e precisa recompor o caixa em 2 anos.',
    'Aprovar X, pelo maior VPL', 50, 'Como a empresa atenderá à necessidade de caixa em 2 anos?',
    'Aprovar Y, pela restrição de liquidez', 100, 'Que valor deixa de ser criado com Y, e o que justifica essa renúncia?',
    'Adiar ambos e preservar o caixa', 0, 'Qual é o custo de recusar projetos com VPL positivo?',
    'Aprovar X com crédito de curto prazo', 0, 'Que premissa sobre o acesso a crédito sustenta essa decisão?',
    'VPL, payback, liquidez, restrição de crédito, custo de oportunidade',
    'Relacionar VPL, payback e restrição de liquidez, com os dados do caso.']);
}

function criarAba_(nome, cab, exemplo) {
  var ss = SpreadsheetApp.getActive();
  if (ss.getSheetByName(nome)) return; // não sobrescreve
  var aba = ss.insertSheet(nome);
  aba.getRange(1, 1, 2, cab.length).setValues([cab, exemplo]);
  aba.setFrozenRows(1);
}

function linhas_(nome) {
  var aba = SpreadsheetApp.getActive().getSheetByName(nome);
  if (!aba) throw new Error('Aba "' + nome + '" não encontrada.');
  var dados = aba.getDataRange().getValues();
  if (!dados.length) return [];
  var cab = dados.shift().map(function (c) { return String(c).trim(); });
  return dados
    .filter(function (l) { return l.some(function (v) { return String(v).trim() !== ''; }); })
    .map(function (l) {
      var o = {};
      cab.forEach(function (c, i) { o[c] = l[i]; });
      return o;
    });
}

// Converte número mesmo quando a célula da planilha está formatada como texto ("100").
function numero_(v) {
  if (v === '' || v === null || v === undefined) return null;
  if (typeof v === 'number') return isNaN(v) ? null : v;
  var limpo = String(v).trim();
  if (limpo === '') return null;
  var n = Number(limpo);
  return isNaN(n) ? null : n;
}

// Data sem horário no fechamento vale até 23:59:59 no fuso local, evitando deslocamento UTC.
function data_(v, fimDoDia) {
  if (v === '' || v === null || v === undefined) return null;
  var d;
  if (typeof v === 'string') {
    var s = v.trim();
    if (!s) return null;
    var isoData = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
    if (isoData) {
      d = new Date(
        Number(isoData[1]), Number(isoData[2]) - 1, Number(isoData[3]),
        fimDoDia ? 23 : 0, fimDoDia ? 59 : 0, fimDoDia ? 59 : 0
      );
      return d.toISOString();
    }
    var brData = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s);
    if (brData) {
      d = new Date(
        Number(brData[3]), Number(brData[2]) - 1, Number(brData[1]),
        fimDoDia ? 23 : 0, fimDoDia ? 59 : 0, fimDoDia ? 59 : 0
      );
      return d.toISOString();
    }
    d = new Date(s);
  } else {
    d = new Date(v);
  }
  if (isNaN(d.getTime())) throw new Error('Data inválida: ' + v);
  if (fimDoDia && d.getHours() === 0 && d.getMinutes() === 0 && d.getSeconds() === 0) {
    d.setHours(23, 59, 59, 0);
  }
  return d.toISOString();
}

function faltantes_(linhas, colunas) {
  return colunas.filter(function (c) { return !linhas.length || !(c in linhas[0]); });
}

function publicarModulo() {
  var ui = SpreadsheetApp.getUi();
  var r = ui.prompt('Publicar módulo', 'Id do módulo:', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  var id = r.getResponseText().trim();
  var modulos = linhas_('modulos'), todas = linhas_('questoes');
  // Exige no mínimo alternativas A e B (C e D são opcionais por questão)
  var obrigQuestoes = [
    'modulo', 'id', 'enunciado',
    'alt_A', 'valor_A', 'confronto_A',
    'alt_B', 'valor_B', 'confronto_B',
    'justificativa_esperada'
  ];
  var falta = faltantes_(modulos, ['id', 'titulo', 'abre_em', 'fecha_em']).concat(faltantes_(todas, obrigQuestoes));
  if (falta.length) return ui.alert('Colunas ausentes ou aba vazia: ' + falta.join(', '));
  var m = modulos.filter(function (x) { return String(x.id).trim() === id; })[0];
  if (!m) return ui.alert('Módulo não encontrado na aba "modulos".');
  var questoes = todas
    .filter(function (x) { return String(x.modulo).trim() === id; })
    .map(function (x) {
      var alt = {};
      LETRAS.forEach(function (l) {
        var txt = x['alt_' + l] !== undefined && x['alt_' + l] !== null ? String(x['alt_' + l]).trim() : '';
        var val = numero_(x['valor_' + l]);
        var conf = x['confronto_' + l] !== undefined && x['confronto_' + l] !== null ? String(x['confronto_' + l]).trim() : '';
        // Se toda a alternativa estiver vazia (ex.: questão com 2 ou 3 opções), omite a letra
        if (txt === '' && val === null && conf === '') return;
        alt[l] = { texto: txt, valor: val, confronto: conf };
      });
      return {
        id: String(x.id).trim(),
        enunciado: String(x.enunciado),
        conceitos_chave: x.conceitos_chave !== undefined ? String(x.conceitos_chave).trim() : '',
        justificativa_esperada: String(x.justificativa_esperada),
        alternativas: alt
      };
    });
  var props = PropertiesService.getScriptProperties();
  var url = props.getProperty('TUTOR_URL'), token = props.getProperty('TUTOR_TOKEN');
  if (!url || !token) return ui.alert('Defina TUTOR_URL e TUTOR_TOKEN nas propriedades do script.');
  var abre, fecha;
  try { abre = data_(m.abre_em, false); fecha = data_(m.fecha_em, true); }
  catch (e) { return ui.alert(e.message); }
  if (!fecha) return ui.alert('A coluna fecha_em é obrigatória para publicar o módulo.');
  var duracao = numero_(m.duracao_min);
  var payloadObj = {
    modulo: {
      id: id,
      titulo: String(m.titulo),
      abre_em: abre,
      fecha_em: fecha,
      duracao_min: duracao === null ? 50 : duracao
    },
    questoes: questoes
  };
  var res = UrlFetchApp.fetch(url.replace(/\/$/, '') + '/api/publicar', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + token },
    payload: JSON.stringify(payloadObj)
  });
  var code = res.getResponseCode();
  var corpo = res.getContentText();
  if (code === 409) {
    try {
      var info = JSON.parse(corpo);
      if (info && info.requer_confirmacao && info.avisos && info.avisos.length) {
        var resp = ui.alert(
          'Avisos de referência a letras (A–D)',
          'As alternativas são embaralhadas por estudante. Os trechos abaixo citam letras fixas:\n\n• ' + info.avisos.join('\n• ') + '\n\nDeseja publicar mesmo assim?',
          ui.ButtonSet.YES_NO
        );
        if (resp !== ui.Button.YES) return;
        payloadObj.confirmar_avisos = true;
        res = UrlFetchApp.fetch(url.replace(/\/$/, '') + '/api/publicar', {
          method: 'post', contentType: 'application/json', muteHttpExceptions: true,
          headers: { Authorization: 'Bearer ' + token },
          payload: JSON.stringify(payloadObj)
        });
        code = res.getResponseCode();
        corpo = res.getContentText();
      }
    } catch (e) { /* segue para alerta padrão */ }
  }
  if (code === 201) ui.alert('Publicado: versão ' + JSON.parse(corpo).versao + '.');
  else ui.alert('Não publicado (' + code + '): ' + corpo);
}
