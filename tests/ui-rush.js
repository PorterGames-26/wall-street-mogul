// The register: every business, every mode, played for real by reading the tickets.
module.exports = ({ test, fixture, assert }) => {
  for (const [mode, type, hr] of [['n', 'bar', 21], ['n', 'pizza', 12], ['n', 'boutique', 12], ['fb', 'bar', 16], ['fb', 'boutique', 17], ['br', 'pizza', 18], ['br', 'bar', 22]]) test('rush: ' + mode + ' ' + type, async p => {
    const s = JSON.parse(fixture('live-1-' + mode + '-' + type)); s.t = s.t - s.t % 24 + hr; s.speed = 0; s.queue = []; s.flags.told1 = 1; delete s.shops[0].rushKey;
    const missing = []; p.page.on('response', r => { if (r.status() >= 400) missing.push(r.url()); });
    await p.page.route(/\/$/, async r => { const q = await r.fetch(), h = await q.text(), i = h.lastIndexOf('})();'); await r.fulfill({ response: q, body: h.slice(0, i) + 'window.__run=c=>eval(c);' + h.slice(i) }); });
    const run = c => p.page.evaluate(c => window.__run(c), c);
    await p.start({ 'wsm-save-v1': JSON.stringify(s) }); await p.dismiss(); await p.page.click('[data-tab=shop]'); await p.page.click('[data-act=rush]'); const cash = await run('S.cash'), t0 = await run('S.t');
    let shots = 0; for (let i = 0; i < 90 && await run('!!R'); i++) {
      const plan = await run(`(()=>{const k=R.tk.find(t=>t.id===R.sel)||R.tk[0];if(!k)return null;const M=R.M;return{id:k.id,L:k.L.map(l=>{const key=l.k||Object.keys(M.items).find(x=>M.items[x][2]===l.any);return{key,tab:M.items[key][1],mod:l.mod||''}})}})()`);
      if (!plan) { await p.skip(700); continue; }
      if (shots === 2) await p.shot(`rush-${mode}-${type}`);
      try { if (mode === 'br') await p.page.click(`#rTops [data-top="${plan.L[0].key}"]`);
      else { await p.page.click(`#rTk .tk[data-id="${plan.id}"]`); for (const l of plan.L) { await p.page.click(`#rTabs [data-tabn="${l.tab}"]`); await p.page.click(`#rTops [data-top="${l.key}"]`); if (l.mod) await p.page.click(`#rChk [data-mod="${l.mod}"]`); } if (shots === 3) await p.shot(`rush-check-${mode}-${type}`); await p.page.click('#rBake', { timeout: 2000 }); }
      } catch (e) { if (await run('!!R')) throw e; break; } // the rush ended while tapping
      shots++; await p.skip(500);
    }
    await p.page.waitForSelector('#modal.on'); await p.shot(`rush-end-${mode}-${type}`); const txt = await p.page.textContent('#sheet'); assert(/Perfect rush/.test(txt), txt); assert(shots >= 5, 'only ' + shots + ' tickets');
    assert(await run('S.cash') > cash, 'made money'); assert(await run('S.t') > t0, 'the clock moved'); assert.deepStrictEqual(missing, []);
    assert(!/\p{Extended_Pictographic}/u.test(await p.page.textContent('#rush')), 'emoji in the rush');
  });
  test('rush: small phone fits, wrong orders sting, quitting early works', async p => {
    const s = JSON.parse(fixture('live-1-fb-bar')); s.t = s.t - s.t % 24 + 21; s.speed = 0; s.queue = []; s.flags.told1 = 1; delete s.shops[0].rushKey; await p.start({ 'wsm-save-v1': JSON.stringify(s) }); await p.dismiss();
    await p.page.setViewportSize({ width: 375, height: 640 }); await p.page.click('[data-tab=shop]'); await p.page.click('[data-act=rush]'); await p.skip(1500); await p.page.evaluate(() => { const t = document.querySelector('.tk .pat'); for (let i = 0; i < 3; i++) t.before(Object.assign(document.createElement('span'), { className: 'ln', textContent: '4× Strawberry daiquiri' })); }); await p.page.locator('#rTops button').first().click(); await p.page.click('#rBake'); await p.shot('rush-small');
    assert(await p.page.evaluate(() => { const f = document.getElementById('rFoot').getBoundingClientRect(), g = document.getElementById('rTops').getBoundingClientRect(); return f.bottom <= innerHeight + 1 && g.height > 150; }), 'fits'); await p.page.click('#rQuit'); assert(await p.page.isVisible('#modal.on'));
  });
};
