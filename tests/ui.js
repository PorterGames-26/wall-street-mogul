// Phone-size UI check. Run: node tests/ui.js [screenshot folder]   (needs Playwright)
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const { chromium } = require('playwright');
const root = path.join(__dirname, '..'), out = process.argv[2];
const MIME = { html: 'text/html', js: 'text/javascript', png: 'image/png', webmanifest: 'application/json' };
const fixture = n => fs.readFileSync(path.join(__dirname, 'saves', n + '.json'), 'utf8');
const tests = [], test = (n, f) => tests.push([n, f]);
module.exports = { test, fixture };

/* ---- saves ---- */
const K1 = 'wsm-save-v1', K2 = K1 + '-s2', K3 = K1 + '-s3';
test('new player starts in save 1', async p => {
  await p.start({});
  assert(await p.page.isVisible('#setup.on')); assert(!await p.page.isVisible('#suBack'));
  await p.begin(); await p.shot('new-game');
  assert.strictEqual(JSON.parse(await p.get(K1)).v, 1);
});
test('old save upgrades in place with an untouched backup', async p => {
  const raw = fixture('live-1-n-pizza'); await p.start({ [K1]: raw });
  const s = JSON.parse(await p.get(K1)); assert.strictEqual(s.up, 2); assert.strictEqual(s.name, 'Old pizza');
  assert.strictEqual(await p.get('wsm-backup-1-u0'), raw);
});
test('unreadable saves are kept, never overwritten', async p => {
  for (const raw of ['{broken', '{"v":2,"city":{}}', '{"v":1,"city":{"tiles":[]},"shops":[{"id":1}]}']) {
    await p.start({ [K1]: raw }); await p.page.waitForSelector('.slot'); await p.shot('bad-save');
    await p.page.click('[data-act=slotNew][data-n="2"]'); await p.begin(); await p.skip(5500);
    assert.strictEqual(await p.get(K1), raw); assert(await p.get(K2)); await p.page.reload(); await p.ready(); assert.strictEqual(await p.get(K1), raw);
  }
});
test('switching freezes the other save', async p => {
  const now = Date.now(), old = JSON.parse(fixture('live-1-n-bar')); old.lastReal = now - 3600e3;
  const s1 = JSON.parse(fixture('live-1-br-pizza')); s1.lastReal = now;
  await p.start({ [K1]: JSON.stringify(s1), [K2]: JSON.stringify(old) });
  await p.saves(); await p.shot('picker'); await p.page.click('[data-n="2"]'); await p.shot('slot'); await p.page.click('[data-act=slotPlay]');
  assert.strictEqual(await p.page.textContent('#coName'), 'Old bar');
  assert(JSON.parse(await p.get(K2)).t - old.t <= 1, 'time passed in a frozen save');
  const frozen = await p.get(K1); await p.skip(6000); assert.strictEqual(await p.get(K1), frozen);
  // closing the app still catches up the save you were in, and only that one
  await p.page.evaluate(k => { const s = JSON.parse(localStorage.getItem(k)); s.queue = []; s.lastReal = Date.now() - 3600e3; Storage.prototype.setItem = () => {}; window.__s = JSON.stringify(s); }, K2);
  const s2 = await p.page.evaluate(() => window.__s); await p.start({ [K1]: frozen, [K2]: s2, 'wsm-active': '2' });
  assert(JSON.parse(await p.get(K2)).t > JSON.parse(s2).t + 24); assert.strictEqual(await p.get(K1), frozen);
});
test('delete needs pick, delete, confirm, and only hits that save', async p => {
  await p.start({ [K1]: fixture('live-1-n-pizza'), [K2]: fixture('live-1-fb-bar') });
  await p.saves(); await p.page.click('[data-n="2"]'); await p.page.click('[data-act=slotDel]'); assert(await p.get(K2)); await p.shot('delete');
  await p.page.click('[data-act=slotDelDo]'); assert.strictEqual(await p.get(K2), null); assert(await p.get(K1));
  await p.page.click('[data-act=slot][data-n="1"]'); await p.page.click('[data-act=slotDel]'); await p.page.click('[data-act=slotDelDo]');
  assert(await p.page.isVisible('#setup.on')); await p.skip(5500); assert.strictEqual(await p.get(K1), null, 'deleted save came back');
});
test('three full saves: no room, and the way back works', async p => {
  await p.start({ [K1]: fixture('live-1-n-pizza'), [K2]: fixture('live-1-fb-bar') });
  await p.saves(); await p.page.click('[data-act=slotNew]'); await p.shot('setup-back'); await p.page.click('#suBack'); assert(await p.page.isVisible('.slot.on'));
  await p.page.click('[data-act=slotNew]'); await p.begin(); assert(await p.get(K3)); assert.strictEqual(await p.get('wsm-active'), '3');
  await p.page.click('#sheet [data-act=ok]'); await p.saves(); assert.strictEqual(await p.page.locator('[data-act=slotNew]').count(), 0); await p.shot('full');
});

