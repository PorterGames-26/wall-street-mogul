// Pacing report. Run: node tests/pace.js
// Months of saving until a player can open a second shop and keep a month of cushion, by mode, type and how many rushes they play.
const fs = require('fs'), path = require('path');
const g = {}; new Function('window', 'globalThis', fs.readFileSync(path.join(__dirname, '..', 'engine.js'), 'utf8'))(g, g);
const W = g.WSM, N = +process.env.SEEDS || 12, MAX = 60;
function play(type, diff, seed, share, start) {
  const S = W.newGame({ diff, seed, style: 'sandbox' }); S.popups = false;
  if (diff === 'fb' || (diff === 'n' && type !== 'pizza')) W.takeLoan(S, start || 15000, 36); // only borrows if it can't open without it
  // a sensible new player: a busy spot that still leaves some cash
  const L = S.city.tiles.filter(t => t.k === 'lease').sort((a, b) => W.localPop(S, b.x, b.y) - W.localPop(S, a.x, a.y));
  let r; for (const t of L) if (S.cash - W.openCostAt(S, t, type) >= 4000) { r = W.openShop(S, t.x, t.y, null, type); if (r.ok) break; }
  if (!r || !r.ok) for (const t of L.reverse()) { r = W.openShop(S, t.x, t.y, null, type); if (r.ok) break; }
  if (!r.ok) return { fail: 'no spot' };
  const s = r.shop; let z = seed * 7919; const rnd = () => (z = (z * 16807) % 2147483647) / 2147483647;
  const month = []; let hit = null, busted = false, last = null;
  for (let h = 0; h < 24 * 30 * MAX; h++) {
    const hr = S.t % 24;
    if (!S.shops.length) { busted = true; break; }
    const w = W.rushWin(s, hr), key = w && Math.floor((S.t - (hr < 4 ? 24 : 0)) / 24) * 2 + w.k;
    if (w && key !== last) { last = key; if (rnd() < share) { const orders = 7 + Math.floor(rnd() * 5), miss = Math.floor(rnd() * 2); W.rushServe(S, s.id, Math.round(orders * 1.5 * (type === 'boutique' ? 1 : 2)), orders, miss); } }
    // hires when people walk out, cuts when dead, runs flyers early on
    if (hr === 0 && S.t % (24 * 7) === 0 && S.days.length > 3) {
      const d = S.days.slice(-7), lost = d.reduce((a, x) => a + x.lost, 0), sold = d.reduce((a, x) => a + x.pizzas, 0);
      if (lost / Math.max(1, lost + sold) > .12 && s.emps.length < 6 && S.cash > 5000) { const c = (S.board || []).filter(c => c.role !== 'manager').sort((a, b) => b.skill - a.skill)[0]; if (c) W.hire(S, s.id, c.id); }
      else if (lost / Math.max(1, lost + sold) < .02 && s.emps.length > 1 && sold / 7 < W.capacity(S, s) * 12 * .3) { const e = s.emps.slice().sort((a, b) => a.skill - b.skill)[0]; W.fire(S, s.id, e.id); }
      s.camp = s.aw < 40 && S.cash > 3000 ? 'flyers' : s.aw > 65 ? null : s.camp;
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
