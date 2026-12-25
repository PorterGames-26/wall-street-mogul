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
// rivals and sabotage: books still tie, every type gets its own rival, Brain Rot rivals keep failing
for (const type of ['pizza', 'bar', 'boutique']) for (const diff of ['br', 'n', 'fb']) {
  const S = W.newGame({ diff, seed: 9, style: 'sandbox' }); S.popups = false; S.cash += 200000; S.L.cap += 200000; let seen = 0, max = 0, wins = 0, tries = 0;
  const t = S.city.tiles.find(t => t.k === 'lease'); W.openShop(S, t.x, t.y, null, type);
  for (let h = 0; h < 720 * 14; h++) { W.tick(S); max = Math.max(max, S.rivals.length); if (S.rivals.length) seen++;
    if (h % 160 === 0 && S.rivals[0] && S.shops.length) { const ks = Object.keys(W.SABOTAGE), r = W.sabotage(S, S.rivals[0].id, ks[h / 160 % 4]); if (r.ok) { tries++; if (r.win) wins++; } } }
  const ok = S.rivals.every(r => W.tile(S, r.x, r.y).k === 'rival') && S.city.tiles.filter(t => t.k === 'rival').length === S.rivals.length && S.months.every(m => Math.abs(m.bs.check) < 1 && Math.abs(m.cf.begin + m.cf.net - m.cf.end) < 1);
  console.log('rivals', type.padEnd(8), diff.padEnd(2), 'around', Math.round(100 * seen / (720 * 14)) + '% of the year, most at once', max, 'sabotage', wins + '/' + tries, ok ? 'ok' : 'BROKEN'); if (!ok || !seen) bad++;
}
// many small loans paid all the way off must leave no pennies behind
{ const S = W.newGame({ diff: 'br', seed: 5, style: 'sandbox' }); S.popups = false; W.openShop(S, ...(t => [t.x, t.y])(S.city.tiles.find(t => t.k === 'lease')));
  for (let i = 0; i < 12; i++) { W.takeLoan(S, 1000 + i * 137, 6 + i); W.simulate(S, 720, { autoEvents: true }); }
  W.simulate(S, 720 * 24, { autoEvents: true }); const c = Math.max(...S.months.map(m => Math.abs(m.bs.check)));
  console.log('12 loans paid off, largest mismatch', c, 'loans left', S.loans.length); if (c > 0.05 || S.loans.length) bad++; }
