/* Wall Street Mogul — simulation engine (no DOM). */
(function (root) {
'use strict';

const DIFF = {
  br: { label: 'Brain Rot',   cash: 150000, nest: 9000, demand: 1.25, salesTax: 0,     payrollTax: 0,      incomeTax: 0,    simpleTax: 0.05, events: 0.20, loanRate: 0.06,  wage: 16 },
  n:  { label: 'Normal',      cash: 105000, nest: 17000, demand: 0.92,  salesTax: 0.06,  payrollTax: 0,      incomeTax: 0,    simpleTax: 0.10, events: 0.25, loanRate: 0.08,  wage: 18 },
  fb: { label: 'Finance Bro', cash: 98000, nest: 24000, demand: 0.82, salesTax: 0.095, payrollTax: 0.0765, incomeTax: 0.21, simpleTax: 0,    events: 0.30, loanRate: 0.095, wage: 20 }
};
const QUAL = [
  { name: 'Basic',   cogs: 4.5, f: 0.85 },
  { name: 'Classic', cogs: 6.0, f: 1.0 },
  { name: 'Premium', cogs: 8.5, f: 1.22 }
];
/* ---------- balance knobs (tune with: node tests/pace.js) ---------- */
const BAL = { // how busy each business type is, on top of DIFF.demand
  br: { pizza: 1.35, bar: 1.9, boutique: 1.3, ecom: 1 }, n: { pizza: 1.4, bar: 2.5, boutique: 1.7, ecom: 1 }, fb: { pizza: 1.75, bar: 2.95, boutique: 2.05, ecom: 1 } };
const EXPAND = { br: 5.2, n: 7, fb: 4 };        // buildout multiplier once you already run a shop: no secondhand ovens this time
const RUSH_PAY = { br: 0.5, n: 0.3, fb: 0.25 }; // share of a rush that is truly extra sales (the crew would have caught the rest)
const CREDIT = { br: { extra: 0.03, months: 6, base: 120000 }, n: { extra: 0.08, months: 18, base: 60000 }, fb: { extra: 0.10, months: 24, base: 50000 } };
const REF_PRICE = 16;
// power, water, insurance, trash and card fees. Grows with how busy you are.
const BILLS = { br: .14, n: .175, fb: .27 }, BILLX = { br: { bar: .07 }, n: { bar: .11 }, fb: { bar: .155, boutique: -.05 } }, OLDBILL = { br: .14, n: .175, fb: .2 },
  // games from before Update 2 move to the new costs over six months instead of overnight
  billRate = (S, s) => { const now = BILLS[S.diff] + (BILLX[S.diff][s.type] || 0); if (S.flags.ease == null) return now; const was = OLDBILL[S.diff] + (s.type === 'bar' ? .07 : 0); return was + (now - was) * Math.min(1, Math.max(0, (S.t - S.flags.ease) / 4320)); },
  bills = (S, s) => s.type === 'ecom' ? Math.round(180 + .06 * (s.dayLog || []).slice(-30).reduce((a, b) => a + b, 0) * s.price * 30 / Math.max(1, Math.min(30, (s.dayLog || []).length))) : Math.round(UTIL + billRate(S, s) * (s.dayLog || []).slice(-30).reduce((a, b) => a + b, 0) * s.price * 30 / Math.max(1, Math.min(30, (s.dayLog || []).length)));
const OPEN = 11, CLOSE = 23;                    // open 11:00 to 23:00
const HOUR_W = { 11: .7, 12: 1.5, 13: 1.3, 14: .7, 15: .5, 16: .6, 17: 1.0, 18: 1.6, 19: 1.6, 20: 1.2, 21: .9, 22: .7 };
const EQUIP_COST = 12000, DEP_MONTHS = 84, UTIL = 1400;
const TYPES = {
  pizza: { label: 'Pizza shop', unit: 'pizza', units: 'pizzas', icon: '\u{1F355}', art: 'pizza', ref: 16, price: 18, open: 11, close: 23,
    dow: [.8, .8, .85, .95, 1.5, 1.55, 1.2],
    w: { 11: .7, 12: 1.5, 13: 1.3, 14: .7, 15: .5, 16: .6, 17: 1.0, 18: 1.6, 19: 1.6, 20: 1.2, 21: .9, 22: .7 }, conv: .0182, perStaff: 6.5, equip: 62000,
    qual: [{ name: 'Basic', cogs: 4.5, f: .85 }, { name: 'Classic', cogs: 6, f: 1 }, { name: 'Premium', cogs: 8.5, f: 1.22 }],
    worker: 'cook', workers: 'cooks', gear: 'Oven', gearNote: 'more pizzas per hour', blurb: 'Lunch and dinner crowds. Cheap to make, and EVERYBODY wants some.',
    rush: [[11, 14, 'Lunch rush'], [17, 21, 'Dinner rush']], crime: 1 },
  bar: { label: 'Bar', unit: 'drink', units: 'drinks', icon: '\u{1F378}', art: 'bar', ref: 12, price: 13, open: 16, close: 27,
    dow: [.8, .85, .95, 1.3, 6, 6, 1],
    w: { 16: .5, 17: 1.0, 18: 1.2, 19: .9, 20: .8, 21: 1.1, 22: 1.4, 23: 1.6, 24: 1.5, 25: 1.0, 26: .5 }, conv: .0111, perStaff: 28, equip: 68000,
    qual: [{ name: 'Well', cogs: 2.2, f: .85 }, { name: 'Call', cogs: 3.1, f: 1 }, { name: 'Top shelf', cogs: 4.4, f: 1.22 }],
    worker: 'bartender', workers: 'bartenders', gear: 'Bar setup', gearNote: 'more drinks per hour', blurb: 'Open 4 PM to 3 AM. Quiet weeknights, wild weekends. Friday and Saturday pay for everything.',
    rush: [[16, 19, 'Happy hour'], [21, 26, 'Late-night rush']], crime: 1.6 },
  boutique: { label: 'Boutique', unit: 'sale', units: 'sales', icon: '\u{1F457}', art: 'boutique', ref: 45, price: 48, open: 10, close: 20,
    w: { 10: .5, 11: .8, 12: 1.1, 13: 1.2, 14: 1.1, 15: 1.0, 16: 1.0, 17: 1.4, 18: 1.5, 19: 1.0 }, dow: [.75, .75, .8, .9, 1.15, 1.9, 1.5], conv: .0083, perStaff: 3.4, equip: 60000,
    qual: [{ name: 'Fast fashion', cogs: 16, f: .85 }, { name: 'Curated', cogs: 22, f: 1 }, { name: 'Designer', cogs: 31, f: 1.22 }],
    worker: 'stylist', workers: 'stylists', gear: 'Fixtures', gearNote: 'more shoppers helped per hour', blurb: 'Fewer customers, bigger tickets. Daytime hours, calm nights.',
    rush: [[12, 15, 'Lunch shoppers'], [17, 20, 'After-work rush']], crime: 0.8 },
  // no foot traffic: ads bring the orders, and every order comes out of stock you already paid for
  ecom: { label: 'Online store', unit: 'order', units: 'orders', icon: '\u{1F4E6}', art: 'ecom', ref: 28, price: 28, open: 9, close: 21,
    w: { 9: .6, 10: .8, 11: 1, 12: 1.3, 13: 1.1, 14: .9, 15: .8, 16: .9, 17: 1, 18: 1.1, 19: 1.4, 20: 1.1 }, dow: [1, .95, .95, 1, 1, 1.05, 1.2], conv: 0, perStaff: 11, equip: 9000,
    qual: [{ name: 'Cheap', cogs: 5.6, f: .85 }, { name: 'Good', cogs: 7, f: 1 }, { name: 'Fancy', cogs: 9.5, f: 1.22 }],
    worker: 'packer', workers: 'packers', gear: 'Packing station', gearNote: 'more orders packed per hour', blurb: 'No storefront. Ads bring the orders. You buy the stock first and hope.',
    rush: [[11, 14, 'Morning pickup'], [17, 20, 'Evening pickup']], crime: .5 }
};
const PRODUCTS = {
  candles: { name: 'Candles', ref: 28, cost: 7, ret: .03, cac: 9, note: 'They all smell like \u201cTuesday.\u201d People LOVE Tuesday.' },
  skin: { name: 'Skincare', ref: 36, cost: 9, ret: .07, cac: 12, note: 'Six steps. You sell five of them.' },
  cases: { name: 'Phone cases', ref: 22, cost: 4, ret: .08, cac: 7, note: 'Every time a new phone comes out, you own 400 of the old one.' },
  tees: { name: 'T-shirts', ref: 30, cost: 8, ret: .22, cac: 7.5, note: 'A medium fits nobody. They all come back.' },
  hats: { name: 'Hats', ref: 32, cost: 9, ret: .1, cac: 9, note: 'One size fits most. \u201cMost\u201d is doing a lot.' } };
const PLACES = { back: { name: 'The back of your boutique', cap: 500, equip: 6000, rent: { br: 0, n: 0, fb: 0 } }, cowork: { name: 'Coworking space', cap: 350, equip: 9000, rent: { br: 400, n: 650, fb: 900 } }, ware: { name: 'Small warehouse', cap: 5000, equip: 42000, rent: { br: 2500, n: 3600, fb: 5000 } } };
const SHIP = 5.5, ECOM = { br: 1.35, n: 1, fb: .82 }, _ec = {};
const ecT = k => _ec[k] || (_ec[k] = Object.assign({}, TYPES.ecom, { ref: PRODUCTS[k].ref, price: PRODUCTS[k].ref, qual: TYPES.ecom.qual.map((q, i) => ({ name: q.name, f: q.f, cogs: Math.round(PRODUCTS[k].cost * [.8, 1, 1.35][i] * 100) / 100 })) }));
function busy(S, s) { return D_(S).demand * (BAL[S.diff] || BAL.n)[s.type || 'pizza']; }
function T_(s) { return s && s.type === 'ecom' ? ecT(PRODUCTS[s.prod] ? s.prod : 'candles') : TYPES[(s && s.type) || 'pizza']; }
function hh(T, h) { return h < T.open ? h + 24 : h; }
function isOpen(s, h) { const T = T_(s), x = hh(T, h); return x >= T.open && x < T.close; }
function anyOpen(S, h) { return S.shops.length ? S.shops.some(s => isOpen(s, h)) : (h >= OPEN && h < CLOSE); }
function rushWin(s, h) { const T = T_(s), x = hh(T, h); const i = T.rush.findIndex(r => x >= r[0] && x < r[1]); return i < 0 ? null : { k: i, label: T.rush[i][2] }; }
function qualOf(s) { return T_(s).qual[s.q]; }
const W = 10, H = 10;
// people who live or work on each block, by building style (what the info card shows)
const POP = { highrise: 900, row: 320, town: 260, condo: 640, garden: 420, pastel: 180, house: 60, tower: 1400, stone: 1100, glass: 950, hq: 1600, gov: 800, biz: 40 };
const RESK = { apt: 1, house: 1 }, WORKK = { office: 1, gov: 1, biz: 1 };
const RES = {}, WORK = {}; // kept for older callers
const DENS = 0.13;        // turns block populations into shop-level demand (tuned so balance matches the tested economy)
const MKT = {
  flyers:     { label: 'Flyers and door hangers', perDay: 60,  cap: 40, gain: 2.4, star: 3 },
  social:     { label: 'Instaglam ads',           perDay: 190, cap: 65, gain: 3.8, star: 7 },
  influencer: { label: 'Local influencer',        perDay: 480, cap: 85, gain: 5.5, star: 12 }
};
const SPONSOR_COST = 2500;

/* ---------- shop upgrades ---------- */
// cap: true means it's equipment on the balance sheet; the rest is a one-time cost. d = more customers, r = pull on stars.
const UPGRADES = {
  pizza: [
    { k: 'decor', icon: '🪴', name: 'Booths and good lighting', cost: 1800, d: .04, r: 5, cap: true, note: 'People stop calling it "that pizza place."' },
    { k: 'sign', icon: '💡', name: 'Neon slice sign', cost: 1400, d: .05, r: 2, cap: true, note: 'Visible from the Metro and probably from space.' },
    { k: 'seat', icon: '⛱️', name: 'Sidewalk tables', cost: 2600, d: .06, r: 3, cap: true, note: 'Dogs, strollers, first dates. All welcome.' },
    { k: 'menu1', icon: '🧄', name: 'Garlic knots', cost: 900, d: .03, r: 3, note: 'Nobody has ever ordered just one.' },
    { k: 'menu2', icon: '🍨', name: 'Tiramisu by somebody\u2019s nonna', cost: 1500, d: .04, r: 5, note: 'It\u2019s Trevor. Trevor is the nonna.' } ],
  bar: [
    { k: 'decor', icon: '🛋️', name: 'Velvet booths', cost: 2600, d: .04, r: 5, cap: true, note: 'Wipes clean. Don\u2019t ask why that matters.' },
    { k: 'sign', icon: '💡', name: 'Pink neon sign', cost: 1800, d: .05, r: 2, cap: true, note: 'It says "bad decisions." Everyone takes a selfie.' },
    { k: 'seat', icon: '⛱️', name: 'Patio', cost: 3800, d: .06, r: 3, cap: true, note: 'Makes patio season a real season.' },
    { k: 'menu1', icon: '🍹', name: 'Signature cocktails', cost: 1200, d: .04, r: 4, note: 'One has smoke in it. That one\u2019s $4 more.' },
    { k: 'menu2', icon: '🍟', name: 'Late-night fries', cost: 1500, d: .04, r: 4, note: 'Saves lives after midnight.' } ],
  boutique: [
    { k: 'decor', icon: '🪞', name: 'Flattering mirrors', cost: 2200, d: .04, r: 5, cap: true, note: 'Best investment in retail history.' },
    { k: 'sign', icon: '💡', name: 'Gold window lettering', cost: 1600, d: .05, r: 2, cap: true, note: 'Looks expensive. Was, a little.' },
    { k: 'seat', icon: '🛋️', name: 'Boyfriend couch', cost: 1500, d: .05, r: 3, cap: true, note: 'They sit. She shops. Everybody wins.' },
    { k: 'menu1', icon: '👒', name: 'Accessories wall', cost: 1400, d: .04, r: 3, note: 'Nobody needs a third tote. And yet.' },
    { k: 'menu2', icon: '👗', name: 'Your own clothing line', cost: 3200, d: .06, r: 5, note: 'Your name on the tag. Your mom bought six.' } ],
  ecom: [
    { k: 'decor', icon: '\u{1F4F8}', name: 'Real product photos', cost: 1600, d: .06, r: 5, cap: true, note: 'You can finally see what it is.' },
    { k: 'sign', icon: '\u{1F5A5}', name: 'A website that loads', cost: 2400, d: .07, r: 3, cap: true, note: 'It used to take a while. People left. People had kids.' },
    { k: 'seat', icon: '\u{1F381}', name: 'Pretty boxes', cost: 1200, d: .04, r: 5, note: 'They film themselves opening it. Free ads.' },
    { k: 'menu1', icon: '\u{1F4AC}', name: 'Somebody to answer messages', cost: 900, d: .03, r: 4, note: '\u201cWhere is my order\u201d is most of the job.' },
    { k: 'menu2', icon: '\u{1F69A}', name: 'Faster shipping', cost: 2000, d: .06, r: 4, note: 'Two days. Nobody knows why they need it in two days.' } ]
};
const UP_COST = { br: 1.5, n: 2.5, fb: 2.8 };
const upsOf = s => UPGRADES[s.type || 'pizza'];
const hasUp = (s, k) => (s.ups || []).includes(k);
const upSum = (s, f) => upsOf(s).reduce((a, u) => a + (hasUp(s, u.k) ? u[f] : 0), 0);
const upCost = (S, u) => Math.round(u.cost * (UP_COST[S.diff] || 1) / 50) * 50;
function buyUpgrade(S, s, k) {
  const u = upsOf(s).find(x => x.k === k); if (!u || hasUp(s, k)) return { ok: false, msg: 'You already have that.' };
  const c = upCost(S, u); if (S.flags.frozen > S.t) return { ok: false, msg: FROZEN }; if (S.cash < c) return { ok: false, msg: `${u.name} costs ${money(c)}.` };
  if (u.cap) { S.cash -= c; S.L.equip += c; s.eq += c; S.m.cf.inv -= c; } else expense(S, 'other', c);
  s.ups = (s.ups || []).concat(k); s.rep = clamp(s.rep + u.r, 0, 100); s.aw = clamp(s.aw + 100 * u.d, 0, 100);
  if (s.own) s.upAdd = (s.upAdd || 0) + c; milestone(S, 'S1');
  log(S, `${s.name} got ${u.name.toLowerCase()}. ${u.note}`, 'good'); return { ok: true, u };
}

/* ---------- seasons ---------- */
// from/to are days of a 360-day year (month * 30 + day - 1, January = 0). mul changes how many customers show up.
const doy = (m, d) => (m - 1) * 30 + d - 1;
const SEASONS = {
  pizza: [
    { k: 'diet', name: 'New Year diets', icon: '🥗', from: doy(1, 2), to: doy(1, 24), mul: .82, soon: 'Everyone\u2019s about to discover salad. Go easy on staff for a few weeks.' },
    { k: 'game', name: 'The Big Game Sunday', icon: '🏈', from: doy(2, 5), to: doy(2, 8), mul: 1.6, soon: 'The whole city orders pizza at the same time. Staff up.' },
    { k: 'grad', name: 'Graduation parties', icon: '🎓', from: doy(5, 10), to: doy(5, 24), mul: 1.2, soon: 'Every cousin in Fairfax is graduating. They all want pizza.' },
    { k: 'recess', name: 'Congress leaves town', icon: '🏖️', from: doy(8, 4), to: doy(8, 28), mul: .87, soon: 'August. The Hill empties out and so does your lunch line.' },
    { k: 'spooky', name: 'Halloween week', icon: '🎃', from: doy(10, 26), to: doy(10, 30), mul: 1.4, soon: 'Parents don\u2019t cook on Halloween. Be ready.' } ],
  bar: [
    { k: 'dry', name: 'Dry January', icon: '🚱', from: doy(1, 2), to: doy(1, 28), mul: .76, soon: 'Everyone\u2019s "taking a break." Save some cash.' },
    { k: 'green', name: 'Green Beer Week', icon: '🍀', from: doy(3, 13), to: doy(3, 18), mul: 1.45, soon: 'The interns are coming. All of them.' },
    { k: 'patio', name: 'Patio season', icon: '☀️', from: doy(6, 1), to: doy(8, 20), mul: 1.12, seat: .12, soon: 'Sunny hours, thirsty people. A patio doubles the effect.' },
    { k: 'spooky', name: 'Halloween weekend', icon: '🎃', from: doy(10, 27), to: doy(10, 30), mul: 1.5, soon: 'Forty-one people dressed as the same meme need drinks.' },
    { k: 'nye', name: 'New Year\u2019s Eve week', icon: '🎆', from: doy(12, 26), to: doy(12, 30), mul: 1.6, soon: 'The biggest week of the year. Get extra hands.' } ],
  boutique: [
    { k: 'returns', name: 'Returns season', icon: '📦', from: doy(1, 2), to: doy(1, 28), mul: .74, soon: 'January. They come in, but only to bring things back.' },
    { k: 'love', name: 'Valentine\u2019s week', icon: '💘', from: doy(2, 8), to: doy(2, 14), mul: 1.3, soon: 'Panicked boyfriends are your best customers.' },
    { k: 'prom', name: 'Prom and wedding season', icon: '💃', from: doy(4, 12), to: doy(5, 12), mul: 1.18, soon: 'Every guest needs a dress nobody has seen before.' },
    { k: 'school', name: 'Back to the office', icon: '👜', from: doy(9, 2), to: doy(9, 16), mul: 1.2, soon: 'New season, new blazers.' },
    { k: 'gifts', name: 'Holiday shopping', icon: '🎁', from: doy(11, 24), to: doy(12, 24), mul: 1.4, soon: 'The month that pays for the other eleven. Staff up.' } ],
  ecom: [
    { k: 'returns', name: 'Returns season', icon: '\u{1F4E6}', from: doy(1, 2), to: doy(1, 24), mul: .78, soon: 'Everybody is sending it back. Everybody.' },
    { k: 'love', name: 'Gift week', icon: '\u{1F498}', from: doy(2, 5), to: doy(2, 12), mul: 1.3, soon: 'They remembered at the last minute. Again.' },
    { k: 'broke', name: 'Broke Friday', icon: '\u{1F6D2}', from: doy(11, 24), to: doy(11, 30), mul: 2.3, soon: 'Everybody\u2019s broke and they\u2019re ALL shopping. Buy stock now.' },
    { k: 'gifts', name: 'Holiday orders', icon: '\u{1F381}', from: doy(12, 1), to: doy(12, 20), mul: 1.6, soon: 'It has to get there by the 25th. Every message will say that.' } ]
};
function dayOfYear(S, plus) { return (60 + Math.floor(S.t / 24) + (plus || 0)) % 360; } // the game starts March 1
function seasonAt(S, type, plus) { const d = dayOfYear(S, plus); return (SEASONS[type || 'pizza']).find(x => d >= x.from && d <= x.to) || null; }
function seasonEffect(S, x, s) { const m = x.mul + (x.seat && s && hasUp(s, 'seat') ? x.seat : 0); return S.diff === 'br' && m < 1 ? 1 - (1 - m) / 2 : m; } // slow seasons are half as slow on Brain Rot
function seasonMul(S, s) { const x = seasonAt(S, s.type); return x ? seasonEffect(S, x, s) : 1; }
function nextSeason(S, type) { for (let i = 1; i < 360; i++) { const x = seasonAt(S, type, i); if (x && !(seasonAt(S, type) === x)) return { s: x, days: i }; } return null; }
// temps: extra hands for one busy season. They leave when it ends.
const TEMP_COST = { br: 600, n: 1500, fb: 1900 };
const seasonKey = (S, x, plus) => x.k + Math.floor((60 + Math.floor(S.t / 24) + (plus || 0)) / 360);
function prepFor(S, s) { const now = seasonAt(S, s.type), nx = nextSeason(S, s.type); if (now && now.mul > 1) return { s: now, key: seasonKey(S, now), days: 0 }; return nx && nx.s.mul > 1 && nx.days <= 10 ? { s: nx.s, key: seasonKey(S, nx.s, nx.days), days: nx.days } : null; }
function hireTemps(S, s) {
  const p = prepFor(S, s), c = TEMP_COST[S.diff] || 600; if (!p) return { ok: false, msg: 'No busy season coming up.' };
  if (s.temps === p.key) return { ok: false, msg: 'Your temps are already booked.' };
  if (S.cash < c) return { ok: false, msg: `Temps cost ${money(c)}.` };
  expense(S, 'wages', c); s.temps = p.key; log(S, `Booked temps at ${s.name} for ${p.s.name}. 40% more hands while it lasts.`, 'good'); return { ok: true };
}
function tempsOn(S, s) { const x = seasonAt(S, s.type); return !!(x && s.temps === seasonKey(S, x)); }
function seasonDay(S) { // called right after a new day starts
  for (const type of new Set(S.shops.map(s => s.type || 'pizza'))) {
    const now = seasonAt(S, type), was = seasonAt(S, type, -1), nx = seasonAt(S, type, 7), pre = seasonAt(S, type, 6);
    if (nx && nx !== pre) log(S, `${nx.icon} ${nx.name} starts in a week. ${nx.soon}`, nx.mul > 1 ? 'good' : 'bad');
    if (now && now !== was) log(S, `${now.icon} ${now.name} is here. Expect about ${Math.round(Math.abs(seasonEffect(S, now) - 1) * 100)}% ${now.mul > 1 ? 'more' : 'fewer'} customers.`, now.mul > 1 ? 'good' : 'bad');
    if (was && was !== now) log(S, `${was.name} is over.${was.mul < 1 ? ' You made it.' : ''}`);
  }
}

/* ---------- daily challenge ---------- */
const PRIZE = { br: 500, n: 150, fb: 120 };
const CHALLENGES = {
  streak: { t: (S, g) => S.diff === 'br' ? online(S) ? `${g} orders in a row. Don\u2019t run out. Don\u2019t blink.` : `${g} happy customers in a row. No walkouts. Don\u2019t blink.` : online(S) ? `Ship ${g} orders in a row without running out` : `Serve ${g} walk-ins in a row with no walkouts` , goal: (S, avg) => Math.max(5, Math.round(avg * .5 / 5) * 5) },
  clean: { t: S => S.diff === 'br' ? 'Play one rush without messing up an order. You got this. Probably.' : 'Play a rush with zero wrong orders', goal: () => 1 },
  sales: { t: (S, g) => S.diff === 'br' ? `Make ${money(g)} today. Number go up.` : `Beat your daily average: ${money(g)} in sales today`, goal: (S, avg, rev) => Math.max(100, Math.round(rev * 1.08 / 10) * 10) },
  crowd: { t: (S, g) => S.diff === 'br' ? `${g} orders in one rush. Fast hands, bestie.` : `Serve ${g} orders in a single rush`, goal: S => S.diff === 'br' ? 4 : S.diff === 'n' ? 6 : 7 },
  smooth: { t: (S, g) => S.diff === 'br' ? online(S) ? 'Get through a whole day without running out of stuff' : 'Get through a whole day with almost nobody storming out' : online(S) ? `Miss no more than ${g} order${g === 1 ? '' : 's'} today` : `Finish the day with no more than ${g} walkout${g === 1 ? '' : 's'}`, goal: (S, avg) => Math.max(1, Math.round(avg * .04)) }
};
function newChallenge(S) {
  if (!S.shops.length) { S.daily = null; return; }
  const d = S.days.slice(-7), n = Math.max(1, d.length), avg = d.reduce((a, x) => a + x.pizzas, 0) / n || 30, rev = d.reduce((a, x) => a + x.rev, 0) / n || 400;
  const pool = Object.keys(CHALLENGES).filter(k => !S.daily || k !== S.daily.k), k = pool[Math.floor(rng(S) * pool.length)];
  S.daily = { day: Math.floor(S.t / 24), k, goal: CHALLENGES[k].goal(S, avg, rev), p: 0 };
}
function winChallenge(S) {
  const c = S.daily; if (!c || c.done) return; c.done = 1; const amt = PRIZE[S.diff] || 40;
  S.cash += amt; S.m.rev += amt; S.m.cf.op += amt; S.stats.daily = (S.stats.daily || 0) + 1; S.shops.forEach(s => { s.rep = clamp(s.rep + .5, 0, 100); });
  log(S, `Tax Pap\u00ed\u2019s daily challenge: done! ${money(amt)} in tips and a little extra love in the reviews.`, 'good');
}
function challengeHour(S, served, lost) {
  const c = S.daily; if (!c || c.done) return;
  if (c.k === 'streak') { c.p = lost ? 0 : c.p + served; if (c.p >= c.goal) winChallenge(S); }
  if (c.k === 'sales') { c.p = Math.round(S.today.rev); if (c.p >= c.goal) winChallenge(S); }
  if (c.k === 'smooth') c.p = S.today.lost;
}
const challengeText = S => S.daily ? CHALLENGES[S.daily.k].t(S, S.daily.goal) : '';

/* ---------- rng ---------- */
function rng(S) { // mulberry32 on S.seed
  let t = (S.seed = (S.seed + 0x6D2B79F5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r2 = v => Math.round(v * 100) / 100;

/* ---------- city ---------- */
// A Northern Virginia / DC style grid: glass and stone towers downtown around the Metro,
// rowhouses, condos and townhouses in the ring, single-family homes on the edge. Every block has streets on all sides.
const OFF_V = ['tower', 'stone', 'glass', 'hq'];
// Each quarter has its own look, the way DC neighborhoods do: colonial brick, bay-front rowhouses, painted rows, newer condos.
const HOOD = (x, y) => y < 5 ? (x < 5 ? ['row', 'row', 'highrise', 'condo'] : ['condo', 'highrise', 'garden', 'condo']) : (x < 5 ? ['town', 'row', 'garden', 'highrise'] : ['pastel', 'pastel', 'condo', 'highrise']);
function pick(S, a) { return a[Math.floor(rng(S) * a.length)]; }
function zone(x, y) { const d = Math.max(Math.abs(x - 4.5), Math.abs(y - 4.5)); return d < 2 ? 'core' : d < 4 ? 'mid' : 'edge'; }
// S.v stays 1 forever (older versions refuse anything else). S.up counts upgrades: missing = first playable version, 1 = Update 1.
// Upgrades only fill in what's missing, so running this twice changes nothing.
const UP = 2;
function migrate(S) {
  for (const s of S.shops) {
    if (!s.type) s.type = 'pizza';
    if (!s.ups) s.ups = [];
    if (!s.emps) { s.founder = s.id === S.shops[0].id; s.emps = []; const n = Math.max(0, s.staff - (s.founder ? 1 : 0)); for (let i = 0; i < n; i++) s.emps.push(Object.assign(newEmp(S, 'worker', 3), { sk: false })); syncStaff(S, s); }
  }
  S.L.inv = S.L.inv || 0; S.L.ap = S.L.ap || 0; S.inv = S.inv || { met: ['gail'], cool: {} }; if (!S.board) refreshBoard(S);
  if (!S.rivals) { S.rivals = []; if (S.rival) { S.rivals.push({ id: S.nextId++, type: 'pizza', x: S.rival.x, y: S.rival.y, str: .8, rent: 8500, since: S.t, cash: 40000, last: 0 }); S.flags.rivalAt = S.t; } }
  if (!S.tax) { S.tax = { plan: 'q', prep: 'prep', fudge: false, ask: S.diff === 'fb' }; S.bills = []; S.hush = []; S.L.hid = 0; S.L.lien = 0; } // taxes start from today: nobody gets a surprise bill for the past
  S.L.nest = S.L.nest || 0; // saves from before this never owe it
  for (const r of S.rivals) if (r.boss === 'Edda Cheddar') r.boss = 'Dominic Crust'; for (const c of S.board || []) if (c.name === 'Edda' || c.name === 'Erica') c.name = c.name === 'Edda' ? 'Renee' : 'Monet';
  if (!S.rates) S.rates = { sales: 0, income: 0, permit: 0 };
  if (!S.L.bldg) { S.L.bldg = 0; S.L.bad = 0; }
  if (!S.story.got) { S.story.ch = S.story.done ? 2 : 1; S.story.got = []; if (S.story.done) S.story.step = 0; S.story.done = false; } // finished Chapter 1 before the update? Chapter 2 starts now
  if (S.econ !== 2) { // the big money update: rents, sales and buildouts got realistic, so everybody's savings scale up too
    S.econ = 2; const old = { br: 40000, n: 25000, fb: 15000 }[S.diff] || 25000;
    if (S.t > 0 || S.shops.length) { const gift = D_(S).cash - old; S.cash += gift; S.L.cap += gift; if (S.m.begin != null) S.m.cf.fin += gift; /* in month one the opening balance is read from L.cap, so it is already counted */ log(S, `Prices in the city got real, so your savings did too: ${money(gift)} added to your account. Your lease keeps its old rent.`, 'good'); }
    if (S.t > 0) for (const t of S.city.tiles) if (t.k === 'lease' && t.rent) { t.rent = Math.round(t.rent * 2.7 / 100) * 100; if (t.base) t.base = Math.round(t.base * 2.7 / 100) * 100; }
    S.shops.forEach(s => { s.vet = 19; }); (S.rivals || []).forEach(r => { r.rent = Math.round((r.rent || 3400) * 2.5); r.cash = Math.max(r.cash || 0, 120000); });
  }
  // Update 2. Buildings and investor deals people already have stay exactly as they were; property tax and repairs start from today
  S.tips = S.tips || {}; S.played = S.played || {}; S.m.prop = S.m.prop || 0; for (const k of ['pt', 'pre', 'stock']) S.L[k] = S.L[k] || 0; if (!S.w) S.w = {}; if (!S.inv.mood) S.inv.mood = {}; if (S.office == null) S.office = 0;
  if (!PREP[S.tax.prep] && S.tax.prep !== 'auto') S.tax.prep = S.diff === 'br' ? 'auto' : 'hood';
  for (const s of S.shops) if (s.own && s.val == null) { s.val = s.own; s.payT = S.diff === 'br' ? 'auto' : 'm'; s.pt = 0; s.pre = 0; s.fixAt = S.t; }
  if (!S.ms) { S.ms = {}; if (S.t > 0 && S.shops.length) { S.news2 = 1; S.flags.old2 = 1; S.flags.ease = S.t; if (S.shops.some(s => s.ups.length || s.oven)) S.ms.S1 = 1; if (S.shops.some(s => s.emps.some(e => e.role === 'manager'))) S.ms.S2 = 1; if (S.shops.length > 1) S.ms.S7 = 1; if (S.months.length > 2 && S.months.slice(-3).every(m => m.pl.ni > 0)) S.ms.S5 = 1; } }
  for (const k of ['log', 'later', 'echo', 'feed', 'queue']) if (S[k] && /Tax Mam|Linda Park/.test(JSON.stringify(S[k]))) S[k] = JSON.parse(JSON.stringify(S[k]).replace(/Tax Mam[\u00edi]/g, 'Tax Pap\u00ed').replace(/Linda Park/g, 'Vivian Park'));
  if (S.cap) for (const c of S.cap) if (c.who === 'Linda Park') c.who = 'Vivian Park';
  S.up = UP;
  return S;
}
// Plays two days on a throwaway copy. Throws if the save would crash the game, so the UI can refuse it before touching anything.
function testDrive(S) { const c = JSON.parse(JSON.stringify(S)); simulate(c, 48, { autoEvents: true }); if (!Number.isFinite(c.cash)) throw new Error('bad cash'); }
function makeCity(S) {
  const tiles = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const z = zone(x, y); let t = { x, y, k: 'apt', v: pick(S, HOOD(x, y)) };
    if (z === 'core') t = { x, y, k: 'office', v: pick(S, OFF_V) };
    if (z === 'edge') t = rng(S) < 0.62 ? { x, y, k: 'house', v: 'house' } : { x, y, k: 'apt', v: pick(S, HOOD(x, y).slice(0, 1).concat('town')) };
    tiles.push(t);
  }
  const T = (x, y) => tiles[y * W + x];
  const set = (t, k, v, extra) => { t.k = k; t.v = v || k; Object.assign(t, extra || {}); };
  const pool = pred => tiles.filter(t => !t.fixed && pred(t));
  const take = (pred, k, v, extra) => { const c = pool(pred); if (!c.length) return null; const t = c[Math.floor(rng(S) * c.length)]; set(t, k, v, extra); t.fixed = 1; return t; };
  const core = t => zone(t.x, t.y) === 'core', mid = t => zone(t.x, t.y) === 'mid', edge = t => zone(t.x, t.y) === 'edge';
  set(T(4, 4), 'transit', 'metro'); T(4, 4).fixed = 1;            // the Metro stop downtown
  take(t => mid(t) && t.x <= 2 && t.y >= 3 && t.y <= 6, 'transit', 'metro');
  take(t => mid(t) && t.x >= 6 && t.y >= 7, 'transit', 'metro');
  take(t => mid(t) && t.y <= 2 && t.x >= 5, 'transit', 'metro');
  take(core, 'gov', 'gov');                                       // a county building with a dome
  take(core, 'garage', 'garage');
  take(t => mid(t) && (t.x === 1 || t.x === 8 || t.y === 1 || t.y === 8), 'park', 'park');
  take(mid, 'park', 'park');
  take(edge, 'church', 'church');
  for (let i = 0; i < 4; i++) take(mid, 'biz', pick(S, ['bar', 'boutique', 'cafe', 'market']));
  // shops for lease: mostly in the ring, one or two downtown
  for (let i = 0; i < 6; i++) take(mid, 'lease', 'lease', { rent: 7600 + Math.round(rng(S) * 24) * 100 });
  for (let i = 0; i < 2; i++) take(core, 'lease', 'lease', { rent: 11500 + Math.round(rng(S) * 20) * 100 });
  // vacant lots the city can build on as it grows
  // starts as a small downtown with open land around it; the blocks farthest from any storefront stay empty until the city grows
  const spots = tiles.filter(t => t.k === 'lease' || t.k === 'transit'), far = t => Math.min(...spots.map(o => Math.abs(o.x - t.x) + Math.abs(o.y - t.y)));
  pool(t => (t.k === 'house' || t.k === 'apt') && !core(t)).map(t => [far(t) + 1.2 * rng(S) + (edge(t) ? .8 : 0), t]).sort((a, b) => b[0] - a[0]).slice(0, 36).forEach(([, t]) => { t.k = t.v = 'lot'; });
  tiles.forEach(t => delete t.fixed);
  S.city = { tiles, W, H };
  for (const t of tiles) if (t.k === 'lease') t.rent = Math.max(5200, Math.round(t.rent * clamp(Math.pow(localPop(S, t.x, t.y) / 600, .3), .6, 1.15) / 100) * 100); // quiet corners are cheaper
}
function tile(S, x, y) { return (x < 0 || y < 0 || x >= W || y >= H) ? null : S.city.tiles[y * W + x]; }
function blockPop(t) { return (RESK[t.k] || WORKK[t.k]) ? (POP[t.v] || 0) : 0; }
function cityPop(S) { let r = 0, w = 0; for (const t of S.city.tiles) { if (RESK[t.k]) r += POP[t.v] || 0; if (WORKK[t.k]) w += POP[t.v] || 0; } return { res: r, work: w, total: Math.round(r + 0.6 * w) }; }
function localPop(S, x, y) {
  let p = 0;
  for (const t of S.city.tiles) { const d = Math.abs(t.x - x) + Math.abs(t.y - y); if (d <= 2) p += RESK[t.k] ? (POP[t.v] || 0) : WORKK[t.k] ? 0.6 * (POP[t.v] || 0) : 0; }
  return DENS * (p + 0.02 * cityPop(S).total);
}
// a great spot is better than a weak one, but no spot is a jackpot or a death sentence
function footTraffic(S, x, y) { return 600 * Math.pow(localPop(S, x, y) / 600, 0.4); }
function nearKind(S, x, y, k, r) { return S.city.tiles.some(t => t.k === k && Math.abs(t.x - x) + Math.abs(t.y - y) <= r); }
// The city starts small and fills in over years. Your shops pull growth toward them: open land near you goes first.
const DENSER = { house: ['town', 'pastel', 'row'], town: ['row', 'condo'], pastel: ['row', 'condo'], garden: ['condo'], row: ['condo', 'highrise'] };
function growCity(S) {
  const T = S.city.tiles, n = k => T.filter(t => t.k === k).length, lots = T.filter(t => t.k === 'lot');
  const chance = 0.012 + 0.004 * n('park') + 0.005 * n('transit') + 0.012 * Math.min(4, S.shops.length) + (S.flags.boom || 0);
  if (rng(S) >= (lots.length ? chance : chance * 0.35)) return null;
  const mine = t => S.shops.some(s => Math.abs(s.x - t.x) + Math.abs(s.y - t.y) <= 3);
  const best = a => { const r = a.map(t => [(mine(t) ? 2 : 0) + (nearKind(S, t.x, t.y, 'transit', 2) ? 1.5 : 0) + (nearKind(S, t.x, t.y, 'park', 2) ? 1 : 0) + 2 * rng(S), t]).sort((a, b) => b[0] - a[0]); return r.length ? r[0][1] : null; };
  if (!lots.length) { // no open land left, so blocks get denser instead
    const t = best(T.filter(t => RESK[t.k] && DENSER[t.v])); if (!t) return null;
    t.v = pick(S, DENSER[t.v]); t.k = 'apt'; t.fresh = S.t; return t;
  }
  const t = best(lots), z = zone(t.x, t.y), r = rng(S);
  if (z !== 'edge' && r < 0.14 && n('lease') < 9) { t.k = t.v = 'lease'; t.rent = (z === 'core' ? 11500 : 7600) + Math.round(rng(S) * 20) * 100; }
  else if (z !== 'edge' && r < 0.3) { t.k = 'biz'; t.v = pick(S, ['bar', 'boutique', 'cafe', 'market']); }
  else if (z === 'core') { t.k = 'office'; t.v = pick(S, OFF_V); }
  else if (z === 'edge' && r < 0.45) { t.k = 'house'; t.v = 'house'; }
  else { t.k = 'apt'; t.v = pick(S, z === 'edge' ? ['town', 'pastel', 'garden'] : HOOD(t.x, t.y)); }
  t.fresh = S.t;
  return t;
}
const GROWN = { lease: 'A new storefront is up for lease', biz: 'A new neighborhood business opened', office: 'A new office building opened', house: 'New family homes went up', apt: 'New homes went up' };
function placeNear(S, x, y, k) {
  const c = S.city.tiles.filter(t => t.k === 'lot').sort((a, b) => (Math.abs(a.x - x) + Math.abs(a.y - y)) - (Math.abs(b.x - x) + Math.abs(b.y - y)));
  if (!c.length) return null;
  c[0].k = k; c[0].v = k === 'transit' ? 'metro' : k; c[0].fresh = S.t; return c[0];
}

/* ---------- state ---------- */
function newGame(o) {
  const D = DIFF[o.diff] || DIFF.n;
  const S = {
    v: 1, seed: (o.seed >>> 0) || ((Date.now() ^ 0x5bd1e995) >>> 0),
    name: o.name || 'Slice of Me', founder: o.founder || 'You', diff: o.diff || 'n', style: o.style || 'sandbox',
    path: 'bootstrap', industry: 'pizza', econ: 2,
    popups: true, autoMgr: o.diff === 'br', speed: 1, t: 9, lastReal: Date.now(),
    cash: D.cash,
    L: { equip: 0, ad: 0, dep: 0, stp: 0, itp: 0, ap: 0, pt: 0, pre: 0, stock: 0, nest: D.nest, /* tax on cashing out the 401(k), plus the estate lawyer: owed after the first December */ cap: D.cash - D.nest, re: 0 }, evLast: {},
    loans: [], shops: [], rival: null, flags: {}, mods: { cogsMul: 1, cogsDays: 0, wageAdj: 0 },
    m: blankMonth(), months: [], today: blankDay(), days: [],
    stats: { pizzas: 0, lost: 0, rev: 0 },
    queue: [], log: [], nextId: 1,
    story: { ch: 1, step: 0, done: false, seen: {} }
  };
  makeCity(S);
  migrate(S);
  log(S, `Day 1. You quit your job with ${money(D.cash)} in savings and a dream.`);
  return S;
}
// what "running costs" are made of, for people who want to see it
const MIX = { pizza: [4, 2.5, 3, 7.5, 0, 10], bar: [4, 6, 3, 7.5, 10, 12], boutique: [2.5, 2, 3, 5.5, 0, 9], ecom: [1, 1, 3, 2, 0, 0] }, MIXN = ['Utilities', 'Insurance and licenses', 'Card fees', 'Supplies and repairs', 'Security and DJs', 'Your own paycheck'];
function billSplit(S, total) { const w = [0, 0, 0, 0, 0, 0]; for (const s of S.shops.length ? S.shops : [{ type: 'pizza' }]) { const m = MIX[s.type || 'pizza'], n = m.reduce((a, b) => a + b, 0), k = s.dayLog ? bills(S, s) + 1 : 1; m.forEach((v, i) => { w[i] += k * v / n; }); } const sum = w.reduce((a, b) => a + b, 0); return MIXN.map((n, i) => [n, total * w[i] / sum]).filter(x => x[1] > .5); }
function blankMonth() { return { rev: 0, cogs: 0, wages: 0, ptax: 0, rent: 0, util: 0, mkt: 0, other: 0, prop: 0, dep: 0, int: 0, tax: 0, pizzas: 0, lost: 0, cf: { op: 0, inv: 0, fin: 0 }, begin: null }; }
function blankDay() { return { rev: 0, pizzas: 0, lost: 0, cash0: null }; }
function money(v) { const s = Math.abs(Math.round(v)).toLocaleString('en-US'); return (v < 0 ? '-$' : '$') + s; }
function log(S, text, kind) { S.log.unshift({ t: S.t, text, kind: kind || 'info' }); if (S.log.length > 120) S.log.length = 120; }
const D_ = S => DIFF[S.diff] || DIFF.n;
// day of the week, Monday = 0. A bar's 1 AM still belongs to the night before.
const dow = (S, late) => Math.floor((S.t - (late && S.t % 24 < 6 ? 24 : 0)) / 24 + 7) % 7;
const dayMul = (S, s) => T_(s).dow[dow(S, true)];
// a new place gets a few weeks of curiosity before it has to earn its crowd
// a new place has no regulars yet: traffic builds over about ten weeks, so the owner can run it alone at first
const buzz = s => 0.8 + 0.45 * Math.min(1, (s.age == null ? 99 : s.age) / 70);
const clock = S => { const day = Math.floor(S.t / 24); return { day: day + 1, hour: S.t % 24, month: Math.floor(day / 30) + 1, dom: day % 30 + 1 }; };

/* ---------- money posting ---------- */
function expense(S, cat, amt, cf) { S.cash -= amt; S.m[cat] += amt; S.m.cf[cf || 'op'] -= amt; }
function sell(S, shop, n) {
  if (n <= 0) return 0;
  if (shop.type === 'ecom') { n = Math.min(n, shop.stock || 0); if (n <= 0) return 0; }
  const D = D_(S), q = qualOf(shop);
  let cogs = n * q.cogs * S.mods.cogsMul * snackMul(shop), paid = 0; const rev = n * shop.price, st = rev * taxRates(S).sales;
  if (shop.type === 'ecom') { paid = shop.stockC * n / shop.stock; shop.stock -= n; shop.stockC = shop.stock ? shop.stockC - paid : 0; S.L.stock -= paid; cogs = n * SHIP; } // the stock was paid for when you bought it; only shipping is new cash
  S.cash += rev + st - cogs;
  S.L.stp += st;
  S.m.rev += rev; S.m.cogs += cogs + paid; S.m.cf.op += rev + st - cogs; S.m.pizzas += n;
  S.today.rev += rev; S.today.pizzas += n;
  S.stats.pizzas += n; S.stats.rev += rev;
  shop.life.pizzas += n; shop.life.rev += rev; shop.todayUnits = (shop.todayUnits || 0) + n;
  return rev;
}

/* ---------- shops ---------- */
const comebackSpot = S => S.flags.comeback && !S.shops.length ? S.city.tiles.filter(t => t.k === 'lease').sort((a, b) => localPop(S, a.x, a.y) - localPop(S, b.x, b.y))[0] : null, cbSpot = (S, t) => { const c = comebackSpot(S); return !!c && !!t && c.x === t.x && c.y === t.y; };
function buildout(S, type, place, t) { if (type === 'ecom') return Math.round(PLACES[place || 'cowork'].equip * { br: .6, n: 1, fb: 1.2 }[S.diff] / 500) * 500; if (S.flags.comeback && !S.shops.length && (!t || cbSpot(S, t))) return Math.round(TYPES[type || 'pizza'].equip * .55 / 500) * 500; const n = S.shops.filter(s => s.type !== 'ecom').length, e = TYPES[type || 'pizza'].equip; return n ? Math.round(e * (EXPAND[S.diff] || 3) * (type === 'bar' ? { br: 2.3, n: 2.6, fb: 3.2 }[S.diff] : 1) *  (1 + 0.25 * Math.min(4, n - 1)) / 500) * 500 : e; }
const rentFor = (S, t, type, place) => type === 'ecom' ? PLACES[place || 'cowork'].rent[S.diff] : cbSpot(S, t) ? Math.min(t.rent, S.diff === 'fb' ? 3500 : 3000) : t.rent; // after going broke, somebody finds you a small sad room
function openCost(S, t, type, place) { return buildout(S, type, place, t) + 3 * rentFor(S, t, type, place); }
const boardMgr = S => (S.board || []).filter(c => c.role === 'manager').sort((a, b) => b.skill - a.skill)[0];
function openShop(S, x, y, name, type, o) {
  o = o || {};
  type = TYPES[type] ? type : 'pizza'; const T = TYPES[type];
  const t = tile(S, x, y);
  const place = type === 'ecom' ? (PLACES[o.place] ? o.place : 'cowork') : null, host = place === 'back' ? S.shops.find(s => s.type === 'boutique' && s.x === x && s.y === y) : null;
  if (place === 'back' && (!host || S.shops.some(s => s.host === host.id))) return { ok: false, msg: 'You need a boutique with a free back room.' };
  if (S.flags.frozen > S.t) return { ok: false, msg: FROZEN };
  if (!host && (!t || t.k !== 'lease')) return { ok: false, msg: 'That spot isn\u2019t for lease.' };
  if (S.flags.jail > S.t) return { ok: false, msg: 'Banks and landlords won\u2019t touch you right now.' };
  if (S.L.lien > 0.5) return { ok: false, msg: LIEN_MSG };
  const rent0 = rentFor(S, t, type, place), cost = openCost(S, t, type, place), equip = buildout(S, type, place, t), more = S.shops.length > 0 && !host;
  // every new shop needs its own manager: you can't be in two places
  if (more && !boardMgr(S) && S.diff === 'br') S.board = (S.board || []).concat(newEmp(S, 'manager'));
  const mgr = more ? boardMgr(S) : null; if (more && !mgr) return { ok: false, needMgr: true, msg: 'You can\u2019t be in two places. Find a manager on the job board first.' };
  if (S.cash < cost) return { ok: false, msg: `You need ${money(cost)} to open here: ${money(equip)} for buildout, ${money(2 * rent0)} deposit and ${money(rent0)} first month\u2019s rent.` };
  const shop = { id: S.nextId++, x, y, name: name || (S.shops.length ? `${S.name} #${S.shops.length + 1}` : S.name),
    type, price: T.price, q: 1, staff: 0, emps: [], founder: !S.shops.some(x => x.founder), oven: 0, rep: 0, aw: 30, age: 0, eq: equip, ad: 0, deposit: 2 * rent0, rent: rent0, base0: type === 'ecom' ? rent0 : t.base || t.rent, pop0: t.pop0 || localPop(S, t.x, t.y), leaseMo: 0,
    paidMonth: clock(S).month, broken: 0, life: { pizzas: 0, rev: 0 }, hour: { demand: 0, served: 0, lost: 0 } };
  S.cash -= equip; S.L.equip += equip; S.m.cf.inv -= equip;
  S.cash -= shop.deposit; S.L.dep += shop.deposit; S.m.cf.inv -= shop.deposit;
  if (rent0) expense(S, 'rent', rent0);
  if (type === 'ecom') { shop.place = place; shop.prod = PRODUCTS[o.prod] ? o.prod : 'candles'; shop.price = T_(shop).ref; shop.stock = 0; shop.stockC = 0; shop.adB = { br: 60, n: 60, fb: 60 }[S.diff]; shop.aw = 8; shop.tileRent = host ? 0 : t.rent; }
  if (host) shop.host = host.id; else { t.k = 'shop'; t.v = T.art; t.shop = shop.id; delete t.rent; }
  if (type !== 'ecom' && rent0 < t.rent) shop.small = 1; S.shops.push(shop); delete S.flags.comeback; if (S.shops.length > 1) milestone(S, 'S7');
  if (mgr) { S.board = S.board.filter(c => c !== mgr); shop.emps.push(mgr); }
  if (!S.board) refreshBoard(S);
  syncStaff(S, shop);
  log(S, `${shop.name} is open for business! Paid ${money(cost)} to get it going.${mgr ? ` ${mgr.name} is running it for ${money(mgr.wage)}/hr.` : ''}`, 'good');
  return { ok: true, shop };
}
function closeShop(S, id, reason) {
  for (const c of S.shops.filter(s => s.host === id)) closeShop(S, c.id, reason);
  const i = S.shops.findIndex(s => s.id === id); if (i < 0) return;
  const s = S.shops[i], t = tile(S, s.x, s.y);
  const net = s.eq - s.ad, salvage = Math.round(net * 0.4);
  S.cash += salvage; S.m.cf.inv += salvage;
  S.m.other += net - salvage;                       // loss on disposal (non-cash part)
  S.L.equip -= s.eq; S.L.ad -= s.ad;
  S.cash += s.deposit; S.L.dep -= s.deposit; S.m.cf.inv += s.deposit;
  if (s.own) { // the building sells for 95% of what you paid, and the mortgage comes off the top
    const book = s.own - (s.ownD || 0), sale = Math.round((s.val || s.own) * .95), l = S.loans.find(l => l.mort === s.id);
    S.cash += sale; S.m.cf.inv += sale; S.m.other += book - sale; S.L.bldg -= s.own; S.L.bad -= s.ownD || 0;
    if (l) { S.cash -= l.bal; S.m.cf.fin -= l.bal; S.loans = S.loans.filter(x => x !== l); }
    log(S, `Sold the building at ${s.name} for ${money(sale)}${l ? ` and paid off the ${money(l.bal)} mortgage` : ''}.`);
  }
  if (s.pt > 0) { S.cash -= s.pt; S.m.cf.op -= s.pt; S.L.pt -= s.pt; s.pt = 0; } if (s.pre > 0) { S.cash += s.pre; S.m.cf.op += s.pre; S.L.pre -= s.pre; s.pre = 0; }
  if (s.stockC > 0) { const get = Math.round(s.stockC * .3); S.cash += get; S.m.cf.op += get; S.m.other += s.stockC - get; S.L.stock -= s.stockC; s.stockC = 0; }
  if (!s.host) { t.k = 'lease'; t.v = 'lease'; t.rent = s.tileRent || s.rent; t.vac = 0; delete t.shop; }
  S.shops.splice(i, 1); if (!S.shops.length) S.queue = []; // nobody left to have a problem with
  log(S, `${s.name} closed${reason ? ' (' + reason + ')' : ''}. You sold the equipment for ${money(salvage)} and got your ${money(s.deposit)} deposit back.`, 'bad');
}
function empSpeed(e) { return (0.7 + 0.15 * e.skill) * (e.q === 'fast' ? 1.15 : e.q === 'late' ? 0.92 : 1) * (e.mood < 30 ? 0.85 : 1); }
// How many customers per hour a normal day like today brings, before luck.
// how long the last good (or bad) decision is still echoing: s.buffs = [{ k: crowd size, until, why }]
const buffsOf = (S, s) => (s.buffs || []).filter(b => b.until > S.t), buffMul = (S, s) => clamp(buffsOf(S, s).reduce((a, b) => a * b.k, 1), .6, 1.7);
function flow(S, s, day) {
  const T = T_(s), priceF = clamp(Math.pow(T.ref / (s.price * (1 + ((S.rates && S.rates.sales) || 0))), 1.6), 0.15, 1.9);
  if ((s.away && !s.emps.length) || s.booked) return 0;
  if (s.type === 'ecom') return ecomOrders(S, s) / EC_W * priceF * qualOf(s).f * (0.55 + s.rep * 0.008) * rivalCut(S, s) * (1 + upSum(s, 'd')) * seasonMul(S, s) * (day == null ? dayMul(S, s) : T.dow[day]) * buffMul(S, s) * (s.busyCut || 1);
  return footTraffic(S, s.x, s.y) * (s.small ? .8 : 1) * T.conv * (s.aw / 200 + 0.65) * priceF * qualOf(s).f * (0.5 + s.rep * 0.009) * rivalCut(S, s) * (nearKind(S, s.x, s.y, 'transit', 1) ? 1.15 : 1) * busy(S, s) * (1 + upSum(s, 'd')) * seasonMul(S, s) * (day == null ? dayMul(S, s) : T.dow[day]) * buzz(s) * buffMul(S, s) * sideMul(S, s) * (s.busyCut || 1);
}
const peakW = T => Math.max(...Object.values(T.w));
function speedOf(S, s, crew) { let c = crew.reduce((a, e) => a + empSpeed(e), 0) + (s.founder && !s.away ? 2.4 : 0); if (crew.some(e => e.role === 'manager')) c *= 1.15 + .04 * (S.office || 0); return c * T_(s).perStaff * (1 + 0.35 * s.oven) * (s.broken > 0 ? 0.7 : 1) * (tempsOn(S, s) ? 1.4 : 1); }
// Nobody pays five bartenders on a dead Tuesday: people work (and get paid for) the shifts the day needs.
function onShift(S, s, day) {
  const need = flow(S, s, day) * peakW(T_(s)) * 1.05, all = (s.emps || []).slice().sort((a, b) => (b.role === 'manager') - (a.role === 'manager') || b.skill - a.skill), on = [];
  for (const e of all) { if (on.length && speedOf(S, s, on) >= need) break; on.push(e); } return on;
}
const capacity = (S, s) => speedOf(S, s, s.emps || []);
const payroll = (S, s, extra) => { let t = 0; for (let d = 0; d < 7; d++) t += onShift(S, s, d).reduce((a, e) => a + e.wage, 0) + (extra || 0); return t * openHours(s) * 30 / 7; }; // a normal month
const gearCost = s => 9000 * (s.oven + 1);
function upgradeOven(S, s) {
  const cost = gearCost(s);
  if (s.oven >= 2) return { ok: false, msg: 'Already maxed out.' };
  if (S.cash < cost) return { ok: false, msg: `That upgrade costs ${money(cost)}.` };
  S.cash -= cost; S.L.equip += cost; s.eq += cost; S.m.cf.inv -= cost; s.oven++; if (s.own) s.upAdd = (s.upAdd || 0) + cost; milestone(S, 'S1'); s.rep = clamp(s.rep + 5, 0, 100);
  log(S, `${T_(s).gear} upgrade at ${s.name}: ${T_(s).gearNote}.`, 'good'); return { ok: true };
}
function market(S, s, key) {
  if (!MKT[key]) return { ok: false, msg: 'Unknown campaign.' };
  if (S.flags.adBan > S.t) return { ok: false, msg: 'The ad agency won\u2019t work with you until you settle up.' };
  s.camp = s.camp === key ? null : key;
  return { ok: true, on: !!s.camp };
}
function sponsor(S) {
  if (S.flags.community) return { ok: false, msg: 'You already sponsor the team.' };
  if (S.cash < SPONSOR_COST) return { ok: false, msg: `You need ${money(SPONSOR_COST)}.` };
  expense(S, 'mkt', SPONSOR_COST); S.flags.community = 1;
  S.shops.forEach(x => { x.aw = clamp(x.aw + 6, 0, 100); x.rep = clamp(x.rep + 3, 0, 100); });
  log(S, 'You sponsored the Wakefield High football team. Your logo is on the jerseys, and the kids think you\u2019re cool now.', 'good');
  return { ok: true };
}

/* ---------- loans ---------- */
const monthsOpen = S => S.months.filter(m => m.pl.rev > 0).length; // credit history: months you closed with a business running
function loanRate(S) {
  const C = CREDIT[S.diff] || CREDIT.n, late = S.flags.lateMo != null && clock(S).month - S.flags.lateMo < 6 ? 0.03 : 0;
  return Math.round((D_(S).loanRate + C.extra * Math.max(0, 1 - monthsOpen(S) / C.months) + late) * 1000) / 1000;
}
const loanPay = (amt, rate, n) => { const i = rate / 12; return amt * i / (1 - Math.pow(1 + i, -n)); };
const owedAll = S => S.loans.reduce((a, l) => a + (l.mort ? 0 : l.bal), 0); // a mortgage is backed by the building, so it doesn't eat your credit
function creditLimit(S) {
  if (S.L.lien > 0.5 || S.flags.noLoan > S.t || S.flags.frozen > S.t) return 0;
  const C = CREDIT[S.diff] || CREDIT.n, recent = S.months.slice(-3), n = Math.max(1, recent.length);
  const avgRev = recent.reduce((a, m) => a + m.pl.rev, 0) / n, avgNi = recent.reduce((a, m) => a + m.pl.ni, 0) / n;
  const books = avgNi >= 0 || S.diff === 'br' ? 1.5 : 0.5; // busy months help, but losing money doesn't
  return Math.max(0, Math.round((C.base + books * avgRev - owedAll(S)) / 1000) * 1000);
}
function addLoan(S, amt, months, rate, extra) {
  S.loans.push(Object.assign({ id: S.nextId++, orig: amt, bal: amt, rate, months, left: months, pmt: r2(loanPay(amt, rate, months)) }, extra || {}));
  S.cash += amt; S.m.cf.fin += amt;
}
function takeLoan(S, amt, months) {
  amt = Math.round(amt); months = months || 36;
  if (S.L.lien > 0.5) return { ok: false, msg: LIEN_MSG };
  if (S.flags.noLoan > S.t) return { ok: false, msg: '\u201cWe remember you.\u201d That\u2019s all they said.' };
  if (S.flags.frozen > S.t) return { ok: false, msg: FROZEN };
  if (peek(S, 'bank')) return { ok: false, msg: 'The bank looked at your books and called somebody. Check your phone.' };
  if (!(amt > 0) || amt > creditLimit(S)) return { ok: false, msg: `The bank will lend you up to ${money(creditLimit(S))} right now.` };
  const rate = loanRate(S); addLoan(S, amt, months, rate);
  log(S, `Took a ${money(amt)} loan at ${(rate * 100).toFixed(1)}% for ${months} months (${money(loanPay(amt, rate, months))}/month).`);
  return { ok: true };
}

/* ---------- hourly sim ---------- */
function simHour(S) {
  const h = S.t % 24, D = D_(S);
  let hourServed = 0, hourLost = 0;
  for (const s of S.shops) {
    if (!isOpen(s, h)) continue;
    const T = T_(s), q = qualOf(s);
    const crew = onShift(S, s), demand = flow(S, s) * T.w[hh(T, h)] * (0.8 + 0.4 * rng(S)), cap = speedOf(S, s, crew);
    if (S.ivH > 0) { s.hour = { demand: 0, served: 0, lost: 0 }; continue; } // you're in the back doing an interview
    const served = Math.floor(Math.min(demand, cap, s.type === 'ecom' ? s.stock || 0 : 1e9) + (s.type === 'ecom' && !(s.stock > 0) ? 0 : rng(S)));
    const lost = Math.max(0, Math.round(demand - served));
    sell(S, s, served);
    const full = crew.reduce((a, e) => a + e.wage, 0), wages = S.shave ? full * (1 - SHAVE) : full, pt = wages * D.payrollTax;
    if (S.shave) S.shaved = (S.shaved || 0) + full - wages;
    expense(S, 'wages', wages); if (pt) expense(S, 'ptax', pt);
    s.rep = clamp(s.rep - 0.35 * lost / Math.max(1, demand), 0, 100); // the share you turned away, so a popular solo shop can still climb. The rest of the stars move once a day, in starsDay
    s.aw = clamp(s.aw + served * 0.05 / T.perStaff * 4, 0, 100);
    s.hour = { demand: r2(demand), served, lost };
    if (s.type !== 'ecom') { S.today.lost += lost; S.m.lost += lost; S.stats.lost += lost; hourLost += lost; } hourServed += served; // nobody walks out of a website
  }
  if (S.ivH > 0) S.ivH--;
  challengeHour(S, hourServed, hourLost);
}
// Stars come from what you put in: quality, fair prices, upgrades, equipment, ads and a crew that isn't miserable.
function starGoal(S, s) {
  const T = T_(s), q = qualOf(s), crew = s.emps.length ? s.emps.reduce((a, e) => a + e.mood, 0) / s.emps.length : 55;
  return clamp(34 + (q.f - 1) * 80 + clamp((T.ref / s.price - 1) * 45, -30, 8) + upSum(s, 'r') * 1.3 + s.oven * 7 + (s.camp && MKT[s.camp] ? MKT[s.camp].star : 0) + (crew - 55) * .12 + (s.emps.some(e => e.role === 'manager') ? 4 : 0) + (s.vet || 0), 3, 98);
}
// Friday and Saturday at a bar come with a DJ and someone large at the door.
const NIGHT_CREW = 1400;
function starsDay(S) { for (const s of S.shops) { const n = s.dayLog && s.dayLog.length ? s.dayLog[s.dayLog.length - 1] : 0; s.rep = clamp(s.rep + (starGoal(S, s) - s.rep) * .07 * Math.min(1, n / (T_(s).perStaff * 1.5)), 0, 100); if (s.age != null) s.age++; } }
// A rush is real work for real money: every item you ring up is a full sale, plus tips.
// tickets are sized so a great rush adds up to about half a day, and the crew has fewer people left to serve afterward.
function rushSize(S, s, orders) { const T = T_(s), base = flow(S, s); let d = 0; for (const h in T.w) d += base * T.w[h]; return { br: .72, n: .6, fb: .45 }[S.diff] * (clamp(Math.round(d * .21 / Math.max(4, orders)), 1, 26)); }
function rushServe(S, id, items, orders, missed, wrong, tips) {
  const s = S.shops.find(x => x.id === id); if (!s) return 0; const T = T_(s), rev = sell(S, s, Math.max(0, Math.round(items))), tip = r2(Math.max(0, Math.min(tips || 0, rev * .3)));
  if (tip) { S.cash += tip; S.m.rev += tip; S.m.cf.op += tip; S.today.rev += tip; S.stats.rev += tip; }
  s.rep = clamp(s.rep + 0.3 * orders * (1 - s.rep / 100) - 0.5 * missed - 0.2 * (wrong || 0), 0, 100); s.aw = clamp(s.aw + 0.2 * orders * (1 - s.aw / 100), 0, 100);
  S.tired = (S.tired || 0) + 1; S.stats.rushes = (S.stats.rushes || 0) + 1;
  const c = S.daily; if (c && !c.done && ((c.k === 'clean' && orders >= 3 && !wrong) || (c.k === 'crowd' && (c.p = Math.max(c.p, orders)) >= c.goal))) { c.p = c.goal; winChallenge(S); }
  log(S, `Rush at ${s.name}: ${orders} ticket${orders === 1 ? '' : 's'}${missed ? `, ${missed} walked out` : ''}. ${money(rev)} in sales and ${money(tip)} in tips.`, missed > orders / 3 ? 'bad' : 'good');
  return rev;
}

/* ---------- daily ---------- */
function endDay(S) {
  const c = clock(S), D = D_(S);
  if (S.daily && S.daily.k === 'smooth' && S.today.pizzas > 0 && S.today.lost <= S.daily.goal) winChallenge(S);
  // daily recap
  S.days.push({ day: c.day - 1, rev: r2(S.today.rev), pizzas: S.today.pizzas, lost: S.today.lost, cash: r2(S.cash) });
  if (S.days.length > 60) S.days.shift();
  for (const s of S.shops) { s.dayLog = s.dayLog || []; s.dayLog.push(s.todayUnits || 0); if (s.dayLog.length > 30) s.dayLog.shift(); s.todayUnits = 0; }
  S.today = blankDay(); starsDay(S); if ((c.day - 2) % 7 === 4 || (c.day - 2) % 7 === 5) for (const s of S.shops) if (s.type === 'bar' && s.dayLog[s.dayLog.length - 1] > 0) expense(S, 'wages', NIGHT_CREW);
  for (const s of S.shops) {
    const cmp = s.camp && MKT[s.camp];
    if (cmp) { S.L.ap = (S.L.ap || 0) + cmp.perDay; S.m.mkt += cmp.perDay; if (s.aw < cmp.cap) s.aw = Math.min(cmp.cap, s.aw + cmp.gain * (1 - s.aw / cmp.cap) * 1.6); }
    s.aw = clamp(s.aw * 0.985, 0, 100); if (s.broken > 0) s.broken--;
  }
  S.tired = (S.tired || 0) * 0.8;
  townDay(S); nightCrime(S); laterDay(S); proposalDay(S); skimDay(S); shaveDay(S); taxDay(S);
  teamDay(S);
  if (S.mods.cogsDays > 0 && --S.mods.cogsDays === 0) { S.mods.cogsMul = 1; log(S, 'Supplier prices are back to normal.'); }
  const grown = growCity(S);
  if (grown) log(S, `${GROWN[grown.k]}. Population ${cityPop(S).total.toLocaleString()}.`);
  if (S.autoMgr) autoManage(S);
  seasonDay(S); newChallenge(S);
  // scripted rival
  rivalDay(S);
  if (!S.queue.length && rng(S) < D.events) rollEvent(S);
  // month boundary
  if ((c.day - 1) % 30 === 0 && c.day > 1) closeMonth(S);
  // cash crunch
  if (S.cash < 0) crunch(S); else if (S.flags.brokeAt != null) delete S.flags.brokeAt;
  checkStory(S);
}
function autoManage(S) {
  for (const s of S.shops) {
    const d = S.days[S.days.length - 1]; if (!d) continue;
    const lostShare = d.lost / Math.max(1, d.pizzas + d.lost);
    if (!s.emps.length && s.age != null && s.age < 21) continue; // nobody hires in week one
    if (lostShare > 0.15 && s.emps.length < 7 && S.cash > 4000) { const e = newEmp(S, 'worker', 2 + Math.floor(rng(S) * 3)); s.emps.push(e); syncStaff(S, s); log(S, `Auto-manager hired ${e.name} at ${s.name}.`); }
    else if (S.days.length > 14 && lostShare < .01 && s.emps.length > 2 && onShift(S, s, 4).length < s.emps.length && onShift(S, s, 5).length < s.emps.length) { const e = s.emps.slice().sort((a, b) => a.skill - b.skill)[0]; s.emps = s.emps.filter(x => x !== e); syncStaff(S, s); log(S, `Auto-manager cut ${e.name}\u2019s shifts at ${s.name}. Slow week.`); }
    if (s.aw < 35 && S.cash > 3000 && !s.camp) s.camp = 'flyers';
    if (s.aw > 60 && s.camp === 'flyers') s.camp = null;
    const u = upsOf(s).find(u => !hasUp(s, u.k)); if (u && S.diff === 'br' && S.cash > 6000 + 4 * upCost(S, u) && rng(S) < 0.06) buyUpgrade(S, s, u.k);
    const pr = prepFor(S, s); if (pr && s.temps !== pr.key && pr.days <= 1 && S.cash > 5000) hireTemps(S, s);
  }
}
function crunch(S) {
  if (S.cash >= 0) return;
  const need = Math.ceil(-S.cash / 1000) * 1000 + 6000;
  // the bank bails you out more easily than it lends for growth, but it remembers
  const recent = S.months.slice(-3), avg = recent.length ? recent.reduce((a, m) => a + m.pl.rev, 0) / recent.length : 0;
  const room = (S.diff === 'br' ? 150000 : S.diff === 'n' ? 110000 : 80000) + 1.5 * avg - owedAll(S), rate = loanRate(S);
  S.flags.lateMo = clock(S).month;
  if (S.diff !== 'br') { // Normal and Finance Bro can really go broke: two weeks to find the money
    if (room >= need && !(S.flags.noLoan > S.t) && !(S.L.lien > .5)) { delete S.flags.brokeAt; addLoan(S, need, 24, rate); log(S, `Your account went negative, so the bank fronted you ${money(need)} on a 24-month loan at ${(rate * 100).toFixed(1)}%. Your rate goes up for a while.`, 'bad'); return; }
    if (S.flags.brokeAt == null) S.flags.brokeAt = S.t; const d = Math.floor((S.t - S.flags.brokeAt) / 24);
    if (d === 7) { log(S, S.diff === 'fb' ? 'Cash won\u2019t cover rent, payroll or taxes, and nobody\u2019s lending. One week.' : 'You can\u2019t cover your bills. You\u2019ve got a week to find it.', 'bad'); S.flags.brokeWarn = 1; }
    if (d >= 14) goBroke(S); return;
  }
  if (room >= need) { addLoan(S, need, 24, rate); log(S, `Your account went negative, so the bank fronted you ${money(need)} on a 24-month loan at ${(rate * 100).toFixed(1)}%. Your rate goes up for a while.`, 'bad'); return; }
  if (S.shops.length) {
    const worst = S.shops.slice().sort((a, b) => a.life.rev - b.life.rev)[0];
    closeShop(S, worst.id, 'ran out of cash');
  }
  if (S.cash < 0) { // still underwater: lender writes it into a long loan, life goes on
    const amt = Math.ceil(-S.cash / 1000) * 1000 + 1000;
    addLoan(S, amt, 60, D_(S).loanRate + 0.05, { hardship: true });
    log(S, `Rock bottom. A hardship loan of ${money(amt)} keeps the lights on at home. Regroup and try again.`, 'bad');
  }
}

/* ---------- month close ---------- */
function closeMonth(S) {
  const D = D_(S), m = S.m, c = clock(S), monthNo = c.month - 1;
  // depreciation (non-cash)
  for (const s of S.shops) { const d = Math.min(s.eq / DEP_MONTHS, s.eq - s.ad); s.ad += d; S.L.ad += d; m.dep += d; }
  for (const s of S.shops) if (s.own) { const d = Math.min(s.own / BLDG_MONTHS, s.own - (s.ownD || 0)); s.ownD = (s.ownD || 0) + d; S.L.bad += d; m.dep += d; }
  if (S.rates.permit) for (const s of S.shops) expense(S, 'other', S.rates.permit);
  // utilities
  for (const s of S.shops) expense(S, 'util', bills(S, s));
  townMonth(S, monthNo);
  // loans
  for (const l of S.loans.slice()) {
    if (l.irs && S.cash < l.pmt) { S.loans = S.loans.filter(x => x !== l); S.L.lien = (S.L.lien || 0) + l.bal; log(S, 'You missed your IRS payment plan. ' + LIEN_MSG, 'bad'); continue; }
    const interest = l.bal * l.rate / 12, last = l.left <= 1 || l.bal - (l.pmt - interest) < 1, principal = last ? l.bal : l.pmt - interest; // the last payment clears every penny
    S.cash -= interest + principal; m.int += interest; m.cf.op -= interest; m.cf.fin -= principal;
    l.bal = l.bal - principal; l.left--;
  }
  if (S.loans.some(l => l.bal <= 0 && !l.irs)) milestone(S, 'S6');
  S.loans = S.loans.filter(l => l.bal > 0);
  // ad agency bill
  if (S.L.ap > 0) {
    const pay = Math.min(S.L.ap, Math.max(0, S.cash)); S.cash -= pay; m.cf.op -= pay; S.L.ap -= pay;
    if (S.L.ap > 0.5) {
      S.flags.apLate = (S.flags.apLate || 0) + 1;
      if (S.flags.apLate >= 2) { expense(S, 'other', 2500); S.flags.adBan = S.t + 24 * 30; S.shops.forEach(x => { x.camp = null; }); S.flags.apLate = 0;
        log(S, `The ad agency sued you over the unpaid ${money(S.L.ap)}. $2,500 in legal fees, and they won\u2019t run your ads for a month.`, 'bad'); }
      else log(S, `You couldn\u2019t pay the ad agency. ${money(S.L.ap)} is still owed. Pay it next month or they\u2019ll sue.`, 'bad');
    } else S.flags.apLate = 0;
  }
  // income tax builds up as a liability all year; the bill comes later and gets paid at the county building
  const ebt = m.rev - m.cogs - m.wages - m.ptax - m.rent - m.util - m.mkt - m.other - (m.prop || 0) - m.dep - m.int;
  if (S.L.lien > 0.5) { const i = S.L.lien * 0.01; S.L.lien += i; m.tax += i; }
  const accrued = Math.max(0, ebt) * taxRates(S).income, tax = accrued + (m.tax || 0); // m.tax already holds penalties, refunds and credits
  S.L.itp += accrued; m.tax = tax;
  const ni = ebt - tax;
  S.L.re += ni;
  const loansBal = S.loans.reduce((a, l) => a + l.bal, 0);
  const assets = S.cash + (S.L.equip - S.L.ad) + S.L.dep + (S.L.bldg || 0) - (S.L.bad || 0) + (S.L.stock || 0) + (S.L.pre || 0);
  const liab = loansBal + S.L.stp + S.L.itp + (S.L.ap || 0) + (S.L.hid || 0) + (S.L.lien || 0) + (S.L.nest || 0) + (S.L.pt || 0);
  const eq = S.L.cap + S.L.re + (S.L.inv || 0);
  const st = {
    month: monthNo,
    pl: { rev: r2(m.rev), cogs: r2(m.cogs), gross: r2(m.rev - m.cogs), wages: r2(m.wages), ptax: r2(m.ptax), rent: r2(m.rent), util: r2(m.util), mkt: r2(m.mkt), other: r2(m.other), prop: r2(m.prop || 0), dep: r2(m.dep), int: r2(m.int), ebt: r2(ebt), tax: r2(tax), ni: r2(ni), pizzas: m.pizzas, lost: m.lost },
    bs: { cash: r2(S.cash), equipNet: r2(S.L.equip - S.L.ad), deposits: r2(S.L.dep), bldg: r2((S.L.bldg || 0) - (S.L.bad || 0)), assets: r2(assets), loans: r2(loansBal), stp: r2(S.L.stp), itp: r2(S.L.itp), ap: r2(S.L.ap || 0), hid: r2(S.L.hid || 0), lien: r2(S.L.lien || 0), nest: r2(S.L.nest || 0), pt: r2(S.L.pt || 0), pre: r2(S.L.pre || 0), stock: r2(S.L.stock || 0), liab: r2(liab), cap: r2(S.L.cap), inv: r2(S.L.inv || 0), re: r2(S.L.re), equity: r2(eq), check: r2(assets - liab - eq) },
    cf: { op: r2(m.cf.op), inv: r2(m.cf.inv), fin: r2(m.cf.fin), net: r2(m.cf.op + m.cf.inv + m.cf.fin), begin: r2(m.begin == null ? S.L.cap + (S.L.nest || 0) : m.begin), end: r2(S.cash) }
  };
  if (S.budget && S.budget.month === monthNo) { st.budget = S.budget; S.accuracy = st.pl.rev ? clamp(1 - Math.abs(st.pl.rev - S.budget.rev) / Math.max(1, S.budget.rev), 0, 1) : 0; S.budget = null; }
  S.months.push(st);
  log(S, S.diff === 'fb' ? `Month ${monthNo} closed: ${money(m.rev)} revenue, ${ni >= 0 ? 'net income' : 'net loss'} of ${money(Math.abs(ni))}.` : `Month ${monthNo} is done. ${money(m.rev)} in sales, and you ${ni >= 0 ? 'kept' : 'lost'} ${money(Math.abs(ni))}.`, ni >= 0 ? 'good' : 'bad');
  S.m = blankMonth(); S.m.begin = S.cash;
  // rent for the new month
  const newMonth = c.month;
  updateRents(S);
  for (const s of S.shops) {
    if (s.own) continue; // you're the landlord now
    s.leaseMo = (s.leaseMo || 0) + 1;
    if (s.leaseMo % 12 === 0) { const t = tile(S, s.x, s.y), old = s.rent; s.rent = Math.round(clamp(marketRent(S, t, s.base0 || s.rent, s.pop0), old * 0.95, old * 1.08) / 50) * 50;
      log(S, `${s.name}\u2019s yearly lease renewed at ${money(s.rent)}/month (was ${money(old)}).`, s.rent > old ? 'bad' : 'good'); }
    if (s.paidMonth < newMonth) { expense(S, 'rent', s.rent); s.paidMonth = newMonth; }
  }
  S.lastClose = st;
  payInvestors(S, st); billTaxes(S, monthNo); townAfter(S, st, monthNo);
  rivalsClose(S);
}
function marketRent(S, t, base, pop0) { const p = localPop(S, t.x, t.y); return base * Math.pow(Math.max(0.3, p / Math.max(1, pop0 || p)), 0.6); }
function updateRents(S) {
  for (const t of S.city.tiles) if (t.k === 'lease') {
    if (t.base == null) { t.base = t.rent; t.pop0 = localPop(S, t.x, t.y); }
    t.vac = (t.vac || 0) + 1;
    const target = marketRent(S, t, t.base, t.pop0) * (1 - 0.03 * Math.min(t.vac, 8));
    t.rent = Math.max(4500, Math.round((0.7 * t.rent + 0.3 * target) / 50) * 50);
  }
}
function nightCrime(S) {
  for (const s of S.shops) {
    const z = zone(s.x, s.y), base = z === 'edge' ? 0.03 : z === 'mid' ? 0.018 : 0.01;
    const p = base * T_(s).crime * (S.flags.community ? 0.35 : 1) * (s.rep > 70 ? 0.8 : 1);
    if (rng(S) >= p) continue;
    if (rng(S) < 0.55) { const c = 300 + Math.round(rng(S) * 6) * 100; expense(S, 'other', c); s.rep = clamp(s.rep - 1, 0, 100);
      log(S, `Overnight, someone tagged ${s.name} and cracked the front window. ${money(c)} to clean up.${S.flags.community ? '' : ' Locals say it\u2019s the high school kids. Sponsoring their team might help.'}`, 'bad'); }
    else { const c = 200 + Math.round(rng(S) * 5) * 100; expense(S, 'other', c);
      log(S, `Someone broke into ${s.name} after close and took ${money(c)} from the register and ${by(s, 'a case of pepperoni', 'a bottle of the good tequila', 'one left shoe')}.`, 'bad'); }
  }
}

/* ---------- owning your building ---------- */
const BLDG_MONTHS = 468; // 39 years, like the real thing
/* ---------- county proposals (the Red Tape mini-game) ---------- */
const taxRates = S => { const D = D_(S), r = S.rates || {}; return { sales: D.salesTax ? D.salesTax + (r.sales || 0) : 0, income: (D.incomeTax || D.simpleTax || 0) + (r.income || 0) }; };
const PROP = {
  sales: { cap: .03, up: .01, title: 'Raise the sales tax 1 point', cost: 'Higher prices at the register, so a few fewer customers' },
  income: { cap: .04, up: .01, title: 'Raise business income tax 1 point', cost: 'Every profitable month costs a bit more' },
  permit: { cap: 300, up: 75, title: 'Add a $75 monthly permit fee', cost: 'Charged per location, every month' } };
const PASS = { br: .25, n: .7, fb: .8 }, TAPE = { br: 300, n: 900, fb: 1500 };
const VOTES_PAUSED = true;
function proposalDay(S) {
  if (VOTES_PAUSED) return; // the county sleeps until players can shape the city. S.prop and S.rates stay in the save
  if (S.prop && S.prop.until <= S.t) return void decideProp(S, rng(S) < PASS[S.diff] * (1 - .6 * (S.prop.p || 0)));
  if (S.prop || !S.shops.length || S.months.length < 2 || (S.propAt != null && S.t - S.propAt < 24 * 120) || rng(S) >= .02) return;
  const ks = Object.keys(PROP).filter(k => S.rates[k] < PROP[k].cap - 1e-9 && (k !== 'sales' || D_(S).salesTax)); if (!ks.length) return;
  S.prop = { k: pick(S, ks), until: S.t + 24 * 10, p: 0 }; S.propAt = S.t; log(S, `The county wants to: ${PROP[S.prop.k].title.toLowerCase()}. The vote is in 10 days. You can fight it at the county building.`, 'bad');
}
function decideProp(S, pass) {
  const P = PROP[S.prop.k]; if (pass) S.rates[S.prop.k] = r2(S.rates[S.prop.k] * 1000 + P.up * 1000) / 1000; const fought = S.prop.played;
  log(S, pass ? `It passed: ${P.title.toLowerCase()}.${fought ? ' You put up a fight, though.' : ' Nobody showed up to object. Not even you.'}` : `Voted down: ${P.title.toLowerCase()}.${fought ? ' You buried them in their own paperwork.' : ''}`, pass ? 'bad' : 'good'); S.prop = null;
}
function redTape(S, score) { // one try per proposal, so there is nothing to grind
  if (!S.prop || S.prop.played) return { ok: false }; S.prop.played = true; S.prop.p = clamp(score / TAPE[S.diff], 0, 1);
  if (S.prop.p >= 1) { decideProp(S, false); S.shops.forEach(s => { s.aw = clamp(s.aw + 3, 0, 100); }); return { ok: true, win: true }; }
  return { ok: true, win: false };
}

/* ---------- job interviews ---------- */
// Brain Rot: one silly question, obvious answer. Normal: sounds fine until you think about it.
// Finance Bro: every answer is plausible, and the tells are real ones an auditor listens for. Bad answers carry the reason why.
const ASK = {
  br: [
    { q: 'Why did you leave your last job?', ok: ['They moved the whole place to Fredericksburg.', 'My hours got cut in half and I like eating.', 'The owner retired. I cried at the party.'], bad: [['There was a misunderstanding about the safe.', 'The SAFE. Hello??'], ['I can\u2019t legally discuss the register.', 'Legally!'], ['We agreed to disagree about what "inventory" means.', 'It means the stuff they took.']] },
    { q: 'How do you handle cash at close?', ok: ['Count it twice, write it down, go home to my cat.', 'Slowly. I failed math once and I took it personally.'], bad: [['I like to take it home and count it there.', 'Home. With the money.'], ['I round. Life is short.', 'So is your register.'], ['Do you guys really check it every night?', 'We do now.']] },
    { q: 'Can we call your references?', ok: ['Please do. Ask for Denise, she loves gossip.', 'Yep. They\u2019ll say I\u2019m loud. It\u2019s fair.'], bad: [['My references are more of a vibe.', 'A vibe with a record.'], ['Call my cousin. He was also my manager. And my lawyer.', 'Nobody needs a cousin that busy.']] } ],
  n: [
    { q: 'Why did you leave your last job?', ok: ['My hours got cut in half and I like eating.', 'My manager and I fought a lot. She was usually right, which made it worse.', 'They installed cameras after a break-in, then went out of business anyway.', 'I got fired for being late. I bought a louder alarm.'],
      bad: [['It got weird after they changed how we did the drawers.', 'It got weird when somebody started checking.'], ['New owner didn\u2019t trust anybody. Inventory every single week.', 'Weekly inventory only bothers one kind of person.'], ['It was a mutual thing. They said they wouldn\u2019t mention it.', 'Mention WHAT?'], ['I was basically running the place, then they brought in someone to double-check me.', 'And then you left. Interesting.']] },
    { q: 'How do you handle cash at close?', ok: ['I\u2019ve messed it up before. Twenty short, had to call my boss at midnight.', 'If it\u2019s off I say so that night, even when it\u2019s my fault.', 'I hate doing it, so I like having someone there with me.', 'However you want. My last place was kind of chaos.'],
      bad: [['I\u2019m faster by myself. People hovering slows me down.', 'Always alone with the money.'], ['If it\u2019s a few dollars off I just even it out so nobody gets in trouble.', 'Fixing the count hides the problem.'], ['I usually hold the deposit till morning. The bank\u2019s out of my way.', 'Your cash is having a sleepover.'], ['I can do the counting and the deposit. One less thing for you.', 'Count it AND carry it? That\u2019s how it walks out.']] },
    { q: 'Can we call your references?', ok: ['Sure. My last boss might be salty, I gave two weeks and she wanted four.', 'Yes, but one of them is in Peru till Tuesday.', 'Yep. They\u2019ll say I\u2019m loud. It\u2019s fair.', 'One of them fired me, but she\u2019ll tell you why.'],
      bad: [['You can, but talk to Dre. He knew my work better than the boss did.', 'Steering you away from the boss.'], ['Can I give them a heads-up first? What do you usually ask?', 'They want to rehearse.'], ['That manager left too, so I\u2019d have to track her down.', 'Convenient.'], ['They only confirm dates over there. Policy, I think.', 'They answered a question you didn\u2019t ask.']] } ],
  fb: [
    { q: 'Walk me through closing the register at your last place.', ok: ['One person did all of it. I hated being that person.', 'We were short a lot. I asked for two people on close and they said no.', 'I counted before I could see what the system expected. Annoying, but fine.', 'My manager recounted everything. I took it personally for about a month.'],
      bad: [['We were exactly on. Every night, to the penny.', 'Real drawers are off by a few dollars. Perfect counts mean someone is making them match.'], ['I checked the system total first so I knew what to count to.', 'That defeats the count. Anything over the expected total can disappear.'], ['If we were over, I kept it in an envelope for the nights we were short.', 'An off-the-books fund that hides every shortage.'], ['I did the count, the deposit and the log, so it stayed consistent.', 'No separation of duties. One person controls the cash and the record of it.']] },
    { q: 'How did you handle voids and refunds?', ok: ['I had a ton of voids my first month. I kept hitting the wrong button.', 'Anything over twenty needed a manager. Slowed the line down every time.', 'Refunds went back on the card they paid with. People got mad about it.', 'I kept every slip. My trainer was terrifying.'],
      bad: [['I had the manager code. It was easier for everybody.', 'A shared override means nobody approves anything.'], ['Mostly cash ones, once the line died down for the night.', 'Late cash refunds with no customer around are the classic skim.'], ['If someone left their receipt, I\u2019d use it to fix mistakes later.', 'Abandoned receipts are how fake refunds get backed up.'], ['People don\u2019t want to wait for the slip, so I did the paperwork after.', 'No customer signature, no proof the refund was real.']] },
    { q: 'When did you last take real time off?', ok: ['I hate vacations, but they made everyone take one.', 'Couldn\u2019t afford one. I swapped shifts constantly, though.', 'Last spring. Whoever covered my close found my typo.', 'Two weeks in August. The place survived, which hurt my feelings.'],
      bad: [['I don\u2019t, really. Nobody else knows how I do the drawer.', 'People hiding something can\u2019t let anyone cover for them.'], ['I come in on my days off just to close. I like it done right.', 'Dedication, or protecting a pattern someone else would notice.'], ['Once. They called me about the numbers the whole time.', 'The numbers stopped working when they left.'], ['I\u2019d rather cash the days out. I don\u2019t love people in my station.', 'Avoids having anyone else look at their work.']] } ] };
const IV_FEE = { br: 25, n: 150, fb: 300 }, ivFee = S => Math.round(IV_FEE[S.diff] * (S.office ? .5 : 1));
function interview(S, id, free) {
  const c = (S.board || []).find(c => c.id === id); if (!c) return null; if (c.iv) return c.iv;
  if (!free && S.shops.length) { expense(S, 'other', ivFee(S)); if (anyOpen(S, S.t % 24)) S.ivH = 1; } // no sales while you're in the back asking questions
  const pool = ASK[S.diff] || ASK.n, qs = (S.diff === 'br' ? [pick(S, pool)] : pool).map(a => ({ a, bad: false })), hit = () => { const l = qs.filter(q => !q.bad); if (l.length) pick(S, l).bad = true; };
  if (c.sk) { hit(); if (S.diff === 'n' ? rng(S) < .5 : rng(S) < .3) hit(); } else if (S.diff === 'fb' && rng(S) < .12) hit(); // a messy last job can make an honest person sound bad
  c.iv = { qs: qs.map(({ a, bad }) => { const x = pick(S, bad ? a.bad : a.ok); return { q: a.q, a: bad ? x[0] : x, why: bad ? x[1] : '', bad }; }), done: false, right: 0 }; return c.iv;
}
function endInterview(S, id, marks) {
  const c = (S.board || []).find(c => c.id === id); if (!c || !c.iv || c.iv.done) return null; const v = c.iv;
  v.right = v.qs.filter((q, i) => (q.got = !!marks[i] === q.bad)).length; v.done = true; const flags = v.qs.filter(q => q.bad).length, all = v.right === v.qs.length;
  if (!c.sk) c.mood = clamp(c.mood + 6, 0, 100);
  v.verdict = !all ? (v.right ? 'You missed something. Your gut is still deciding.' : 'You were charmed. You learned nothing.') : !flags ? 'Clean as a whistle. Hire them before someone else does.' : S.diff === 'fb' && flags === 1 ? 'One real tell. Could be a sloppy last job, could be your cash. Pass, or hire them and lock down the register.' : 'Hard pass. That\u2019s a walking police report.';
  return v;
}

/* ---------- taxes ---------- */
const LIEN_MSG = 'There\u2019s a lien on your business. No loans, no new locations, no nothing until you pay Uncle Sam. He\u2019s a petty king.';
const AUDIT = { br: .08, n: .25, fb: .05 };
// Nobody can save you from a bad year. Each one has a catch.
const PREP = {
  diy: { name: 'TaxSlayyy', role: 'The app', fee: { br: 20, n: 60, fb: 100 }, off: .02, say: '\u201cYou\u2019ve got this, bestie! Question 1 of 214.\u201d', note: { br: 'Cheap.', n: 'Cheap. Any mistake is yours.', fb: 'Cheap. It only knows what you tell it.' } },
  hood: { name: 'Linda Okafor', role: 'The neighborhood preparer', fee: { br: 150, n: 500, fb: 900 }, off: .05, say: '\u201cBring me the box. Bring me the WHOLE box.\u201d', note: { br: 'Solid.', n: 'Good if your box is clean.', fb: 'She won\u2019t sign off on anything you can\u2019t prove.' } },
  papi: { name: 'Tax Pap\u00ed Chris', role: 'The best one', fee: { br: 300, n: 1500, fb: 3000 }, off: .1, say: '\u201cI\u2019m expensive and I\u2019m worth it. Period.\u201d', note: { br: 'Finds everything.', n: 'Finds everything. Books up fast.', fb: 'Every deduction you can defend. Late means an extension.' } },
  rick: { name: 'Refund Rick', role: 'In the back of Skip\u2019s Taxes & Vapes', fee: { br: 50, n: 50, fb: 50 }, off: 0, say: '\u201cThere she is! Sit down, you want a water? How many kids you got? None? How many you WANT?\u201d', note: { br: 'What could go wrong.', n: 'Big promises, tiny print.', fb: 'Paid on the size of the refund. Won\u2019t sign.' } } };
const PERIOD = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const TAXKEY = { sales: 'stp', income: 'itp', nest: 'nest' };
const prepOf = S => PREP[S.tax.prep] || PREP.hood, boxQ = S => (S.box ? .4 + .6 * S.box.q : .4); // a messy or missing shoebox means missed deductions
const daysTo = (S, b) => Math.ceil((b.due - S.t) / 24), lateFor = (S, b) => S.tax.prep === 'papi' && b.kind === 'income' && !b.skip && daysTo(S, b) <= 5;
// The honest number for a bill, after what your preparer finds.
function taxDue(S, b) { return r2(b.amt - (b.kind === 'income' && !b.skip && S.tax.prep !== 'auto' && S.tax.prep !== 'rick' ? b.amt * prepOf(S).off * boxQ(S) : 0)); }
const prepCost = (S, k) => Math.round(PREP[k].fee[S.diff] * (S.diff === 'fb' && S.tax.plan !== 'y' && (k === 'hood' || k === 'papi') ? .35 : 1) / 5) * 5; // four small filings a year instead of one big one
function prepFee(S, b) { if (b.kind !== 'income' || b.skip || S.tax.prep === 'auto') return 0; let f = prepCost(S, PREP[S.tax.prep] ? S.tax.prep : 'hood'); if ((!S.box || S.box.no) && (S.tax.prep === 'hood' || S.tax.prep === 'papi')) f = Math.round(f * 1.25); if (lateFor(S, b)) f += M3(S, 0, 300, 600); return f; }
function auditRisk(S, b, pay) {
  const share = 1 - pay / taxDue(S, b); if (share < .005) return 0;
  return S.diff === 'fb' ? clamp(AUDIT.fb + .015 * trail(S) + .4 * Math.max(0, share - .3), .03, .7) : AUDIT[S.diff];
}
function taxPost(S, amt) { S.cash -= amt; S.m.tax += amt; S.m.cf.op -= amt; } // penalties, straight through the tax line
function billTaxes(S, monthNo) {
  const mi = (monthNo + 1) % 12, qEnd = mi % 3 === 2, yEnd = mi === 11, fb = S.diff === 'fb';
  const open = k => S.bills.filter(b => b.kind === k).reduce((a, b) => a + b.amt, 0);
  const add = (kind, label) => { const amt = r2(S.L[TAXKEY[kind]] - open(kind)); if (amt < 1) return; const b = { id: S.nextId++, kind, amt, label, due: S.t + 24 * 20 }; S.bills.push(b); return b; };
  const made = []; if (mi === 0) S.boxDone = 0;
  if (qEnd && D_(S).salesTax) made.push(add('sales', `Sales tax, ${PERIOD[mi - 2]}\u2013${PERIOD[mi]}`));
  if (S.diff === 'br' ? qEnd : fb ? (S.tax.plan === 'q' ? qEnd : yEnd) : yEnd) {
    const b = add('income', yEnd && S.tax.plan === 'y' || S.diff === 'n' ? 'Income tax for the year' : `Income tax, ${PERIOD[mi - 2]}\u2013${PERIOD[mi]}`);
    if (b && fb && S.tax.plan === 'y') { const pen = r2(b.amt * .04); b.amt = r2(b.amt + pen); S.L.itp += pen; S.m.tax += pen; log(S, `Paying once a year has a price: a ${money(pen)} underpayment penalty, plus interest.`, 'bad'); }
    if (b) S.tax.ask = false;
    made.push(b);
  }
  if (yEnd) made.push(add('nest', 'Taxes on your 401(k) and Grandma\u2019s money'));
  const due = made.filter(Boolean); if (!due.length) { if (yEnd && fb) S.tax.ask = true; return; }
  if (S.diff === 'br') { for (const b of due) { if (S.tax.prep === 'rick' && b.kind === 'income') { fileRick(S, b.id); continue; } const r = fileTax(S, b.id, S.tax.fudge ? taxDue(S, b) * .7 : taxDue(S, b), true, prepFee(S, b)); log(S, S.tax.fudge ? `The auto-filer got creative and saved you ${money(b.amt - r.paid)}. We don\u2019t talk about it.` : `${S.tax.prep === 'auto' ? 'Auto-filer' : prepOf(S).name} paid ${money(r.paid)} in taxes${r.fee ? ` and charged you ${money(r.fee)}` : ''}. You didn\u2019t even have to put pants on.`, S.tax.fudge ? 'shady' : 'info'); } S.box = null; return; }
  log(S, `Tax time: ${money(due.reduce((a, b) => a + taxDue(S, b), 0))} due in 20 days. File at the county building.`, 'bad');
  if (yEnd && fb) S.tax.ask = true;
}
function fudged(S, b, saved, share, risk) { S.L.hid += saved; const caught = rng(S) < risk; S.hush.push({ amt: saved, kind: b.kind, share, caught, at: S.t + 24 * (caught ? 15 + Math.floor(rng(S) * 60) : 120) }); }
function fileTax(S, id, pay, force, forceFee) {
  const i = S.bills.findIndex(b => b.id === id), b = S.bills[i]; if (!b) return { ok: false, msg: 'That one\u2019s already filed.' };
  if (!force && b.kind === 'income' && S.tax.prep === 'rick' && !b.skip) return fileRick(S, id);
  const due = taxDue(S, b); pay = r2(clamp(pay, due * .5, due * 1.1)); if (Math.abs(pay - due) < 1) pay = due;
  if (!force && b.kind === 'income' && S.tax.prep === 'hood' && pay < due) return { ok: false, msg: 'Linda: \u201cI respect the gamble, but my license is not worth an extra few bucks. File at the courthouse or find a cheaper preparer who can take the risk.\u201d' };
  const sneak = !force && b.kind === 'income' && S.box && S.box.f ? Math.min(due * .3, due * .03 * S.box.f) : 0; if (sneak) pay = Math.max(due * .5, r2(pay - sneak)); // personal stuff you swiped as business
  const fee = force ? forceFee || 0 : prepFee(S, b); if (!force && S.cash < pay + fee) return { ok: false, msg: `You need ${money(pay + fee)} to file this.`, short: true };
  const risk = auditRisk(S, b, pay), saved = r2(due - pay);
  S.bills.splice(i, 1); if (fee) expense(S, 'other', fee);
  S.L[TAXKEY[b.kind]] -= b.amt; S.m.tax -= r2(b.amt - due); S.cash -= pay; S.m.cf.op -= pay; // pays down the liability; deductions are a credit
  if (saved > 0) { if (S.diff !== 'br') remember(S, 'fudge'); fudged(S, b, saved, saved / due, risk); } else if (saved < 0) S.m.tax -= saved;
  if (!force && b.kind === 'income' && S.tax.prep === 'diy' && rng(S) < .3 * (S.box && !S.box.no ? 1.2 - S.box.q : 1)) (S.oops = S.oops || []).push({ at: S.t + 24 * (15 + Math.floor(rng(S) * 25)), amt: Math.max(50, r2(due * .08)) });
  if (b.kind === 'income') S.box = null;
  if (!force) log(S, saved > 0 ? `Filed ${b.label.toLowerCase()} for ${money(pay)}. ${money(saved)} got... rounded.` : `Filed and paid ${money(pay)}: ${b.label.toLowerCase()}.${saved < 0 ? ' You overpaid.' : ''}`, saved > 0 ? 'shady' : 'good');
  return { ok: true, paid: pay, saved, risk, fee };
}
// He won't sign it. Sometimes it works great. Sometimes the store is a mattress outlet.
function fileRick(S, id) {
  const i = S.bills.findIndex(b => b.id === id), b = S.bills[i]; if (!b || b.kind !== 'income') return { ok: false, msg: 'Rick only does the big one.' };
  const saved = r2(b.amt * (.25 + .15 * rng(S))), cut = r2(50 + saved * .15), pay = r2(b.amt - saved); if (S.diff !== 'br' && S.cash < pay + cut) return { ok: false, msg: `You need ${money(pay + cut)} to file this.`, short: true };
  const z = rng(S), out = z < .5 ? 'good' : z < .8 ? 'mess' : 'gone'; S.bills.splice(i, 1); expense(S, 'other', cut + (out === 'gone' ? r2(saved * .25) : 0)); S.L.itp -= b.amt; S.cash -= pay; S.m.cf.op -= pay; if (S.diff !== 'br') remember(S, 'fudge'); S.box = null; S.w = S.w || {}; S.w.rick = 1;
  S.L.hid += saved; const caught = out === 'gone' || rng(S) < (out === 'mess' ? .6 : S.diff === 'fb' ? .06 + .015 * trail(S) : AUDIT[S.diff]); S.hush.push({ amt: saved, kind: 'income', share: saved / b.amt, caught, at: S.t + 24 * (caught ? (out === 'gone' ? 12 : 20) + Math.floor(rng(S) * 40) : 120) });
  log(S, `Refund Rick filed your taxes. You paid ${money(pay)} and gave him ${money(cut)}.`, 'shady'); return { ok: true, rick: out, paid: pay, saved, fee: cut };
}
// Not paying is a choice. A bad one, but a choice.
function skipBill(S, id) { const b = S.bills.find(b => b.id === id); if (!b || b.skip || S.diff === 'br') return { ok: false }; b.skip = 1; b.base = b.amt; b.mo = 0; b.next = Math.max(S.t, b.due) + 720; remember(S, 'dodge'); log(S, `You didn\u2019t pay: ${b.label.toLowerCase()}. It grows every month.`, 'shady'); return { ok: true }; }
function dodgeDay(S) {
  for (const b of S.bills.filter(b => b.skip && b.next <= S.t)) {
    b.mo++; b.next += 720; const pen = r2(b.base * (S.diff === 'fb' ? (b.mo <= 5 ? .05 : 0) + .005 : .05)), k = TAXKEY[b.kind]; b.amt = r2(b.amt + pen); S.L[k] += pen; S.m.tax += pen; log(S, `The tax bill got bigger. It does that. ${money(pen)} more.`, 'bad');
    if (b.mo < 4) continue; S.bills = S.bills.filter(x => x !== b); S.L[k] -= b.amt;
    if (S.diff === 'fb') { S.L.lien += b.amt; S.flags.frozen = S.t + 24 * 10; S.shops.forEach(s => { s.rep = clamp(s.rep - 8, 0, 100); }); log(S, `The IRS stopped waiting. ${LIEN_MSG}`, 'bad'); }
    else { const x = r2(b.amt * .1); S.cash -= b.amt; S.m.cf.op -= b.amt; taxPost(S, x); S.shops.forEach(s => { s.rep = clamp(s.rep - 6, 0, 100); }); log(S, `The IRS stopped waiting and took ${money(b.amt + x)} right out of your account.`, 'bad'); }
  }
}
// Can't cover it? They'll take it in pieces.
function taxPlan(S, id) {
  const i = S.bills.findIndex(b => b.id === id), b = S.bills[i]; if (!b || b.kind === 'sales' || S.diff === 'br') return { ok: false, msg: 'Payment plans are only for income tax.' }; const rate = S.diff === 'fb' ? .09 : .08;
  S.bills.splice(i, 1); S.L[TAXKEY[b.kind]] -= b.amt; S.loans.push({ id: S.nextId++, orig: b.amt, bal: b.amt, rate, months: 12, left: 12, pmt: r2(loanPay(b.amt, rate, 12)), irs: true }); if (b.kind === 'income') S.box = null;
  log(S, S.diff === 'fb' ? `Installment plan approved: ${money(b.amt)} over 12 months at 9%. It\u2019ll show up every time a bank looks at you.` : `Uncle Sam will take ${money(b.amt)} in pieces. He charges for the pieces.`, 'bad'); return { ok: true };
}
function payLien(S) {
  const amt = r2(S.L.lien || 0); if (amt <= 0) return { ok: false }; if (S.cash < amt) return { ok: false, msg: `You need ${money(amt)} to clear the lien.` };
  S.cash -= amt; S.m.cf.op -= amt; S.m.tax += amt - S.L.lien; S.L.lien = 0; delete S.flags.frozen; log(S, `Lien paid: ${money(amt)}. Uncle Sam says no hard feelings. He\u2019s lying.`, 'good'); return { ok: true };
}
function bust(S, h) {
  const type = S.shops.length ? S.shops[0].type || 'pizza' : 'pizza', work = M3(S, 100, 1000, 4000); S.L.hid -= h.amt; expense(S, 'other', work); // answering an audit costs money even before they find anything
  if (S.diff === 'fb') {
    // a real audit goes back three years and opens everything: what's still hidden, and what you thought you got away with. The fraud penalty is 75%
    const open = S.hush.reduce((a, x) => a + x.amt, 0), old = (S.past || []).filter(x => S.t - x.at < 720 * 36).reduce((a, x) => a + x.amt, 0); S.hush = []; S.past = []; S.L.hid -= open; S.m.tax += old; h = { ...h, amt: r2(h.amt + open + old) };
    const pen = r2(h.amt * .75); S.L.lien += h.amt + pen; S.m.tax += pen; S.shops.forEach(s => { s.rep = clamp(s.rep - 12, 0, 100); }); S.flags.frozen = S.t + 24 * 10;
    S.flags.audit = { amt: h.amt, pen, work }; log(S, `An audit letter just hit your desk. Babe\u2026 sit down. And maybe call a lawyer. ${money(h.amt)} in back taxes plus a ${money(pen)} penalty, and your account is frozen for 10 days. ${LIEN_MSG}`, 'bad'); return;
  }
  const pen = r2(h.amt * (S.diff === 'br' ? .25 : .35)), tot = h.amt + pen; S.cash -= tot; S.m.cf.op -= tot; S.m.tax += pen; S.flags.audit = { amt: h.amt, pen, work };
  if (S.diff === 'br') { log(S, ({ pizza: `An IRS agent pulled up, ate a slice, and took ${money(tot)}. Honestly? Fair.`, bar: `An IRS agent sat at your bar, took a shot on the house, and took ${money(tot)} on the way out.`, boutique: `An IRS agent tried on a blazer, kept the blazer, and took ${money(tot)}.`, ecom: `The IRS came by. They were nice about it. It\u2019s ${money(tot)}.` })[type], 'bad'); return; }
  S.shops.forEach(s => { s.rep = clamp(s.rep - 8, 0, 100); s.aw = clamp(s.aw - 4, 0, 100); });
  log(S, `Uncle Sam called. He wants his money and he put you on blast. Reputation and business took a hit, and he wants his money. That\u2019s ${money(h.amt)} in back taxes plus ${money(pen)} in penalties and interest.`, 'bad');
}
function taxDay(S) {
  if (S.oops) for (const o of S.oops.filter(o => o.at <= S.t)) { S.oops = S.oops.filter(x => x !== o); taxPost(S, o.amt); log(S, `TaxSlayyy missed a form. The IRS did NOT. That\u2019s ${money(o.amt)}.`, 'bad'); }
  for (const h of S.hush.filter(h => h.at <= S.t)) { if (!S.hush.includes(h)) continue; // an audit already took it
    S.hush = S.hush.filter(x => x !== h);
    if (h.caught) bust(S, h); else { S.L.hid -= h.amt; S.m.tax -= h.amt; if (S.diff === 'fb') (S.past = S.past || []).push({ amt: h.amt, at: S.t }); if (S.diff !== 'br') log(S, `Nobody ever asked about that ${money(h.amt)}. It\u2019s yours now. We never spoke.`, 'shady'); }
  }
  dodgeDay(S);
  for (const b of S.bills.filter(b => b.due <= S.t && !b.skip)) {
    const due = taxDue(S, b); if (S.diff !== 'br' && b.kind !== 'sales' && S.cash < due) { taxPlan(S, b.id); continue; }
    fileTax(S, b.id, due, true);
    if (S.popups) { const late = r2(due * (S.diff === 'fb' ? .1 : .05)); taxPost(S, late); log(S, `You forgot to file, so the county took ${money(due)} plus a ${money(late)} late fee. ${b.label}.`, 'bad'); }
    else log(S, `Your taxes got filed on time: ${money(due)}, ${b.label.toLowerCase()}.`, 'info');
  }
}

/* ---------- skimming and wage shaving ---------- */
const STICKY = { br: .2, n: .18, fb: .2 }, SHAVE = .08;
const CONTROLS = {
  cam: { name: 'Security camera', cost: 900, note: 'Catches sticky fingers on tape.' },
  pos: { name: 'Smart register', cost: 1200, note: 'Every sale is logged. Cuts skimming in half.' },
  two: { name: 'Two-person close', day: 25, note: 'One counts, one deposits. Skimming nearly stops.' } };
function buyControl(S, s, k) {
  const C = CONTROLS[k]; if (!C) return { ok: false }; s.ctl = s.ctl || {};
  if (C.day) { s.ctl[k] = !s.ctl[k]; return { ok: true }; }
  if (s.ctl[k]) return { ok: false }; if (S.cash < C.cost) return { ok: false, msg: `That costs ${money(C.cost)}.` };
  expense(S, 'other', C.cost); s.ctl[k] = true; log(S, `${C.name} installed at ${s.name}.`, 'good'); return { ok: true };
}
const giveBack = (S, amt) => { S.cash += amt; S.m.other -= amt; S.m.cf.op += amt; };
function removeEmp(S, s, e) { s.emps = s.emps.filter(x => x !== e); syncStaff(S, s); }
function skimDay(S) {
  for (const s of S.shops) {
    const ctl = s.ctl || {}; if (ctl.two && s.emps.length) expense(S, 'wages', CONTROLS.two.day);
    const e = s.emps.length ? s.emps[Math.floor(rng(S) * s.emps.length)] : null; if (!e || !s.dayLog || !s.dayLog[s.dayLog.length - 1]) continue; // tonight's closer
    e.cl = (e.cl || 0) + 1; e.os = (e.os || 0) + Math.round(rng(S) * 16 - 8);
    if (!e.sk || e.days < 7 || S.queue.some(q => q.emp === e.id)) continue;
    const rev = s.dayLog[s.dayLog.length - 1] * s.price, amt = Math.round(rev * (.05 + .08 * rng(S)) * (e.role === 'manager' ? 1.5 : 1) * (ctl.pos ? .5 : 1) * (ctl.two ? .15 : 1)); if (amt < 5) continue;
    expense(S, 'other', amt); e.took = (e.took || 0) + amt; e.os -= amt;
    if (S.diff === 'br') { if (e.took > 150 && rng(S) < .5) { giveBack(S, e.took); removeEmp(S, s, e); log(S, `Cat cam caught ${e.name} red-pawed \u{1F63E} Arrested, fired, money\u2019s back. That\u2019s ${money(e.took)}.`, 'good'); } continue; }
    if (ctl.cam && rng(S) < .3) { catchThief(S, s, e); continue; }
    if (S.diff === 'n' && rng(S) < .3) log(S, `Register\u2019s short again on ${e.name}\u2019s shifts \u{1F440} ${money(amt)} missing at ${s.name}.`, 'bad');
  }
}
function catchThief(S, s, e) { S.queue.push({ id: 'caught', shop: s.id, t: S.t, emp: e.id, name: e.name, took: Math.round(e.took || 0) }); removeEmp(S, s, e); if (!S.popups) resolveEvent(S, 1); }
function confront(S, shopId, empId) {
  const s = S.shops.find(x => x.id === shopId), e = s && s.emps.find(x => x.id === empId); if (!e) return { ok: false };
  if (e.asked != null && S.t - e.asked < 24 * 14) return { ok: false, msg: `You just asked ${e.name}. Give it two weeks.` }; e.asked = S.t;
  if (e.took > 0 && rng(S) < (s.ctl && s.ctl.cam ? .95 : .6)) { catchThief(S, s, e); return { ok: true, caught: true }; }
  e.mood = clamp(e.mood - (e.took ? 5 : 25), 0, 100);
  return { ok: true, text: e.took ? `${e.name} looks you dead in the eye. \u201cI would never.\u201d Then blinks. A lot.` : `${e.name} is hurt. \u201cI\u2019ve covered every shift you asked me to.\u201d Mood dropped.` };
}
function shaveDay(S) {
  if (S.shave) S.shops.forEach(s => s.emps.forEach(e => { e.mood = clamp(e.mood - 1.2, 0, 100); }));
  if (!(S.shaved > 150) || !S.shops.length || rng(S) >= ({ br: .006, n: .012, fb: .007 })[S.diff]) return;
  const mul = S.diff === 'br' ? 1.1 : S.diff === 'n' ? 2 : 3, amt = r2(S.shaved * mul), s = shopOf(S);
  expense(S, 'wages', amt); S.shaved = 0; S.shave = false; S.shops.forEach(x => { x.rep = clamp(x.rep - (S.diff === 'br' ? 1 : 6), 0, 100); });
  S.flags.claim = amt; log(S, `Your ${T_(s).worker} filed a wage claim. Pay back every penny, plus penalties. Turns out stealing from employees is still stealing. You paid ${money(amt)}.`, 'bad');
}

/* ---------- team ---------- */
const FIRST = ['Renee', 'Monet', 'Giselle', 'Tara', 'Benj', 'Marisol', 'Deshawn', 'Kayleigh', 'Tom\u00e1s', 'Bree', 'Jamal', 'Priyanka', 'Colt', 'Ximena', 'Trevor', 'Aaliyah', 'Hunter', 'Gio', 'Mackenzie', 'Darnell', 'Sofia', 'Brayden', 'Imani', 'Luis', 'Taylor', 'Nguyen', 'Shay', 'Ruthie', 'Dante'];
const QUIRKS = {
  late: 'Always 10 minutes late, but the regulars love them', snack: 'Eats the inventory. Costs up 3%', networker: 'Former Hill intern who knows everyone. Brings in customers',
  moody: 'Cries in the walk-in weekly. Mood swings', fast: 'Fastest hands in Arlington', charm: 'Sings while working. Customers leave happier', podcast: 'Has a podcast nobody listens to', genz: 'Speaks fluent Gen Z. No cap'
};
function newEmp(S, role, skill) {
  const D = D_(S), sk = skill || 1 + Math.floor(rng(S) * 5), qs = Object.keys(QUIRKS);
  const base = D.wage + S.mods.wageAdj + (sk - 3) * 2 + (role === 'manager' ? 8 : 0);
  return { id: S.nextId++, name: FIRST[Math.floor(rng(S) * FIRST.length)], role: role || 'worker', skill: sk, wage: Math.max(12, Math.round(base + rng(S) * 3 - 1)), mood: 65 + Math.round(rng(S) * 15), q: qs[Math.floor(rng(S) * qs.length)], days: 0, sk: rng(S) < (STICKY[S.diff] || 0) * (S.bg ? .35 : 1) * (S.flags.deter > S.t ? .6 : 1) };
}
const BG_COST = 75;
function syncStaff(S, s) { s.staff = s.emps.length + (s.founder ? 1 : 0); }
function refreshBoard(S) { S.board = []; for (let i = 0; i < 4; i++) S.board.push(newEmp(S, rng(S) < 0.22 ? 'manager' : 'worker')); if (S.shops && S.shops.length && !S.board.some(c => c.role === 'manager')) S.board[3] = newEmp(S, 'manager'); S.boardDay = Math.floor(S.t / 24); }
function postJob(S) { const c = 150; if (S.cash < c) return { ok: false, msg: `A job ad costs ${money(c)}.` }; expense(S, 'other', c); refreshBoard(S); return { ok: true }; }
function hire(S, shopId, candId) {
  const s = S.shops.find(x => x.id === shopId), i = (S.board || []).findIndex(c => c.id === candId);
  if (!s || i < 0) return { ok: false, msg: 'That candidate took another job.' };
  if (S.flags.jail > S.t) return { ok: false, msg: 'Nobody wants to work for you right now.' };
  const e = S.board[i];
  if (e.role === 'manager' && s.emps.some(x => x.role === 'manager')) return { ok: false, msg: `${s.name} already has a manager.` };
  if (S.bg) { if (S.cash < BG_COST) return { ok: false, msg: `The background check costs ${money(BG_COST)}.` }; expense(S, 'other', BG_COST); }
  S.board.splice(i, 1);
  if (e.role === 'manager') milestone(S, 'S2');
  s.emps.push(e); syncStaff(S, s); log(S, `You hired ${e.name} as ${e.role === 'manager' ? 'manager' : 'a ' + T_(s).worker} at ${s.name} for ${money(e.wage)}/hr.`, 'good'); return { ok: true, e };
}
function fire(S, shopId, empId) {
  const s = S.shops.find(x => x.id === shopId), e = s && s.emps.find(x => x.id === empId);
  if (!e) return { ok: false };
  const sev = e.wage * 8 * 3; expense(S, 'wages', sev);
  s.emps = s.emps.filter(x => x !== e); s.emps.forEach(x => { x.mood = clamp(x.mood - 6, 0, 100); }); syncStaff(S, s);
  log(S, `You let ${e.name} go from ${s.name} and paid ${money(sev)} in severance. The team is a little shaken.`, 'bad'); return { ok: true };
}
function giveRaise(S, shopId, empId) {
  const s = S.shops.find(x => x.id === shopId), e = s && s.emps.find(x => x.id === empId);
  if (!e) return { ok: false }; e.wage += 1; e.mood = clamp(e.mood + Math.max(4, 14 - 3 * (e.raises || 0)), 0, 100); e.raises = (e.raises || 0) + 1;
  log(S, `${e.name} got a $1 raise. Now ${money(e.wage)}/hr.`, 'good'); return { ok: true };
}
function teamDay(S) {
  if (!S.board || Math.floor(S.t / 24) - (S.boardDay || 0) >= 7) refreshBoard(S);
  const D = D_(S), mkt = D.wage + S.mods.wageAdj;
  for (const s of S.shops) {
    const d = S.days[S.days.length - 1], busy = d && d.lost / Math.max(1, d.pizzas + d.lost) > 0.2;
    const mgr = s.emps.some(e => e.role === 'manager');
    for (const e of s.emps.slice()) {
      e.days++;
      const target = 62 + (e.wage - mkt - (e.skill - 3) * 2 - (e.role === 'manager' ? 8 : 0)) * 5 + (mgr && e.role !== 'manager' ? 8 : 0) - (busy ? 12 : 0);
      e.mood = clamp(e.mood + (target - e.mood) * 0.12 + (e.q === 'moody' ? (rng(S) - 0.5) * 20 : 0), 0, 100);
      if (e.q === 'networker') s.aw = clamp(s.aw + 0.3, 0, 100);
      if (e.q === 'charm') s.rep = clamp(s.rep + 0.06, 0, 100);
      if (e.mood < 25 && rng(S) < 0.25) { s.emps = s.emps.filter(x => x !== e); syncStaff(S, s); log(S, `${e.name} quit ${s.name} by 2 AM text: "this job is giving burnout."`, 'bad'); }
    }
  }
}
function snackMul(s) { return (s.emps || []).some(e => e.q === 'snack') ? 1.03 : 1; }

/* ---------- planning ---------- */
function openHours(s) { const T = T_(s); return T.close - T.open; }
function estUnits(S, s) {
  const T = T_(s), q = qualOf(s), D = D_(S), cap = capacity(S, s); let u = 0;
  for (const k in T.w) u += Math.min(cap, footTraffic(S, s.x, s.y) * T.conv * (s.aw / 100 + 0.35) * T.w[k] * clamp(Math.pow(T.ref / s.price, 1.6), 0.15, 1.9) * q.f * (0.5 + s.rep / 100) * busy(S, s) * (1 + upSum(s, 'd')) * seasonMul(S, s));
  return Math.round(u);
}
function avgUnits(S, s) { const n = (s.dayLog || []).slice(-7); return n.length ? Math.round(n.reduce((a, b) => a + b, 0) / n.length) : estUnits(S, s); }
function forecast(S, plan) {
  const D = D_(S), out = { rev: 0, cogs: 0, wages: 0, ptax: 0, rent: 0, util: 0, mkt: 0, dep: 0, int: 0, shops: [] };
  for (const s of S.shops) {
    const p = (plan && plan[s.id]) || {}, units = p.units != null ? p.units : avgUnits(S, s), price = p.price || s.price, q = qualOf(s);
    const hires = p.hires || 0;
    const r = { id: s.id, units, price, rev: units * 30 * price, cogs: units * 30 * q.cogs * S.mods.cogsMul * snackMul(s), wages: payroll(S, s, hires * (D.wage + S.mods.wageAdj)) };
    r.ptax = r.wages * D.payrollTax; out.shops.push(r);
    out.rev += r.rev; out.cogs += r.cogs; out.wages += r.wages; out.ptax += r.ptax; out.rent += s.own ? 0 : s.rent; if (s.own) out.dep += s.own / BLDG_MONTHS; out.util += bills(S, s);
    out.mkt += (s.camp && MKT[s.camp] ? MKT[s.camp].perDay * 30 : 0); out.dep += Math.min(s.eq / DEP_MONTHS, Math.max(0, s.eq - s.ad));
  }
  out.int = S.loans.reduce((a, l) => a + l.bal * l.rate / 12, 0);
  out.ebt = out.rev - out.cogs - out.wages - out.ptax - out.rent - out.util - out.mkt - out.dep - out.int;
  out.tax = Math.max(0, out.ebt) * taxRates(S).income;
  out.ni = out.ebt - out.tax;
  return out;
}
function lockBudget(S, f) {
  const c = clock(S), month = c.dom <= 7 ? c.month : c.month + 1;
  S.budget = { month, rev: r2(f.rev), cogs: r2(f.cogs), wages: r2(f.wages + f.ptax), rent: r2(f.rent), other: r2(f.util + f.mkt + f.dep + f.int), tax: r2(f.tax), ni: r2(f.ni) };
  log(S, S.diff === 'fb' ? `Budget locked for Month ${month}: ${money(f.rev)} revenue, ${f.ni >= 0 ? 'net income' : 'net loss'} of ${money(Math.abs(f.ni))}.` : `Your guess for Month ${month}: ${money(f.rev)} in sales, ${f.ni >= 0 ? 'keep' : 'lose'} ${money(Math.abs(f.ni))}.`);
  return S.budget;
}

/* ---------- investors ---------- */
const INVESTORS = {
  gail:    { name: 'Auntie Gail', role: 'Friends and family', color: '#d1739b', min: 15000, max: 40000, mult: 1.0, want: 0.10, tough: 0.2, bio: 'Sold her dental practice. Mostly wants to know if you\u2019re eating.' },
  chad:    { name: 'Chad Whitmore', role: 'Angel investor, ex-Goldmine', color: '#3f6fb5', min: 40000, max: 150000, mult: 1.4, want: 0.15, tough: 0.55, bio: 'Patagucci vest. Asks about growth before he asks your name.' },
  linda:   { name: 'Vivian Park', role: 'Owns 9 restaurants in NoVA', color: '#2f8f6b', min: 75000, max: 250000, mult: 1.15, want: 0.2, tough: 0.7, bio: 'Lives in unit economics. Will want a board seat.' },
  kessler: { name: 'Kessler Capital', role: 'Brett\u2019s dad\u2019s fund', color: '#e0782f', min: 150000, max: 500000, mult: 1.8, want: 0.3, tough: 0.4, bio: 'Big checks, big egos. Wants a big slice.' }
};
function network(S) {
  const c = 250; if (S.cash < c) return { ok: false, msg: `Networking dinners cost ${money(c)}.` };
  S.inv = S.inv || { met: ['gail'], cool: {} };
  const left = Object.keys(INVESTORS).filter(k => !S.inv.met.includes(k));
  expense(S, 'other', c);
  if (!left.length) return { ok: true, msg: 'Nice dinner. Everyone there already knows you.' };
  const k = left[Math.floor(rng(S) * left.length)]; S.inv.met.push(k);
  log(S, `You met ${INVESTORS[k].name} (${INVESTORS[k].role}) at a networking dinner in Clarendon.`, 'good');
  return { ok: true, k, msg: `You met ${INVESTORS[k].name}. They\u2019ll take a pitch.` };
}
function pitchStats(S) {
  const ms = S.months, last = ms[ms.length - 1], prev = ms[ms.length - 2];
  const growth = last && prev && prev.pl.rev ? last.pl.rev / prev.pl.rev - 1 : 0;
  const margin = last && last.pl.rev ? last.pl.ni / last.pl.rev : 0;
  const gm = last && last.pl.rev ? last.pl.gross / last.pl.rev : 0;
  return { last, growth, margin, gm, acc: S.accuracy != null ? S.accuracy : null, annual: last ? last.pl.rev * 12 : 0, rep: S.shops.length ? Math.max(...S.shops.map(stars)) : 0 };
}
function pitchQuestions(S, k) {
  const p = pitchStats(S), pct = v => Math.round(v * 100) + '%';
  const plain = [
    { q: 'If I gave you a dollar, what would you do with it?', o: [['Open another spot where people already want us.', p.margin > 0 ? 2 : 0], ['Pay myself. I\u2019ve been through a lot.', -2], ['Get the word out, then hire a manager so I can sleep.', 1]] },
    { q: p.growth >= 0 ? 'Sales went up last month. What happened?' : 'Sales dropped last month. What happened?', o: [[p.growth >= 0 ? 'People came back and brought friends.' : 'We had a bad month, and here\u2019s what I changed.', p.growth >= 0 ? 2 : 1], ['Everybody\u2019s sales did that.', -1], ['Vibes.', -2]] },
    { q: p.margin > 0 ? 'You\u2019re making money. How do you keep it that way?' : 'You\u2019re losing money. What\u2019s the plan?', o: [[p.margin > 0 ? 'Keep prices fair and don\u2019t overstaff the slow days.' : 'Cut the slow shifts and raise prices a little.', 2], ['Sell more. Obviously.', 0], ['Manifesting.', -2]] },
    { q: 'What do customers say about you?', o: [[`We\u2019re at ${p.rep}\u2605, and I read every review.`, p.rep >= 4 ? 2 : 1], ['The bad reviews are all my ex.', -1], ['I don\u2019t look. Self care.', -2]] },
    { q: `${RIVALS[(S.shops[0] && S.shops[0].type) || 'pizza'].name} is coming for your block. Why do you win?`, o: [['The regulars know us by name.', 2], ['We\u2019ll spend more than them.', -1], ['Because they\u2019re ugly.', 0]] }
  ];
  const Q = S.diff !== 'fb' ? plain : [
    { q: `Walk me through your gross margin. It's ${pct(p.gm)}.`, o: [['Supplier costs are locked in and we price above the market.', p.gm > 0.6 ? 2 : 0], ['It\u2019s a timing thing. It\u2019ll fix itself.', -1], [`It\u2019s ${p.gm > 0.6 ? 'strong, and here\u2019s how I keep it there' : 'thin. My plan is a 10% price increase'}.`, 1]] },
    { q: `Revenue ${p.growth >= 0 ? 'grew' : 'fell'} ${pct(Math.abs(p.growth))} last month. Why?`, o: [[p.growth >= 0 ? 'Marketing and word of mouth are compounding.' : 'One bad month. Here\u2019s exactly what changed.', p.growth >= 0 ? 2 : 1], ['The whole market is up.', p.growth > 0.1 ? 0 : -1], ['Vibes.', -2]] },
    { q: p.acc != null ? `You budgeted last month and landed ${pct(p.acc)} on revenue. Can I trust your forecast?` : 'Did you budget last month?', o: [[p.acc != null ? 'Yes. I lock a budget every month and track variance.' : 'Not yet, but I will.', p.acc != null && p.acc > 0.85 ? 2 : p.acc != null ? 0 : -1], ['Forecasts are just guesses anyway.', -2], ['I show you a base case and an upside case.', p.acc != null ? 1 : 0]] },
    { q: 'What do you do with my money?', o: [['Open a second location in a proven neighborhood.', p.margin > 0 ? 2 : 0], ['Pay myself back. I\u2019ve been grinding.', -2], ['Marketing, then a manager so I can scale.', 1]] },
    { q: `${RIVALS[(S.shops[0] && S.shops[0].type) || 'pizza'].name} is coming for your block. Why do you win?`, o: [[`Our ratings are better. We\u2019re at ${p.rep}\u2605.`, p.rep >= 4 ? 2 : 0], ['We\u2019ll outspend them.', -1], ['The neighborhood knows us. We sponsor the high school team.', S.flags.community ? 2 : 0]] }
  ];
  let z = (S.seed + S.t + k.length) >>> 0; const r = () => { z = (z * 1664525 + 1013904223) >>> 0; return z / 4294967296; }; return Q.sort(() => r() - 0.5).slice(0, 3);
}
/* ---------- rivals ---------- */
const RIVALS = {
  pizza: { name: 'Big Slice', short: 'BS', boss: 'Brett Kessler', who: 'brett', bio: 'VC-funded. "Not a pizza place. A pizza platform."' },
  bar: { name: 'Shots & Ladders', short: 'S&L', boss: 'Tanner Cole', who: 'tanner', bio: 'Every drink comes with a slide. Zero of them are good.' },
  boutique: { name: 'Fad Factory', short: 'FF', boss: 'Blaire Sutton', who: 'blaire', bio: '$9 tops that last one brunch.' },
  ecom: { name: 'Ship Happens', short: 'SH', boss: 'Dropship Dave', who: 'dave', bio: 'Forty products. He has never touched one of them.' }
};
// who runs each rival location: a familiar face or a random founder
const BOSSES = { pizza: ['Dominic Crust', 'Brett Kessler', 'Benj Pepperoni'], bar: ['Erica Martini', 'Tanner Cole', 'Tara Ble'], boutique: ['Giselle Couture', 'Blaire Sutton', 'Edda Vogue'], ecom: ['Dropship Dave', 'Kendall Unboxed'] };
const bossOf = r => (r && r.boss) || RIVALS[(r && r.type) || 'pizza'].boss;
const rivalsNear = (S, s) => (S.rivals || []).filter(r => r.type === (s.type || 'pizza') && (s.type === 'ecom' || Math.abs(r.x - s.x) + Math.abs(r.y - s.y) <= 3));
const RIVAL_BITE = { br: .06, n: .16, fb: .2 };
// how many customers are left after nearby rivals take their share
function rivalCut(S, s) {
  let cut = 0; rivalsNear(S, s).forEach((r, i) => { cut += (RIVAL_BITE[S.diff] || .16) * r.str * (i ? .5 : 1); });
  if (S.priceWar && S.priceWar.until > S.t && S.priceWar.type === (s.type || 'pizza')) cut += S.priceWar.mine ? -.06 : .1;
  return clamp(1 - cut, .55, 1.1);
}
function placeRival(S, type, near) {
  const free = S.city.tiles.filter(x => x.k === 'lease'), d = t => Math.abs(t.x - near.x) + Math.abs(t.y - near.y);
  // always leave the player at least two places to rent
  const t = (free.length > 2 ? free.sort((a, b) => d(a) - d(b))[0] : null) || placeNear(S, near.x, near.y, 'lot'); if (!t) return null;
  const r = { id: S.nextId++, type, x: t.x, y: t.y, str: S.diff === 'br' ? .5 : .8, rent: t.rent || 8500, since: S.t, cash: 120000, last: 0, boss: S.nextBoss || pick(S, BOSSES[type]) }; S.nextBoss = null;
  t.k = 'rival'; t.v = 'rival'; delete t.rent; S.rivals = (S.rivals || []).concat(r);
  if (type === 'pizza') S.rival = S.rival || { x: t.x, y: t.y, strength: 1 }; // kept for older versions of the game
  if (S.flags.rivalAt == null) S.flags.rivalAt = S.t;
  return r;
}
function closeRival(S, r, why) {
  S.rivals = S.rivals.filter(x => x !== r); const t = tile(S, r.x, r.y);
  if (t && t.k === 'rival') { t.k = 'lease'; t.v = 'lease'; t.rent = r.rent || 8500; t.vac = 0; delete t.base; delete t.pop0; }
  S.flags['rivalGone_' + r.type] = S.t; log(S, `${RIVALS[r.type].name} closed a location. ${why}`, 'good');
}
// What a rival location earns in a month, from the same demand formula you live with.
function rivalMonth(S, r) {
  if (r.type === 'ecom') { const rev = 26000 + 30000 * r.str * rng(S); return { rev, ni: rev * (.02 + .12 * r.str) - 1500 }; }
  const T = TYPES[r.type], q = T.qual[1], mine = S.shops.some(s => (s.type || 'pizza') === r.type && Math.abs(s.x - r.x) + Math.abs(s.y - r.y) <= 3), hrs = T.close - T.open;
  let units = 0; for (const k in T.w) units += Math.min(2.2 * T.perStaff, footTraffic(S, r.x, r.y) * T.conv * .72 * (.5 + .5 * r.str + .35) * T.w[k] * D_(S).demand * (BAL[S.diff] || BAL.n)[r.type]);
  const rev = units * 30 * (T.dow.reduce((a, b) => a + b) / 7) * T.ref * (mine ? .85 : 1), cost = rev * q.cogs / T.ref + (r.rent || 8500) + UTIL + rev * BILLS[S.diff] + 1.8 * D_(S).wage * hrs * 30;
  return { rev, ni: rev - cost };
}
const FLOPS = ['They forgot to unlock the front door for nine days.', 'The founder is "pivoting to wellness."', 'Turns out the investor was the founder\u2019s mom.', 'They hired a DJ instead of a manager.', 'Health inspector found a raccoon. The raccoon was the manager.'];
function rivalsClose(S) { // once a month
  for (const r of (S.rivals || []).slice()) {
    const R = RIVALS[r.type], m = rivalMonth(S, r); r.last = Math.round(m.ni); r.rev = Math.round(m.rev); r.cash += m.ni;
    if (S.diff === 'br') { if (rng(S) < .5) closeRival(S, r, FLOPS[Math.floor(rng(S) * FLOPS.length)]); continue; }
    r.str = clamp(r.str + (S.diff === 'fb' ? (m.ni > 0 ? .05 : -.05) : (rng(S) - .4) * .15), .1, 1.2);
    if (r.str <= .2 || (S.diff === 'fb' && r.cash < 0) || (S.diff === 'n' && rng(S) < .06)) { closeRival(S, r, S.diff === 'fb' ? 'They ran out of cash.' : 'Rent was due. So were they.'); continue; }
    const same = S.rivals.filter(x => x.type === r.type).length;
    const grow = same < 3 && (S.diff === 'fb' ? r.cash > buildoutBase(r.type) * 1.6 && m.ni > 0 : S.t - r.since > 24 * 60 && rng(S) < .12);
    if (grow) { const n = placeRival(S, r.type, r); if (n) { if (S.diff === 'fb') { r.cash -= buildoutBase(r.type) * 1.6; n.cash = 50000; } log(S, `${R.name} opened another location. ${bossOf(r)} posted about "the grind."`, 'bad'); } }
  }
}
const buildoutBase = type => TYPES[type].equip;

/* ---------- sabotage ---------- */
const SABOTAGE = {
  reviews: { name: 'Post fake bad reviews', icon: '⭐', cost: 900, shady: true, hit: .3, yes: r => `Forty one-star reviews of ${r.name} by lunch. "Found a band-aid. It wasn\u2019t mine."`, no: () => 'The reviews all got flagged. You used the same typo in every one.' },
  poach: { name: 'Poach their best employee', icon: '🧲', cost: 1800, hit: .25, yes: r => `You stole ${r.name}\u2019s best person. They cried. In a good way.`, no: r => `They used your offer to get a raise at ${r.name}. Ouch.` },
  tip: { name: 'Tip off the inspector', icon: '📋', cost: 500, shady: true, hit: .35, yes: r => `An inspector spent three hours inside ${r.name}. Three.`, no: r => `${r.name} passed. With a smiley face.` },
  next: { name: 'Open a pop-up next to them', icon: '', cost: 1500, hit: .2, yes: () => 'You opened next to them. You waved.', no: () => 'You opened next to them. They have better parking.' },
  spot: { name: 'Take their Saturday spot', icon: '', cost: 300, hit: .12, yes: () => 'You got there first. With a chair.', no: () => 'They brought a bigger chair.' },
  vandal: { name: 'Rearrange their front window', icon: '', cost: 200, shady: true, hit: .3, yes: () => 'Their window\u2019s a little more OPEN now.', no: () => 'It\u2019s safety glass. You hurt your foot.' },
  war: { name: 'Start a price war', icon: '⚔️', cost: 0, hit: .15, yes: r => `Your prices are down 10% for two weeks and ${r.name} is sweating.`, no: r => `${r.name} matched your prices in an hour. Now everybody\u2019s broke.` }
};
// win = chance it works, caught = chance a shady move comes back to you
const SAB_ODDS = { br: { win: .85, caught: .1, fine: 100, rep: 1 }, n: { win: .6, caught: .25, fine: 4000, rep: 7 }, fb: { win: .45, caught: .1, fine: 20000, rep: 15 } };
const sabWait = (S, k) => Math.max(0, Math.ceil(((S.sab && S.sab[k]) || 0) - S.t) / 24);
function sabotage(S, rivalId, k) {
  const r = (S.rivals || []).find(x => x.id === rivalId), A = SABOTAGE[k], O = SAB_ODDS[S.diff] || SAB_ODDS.n; if (!r || !A) return { ok: false, msg: 'They already closed.' };
  const R = RIVALS[r.type], s = S.shops.find(x => (x.type || 'pizza') === r.type) || S.shops[0]; if (!s) return { ok: false, msg: 'Open a shop first. Then start drama.' };
  if (sabWait(S, k) > 0) return { ok: false, msg: 'Too soon. Let things cool off.' };
  if (S.cash < A.cost) return { ok: false, msg: `That costs ${money(A.cost)}.` };
  if (A.cost) expense(S, 'other', A.cost);
  S.sab = S.sab || {}; S.sab[k] = S.t + 24 * 21; S.flags.beef = S.t + 24 * 30;
  const win = rng(S) < O.win; let text = (win ? A.yes : A.no)(R), caught = false;
  if (win) r.str = clamp(r.str - A.hit, .1, 1.2); if (A.shady && S.diff !== 'br') remember(S, 'vandal'); r.mad = (r.mad || 0) + 1; // hit them and they hit back harder
  if (k === 'war') { S.priceWar = { type: r.type, mine: win, until: S.t + 24 * 14 }; S.shops.filter(x => (x.type || 'pizza') === r.type).forEach(x => { x.warPrice = x.price; x.price = Math.max(1, Math.round(x.price * .9)); }); }
  if (k === 'poach' && win) { const e = newEmp(S, 'worker', 4); e.wage += 1; s.emps.push(e); syncStaff(S, s); text += ` ${e.name} starts at ${s.name} tomorrow.`; }
  if (A.shady && rng(S) < O.caught) {
    caught = true; expense(S, 'other', O.fine); S.shops.forEach(x => { x.rep = clamp(x.rep - O.rep, 0, 100); });
    text += S.diff === 'br' ? ` ${bossOf(r)} found out and sent you a ${money(O.fine)} glitter bomb. You paid for it. Somehow.` : ` Then it got traced back to you. ${R.name}\u2019s lawyers settled for ${money(O.fine)}, and everybody read about it.`;
  }
  if (bossOf(r) === 'Erica Martini' && A.shady && s) { S.later = (S.later || []).concat({ at: S.t + 72, s: s.id, text: 'Erica knew it was you. She ALWAYS knows. She bought every one of your regulars a round and sent you the receipt.', fx: { c: -.5, b: [.8, 5, 'Erica got you back'] } }); text += ' Erica saw the whole thing. Erica said nothing. That\u2019s worse.'; }
  log(S, text, caught ? 'bad' : A.shady ? 'shady' : win ? 'good' : 'info'); return { ok: true, win, caught, text };
}
function rivalDay(S) {
  if (S.priceWar && S.priceWar.until <= S.t) { S.shops.forEach(s => { if (s.warPrice) { if (s.price < s.warPrice) s.price = s.warPrice; delete s.warPrice; } }); log(S, 'The price war is over. Prices are back to normal.'); S.priceWar = null; }
  // rivals show up for each kind of business you run
  for (const type of new Set(S.shops.map(s => s.type || 'pizza'))) {
    if ((S.rivals || []).some(r => r.type === type) || S.queue.some(q => q.id === 'rival')) continue;
    const gone = S.flags['rivalGone_' + type], oldest = Math.max(...S.shops.filter(s => (s.type || 'pizza') === type).map(s => (s.dayLog || []).length));
    if (oldest >= 13 && (gone == null || S.t - gone > 24 * 45) && rng(S) < .15) { rollEvent(S, 'rival', type); break; }
  }
  // and sometimes they play dirty
  const beef = S.flags.beef > S.t;
  for (const s of S.shops) {
    const r = rivalsNear(S, s)[0]; if (!r) continue; const R = RIVALS[r.type];
    if (S.diff === 'br') { if (rng(S) < (beef ? .06 : .02)) log(S, brFail(S, r, s), 'good'); continue; } // on Brain Rot it never works
    const why = S.diff === 'fb' ? (r.last < 1500 ? .02 : .009) : .013; // on Finance Bro they fight when you're costing them money
    if (rng(S) >= why * (beef ? 2.2 : 1) * (1 + .25 * Math.min(4, r.mad || 0))) continue;
    const L = ['rReviews', 'rSnitch']; if (!S.priceWar) L.push('rWar'); if (s.emps.length) L.push('rPoach'); if (s.type !== 'ecom') L.push('rVandal', 'rNext', 'rSpot'); const e = s.emps.slice().sort((a, b) => b.skill - a.skill)[0], id = pick(S, L);
    card(S, id, s, { boss: bossOf(r), r: r.id, emp: e && e.id, name: e && e.name, why: (r.mad || 0) > 0 ? 'vandal' : '' });
  }
  // doing well brings more of them
  if (S.diff !== 'br' && S.shops.length && S.rivals.length < 4 && keepAvg(S, 3) > 20000 && !S.queue.length && rng(S) < .004) { log(S, 'You\u2019re doing good, so here they come.', 'bad'); rollEvent(S, 'rival', shopOf(S).type || 'pizza'); }
}
const brFail = (S, r, s) => { const b = bossOf(r), e = s.emps[0]; return pick(S, [`${b} cut prices so low they paid a customer.`, e ? `${b} offered ${e.name} a job. ${e.name} read it out loud to the whole shop.` : `${b} booked your spot for last week.`, `${b} opened next door to the wrong shop.`, `${b} left you a bad review from their real account.`, `${b} reported you to the wrong city.`, `${b} booked your spot for last week.`, `${b} threw a brick. It was foam. It hit them.`]); };

/* ================= Update 2: the world fights back ================= */
const EC_W = Object.values(TYPES.ecom.w).reduce((a, b) => a + b, 0), FROZEN = 'Your account is frozen until the IRS is done with you.';
const M3 = (S, br, n, fb) => ({ br, n, fb })[S.diff];
const post = (S, rev, cogs) => { S.cash += rev - cogs; S.m.rev += rev; S.m.cogs += cogs; S.m.cf.op += rev - cogs; S.today.rev += rev; S.stats.rev += rev; }; // money that didn't come from a normal sale
const keepAvg = (S, n) => { const m = S.months.slice(-(n || 6)); return m.length ? m.reduce((a, x) => a + x.pl.ni, 0) / m.length : 0; };
const nightUnits = (S, s, day) => { const T = T_(s), b = s.booked, a = s.away; s.booked = 0; s.away = 0; let u = 0; for (const h in T.w) u += T.w[h]; u *= flow(S, s, day) / buffMul(S, s); s.booked = b; s.away = a; return u; };
function remember(S, k) { S.w = S.w || {}; S.w[k] = (S.w[k] || 0) + 1; S.w['at_' + k] = S.t; }
const lately = (S, k, days) => !!(S.w && S.w['at_' + k] != null && S.t - S.w['at_' + k] < 24 * days);
const trail = S => S.w ? (S.w.fudge || 0) + (S.w.skim || 0) : 0;
// small wins between the big ones. S.cheer holds the ones the player hasn't seen yet
function milestone(S, k) { S.ms = S.ms || {}; if (S.ms[k]) return; S.ms[k] = 1; S.cheer = (S.cheer || []).concat(k); }
function card(S, id, s, extra) { if (S.queue.some(q => q.id === id) || S.queue.length > 1) return false; S.queue.push(Object.assign({ id, shop: s && s.id, t: S.t }, extra || {})); if (!S.popups) resolveEvent(S, EVENTS[id].safe || 0); return true; }
// a choice that changes something you can see
const pay = (text, fx, also) => S => { const extra = also ? also(S) : null, x = impact(S, S._s, Object.assign({}, fx, { e: S._it.emp })); return { text: typeof text === 'function' ? text(S) : text, c: x.c + ((extra && extra.c) || 0), n: x.n.concat((extra && extra.n) || []), quit: x.quit }; };
const spend = (S, amt, cat) => { expense(S, cat || 'other', amt); return { c: -amt }; };

/* ---- online store ---- */
function ecomOrders(S, s) { const P = PRODUCTS[s.prod] || PRODUCTS.candles; return ((s.aw || 0) * .13 + (s.adB || 0) / (P.cac * .8 * (1 + (s.adB || 0) / 450))) * ECOM[S.diff] * 1.35; }
const unitCost = s => qualOf(s).cogs, roomLeft = s => Math.max(0, PLACES[s.place].cap - (s.stock || 0) - (s.coming || []).reduce((a, c) => a + c.n, 0));
function buyStock(S, s, n) {
  n = Math.min(Math.round(n), roomLeft(s)); if (n <= 0) return { ok: false, msg: 'There\u2019s no room left. Sell something first.' };
  const c = r2(n * unitCost(s) * (n >= 500 ? .9 : 1)); if (S.cash < c) return { ok: false, msg: `That\u2019s ${money(c)} up front.` };
  S.cash -= c; S.m.cf.op -= c; S.L.stock = (S.L.stock || 0) + c; s.coming = (s.coming || []).concat({ n, c, at: S.t + 24 * (S.diff === 'br' ? 1 : 3) }); s.stockC = (s.stockC || 0); return { ok: true, n, c };
}
function setProduct(S, s, k) { if (!PRODUCTS[k] || s.type !== 'ecom') return { ok: false }; if ((s.stock || 0) + (s.coming || []).length > 0) return { ok: false, msg: 'Sell what you have first. It\u2019s in the way.' }; s.prod = k; s.price = PRODUCTS[k].ref; return { ok: true }; }
function ecomDay(S, s) {
  const P = PRODUCTS[s.prod], sold = s.dayLog && s.dayLog.length ? s.dayLog[s.dayLog.length - 1] : 0;
  for (const c of (s.coming || []).filter(c => c.at <= S.t)) { s.stock = (s.stock || 0) + c.n; s.stockC = (s.stockC || 0) + c.c; } s.coming = (s.coming || []).filter(c => c.at > S.t);
  let back = 0; for (let i = 0; i < Math.min(400, sold); i++) if (rng(S) < P.ret * (s.q === 2 ? .7 : s.q === 0 ? 1.3 : 1)) back++;
  if (back) { const refund = back * s.price, st = refund * taxRates(S).sales, good = Math.round(back * .7), v = Math.min(unitCost(s) * good, unitCost(s) * back); S.cash -= refund + st + back * SHIP; S.L.stp -= st; S.m.rev -= refund; S.m.cogs += back * SHIP - v; S.m.cf.op -= refund + st + back * SHIP; s.stock = (s.stock || 0) + good; s.stockC = (s.stockC || 0) + v; S.L.stock = (S.L.stock || 0) + v; s.back = (s.back || 0) + back; if (!S.flags.sentBack) S.flags.sentBack = 1; }
  if (s.adB) { S.L.ap = (S.L.ap || 0) + s.adB; S.m.mkt += s.adB; s.aw = clamp(s.aw + s.adB / 100 * .9 * (1 - s.aw / 92), 0, 100); }
  if (S.diff === 'br' || S.autoMgr) { const need = Math.max(40, sold * 8); if ((s.stock || 0) < need && !(s.coming || []).length) { let n = Math.max(120, sold * 14); while (n > 20 && n * unitCost(s) > S.cash * .4) n = Math.round(n / 2); if (n > 20) buyStock(S, s, n); } if (S.diff === 'br') { const good = keepAvg(S, 1) > 0; s.adB = clamp(Math.round((s.adB || 60) * (good ? 1.02 : .99)), 40, 260); } }
}

/* ---- buildings: the bank, the tax, and everything that breaks ---- */
const BUY = { br: { x: 95, down: .1, rate: .06, cover: 0, close: 0, tax: .01 }, n: { x: 130, down: .2, rate: .08, cover: 1.1, close: .01, tax: .0165 }, fb: { x: 171, down: .25, rate: .075, cover: 1.25, close: .03, tax: .0165 } };
const canBuy = S => (S.style === 'story' ? S.story.ch > 1 : true) && S.months.length >= 12;
function buildingTerms(S, s) {
  const B = BUY[S.diff], dev = S.flags.dev, price = Math.round(s.rent * B.x / 1000) * 1000, down = Math.round(price * (B.down - (dev ? .03 : 0))), rate = Math.round((B.rate - (dev ? .005 : 0)) * 1000) / 1000, loan = price - down, closing = Math.round(price * B.close);
  const pmt = r2(loanPay(loan, rate, 300)), tax = r2(price * B.tax / 12), can = Math.max(0, keepAvg(S, 6)) + s.rent; // the rent you stop paying helps
  return { price, down, loan, rate, months: 300, pmt, tax, closing, dev: !!dev, cover: B.cover ? can / (pmt + tax) : 9, needs: B.cover };
}
function buyBuilding(S, id) {
  const s = S.shops.find(x => x.id === id); if (!s || s.own) return { ok: false, msg: 'You already own it.' };
  if (s.type === 'ecom') return { ok: false, msg: 'This space isn\u2019t for sale.' };
  if (S.months.length < 12) return { ok: false, msg: 'You want to BUY it? You just learned where the light switch is. Come back after a full year.' };
  if (!canBuy(S)) return { ok: false, msg: 'Finish Chapter 1 first. The bank wants to see you last a month.' };
  if (S.L.lien > 0.5) return { ok: false, msg: LIEN_MSG };
  if (S.flags.noLoan > S.t) return { ok: false, msg: '\u201cWe remember you.\u201d That\u2019s all they said.' };
  const q = buildingTerms(S, s); if (q.needs && q.cover < q.needs) return { ok: false, msg: '\u201cWe looked at your numbers. Then we looked at each other.\u201d' };
  if (S.cash < q.down + q.closing) return { ok: false, msg: `You need ${money(q.down + q.closing)} up front.` };
  if (peek(S, 'bank')) return { ok: false, msg: 'The bank looked at your books and called somebody. Check your phone.' };
  S.cash -= q.price; S.m.cf.inv -= q.price; S.L.bldg += q.price; if (q.closing) expense(S, 'other', q.closing);
  S.loans.push({ id: S.nextId++, orig: q.loan, bal: q.loan, rate: q.rate, months: 300, left: 300, pmt: q.pmt, mort: s.id }); S.cash += q.loan; S.m.cf.fin += q.loan;
  S.cash += s.deposit; S.L.dep -= s.deposit; S.m.cf.inv += s.deposit; s.deposit = 0;
  s.own = q.price; s.ownD = 0; s.val = q.price; s.payT = S.diff === 'br' ? 'auto' : 'm'; s.pt = 0; s.pre = 0; s.fixAt = S.t; log(S, `You bought the building at ${s.name} for ${money(q.price)}. No more rent. Sal the landlord cried a little.`, 'good'); return { ok: true };
}
const ptRate = S => BUY[S.diff].tax, ptMonth = (S, s) => r2((s.val || s.own) * ptRate(S) / 12);
function ptPay(S, s) { const a = r2(s.pt || 0); if (a < .01) return { ok: false }; if (S.cash < a) return { ok: false, msg: `You need ${money(a)}.` }; S.cash -= a; S.m.cf.op -= a; S.L.pt = r2(S.L.pt - a); if (Math.abs(S.L.pt) < .05) { S.m.prop += -S.L.pt; S.L.pt = 0; } s.pt = 0; s.ptLate = 0; return { ok: true, a }; }
const ptLeft = (S, s) => Math.max(0, r2(ptMonth(S, s) * (12 - (clock(S).month + 1) % 12) - (s.pre || 0)));
function ptAhead(S, s) { // pay for the rest of the year now
  const a = ptLeft(S, s); if (a < 1) return { ok: false, msg: 'The rest of the year is already paid.' }; if (S.cash < a + (s.pt || 0)) return { ok: false, msg: `You need ${money(a + (s.pt || 0))}.` }; if (s.pt) ptPay(S, s); S.cash -= a; S.m.cf.op -= a; s.pre = r2((s.pre || 0) + a); S.L.pre = r2((S.L.pre || 0) + a); return { ok: true, a };
}
function propTax(S, monthNo) { // runs inside the month close, before the books are drawn up
  const mi = (monthNo + 1) % 12, D = S.diff;
  for (const s of S.shops) { if (!s.own) continue;
    const owe = s.pt || 0; let a = ptMonth(S, s); S.m.prop += a; const u = Math.min(a, s.pre || 0); if (u) { s.pre = r2(s.pre - u); S.L.pre = r2(S.L.pre - u); a -= u; } if (s.pre < .02) { S.L.pre = r2(S.L.pre - s.pre); S.m.prop += s.pre; s.pre = 0; }
    s.pt = (s.pt || 0) + a; S.L.pt = (S.L.pt || 0) + a;
    if ((D === 'br' || s.payT === 'm' || s.payT === 'esc') && s.pt > 0) { if (S.cash >= s.pt || D === 'br') { S.cash -= s.pt; S.m.cf.op -= s.pt; S.L.pt -= s.pt; s.pt = 0; } }
    else if ((s.payT === 'q' && mi % 3 === 2 || mi === 11) && s.pt > 1) log(S, `Property tax for ${s.name}: ${money(s.pt)}. Pay it in the Shop tab${mi === 11 ? ' before January ends' : ''}.`, 'bad');
    if (mi === 0 && owe > 1 && s.pt > 1) { const pen = r2(owe * .1); S.m.prop += pen; s.pt += pen; S.L.pt += pen; s.ptLate = 1; log(S, `Girl the year is OVER. That\u2019s a penalty. ${money(pen)} on the property tax at ${s.name}.`, 'bad'); }
    else if (s.ptLate && s.pt > 1) { const i = r2(s.pt * .015); S.m.prop += i; s.pt += i; S.L.pt += i; s.ptLate++; if (s.ptLate > 3) { if (D === 'fb') { S.L.lien = (S.L.lien || 0) + s.pt; S.L.pt -= s.pt; s.pt = 0; s.ptLate = 0; log(S, 'The city put a lien on the building. You can\u2019t sell it or refinance it until you pay.', 'bad'); } else if (S.cash > s.pt) { S.cash -= s.pt; S.m.cf.op -= s.pt; S.L.pt -= s.pt; log(S, `The city took ${money(s.pt)} for your property tax. They didn\u2019t ask.`, 'bad'); s.pt = 0; s.ptLate = 0; } } }
  }
  if (Math.abs(S.L.pt || 0) < .05) { S.m.prop -= S.L.pt || 0; S.L.pt = 0; }
}
function reassess(S) { // every January the city decides what your building is worth
  for (const s of S.shops) { if (!s.own) continue; const was = s.val || s.own, spot = zone(s.x, s.y) === 'core' ? .01 : 0, up = S.diff === 'br' ? .02 : S.diff === 'n' ? .03 + spot : clamp(.01 + spot * 2 + (stars(s) - 2) * .012 + rng(S) * .03, 0, .08);
    s.val = Math.round((was * (1 + up) + (s.upAdd || 0) * (S.diff === 'fb' ? .6 : .5)) / 100) * 100; s.upAdd = 0;
    if (S.diff !== 'br' && s.val > was) log(S, `The city says your building at ${s.name} is worth more now. Congratulations. It\u2019s ${money(s.val)}, and the tax goes up with it.`, 'info'); }
}
// things break when it's YOUR building
const BREAKS = { roof: ['The roof is leaking', 'There\u2019s a bucket. There\u2019s a second bucket. You\u2019re out of buckets.'], air: ['The AC died', 'It\u2019s warm in here. People are being polite about it.'], pipes: ['A pipe burst', 'The bathroom is a pool now. Nobody asked for a pool.'], power: ['Half the lights went out', 'The other half are thinking about it.'] };
const owned = S => S.shops.filter(s => s.own).length;
const fixCost = (S, s) => Math.round(M3(S, 250, 3200, 6500) * (.7 + .6 * ((s.val || s.own || 7e5) / 9e5)) * (s.fix && s.fix.worse ? 1.7 : 1) * (s.fix && s.fix.k === 'roof' ? 1.35 : 1) / 50) * 50;
function wearDay(S, s) {
  if (!s.own) return; const f = s.fix;
  if (f) {
    if (f.until && f.until <= S.t) { delete s.fix; s.fixAt = S.t; log(S, `Fixed at ${s.name}. Everything works. Don\u2019t touch anything.`, 'good'); }
    else if (!f.until && !f.worse && S.t - f.at > 24 * 7) { f.worse = 1; log(S, `The problem at ${s.name} got worse. It does that when you ignore it.`, 'bad'); }
    return;
  }
  const since = (S.t - (s.fixAt == null ? S.t : s.fixAt)) / 24; if (s.fixAt == null) s.fixAt = S.t; if (since < 20) return;
  if (rng(S) >= M3(S, .012, .015, .019) * (1 + .3 * (owned(S) - 1))) return; // more buildings, more phone calls
  const k = pick(S, Object.keys(BREAKS)); if (S.diff === 'br') { const c = 150; expense(S, 'other', c); s.fixAt = S.t; log(S, `${BREAKS[k][0]} at ${s.name}. The auto-manager handled it for ${money(c)}. You were watching your show.`); return; }
  s.fix = { k, at: S.t }; if (!card(S, 'broke', s, { k })) log(S, `${BREAKS[k][0]} at ${s.name}. Handle it in the Shop tab.`, 'bad');
}
function fixIt(S, s, how) {
  const f = s.fix; if (!f || f.until) return { ok: false }; const c = fixCost(S, s);
  if (how === 'diy') {
    if (f.worse) return { ok: false, msg: 'You\u2019ve done enough. Call somebody.' }; const m = M3(S, 20, 250, 450); if (S.cash < m) return { ok: false, msg: `You need ${money(m)} for parts.` }; expense(S, 'other', m);
    if (rng(S) < M3(S, .9, .5, .4)) { delete s.fix; s.fixAt = S.t; return { ok: true, good: true, c: -m, text: 'You fixed it! With a video and a butter knife. Don\u2019t tell anybody about the butter knife.' }; }
    f.worse = 1; return { ok: true, c: -m, text: `You made it worse. ${{ roof: 'The hole is bigger. You can see the MOON.', air: 'Now it only blows hot.', pipes: 'Now the sink does it too.', power: 'Now it\u2019s ALL the lights.' }[f.k] || ''}` };
  }
  if (S.cash < c) return { ok: false, msg: `He wants ${money(c)} up front.` }; expense(S, 'other', c); const fast = rng(S) < .55, d = fast ? 1 + Math.floor(rng(S) * 3) : 8 + Math.floor(rng(S) * 11); f.until = S.t + 24 * d; f.days = d;
  return { ok: true, good: fast, c: -c, text: fast ? `He\u2019s coming tomorrow and he\u2019ll be done in ${d} day${d > 1 ? 's' : ''}. Lock the door so he can\u2019t change his mind.` : `He took the money. He says ${d} days. He said it while walking backwards.` };
}
const sideMul = (S, s) => (s.fix ? (s.fix.worse ? .5 : .65) : 1) * (s.brand && s.brand.k === 'corner' ? .95 : 1);

/* ---- your office ---- */
const OFFICE = [{ name: 'The back room' }, { name: 'Coworking space', up: { br: 200, n: 1500, fb: 2500 }, mo: { br: 100, n: 600, fb: 1200 } }, { name: 'Your own office', up: { br: 1500, n: 12000, fb: 25000 }, mo: { br: 500, n: 2800, fb: 6000 } }];
function moveOffice(S) { const n = (S.office || 0) + 1, O = OFFICE[n]; if (!O) return { ok: false }; if (S.cash < O.up[S.diff]) return { ok: false, msg: `You need ${money(O.up[S.diff])} to move in.` }; expense(S, 'other', O.up[S.diff]); S.office = n; milestone(S, n === 1 ? 'S3b' : 'S4'); S.shops.forEach(s => s.emps.forEach(e => { e.mood = clamp(e.mood + 5, 0, 100); })); log(S, `You moved into ${n === 1 ? 'a coworking space' : 'your own office'}.`, 'good'); return { ok: true }; }

/* ---- pop-ups, bookings, online orders, brands in your store ---- */
const POPUP = { fee: { br: 100, n: 400, fb: 800 }, size: [['A little', .4], ['A good amount', .8], ['Everything', 1.3]] };
const popWait = (S, s) => Math.max(0, Math.ceil(((s.popAt == null ? -999 : s.popAt) + 24 * 7 - S.t) / 24)), popUnits = (S, s, i) => Math.max(6, Math.round(nightUnits(S, s, 5) * POPUP.size[i][1]));
function doPopup(S, s, i, score) { // score 0 to 1 from the crowd game. Skipping it is a .3
  const fee = POPUP.fee[S.diff], n = popUnits(S, s, i), q = qualOf(s).cogs, up = s.type === 'pizza' ? n * q : 0; if (S.cash < fee + up) return { ok: false, msg: `You need ${money(fee + up)} for the spot and the ${by(s, 'food', '', 'stock')}.` };
  const wr = rng(S), w = wr < .2 ? ['It rained', .5] : wr < .6 ? ['It was alright out', 1] : ['It was GORGEOUS out', 1.3], want = nightUnits(S, s, 5) * (.35 + .95 * score) * w[1] * (.75 + stars(s) * .09) * M3(S, 1.15, 1, .92), sold = Math.min(n, Math.round(want));
  const c0 = S.cash; expense(S, 'mkt', fee); sell(S, s, sold); const left = n - sold, bad = s.type === 'pizza' ? left * q : Math.round(left * .12) * q; if (bad) expense(S, 'other', bad);
  s.popAt = S.t; s.away = 1; s.aw = clamp(s.aw + 4 + 4 * score, 0, 100); milestone(S, 'S3'); const c = Math.round(S.cash - c0), empty = !s.emps.length;
  const text = c > 0 && !left ? 'Sold out by 3. Purrr.' : c < 0 ? by(s, `You brought ${n} pizzas for ${sold} people.`, '', `You sold ${sold}. One was to your cousin.`) : `You sold ${sold} of ${n}.`; log(S, `Pop-up at the park: ${text} ${money(Math.abs(c))} ${c >= 0 ? 'up' : 'down'}.`, c >= 0 ? 'good' : 'bad');
  return { ok: true, c, sold, n, left, wx: w[0], text, empty };
}
function bookNight(S) { const s = S._s, pay = Math.round(nightUnits(S, s, dow(S)) * s.price * (1.5 + .5 * rng(S)) / 10) * 10 || 500; post(S, pay, Math.round(pay * .24)); s.booked = 1; s.bk = (s.bk || []).filter(t => S.t - t < 720).concat(S.t); milestone(S, 'S3'); if (s.bk.length > 2) impact(S, s, { b: [S.diff === 'br' ? .95 : .8, 7, 'Regulars got turned away too much'] }); return { c: Math.round(pay * .76), n: [['Regulars can\u2019t come in tonight', false]] }; }
const ONLINE = { setup: { br: 500, n: 4000, fb: 9000 }, fee: { br: 50, n: 300, fb: 800 }, cut: { br: .15, n: .22, fb: .28 }, ramp: { br: 1, n: 3, fb: 6 }, slip: { br: .004, n: .015, fb: .04 } };
function startOnline(S, s) { const c = ONLINE.setup[S.diff]; if (s.on || !['pizza', 'boutique'].includes(s.type)) return { ok: false }; if (S.cash < c) return { ok: false, msg: `Setting it up costs ${money(c)}.` }; expense(S, 'mkt', c); s.on = { since: S.t, on: true, rank: 1, m: { n: 0, rev: 0, cost: c, back: 0 }, last: null, tot: -c }; milestone(S, 'S3'); log(S, `${s.name} takes orders online now.`, 'good'); return { ok: true }; }
function onlineDay(S, s) {
  const o = s.on; if (!o) return; if (!o.on) { o.rank = clamp(o.rank - ONLINE.slip[S.diff], .3, 1.2); return; }
  const sold = s.dayLog[s.dayLog.length - 1] || 0, y = S.days[S.days.length - 1], jam = y && y.lost / Math.max(1, y.lost + y.pizzas) > .15, n = Math.round(sold * .12 * Math.min(1, .05 + (S.t - o.since) / 720 / ONLINE.ramp[S.diff]) * o.rank * (.85 + .3 * rng(S))); if (!n) return;
  const c0 = S.cash, rev = sell(S, s, n), cut = r2(rev * ONLINE.cut[S.diff]); expense(S, 'mkt', cut); let back = 0; if (s.type === 'boutique') { back = Math.round(n * .25 * (S.diff === 'br' ? .5 : 1)); if (back) { S.flags.sentBack = 1; const v = back * s.price * .55 + back * 6; expense(S, 'other', v); } } else if (rng(S) < .12) { back = 1; expense(S, 'other', s.price); }
  if (jam && S.diff !== 'br') { o.late = (o.late || 0) + 1; o.rank = clamp(o.rank - .03, .3, 1.2); s.rep = clamp(s.rep - .5, 0, 100); if (o.late % 6 === 1) log(S, 'Eleven orders behind and it\u2019s still beeping.', 'bad'); } else o.rank = clamp(o.rank + .012, .3, 1.2);
  o.m.n += n; o.m.rev += rev; o.m.cost += rev - (S.cash - c0); o.m.back += back; o.tot += S.cash - c0; s.dayLog[s.dayLog.length - 1] = sold; s.todayUnits = 0;
}
const BRANDS = { pizza: ['A hot sauce brand', 'wants your counter. It\u2019s called Regret.'], bar: ['A canned cocktail brand', 'wants fridge space. In a BAR. Bold.'], boutique: ['A jewelry brand', 'wants a corner. They have a neon sign and one product.'] };
const brandRent = (S, s) => M3(S, 300, 650, 1100) + Math.round(stars(s) * 60);
function takeBrand(S, k) { const s = S._s; s.brand = { k, pay: brandRent(S, s), until: S.t + 24 * 180, bad: rng(S) < M3(S, .1, .25, .22) ? S.t + 24 * (25 + Math.floor(rng(S) * 80)) : 0 }; milestone(S, 'S3'); return { n: [[k === 'corner' ? `${money(s.brand.pay)} rent every month` : `You keep ${M3(S, 40, 33, 28)}% of what they sell`, true]].concat(k === 'corner' ? [['A little less room for you', false]] : []) }; }

/* ---- investors: real slices, real strings ---- */
const DEAL = { br: { mult: 4, min: .1, wait: 2, y1: 75000, max: 300000, look: 25 }, n: { mult: 3, min: .2, wait: 6, y1: 40000, max: 200000, look: 250 }, fb: { mult: 2, min: .3, wait: 9, y1: 50000, max: 250000, look: 1500 } };
const mine = S => S.cap && S.cap[0] ? S.cap[0].pct : 1, backers = S => S.cap ? S.cap.slice(1) : [], invMood = (S, k) => (S.inv.mood && S.inv.mood[k] != null ? S.inv.mood[k] : 65);
function worth(S) { const ms = S.months.slice(-12), yr = ms.length ? ms.reduce((a, m) => a + m.pl.ni, 0) / ms.length * 12 : 0; return Math.max(M3(S, 80000, 50000, 40000), Math.round(yr * DEAL[S.diff].mult / 1000) * 1000); }
// in the first year nobody pays full price: what investors would really value you at
const inYear1 = S => S.months.length < 12, offerWorth = S => { const D = DEAL[S.diff]; return inYear1(S) ? Math.min(worth(S), Math.round(D.y1 / D.min / 1000) * 1000) : worth(S); };
function canPitch(S, k) { const D = DEAL[S.diff]; if (S.months.length < 1) return { ok: false, msg: S.diff === 'fb' ? 'Close your first month to pitch' : 'Finish your first month to pitch' }; if (S.months.length >= D.wait || S.flags.early === k) return { ok: true }; return { ok: false, msg: `Not until you\u2019ve been open ${D.wait} months` }; }
const dirtyBooks = S => (S.L.hid || 0) > 1 || S.bills.some(b => b.skip) || S.shops.some(s => s.emps.some(e => e.dirt));
function makeOffer(S, k, score) {
  const I = INVESTORS[k], p = pitchStats(S), D = DEAL[S.diff], ok = canPitch(S, k); S.inv = S.inv || { met: ['gail'], cool: {} }; if (!ok.ok) return { ok: false, msg: '\u201cCall me when you\u2019ve been open longer. I like you. I don\u2019t KNOW you.\u201d' };
  const cred = clamp(0.8 + 0.1 * score + (p.margin > 0 ? 0.12 : -0.2) + clamp(p.growth, -0.3, 0.2) + (p.acc != null ? (p.acc - 0.7) * 0.4 : 0) + .04 * (S.office || 0), 0.4, 1.3), interest = clamp(0.35 + 0.15 * score + (cred - 1) - I.tough * 0.2, 0.05, 0.95);
  S.inv.cool[k] = S.t + 24 * 30; const had = backers(S).find(c => c.k === k || c.who === I.name); if (mine(S) * (1 - D.min) < .25) return { ok: true, pass: true, msg: '\u201cThere\u2019s nothing left to buy. You sold it all already.\u201d' }; if (had && (invMood(S, k) < 75 || S.t - (had.at || 0) < 24 * 180)) return { ok: true, pass: true, msg: '\u201cI\u2019m already in. Make THAT money work first.\u201d' }; if (S.L.lien > .5) return { ok: true, pass: true, msg: '\u201cFix your books. Then call me. Then fix them again.\u201d' }; if (interest < 0.25) return { ok: true, pass: true, msg: `${I.name} passes. \u201cCome back when it makes more sense.\u201d` };
  const smell = S.diff !== 'br' && dirtyBooks(S) && rng(S) < .6; if (smell && peek(S, 'investor')) return { ok: true, pass: true, msg: '\u201cFix your books. Then call me. Then fix them again.\u201d' };
  const val = Math.round(offerWorth(S) * cred / 1000) * 1000, top = inYear1(S) ? D.y1 : Math.max(D.y1, Math.min(D.max, val * .6)), want = Math.max(D.min, I.want), amt = clamp(Math.round(val * want / (1 - want) / 1000) * 1000, Math.min(I.min, top), Math.min(I.max, top));
  if (amt / D.min < val * .6) return { ok: true, pass: true, msg: '\u201cYou got too big for my money. I\u2019m proud. I\u2019m also mad.\u201d' };
  const pct = Math.min(.6, Math.max(D.min, amt / (val + amt)) * (smell ? 1.3 : 1));
  return { ok: true, offer: { k, amt, pct, val, top, pre: Math.round(amt / pct - amt), interest, counters: 0, smell } };
}
function counter(S, o, kind) {
  const I = INVESTORS[o.k], D = DEAL[S.diff]; o.counters++; const p = clamp(o.interest - 0.2 * (o.counters - 1) - I.tough * 0.25, 0.05, 0.9);
  if (kind === 'val' && o.pct <= D.min + 1e-6) return { yes: false, msg: '\u201cThat\u2019s the smallest slice I take. Ask anybody.\u201d' };
  if (rng(S) < p) { if (kind === 'val') o.pct = Math.max(D.min, o.pct * .85); else { o.amt = Math.min(I.max, o.top, Math.round(o.amt * 1.25 / 1000) * 1000); o.pct = Math.min(.6, Math.max(o.pct * 1.1, o.amt / (o.amt + o.val))); } o.pre = Math.round(o.amt / o.pct - o.amt); return { yes: true, msg: kind === 'val' ? '\u201cFine. A smaller slice. Don\u2019t make me regret it.\u201d' : `\u201cI can do ${money(o.amt)}. But I want more of it.\u201d` }; }
  o.interest -= 0.2; if (o.interest < 0.2 || rng(S) < 0.3) { o.dead = true; return { yes: false, msg: `${I.name} got up and left. They took a pastry.` }; } return { yes: false, msg: '\u201cNo. That\u2019s my offer.\u201d' };
}
const badInv = S => { if (!S.inv.bad) S.inv.bad = ['chad', 'kessler', 'linda'].filter(() => rng(S) < .35); return S.inv.bad; };
function lookInto(S, k) { const c = DEAL[S.diff].look; S.inv.look = S.inv.look || {}; if (S.inv.look[k]) return { ok: true, bad: S.inv.look[k] === 2 }; if (S.cash < c) return { ok: false, msg: `That costs ${money(c)}.` }; expense(S, 'other', c); const bad = badInv(S).includes(k); S.inv.look[k] = bad ? 2 : 1; return { ok: true, bad }; }
function acceptOffer(S, o) {
  const I = INVESTORS[o.k], pct = o.pct != null ? o.pct : o.amt / (o.pre + o.amt), post2 = o.amt / pct; S.cap = S.cap || [{ who: S.founder || 'You', pct: 1 }]; S.cap.forEach(c => { c.pct *= 1 - pct; });
  const ex = S.cap.find(c => c.who === I.name); if (ex) { ex.pct += pct; ex.sh = 1; ex.at = S.t; } else S.cap.push({ who: I.name, pct, k: o.k, sh: 1, at: S.t }); // sh: they get their share of what you keep. Deals signed before Update 2 don't have it
  S.cash += o.amt; S.L.inv = (S.L.inv || 0) + o.amt; S.m.cf.fin += o.amt; S.inv.cool[o.k] = S.t + 24 * 60; S.inv.mood = S.inv.mood || {}; S.inv.mood[o.k] = 65; S.inv.since = S.inv.since == null ? S.t : S.inv.since; if (S.flags.early === o.k) delete S.flags.early;
  if (badInv(S).includes(o.k) && S.diff !== 'br') S.inv.trap = { k: o.k, at: S.t + 24 * (40 + Math.floor(rng(S) * 60)) };
  log(S, `${I.name} invested ${money(o.amt)} for ${(pct * 100).toFixed(1)}% of the business.`, 'good'); return { pct, post: post2 };
}
function payInvestors(S, st) { // new deals get their share of every good month
  const ni = st.pl.ni; if (!(ni > 0)) return; for (const c of backers(S)) { if (!c.sh) continue; const a = r2(ni * c.pct); if (a < 1 || S.cash < a * 1.5) continue; S.cash -= a; S.L.re -= a; S.m.cf.fin -= a; c.got = (c.got || 0) + a; log(S, `${c.who} took their share of the month: ${money(a)}.`); }
}

/* ---- going broke, and the people who won't let you ---- */
function goBroke(S) {
  const start = Math.round(D_(S).cash * .6 / 500) * 500, had = S.shops.length; S.popups0 = S.popups; for (const s of S.shops.slice()) closeShop(S, s.id, 'you ran out of money');
  const owed = S.loans.reduce((a, l) => a + l.bal, 0) + S.L.stp + S.L.itp + (S.L.ap || 0) + (S.L.hid || 0) + (S.L.lien || 0) + (S.L.nest || 0) + (S.L.pt || 0); S.m.other -= owed; // the court wipes it out
  S.loans = []; S.bills = []; S.hush = []; S.queue = []; for (const k of ['stp', 'itp', 'ap', 'hid', 'lien', 'nest', 'pt']) S.L[k] = 0; if (S.L.pre) { S.m.other += S.L.pre; S.L.pre = 0; } if (S.L.stock) { S.m.other += S.L.stock; S.L.stock = 0; }
  S.L.cap += S.L.inv || 0; S.L.inv = 0; delete S.cap; if (S.inv) { delete S.inv.trap; S.inv.mood = {}; } const gift = start - S.cash; S.cash = start; S.L.cap += gift; S.m.cf.fin += gift; S.budget = null; S.shave = false; S.office = 0;
  S.hist = (S.hist || []).concat({ t: S.t, shops: had }); S.flags.comeback = 1; S.flags.noLoan = S.t + 720 * 6; delete S.flags.brokeAt; delete S.flags.frozen; S.fell = 1; delete S.popups0;
  log(S, `You went broke. Your regulars put together ${money(start)} so you could start again.`, 'bad');
}

/* ---- people who look at your books ---- */
function peek(S, who) { if (S.diff === 'br' || !(S.hush && S.hush.length)) return false; if (rng(S) >= M3(S, 0, .15, .06 + .012 * trail(S))) return false; const h = S.hush[0]; S.hush = S.hush.filter(x => x !== h); bust(S, h); return true; }

/* ---- what employees do when nobody's looking ---- */
const DIRT = {
  friends: { t: 0, x: e => `${e} has a lot of friends. None of them have ever paid.` }, drunk: { t: 'bar', x: e => `${e} was taste testing. Since four.` }, ids: { t: 'bar', x: e => `${e} let in a whole marching band.` }, stock: { t: 'boutique ecom', x: e => `${e} posted a selfie. That\u2019s your stock. The TAG is on it.` },
  hours: { t: 0, x: e => `${e} clocked in from the beach. There was a photo.` }, old: { t: 'pizza', x: () => 'Those mushrooms have been on three pizzas.' }, deals: { t: 0, x: e => `${e} gave everybody the \u201cTuesday discount.\u201d It was Saturday.` } };
function dirtDay(S, s) {
  for (const e of s.emps) { if (e.dirt) { if (e.dirtAt && S.t - e.dirtAt < 24 * 5) continue;
      if (S.diff === 'br') { log(S, `Cat cam got ${e.name}. The cat looks disappointed.`); delete e.dirt; e.mood = clamp(e.mood - 5, 0, 100); continue; }
      if (rng(S) < (S.diff === 'n' ? .05 : .02) * (s.ctl && s.ctl.cam ? 1.8 : 1)) { card(S, 'dirt', s, { emp: e.id, name: e.name, k: e.dirt }); return; } }
    else if (rng(S) < M3(S, .02, .06, .04) / 30 * (e.mood < 35 ? 2 : 1) && e.days > 14) { e.dirt = pick(S, Object.keys(DIRT).filter(k => !DIRT[k].t || DIRT[k].t.includes(s.type))); e.dirtAt = S.t; } }
}
const dirtCost = (S, s) => s.emps.filter(e => e.dirt).length * (s.dayLog || []).slice(-30).reduce((a, b) => a + b, 0) * s.price * .015;

/* ---- the daily and monthly rounds ---- */
function townDay(S) {
  const last = S.days[S.days.length - 1];
  for (const s of S.shops.slice()) { s.away = 0; s.booked = 0; if (s.type === 'ecom') ecomDay(S, s); onlineDay(S, s); wearDay(S, s); dirtDay(S, s);
    if (s.brand) { if (s.brand.bad && s.brand.bad <= S.t) { delete s.brand; card(S, 'brandBad', s); } else if (s.brand.until <= S.t) { delete s.brand; log(S, `The brand at ${s.name} packed up. Their time was up. No drama.`); } }
    if (s.type === 'bar' && stars(s) >= 2 && !s.fix && rng(S) < .05) card(S, pick(S, ['bookBach', 'bookBday', 'bookLobby']), s);
    if (['pizza', 'bar', 'boutique'].includes(s.type) && !s.brand && (s.age == null || s.age > 60) && rng(S) < .006) card(S, 'brandAsk', s); }
  if (S.diff !== 'br' && S.shops.length) { const s = shopOf(S);
    if (s.type !== 'ecom' && last && last.rev > 300 && rng(S) < .012) card(S, 'skim', s);
    if (S.w && S.t - (S.w.dirtyAt || -9999) > 24 * 35 && rng(S) < .03) { const L = []; if ((S.w.skim || 0) >= 1) L.push('van'); if ((S.w.vandal || 0) >= 1) L.push('favor'); if ((S.w.fudge || 0) >= 2) L.push('party'); if (L.length && card(S, pick(S, L), s)) S.w.dirtyAt = S.t; }
    if (S.inv && S.inv.trap && S.inv.trap.at <= S.t && backers(S).length) { card(S, 'trap', s, { k: S.inv.trap.k }); delete S.inv.trap; } }
}
function townMonth(S, monthNo) { // inside the month close, before the books are drawn up
  propTax(S, monthNo); const O = OFFICE[S.office || 0]; if (O.mo && S.shops.length) expense(S, 'rent', O.mo[S.diff]);
  for (const s of S.shops) { if (s.on) { expense(S, 'mkt', ONLINE.fee[S.diff]); s.on.m.cost += ONLINE.fee[S.diff]; s.on.tot -= ONLINE.fee[S.diff]; if (s.on.last && s.on.tot < 0 && s.on.m.rev > s.on.m.cost && !s.on.won) { s.on.won = 1; log(S, 'Online made money this month! Took its TIME.', 'good'); } s.on.last = s.on.m; s.on.m = { n: 0, rev: 0, cost: 0, back: 0 }; }
    if (s.brand) post(S, s.brand.k === 'corner' ? s.brand.pay : Math.round(s.brand.pay * (.6 + rng(S) * 1.1)), 0); const d = r2(dirtCost(S, s)); if (d > 1) expense(S, 'other', d); }
}
function townAfter(S, st, monthNo) {
  const mi = (monthNo + 1) % 12; if (mi === 0) reassess(S);
  if (S.months.length >= 3 && S.months.slice(-3).every(m => m.pl.ni > 0)) milestone(S, 'S5');
  const B = backers(S); S.inv.mood = S.inv.mood || {};
  for (const c of B) { const k = c.k || Object.keys(INVESTORS).find(k => INVESTORS[k].name === c.who || (k === 'linda' && c.who === 'Linda Park')); if (k) S.inv.mood[k] = clamp(invMood(S, k) + (st.pl.ni > 0 ? 3 : -7), 0, 100); }
  if (B.length && S.shops.length) {
    if (S.months.length % 3 === 0) card(S, pick(S, ['board1', 'board2', 'board3']), shopOf(S), { who: B[Math.floor(rng(S) * B.length)].who });
    if (S.inv.since == null) S.inv.since = S.t; if (B.some(c => c.sh) && Math.floor((S.t - S.inv.since) / 8640) > (S.inv.audits || 0)) { S.inv.audits = (S.inv.audits || 0) + 1; const c = M3(S, 1000, 5000, 12000); expense(S, 'other', c); log(S, `Your investors sent somebody to check your books. ${money(c)}. You paid for it. That\u2019s in the paperwork.`, 'bad'); while (S.hush.length && S.diff !== 'br' && rng(S) < M3(S, 0, .35, .45)) { const h = S.hush.shift(); bust(S, h); } } }
}
// one line about what people are saying
function street(S) {
  const w = S.w || {}, s = S.shops[0]; if (lately(S, 'vandal', 30)) return 'Everybody knows who did it. Nobody saw anything.'; if (lately(S, 'fudge', 45)) return 'Rick\u2019s telling people you\u2019re \u201cone of the good ones.\u201d Worry about that.'; if (lately(S, 'skim', 30)) return 'Somebody noticed you love cash.';
  if (s && (s.bk || []).length > 2) return 'Your regulars found another spot. They feel guilty. They\u2019re still there.'; if (s && stars(s) >= 4) return 'There\u2019s a group chat about you and it\u2019s NICE.'; if (S.months.length > 5 && !(w.fudge || w.skim || w.vandal)) return 'People say you\u2019re boring with money. That\u2019s a compliment.'; return 'Nobody\u2019s talking about you. Do something.';
}
const WHY = { skim: 'Because you skimmed cash last month.', fudge: 'Because you fudged your taxes. More than once.', vandal: 'Because you messed with them first.', long: 'Because you\u2019ve stayed open 12 months.', crew: 'Because your crew actually likes you.' };

/* ---------- events ---------- */
const CAST = {
  dottie: { name: 'Dottie Pruitt', role: 'City councilwoman', color: '#c2577a' },
  sal:    { name: 'Sal Benedetto', role: 'Your landlord', color: '#6b7d4a' },
  brett:  { name: 'Brett Kessler', role: 'Founder, Big Slice', color: '#e0782f' },
  tanner: { name: 'Tanner Cole', role: 'Founder, Shots & Ladders', color: '#6d4bc2' },
  blaire: { name: 'Blaire Sutton', role: 'Founder, Fad Factory', color: '#d1557f' },
  marisol:{ name: 'You', role: 'The entire staff', color: '#3d8f8a' }, // replaced by one of your real employees when you have any
  dave:   { name: 'Dropship Dave', role: 'Founder, Ship Happens', color: '#2f7f8f' },
  rick:   { name: 'Refund Rick', role: 'In the back of Skip\u2019s', color: '#b7791f' },
  papi:   { name: 'Tax Pap\u00ed Chris', role: 'Finance for Clicks', color: '#ff4f8b' },
  stranger: { name: 'A man with a van', role: 'The van is running', color: '#4b5563' },
  party:  { name: 'Somebody important', role: 'They have a clipboard', color: '#8b2f6b' },
  brand:  { name: 'An online brand', role: 'They want space in your store', color: '#2b6cb0' },
  pipe:   { name: 'Your building', role: 'It\u2019s making a noise', color: '#a0522d' },
  board:  { name: 'Your investor', role: 'Wants a quick meeting', color: '#3f6fb5' },
  earl:   { name: 'Earl', role: 'Your oldest regular (he\u2019s 34)', color: '#8a6bbd' },
  gloria: { name: 'Inspector Gloria', role: 'Health department', color: '#4a6fa8' },
  priya:  { name: 'Priya Shah', role: 'Reporter, the Weekly Slice', color: '#b85c38' },
  steve:  { name: '"Agent Steve"', role: 'Says he\u2019s the IRS', color: '#4b5563' },
  linda:  { name: 'Linda Okafor', role: 'Your CPA', color: '#2f855a' },
  skip:   { name: 'Skip', role: 'Skip\u2019s Taxes & Vapes', color: '#b7791f' },
  state:  { name: 'Mr. Pembroke', role: 'Virginia Tax', color: '#2b6cb0' },
  cam:    { name: 'Your shift lead', role: 'Holding the receipts', color: '#c05621' },
  tiktok: { name: 'Some kid with 400K followers', role: 'Influencer', color: '#1f9bd1' }
};
// picks the wording that fits the shop
const online = S => S.shops.length > 0 && S.shops.every(s => s.type === 'ecom');
const by = (s, pizza, bar, boutique, ecom) => ({ pizza, bar, boutique, ecom: ecom === undefined ? boutique : ecom })[(s && s.type) || 'pizza'];
function shopOf(S) { return S.shops.length ? S.shops[Math.floor(rng(S) * S.shops.length)] : null; }
const EVENTS = {
  inspector: { no: 'ecom', who: 'gloria', need: S => S.shops.length, title: 'Surprise inspection', text: S => `Inspector Gloria walks into ${S._s.name} unannounced, clipboard first.`,
    opts: [
      { t: 'Let her inspect', fx: S => inspect(S, S._s) },
      { t: 'Slip her something \u201cfor coffee\u201d', shady: true, fx: S => { const s = S._s, c = M3(S, 50, 300, 1200); expense(S, 'other', c); S.flags.bribes = (S.flags.bribes || 0) + 1; if (rng(S) < 0.7) return { text: 'She pockets it and suddenly loves ' + by(s, 'your sauce.', 'your mocktails.', 'your blazers.'), c: -c, n: [] }; const f = M3(S, 100, 2000, 6000); expense(S, 'other', f); s.rep = clamp(s.rep - 10, 0, 100); return { text: `She reports the bribe. ${money(f)} fine, and the whole block heard about it.`, c: -c - f, n: [['Stars slipping', false]] }; } }
    ] },
  viral: { no: 'ecom', who: 'tiktok', need: S => S.shops.length, title: 'You went viral', text: S => `An influencer filmed himself ${by(S._s, 'crying over your slice', 'doing karaoke with your bartender', 'spinning in your fitting room mirror')} at ${S._s.name}. 1.2M views.`,
    opts: [
      { t: 'Lean in and repost it', fx: S => { S.flags.viralBy = S.t; S._s.aw = clamp(S._s.aw + 30, 0, 100); S._s.rep = clamp(S._s.rep + 3, 0, 100); return 'The line is around the block.'; } },
      { t: 'Ask him to take it down', fx: S => { S._s.aw = clamp(S._s.aw + 10, 0, 100); return 'He does. People still saw it.'; } }
    ] },
  oven: { no: 'ecom', who: 'marisol', need: S => S.shops.length, title: S => by(S._s, 'The oven died', 'The ice machine died', 'The steamer died'), text: S => { const g = by(S._s, 'oven', 'ice machine', 'steamer'); return S._it.crew ? `${S._it.crew}: "The ${g} just made a noise like your ex. It's done."` : `The ${g} just made a noise like your ex. Then it stopped. Like your ex.`; },
    opts: [
      { t: 'Repair it ($1,800)', fx: S => { expense(S, 'other', 1800); return 'Fixed by the next rush.'; } },
      { t: 'Duct tape and prayers', fx: S => { S._s.broken = 5; return 'It works... at 70% for five days.'; } }
    ] },
  raise: { who: 'marisol', need: S => S.shops.some(s => s.emps.some(e => e.days > 14)), title: S => `${S._it.crew || 'Somebody'} wants a raise`, text: S => `${S._it.crew}: "I'm the reason ${by(S._s, 'your crust doesn\'t taste like cardboard', 'your regulars tip', 'your customers leave with two bags')}. I want $2 more an hour."`,
    opts: [
      { t: 'Give the raise', fx: S => { const e = S._s.emps.find(e => e.id === S._it.emp); if (e) { e.wage += 2; e.mood = clamp(e.mood + 25, 0, 100); } S._s.rep = clamp(S._s.rep + 2, 0, 100); return `${S._it.crew} makes $2 more an hour and is acting like it. Customers can tell.`; } },
      { t: 'Say no', fx: S => { const s = S._s, e = s.emps.find(e => e.id === S._it.emp); if (e && rng(S) < 0.5) { removeEmp(S, s, e); s.rep = clamp(s.rep - 4, 0, 100); return `${e.name} quit. Dramatically. On a Friday.`; } if (e) e.mood = clamp(e.mood - 20, 0, 100); return `${S._it.crew} stayed. ${S._it.crew} is NOT over it.`; } }
    ] },
  donation: { no: 'ecom', safe: 2, who: 'dottie', need: S => S.shops.length && !S.flags.busStop, title: 'A "community donation"', text: S => `Councilwoman Dottie Pruitt: "A $2,500 donation to my community fund could get a new Metro entrance put right outside your door. Just saying."`,
    opts: [
      { t: 'Donate $2,500', shady: true, fx: S => { expense(S, 'other', 2500); S.flags.dottie = 1; S.flags.busStop = 1; placeNear(S, S._s.x, S._s.y, 'transit'); return 'Two weeks later, a shiny new Metro entrance opens down the street. What a coincidence.'; } },
      { t: 'Fund a petition instead ($600)', fx: S => { expense(S, 'other', 600); if (rng(S) < 0.5) { S.flags.busStop = 1; placeNear(S, S._s.x, S._s.y, 'transit'); return 'The petition worked. New Metro entrance approved, the legal way.'; } return 'The petition stalled in committee.'; } },
      { t: 'Pass', fx: () => 'Dottie looks disappointed. She remembers things.' }
    ] },
  park: { no: 'ecom', safe: 1, who: 'dottie', need: S => S.shops.length, title: 'Sponsor a park?', text: S => `The city wants a sponsor for a pocket park near ${S._s.name}. Your name on a bench, forever.`,
    opts: [
      { t: 'Sponsor it ($4,000)', fx: S => { expense(S, 'other', 4000); placeNear(S, S._s.x, S._s.y, 'park'); S.shops.forEach(s => s.rep = clamp(s.rep + 4, 0, 100)); return 'A cute park opens. Families move in nearby.'; } },
      { t: 'Pass', fx: () => 'Someone else\u2019s name goes on the bench.' }
    ] },
  rival: { safe: 2, who: 'brett', need: S => S.shops.length, title: S => `${RIVALS[S._type].name} moved in`, text: S => ({ pizza: `A VC-funded pizza chain just opened down the street. Founder ${S._it.boss || 'Brett Kessler'}: "We\'re not a pizza place. We\'re a pizza platform."`, bar: `A bar with an indoor slide just opened down the street. Founder ${S._it.boss || 'Tanner Cole'}: "It\'s not a bar, bro. It\'s an experience."`, boutique: `A fast-fashion store just opened down the street. Founder ${S._it.boss || 'Blaire Sutton'}: "Quality is a mindset. Our tops are $9."`, ecom: `Another online store started selling the same stuff as you. Founder ${S._it.boss || 'Dropship Dave'}: "Forty products. Never touched ONE."` })[S._type],
    opts: [
      { t: 'Price war: cut prices 15%', fx: S => { S.shops.filter(s => (s.type || 'pizza') === S._type).forEach(s => s.price = r2(s.price * 0.85)); return S.diff === 'fb' ? 'Your prices dropped. So did your margins.' : 'Your prices dropped. You keep less on every sale.'; } },
      { t: 'Double down on quality', fx: S => { S.shops.filter(s => (s.type || 'pizza') === S._type).forEach(s => { if (s.q < 2) s.q++; }); return 'Better stuff, better reviews. It costs you more per sale.'; } },
      { t: 'Ignore them', fx: S => `${S._it.boss || RIVALS[S._type].boss} posts an essay about "disrupting your block."` }
    ], after: S => { S.nextBoss = S._it.boss; const s = S.shops.find(s => (s.type || 'pizza') === S._type) || S.shops[0]; if (s) placeRival(S, S._type, s); } },
  cancelled: { who: 'tiktok', need: S => S.shops.length && S.flags.viralBy != null && S.t - S.flags.viralBy > 24 * 10 && !S.flags.cancelDone, title: 'Your influencer got cancelled', text: S => `The influencer who made you famous just got cancelled for an old post from 2019. People are making videos about "his favorite ${by(S._s, 'pizza place', 'bar', 'boutique', 'online store')}."`,
    opts: [
      { t: 'Post a statement distancing yourself', fx: S => { S.flags.cancelDone = 1; S.shops.forEach(s => { s.aw = clamp(s.aw - 8, 0, 100); s.rep = clamp(s.rep - 2, 0, 100); }); return 'Most people move on in a week. Business dips a little.'; } },
      { t: 'Stay quiet and hope it blows over', fx: S => { S.flags.cancelDone = 1; S.shops.forEach(s => { s.aw = clamp(s.aw - 15, 0, 100); s.rep = clamp(s.rep - 6, 0, 100); }); return 'Silence reads as support. A boycott thread hits 40K likes and sales drop.'; } }
    ] },
  sponsor: { who: 'dottie', need: S => S.shops.length && !S.flags.community, title: 'The high school needs a sponsor', text: () => `Dottie: "Wakefield High's football team needs new jerseys. ${money(SPONSOR_COST)} gets your logo on the back. Those kids are less likely to tag a business that feeds them after games, hon."`,
    opts: [
      { t: `Sponsor the team (${money(SPONSOR_COST)})`, fx: S => { const r = sponsor(S); return r.ok ? 'Go Warriors! Vandalism risk at your shops drops a lot.' : r.msg; } },
      { t: 'Not right now', fx: () => 'Dottie sighs. "Your funeral, sweetie."' }
    ], safe: 1 },
  cheese: { no: 'ecom', who: 'marisol', need: S => S.shops.length, title: S => by(S._s, 'Cheese prices spiked', 'Lime prices spiked', 'Fabric prices spiked'), text: S => `Your supplier says ${by(S._s, 'mozzarella costs', 'limes and liquor cost', 'everything on a hanger costs')} 25% more for the next week. "Supply chain." That\u2019s it. That\u2019s the whole explanation.`,
    opts: [
      { t: 'Eat the cost', fx: S => { S.mods.cogsMul = 1.25; S.mods.cogsDays = 7; return S.diff === 'fb' ? 'Margins take a hit this week.' : 'You keep less on every sale this week.'; } },
      { t: 'Raise prices $2', fx: S => { S.mods.cogsMul = 1.25; S.mods.cogsDays = 7; S.shops.forEach(s => { s.price += 2; s.rep = clamp(s.rep - 2, 0, 100); }); return 'Customers grumble on Yowl.'; } }
    ] },
  scandal: { safe: 1, who: 'priya', need: S => (S.flags.dottie || S.flags.bribes) && !S.flags.scandal, title: 'A reporter is asking questions', text: S => `Priya from the Weekly Slice: "Funny thing. A Metro entrance showed up right after your 'donation' to Councilwoman Pruitt. Care to comment?"`,
    opts: [
      { t: 'Deny everything', shady: true, fx: S => { S.flags.scandal = 1; if (rng(S) < 0.5) { expense(S, 'other', 5000); S.shops.forEach(s => s.rep = clamp(s.rep - 15, 0, 100)); return 'She had receipts. $5,000 fine and a brutal headline.'; } return 'She can\u2019t prove it. For now.'; } },
      { t: 'Come clean', fx: S => { S.flags.scandal = 1; expense(S, 'other', 2500); S.shops.forEach(s => { s.rep = clamp(s.rep - 5, 0, 100); s.aw = clamp(s.aw + 10, 0, 100); }); return '$2,500 fine, but people respect the honesty.'; } }
    ] },
  earl: { no: 'ecom', who: 'earl', need: S => S.shops.length, title: 'The Earl', text: S => `Earl: "I've been in here every day. Every. Day. I think I deserve a ${by(S._s, 'slice', 'drink', 'jacket')} named after me."`,
    opts: [
      { t: 'Name it "The Earl"', fx: S => { S._s.rep = clamp(S._s.rep + 4, 0, 100); return by(S._s, 'The Earl (pepperoni, ranch, regret) is a cult hit.', 'The Earl (whiskey, pickle juice, regret) is a cult hit.', 'The Earl (corduroy, elbow patches, regret) is a cult hit.'); } },
      { t: 'Absolutely not', fx: S => by(S._s, 'Earl eats his slice', 'Earl sips his beer', 'Earl refolds the sweaters') + ' in silence. He\u2019ll be back tomorrow.' }
    ] },
  scam: { safe: 1, who: 'steve', need: S => S.shops.length && !S.flags.scam, title: 'The IRS is calling?', text: () => `"This is Agent Steve with the IRS. You owe back taxes. Pay in gift cards in the next hour or we send a helicopter."`,
    opts: [
      { t: 'Buy the gift cards ($1,200)', fx: S => { S.flags.scam = 1; const c = S.diff === 'br' ? 200 : 1200; expense(S, 'other', c); return `...and that\u2019s how you lost ${money(c)} to a man named \u2018Agent Steve.\u2019`; } },
      { t: 'Hang up', fx: S => { S.flags.scam = 1; return 'Girl, the IRS does NOT call you demanding gift cards. Hang up!'; } }
    ] },
  latefile: { manual: 1, who: 'skip', need: S => S.shops.length && S.diff === 'fb' && S.tax.prep === 'prep' && S.months.length > 2, title: 'Skip filed it late', text: () => `Skip: "So. Funny story. I found your tax form under a box of mango pods. It\u2019s a little late."`,
    opts: [
      { t: 'Pay the late fee ($450)', fx: S => { taxPost(S, 450); return 'Paid. Skip offers you a free vape. You don\u2019t vape.'; } },
      { t: 'Fire Skip and hire a real CPA', fx: S => { taxPost(S, 450); S.tax.prep = 'cpa'; return 'You still paid the fee, but Linda has a filing cabinet and a stare that could balance a ledger.'; } }
    ] },
  deduct: { manual: 1, who: 'linda', need: S => S.shops.length && S.diff === 'fb' && S.tax.prep === 'cpa' && S.months.length > 2, title: 'Linda found something', text: () => `Linda: "You\u2019ve been paying for a work phone and never told me. That\u2019s a deduction. Eight hundred dollars. You\u2019re welcome."`,
    opts: [ { t: 'Take the $800', fx: S => { taxPost(S, -800); return '$800 back. Linda does not celebrate. Linda expected this.'; } } ] },
  vaaudit: { who: 'state', need: S => S.shops.length && S.diff !== 'br' && S.months.length > 3 && D_(S).salesTax, title: 'Virginia wants to see your sales tax', text: S => `Mr. Pembroke sets a very thin briefcase on the counter at ${S._s.name}. "Just a routine look at your sales tax."`,
    opts: [
      { t: 'Show him everything', fx: S => { const h = S.hush.filter(h => h.kind === 'sales'); if (!h.length) { const c = M3(S, 100, 1000, 4000); expense(S, 'other', c); return { text: 'They found nothing. You still have to pay for the three weeks it took.', c: -c, n: [] }; } S.hush = S.hush.filter(x => !h.includes(x)); h.forEach(x => bust(S, x)); return 'He found the part you "rounded." It did not go well. Check the News.'; } },
      { t: 'Hire a lawyer to stall ($900)', fx: S => { expense(S, 'other', 900); S.hush.forEach(h => { if (h.kind === 'sales') { h.at += 24 * 30; if (rng(S) < .5) h.caught = false; } }); return 'The lawyer says "with respect" eleven times. Mr. Pembroke leaves tired.'; } }
    ] },
  shortpay: { safe: 0, who: 'cam', need: S => S.shops.length && S.shave && S.shops.some(s => s.emps.length), title: 'Why is my check short?', text: S => { const e = (S._s.emps[0] || {}).name || 'Someone'; return `${e}: "I worked 40 hours. This says 37. Is the clock broken, or are we?"`; },
    opts: [
      { t: 'Fix it and stop rounding', fx: S => { const a = r2(S.shaved || 0); if (a) expense(S, 'wages', a); S.shaved = 0; S.shave = false; S.shops.forEach(s => s.emps.forEach(e => { e.mood = clamp(e.mood + 10, 0, 100); })); return `You paid everyone back ${money(a)}. The mood in the back room changed immediately.`; } },
      { t: 'Blame the software', shady: true, fx: S => { S._s.emps.forEach(e => { e.mood = clamp(e.mood - 12, 0, 100); }); return 'Nobody bought it. Somebody is googling "Department of Labor."'; } }
    ] },
  caught: { manual: 1, safe: 1, who: 'cam', need: () => true, title: S => `${S._it.name} has been skimming`, tp: 'got that neckkk boiiiii', text: S => (S.diff === 'fb' ? 'Caught them, but that money\u2019s gone. Press charges to scare off the next one, or skip the court fees.' : 'Caught them! Press charges or just let them go? You might see that money again\u2026 might.') + ` ${S._it.name} took about ${money(S._it.took)} from ${S._s.name}.`,
    opts: [
      { t: 'Press charges ($400 in court fees)', fx: S => { expense(S, 'other', 400); S.flags.deter = S.t + 24 * 180; if (S.diff !== 'fb' && rng(S) < .65) { giveBack(S, S._it.took); return `The judge was not amused. You got ${money(S._it.took)} back, and word got around.`; } return 'Guilty, but broke. No money back. Word got around, though, and that helps with future hires.'; } },
      { t: 'Just let them go', fx: S => { if (S.diff !== 'fb' && rng(S) < .3) { giveBack(S, S._it.took); return `An envelope showed up under the door with ${money(S._it.took)} and a sad face drawn on it.`; } return 'They\u2019re gone, and so is the money.'; } }
    ] },
  bigorder: { no: 'ecom', who: 'marisol', need: S => S.shops.length, title: 'A huge order', text: S => `A film crew ${by(S._s, 'wants 80 pizzas', 'wants to throw its wrap party', 'needs a whole wardrobe')} ${by(S._s, 'from', 'at', 'from')} ${S._s.name} tonight. Cash.`,
    opts: [
      { t: 'Take it', fx: S => { const s = S._s; const n = by(s, 80, 140, 26); if (s.staff >= 3) { sell(S, s, n); return `${n} ${T_(s).units} out the door. ${money(n * s.price)} in total.`; } s.rep = clamp(s.rep - 8, 0, 100); sell(S, s, n / 2); return 'You only had enough hands for half. The director left a review.'; } },
      { t: 'Pass', fx: S => `They went to ${RIVALS[S._s.type || 'pizza'].name}. Ugh.` }
    ] }
};
// small everyday moments: money is a share of what a normal weekday brings in, so they fit a tiny shop and a big one
function momentCash(S, s, k) { const T = T_(s); let d = 0; for (const h in T.w) d += T.w[h]; const day = flow(S, s, 2) / buffMul(S, s) * d * s.price; return Math.round(clamp(day * k, 40, 15000) / 5) * 5; }
// Applies the consequences and returns { c: cash, n: [[what changed, good?]] } so the player can see them.
function impact(S, s, fx) {
  const out = { c: 0, n: [] }; if (!fx) return out; const br = S.diff === 'br', fb = S.diff === 'fb', soft = v => (br && v < 0 ? v / 2 : v), say = (t, good) => out.n.push([t, good]), e = fx.e && s.emps.find(e => e.id === fx.e);
  if (fx.c) { let c = Math.sign(fx.c) * momentCash(S, s, Math.abs(soft(fx.c))); out.c = c; if (c > 0) { S.cash += c; S.m.rev += c; S.m.cf.op += c; S.today.rev += c; S.stats.rev += c; } else expense(S, 'other', -c); }
  if (fx.r) { const v = soft(fx.r), b = stars(s); s.rep = clamp(s.rep + v, 0, 100); const a = stars(s); say(a !== b ? `Stars: ${b}\u2605 to ${a}\u2605` : `Stars ${v > 0 ? 'climbing' : 'slipping'}${fb ? ` (${v > 0 ? '+' : ''}${r2(v)} rating)` : ''}`, v > 0); }
  if (fx.a) { const v = soft(fx.a); s.aw = clamp(s.aw + v, 0, 100); say(`${v > 0 ? 'More' : 'Fewer'} people know you${fb ? ` (${v > 0 ? '+' : ''}${r2(v)}%)` : ''}`, v > 0); }
  if (fx.b) { const [k0, d, why] = fx.b, k = br && k0 < 1 ? 1 - (1 - k0) / 2 : k0; s.buffs = buffsOf(S, s).filter(b => b.why !== why).concat({ k, until: S.t + d * 24, why }); say(`${Math.round(Math.abs(k - 1) * 100)}% ${k > 1 ? 'more' : 'fewer'} customers for ${d} days`, k > 1); }
  if (fx.m && s.emps.length) { s.emps.forEach(e => { e.mood = clamp(e.mood + soft(fx.m), 0, 100); }); say(`Crew mood ${fx.m > 0 ? 'up' : 'down'}`, fx.m > 0); }
  if (e && fx.em) { e.mood = clamp(e.mood + soft(fx.em), 0, 100); say(`${e.name} is ${fx.em > 0 ? 'happier' : 'over it'}`, fx.em > 0); }
  if (e && fx.w) { e.wage += fx.w; say(`${e.name} now makes ${money(e.wage)}/hr`, false); }
  if (e && fx.sk && e.skill < 5) { e.skill++; say(`${e.name} got better: ${e.skill} of 5`, true); }
  if (fx.r < 0 && s.rep < 60) S.flags.badrev = 1;
  if (e && fx.quit) { out.quit = true; removeEmp(S, s, e); say(`${e.name} is gone`, false); }
  if (fx.rv) { const r = rivalsNear(S, s)[0]; if (r) { r.str = clamp(r.str + fx.rv, .1, 1.2); say(`${RIVALS[r.type].name} got ${fx.rv > 0 ? 'stronger' : 'weaker'}`, fx.rv < 0); } }
  if (fx.later) { const [d, p, text, f] = fx.later; if (rng(S) < (br ? p / 2 : p)) S.later = (S.later || []).concat({ at: S.t + d * 24, s: s.id, text, fx: f }); if (!fx.sure) say(fb ? 'This one could follow you' : 'You might hear about this again', null); }
  return out;
}
const applyMoment = (S, s, fx) => impact(S, s, fx).c;
// what you did last week shows up at the door
function laterDay(S) {
  const due = (S.later || []).filter(l => l.at <= S.t); if (!due.length) return; S.later = S.later.filter(l => l.at > S.t);
  for (const l of due) { const s = S.shops.find(x => x.id === l.s); if (!s) continue; const o = impact(S, s, l.fx); log(S, l.text, o.c < 0 ? 'bad' : 'good'); S.echo = (S.echo || []).concat({ text: l.text, c: o.c, n: o.n }).slice(-3); }
}
/* ---- Update 2 cards ---- */
const bossNear = (S, s) => { const r = rivalsNear(S, s)[0] || (S.rivals || [])[0]; return r ? bossOf(r) : (RIVALS[s.type || 'pizza'] || RIVALS.pizza).boss; }, crewName = S => S._it.name || S._it.crew || 'Somebody';
const boards = (S, d) => { const c = backers(S).find(c => c.who === S._it.who) || backers(S)[0], k = c && (c.k || Object.keys(INVESTORS).find(k => INVESTORS[k].name === c.who)); if (k) { S.inv.mood = S.inv.mood || {}; S.inv.mood[k] = clamp(invMood(S, k) + d, 0, 100); } return { n: [[`Your investor is ${d > 0 ? 'happier' : 'less happy'}`, d > 0]] }; };
// more than half sold? they pick for you
const boss = (yes, no) => S => mine(S) < .5 ? (x => ({ ...x, text: 'Uh huh. It\u2019s their shop and you work there. They did it their way. ' + x.text }))(yes(S)) : no(S);
const refer = S => S._it.r && (S.rivals || []).find(r => r.id === S._it.r);
const CARDS = {
  broke: { manual: 1, safe: 1, who: 'pipe', title: S => BREAKS[S._it.k][0], text: S => `${BREAKS[S._it.k][1]} At ${S._s.name}, which you OWN, so it\u2019s your problem. Fewer people come in and you can\u2019t run a rush until it\u2019s fixed. Ignore it and it gets WORSE.`,
    opts: S => [{ t: `Fix it yourself (${money(M3(S, 20, 250, 450))} for parts)`, fx: S => { const r = fixIt(S, S._s, 'diy'); return { text: r.text || r.msg, c: r.c || 0, n: r.ok ? [[r.good ? 'Fixed' : 'It got worse', !!r.good]] : [] }; } },
      { t: `Call the repair guy (${money(fixCost(S, S._s))})`, fx: S => { const r = fixIt(S, S._s, 'pro'); return { text: r.text || r.msg, c: r.c || 0, n: r.ok ? [[`Done in ${S._s.fix.days} day${S._s.fix.days > 1 ? 's' : ''}`, !!r.good]] : [] }; } },
      { t: 'Deal with it later', fx: () => ({ text: 'It\u2019s still broken. Find it in the Shop tab when you\u2019re ready.', c: 0, n: [['Fewer customers until it\u2019s fixed', false]] }) }] },
  skim: { manual: 1, safe: 0, who: 'papi', title: 'Some of tonight was cash', text: () => 'Some of tonight was cash. It could go in the register.',
    opts: [{ t: 'Ring it up', fx: pay('It\u2019s in there. The books match. Boring. Good.', { c: .12 }) }, { t: 'Keep it off the books', shady: true, fx: S => { const a = momentCash(S, S._s, .3); post(S, a, 0); const hid = r2(a * (taxRates(S).income + taxRates(S).sales)); S.L.hid += hid; S.m.tax += hid; const first = !(S.w && (S.w.skim || S.w.fudge)); remember(S, 'skim'); S.hush.push({ amt: hid, kind: 'sales', share: .5, caught: rng(S) < (S.diff === 'fb' ? .05 + .015 * trail(S) : .25), at: S.t + 24 * (20 + Math.floor(rng(S) * 60)) }); return { text: first ? 'Stashing for a rainy day. Refund Rick would love to talk.' : 'It\u2019s in your pocket now.', c: a, n: [['Your books are a little off now', false]] }; } }] },
  van: { manual: 1, safe: 1, who: 'stranger', why: 'skim', title: 'A man with a van', text: () => 'He says he has cheap stock. He won\u2019t say from where. The van\u2019s still running.',
    opts: [{ t: 'Buy it', shady: true, fx: S => { S.mods.cogsMul = .6; S.mods.cogsDays = 10; const x = impact(S, S._s, { c: -.15, later: [12, .4, 'The people whose name was on that box came by. They brought a detective.', { c: -.9, r: -4 }] }); return { text: 'Half price. One box has somebody else\u2019s name on it.', c: x.c, n: [['Supplies 40% cheaper for 10 days', true], ...x.n] }; } }, { t: '\u201cDrive safe\u201d', fx: () => 'He respects it. He drove off with the door open.' }] },
  favor: { manual: 1, safe: 1, who: 'gloria', why: 'vandal', title: 'An inspector with an idea', text: () => 'An inspector says she can \u201cmiss\u201d things for the right price.',
    opts: [{ t: 'Pay her', shady: true, fx: S => { const c = M3(S, 100, 600, 2000); S.flags.easy = 1; S.flags.bribes = (S.flags.bribes || 0) + 1; return { text: 'She missed everything. She\u2019ll be back, and it\u2019ll cost more.', ...spend(S, c), n: [['Your next inspection is easy', true]] }; } }, { t: 'No', fx: S => ({ text: 'She wrote you up for the mop. The MOP.', ...spend(S, M3(S, 20, 150, 400)), n: [] }) }] },
  party: { manual: 1, safe: 1, who: 'rick', why: 'fudge', title: 'Rick\u2019s throwing a party', text: () => '\u201cI hear you\u2019re creative. I love creative people.\u201d Everybody there \u201cdoesn\u2019t pay taxes.\u201d One guy brought a lawyer as his date.',
    opts: [{ t: 'Go', shady: true, fx: S => { S.w.friends = (S.w.friends || 0) + 1; remember(S, 'skim'); const x = impact(S, S._s, { c: .5, a: 4 }); return { text: 'You made three friends and gave none of them your real name. One of them ordered for his whole office.', c: x.c, n: [...x.n, ['More of these people know you now', false]] }; } }, { t: 'Stay home', fx: pay('It got raided at 11. You were asleep at 9.', { r: 3 }) }] },
  bookBach: bookCard('A bachelorette party', 'Twenty of them, one veil, no plan. They want the whole bar tonight.', 'They paid up front and cried twice.', S => `They went to ${bossNear(S, S._s)}. You can hear them.`),
  bookBday: bookCard('A birthday', 'She\u2019s turning 29. Again. She wants the whole bar tonight.', 'Sixth year in a row and the cake said 29.', 'She said it\u2019s fine. She said it twice.'),
  bookLobby: bookCard('Lobbyists', 'They won\u2019t say who for. They want the whole bar tonight.', 'Nobody said a last name all night. Great tippers.', 'Your regulars never knew how close it was.'),
  brandAsk: { manual: 1, safe: 2, who: 'brand', title: S => `${BRANDS[S._s.type][0]} wants in`, text: S => `${BRANDS[S._s.type][0]} ${BRANDS[S._s.type][1]}`,
    opts: S => [{ t: `Rent them the corner (${money(brandRent(S, S._s))} a month)`, fx: S => ({ text: 'Rent every month and a little less room for you.', c: 0, ...takeBrand(S, 'corner') }) }, { t: 'Sell it for a cut', fx: S => ({ text: S.diff === 'fb' ? 'It\u2019s consignment, so it isn\u2019t your inventory. Your revenue is only your cut.' : 'You keep part of every sale. The rest is theirs.', c: 0, ...takeBrand(S, 'cut') }) }, { t: 'Not in my store', fx: () => 'They asked who your manager is. You ARE the manager.' }] },
  brandBad: { manual: 1, safe: 0, who: 'brand', title: 'They stopped answering', text: () => 'They stopped answering. Their sign\u2019s still here. It still blinks.', opts: [{ t: 'Throw it out', fx: pay('It took two people and a dolly. It blinked the whole way.', { c: -.15 }) }, { t: 'Sell the sign', fx: pay('Somebody bought it for their bedroom. Don\u2019t ask.', { c: .12, r: -1 }) }] },
  dirt: { manual: 1, safe: 0, who: 'cam', title: S => `About ${S._it.name}`, tp: 'got that neckkk boiiiii', text: S => `${DIRT[S._it.k].x(S._it.name)}`,
    opts: [{ t: 'Fire them', fx: S => { const s = S._s, e = s.emps.find(e => e.id === S._it.emp); if (e) removeEmp(S, s, e); s.emps.forEach(x => { x.mood = clamp(x.mood - 3, 0, 100); }); return { text: `${S._it.name} left with one of your mugs.`, c: 0, n: [[`${S._it.name} is gone`, false]], quit: true }; } },
      { t: '\u201cOkay. ONE. I\u2019m counting.\u201d', fx: S => { const e = S._s.emps.find(e => e.id === S._it.emp); if (e) { delete e.dirt; e.mood = clamp(e.mood + 8, 0, 100); if (rng(S) < .35) { e.dirt = S._it.k; e.dirtAt = S.t + 24 * 20; } } return { text: `${S._it.name} said thank you and meant it. Probably.`, c: 0, n: [[`${S._it.name} is happier`, true]] }; } }] },
  board1: boardCard('Your investor has a thought', '\u201cRaise your prices. People will pay it.\u201d', ['Raise them', S => { S.shops.forEach(s => { s.price = Math.round(s.price * 1.08); s.rep = clamp(s.rep - 3, 0, 100); }); const m = boards(S, 8); return { text: 'They paid it. A few of them wrote about it first.', c: 0, n: [['Prices up 8%', true], ['Stars slipping', false], ...m.n] }; }], ['Leave them', S => ({ text: '\u201cInteresting.\u201d They wrote that down.', c: 0, ...boards(S, -8) })]),
  board2: boardCard('Your investor counted heads', '\u201cDo you need all these employees?\u201d', ['Cut somebody\u2019s hours', S => { const e = S._s.emps[0], x = impact(S, S._s, { c: .3, m: -8 }), m = boards(S, 8); return { text: `You saved money. ${e ? e.name : 'Somebody'} saw the schedule and went quiet.`, c: x.c, n: [...x.n, ...m.n] }; }], ['\u201cI need every one of them\u201d', S => { const x = impact(S, S._s, { m: 10 }), m = boards(S, -8); return { text: 'The crew heard you say it.', c: 0, n: [...x.n, ...m.n] }; }]),
  board3: boardCard('Your investor wants it back faster', '\u201cWe want our money back a little faster.\u201d', ['Pay some early', S => { const c = momentCash(S, S._s, 1.2); S.cash -= c; S.L.re -= c; S.m.cf.fin -= c; const m = boards(S, 12); return { text: 'They sent a fruit basket. You paid for the fruit basket.', c: -c, n: m.n }; }], ['\u201cIt\u2019s in the contract\u201d', S => ({ text: 'It is. They hate that you read it.', c: 0, ...boards(S, -8) })]),
  trap: { manual: 1, safe: 1, who: 'board', title: S => `${(INVESTORS[S._it.k] || {}).name || 'Your investor'} wants more`, text: () => 'Last three owners they funded don\u2019t own anything now. They want another 5%, or they want a check.',
    opts: S => [{ t: `Write the check (${money(M3(S, 500, 6000, 15000))})`, fx: S => ({ text: 'He cashed it in the parking lot.', ...spend(S, M3(S, 500, 6000, 15000)), n: [] }) }, { t: 'Give him the 5%', fx: S => { const c = S.cap && S.cap.find(c => c.k === S._it.k); if (c && mine(S) > .06) { S.cap[0].pct -= .05; c.pct += .05; } return { text: 'He said \u201cpleasure\u201d like it was a threat.', c: 0, n: [[`You own ${Math.round(mine(S) * 100)}% now`, false]] }; } }] },
  // rivals, coming for you
  rWar: { manual: 1, safe: 1, who: 'brett', title: 'They cut their prices', text: S => `${S._it.boss} cut prices and put YOUR prices on their sign.`, opts: [{ t: 'Match them for two weeks', fx: S => { S.priceWar = { type: S._s.type, mine: true, until: S.t + 24 * 14 }; S.shops.filter(x => x.type === S._s.type).forEach(x => { x.warPrice = x.price; x.price = Math.max(1, Math.round(x.price * .9)); }); return { text: 'You went lower. They can see it from their window.', c: 0, n: [['Prices down 10% for two weeks', false], ['You keep your crowd', true]] }; } }, { t: 'Leave your prices alone', fx: S => { S.priceWar = { type: S._s.type, mine: false, until: S.t + 24 * 14 }; return { text: 'Some people went over there. Some of them came back and didn\u2019t mention it.', c: 0, n: [['10% fewer customers for two weeks', false]] }; } }] },
  rPoach: { manual: 1, safe: 0, who: 'brett', title: S => `They want ${S._it.name}`, text: S => `${S._it.boss} offered ${S._it.name} more money. In YOUR shop.`, opts: [{ t: 'Match it, $2 more an hour', fx: pay(S => `${S._it.name} stayed and told them no out loud.`, { w: 2, em: 18 }) }, { t: 'Let them go', fx: pay(S => `${S._it.name} left. They brought their own mug.`, { quit: 1 }) }] },
  rNext: { manual: 1, safe: 1, who: 'brett', title: 'They opened next door', text: S => `${S._it.boss} opened next door. Same colors. Almost the same NAME.`, opts: [{ t: 'Buy the bigger sign', fx: pay('It\u2019s very big. The pilots can see it.', { c: -.8, a: 8, b: [.95, 14, 'Copycat next door'] }) }, { t: 'Ignore it', fx: pay('People keep walking into the wrong one.', { b: [.85, 21, 'Copycat next door'] }) }] },
  rReviews: { manual: 1, safe: 0, who: 'brett', title: 'Twenty bad reviews', text: () => 'Twenty bad reviews tonight. They all spell \u201catmosphere\u201d wrong the same way.', opts: [{ t: 'Report every one', fx: S => { const ok = rng(S) < .65, x = impact(S, S._s, { r: ok ? -1 : -5 }); return { text: ok ? 'Yowl took most of them down. The typo did it.' : 'Yowl says they\u2019re \u201cwithin guidelines.\u201d Whose??', c: 0, n: x.n }; } }, { t: 'Answer them all nicely', fx: pay('People read your answers. You sounded like an angel. You were NOT feeling like an angel.', { r: -2, a: 4 }) }] },
  rSnitch: { manual: 1, safe: 0, who: 'gloria', title: 'Somebody called the city', text: S => `Somebody called the city on you. It was ${S._it.boss}. They used their work phone.`, opts: [{ t: 'Let them look', fx: S => inspect(S, S._s) }, { t: 'Let them look, and get ' + 'even', shady: true, fx: S => { const x = inspect(S, S._s), r = refer(S); remember(S, 'vandal'); if (r) r.str = clamp(r.str - .2, .1, 1.2); S.flags.beef = S.t + 24 * 30; return { ...x, text: x.text + ' Then you made a call. An inspector had questions for them. Lots of them.', n: [...x.n, ['They got weaker', true]] }; } }] },
  rSpot: { manual: 1, safe: 0, who: 'brett', title: 'They took your spot', text: S => `${S._it.boss} took your spot for Saturday.`, opts: [{ t: 'Find another one', fx: pay('It was next to a bathroom. You still sold some.', { c: -.3 }) }, { t: 'Show up first. With a chair', fx: S => { const ok = rng(S) < .55, x = impact(S, S._s, ok ? { c: .3, a: 3 } : { c: -.2, r: -2 }); return { text: ok ? 'You got there first. With a chair.' : 'They brought a bigger chair.', c: x.c, n: x.n }; } }] },
  rVandal: { manual: 1, safe: 0, who: 'brett', title: 'Your shop got trashed', tp: 'girl! Idk whose cereal you peed in but they\u2019re coming for you', text: S => `Somebody broke the front window at ${S._s.name} last night.`, opts: [{ t: 'Clean it up', fx: pay('New glass, new lock. You swept for an hour.', { c: -.7, b: [.85, 2, 'Broken window'] }) }, { t: 'Clean it up, then return the favor', shady: true, fx: S => { const x = impact(S, S._s, { c: -.7, b: [.85, 2, 'Broken window'] }), r = refer(S); remember(S, 'vandal'); S.flags.beef = S.t + 24 * 40; if (r) r.str = clamp(r.str - .25, .1, 1.2); const got = rng(S) < SAB_ODDS[S.diff].caught * .5; if (got) expense(S, 'other', SAB_ODDS[S.diff].fine * .5); return { text: got ? 'Their window\u2019s a little more OPEN now. There was a camera. You looked right at it.' : 'Their window\u2019s a little more OPEN now.', c: x.c - (got ? SAB_ODDS[S.diff].fine * .5 : 0), n: [...x.n, ['They got weaker', true]] }; } }] }
};
function bookCard(title, text, yes, no) { return { manual: 1, safe: 1, who: 'party', title, text: () => text, opts: [{ t: 'Give them the bar', fx: S => { const x = bookNight(S), third = S._s.bk.length > 2; return { text: third ? yes + ' Earl came by and it was closed AGAIN. He left a note.' : yes, c: x.c, n: third ? x.n.concat([['Fewer regulars for a week', false]]) : x.n }; } }, { t: 'Regulars come first', fx: S => { const x = impact(S, S._s, { r: 1 }); return { text: typeof no === 'function' ? no(S) : no, c: 0, n: x.n }; } }] }; }
function boardCard(title, text, a, b) { return { manual: 1, safe: 1, who: 'board', title, text: () => text, opts: [{ t: a[0], fx: a[1] }, { t: b[0], fx: boss(a[1], b[1]) }] }; }
// an inspection always costs money. It never pays you.
function inspect(S, s) {
  const fee = M3(S, 50, 250, 500), d = s.emps.find(e => e.dirt && ['old', 'ids', 'drunk', 'stock'].includes(e.dirt)), easy = S.flags.easy; delete S.flags.easy;
  if (!easy && (d || (s.fix && rng(S) < .6) || rng(S) < clamp(.55 - s.rep / 140, .08, .5))) { const fine = M3(S, 50, 750, 2500), what = d ? DIRT[d.dirt].x(d.name) : s.fix ? 'She saw the thing you haven\u2019t fixed.' : by(s, 'Fruit flies near the sauce.', 'Fruit flies in the grenadine.', 'The fitting room exit was blocked by a rack of ponchos.', 'There\u2019s one exit and it\u2019s behind nine hundred boxes.'); if (d) delete d.dirt; expense(S, 'other', fee + fine); const x = impact(S, s, { r: -4 }); return { text: `${what} ${money(fee)} for the visit and ${money(fine)} for what she found.`, c: -(fee + fine), n: x.n }; }
  expense(S, 'other', fee); const x = impact(S, s, { r: 3 }); return { text: `You passed! It still costs ${money(fee)}. Don\u2019t ask me why.`, c: -fee, n: x.n };
}
Object.assign(EVENTS, CARDS);
function rollEvent(S, forced, type) {
  let id = forced;
  if (!id) {
    S.evLast = S.evLast || {};
    S._s = S.shops[0];
    const pool = Object.keys(EVENTS).filter(k => k !== 'rival' && !EVENTS[k].manual && EVENTS[k].need(S) && S.shops.some(s => s.type !== EVENTS[k].no) && !(S.evLast[k] != null && S.t - S.evLast[k] < 24 * (k === 'viral' ? 120 : 40)));
    delete S._s; if (!pool.length) return;
    id = pool[Math.floor(rng(S) * pool.length)];
  }
  const ev = EVENTS[id]; if (!ev || !ev.need(S)) return;
  let shop = shopOf(S); if (shop && shop.type === ev.no) shop = S.shops.find(s => s.type !== ev.no);
  const item = { id, shop: shop && shop.id, t: S.t }; if (ev.who === 'marisol' && shop && shop.emps.length) { const e = pick(S, shop.emps); item.crew = e.name; item.emp = e.id; } if (id === 'raise') { const s = S.shops.find(s => s.emps.some(e => e.days > 14)), e = s && s.emps.find(e => e.days > 14); if (!e) return; item.shop = s.id; item.crew = e.name; item.emp = e.id; } if (id === 'rival') { item.type = type || 'pizza'; item.boss = pick(S, BOSSES[item.type]); }
  S.evLast = S.evLast || {}; S.evLast[id] = S.t;
  S.queue.push(item);
  if (!S.popups) resolveEvent(S, ev.safe || 0);
}
const optsOf = (ev, S) => typeof ev.opts === 'function' ? ev.opts(S) : ev.opts;
let lastOut = null; // what the last choice changed, for the screen
function eventView(S, item) {
  const ev = EVENTS[item.id]; S._s = S.shops.find(s => s.id === item.shop) || S.shops[0];
  S._it = item; S._type = item.type || 'pizza'; const who = item.id === 'rival' ? RIVALS[S._type].who : ev.who === 'brett' && S._s ? RIVALS[S._s.type || 'pizza'].who : ev.who, title = typeof ev.title === 'function' ? ev.title(S) : ev.title;
  const v = { id: item.id, why: item.why || ev.why ? WHY[item.why || ev.why] : '', who: item.boss && who !== 'gloria' && who !== 'cam' ? { ...CAST[who], name: item.boss } : item.crew ? { ...CAST[who], name: item.crew, role: 'Works for you' } : item.who ? { ...CAST[who], name: item.who } : CAST[who], title, tp: ev.tp, text: ev.text(S), opts: optsOf(ev, S).map(o => ({ t: o.t, shady: !!o.shady })) };
  delete S._s; delete S._type; delete S._it; return v;
}
function resolveEvent(S, optIndex) {
  const item = S.queue.shift(); if (!item) return null;
  const ev = EVENTS[item.id]; S._s = S.shops.find(s => s.id === item.shop) || S.shops[0];
  if (!S._s) { delete S._s; return null; }
  S._it = item; S._type = item.type || 'pizza'; const O = optsOf(ev, S), o = O[optIndex] || O[0], title = typeof ev.title === 'function' ? ev.title(S) : ev.title;
  const got = o.fx(S), res = got && typeof got === 'object' ? got.text : got; lastOut = got && typeof got === 'object' ? got : null;
  if (ev.after) ev.after(S);
  log(S, `${title}: ${o.t}. ${res}`, o.shady ? 'shady' : 'info');
  delete S._s; delete S._type; delete S._it;
  return res;
}

/* ---------- story ---------- */
const STORY = [
  { goal: 'Sign a lease and open your first business', done: S => S.shops.length > 0 },
  { goal: 'Make 300 sales', done: S => S.stats.pizzas >= 300 },
  { goal: 'Get a shop to 3 stars', done: S => S.shops.some(s => stars(s) >= 3) },
  { goal: 'Finish your first month', done: S => !!S.lastClose }
];
// Chapter 2: the world reacts to you. These can happen in any order.
const STORY2 = [
  { goal: 'Survive a rival for a month', done: S => S.shops.length > 0 && S.flags.rivalAt != null && S.t - S.flags.rivalAt >= 720 },
  { goal: 'Finish a month with a profit', done: S => S.months.some(m => m.month >= (S.story.from || 0) && m.pl.ni > 0) },
  { goal: 'Build a team: 3 employees, or a manager', fb: 'Build a team: 2 employees, or a manager', done: S => S.shops.reduce((a, s) => a + s.emps.length, 0) >= (S.diff === 'fb' ? 2 : 3) || S.shops.some(s => s.emps.some(e => e.role === 'manager')) },
  { goal: 'Guess next month and see how close you get', br: 'Jump into 5 rushes', fb: 'Lock in a budget and close that month', done: S => S.diff === 'br' ? (S.stats.rushes || 0) >= 5 : S.months.some(m => m.month >= (S.story.from || 0) && m.budget) }
];
const goalText = (S, g) => g[S.diff] || g.goal;
const prize = (S, amt) => { S.cash += amt; S.L.cap += amt; S.m.cf.fin += amt; };
function stars(s) { return Math.round((s.rep < 50 ? s.rep * .06 : 1 + s.rep / 25) * 2) / 2; } // 0 when you open, 3 at the halfway mark
function checkStory(S) {
  if (S.style !== 'story' || S.story.done) return null; const y = S.story;
  if (y.ch === 1) {
    const st = STORY[y.step]; if (!st || !st.done(S)) return null;
    y.step++; log(S, `Goal done: ${st.goal}.`, 'good');
    if (y.step >= STORY.length) {
      const good = S.lastClose.pl.ni > 0; prize(S, good ? 2000 : 500); y.end1 = good ? 'investor' : 'tip'; y.ch = 2; y.step = 0; y.got = []; y.from = clock(S).month;
      log(S, good ? 'Chapter 1 complete! An investor who has been watching your shop left a $2,000 cashier\u2019s check.' : 'Chapter 1 complete! A customer heard about your month and left a $500 tip.', 'good');
    }
    return y.step;
  }
  if (y.ch !== 2) return null;
  const i = STORY2.findIndex((g, i) => !y.got.includes(i) && g.done(S)); if (i < 0) return null;
  y.got.push(i); y.step = y.got.length; log(S, `Goal done: ${goalText(S, STORY2[i])}.`, 'good');
  if (y.got.length === STORY2.length) {
    const b = S.months.filter(m => m.budget || S.diff === 'br').pop(), ni = b ? b.pl.ni : 0, met = S.inv.met, next = Object.keys(INVESTORS).find(k => !met.includes(k));
    if (b && (!b.budget || ni >= b.budget.ni) && ni > b.pl.rev * .12 && next) { y.end2 = 'investor'; y.who = next; met.push(next); S.flags.early = next; log(S, `Chapter 2 complete! ${INVESTORS[next].name} wants a meeting. Find them in Office, Investors.`, 'good'); }
    else if (ni > 0) { y.end2 = 'dev'; S.flags.dev = 1; log(S, 'Chapter 2 complete! Real estate developer Monique Bellamy offered you better terms on buying your building.', 'good'); }
    else { y.end2 = 'cash'; prize(S, 3000); log(S, 'Chapter 2 complete! The neighborhood association gave you $3,000 for stubbornness.', 'good'); }
    y.ch = 3; y.done = true;
  }
  return y.step;
}

/* ---------- time ---------- */
function tick(S) { simHour(S); S.t++; if (S.t % 24 === 0) endDay(S); }
function simulate(S, hours, opts) {
  opts = opts || {};
  const start = { cash: S.cash, pizzas: S.stats.pizzas, t: S.t, logLen: S.log.length };
  const popups = S.popups; if (opts.autoEvents) S.popups = false;
  for (let i = 0; i < hours; i++) { tick(S); if (opts.autoEvents) while (S.queue.length) resolveEvent(S, (EVENTS[S.queue[0].id] || {}).safe || 0); }
  S.popups = popups;
  return { hours, cash: S.cash - start.cash, pizzas: S.stats.pizzas - start.pizzas, days: Math.floor((S.t - start.t) / 24) };
}
// offline catch-up (Brain Rot: earnings only, capped)
function offline(S, realSec, secPerHour) {
  if (S.speed === 0 || realSec < 60) return null;
  let hours = Math.floor(realSec / secPerHour * S.speed);
  if (S.diff === 'br') {
    hours = Math.min(hours, 48);
    const before = S.cash;
    const events = S.flags.noEvents; S.flags.noEvents = 1;
    const D = DIFF.br, ev = D.events; D.events = 0;
    const r = simulate(S, hours, { autoEvents: true });
    D.events = ev; S.flags.noEvents = events;
    return Object.assign(r, { capped: true, cashFrom: before });
  }
  hours = Math.min(hours, 7 * 24);
  const t0 = S.t;
  const r = simulate(S, hours, { autoEvents: true });
  return Object.assign(r, { news: S.log.filter(l => l.t >= t0).slice(0, 8) });
}

root.WSM = { POP, DIFF, QUAL, MKT, CAST, STORY, REF_PRICE, OPEN, CLOSE, W, H, EQUIP_COST,
  newGame, tick, simulate, offline, openShop, closeShop, openCost, upgradeOven, market, takeLoan, creditLimit,
  STORY2, goalText, canBuy, buildingTerms, buyBuilding, taxRates, PROP, PASS, TAPE, redTape, interview, endInterview,
  fine: (S, a) => expense(S, 'other', a), ecomOrders, PRODUCTS, PLACES, buyStock, unitCost, roomLeft, setProduct, rentFor, boardMgr, ptPay, ptAhead, ptLeft, ptMonth, billSplit, inYear1, offerWorth, comebackSpot, prepCost, ptRate, fixIt, fixCost, BREAKS, owned, OFFICE, moveOffice, POPUP, popWait, popUnits, doPopup, ONLINE, startOnline, DEAL, worth, canPitch, lookInto, backers, mine, invMood, street, WHY, milestone, remember, trail, prepFee, prepOf, lateFor, fileRick, skipBill, ivFee, inspect, card, EVENTS, bookNight, goBroke, nightUnits, keepAvg, FROZEN, DIRT, VOTES_PAUSED, last: () => lastOut,
  taxDue, auditRisk, fileTax, taxPlan, payLien, PREP, LIEN_MSG, CONTROLS, buyControl, confront, BG_COST, SHAVE,
  rushServe, note: log, impact, buffsOf, applyMoment, momentCash, bossOf, BOSSES, rushSize, flow, onShift, payroll, bills, dow, dayMul, starGoal, stars, buzz, gearCost, resolveEvent, eventView, TYPES, T_, isOpen, anyOpen, rushWin, qualOf, QUIRKS, INVESTORS, hire, fire, giveRaise, postJob, refreshBoard, forecast, lockBudget, avgUnits, network, pitchQuestions, makeOffer, counter, acceptOffer, pitchStats, UP, migrate, testDrive, empSpeed, capacity, sponsor, SPONSOR_COST, marketRent, blockPop, zone, openCostAt: openCost, buildout, RIVALS, rivalsNear, rivalCut, placeRival, SABOTAGE, SAB_ODDS, sabotage, sabWait, UPGRADES, upsOf, hasUp, upCost, buyUpgrade, SEASONS, seasonAt, seasonMul, seasonEffect, nextSeason, prepFor, hireTemps, tempsOn, TEMP_COST, PRIZE, challengeText, newChallenge, loanRate, loanPay, monthsOpen, BAL, EXPAND, HOUR_W, cityPop, localPop, tile, capacity, stars, clock, money, checkStory, closeMonth };
})(typeof window !== 'undefined' ? window : globalThis);
