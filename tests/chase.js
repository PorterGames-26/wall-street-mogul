// The chase has to be hard but winnable. Bots with human reactions play it. Run: node tests/chase.js
require('../chase.js'); const C = globalThis.CHASE; let bad = 0;
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
// slip: how often they misread an obstacle, see: how many seconds ahead they react
function play(mode, slip, see, seed) {
  const r = rng(seed * 7919 + 13), G = C.fresh(mode, r), b = rng(seed * 104729 + 7), dt = 1 / 60; let plan = null, lastRow = null, cool = 0;
  while (!G.over && G.t < 240) { cool -= dt; const row = G.rows.find(x => !x.done);
    if (row && row !== lastRow && row.z / G.v < see) { lastRow = row; plan = b() < slip ? { miss: 1 } : { row, late: b() * .06 }; }
    if (plan && plan.row && !plan.row.done && cool <= 0) { const p = plan.row.path; if (G.lane !== p) { C.act[G.lane < p ? 'right' : 'left'](G); cool = .13; } else { const o = plan.row.o[p], t = plan.row.z / G.v; if (o && !plan.did && t < .24 - plan.late) { plan.did = 1; C.act.up(G); cool = .1; } } }
    if (G.gas >= 1 && G.t > 2 && G.gap > 6 && b() < .02) C.act.sprint(G);
    C.step(G, dt); }
  return { won: G.over === 'won', t: G.t };
}
const rate = (m, slip, see) => { let w = 0, t = 0; for (let i = 1; i <= 300; i++) { const x = play(m, slip, see, i); w += x.won; t += x.t; } return [Math.round(w / 3), Math.round(t / 300)]; };
for (const [m, lo, hi] of [['br', 45, 88], ['n', 15, 45], ['fb', 5, 34]]) {
  const p = rate(m, 0, .6), good = rate(m, .03, .55), ok = rate(m, .08, .5), first = rate(m, .16, .45); const fine = p[0] >= 97 && ok[0] >= lo && ok[0] <= hi && first[0] < ok[0] && good[0] > ok[0] && ok[1] <= 19;
  console.log(m.padEnd(3), `perfect ${p[0]}% | great player ${good[0]}% | decent player ${ok[0]}% | first try ${first[0]}% | lasts about ${ok[1]}s (perfect ${p[1]}s)`, fine ? 'ok' : 'WRONG'); if (!fine) bad++;
}
if (bad) process.exit(1);
