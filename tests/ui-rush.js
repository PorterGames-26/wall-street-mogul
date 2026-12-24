module.exports = ({ test, fixture, assert }) => {
  for (const [type, hr, keys] of [['pizza', 12, ['pep', 'pepper', 'olive']], ['bar', 17, ['tequila', 'lime', 'salt']], ['boutique', 12, ['dress', 'heels', 'bag']]]) test('rush art, no emojis: ' + type, async p => {
    const s = JSON.parse(fixture('live-1-n-' + type)); s.t = s.t - s.t % 24 + hr; s.speed = 0; s.queue = []; delete s.shops[0].rushKey;
    const missing = []; p.page.on('response', r => { if (r.status() >= 400 && /art/.test(r.url())) missing.push(r.url()); });
    await p.start({ 'wsm-save-v1': JSON.stringify(s) }); await p.dismiss(); await p.page.click('[data-tab=shop]'); await p.page.click('[data-act=rush]');
    for (const k of keys) await p.page.click(`#rTops [data-top="${k}"]`);
    await p.page.waitForTimeout(6500); await p.shot('rush-' + type);
    const fits = () => p.page.evaluate(() => { const a = document.getElementById('rPie').getBoundingClientRect(), t = document.getElementById('rTops').getBoundingClientRect(), k = document.getElementById('rTk').getBoundingClientRect(); return a.bottom <= t.top + 1 && a.top >= k.bottom && a.height > 60 && document.getElementById('rBake').getBoundingClientRect().bottom <= innerHeight; });
    assert(await fits(), 'board overlaps'); await p.page.setViewportSize({ width: 375, height: 640 }); await p.shot('rush-small-' + type); assert(await fits(), 'board overlaps on a small phone'); // iPhone SE in Safari
    assert.deepStrictEqual(missing, []); assert(!/\p{Extended_Pictographic}/u.test(await p.page.textContent('#rush')), 'emoji in the rush');
    assert(await p.page.evaluate(() => [...document.querySelectorAll('#rush img')].every(i => i.complete && i.naturalWidth > 0)));
  });
};
