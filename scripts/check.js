/* Static checks (no browser needed): syntax, template generation, catalogues. Run: npm run check */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.join(__dirname, '..');
let failures = 0;
const fail = (m) => { console.log('FAIL', m); failures++; };
const ok = (m) => console.log('ok  ', m);

for (const f of ['js/utils.js', 'js/model.js', 'js/templates.js', 'js/render.js', 'js/interactions.js', 'js/dialogs.js', 'js/io.js', 'js/ribbon.js', 'js/main.js', 'electron/main.js', 'electron/preload.js']) {
  try { execFileSync(process.execPath, ['--check', path.join(root, f)]); ok('syntax ' + f); }
  catch (e) { fail('syntax ' + f + ': ' + e.stdout + e.stderr); }
}

global.window = global;
global.document = {
  createElement: () => ({
    set innerHTML(v) { this._h = v; },
    get innerHTML() { return this._h || ''; },
    get textContent() { return (this._h || '').replace(/<[^>]+>/g, ''); },
  }),
};
for (const f of ['js/utils.js', 'js/model.js', 'js/templates.js']) {
  (0, eval)(fs.readFileSync(path.join(root, f), 'utf8'));
}
const OP = global.OP;

if (!OP || !OP.TEMPLATES) fail('OP.TEMPLATES missing');
else {
  ok('templates: ' + OP.TEMPLATES.length);
  if (OP.TEMPLATES.length < 12) fail('expected at least 12 templates');
  for (const t of OP.TEMPLATES) {
    try {
      const d = t.make();
      const ids = new Set();
      let bad = false;
      d.pages.forEach(p => p.objects.forEach(o => {
        if (ids.has(o.id)) bad = true;
        ids.add(o.id);
        if (!isFinite(o.x + o.y + o.w + o.h) || o.w <= 0 || o.h <= 0) bad = true;
      }));
      if (bad) fail('template ' + t.id + ' produced duplicate/invalid objects');
      JSON.stringify(d);
    } catch (e) { fail('template ' + t.id + ': ' + e.message); }
  }
  ok('all templates generate valid documents');
  const feb = OP.calendarMake(2026, 1);
  const tbl = feb.pages[0].objects.find(o => o.type === 'table');
  const days = tbl.cells.flat().filter(c => /^[0-9]+$/.test(OP.htmlToText(c.html).trim())).length;
  if (days !== 28) fail('Feb 2026 calendar days = ' + days + ' (expected 28)'); else ok('calendar Feb 2026 = 28 days');
  if (OP.SHAPES.length < 30) fail('shape catalogue too small: ' + OP.SHAPES.length); else ok('shapes: ' + OP.SHAPES.length);
  if (OP.CLIPART.length < 20) fail('clip art too small: ' + OP.CLIPART.length); else ok('clip art: ' + OP.CLIPART.length);
  if (Object.keys(OP.COLOR_SCHEMES).length < 15) fail('colour schemes too few'); else ok('colour schemes: ' + Object.keys(OP.COLOR_SCHEMES).length);
  if (OP.PAGE_SIZES.length < 12) fail('page sizes too few'); else ok('page sizes: ' + OP.PAGE_SIZES.length);
}

console.log(failures ? ('\n' + failures + ' FAILURE(S)') : '\nALL CHECKS PASSED');
process.exit(failures ? 1 : 0);