// taxes, fraud and theft: honest and shady players, three years each, every way of paying
const tie = S => S.months.every(m => Math.abs(m.bs.check) < 1 && Math.abs(m.cf.begin + m.cf.net - m.cf.end) < 1);
for (const type of ['pizza', 'bar', 'boutique']) for (const diff of ['br', 'n', 'fb']) for (const shady of [0, 1]) {
  const c = { filed: 0, busts: 0, liens: 0, thieves: 0, claims: 0, plans: 0 };
  for (let seed = 1; seed <= 4; seed++) {
    const S = W.newGame({ diff, seed: seed + 40, style: 'sandbox' }); S.cash += 150000; S.L.cap += 150000;
    const t = S.city.tiles.filter(t => t.k === 'lease').sort((a, b) => W.localPop(S, b.x, b.y) - W.localPop(S, a.x, a.y))[0]; W.openShop(S, t.x, t.y, null, type); W.buyControl(S, S.shops[0], 'cam'); S.shave = !!shady; S.tax.fudge = !!shady; S.tax.plan = seed % 2 ? 'q' : 'y'; S.tax.prep = diff === 'br' ? 'auto' : !shady && seed > 2 ? 'hood' : 'diy';
    let last = 0;
    for (let h = 0; h < 720 * 36; h++) {
      const top = S.log[0]; W.tick(S); for (const l of S.log) { if (l === top) break; if (/IRS agent (pulled|sat|tried)|Uncle Sam called|audit letter/.test(l.text)) c.busts++; if (/wage claim/.test(l.text)) c.claims++; if (/Cat cam/.test(l.text)) c.thieves++; if (/payment plan for/.test(l.text)) c.plans++; }
      while (S.queue.length) { if (S.queue[0].id === 'caught') c.thieves++; W.eventView(S, S.queue[0]); W.resolveEvent(S, h % 2); }
      if (S.t % 24 === 5) { for (const b of S.bills.slice()) { const r = W.fileTax(S, b.id, W.taxDue(S, b) * (shady ? .6 : 1)); if (r.ok) c.filed++; } if (S.L.lien > 0 && last <= 0) c.liens++; last = S.L.lien; if (S.L.lien > 0 && S.cash > S.L.lien + 3000) W.payLien(S); }
      if (S.t % 720 === 9 && S.shops[0] && S.board[0] && S.shops[0].emps.length < 4) { W.hire(S, S.shops[0].id, S.board[0].id); if (S.t % 2160 === 9) W.confront(S, S.shops[0].id, S.shops[0].emps[0].id); }
    }
if (!tie(S) || S.L.hid < -.5 || S.L.stp < -.5 || S.L.itp < -.5 || S.L.lien < -.5) { bad++; console.log('TAX BOOKS BROKEN', type, diff, shady, seed, S.L, S.months.map(m => m.bs.check).filter(x => Math.abs(x) > 1).slice(0, 3)); }
    if (!shady && S.months.some(m => m.bs.hid > 0)) { bad++; console.log('honest player has hidden taxes'); }
  }
  console.log('taxes', type.padEnd(8), diff.padEnd(2), shady ? 'shady ' : 'honest', JSON.stringify(c));
}
// every road through an IRS mess: can't pay -> payment plan -> missed payment -> lien -> no loans or shops -> paid off
{ const S = W.newGame({ diff: 'fb', seed: 3, style: 'sandbox' }), need = (ok, what) => { if (!ok) { bad++; console.log('TAX RULE BROKEN:', what); } }, drain = left => { const d = S.cash - left; S.cash -= d; S.L.cap -= d; S.m.cf.fin -= d; };
  S.popups = false; S.cash += 90000; S.L.cap += 90000; const t = S.city.tiles.filter(t => t.k === 'lease')[0]; W.openShop(S, t.x, t.y); S.tax.prep = 'hood';
  while (!S.bills.some(b => b.kind === 'income') && S.t < 720 * 24) { if (S.t % 720 === 700) { S.m.rev += 9000; S.cash += 9000; S.m.cf.op += 9000; } W.tick(S); }
  const b = S.bills.find(b => b.kind === 'income'); need(b, 'income bill arrives'); need(W.taxDue(S, b) < b.amt, 'CPA finds deductions'); need(!W.fileTax(S, b.id, W.taxDue(S, b) * .7).ok, 'CPA refuses to fudge');
  S.tax.prep = 'diy'; need(W.auditRisk(S, b, b.amt * .5) > W.auditRisk(S, b, b.amt * .9), 'bigger fudge, bigger risk');
  drain(50); need(!W.fileTax(S, b.id, b.amt).ok, 'cannot file without cash'); need(W.taxPlan(S, b.id).ok && S.loans.some(l => l.irs), 'payment plan');
  S.L.stp = 0 + S.L.stp; let g = 0; while (!(S.L.lien > 0) && g++ < 720 * 3) { if (S.t % 720 === 719) drain(-5); W.tick(S); } need(S.L.lien > 0, 'missed payment becomes a lien'); need(W.creditLimit(S) === 0 && !W.takeLoan(S, 1000).ok, 'no loans under a lien');
  const l = S.city.tiles.find(t => t.k === 'lease'); drain(900000); need(!W.openShop(S, l.x, l.y).ok, 'no new shops under a lien'); need(W.payLien(S).ok && W.openShop(S, l.x, l.y).ok, 'paying clears it');
  W.simulate(S, 720 * 3, { autoEvents: true }); need(tie(S), 'books tie'); console.log('IRS mess: checked, lien, plan and payoff'); }
