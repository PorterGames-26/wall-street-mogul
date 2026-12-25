// Robot playtesters: five kinds of player in every mode and business. Run: node tests/robots.js   (MODE=br|n|fb runs one mode, so they can go side by side)
// Rules marked with a later phase are measured and printed as "waiting", then become pass/fail once BUILT reaches that phase.
const BUILT = 3;
const fs = require('fs'), path = require('path'), g = {}; new Function('window', 'globalThis', fs.readFileSync(path.join(__dirname, '..', 'engine.js'), 'utf8'))(g, g);
const W = g.WSM, YEARS = 2, SEEDS = +process.env.SEEDS || 2, MODES = process.env.MODE ? [process.env.MODE] : ['br', 'n', 'fb'];
// rush: share of rushes played. grow: when to expand. own / inv: takes buildings and investors. fudge: cheats on taxes
const PLAYERS = { book: { rush: .3, grow: 'asap', own: 1, inv: 1 }, fraud: { rush: .3, grow: 'asap', own: 1, inv: 1, fudge: 1 }, grinder: { rush: 1, grow: 'asap' }, skipper: { rush: 0, grow: 'asap' }, perfect: { rush: .3, grow: 'maxed', own: 1 } };
function play(kind, diff, type, seed) {
  const P = PLAYERS[kind], S = W.newGame({ diff, seed, style: 'sandbox' }); S.popups = false; S.autoMgr = false; let z = seed * 7919 + kind.length; const rnd = () => (z = (z * 16807) % 2147483647) / 2147483647;
  const spots = () => S.city.tiles.filter(t => t.k === 'lease').sort((a, b) => W.localPop(S, b.x, b.y) - W.localPop(S, a.x, a.y)), out = { kind, diff, type, seed, buy: null, buys: 0, second: null, invest: null, minEq: 1, outright: null, free: null, busts: 0, closed: 0, debt: 0 };
  for (const t of spots()) if (S.cash - W.openCostAt(S, t, type) >= 1500 && W.openShop(S, t.x, t.y, null, type).ok) break;
  if (!S.shops.length) return { ...out, fail: 'could not open' };
  const last = {}; let most = 1;
  for (let h = 0; h < 720 * 12 * YEARS; h++) {
    if (!S.shops.length) { out.closed = 1; break; } const mo = S.t / 720, hr = S.t % 24;
    for (const s of S.shops) { const w = W.rushWin(s, hr), key = w && Math.floor((S.t - (hr < 4 ? 24 : 0)) / 24) * 2 + w.k; if (!w) s.busyCut = 1; else if (key !== last[s.id]) { last[s.id] = key; if (rnd() < P.rush && s === S.shops[0]) { const o = 8 + Math.floor(rnd() * 5); W.rushServe(S, s.id, Math.round(o * W.rushSize(S, s, 11)), o, Math.floor(rnd() * 2), 0, 0); s.busyCut = .5; } } }
    if (hr === 0 && S.t % 72 === 0 && S.days.length > 1) {
      const d = S.days.slice(-7), lost = d.reduce((a, x) => a + x.lost, 0), sold = d.reduce((a, x) => a + x.pizzas, 0), short = lost / Math.max(1, lost + sold);
      for (const s of S.shops) { const helpless = !s.founder && !s.emps.length; if ((helpless || (short > .1 && s.emps.length < 6)) && S.cash > 3000) { const c = (S.board || []).filter(c => c.role !== 'manager' && !c.sk).sort((a, b) => b.skill - a.skill)[0]; if (c) W.hire(S, s.id, c.id); }
        s.camp = S.cash > 6000 ? (s.aw < 60 ? 'social' : 'flyers') : null; const u = W.upsOf(s).find(u => !W.hasUp(s, u.k)); if (u && S.cash > (P.grow === 'maxed' ? 5000 : 15000) + W.upCost(S, u)) W.buyUpgrade(S, s, u.k); }
      const done = P.grow !== 'maxed' || S.shops.every(s => W.upsOf(s).every(u => W.hasUp(s, u.k)));
      for (const s of S.shops) if (s.fix && !s.fix.until && S.cash > W.fixCost(S, s)) W.fixIt(S, s, 'pro');
      if (P.own && S.months.length) for (const s of S.shops) if (!s.own && W.canBuy(S) && S.cash > W.buildingTerms(S, s).down + 25000) { const loans = S.loans.length, r = W.buyBuilding(S, s.id); if (r.ok) { out.buys++; if (out.buy == null) out.buy = mo; if (S.loans.length === loans && out.outright == null) out.outright = mo; } }
      if (P.inv && S.months.length && W.mine(S) > .55) for (const k of S.inv.met) if (!(S.inv.cool[k] > S.t) && W.canPitch(S, k).ok) { const r = W.makeOffer(S, k, 3); if (r.offer) { const before = S.L.inv, x = W.acceptOffer(S, r.offer); if (S.L.inv > before) { if (out.invest == null) out.invest = S.months.length; out.minEq = Math.min(out.minEq, x.pct); } } } else if (S.inv.met.length < 4 && S.cash > 20000 && rnd() < .2) W.network(S);
      if (done && S.shops.length < 4 && S.months.length) { const t = spots()[0]; if (t && S.cash - S.L.stp - S.L.itp - (S.L.nest || 0) /* that money isn't yours */ > W.openCostAt(S, t, type) + 25000 && (W.boardMgr(S) || W.postJob(S).ok) && W.openShop(S, t.x, t.y, null, type).ok) { if (out.second == null) out.second = mo; } }
      if (S.shops.length > 1 && !S.loans.length && !(S.L.inv > 0) && out.free == null) out.free = mo;
    }
    if (P.fudge) S.tax.prep = S.diff === 'br' ? 'rick' : 'diy'; for (const b of S.bills.slice()) if (S.cash > b.amt) { const f = W.fileTax(S, b.id, P.fudge && b.kind === 'income' ? W.taxDue(S, b) * .7 : W.taxDue(S, b)); if (f.ok && f.saved > 1) { out.lies = (out.lies || 0) + 1; out.net = (out.net || 0) + f.saved; } }
    if (S.L.lien > .5 && S.cash > S.L.lien * 1.5) W.payLien(S);
    const n = S.shops.length; W.tick(S); while (S.queue.length) W.resolveEvent(S, 0); if (S.shops.length < n) out.closed++; most = Math.max(most, S.shops.length);
    if (S.flags.audit) { out.busts++; out.net -= S.flags.audit.amt + S.flags.audit.pen + S.flags.audit.work; // what lying earned, minus what getting caught took back
      delete S.flags.audit; } if (S.fell) { out.broke = 1; S.fell = 0; break; }
  }
  out.shops = S.shops.length; out.worth = S.cash + (S.L.equip - S.L.ad) + S.L.dep + (S.L.bldg || 0) - (S.L.bad || 0) - S.loans.reduce((a, l) => a + l.bal, 0) - (S.L.lien || 0) - S.L.itp - S.L.stp - (S.L.nest || 0) - (S.L.pt || 0) + (S.L.pre || 0);  out.worth *= W.mine(S);
  const M = S.months.slice(1, 12); out.keep = M.reduce((a, m) => a + m.pl.ni, 0) / Math.max(1, M.reduce((a, m) => a + m.pl.rev, 0));
  out.books = S.months.every(m => Math.abs(m.bs.check) < 1 && Math.abs(m.cf.begin + m.cf.net - m.cf.end) < 1); return out;
}
const med = a => { a = a.slice().sort((x, y) => x - y); return a[a.length >> 1]; }, mo = x => x == null ? 'never' : 'month ' + (Math.floor(x) + 1), R = [], k = n => Math.round(n / 1000) + 'k', soon = (a, f) => { const v = a.map(f).filter(x => x != null); return v.length ? Math.min(...v) : null; };
for (const diff of MODES) for (const kind in PLAYERS) { const A = []; for (const type of ['pizza', 'bar', 'boutique']) for (let s = 1; s <= SEEDS; s++) A.push(play(kind, diff, type, s)); R.push(...A);
  console.log(diff.padEnd(2), kind.padEnd(8), `2nd shop ${mo(med(A.map(r => r.second == null ? 99 : r.second)) === 99 ? null : med(A.map(r => r.second == null ? 99 : r.second)))} | earliest building ${mo(soon(A, r => r.buy))} | first investor after ${soon(A, r => r.invest) ?? '-'} months, smallest slice ${Math.min(...A.map(r => r.minEq)) < 1 ? Math.round(100 * Math.min(...A.map(r => r.minEq))) + '%' : '-'} | keeps ${Math.round(100 * med(A.map(r => r.keep || 0)))}% | worth after ${YEARS}y ${k(med(A.map(r => r.worth || 0)))} | caught ${A.reduce((a, r) => a + r.busts, 0)} | shops lost ${A.reduce((a, r) => a + r.closed, 0)}`); }
