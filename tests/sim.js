// Economy + books check. Run: node tests/sim.js
// Simulates 4 months per business type and difficulty; fails if any balance sheet or cash flow doesn't tie.
const fs = require('fs'), path = require('path');
const g = {}; new Function('window', 'globalThis', fs.readFileSync(path.join(__dirname, '..', 'engine.js'), 'utf8'))(g, g);
const W = g.WSM; let bad = 0;
for (const type of ['pizza', 'bar', 'boutique']) for (const diff of ['br', 'n', 'fb']) for (const seed of [1, 2, 3]) {
  const S = W.newGame({ diff, seed, style: 'story' }); S.popups = false;
  if (diff !== 'br') W.takeLoan(S, 15000, 36);
  const L = S.city.tiles.filter(t => t.k === 'lease').sort((a, b) => W.localPop(S, b.x, b.y) - W.localPop(S, a.x, a.y));
  let r; for (const t of L) { r = W.openShop(S, t.x, t.y, null, type); if (r.ok) break; }
  if (!r.ok) { console.log(type, diff, seed, 'could not open:', r.msg); continue; }
  for (let h = 0; h < 24 * 30 * 4; h++) W.tick(S);
  const ties = S.months.map(m => Math.abs(m.bs.check) < 1 && Math.abs(m.cf.begin + m.cf.net - m.cf.end) < 1);
  if (ties.includes(false)) bad++;
  console.log(type.padEnd(8), diff.padEnd(2), seed, 'net income by month:', S.months.map(m => (m.pl.ni / 1000).toFixed(1) + 'k').join(' '),
    '| cash', Math.round(S.cash), '| books', ties.every(Boolean) ? 'balance' : 'OUT OF BALANCE');
}
// many small loans paid all the way off must leave no pennies behind
{ const S = W.newGame({ diff: 'br', seed: 5, style: 'sandbox' }); S.popups = false; W.openShop(S, ...(t => [t.x, t.y])(S.city.tiles.find(t => t.k === 'lease')));
  for (let i = 0; i < 12; i++) { W.takeLoan(S, 1000 + i * 137, 6 + i); W.simulate(S, 720, { autoEvents: true }); }
  W.simulate(S, 720 * 24, { autoEvents: true }); const c = Math.max(...S.months.map(m => Math.abs(m.bs.check)));
  console.log('12 loans paid off, largest mismatch', c, 'loans left', S.loans.length); if (c > 0.05 || S.loans.length) bad++; }
if (bad) { console.error(bad + ' runs out of balance'); process.exit(1); }
console.log('All books balance.');
