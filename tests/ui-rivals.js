module.exports = ({ test, fixture, assert }) => {
  for (const [f, mode] of [['live-1-n-pizza', 'n'], ['live-1-fb-pizza', 'fb'], ['live-1-br-pizza', 'br']]) test('rival card and sabotage: ' + f, async p => {
    const s = JSON.parse(fixture(f)); s.speed = 0; s.queue = []; s.cash += 5000; s.L.cap += 5000;
    if (!s.rival) { const t = s.city.tiles.find(t => t.k === 'lease'); t.k = t.v = 'rival'; s.rival = { x: t.x, y: t.y, strength: 1 }; }
    await p.start({ 'wsm-save-v1': JSON.stringify(s) }); await p.dismiss();
    const r = JSON.parse(await p.get('wsm-save-v1')).rivals[0]; assert.strictEqual(r.type, 'pizza');
    await p.page.evaluate(id => { const b = document.createElement('button'); b.dataset.act = 'rival'; b.dataset.id = id; document.body.appendChild(b); b.click(); b.remove(); }, r.id);
    await p.shot('rival-' + mode); await p.page.click('[data-act=sab][data-k=reviews]'); await p.shot('rival2-' + mode); await p.dismiss();
    assert(JSON.parse(await p.get('wsm-save-v1')).sab.reviews > s.t);
  });
};
