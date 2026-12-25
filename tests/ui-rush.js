// The rush: read the ticket, make it, charge it. Every business, every mode, played for real by tapping what the ticket asks for.
module.exports = ({ test, fixture, assert }) => {
  const expose = p => p.page.route(/\/$/, async r => { const q = await r.fetch(), h = await q.text(), i = h.lastIndexOf('})();'); await r.fulfill({ response: q, body: h.slice(0, i) + 'window.__run=c=>eval(c);' + h.slice(i) }); });
  const save = (mode, type, hr) => { const s = JSON.parse(fixture('live-1-' + mode + '-' + type)); s.t = s.t - s.t % 24 + hr; s.speed = 0; s.queue = []; s.flags.told1 = 1; delete s.shops[0].rushKey; s.played = { rush_pizza: 1, rush_bar: 1, rush_boutique: 1, rush_ecom: 1 }; return s; };
  for (const [mode, type, hr] of [['n', 'bar', 21], ['n', 'pizza', 12], ['n', 'boutique', 12], ['fb', 'bar', 16], ['fb', 'pizza', 18], ['fb', 'boutique', 17], ['br', 'pizza', 18], ['br', 'bar', 22], ['br', 'boutique', 17]]) test('rush: ' + mode + ' ' + type, async p => {
    const missing = []; p.page.on('response', r => { if (r.status() >= 400) missing.push(r.url()); }); await expose(p);
    const run = c => p.page.evaluate(c => window.__run(c), c);
    await p.start({ 'wsm-save-v1': JSON.stringify(save(mode, type, hr)) }); await p.dismiss(); await p.page.click('[data-tab=shop]'); await p.page.click('[data-act=rush]'); const cash = await run('S.cash'), t0 = await run('S.t');
    await p.shot(`rush-how-${mode}-${type}`); assert(await p.page.isVisible('#rCard ol'), 'explains itself the first time'); await p.page.click('#rGo');
    let served = 0, mid = false, ready = false; const seen = new Set();
    for (let i = 0; i < 200 && await run('!!R'); i++) {
      const plan = await run(`(()=>{const k=tkt();if(!k)return null;const l=line();return{id:k.id,who:k.who,done:!l,keys:l?(l.need||l.style.map(g=>R.shelf.find(x=>kindOf(x)===g))):[]}})()`);
      if (!plan) { await p.skip(700); continue; }
      assert(plan.keys.every(Boolean), 'the shelf can make every ticket'); seen.add(plan.id);
      try {
        if (plan.done) { if (mode === 'br') { await p.skip(500); continue; } if (!ready) { ready = true; await p.shot(`rush-ready-${mode}-${type}`); } await p.page.click('#rBake', { timeout: 2000 }); served++; }
        else { for (const k of plan.keys) { await p.page.click(`#rTops [data-top="${k}"]`, { timeout: 2000 }); if (!mid && k === plan.keys[plan.keys.length - 2] && seen.size > 1) { mid = true; await p.shot(`rush-${mode}-${type}`); } } if (mode !== 'br') await p.page.click('#rBake', { timeout: 2000 }); else served++; }
      } catch (e) { if (await run('!!R')) throw e; break; } // the rush ended while tapping
      await p.skip(500);
    }
    await p.page.waitForSelector('#modal.on'); await p.shot(`rush-end-${mode}-${type}`); const txt = await p.page.textContent('#sheet'); assert(/Perfect rush/.test(txt), txt); assert(served >= 4, 'only ' + served + ' tickets');
    assert(await run('S.cash') > cash, 'made money'); assert(await run('S.t') > t0, 'the clock moved'); assert.deepStrictEqual(missing, []);
    assert(!/\p{Extended_Pictographic}/u.test(await p.page.textContent('#rush')), 'emoji in the rush');
  });
  test('rush: every recipe fits the shelf and has art', async p => {
    await expose(p); await p.start({ 'wsm-save-v1': JSON.stringify(save('n', 'bar', 21)) }); const run = c => p.page.evaluate(c => window.__run(c), c);
    const bad = await run(`(()=>{const out=[];for(const [t,M] of [...Object.entries(KIT).filter(x=>x[0]!=='ecom'),...Object.keys(PACKS).map(p=>['ecom',packKit({prod:p})])]){for(const [k,v] of Object.entries(M.items))for(const x of v[1].split(' '))if(!M.ing[x])out.push(k+' needs '+x);for(const k of M.easy)if(!M.items[k])out.push(k);for(const [br,fb] of [[1,0],[0,0],[0,1]])for(let i=0;i<300;i++){const n=tonight(M,br,fb);if(n.menu.length<3||n.shelf.length>(br?8:12))out.push(t+' '+n.menu.length+'/'+n.shelf.length);}}return [...new Set(out)]})()`);
    assert.deepStrictEqual(bad, []);
    const urls = await run(`Object.values(KIT).flatMap(M=>Object.keys(M.ing).map(rart))`); for (const u of urls) assert.strictEqual((await p.page.request.get(new URL(u, p.page.url()).href)).status(), 200, u);
  });
  test('rush: small phone fits, wrong orders sting, quitting early works', async p => {
    await expose(p); await p.start({ 'wsm-save-v1': JSON.stringify(save('fb', 'bar', 21)) }); await p.dismiss(); const run = c => p.page.evaluate(c => window.__run(c), c);
    await p.page.setViewportSize({ width: 375, height: 640 }); await p.page.click('[data-tab=shop]'); await p.page.click('[data-act=rush]'); await p.page.click('#rGo'); await p.skip(1500);
    const wrong = await run(`R.shelf.find(k=>!line().need.includes(k))`); await p.page.click(`#rTops [data-top="${wrong}"]`); await p.page.click('#rBake'); assert.strictEqual(await run('R.wrong'), 1); await p.shot('rush-small');
    assert(await run(`$('rFoot').getBoundingClientRect().bottom<=innerHeight+1&&$('rPie').getBoundingClientRect().height>30&&$('rTops').getBoundingClientRect().bottom<=$('rFoot').getBoundingClientRect().top+1`), 'fits'); await p.page.click('#rQuit'); assert(await p.page.isVisible('#modal.on'));
  });
  test('map: never stretches when the screen size changes after launch', async p => {
    await expose(p); await p.page.setViewportSize({ width: 390, height: 640 }); await p.start({ 'wsm-save-v1': JSON.stringify(save('n', 'bar', 12)) }); const run = c => p.page.evaluate(c => window.__run(c), c);
    // like the Home Screen app: the screen grows, and nobody sends a resize event
    await run(`window.addEventListener('resize',e=>e.stopImmediatePropagation(),true)`); await p.page.setViewportSize({ width: 390, height: 844 }); await p.page.waitForTimeout(300); await p.shot('map-grown');
    const r = await run(`({cw:cv.width,ch:cv.height,w:cv.clientWidth,h:cv.clientHeight})`); assert(Math.abs(r.cw / r.w - r.ch / r.h) < .01, JSON.stringify(r)); assert.strictEqual(r.h, 844);
  });
};
