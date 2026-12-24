/* The chase: a three-lane street runner. Pure rules up top (so tests can play it), painting below.
   Used by the dine-and-dash pop-up. Update 2's jail breaks reuse it: CHASE.start({ look, title, mode, done }). */
(function (root) {
'use strict';
// hard on purpose. hits: how many crashes end it. shut: meters you gain per second. slip: meters you lose per crash. row: seconds between obstacles, start to end. grab: seconds right behind them to catch them
const LEVEL = {
  br: { hits: 4, lead: 36, away: 66, shut: 1.2, slip: 7, row: [1.15, .74], ramp: 34, grab: .8, v: [13, 19] },
  n: { hits: 4, lead: 40, away: 66, shut: 1.08, slip: 9, row: [.98, .56], ramp: 38, grab: 1.1, v: [15, 25] },
  fb: { hits: 3, lead: 44, away: 66, shut: 1.05, slip: 11, row: [.92, .5], ramp: 36, grab: 1.3, v: [16, 28] }
};
const LOW = ['cones', 'hydrant', 'trash'], HIGH = ['beam', 'plank'], WALL = ['cart', 'dumpster', 'taxi'], JUMP = .56, SLIDE = .5, SEE = 95;
function fresh(mode, rnd) {
  const L = LEVEL[mode] || LEVEL.n;
  return { L, rnd: rnd || Math.random, t: 0, dist: 0, v: L.v[0], gap: L.lead, lane: 1, x: 1, jump: 0, slide: 0, hits: 0, safe: 0, rows: [], next: 24, path: 1, them: 1, tx: 1, grab: 0, cash: 0, over: null, hurt: 0 };
}
const pickOf = (G, a) => a[Math.floor(G.rnd() * a.length)], hard = G => Math.min(1, G.t / G.L.ramp);
// Every row leaves one lane you can always get through, never more than one lane away from the last one. That's the lane they run.
function addRow(G) {
  const h = hard(G), step = G.rnd() < .62 ? (G.rnd() < .5 ? -1 : 1) : 0; G.path = Math.max(0, Math.min(2, G.path + step));
  const o = [0, 1, 2].map(i => { const r = G.rnd(); if (i === G.path) return r < .34 - .1 * h ? null : r < .7 ? pickOf(G, LOW) : pickOf(G, HIGH); return r < .16 - .1 * h ? null : r < .72 ? pickOf(G, WALL) : r < .87 ? pickOf(G, LOW) : pickOf(G, HIGH); });
  const row = { z: G.next, o, path: G.path, done: false }; if (!o[G.path] && G.rnd() < .6) row.cash = G.path; G.rows.push(row);
  const [a, b] = G.L.row; G.next += G.v * (a + (b - a) * h) * (.92 + G.rnd() * .16);
}
const act = {
  left: G => { G.lane = Math.max(0, G.lane - 1); }, right: G => { G.lane = Math.min(2, G.lane + 1); },
  up: G => { if (G.jump <= .1) { G.jump = JUMP; G.slide = 0; } }, down: G => { G.slide = SLIDE; G.jump = 0; }
};
const height = G => G.jump > 0 ? Math.sin(Math.PI * (1 - G.jump / JUMP)) : 0;
function step(G, dt) {
  if (G.over) return G.over; G.t += dt; const h = hard(G); G.v = G.L.v[0] + (G.L.v[1] - G.L.v[0]) * h; const slow = G.hurt > 0 ? .55 : 1, d = G.v * slow * dt;
  G.dist += d; G.next -= d; G.hurt = Math.max(0, G.hurt - dt); G.jump = Math.max(0, G.jump - dt); G.slide = Math.max(0, G.slide - dt); G.x += (G.lane - G.x) * Math.min(1, dt * 17); G.tx += (G.them - G.tx) * Math.min(1, dt * 9);
  G.gap = Math.max(3.2, G.gap - (G.hurt > 0 ? 0 : G.L.shut * dt));
  while (G.next < SEE) addRow(G);
  for (const r of G.rows) { r.z -= d; if (!r.ran && r.z <= G.gap + 5) { r.ran = 1; G.them = r.path; }
    if (!r.done && r.z <= .6) { r.done = true; const o = r.o[G.lane];
      if (r.cash === G.lane) { G.cash++; G.gap = Math.max(3.2, G.gap - 1.2); G.got = G.t; }
      if (o && !(LOW.includes(o) ? height(G) > .3 : HIGH.includes(o) ? G.slide > 0 : false) && G.hurt <= 0) { G.hits++; G.hurt = .75; G.gap += G.L.slip; G.grab = 0; G.bump = G.t; if (G.hits >= G.L.hits || G.gap >= G.L.away) return G.over = 'lost'; } } }
  G.rows = G.rows.filter(r => r.z > -4);
  if (G.gap <= 3.3 && G.lane === G.them) { G.grab += dt; if (G.grab >= G.L.grab) return G.over = 'won'; } else G.grab = Math.max(0, G.grab - dt * .6);
  return null;
}
root.CHASE = { LEVEL, LOW, HIGH, WALL, fresh, step, act, height };
if (typeof document === 'undefined') return;

/* ---------- painting ---------- */
const ART = {}, load = () => { for (const k of ['street', 'me', 'bar', 'pizza', 'boutique', ...LOW, ...HIGH, ...WALL, 'cash', 'lamp', 'tree', 'cherry', 'mail']) if (!ART[k] || (ART[k].complete && !ART[k].width)) { // try again if it failed last time
    ART[k] = new Image(); ART[k].src = `art/chase/${k}.webp`; } };
const SIZE = { cones: .8, hydrant: .5, trash: .9, beam: 1.02, plank: 1.02, cart: 1.08, dumpster: 1.08, taxi: 1.12, cash: .42 }, SIDE = ['tree', 'lamp', 'cherry', 'mail'], F = 12;
let G = null, O = null, raf = 0, last = 0, wait = 0, el, cv, cx, W, H, dpr;
const q = s => el.querySelector(s);
function start(o) {
  load(); O = o; G = fresh(o.mode); el = document.getElementById('chase'); el.classList.add('on'); cv = q('canvas'); cx = cv.getContext('2d'); wait = 3.2; last = performance.now(); const ok = () => [...Object.values(ART)].every(i => i.complete);
  q('.ct').textContent = o.title || ''; q('.cm').textContent = ''; cancelAnimationFrame(raf); const go = n => { last = n; if (!ok() && n - t0 < 6000) { raf = requestAnimationFrame(go); return; } raf = requestAnimationFrame(loop); }, t0 = last; raf = requestAnimationFrame(go);
}
function stop() { cancelAnimationFrame(raf); G = null; if (el) el.classList.remove('on'); }
function loop(now) {
  if (!G) return; const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (wait > 0) { wait -= dt; q('.cn').textContent = wait > .3 ? Math.min(3, Math.ceil(wait - .2)) : 'GO'; } else { q('.cn').textContent = ''; for (let i = 0; i < 3 && !G.over; i++) step(G, dt / 3); }
  paint(now);
  if (G.over) { const g = G, o = O; setTimeout(() => { if (G !== g) return; stop(); o.done(g.over === 'won', g); }, 900); G.end = now; const tail = n => { if (G !== g) return; paint(n); raf = requestAnimationFrame(tail); }; raf = requestAnimationFrame(tail); return; }
  raf = requestAnimationFrame(loop);
}
function paint(now) {
  const w = cv.clientWidth, h = cv.clientHeight, d = Math.min(2, root.devicePixelRatio || 1); if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); } W = w; H = h; cx.setTransform(d, 0, 0, d, 0, 0);
  const st = ART.street, sw = st.width || 768, sh = st.height || 1152, k = Math.max(W / sw, H / sh), iw = sw * k, ih = sh * k, hor = (H - ih) / 2 + ih * .43, base = H * .87, lw = Math.min(W * .31, 170), mid = W / 2;
  const shake = G.hurt > .5 ? Math.sin(now / 18) * 5 : 0; cx.save(); cx.translate(shake, 0); if (st.width) cx.drawImage(st, (W - iw) / 2, (H - ih) / 2, iw, ih);
  const P = z => F / Math.max(.8, z + F), Y = p => hor + (base - hor) * p, X = (l, p) => mid + (l - 1) * lw * p;
  // the painted street is wider than three lanes, so lay sidewalks up to our curb, with seams that slide toward you
  const edge = hor + ih * .143 * (W / iw), far = P(110), rw = 1.72, xr = (s, p, k) => mid + s * lw * k * p;
  for (const s of [-1, 1]) { const ex = s < 0 ? 0 : W; cx.fillStyle = '#cfae96'; cx.beginPath(); cx.moveTo(xr(s, far, rw), Y(far)); cx.lineTo(ex, edge); cx.lineTo(ex, H + 20); cx.lineTo(xr(s, P(-6), rw), Y(P(-6))); cx.fill();
    cx.save(); cx.clip(); cx.strokeStyle = 'rgba(94,58,48,.32)'; for (let i = 0; i < 18; i++) { const z = i * 6 - (G.dist % 6) - 5, a = P(z); cx.lineWidth = Math.max(.6, 2.4 * a); cx.beginPath(); cx.moveTo(xr(s, a, rw), Y(a)); cx.lineTo(ex, Y(a)); cx.stroke(); } cx.restore();
    const q0 = P(-6); cx.fillStyle = '#efdcc6'; cx.beginPath(); cx.moveTo(xr(s, far, rw), Y(far)); cx.lineTo(xr(s, q0, rw), Y(q0)); cx.lineTo(xr(s, q0, rw + .11), Y(q0)); cx.lineTo(xr(s, far, rw + .11), Y(far)); cx.fill(); cx.strokeStyle = '#4a2f28'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(xr(s, far, rw), Y(far)); cx.lineTo(xr(s, q0, rw), Y(q0)); cx.stroke(); }
  // lane paint
  cx.fillStyle = 'rgba(255,244,214,.75)'; for (const l of [.5, 1.5]) for (let i = 0; i < 16; i++) { const z = i * 7 - (G.dist % 7) - 5, a = P(z), b = P(z + 2.8); if (z > 80) continue; const wa = 4 * a, wb = 4 * b; cx.beginPath(); cx.moveTo(X(l, a) - wa, Y(a)); cx.lineTo(X(l, a) + wa, Y(a)); cx.lineTo(X(l, b) + wb, Y(b)); cx.lineTo(X(l, b) - wb, Y(b)); cx.fill(); }
  const put = (im, x, y, wd, flip, alpha) => { if (!im || !im.width) return; const ht = wd * im.height / im.width; cx.globalAlpha = alpha == null ? 1 : alpha; cx.save(); cx.translate(x, y); if (flip) cx.scale(-1, 1); cx.drawImage(im, -wd / 2, -ht, wd, ht); cx.restore(); cx.globalAlpha = 1; };
  const shade = (x, y, r) => { cx.fillStyle = 'rgba(20,10,30,.28)'; cx.beginPath(); cx.ellipse(x, y, r, r * .24, 0, 0, 7); cx.fill(); };
  const L = [];
  for (let i = 0; i < 10; i++) { const n = Math.floor(G.dist / 13) + i, z = n * 13 - G.dist; if (z < -3 || z > 100) continue; for (const s of [-1, 1]) { const im = ART[SIDE[(n * 2 + (s > 0 ? 1 : 0)) % 4]], p = P(z); L.push([z, () => put(im, mid + s * lw * 2.35 * p, Y(p), lw * (im === ART.lamp ? .5 : im === ART.mail ? .7 : 1.7) * p)]); } }
  for (const r of G.rows) if (r.z > -3) { const p = P(r.z), a = Math.min(1, (SEE - r.z) / 12); r.o.forEach((o, l) => { if (o) L.push([r.z, () => { shade(X(l, p), Y(p), lw * .5 * p); put(ART[o], X(l, p), Y(p), lw * SIZE[o] * p, 0, a); }]); }); if (r.cash != null && !r.done) L.push([r.z, () => put(ART.cash, X(r.cash, p), Y(p) - lw * .22 * p, lw * SIZE.cash * p, 0, a)]); }
  const pt = P(G.gap), beat = Math.floor(G.t * 7) % 2, bob = Math.abs(Math.sin(G.t * 22)), them = ART[O.look] || ART.pizza, hop = G.rows.find(r => r.ran && r.z > G.gap - 5 && r.z < G.gap + 4 && r.o[r.path] && LOW.includes(r.o[r.path])) ? .4 : 0;
  L.push([G.gap, () => { shade(X(G.tx, pt), Y(pt), lw * .4 * pt); const won = G.over === 'won'; put(them, X(G.tx, pt), Y(pt) - (bob * .06 + hop) * lw * pt, lw * 1.05 * pt, won ? 0 : beat); }]);
  const jy = height(G) * lw * .95, sl = G.slide > 0, blink = G.hurt > 0 && Math.floor(now / 70) % 2;
  L.push([.1, () => { const x = X(G.x, 1); shade(x, base, lw * .4 * (1 - .4 * height(G))); const im = ART.me; if (!im.width) return; const wd = lw * .68, ht = wd * im.height / im.width; cx.globalAlpha = blink ? .45 : 1; cx.save(); cx.translate(x, base - jy - (jy ? 0 : bob * 5)); cx.rotate((G.lane - G.x) * .22 + (G.over === 'lost' ? .5 : 0)); if (sl) cx.scale(1.12, .52); if (beat && !sl && !jy) cx.scale(-1, 1); cx.drawImage(im, -wd / 2, -ht, wd, ht); cx.restore(); cx.globalAlpha = 1; }]);
  L.sort((a, b) => b[0] - a[0]).forEach(x => x[1]()); cx.restore();
  // how close you are, and how many crashes you have left
  q('.cg i').style.width = Math.max(0, Math.min(100, 100 * (1 - (G.gap - 3.2) / (G.L.away - 3.2)))) + '%'; q('.cl').textContent = G.gap <= 3.3 ? 'GRAB THEM' : Math.round(G.gap) + ' m';
  q('.ch').innerHTML = Array.from({ length: G.L.hits }, (_, i) => `<i class="${i < G.L.hits - G.hits ? '' : 'x'}"></i>`).join(''); q('.cr').style.width = Math.min(100, 100 * G.grab / G.L.grab) + '%'; q('.cr').parentNode.style.opacity = G.gap <= 3.3 ? 1 : 0;
  q('.cm').textContent = G.over === 'won' ? 'GOTCHA' : G.over === 'lost' ? 'They got away' : wait > 0 ? 'Swipe sideways to switch lanes. Up to jump. Down to slide.' : G.gap <= 3.3 ? 'Stay right behind them!' : G.bump != null && G.t - G.bump < .8 ? 'OW' : '';
}
let sx = 0, sy = 0, used = true;
const move = k => { if (G && !G.over && wait < .3) act[k](G); };
function bind() {
  const c = document.getElementById('chase'); if (!c) return;
  c.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; used = false; });
  c.addEventListener('pointermove', e => { if (used) return; const dx = e.clientX - sx, dy = e.clientY - sy; if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return; used = true; move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up'); });
  c.addEventListener('pointerup', e => { if (!used) { used = true; move(e.clientX > innerWidth / 2 ? 'right' : 'left'); } }); // a plain tap switches lanes too
  addEventListener('keydown', e => { const k = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }[e.key]; if (G && k) { e.preventDefault(); move(k); } });
}
bind(); Object.assign(root.CHASE, { start, stop, load, now: () => G });
})(typeof window !== 'undefined' ? window : globalThis);
