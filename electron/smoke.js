/* Headless smoke test:  npx electron electron/smoke.js
   Loads the real app in Chromium, exercises core features, screenshots, exits 0/1. */
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');

app.disableHardwareAcceleration();

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 1500, height: 950, show: false,
    webPreferences: { contextIsolation: true, nodeIntegration: false },
  });
  const errors = [];
  win.webContents.on('console-message', (_e, level, message) => {
    if (level >= 2) errors.push(message);
  });
  win.webContents.on('did-fail-load', (_e, code, desc) => errors.push('load failed: ' + code + ' ' + desc));

  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await new Promise(r => setTimeout(r, 1200));

  const result = await win.webContents.executeJavaScript(`(async () => {
    const out = { checks: {}, errors: [] };
    const check = (name, cond, extra) => { out.checks[name] = !!cond; if (!cond) out.errors.push(name + (extra ? ': ' + extra : '')); };
    try {
      check('OP loaded', typeof OP !== 'undefined');
      check('15 templates', OP.TEMPLATES.length >= 15, String(OP.TEMPLATES.length));
      check('welcome doc has page(s)', OP.S.doc && OP.S.doc.pages.length >= 1);
      check('DOM pages rendered', document.querySelectorAll('#pages .page').length >= 1);
      check('DOM objects rendered', document.querySelectorAll('#pages .obj').length >= 5, String(document.querySelectorAll('#pages .obj').length));
      check('ribbon tabs present', document.querySelectorAll('.rtab').length >= 10);
      check('backstage exists', !!document.querySelector('#backstage'));
      check('rulers drawn', document.querySelectorAll('#rulerTopCanvas').length === 1);

      /* unsaved-changes guard helper present */
      check('discard guard present', typeof OP.confirmDiscardChanges === 'function');

      /* build a doc with every object type */
      OP.setDocument(OP.newDoc({ title: 'Smoke Test' }));
      const page = OP.S.doc.pages[0];
      page.objects.push(
        OP.newObject('textbox', { x: 1, y: 1, w: 3, h: 1, html: '<p>Hello Publisher</p>' }),
        OP.newObject('shape', { shape: 'star5', x: 4.5, y: 1, w: 1.4, h: 1.4 }),
        OP.newObject('picture', { x: 1, y: 2.4, w: 2.4, h: 1.6, caption: 'A caption' }),
        OP.newObject('wordart', { x: 3.6, y: 2.6, w: 3.4, h: 1, text: 'Smoke Art', style: 'arch' }),
        OP.newObject('chart', { x: 1, y: 4.4, w: 4.4, h: 2.8 }),
        OP.newObject('icon', { clipId: 'heart', x: 5.8, y: 4.6, w: 1, h: 1 }),
        OP.newObject('line', { x: 1, y: 7.6, w: 3, h: 0.04 }),
      );
      const tbl = OP.newObject('table', { x: 1, y: 8, w: 4.5, h: 1.2, rowsN: 3, colsN: 3 });
      tbl.colW = [1.5, 1.5, 1.5]; tbl.rowH = [0.4, 0.4, 0.4];
      page.objects.push(tbl);
      OP.renderAll();
      check('all object types render', document.querySelectorAll('#pages .obj').length >= 8, String(document.querySelectorAll('#pages .obj').length));
      check('chart svg rendered', !!document.querySelector('#pages .obj svg'));
      check('table rendered', document.querySelectorAll('#pages td').length >= 9);

      /* selection + move + undo */
      const first = page.objects[0];
      OP.selectObject(first.id, {});
      check('selection works', OP.getSelectedObjects().length === 1);
      OP.pushHistory();
      first.x += 0.5; OP.renderAll();
      OP.undo();
      check('undo works', Math.abs(OP.S.doc.pages[0].objects[0].x - 1) < 0.01);

      /* text edit */
      OP.enterTextEdit(first.id);
      const ed = document.querySelector('[contenteditable="true"]');
      check('text edit mode', !!ed);
      if (ed) { ed.focus(); document.execCommand('selectAll', false, null); document.execCommand('insertText', false, 'Edited smoke text'); }
      /* let any autosave debounce fire so the save path is exercised too */
      await new Promise(r => setTimeout(r, 350));
      OP.saveEditing();
      check('edit saved to model', OP.htmlToText(OP.S.doc.pages[0].objects[0].html).includes('Edited smoke text'));

      /* two-page view + print styles exist */
      const pagesEl = document.querySelector('#pages');
      check('two-page container present', !!pagesEl);
      check('print stylesheet present', !!document.querySelector('#printStyle'));

      /* linked flow (newsletter) */
      const nl = OP.templateById('newsletter').make();
      OP.setDocument(nl);
      const flows = OP.computeFlows();
      const linked = nl.pages[0].objects.filter(o => o.type === 'textbox' && (o.linkNext || o.linkPrev));
      check('linked boxes flow computed', linked.length >= 2 && linked.every(o => flows.map[o.id] !== undefined));
      const domText = document.body.innerText;
      check('newsletter story visible', domText.includes('Big Story') || domText.includes('Continued'));

      /* calendar */
      const feb = OP.calendarMake(2026, 1);
      const ftbl = feb.pages[0].objects.find(o => o.type === 'table');
      const dayCells = ftbl.cells.flat().filter(c => /^[0-9]+$/.test(OP.htmlToText(c.html).trim())).length;
      check('calendar Feb 2026 = 28 days', dayCells === 28, String(dayCells));

      /* serialize round trip */
      const text = OP.serializeDoc();
      const back = OP.migrateDoc(JSON.parse(text));
      check('serialize round-trip', back.pages.length === feb.pages.length && !!back.pageSetup);

      /* design checker runs */
      OP.setDocument(feb);
      const issues = OP.runDesignChecker();
      check('design checker runs', Array.isArray(issues));

      /* mail merge baked clone */
      OP.setDocument(OP.templateById('businesscard').make());
      OP.S.doc.mailMerge.records = [{ CompanyName: 'SmokeCo' }];
      OP.S.doc.mailMerge.fields = ['CompanyName'];
      const baked = OP.bakedCloneDoc(OP.S.doc.mailMerge.records[0]);
      const bakedText = JSON.stringify(baked);
      check('mail merge replaces fields', bakedText.includes('SmokeCo') && !bakedText.includes('<<CompanyName>>'));

      /* export html builds */
      const html = OP.buildExportHTML();
      check('HTML export builds', html.includes('<!DOCTYPE html>') && html.length > 500);
    } catch (e) {
      out.errors.push('exception: ' + (e && e.stack || e));
    }
    return out;
  })()`);

  let shot = '';
  try {
    const img = await win.webContents.capturePage();
    shot = process.env.SMOKE_SHOT || path.join(os.tmpdir(), 'open-publisher-smoke.png');
    fs.writeFileSync(shot, img.toPNG());
  } catch (e) { errors.push('screenshot failed: ' + e.message); }

  const allErrors = [...errors, ...(result.errors || [])];
  console.log(JSON.stringify({ checks: result.checks, errors: allErrors, screenshot: shot }, null, 2));
  const failed = Object.values(result.checks || {}).some(v => !v) || allErrors.length > 0;
  console.log(failed ? 'SMOKE FAILED' : 'SMOKE PASSED');
  app.exit(failed ? 1 : 0);
}).catch(e => { console.error('SMOKE CRASH', e); app.exit(2); });
