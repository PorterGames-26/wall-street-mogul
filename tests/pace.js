// Pacing report. Run: node tests/pace.js
// Months of saving until a player can open a second shop and keep a month of cushion, by mode, type and how many rushes they play.
const fs = require('fs'), path = require('path');
const g = {}; new Function('window', 'globalThis', fs.readFileSync(path.join(__dirname, '..', 'engine.js'), 'utf8'))(g, g);
const W = g.WSM, N = +process.env.SEEDS || 12, MAX = 60;
function play(type, diff, seed, share, start) {
  const S = W.newGame({ diff, seed, style: 'sandbox' }); S.popups = false;
  // a sensible new player: a busy spot that still leaves some cash
  const L = S.city.tiles.filter(t => t.k === 'lease').sort((a, b) => W.localPop(S, b.x, b.y) - W.localPop(S, a.x, a.y));
  let r; for (const t of L) if (S.cash - W.openCostAt(S, t, type) >= 1500) { r = W.openShop(S, t.x, t.y, null, type); if (r.ok) break; }
  if (!r || !r.ok) for (const t of L.reverse()) { r = W.openShop(S, t.x, t.y, null, type); if (r.ok) break; }
  if (!r.ok) return { fail: 'no spot' };
  const s = r.shop; let z = seed * 7919; const rnd = () => (z = (z * 16807) % 2147483647) / 2147483647;
  const month = []; let hit = null, busted = false, last = null;
  for (let h = 0; h < 24 * 30 * MAX; h++) {
    const hr = S.t % 24;
    if (!S.shops.length) { busted = true; break; }
    const w = W.rushWin(s, hr), key = w && Math.floor((S.t - (hr < 4 ? 24 : 0)) / 24) * 2 + w.k;
    if (w && key !== last) { last = key; if (rnd() < share) { const orders = 8 + Math.floor(rnd() * 5), items = Math.round(orders * W.rushSize(S, s, 11)); W.rushServe(S, s.id, items, orders, Math.floor(rnd() * 2), 0, items * s.price * .18); s.busyCut = .5; } }
    if (!w) s.busyCut = 1;
    // hires when people walk out, cuts when dead, runs flyers early on
    if (hr === 0 && S.t % 72 === 0 && S.days.length > 1) {
      const d = S.days.slice(-7), lost = d.reduce((a, x) => a + x.lost, 0), sold = d.reduce((a, x) => a + x.pizzas, 0), bad = lost / Math.max(1, lost + sold);
      if (bad > .1 && s.emps.length < 7 && S.cash > 3000) { const c = (S.board || []).filter(c => c.role !== 'manager' && !c.sk).sort((a, b) => b.skill - a.skill)[0]; if (c) W.hire(S, s.id, c.id); }
      s.camp = S.cash > 6000 ? (s.aw < 60 ? 'social' : 'flyers') : null; const u = W.upsOf(s).find(u => !W.hasUp(s, u.k)); if (u && S.cash > 12000 + W.upCost(S, u)) W.buyUpgrade(S, s, u.k);
    }
    W.tick(S);
    while (S.queue.length) W.resolveEvent(S, 0);
    const cheap = Math.min(...S.city.tiles.filter(t => t.k === 'lease').map(t => W.openCostAt(S, t, type)));
    const owed = S.loans.reduce((a, l) => a + l.bal, 0);
    if (hit == null && S.months.length && S.cash - cheap - S.L.stp - S.L.itp >= 5000) hit = S.t / 720;
    if (hit != null && S.months.length >= 12) break;
  }
  const m = S.months.slice(1, 12), ni = m.reduce((a, x) => a + x.pl.ni, 0) / Math.max(1, m.length);
  for (const x of S.months) if (Math.abs(x.bs.check) > 1) throw new Error('books');
  return { hit, busted, ni, rev: m.reduce((a, x) => a + x.pl.rev, 0) / Math.max(1, m.length) };
}
const med = a => { a = a.slice().sort((x, y) => x - y); return a[Math.floor(a.length / 2)]; };
module.exports = { play, W };
if (require.main === module) for (const diff of ['br', 'n', 'fb']) for (const type of ['pizza', 'bar', 'boutique']) {
  const row = [['none', 0], ['some', .3], ['all', 1]].map(([n, sh]) => {
    const R = Array.from({ length: N }, (_, i) => play(type, diff, i + 1, sh)), h = R.map(r => r.hit == null ? 99 : r.hit).sort((a, b) => a - b);
    return `${n}: ${h[Math.floor(N * .25)].toFixed(0)}/${med(h).toFixed(0)}/${h[Math.floor(N * .75)].toFixed(0)}mo ni ${(med(R.map(r => r.ni || 0)) / 1000).toFixed(1)}k bust ${R.filter(r => r.busted || r.fail).length}`;
  });
  console.log(diff.padEnd(3), type.padEnd(9), row.join('  |  '));
}
