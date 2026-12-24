// City art: every sprite loads, taps land on the right block, and it looks right at every zoom.
module.exports = ({ test, fixture, assert }) => {
  test('city art loads, lines up and takes taps', async p => {
    const missing = []; p.page.on('response', r => { if (r.status() >= 400 && /art/.test(r.url())) missing.push(r.url()); });
    // the game keeps its insides private, so this test (only) adds a way in
    await p.page.route(/\/$/, async r => { const q = await r.fetch(), h = await q.text(), i = h.lastIndexOf('})();'); await r.fulfill({ response: q, body: h.slice(0, i) + 'window.__run=c=>eval(c);' + h.slice(i) }); });
    const run = c => p.page.evaluate(c => window.__run(c), c);
    await p.start({ 'wsm-save-v1': fixture('live-1-n-pizza') });
    await p.dismiss(); assert.deepStrictEqual(missing, []);
    const r = await run(`(()=>{ 
      const bad=ART.filter(n=>!IMG[n].width||!A[n]||!HIT[n]).concat(Object.keys(CIMG).filter(n=>!CIMG[n].width),DC.filter(n=>!DIMG[n].width));
      cam.z=1;let miss=[];
      // each block alone: its front corner is a hit, just past the curb is not
      const all=S.city.tiles;
      for(const t of all){S.city.tiles=[t];const at=(u,v)=>{const q=iso(t.x+u,t.y+v);cam.x=-q.X;cam.y=-q.Y;return hitTest(innerWidth/2,innerHeight/2)};
        if(at(.86,.86)!==t||at(.12,.86)!==t&&at(.15,.8)!==t||at(.94,.94))miss.push(art(t)+t.x+','+t.y)}
      S.city.tiles=all;
      return{bad,miss,n:S.city.tiles.length}})()`);
    assert.deepStrictEqual(r.bad, []); assert.deepStrictEqual(r.miss, [], 'taps landed on the wrong block');
    for (const [n, z, h] of [['far', .5, 12], ['mid', 1, 12], ['near', 2.2, 12], ['night', 1.2, 22]]) {
      await run(`S.speed=0;S.t=Math.floor(S.t/24)*24+${h};{const t=S.city.tiles.find(t=>t.k==='shop');centerOn(t.x,t.y,${z})}`);
      await p.page.waitForTimeout(150); await p.shot('city-' + n);
    }
    // a brand-new city has room to grow
    await run(`S=W.newGame({diff:'n',seed:7,name:'Fresh start'});S.speed=0;S.t=12;boot();centerOn(4.5,4.5,.62)`); await p.shot('city-new');
    assert(await run(`S.city.tiles.filter(t=>t.k==='lot').length`) >= 30);
  });
};
