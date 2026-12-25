/* The chase: a bike lane, a car lane and a sidewalk. Pure rules up top (so tests can play it), painting below.
   Built to be light: the whole street is one picture, drawn once, and only a handful of sprites move.
   Jail breaks can reuse it later: CHASE.start({ look, title, mode, done }). */
(function (root) {
'use strict';
// hard on purpose. hits: crashes that end it. shut: meters you gain per second. slip: meters lost per crash. row: seconds between obstacles, start to end. grab: seconds right behind them to catch them
const LEVEL = {
  br: { hits: 3, lead: 34, away: 48, shut: 1.25, slip: 9, row: [.84, .56], ramp: 9, grab: .7, v: [15, 21], help: 3.6 },
  n: { hits: 2, lead: 36, away: 50, shut: .92, slip: 13, row: [.66, .48], ramp: 7, grab: .9, v: [18, 28], help: 2.6 },
  fb: { hits: 2, lead: 40, away: 52, shut: .78, slip: 13, row: [.6, .44], ramp: 7, grab: 1.2, v: [19, 30], help: 1.9 }
};
const LOW = ['scooter', 'pothole'], WALL = ['tourists', 'foodtruck', 'van'], HELP = ['puddle', 'crowd', 'light', 'dogs'], JUMP = .56, SEE = 72, BURST = .9;
function fresh(mode, rnd) {
  const L = LEVEL[mode] || LEVEL.n;
  return { L, rnd: rnd || Math.random, t: 0, dist: 0, v: L.v[0], gap: L.lead, lane: 1, x: 1, jump: 0, hits: 0, rows: [], next: 20, path: 1, them: 1, tx: 1, grab: 0, cash: 0, over: null, hurt: 0, gas: 2, burst: 0, helpAt: 3.2, say: '' };
}
const pickOf = (G, a) => a[Math.floor(G.rnd() * a.length)], hard = G => Math.min(1, G.t / G.L.ramp);
// Every row leaves one lane you can always get through, never more than one lane from the last. That's the lane they run.
function addRow(G) {
  const h = hard(G), step = G.rnd() < .64 ? (G.rnd() < .5 ? -1 : 1) : 0; G.path = Math.max(0, Math.min(2, G.path + step));
  const o = [0, 1, 2].map(i => { const r = G.rnd(); if (i === G.path) return G.low || r < .44 - .14 * h ? null : pickOf(G, LOW); return r < .14 - .1 * h ? null : r < .8 ? pickOf(G, WALL) : pickOf(G, LOW); });
  G.low = !!o[G.path]; // never two jumps in a row
  const row = { z: G.next, o, path: G.path, done: false }; if (!o[G.path] && G.rnd() < .45) row.cash = G.path;
  if (G.t > G.helpAt && !o[G.path]) { row.help = pickOf(G, HELP); delete row.cash; G.helpAt = G.t + 3.4 + G.rnd() * 2.4; } // something that slows THEM down
  G.rows.push(row); const [a, b] = G.L.row; G.next += G.v * (a + (b - a) * h) * (.92 + G.rnd() * .16);
}
const act = { left: G => { G.lane = Math.max(0, G.lane - 1); }, right: G => { G.lane = Math.min(2, G.lane + 1); }, up: G => { if (G.jump <= .1) G.jump = JUMP; }, sprint: G => { if (G.gas > 0 && G.burst <= 0 && G.hurt <= 0) { G.gas--; G.burst = BURST; } } };
const height = G => G.jump > 0 ? Math.sin(Math.PI * (1 - G.jump / JUMP)) : 0;
function step(G, dt) {
  if (G.over) return G.over; G.t += dt; const h = hard(G); G.v = G.L.v[0] + (G.L.v[1] - G.L.v[0]) * h; const d = G.v * (G.hurt > 0 ? .55 : G.burst > 0 ? 1.18 : 1) * dt;
  G.dist += d; G.next -= d; G.hurt = Math.max(0, G.hurt - dt); G.jump = Math.max(0, G.jump - dt); G.burst = Math.max(0, G.burst - dt); G.x += (G.lane - G.x) * Math.min(1, dt * 17); G.tx += (G.them - G.tx) * Math.min(1, dt * 9);
  G.gap = Math.max(3.2, G.gap - (G.hurt > 0 ? 0 : (G.L.shut + (G.burst > 0 ? 3 : 0)) * dt));
  while (G.next < SEE) addRow(G);
  for (const r of G.rows) { r.z -= d; if (!r.ran && r.z <= G.gap + 5) { r.ran = 1; G.them = r.path; if (r.help) { G.gap = Math.max(3.2, G.gap - G.L.help); G.say = r.help; G.sayT = G.t; } }
    if (!r.done && r.z <= .6) { r.done = true; const o = r.o[G.lane]; if (r.cash === G.lane) { G.cash++; G.gas = Math.min(3, G.gas + .5); G.gap = Math.max(3.2, G.gap - .8); }
      if (o && !(LOW.includes(o) && height(G) > .3) && G.hurt <= 0) { G.hits++; G.hurt = .7; G.gap += G.L.slip; G.grab = 0; G.burst = 0; G.bump = G.t; G.bumpBy = o; if (G.hits >= G.L.hits || G.gap >= G.L.away) return G.over = 'lost'; } } }
  while (G.rows.length && G.rows[0].z < -4) G.rows.shift();
  if (G.gap <= 3.3 && G.lane === G.them) { G.grab += dt; if (G.grab >= G.L.grab) return G.over = 'won'; } else G.grab = Math.max(0, G.grab - dt * .6);
  return null;
}
root.CHASE = { LEVEL, LOW, WALL, HELP, fresh, step, act, height };
if (typeof document === 'undefined') return;

/* ---------- painting: everything is a picture ---------- */
const ART = {}, FILES = ['dc', 'me', 'bar', 'pizza', 'boutique', 'ecom', ...LOW, ...WALL, ...HELP, 'cash', 'lamp', 'tree', 'cherry', 'mail', 'dash', 'seam'];
const load = () => { for (const k of FILES) if (!ART[k] || (ART[k].complete && !ART[k].width)) { ART[k] = new Image(); ART[k].src = `art/chase/${k}.webp`; } };
const SIZE = { scooter: .86, pothole: .9, tourists: 1, foodtruck: 1.12, van: 1.12, puddle: .95, crowd: 1.15, light: .26, dogs: 1.15, cash: .4 }, SIDE = ['tree', 'lamp', 'cherry', 'mail'], F = 12;
const SAY = { puddle: 'They’re SOAKED. Go go go', light: 'They stopped for the light?? Raised right. Get them.', dogs: 'Six leashes. They’re never getting out of that.', crowd: 'Stuck behind the whole office. MOVE!' }, HIT = { tourists: 'They’re looking for the Mall. They’re ON the Mall.', foodtruck: 'There’s a LINE', van: 'It’s always double parked', scooter: 'Who LEFT that there', pothole: 'OW' };
let G = null, O = null, raf = 0, last = 0, wait = 0, el, cv, cx, bg = null, bgKey = '', Z = {}, ui = {};
const q = s => el.querySelector(s), put = (k, t) => { if (ui[k] !== t) { ui[k] = t; q(k).textContent = t; } };
function start(o) {
  load(); O = o; G = fresh(o.mode); ui = {}; el = document.getElementById('chase'); el.classList.add('on'); cv = q('canvas'); cx = cv.getContext('2d', { alpha: false }); wait = o.quick ? .2 : 3.2; q('.ct').textContent = o.title || ''; q('.ct').style.display = o.title ? '' : 'none'; q('.ch').innerHTML = ''; put('.cm', '');
  cancelAnimationFrame(raf); const t0 = performance.now(), ok = () => FILES.every(k => ART[k].complete), go = n => { last = n; if (!ok() && n - t0 < 6000) { raf = requestAnimationFrame(go); return; } raf = requestAnimationFrame(loop); }; raf = requestAnimationFrame(go);
}
function stop() { cancelAnimationFrame(raf); G = null; bg = null; bgKey = ''; if (el) el.classList.remove('on'); }
function loop(now) {
  if (!G) return; const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (wait > 0) { wait -= dt; put('.cn', wait > .3 ? String(Math.min(3, Math.ceil(wait - .2))) : 'GO'); } else { put('.cn', ''); step(G, dt / 2); step(G, dt / 2); }
  paint(now);
  if (G.over) { if (!G.end) { G.end = now; } if (now - G.end > 900) { const g = G, o = O; stop(); o.done(g.over === 'won', g); return; } }
  raf = requestAnimationFrame(loop);
}
function size() { // the street gets drawn once per screen size, then copied
  const w = cv.clientWidth, h = cv.clientHeight, d = Math.min(1.5, root.devicePixelRatio || 1), key = w + 'x' + h + 'x' + d + (ART.dc.width ? 1 : 0); if (key === bgKey) return; bgKey = key; cv.width = Math.round(w * d); cv.height = Math.round(h * d);
  const sw = ART.dc.width || 768, sh = ART.dc.height || 1152, k = Math.max(w / sw, h / sh), iw = sw * k, ih = sh * k, top = (h - ih) / 2; Z = { w, h, d, hor: top + ih * .43, base: top + ih * .87, lw: iw * .215, mid: w / 2 };
  bg = document.createElement('canvas'); bg.width = cv.width; bg.height = cv.height; const b = bg.getContext('2d', { alpha: false }); b.scale(d, d); b.fillStyle = '#7a6470'; b.fillRect(0, 0, w, h); if (ART.dc.width) b.drawImage(ART.dc, (w - iw) / 2, top, iw, ih);
}
const P = z => F / Math.max(.8, z + F), Y = p => Z.hor + (Z.base - Z.hor) * p, X = (l, p) => Z.mid + (l - 1) * Z.lw * p;
function sprite(im, x, y, w, flip) { if (!im || !im.width) return; const h = w * im.height / im.width; if (x + w / 2 < 0 || x - w / 2 > Z.w) return; if (flip) { cx.save(); cx.translate(x, 0); cx.scale(-1, 1); cx.drawImage(im, -w / 2, y - h, w, h); cx.restore(); } else cx.drawImage(im, x - w / 2, y - h, w, h); }
function paint(now) {
  size(); const { lw, d } = Z, shake = G.hurt > .45 ? Math.sin(now / 18) * 5 : 0; cx.setTransform(1, 0, 0, 1, 0, 0); cx.drawImage(bg, 0, 0); cx.setTransform(d, 0, 0, d, shake * d, 0);
  for (let i = 9; i >= 0; i--) { const z = i * 8 - (G.dist % 8) - 5, a = P(z), b = P(z + 3); if (z > 62) continue; const y = Y(a), h = y - Y(b); if (ART.dash.width) cx.drawImage(ART.dash, X(.5, a) - 5 * a, y - h, 10 * a, h); if (ART.seam.width) cx.drawImage(ART.seam, X(1.56, a), y - 2 * a, lw * .92 * a, Math.max(1, 3 * a)); }
  let si = 5, ri = G.rows.length - 1; const n0 = Math.floor(G.dist / 16), side = i => { const n = n0 + i, z = n * 16 - G.dist; if (z < -5) return; const p = P(z); for (const s of [-1, 1]) { const im = ART[SIDE[(n * 2 + (s > 0 ? 1 : 0)) % 4]]; sprite(im, Z.mid + s * lw * 2.3 * p, Y(p), lw * (im === ART.lamp ? .5 : im === ART.mail ? .7 : 1.6) * p); } };
  const them = () => { const p = P(G.gap), im = ART[O.look] || ART.pizza, bob = Math.abs(Math.sin(G.t * 22)); sprite(im, X(G.tx, p), Y(p) - bob * .06 * lw * p, lw * 1.05 * p, Math.floor(G.t * 7) % 2 && G.over !== 'won'); }; let drew = false;
  // back to front: scenery, rows and the runner are already in order, so nothing needs sorting
  while (si >= 0 || ri >= 0) {
    const sz = si >= 0 ? (n0 + si) * 16 - G.dist : -99, r = ri >= 0 ? G.rows[ri] : null, rz = r ? r.z : -99; if (!drew && G.gap > sz && G.gap > rz) { them(); drew = true; continue; }
    if (sz >= rz) { side(si--); continue; } ri--; if (r.z < -5) continue; if (r.z < .1 && !G.meDrawn) { me(now); G.meDrawn = 1; } const p = P(r.z), y = Y(p);
    for (let l = 0; l < 3; l++) if (r.o[l]) sprite(ART[r.o[l]], X(l, p), y + (r.o[l] === 'pothole' ? lw * .12 * p : 0), lw * SIZE[r.o[l]] * p);
    if (r.help) sprite(ART[r.help], X(r.path, p) + (r.help === 'light' ? lw * .55 * p : 0), y + (r.help === 'puddle' ? lw * .12 * p : 0), lw * SIZE[r.help] * p); if (r.cash != null && !r.done) sprite(ART.cash, X(r.cash, p), y - lw * .2 * p, lw * SIZE.cash * p);
  }
  if (!drew) them(); if (!G.meDrawn) me(now); G.meDrawn = 0;
  const pc = Math.round(Math.max(0, Math.min(100, 100 * (1 - (G.gap - 3.2) / (G.L.away - 3.2))))), gr = Math.round(Math.min(100, 100 * G.grab / G.L.grab)), near = G.gap <= 3.3;
  if (ui.pc !== pc) { ui.pc = pc; q('.cg i').style.transform = `scaleX(${pc / 100})`; } if (ui.gr !== gr) { ui.gr = gr; q('.cr').style.transform = `scaleX(${gr / 100})`; } if (ui.near !== near) { ui.near = near; q('.cw').style.opacity = near ? 1 : 0; } put('.cl', near ? 'GRAB THEM' : Math.round(G.gap) + ' m');
  const hg = G.hits + '/' + Math.floor(G.gas); if (ui.hg !== hg) { ui.hg = hg; q('.ch').innerHTML = Array.from({ length: G.L.hits }, (_, i) => `<i class="${i < G.L.hits - G.hits ? '' : 'x'}"></i>`).join(''); q('.cs').textContent = G.gas >= 1 ? 'Tap to sprint · ' + Math.floor(G.gas) + ' left' : 'No sprints left. Grab cash'; }
  put('.cm', G.over === 'won' ? (O.win || 'GOTCHA') : G.over === 'lost' ? (O.lose || 'They got away') : wait > 0 ? 'Swipe sideways to switch lanes. Up to jump. Tap to sprint.' : G.bump != null && G.t - G.bump < 1 ? HIT[G.bumpBy] : G.sayT != null && G.t - G.sayT < 1.3 ? SAY[G.say] : near ? 'Stay right behind them!' : '');
}
function me(now) { const im = ART.me; if (!im.width) return; const j = height(G), x = X(G.x, 1), w = Z.lw * .68, h = w * im.height / im.width, bob = j ? 0 : Math.abs(Math.sin(G.t * 22)) * 5; if (G.hurt > 0 && Math.floor(now / 70) % 2) return; cx.save(); cx.translate(x, Z.base - j * Z.lw * .95 - bob); cx.rotate((G.lane - G.x) * .22 + (G.over === 'lost' ? .5 : 0)); if (Math.floor(G.t * (G.burst > 0 ? 10 : 7)) % 2 && !j) cx.scale(-1, 1); cx.drawImage(im, -w / 2, -h, w, h); cx.restore(); }
let sx = 0, sy = 0, used = true;
const move = k => { if (G && !G.over && wait < .3) act[k](G); };
(function bind() {
  const c = document.getElementById('chase'); if (!c) return;
  c.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; used = false; });
  c.addEventListener('pointermove', e => { if (used) return; const dx = e.clientX - sx, dy = e.clientY - sy; if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return; used = true; if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 'right' : 'left'); else if (dy < 0) move('up'); });
  c.addEventListener('pointerup', () => { if (!used) { used = true; move('sprint'); } });
  addEventListener('keydown', e => { const k = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ' ': 'sprint' }[e.key]; if (G && k) { e.preventDefault(); move(k); } });
})();
Object.assign(root.CHASE, { start, stop, load, now: () => G });
})(typeof window !== 'undefined' ? window : globalThis);