// story, buildings, county votes and interviews
for (const diff of ['br', 'n', 'fb']) { let ch3 = 0, ends = {}, votes = 0, spotted = 0, crooks = 0, when = [];
  for (let seed = 1; seed <= 6; seed++) { const S = W.newGame({ diff, seed: seed + 7, style: 'story' }); S.popups = false; S.cash += 90000; S.L.cap += 90000;
    const t = S.city.tiles.filter(t => t.k === 'lease').sort((a, b) => W.localPop(S, b.x, b.y) - W.localPop(S, a.x, a.y))[0]; W.openShop(S, t.x, t.y); let bought = 0;
    for (let h = 0; h < 720 * 18; h++) { W.tick(S); if (!S.shops[0]) break;
      if (S.t % 720 === 30) { W.lockBudget(S, W.forecast(S, {})); for (const c of S.board) { const v = W.interview(S, c.id, 1), r = W.endInterview(S, c.id, v.qs.map(q => q.bad)); if (c.sk) { crooks++; if (/Hard pass/.test(r.verdict)) spotted++; } } const c = S.board.find(c => !c.sk); if (c && S.story.ch === 2 && !S.story.got.includes(2)) W.hire(S, S.shops[0].id, c.id); else if (diff === 'fb') while (S.shops[0].emps.length > 1) W.fire(S, S.shops[0].id, S.shops[0].emps[0].id); }
      if (diff === 'br' && S.t % 240 === 12) W.rushServe(S, S.shops[0].id, 10, 6, 0, 0);
      if (S.t % 240 === 60 && S.shops[0]) { const s = S.shops[0], u = W.upsOf(s).find(u => !W.hasUp(s, u.k)); s.camp = 'social'; if (u && S.cash > 40000) W.buyUpgrade(S, s, u.k); }
      if (S.prop && !S.prop.played && !W.VOTES_PAUSED) { votes++; W.redTape(S, votes % 2 ? 9999 : 100); }
      if (!bought && W.canBuy(S) && S.cash > 70000) bought = W.buyBuilding(S, S.shops[0].id).ok; if (S.story.ch === 3 && !when[seed - 1]) when[seed - 1] = S.months.length; }
    if (S.story.ch === 3) { ch3++; ends[S.story.end2] = (ends[S.story.end2] || 0) + 1; } if (S.shops[0]) W.closeShop(S, S.shops[0].id, 'test'); W.simulate(S, 720, { autoEvents: true });
    if (!tie(S) || S.L.bldg > .5 || S.loans.some(l => l.mort)) { bad++; console.log('BUILDING BOOKS BROKEN', diff, seed, S.L); } }
  console.log('story', diff, 'finished chapter 2:', ch3 + '/6', 'after months', when.join(','), JSON.stringify(ends), 'votes', votes, 'crooks spotted', spotted + '/' + crooks); if (!ch3) bad++; }
// a first-time owner can run the place alone at first, and needs help later
for (const diff of ['n', 'fb']) for (const type of ['pizza', 'bar', 'boutique']) { const w = [0, 0, 0, 0];
  for (let seed = 1; seed <= 4; seed++) { const S = W.newGame({ diff, seed, style: 'sandbox' }); S.popups = false; S.cash += 2e5; S.L.cap += 2e5; const t = S.city.tiles.filter(t => t.k === 'lease').sort((a, b) => W.localPop(S, b.x, b.y) - W.localPop(S, a.x, a.y))[0]; W.openShop(S, t.x, t.y, null, type); S.shops[0].camp = 'flyers';
    for (let h = 0; h < 24 * 84; h++) { const i = h < 24 * 14 ? 0 : h >= 24 * 63 ? 2 : -1, l = S.stats.lost, p = S.stats.pizzas; W.tick(S); while (S.queue.length) W.resolveEvent(S, 0); if (i >= 0) { w[i] += S.stats.lost - l; w[i + 1] += S.stats.pizzas - p; } } }
  const early = w[0] / (w[0] + w[1]), late = w[2] / (w[2] + w[3]), ok = early < .12 && late > early * 1.5; console.log('solo owner', type.padEnd(8), diff.padEnd(2), 'turns away', Math.round(early * 100) + '% in weeks 1-2,', Math.round(late * 100) + '% by month 3', ok ? 'ok' : 'WRONG'); if (!ok) bad++; }
// cashing out the 401(k): owed from day one, billed once after the first December, books tie the whole way
for (const diff of ['br', 'n', 'fb']) { const S = W.newGame({ diff, seed: 5, style: 'sandbox' }), owe = S.L.nest; S.popups = false; const t = S.city.tiles.filter(t => t.k === 'lease').sort((a, b) => W.localPop(S, b.x, b.y) - W.localPop(S, a.x, a.y)).find(t => S.cash - W.openCostAt(S, t, 'pizza') > 1500); W.openShop(S, t.x, t.y, null, 'pizza'); let when = null, before = S.cash;
  for (let h = 0; h < 720 * 14; h++) { W.tick(S); while (S.queue.length) W.resolveEvent(S, 0); if (when == null && S.L.nest < .5) when = Math.floor(S.t / 720) + 1; }
  const ok = owe > 5000 && when >= 10 && when <= 12 && S.L.nest < .5 && S.months.every(m => Math.abs(m.bs.check) < 1 && Math.abs(m.cf.begin + m.cf.net - m.cf.end) < 1) && S.months[0].bs.nest === owe; console.log('401(k) bill', diff.padEnd(2), owe, 'paid in month', when, ok ? 'ok' : 'WRONG'); if (!ok) bad++; }
if (bad) { console.error(bad + ' runs out of balance'); process.exit(1); }
console.log('All books balance.');
