// Makes the live-2-* saves: games as they look on the live site right before Update 2. Run ONCE, against the live engine: node tests/make-fixtures.js <path to that engine.js>
// Never regenerate these with a newer engine. They exist to prove old saves still open.
const fs = require('fs'), path = require('path'), g = {}, src = process.argv[2]; if (!src) throw new Error('give the path to the live engine.js');
new Function('window', 'globalThis', fs.readFileSync(src, 'utf8'))(g, g); const W = g.WSM, dir = path.join(__dirname, 'saves');
const give = (S, n) => { S.cash += n; S.L.cap += n; if (S.m.begin != null) S.m.cf.fin += n; };
function game(diff, type, seed, months, o) {
  o = o || {}; const S = W.newGame({ diff, seed, style: o.style || 'story', name: 'Live ' + type, founder: 'Friend' }); if (o.rich) give(S, o.rich); const L = S.city.tiles.filter(t => t.k === 'lease').sort((a, b) => W.localPop(S, b.x, b.y) - W.localPop(S, a.x, a.y));
  for (const t of L) if (S.cash - W.openCostAt(S, t, type) > 1500 && W.openShop(S, t.x, t.y, null, type).ok) break; S.popups = false; S.shops[0].camp = 'flyers';
  for (let h = 0; h < 720 * months; h++) { if (S.t % 240 === 12 && S.shops[0] && S.shops[0].emps.length < 3 && S.t > 720 * 1.2) { const c = S.board.find(c => !c.sk); if (c) W.hire(S, S.shops[0].id, c.id); } W.tick(S); while (S.queue.length) W.resolveEvent(S, 0); if (o.each) o.each(S); }
  S.popups = true; S.lastReal = 1; return S;
}
const need = (ok, what) => { if (!ok) throw new Error('fixture did not get there: ' + what); }, put = (n, S) => { need(S.shops.length && S.months.every(m => Math.abs(m.bs.check) < 1), n + ' books'); fs.writeFileSync(path.join(dir, `live-2-${n}.json`), JSON.stringify(S)); console.log(n, 'month', S.months.length + 1, 'cash', Math.round(S.cash), 'emps', S.shops[0].emps.length); };
let seed = 20; for (const diff of ['br', 'n', 'fb']) for (const type of ['pizza', 'bar', 'boutique']) put(`${diff}-${type}`, game(diff, type, seed++, 4.4));
for (const diff of ['n', 'fb']) { const S = game(diff, 'pizza', seed++, 5.3, { style: 'sandbox', rich: 400000 }); need(W.buyBuilding(S, S.shops[0].id).ok, 'building'); W.simulate(S, 900, { autoEvents: true }); S.popups = true; need(S.shops[0].own && S.loans.some(l => l.mort), 'mortgage'); put(`${diff}-owner`, S); }
for (const diff of ['n', 'fb']) { let S, r; for (let i = 0; i < 40; i++) { S = game(diff, 'bar', seed++, 4.5, { style: 'sandbox' }); r = W.makeOffer(S, 'gail', 3); if (r.offer) break; } need(r.offer, 'offer'); W.acceptOffer(S, r.offer); W.simulate(S, 800, { autoEvents: true }); S.popups = true; need(S.cap.length === 2 && S.L.inv > 0, 'investor'); put(`${diff}-investor`, S); }
{ let S; for (let i = 0; i < 60; i++) { S = game('fb', 'boutique', seed++, 9, { style: 'sandbox', rich: 90000, each: S => { for (const b of S.bills.slice()) W.fileTax(S, b.id, b.amt * .5); } }); if (S.shops.length && S.L.lien > .5) break; } need(S.L.lien > .5, 'lien'); put('fb-lien', S); }
{ let S; for (let i = 0; i < 60; i++) { S = game('n', 'pizza', seed++, 11, { style: 'sandbox', rich: 90000, each: S => { for (const b of S.bills.slice()) W.fileTax(S, b.id, b.amt * .6); } }); if (S.shops.length && S.hush.length && S.L.hid > 1) break; } need(S.hush.length && S.L.hid > 1, 'fudge'); put('n-fudge', S); }
