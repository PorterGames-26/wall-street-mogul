// Dev tools work on the preview and can't be reached in the live game.
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
module.exports = ({ test, fixture, assert }) => {
  const TYPES = { html: 'text/html', js: 'text/javascript', webp: 'image/webp', png: 'image/png', webmanifest: 'application/json' };
  // serve these files as if they were really at that address
  const as = async (p, host, save) => { const asked = []; await p.page.route(`https://${host}/**`, r => { const u = new URL(r.request().url()).pathname; asked.push(u); const f = path.join(root, u === '/' ? 'index.html' : u); return fs.existsSync(f) ? r.fulfill({ contentType: TYPES[f.split('.').pop()] || 'text/plain', body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: '' }); }); await p.page.addInitScript(s => { localStorage.setItem('wsm-save-v1', s); if (navigator.serviceWorker) navigator.serviceWorker.register = async () => {}; }, save); return asked; };
  const LIVE = ['wall-street-mogul.vercel.app', 'wall-street-mogul-porter-games.vercel.app', 'wall-street-mogul-git-main-porter-games.vercel.app', 'wall-street-mogul-abc123xyz-porter-games.vercel.app', 'wallstreetmogul.com', 'wall-street-mogul-git-update-2-porter-games.vercel.app.evil.com', 'localhost.evil.com'];
  for (const host of LIVE) test('dev tools: unreachable at ' + host, async p => {
    const asked = await as(p, host, fixture('live-2-n-bar'));
    for (const q of ['', '?dev=1&debug=true', '#dev']) { await p.page.goto(`https://${host}/${q}`); await p.ready(); assert.strictEqual(await p.page.evaluate(() => typeof window.__dev), 'undefined', q); assert.strictEqual(await p.page.locator('#devB,#devP').count(), 0); assert(!asked.includes('/dev.js'), 'asked for dev.js'); }
    await p.page.evaluate(() => { localStorage.setItem('dev', '1'); localStorage.setItem('wsm-dev', '1'); }); await p.page.reload(); await p.ready(); assert.strictEqual(await p.page.locator('#devB').count(), 0);
    await p.page.addScriptTag({ url: `https://${host}/dev.js` }); assert.strictEqual(await p.page.locator('#devB').count(), 0, 'even loaded by hand it does nothing');
  });
  for (const f of ['live-2-br-pizza', 'live-2-n-bar', 'live-2-fb-boutique']) test('dev tools: every button works on the preview: ' + f, async p => {
    const host = 'wall-street-mogul-git-update-2-porter-games.vercel.app'; const s = JSON.parse(fixture(f)); s.speed = 0; s.lastReal = Date.now(); s.queue = []; s.diff === 'br' || (s.cash += 2e6, s.L.cap += 2e6, s.m.begin != null && (s.m.cf.fin += 2e6)); await as(p, host, JSON.stringify(s)); await p.page.goto(`https://${host}/`); await p.ready(); await p.page.waitForSelector('#devB', { state: 'attached' }); await p.dismiss();
    const run = c => p.page.evaluate(c => window.__dev(c), c), n = await p.page.evaluate(() => [...document.querySelectorAll('#devP [data-i]')].map(b => b.textContent));
    n.push(n.splice(n.indexOf('Go broke'), 1)[0]);
    for (const name of n) {
      await run("CHASE.stop();GAMES.stop();S.queue=[];S.fell=0;R=null;rushOn=false;$('rush').classList.remove('on');modalQ.length=0;if(modalOpen)doneModal();if(MO.tap)hideTapme()"); if (!await p.page.isVisible('#devP')) await p.page.click('#devB'); if (name === '1 day') await p.shot('dev-' + f);
      const t = await run('S.t'), c = await run('S.cash'); await p.page.locator('#devP [data-i]', { hasText: new RegExp('^' + name.replace(/[+$]/g, '\\$&') + '$') }).click(); const msg = await p.page.textContent('#devM');
      assert(!/Could not|No rush|Open a shop|No card|No space/.test(msg), name + ': ' + msg); if (/^1 (day|week|month|year)$/.test(name)) assert(await run('S.t') > t, name); if (/K$|M$/.test(name)) assert(await run('S.cash') !== c, name);
      if (name === 'Chase') assert(await p.page.isVisible('[data-act=dashGo]')); if (name === 'Rush') assert(await run('!!R'), 'rush'); if (name === 'Interview' && !/No candidates/.test(msg)) assert(await run('!!IV')); if (name === 'Customer drama') assert(await p.page.isVisible('[data-act=dramaPick]'), name);
    }
    assert(await run('S.months.every(m=>Math.abs(m.bs.check)<1&&Math.abs(m.cf.begin+m.cf.net-m.cf.end)<1)'), 'books still balance after all that');
  });
};
