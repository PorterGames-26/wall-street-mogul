module.exports = ({ test, fixture, assert }) => {
  const K = 'wsm-save-v1', boot = async (p, f, fn) => { const s = JSON.parse(fixture(f)); s.speed = 0; s.queue = []; s.cash += 90000; s.L.cap += 90000; await p.start({ [K]: JSON.stringify(s) }); await p.dismiss();
    const n = JSON.parse(await p.get(K)); n.speed = 0; n.queue = []; fn(n); await p.start({ [K]: JSON.stringify(n) }); await p.dismiss(); };
  // plays Red Tape for real: finds a spot that fits and drags the piece there
  const play = async (p, best) => { for (let i = 0; i < 160 && await p.page.isVisible('#tape.on'); i++) {
    const m = await p.page.evaluate(best => { const cells = [...document.getElementById('tG').children], full = cells.map(c => c.classList.contains('pp')); let top = null;
      for (const pc of document.querySelectorAll('.pc')) { const sh = JSON.parse(pc.dataset.s); for (let k = 0; k < 64; k++) { const x = k % 8, y = k >> 3; if (!sh.every(([a, b]) => x + a < 8 && y + b < 8 && !full[(y + b) * 8 + x + a])) continue;
        const g = full.slice(); sh.forEach(([a, b]) => { g[(y + b) * 8 + x + a] = true; }); let v = 0; for (let q = 0; q < 8; q++) { const r = g.slice(q * 8, q * 8 + 8).filter(Boolean).length, c = [...Array(8)].filter((_, j) => g[j * 8 + q]).length; v += r === 8 ? 40 : r * r / 16; v += c === 8 ? 40 : c * c / 16; }
        if (!best) v = -k; if (!top || v > top.v) { const w = Math.max(...sh.map(c => c[0])) + 1, h = Math.max(...sh.map(c => c[1])) + 1, a = cells[k].getBoundingClientRect(), z = cells[(y + h - 1) * 8 + x + w - 1].getBoundingClientRect(), o = pc.getBoundingClientRect(); top = { v, k, fx: o.left + o.width / 2, fy: o.top + o.height / 2, tx: (a.left + z.right) / 2, ty: (a.top + z.bottom) / 2 }; } } } return top; }, best);
    if (!m) break; await p.page.mouse.move(m.fx, m.fy); await p.page.mouse.down(); await p.page.mouse.move(m.tx, m.ty, { steps: 2 }); if (i === 7) await p.shot('tape-play-' + best); await p.page.mouse.up(); await p.skip(320); } };
  test('Red Tape is hidden, and an open vote stays in the save', async p => {
    await boot(p, 'live-1-n-pizza', n => { n.prop = { k: 'permit', until: n.t + 20, p: 0 }; n.speed = 3; }); await p.page.click('[data-tab=office]'); await p.page.click('[data-act=offMain][data-k=money]'); await p.page.click('[data-act=countyGo]'); await p.shot('county'); assert.strictEqual(await p.page.locator('[data-act=tapeGo]').count(), 0);
    await p.page.click('#sheet [data-act=ok]'); await p.page.click('[data-tab=city]'); await p.skip(20000); const s = JSON.parse(await p.get(K)); assert(s.prop && s.prop.k === 'permit', 'still there for later');
  });
  for (const f of ['live-1-n-bar', 'live-1-br-pizza']) test('job interview: ' + f, async p => {
    const m = f.split('-')[2]; await boot(p, f, n => { n.story = { ch: 2, step: 0, done: false, got: [], from: 1 }; n.board.forEach(c => { c.sk = true; }); });
    await p.page.click('[data-tab=office]'); await p.page.click('[data-act=offMain][data-k=team]'); await p.page.locator('[data-act=iv]').first().click(); await p.shot('iv-' + m);
    const n = await p.page.locator('[data-act=ivMark][data-v="1"]').count(); for (let i = 0; i < n; i++) await p.page.locator('[data-act=ivMark][data-v="1"]').nth(i).click();
    await p.page.click('[data-act=ivEnd]'); assert(/Caught it/.test(await p.page.textContent('#sheet'))); await p.shot('iv-end-' + m); await p.page.click('#sheet [data-act=ok]'); await p.shot('iv-board-' + m);
  });
  test('chapters: old saves move into Chapter 2, goals finish in any order', async p => {
    await boot(p, 'live-1-n-pizza', n => { n.style = 'story'; n.speed = 3; n.story = { ch: 1, step: 3, done: false, got: [] }; n.lastClose = n.months[n.months.length - 1]; n.t = n.t - n.t % 24 + 22; });
    for (let i = 0; i < 8 && !/Chapter 1 complete/.test(await p.page.textContent('#sheet')); i++) { await p.dismiss(); await p.skip(1500); } await p.shot('ch1-done'); assert(/Chapter 1 complete/.test(await p.page.textContent('#sheet')));
    await p.dismiss(); await p.page.click('[data-tab=goals]'); await p.shot('goals-ch2'); assert(/Getting Established/.test(await p.page.textContent('#pB')));
  });
  test('buy the building', async p => {
    await boot(p, 'live-1-fb-boutique', n => { n.style = 'sandbox'; const m = n.months[n.months.length - 1]; m.pl.ni = 60000; while (n.months.length < 13) n.months.push(JSON.parse(JSON.stringify(m))); n.cash += 6e5; n.L.cap += 6e5; if (n.m.begin != null) n.m.cf.fin += 6e5; }); await p.page.click('[data-tab=shop]'); await p.page.locator('[data-act=buyBldg]').evaluate(e => e.scrollIntoView({ block: 'center' })); await p.shot('bldg'); await p.page.click('[data-act=buyBldg]'); await p.page.click('[data-act=buyDo]'); await p.shot('bldg-done'); await p.page.click('#sheet [data-act=ok]');
    assert(/You own it/.test(await p.page.textContent('#pB'))); assert(JSON.parse(await p.get(K)).loans.some(l => l.mort)); await p.shot('bldg-own');
  });
};
