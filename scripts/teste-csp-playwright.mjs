#!/usr/bin/env node
// Teste em navegador real (Playwright Chromium) para validar CSP com nonce,
// ausência de securitypolicyviolation/pageerror/console.error, PWA e fluxos principais.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

const BASE = process.env.PLATAO_URL || 'http://127.0.0.1:8787';
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || 'teste';

const violacoesCsp = [];
const pageErrors = [];
const consoleErrors = [];

const browser = await chromium.launch({ headless: true });
try {
  const context = await browser.newContext({ acceptDownloads: true });
  const page = await context.newPage();

  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (ev) => {
      window.__cspViolations = window.__cspViolations || [];
      window.__cspViolations.push({
        violatedDirective: ev.violatedDirective,
        effectiveDirective: ev.effectiveDirective,
        blockedURI: ev.blockedURI,
        sourceFile: ev.sourceFile,
        lineNumber: ev.lineNumber,
      });
    });
  });

  page.on('pageerror', (err) => pageErrors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const txt = msg.text();
      // Ignora apenas o 401 inicial esperado quando /admin verifica se há sessão Access antes do login com token
      if (txt.includes('status of 401 (Unauthorized)')) return;
      consoleErrors.push(txt);
    }
  });

  // 1. Verificar cabeçalhos de segurança, manifest e ícones PWA
  const resHome = await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  assert.equal(resHome.status(), 200, 'GET / deve retornar 200');
  const cspHome = resHome.headers()['content-security-policy'] || '';
  assert.ok(/script-src\s+'nonce-[^']+'/.test(cspHome), `CSP deve usar nonce em script-src: ${cspHome}`);
  assert.ok(!/script-src[^;]*'unsafe-inline'/.test(cspHome), 'script-src não deve conter unsafe-inline');
  assert.ok(cspHome.includes("frame-ancestors 'none'"), 'CSP deve conter frame-ancestors none');
  assert.ok(cspHome.includes("base-uri 'none'"), 'CSP deve conter base-uri none');
  assert.ok(cspHome.includes("form-action 'self'"), 'CSP deve conter form-action self');
  assert.equal(resHome.headers()['x-content-type-options'], 'nosniff');
  assert.equal(resHome.headers()['x-frame-options'], 'DENY');
  assert.ok(resHome.headers()['referrer-policy']);
  assert.ok(resHome.headers()['permissions-policy']);

  const resMan = await fetch(`${BASE}/manifest.webmanifest`);
  assert.equal(resMan.status, 200);
  const man = await resMan.json();
  assert.ok(Array.isArray(man.icons) && man.icons.some((i) => i.sizes === '192x192') && man.icons.some((i) => i.sizes === '512x512'));
  assert.equal((await fetch(`${BASE}/icon-192.png`)).status, 200);
  assert.equal((await fetch(`${BASE}/icon-512.png`)).status, 200);

  // 2. Fluxo do estudante: texto curto LGPD + abertura/fechamento do modal
  const txtCheck = await page.textContent('label:has(#aceite)');
  assert.ok(txtCheck && txtCheck.includes('Estou ciente do Aviso de Privacidade (LGPD) sobre o uso de dados.'));
  await page.click('#btnAbrirLgpd');
  await page.waitForSelector('#modalLgpd:not(.hide)');
  const txtModal = await page.textContent('#modalLgpd');
  assert.ok(txtModal.includes('art. 9º') && txtModal.includes('não insira dados pessoais de terceiros'));
  await page.click('#btnFecharLgpd');
  await page.waitForSelector('#modalLgpd.hide', { state: 'attached' });

  const v1 = await page.evaluate(() => window.__cspViolations || []);
  violacoesCsp.push(...v1);

  // 3. Fluxo do docente: /admin, login, badge LGPD + edição de FIM_SEMESTRE, QR Code SVG e download CSV
  const resAdmin = await page.goto(`${BASE}/admin`, { waitUntil: 'networkidle' });
  assert.equal(resAdmin.status(), 200, 'GET /admin deve retornar 200');
  const cspAdmin = resAdmin.headers()['content-security-policy'] || '';
  assert.ok(/script-src\s+'nonce-[^']+'/.test(cspAdmin), `CSP /admin deve usar nonce em script-src: ${cspAdmin}`);
  assert.ok(!/script-src[^;]*'unsafe-inline'/.test(cspAdmin), 'CSP /admin não deve conter unsafe-inline');

  await page.fill('#tokInput', ADMIN_TOKEN);
  await page.click('#fLogin button[type="submit"]');
  await page.waitForSelector('#viewApp:not(.hide)');

  // Badge LGPD no cabeçalho + edição de FIM_SEMESTRE
  await page.waitForSelector('#btnLgpdBadge:not(.hide)');
  await page.click('#btnLgpdBadge');
  await page.waitForSelector('#modalLgpdAdmin:not(.hide)');
  await page.fill('#inpFimSemestre', '2026-12-31');
  await page.click('#btnSalvarFimSem');
  await page.waitForFunction(() => {
    const el = document.querySelector('#lgpdModalMsg');
    return el && el.textContent && el.textContent.includes('Data salva com sucesso');
  });
  await page.click('#btnLgpdFechar');

  // QR Code SVG modal e Edição + salvamento de textos (se houver módulo ativo na tabela)
  const temQr = await page.locator('[data-qr-mod]').count();
  if (temQr > 0) {
    await page.locator('[data-qr-mod]').first().click();
    await page.waitForSelector('#qrModal:not(.hide)');
    const temSvg = await page.locator('#qrSvgWrap svg').count();
    assert.ok(temSvg > 0, 'Modal QR Code deve renderizar SVG puro');
    await page.click('#btnQrFechar');

    await page.locator('[data-edit-txt]').first().click();
    await page.waitForSelector('#modalEditarTextos:not(.hide)');
    const tituloAntes = await page.inputValue('#etTitulo');
    await page.fill('#etTitulo', tituloAntes);
    await page.click('#btnEditTxtSalvar');
    await page.waitForFunction(() => {
      const el = document.querySelector('#editTxtMsg');
      return el && el.textContent && el.textContent.includes('Textos salvos com sucesso');
    });
    await page.click('#btnEditTxtFechar');
    await page.waitForSelector('#modalEditarTextos.hide', { state: 'attached' });
  }

  // Aceita confirm() automaticamente nos fluxos de regeneração de código
  page.on('dialog', async (d) => { await d.accept(); });

  // Regenerar código individual (aba Exceções e Contestações)
  if (process.env.PLATAO_PW_SEEDED === '1') {
    await page.click('button.tab[data-tab="revisao"]');
    await page.waitForSelector('[data-regen-cod]');
    await page.locator('[data-regen-cod]').first().click();
    await page.waitForSelector('#modalRegenCod:not(.hide)');
    await page.click('#btnRegenFechar');
    await page.waitForSelector('#modalRegenCod.hide', { state: 'attached' });

    // Regenerar códigos da turma (aba Turmas e Códigos) — alvo explícito: Turma PW (preserva Turma Arq PW para o teste seguinte)
    await page.click('button.tab[data-tab="codigos"]');
    await page.waitForSelector('#tblTurmas [data-regen-turma="Turma PW"]');
    await page.locator('#tblTurmas [data-regen-turma="Turma PW"]').click();
    await page.waitForSelector('#modalRegenCod:not(.hide)');
    await page.click('#btnRegenFechar');
    await page.waitForSelector('#modalRegenCod.hide', { state: 'attached' });
  }

  // Download de CSV (Google Classroom)
  await page.click('button.tab[data-tab="exportar"]');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.click('#btnBaixarCsv'),
  ]);
  const nomeArq = download.suggestedFilename();
  assert.ok(nomeArq.endsWith('.csv'), `Download esperado .csv, recebido: ${nomeArq}`);

  // Calibração cega no painel: verifica controles presentes e ausência de formato=calibracao
  const optCalCount = await page.locator('#expFormato option[value="calibracao"]').count();
  assert.equal(optCalCount, 0, 'Opção legada formato=calibracao não deve existir');
  assert.equal(await page.locator('#calMod').count(), 1);
  assert.equal(await page.locator('#btnCalGerar').count(), 1);
  assert.equal(await page.locator('#btnCalBaixarNovamente').count(), 1);
  assert.equal(await page.locator('#btnCalDocente').count(), 1);
  assert.equal(await page.locator('#btnCalIa').count(), 1);

  if (process.env.PLATAO_PW_SEEDED === '1') {
    await page.selectOption('#calMod', 'financeira-1');
    await page.click('#btnCalGerar');
    await page.waitForFunction(() => {
      const el = document.querySelector('#calMsg');
      return el && el.textContent && el.textContent.includes('Nova amostra gerada');
    });

    const [dlNovamente] = await Promise.all([
      page.waitForEvent('download'),
      page.click('#btnCalBaixarNovamente'),
    ]);
    assert.ok(dlNovamente.suggestedFilename().includes('calibracao_docente_cega'));

    const [dlDoc] = await Promise.all([
      page.waitForEvent('download'),
      page.click('#btnCalDocente'),
    ]);
    const pathDoc = await dlDoc.path();
    const cabDoc = readFileSync(pathDoc, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/)[0];
    assert.ok(!/\bia_/i.test(cabDoc), `CSV docente não pode conter colunas ia_: ${cabDoc}`);
    assert.ok(!/\bnota\b/i.test(cabDoc), `CSV docente não pode conter coluna nota: ${cabDoc}`);

    const [dlIa] = await Promise.all([
      page.waitForEvent('download'),
      page.click('#btnCalIa'),
    ]);
    const pathIa = await dlIa.path();
    const cabIa = readFileSync(pathIa, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/)[0];
    assert.ok(cabIa.includes('ia_conceitos'), `Chave da IA deve conter ia_conceitos: ${cabIa}`);
  }

  // 4. Fluxo do estudante com módulo arquivado onde participou: clica em "Ver protocolo / resultado" e confirma exibição
  if (process.env.PLATAO_PW_SEEDED === '1') {
    await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
    await page.fill('#codigo', 'ARQ-PW-01');
    await page.check('#aceite');
    await page.click('#fLogin button[type="submit"]');
    await page.waitForSelector('button[data-res="pw-arq"]');
    await page.click('button[data-res="pw-arq"]');
    await page.waitForFunction(() => {
      const txt = document.body.textContent || '';
      return txt.includes('PLT-ARQPW1') && (txt.includes('80') || txt.includes('Nota'));
    });
  }

  // 5. Fluxo de login do estudante com código real se disponível via env
  const codigoTeste = process.env.PLATAO_CODIGO_TESTE;
  if (codigoTeste) {
    await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
    await page.fill('#codigo', codigoTeste);
    await page.check('#aceite');
    await page.click('#fLogin button[type="submit"]');
    await page.waitForSelector('h2:has-text("Módulos")');
  }

  const v2 = await page.evaluate(() => window.__cspViolations || []);
  violacoesCsp.push(...v2);

  assert.equal(violacoesCsp.length, 0, `Violações de CSP detectadas: ${JSON.stringify(violacoesCsp)}`);
  assert.equal(pageErrors.length, 0, `Erros de página detectados: ${JSON.stringify(pageErrors)}`);
  assert.equal(consoleErrors.length, 0, `Erros de console detectados: ${JSON.stringify(consoleErrors)}`);

  console.log('ok    Playwright CSP + PWA + fluxos aluno/docente (0 violações CSP, 0 erros de console/página)');
} finally {
  await browser.close();
}