if (require.main === module) (async () => {
  for (const f of fs.readdirSync(__dirname).filter(f => /^ui-.*\.js$/.test(f)).sort()) require('./' + f)({ test, fixture, assert });
  const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[f.split('.').pop()] || 'text/plain' }); r.end(d); }); }).listen(0);
  const url = `http://localhost:${srv.address().port}/`, br = await chromium.launch(); let bad = 0;
  if (out) fs.mkdirSync(out, { recursive: true });
  const [sh, of] = (process.env.SHARD || '0/1').split('/').map(Number); // SHARD=0/3, 1/3, 2/3 split the suite so parts can run side by side
  const todo = tests.filter(t => !process.env.ONLY || t[0].includes(process.env.ONLY)).filter((t, i) => i % of === sh);
  const one = async ([name, fn]) => {
    const cx = await br.newContext({ viewport: { width: 420, height: 860 } }), page = await cx.newPage(), errs = []; await page.clock.install(); if (!name.startsWith('dev tools')) await page.route(/\/dev\.js$/, r => r.fulfill({ contentType: 'text/javascript', body: '' })); // tests see what players see
    page.setDefaultTimeout(8000); page.on('pageerror', e => errs.push(e.message));
    const p = { page, url, skip: ms => page.clock.runFor(ms), // jump ahead without waiting in real time
      ready: () => page.waitForFunction(() => document.getElementById('load').style.display === 'none'),
      get: k => page.evaluate(k => localStorage.getItem(k), k),
      start: async o => { await page.goto(url + 'manifest.webmanifest'); await page.evaluate(o => { localStorage.clear(); for (const k in o) localStorage.setItem(k, o[k]); }, o); await page.goto(url); await p.ready(); },
      dismiss: async () => { for (let i = 0; i < 12 && await page.isVisible('#modal.on'); i++) { const b = page.locator('#sheet [data-act=ok], #sheet [data-act=evPick], #sheet [data-act=newsOk]').last(); if (!await b.count()) break; await b.click(); } },
      begin: async () => { await page.click('#suNext'); await page.click('#suNext'); await page.click('#suGo'); await page.click('#mkDone'); if (await page.isVisible('#feedSkip')) await page.click('#feedSkip'); },
      saves: async () => { await p.dismiss(); await page.click('[data-tab=office]'); await page.click('[data-act=settings]'); await page.click('[data-act=saves]'); },
      shot: async n => { if (out) { await page.waitForTimeout(350); await page.screenshot({ path: path.join(out, n + '.png') }); } } };
    try { await fn(p); if (errs.length) throw new Error('page errors: ' + errs.join(' | ')); console.log('ok   ' + name); }
    catch (e) { bad++; console.log('FAIL ' + name + '\n     ' + e.message.split('\n').slice(0, 6).join('\n     ')); if (out) await page.screenshot({ path: path.join(out, 'FAIL-' + name.replace(/\W+/g, '-') + '.png') }).catch(() => {}); }
    await cx.close();
  };
  // each check has its own browser storage, so a few can run side by side
  await Promise.all([0, 1, 2, 3].map(async () => { while (todo.length) await one(todo.shift()); }));
  await br.close(); srv.close(); if (bad) process.exit(1); console.log('UI checks pass.');
})();
