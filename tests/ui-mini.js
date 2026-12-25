// The character maker, the welcome-back flow, backup codes and feedback.
module.exports = ({ test, fixture, assert }) => {
  const K = 'wsm-save-v1', old = f => { const s = JSON.parse(fixture(f)); s.speed = 0; s.queue = []; return JSON.stringify(s); }, drawn = p => p.page.waitForFunction(() => document.querySelector('#mkS canvas') && [...document.querySelectorAll('#mkO .th')].every(t => t.firstChild), null, { timeout: 20000 });
  test('returning friend: Girl you look a mess, makeover, recap', async p => {
    const missing = []; p.page.on('response', r => { if (r.status() >= 400) missing.push(r.url()); });
    await p.start({ [K]: old('live-1-n-pizza') }); assert(/new legislation got passed/.test(await p.page.textContent('#sheet'))); await p.page.click('#sheet [data-act=newsOk]'); assert(/You look a mess/.test(await p.page.textContent('#sheet'))); await p.shot('back-1'); await p.page.click('[data-act=upFix]'); await drawn(p); await p.shot('mini-body');
    for (const [t, k] of [['hair', 'bigcurl'], ['fit', 'suit'], ['acc', 'hoops']]) { await p.page.click(`[data-act=mkTab][data-k=${t}]`); await p.page.click(`[data-act=mkPick][data-k=${k}]`); await drawn(p); await p.page.waitForTimeout(300); await p.shot('mini-' + t); }
    await p.page.click('[data-act=mkPick][data-k=cateye]'); await p.page.click('[data-act=mkTab][data-k=body]'); await p.page.click('[data-act=mkPick][data-k=plus]'); await p.page.click('[data-act=mkCol][data-i="5"]'); await drawn(p); await p.shot('mini-done');
    await p.page.click('#mkDone'); assert(/the tea on Update 1/.test(await p.page.textContent('#sheet'))); await p.shot('back-2'); await p.page.click('#sheet [data-act=ok]'); await p.page.waitForSelector('.logo img'); await p.shot('mini-map');
    const s = JSON.parse(await p.get(K)); assert.strictEqual(s.mini.body, 'plus'); assert.deepStrictEqual(s.mini.acc, ['hoops', 'cateye']); assert.deepStrictEqual(missing, []);
    await p.page.reload(); await p.ready(); assert(!(await p.page.isVisible('#modal.on')), 'only once'); await p.page.waitForSelector('.logo img');
  });
  test('every part of the mini exists', async p => {
    await p.start({ [K]: old('live-1-br-bar') }); const bad = await p.page.evaluate(async () => { const M = MINI, b = { skin: 3, hair: 'fade', hc: 2, body: 'avg', fit: 'tee', fc: 2, acc: [] }, L = [], bad = [];
      for (const k in M.HAIR) L.push({ ...b, hair: k }); for (const f in M.FIT) for (const k in M.BODY) L.push({ ...b, fit: f, body: k }); for (const k in M.ACC) L.push({ ...b, acc: [k] });
      for (const m of L) try { if (!M.ok(m)) throw 0; await M.draw(m, { scale: .3 }); } catch (e) { bad.push(M.key(m) + ' ' + e); } return bad; }); assert.deepStrictEqual(bad, []);
  });
  test('backup code brings a save back, and never replaces one', async p => {
    await p.start({ [K]: old('live-1-fb-bar') }); await p.dismiss(); await p.page.click('[data-tab=office]'); await p.page.click('[data-act=settings]'); await p.shot('settings'); await p.page.click('[data-act=code]'); await p.page.waitForFunction(() => /^WSM/.test(document.getElementById('codeT').value)); const code = await p.page.inputValue('#codeT'); await p.shot('code');
    await p.start({}); await p.page.click('#suCode'); assert(/isn’t here/.test(await p.page.textContent('#sheet'))); await p.shot('find'); await p.page.click('[data-act=codeIn]'); await p.page.fill('#codeIn', code.slice(0, 900)); await p.page.click('[data-act=codeDo]'); await p.page.waitForFunction(() => /damaged/.test(document.getElementById('sheet').textContent)); assert.strictEqual(await p.get(K), null);
    await p.page.fill('#codeIn', code); await p.page.click('[data-act=codeDo]'); await p.page.waitForFunction(() => document.getElementById('coName').textContent === 'Old bar'); assert(await p.get(K));
    const before = await p.get(K); await p.dismiss(); await p.saves(); await p.page.click('[data-act=codeIn]'); await p.page.fill('#codeIn', code); await p.page.click('[data-act=codeDo]'); await p.page.waitForFunction(() => localStorage.getItem('wsm-active') === '2'); assert.strictEqual(JSON.parse(await p.get(K)).t, JSON.parse(before).t);
  });
  test('feedback writes itself up', async p => {
    await p.start({ [K]: old('live-1-n-bar') }); await p.dismiss(); await p.page.evaluate(() => { navigator.share = d => { window.__fb = d.text; return Promise.resolve(); }; }); await p.page.click('[data-tab=office]'); await p.page.click('[data-act=settings]'); await p.page.click('[data-act=fb]'); await p.page.fill('#fbT', 'love it'); await p.shot('feedback'); await p.page.click('[data-act=fbGo]');
    const t = await p.page.evaluate(() => window.__fb); assert(/love it/.test(t) && /Normal/.test(t) && /day \d+/.test(t) && /\$/.test(t));
  });
  test('a new Home Screen icon explains the empty game and takes a save code', async p => {
    await p.start({ [K]: old('live-1-n-pizza') }); await p.dismiss(); await p.page.click('[data-tab=office]'); await p.page.click('[data-act=settings]'); await p.page.click('[data-act=home]'); await p.shot('home-copy'); assert(await p.page.isVisible('[data-act=codeQuick]')); await p.dismiss();
    await p.page.click('[data-act=settings]'); await p.page.click('[data-act=code]'); await p.page.waitForFunction(() => /^WSM/.test(document.getElementById('codeT').value)); const code = await p.page.inputValue('#codeT');
    await p.page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { get: () => true })); await p.start({}); assert(/isn’t here/.test(await p.page.textContent('#sheet'))); await p.shot('find-app');
    await p.page.click('[data-act=codeIn]'); await p.page.fill('#codeIn', code); await p.page.click('[data-act=codeDo]'); await p.page.waitForFunction(() => document.getElementById('coName').textContent === 'Old pizza'); assert(await p.get(K));
  });
};