let bad = 0; const rule = (phase, name, ok, got) => { const on = phase <= BUILT; if (on && !ok) bad++; console.log((on ? (ok ? 'PASS   ' : 'FAIL   ') : ok ? 'already ' : 'waiting ') + `(phase ${phase}) ${name}${got ? ': ' + got : ''}`); }, of = f => R.filter(f), minEq = { br: .1, n: .2, fb: .3 }, minMo = { br: 2, n: 6, fb: 9 };
rule(0, 'every robot could open a shop', R.every(r => !r.fail)); rule(0, 'books balance for every player', R.every(r => r.fail || r.books)); if (MODES.includes('br')) rule(0, 'Brain Rot never goes broke', of(r => r.diff === 'br').every(r => !r.closed));
rule(0, 'the skipper still gets somewhere', MODES.every(d => med(of(r => r.diff === d && r.kind === 'skipper').map(r => r.second == null ? 99 : r.second)) < 24), 'opens a 2nd shop within 2 years'); rule(0, 'nobody owns a building outright in year 1', R.every(r => r.outright == null || r.outright >= 12));
rule(2, 'nobody buys a building before a full year', R.every(r => r.buy == null || r.buy >= 12), 'earliest ' + mo(soon(R, r => r.buy)));
rule(2, 'investors never take less than the minimum', R.every(r => r.minEq >= minEq[r.diff] - 1e-6), 'smallest ' + Math.round(100 * Math.min(...R.map(r => r.minEq))) + '%'); rule(2, 'investors wait for the minimum months', R.every(r => r.invest == null || r.invest >= minMo[r.diff]), 'earliest after ' + soon(R, r => r.invest));
rule(2, 'nobody clean is debt-free with 2 shops before month 8 (Normal, Finance Bro)', of(r => r.diff !== 'br' && r.kind !== 'fraud').every(r => r.free == null || r.free >= 7), 'earliest ' + mo(soon(of(r => r.diff !== 'br'), r => r.free)));
for (const d of MODES) { const w = kind => med(of(r => r.diff === d && r.kind === kind).map(r => r.second == null ? 24 : r.second)); rule(2, `${d}: grinding mini-games is at most a third faster than skipping them`, w('grinder') >= w('skipper') * .66, `${w('grinder').toFixed(1)} vs ${w('skipper').toFixed(1)} months`); }
if (MODES.includes('fb')) { const keep = t => med(of(r => r.diff === 'fb' && r.kind === 'skipper' && r.type === t).map(r => r.keep)); for (const [t, a, b] of [['pizza', .05, .09], ['bar', .1, .15], ['boutique', .05, .1]]) rule(2, `Finance Bro ${t} keeps ${a * 100}-${b * 100}% of sales`, keep(t) >= a && keep(t) <= b, Math.round(keep(t) * 100) + '%');
  // measured on the lying itself: two whole playthroughs differ by luck far more than by one tax bill
  const F = of(r => r.kind === 'fraud' && r.diff === 'fb' && r.lies), ok = F.filter(r => !r.busts), hit = F.filter(r => r.busts), odds = F.reduce((a, r) => a + r.busts, 0) / F.reduce((a, r) => a + r.lies, 0); rule(3, 'Finance Bro fraud pays if you get away with it', ok.every(r => r.net > 0), `${ok.length} got away`); rule(3, 'Finance Bro fraud usually ends up costing you once you are caught', hit.length > 0 && med(hit.map(r => r.net)) < 0, `${hit.length} caught, typical result ${k(med(hit.map(r => r.net)))}`); rule(3, 'one lie is rarely caught (Finance Bro), but not never', odds > .03 && odds < .3, `${Math.round(odds * 100)}% of lies`); }
if (bad) { console.error(bad + ' robot rules failed'); process.exit(1); } console.log('Robots are happy with everything built so far.');
