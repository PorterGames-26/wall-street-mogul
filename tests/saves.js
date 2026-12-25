// Upgrade check. Run: node tests/saves.js
// Loads copies of saves made by every earlier version (tests/saves/), upgrades them, plays 4 more months and checks nothing was lost and the books tie.
const fs = require('fs'), path = require('path'), assert = require('assert');
const g = {}; new Function('window', 'globalThis', fs.readFileSync(path.join(__dirname, '..', 'engine.js'), 'utf8'))(g, g);
const W = g.WSM, dir = path.join(__dirname, 'saves');
const keep = S => JSON.stringify({ v: S.v, name: S.name, founder: S.founder, diff: S.diff, style: S.style, t: S.t, cash: S.cash, loans: S.loans, L: [S.L.equip, S.L.ad, S.L.dep, S.L.stp, S.L.itp, S.L.cap, S.L.re], months: S.months, stats: S.stats,
  shops: S.shops.map(s => [s.id, s.name, s.type, s.price, s.q, s.oven, s.rep, s.aw, (s.emps || []).map(e => [e.id, e.name, e.wage, e.skill, e.mood])]) });
const cases = fs.readdirSync(dir).filter(f => f.endsWith('.json')).map(f => [f, JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))]);
// the oldest shape migrate() has always supported: pizza only, no named employees, no investors
{ const S = JSON.parse(JSON.stringify(cases.find(c => c[0].includes('n-pizza'))[1])); S.shops.forEach(s => { delete s.type; delete s.emps; delete s.founder; }); delete S.board; delete S.inv; S.cash -= S.L.ap; S.m.cf.op -= S.L.ap; delete S.L.ap; delete S.L.inv; cases.push(['pre-team shape', S]); }
for (const [name, S] of cases) {
  const topped = S.econ === 2, old = name === 'pre-team shape', before = old ? null : keep(S), cash = S.cash, closed = S.months.length;
  W.migrate(S);
  assert.strictEqual(S.v, 1); assert.strictEqual(S.up, W.UP); const gift = topped ? 0 : { br: 110000, n: 80000, fb: 83000 }[S.diff]; // the realistic-prices update tops up old savings by exactly this, once
  assert(Math.abs(S.cash - cash - gift) < .01, name + ' cash changed by ' + (S.cash - cash));
  const plain = JSON.parse(JSON.stringify(S)); plain.cash = cash; plain.L.cap -= gift; // everything else must be exactly as it was
  if (before) assert.strictEqual(keep(plain), before, name + ' lost something in the upgrade');
  if (/owner/.test(name)) assert(S.shops[0].own && S.loans.some(l => l.mort), name + ' lost its building'); if (/investor/.test(name)) assert(S.cap.length === 2 && S.L.inv > 0, name + ' lost its investor'); if (/lien/.test(name)) assert(S.L.lien > 0); if (/fudge/.test(name)) assert(S.hush.length && S.L.hid > 0);
  const once = JSON.stringify(S); W.migrate(S); assert.strictEqual(JSON.stringify(S), once, name + ' upgrade is not repeatable');
  W.testDrive(S); assert.strictEqual(JSON.stringify(S), once, name + ' testDrive touched the save');
  W.simulate(S, 24 * 30 * 4, { autoEvents: true });
  assert(S.months.length >= closed + 4);
  for (const m of S.months) { assert(Math.abs(m.bs.check) < 1, `${name} month ${m.month} balance sheet off by ${m.bs.check}`); assert(Math.abs(m.cf.begin + m.cf.net - m.cf.end) < 1, `${name} month ${m.month} cash flow`); }
  console.log(name.padEnd(28), 'upgraded, books balance');
}
console.log('All old saves upgrade cleanly.');
