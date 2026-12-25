// Dine and dash: the pop-up, the chase, and both endings, in every mode and business.
module.exports = ({ test, fixture, assert }) => {
  for (const [mode, type, end] of [['n', 'bar', 'won'], ['fb', 'boutique', 'won'], ['br', 'pizza', 'won'], ['n', 'pizza', 'lost'], ['n', 'boutique', 'skip']]) test(`chase: ${mode} ${type} ${end}`, async p => {
    const errs = [], missing = []; p.page.on('pageerror', e => errs.push(e.message)); p.page.on('response', r => { if (r.status() >= 400) missing.push(r.url()); });
    await p.page.route(/\/$/, async r => { const q = await r.fetch(), h = await q.text(), i = h.lastIndexOf('})();'); await r.fulfill({ response: q, body: h.slice(0, i) + 'window.__run=c=>eval(c);' + h.slice(i) }); }); const run = c => p.page.evaluate(c => window.__run(c), c);
    const s = JSON.parse(fixture(`live-1-${mode}-${type}`)); s.speed = 0; s.queue = []; s.flags.told1 = 1; s.played = { chase: 1 }; await p.start({ 'wsm-save-v1': JSON.stringify(s) }); await p.dismiss();
    await run('dashNew(S.shops[0])'); await p.shot(`dash-${mode}-${type}`); const cash = await run('S.cash');
    if (end === 'skip') { await p.page.click('[data-act=dashNo]'); }
    else {
      await p.page.click('[data-act=dashGo]'); await run('(G=>{window.__L=G.L;G.L={...G.L,hits:999,away:9999,shut:0}})(CHASE.now())'); // hold them there while we look and swipe
      assert(await run('covered()'), 'the city stops painting behind the chase (that was the lag)');
      for (let i = 0; i < 40 && await p.page.evaluate(() => performance.getEntriesByType('resource').filter(e => /art\/chase/.test(e.name)).length < 20); i++) await p.page.waitForTimeout(100); await p.shot(`chase-ready-${mode}-${type}`); for (let i = 0; i < 60 && !await run('CHASE.now().t>0'); i++) await p.skip(200); assert(await run('CHASE.now().t>0'), 'it started'); await run('CHASE.now().hurt=99'); // no crashing while we test the swipes
      await p.page.mouse.move(200, 600); await p.page.mouse.down(); await p.page.mouse.move(260, 604); await p.page.mouse.up(); assert.strictEqual(await run('CHASE.now().lane'), 2, 'swipe right'); await p.page.mouse.move(200, 600); await p.page.mouse.down(); await p.page.mouse.move(203, 540); await p.page.mouse.up(); assert(await run('CHASE.now().jump>0'), 'swipe up jumps'); await run('CHASE.now().hurt=99'); await p.shot(`chase-jump-${mode}-${type}`);
      await run('(G=>{G.L=window.__L;G.hits=0;G.gap=G.L.lead;G.hurt=0})(CHASE.now())'); if (end === 'won') await run("(()=>{const G=CHASE.now(),L=CHASE.LEVEL[S.diff];const f=1/60;for(let i=0;i<60*120&&!(G.gap<=3.3);i++){const r=G.rows.find(x=>!x.done);if(r){G.lane=r.path;const o=r.o[r.path],t=r.z/G.v;if(o&&t<.22){if(CHASE.LOW.includes(o)&&G.jump<=0)CHASE.act.up(G)}}CHASE.step(G,f)}G.over=null;G.hurt=99;G.lane=G.them})()");
      else await run("(()=>{const G=CHASE.now();for(let i=0;i<60*8&&!G.over;i++){const r=G.rows.find(x=>!x.done);if(r)G.lane=(r.path+1)%3;CHASE.step(G,1/60);if(G.hits>=G.L.hits-1)break}})()");
      await p.skip(60); await p.shot(`chase-${end}-${mode}-${type}`); await run(`CHASE.now()&&!CHASE.now().over&&(CHASE.now().over='${end}')`); await p.skip(200); await p.shot(`chase-over-${mode}-${type}`); await p.skip(1500);
    }
    await p.page.waitForSelector('#modal.on'); await p.shot(`dash-end-${mode}-${type}-${end}`); const now = await run('S.cash'); assert(end === 'won' ? now > cash : now < cash, 'money moved the right way'); assert(!await p.page.isVisible('#chase'), 'chase closed'); assert.strictEqual(await run('rushOn'), false); assert.deepStrictEqual([errs, missing], [[], []]);
  });
  test('chase: still playable when the background fails to load', async p => {
    const errs = []; p.page.on('pageerror', e => errs.push(e.message)); await p.page.route(/chase\/dc/, r => r.abort());
    await p.start({ 'wsm-save-v1': fixture('live-1-n-bar') }); await p.dismiss(); await p.page.evaluate(() => CHASE.start({ look: 'bar', mode: 'n', title: 'x', done() {} }));
    for (let i = 0; i < 60 && !await p.page.evaluate(() => CHASE.now().t > 0); i++) await p.skip(300); await p.shot('chase-no-street'); assert(await p.page.evaluate(() => CHASE.now().t > 0)); assert.deepStrictEqual(errs, []);
  });
};
