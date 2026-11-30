// FEEL: things you can take out: a sailboat and a convertible, seen from above at any heading (the plane is drawn 1:1
// like the ground; anything tall rises up the screen), plus the small things a hurricane leaves: plywood on the windows,
// tape on the shop glass, a "closed" card, branches and seaweed, and what the sea gives back. All in world units, into
// the world transform. People aboard are drawn by a callback (head and shoulders, see sim/people.js FEEL drawBust).
import { shade } from './paint.js';

const plane = (o, c, s) => (fx, fy, up = 0) => [o.x + fx * c - fy * s, o.y + fx * s + fy * c - up];
function poly(g, P, pts, up = 0, dx = 0, dy = 0) { g.beginPath(); pts.forEach(([fx, fy], i) => { const [x, y] = P(fx, fy, up); i ? g.lineTo(x + dx, y + dy) : g.moveTo(x + dx, y + dy); }); g.closePath(); }
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };

// ---- the sailboat ----
const HULL = [[22, 0], [17, 4.4], [7, 7.1], [-6, 7.4], [-16, 6.6], [-21, 4.8], [-21.6, 0], [-21, -4.8], [-16, -6.6], [-6, -7.4], [7, -7.1], [17, -4.4]];
const HB = 4.2; // freeboard
// B = { x, y, h, v, side (+1 the boom out to starboard, -1 to port), boom (0..1.4 rad), fill 0..1, luff 0..1, heel 0..1,
//       anchored, hull, deck, sail, trim, crew: [{ p, fx, fy }], wake: [[x, y, t]], bob }
export function drawSailboat(g, B, t, bust) {
  const c = Math.cos(B.h), s = Math.sin(B.h), bob = Math.sin(t * 1.3 + (B.seed || 0)) * .5 + (B.bob || 0), o = { x: B.x, y: B.y + bob }, P = plane(o, c, s), L = B.side || 1;
  g.save();
  // the water round her: a darker shadow, the bow wave and the foam along the waterline
  g.fillStyle = 'rgba(10,32,52,.22)'; poly(g, P, HULL.map(([a, b]) => [a * 1.08, b * 1.25]), -2.4); g.fill();
  const v = Math.min(1, (B.v || 0) / 80);
  if (v > .05) { g.strokeStyle = `rgba(255,255,255,${.35 + v * .45})`; g.lineWidth = .9; for (const k of [-1, 1]) { g.beginPath(); const [x0, y0] = P(21, 0); g.moveTo(x0, y0); const [x1, y1] = P(10, k * (8.5 + v * 3)); const [x2, y2] = P(-2, k * (11 + v * 6)); g.quadraticCurveTo(x1, y1, x2, y2); g.stroke(); } }
  g.strokeStyle = `rgba(255,255,255,${.3 + v * .35})`; g.lineWidth = 1.1; poly(g, P, HULL, -.3); g.stroke();
  // the hull, built up from the waterline: dark below, the boot stripe, the topsides
  for (let k = 0; k <= HB; k += .7) { g.fillStyle = shade(B.hull || '#7a2a2a', .72 + k / HB * .3); poly(g, P, HULL, k); g.fill(); }
  g.strokeStyle = B.trim || '#c9a05a'; g.lineWidth = .7; poly(g, P, HULL, HB - 1.3); g.stroke();
  // the deck, the coaming round the cockpit, the cabin top with its portlights
  g.fillStyle = B.deck || '#e8dcc0'; poly(g, P, HULL, HB); g.fill(); g.strokeStyle = '#fbf6ea'; g.lineWidth = .6; g.stroke();
  g.fillStyle = '#b8895a'; poly(g, P, [[-5, 4.4], [-18, 3.8], [-18.6, 0], [-18, -3.8], [-5, -4.4]], HB); g.fill();
  g.strokeStyle = 'rgba(90,60,40,.45)'; g.lineWidth = .3; for (let k = -3; k <= 3; k += 1.5) { g.beginPath(); const [a1, b1] = P(-5.5, k, HB); const [a2, b2] = P(-18, k * .9, HB); g.moveTo(a1, b1); g.lineTo(a2, b2); g.stroke(); }
  for (let k = 0; k < 2.6; k += .6) { g.fillStyle = shade('#f6efe2', .86 + k * .05); poly(g, P, [[11, 3.4], [-4, 4.6], [-4, -4.6], [11, -3.4]], HB + k); g.fill(); }
  g.fillStyle = '#3a4a5a'; for (const fx of [6, 1.5, -2.5]) for (const k of [-1, 1]) { const [x, y] = P(fx, k * 4.3, HB + 1.2); g.beginPath(); g.ellipse(x, y, .7, .45, 0, 0, 7); g.fill(); }
  // the rig: mast heeled to leeward, the boom swung out, the shrouds
  const heel = (B.heel || 0) * 15, lee = [-s * L, c * L], M = P(3, 0, HB + 2.6), top = [M[0] + lee[0] * heel, M[1] - 56 + lee[1] * heel * .6];
  const at = (k) => [M[0] + (top[0] - M[0]) * k, M[1] + (top[1] - M[1]) * k];
  const ba = B.h + Math.PI - L * (B.boom ?? .5), gk = at(.07), be = [gk[0] + Math.cos(ba) * 21, gk[1] + Math.sin(ba) * 21];
  const cdraw = (front) => { for (const m of B.crew || []) { const [x, y] = P(m.fx, m.fy, HB - .6); if ((y > M[1]) === front) bust?.(m.p, x, y, B.h, m); } };
  cdraw(false);
  g.strokeStyle = 'rgba(70,70,80,.6)'; g.lineWidth = .3; for (const k of [-1, 1]) { const [x, y] = P(3, k * 7, HB); g.beginPath(); g.moveTo(x, y); g.lineTo(top[0], top[1]); g.stroke(); }
  { const [x, y] = P(22, 0, HB); g.beginPath(); g.moveTo(x, y); g.lineTo(...at(.9)); g.stroke(); }
  // the sails: full and quiet, or shaking when she's head to wind
  const fill = B.fill ?? .8, luff = B.luff || 0, fl = luff ? Math.sin(t * 23) * luff * 3 : 0, bulge = (k) => [lee[0] * (fill * 6 * k + fl), lee[1] * (fill * 6 * k + fl) * .7];
  const head = at(.96), jt = P(21, 0, HB + .6), jc = P(1.5, L * (3 + fill * 4.5), HB + 1.4), jh = at(.82);
  const sail = (a, b, cc, col) => { const [bx, by] = bulge(1), mx = (b[0] + cc[0]) / 2 + bx, my = (b[1] + cc[1]) / 2 + by;
    const G2 = g.createLinearGradient(a[0], a[1], cc[0], cc[1]); G2.addColorStop(0, col); G2.addColorStop(1, shade(col, .86)); g.fillStyle = G2;
    g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.quadraticCurveTo(mx, my, cc[0], cc[1]); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(120,110,100,.25)'; g.lineWidth = .3; for (const k of [.3, .55, .78]) { const p1 = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], p2 = [cc[0] + (b[0] - cc[0]) * k + bx * (1 - k) * .8, cc[1] + (b[1] - cc[1]) * k + by * (1 - k) * .8]; g.beginPath(); g.moveTo(...p1); g.lineTo(...p2); g.stroke(); } };
  const jibFirst = jt[1] < M[1];
  if (B.furled) { const bb = [gk[0] + Math.cos(B.h + Math.PI) * 21, gk[1] + Math.sin(B.h + Math.PI) * 21]; g.strokeStyle = '#8a6a48'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(...gk); g.lineTo(...bb); g.stroke();
    g.strokeStyle = B.cover || '#1f4a6a'; g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(gk[0], gk[1] - 1); g.lineTo(bb[0] * .85 + gk[0] * .15, bb[1] * .85 + gk[1] * .15 - 1); g.stroke(); g.lineCap = 'butt'; // the sail furled under its cover
    g.strokeStyle = '#d8d0c2'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(...M); g.lineTo(...top); g.stroke(); cdraw(true); g.restore(); return { lamp: P(-20, 0, HB + 5), top }; }
  if (jibFirst) sail(jt, jh, jc, shade(B.sail || '#fbf5e8', .97));
  sail(gk, head, be, B.sail || '#fbf5e8');
  g.strokeStyle = '#8a6a48'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(...gk); g.lineTo(...be); g.stroke(); // the boom
  g.strokeStyle = '#d8d0c2'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(...M); g.lineTo(...top); g.stroke(); // the mast
  if (!jibFirst) sail(jt, jh, jc, shade(B.sail || '#fbf5e8', .97));
  // a burgee at the masthead, streaming downwind
  const wd = B.windTo ?? 0, wv = [Math.cos(wd), Math.sin(wd) * .6]; g.fillStyle = B.burgee || '#c8283a'; g.beginPath(); g.moveTo(top[0], top[1] - 1); g.lineTo(top[0] + wv[0] * 5 + Math.sin(t * 9) * .4, top[1] - 1 + wv[1] * 5); g.lineTo(top[0], top[1] + 1); g.fill();
  if (B.anchored) { const [x, y] = P(22, 0, HB); g.strokeStyle = 'rgba(60,50,40,.55)'; g.lineWidth = .5; g.setLineDash([1, 1]); g.beginPath(); g.moveTo(x, y); const [x2, y2] = P(31, 0, -1); g.lineTo(x2, y2); g.stroke(); g.setLineDash([]); }
  cdraw(true);
  g.restore();
  return { lamp: P(-20, 0, HB + 5), top };
}
// the wake: the stern's recent track, spreading and fading
export function drawWake(g, pts, now) {
  g.save(); g.lineCap = 'round';
  for (let i = 1; i < pts.length; i++) { const [x0, y0, t0, h0] = pts[i - 1], [x1, y1, t1] = pts[i], age = (now - t1) / 1000; if (age > 6) continue; const a = (1 - age / 6) * .5, w = 2 + age * 5;
    const nx = -Math.sin(h0), ny = Math.cos(h0);
    g.strokeStyle = `rgba(255,255,255,${a * .8})`; g.lineWidth = .8; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(x0 + nx * w * k, y0 + ny * w * k); g.lineTo(x1 + nx * w * k, y1 + ny * w * k); g.stroke(); }
    g.strokeStyle = `rgba(230,246,250,${a * .35})`; g.lineWidth = w * .9; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); void t0; }
  g.restore();
}
// a race mark: an orange inflatable buoy with a flag, bobbing
export function drawMark(g, x, y, t, col = '#f08a2a', label) {
  const b = Math.sin(t * 1.6 + x) * .8; g.save(); g.fillStyle = 'rgba(10,30,50,.25)'; g.beginPath(); g.ellipse(x, y + 1, 6, 2.2, 0, 0, 7); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = .7; g.beginPath(); g.ellipse(x, y + b * .2, 5.5 + Math.sin(t * 2) * .5, 2, 0, 0, 7); g.stroke();
  const G2 = g.createLinearGradient(x - 4, 0, x + 4, 0); G2.addColorStop(0, shade(col, 1.15)); G2.addColorStop(1, shade(col, .75)); g.fillStyle = G2;
  g.beginPath(); g.moveTo(x - 4, y + b); g.quadraticCurveTo(x - 4.4, y - 9 + b, x, y - 11 + b); g.quadraticCurveTo(x + 4.4, y - 9 + b, x + 4, y + b); g.closePath(); g.fill();
  g.strokeStyle = '#3a3030'; g.lineWidth = .4; g.beginPath(); g.moveTo(x, y - 11 + b); g.lineTo(x, y - 19 + b); g.stroke(); g.fillStyle = label ? '#fbf5e8' : '#c8283a'; g.fillRect(x, y - 19 + b, 4.5, 3);
  g.restore();
}

// ---- the convertible ----
const BODY = [[24.5, -9], [26, -6], [26.6, 0], [26, 6], [24.5, 9], [16, 10.8], [-8, 11], [-21, 10.7], [-25.4, 8.6], [-26.2, 0], [-25.4, -8.6], [-21, -10.7], [-8, -11], [16, -10.8]];
const CH = 8.4;
// DRIVE: every car in the world is drawn at one scale (yours, the traffic, the parked ones in props.js): people here are
// drawn larger than life against the roads (a 1.7 m figure stands ~38 units; a two-lane road is 2 tiles, 32 units), so a
// car is sized to the road, not to the figure: two pass on a two-lane road, one fits a drive or a bridge with room to spare.
// CAR_LEN, CAR_WID: the body (bumper to bumper, side to side; ~37 x 15.4 units): what traffic keeps clear of.
// DRIVE (fixes): .5, not .7: at .7 a car (15.4 wide, its body rising 6 up the screen) filled a whole lane, so two passing
// were drawn into each other. Now a car is 26.5 x 11, its body ~4 high: in its lane (kept 8.5 right of the line) it clears
// the centre line by 3 and the kerb by 2, and two passing on a two-lane road never touch, even as drawn.
export const CAR_SCALE = .5, CAR_LEN = 53 * CAR_SCALE, CAR_WID = 22 * CAR_SCALE;
// a car at the shared scale, anchored on its centre (the plan of drawConvertible); people aboard a little larger than the
// car's own scale so a face still reads. Returns the lamps in world units (for the headlights' glow).
export function drawCar(g, C, t, bust, k = CAR_SCALE) {
  g.save(); g.translate(C.x, C.y); g.scale(k, k); g.translate(-C.x, -C.y);
  const L = drawConvertible(g, C, t, bust && ((p, x, y, h, m) => { g.save(); g.translate(x, y); g.scale(1.3, 1.3); bust(p, 0, 0, h, m); g.restore(); }));
  g.restore(); const W = ([x, y]) => [C.x + (x - C.x) * k, C.y + (y - C.y) * k];
  return { head: W(L.head), tail: W(L.tail), front: L.front };
}
// C = { x, y, h, color, top 0..1 (the hood up), crew: [{ p, fx, fy }], brake, night, signal -1|0|1 (blinking), wipers, alpha }
export function drawConvertible(g, C, t, bust) {
  const c = Math.cos(C.h), s = Math.sin(C.h), P = plane({ x: C.x, y: C.y }, c, s), col = C.color || '#b8282e', light = parseInt(col.slice(1, 3), 16) + parseInt(col.slice(3, 5), 16) > 380;
  const leather = light ? '#a8323e' : '#efe2c8', v = C.v || 0, shake = v > 5 ? Math.sin(t * 31) * .12 : 0;
  g.save(); g.translate(0, shake); if (C.alpha != null && C.alpha < 1) g.globalAlpha *= Math.max(0, C.alpha);
  g.fillStyle = 'rgba(36,22,36,.3)'; poly(g, P, BODY, 0, 2.5, 3); g.fill();
  // tyres
  g.fillStyle = '#1a1618'; for (const [fx, fy] of [[16, -10.4], [16, 10.4], [-16.5, -10.4], [-16.5, 10.4]]) { poly(g, P, [[fx + 4.6, fy - 2], [fx + 4.6, fy + 2], [fx - 4.6, fy + 2], [fx - 4.6, fy - 2]], 0); g.fill(); }
  // the body, built up; chrome along the sides; the deck
  for (let k = 1.8; k <= CH; k += .8) { g.fillStyle = shade(col, .62 + (k - 1.8) / CH * .4); poly(g, P, BODY, k); g.fill(); }
  g.strokeStyle = 'rgba(245,245,240,.85)'; g.lineWidth = .55; poly(g, P, BODY, CH - 3.2); g.stroke();
  g.strokeStyle = '#e6e6e2'; g.lineWidth = 1.5; for (const side of [1, -1]) { g.beginPath(); const pts = side > 0 ? [[24.5, -9], [26, -6], [26.6, 0], [26, 6], [24.5, 9]] : [[-25.4, 8.6], [-26.2, 0], [-25.4, -8.6]]; pts.forEach(([a, b], i) => { const [x, y] = P(a, b, 3.4); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); } // bumpers
  const G2 = g.createLinearGradient(...P(26, 0, CH), ...P(-26, 0, CH)); G2.addColorStop(0, shade(col, 1.08)); G2.addColorStop(.5, shade(col, 1.18)); G2.addColorStop(1, shade(col, 1.02)); g.fillStyle = G2; poly(g, P, BODY, CH); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = .4; g.beginPath(); { const [x, y] = P(24, 0, CH); g.moveTo(x, y); const [x2, y2] = P(9, 0, CH); g.lineTo(x2, y2); } g.stroke(); // the crease down the hood
  // lamps
  g.fillStyle = C.night ? '#fff6d8' : '#f4f0e4'; for (const k of [-1, 1]) { const [x, y] = P(25.4, k * 6.6, CH - 2.6); g.beginPath(); g.arc(x, y, 1.5, 0, 7); g.fill(); }
  g.fillStyle = C.brake ? '#ff3a30' : '#a8202a'; for (const k of [-1, 1]) { const [x, y] = P(-25.8, k * 7.6, CH - 2.4); g.beginPath(); g.arc(x, y, C.brake ? 1.5 : 1.15, 0, 7); g.fill(); }
  if (C.signal && (t * 1.6) % 1 < .5) { g.fillStyle = '#ffb030'; for (const fx of [24.6, -25.2]) { const [x, y] = P(fx, C.signal * 9.4, CH - 2.4); g.beginPath(); g.arc(x, y, 1.2, 0, 7); g.fill(); } } // DRIVE: the indicator, front and back
  // DRIVE (fixes): everyone else's car is a hardtop, a saloon or a wood-sided station wagon (C.style): only the convertibles
  // that belong to people (yours, a friend's) are open, so nothing parked or passing looks like your car
  if (C.style === 'saloon' || C.style === 'wagon') { hardtop(g, P, C, col, c, s); g.restore(); return { head: P(27, 0, CH - 2.6), tail: P(-26, 0, CH - 2.4), front: [c, s] }; }
  // the cockpit: leather, the seat backs, the wheel
  g.fillStyle = shade(leather, .8); poly(g, P, [[6, -8.6], [6, 8.6], [-16, 8.9], [-17, 0], [-16, -8.9]], CH); g.fill();
  for (const fx of [-3.5, -14.5]) for (let k = 0; k < 3.2; k += .8) { g.fillStyle = shade(leather, .9 + k * .05); poly(g, P, [[fx + 1.3, -8.2], [fx + 1.3, 8.2], [fx - 1.3, 8.2], [fx - 1.3, -8.2]], CH + k); g.fill(); }
  { const [x, y] = P(3, -4.6, CH + 3); g.strokeStyle = '#2a2224'; g.lineWidth = .7; g.beginPath(); g.ellipse(x, y, 2.4, 1.3, C.h, 0, 7); g.stroke(); }
  const W1 = P(7.5, -9.6, CH), W2 = P(7.5, 9.6, CH), wy = (W1[1] + W2[1]) / 2;
  const windshield = () => { g.fillStyle = 'rgba(206,232,248,.32)'; g.beginPath(); g.moveTo(...W1); g.lineTo(W2[0], W2[1]); g.lineTo(W2[0] - c * 2, W2[1] - 7.5); g.lineTo(W1[0] - c * 2, W1[1] - 7.5); g.closePath(); g.fill();
    g.strokeStyle = '#ecece8'; g.lineWidth = .7; g.stroke(); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = .4; g.beginPath(); g.moveTo(W1[0] - c, W1[1] - 2); g.lineTo(W1[0] + (W2[0] - W1[0]) * .3 - c * 2, W1[1] + (W2[1] - W1[1]) * .3 - 6); g.stroke(); };
  const crew = (front) => { for (const m of C.crew || []) { const [x, y] = P(m.fx, m.fy, CH - 1.2); if ((y > wy) === front) bust?.(m.p, x, y, C.h, m); } };
  if (wy < C.y) windshield(); crew(false); crew(true); if (wy >= C.y) windshield();
  // the hood up, in the rain
  if ((C.top || 0) > .02) { const k = C.top, Hh = 9 * k; g.fillStyle = '#2e2a2c'; for (let u = 0; u <= Hh; u += 1) { g.fillStyle = shade('#3a3436', .8 + u / 30); poly(g, P, [[5, -8.8], [5, 8.8], [-15.5, 9], [-16.5, 0], [-15.5, -9]], CH + u); g.fill(); }
    g.fillStyle = 'rgba(160,190,210,.4)'; poly(g, P, [[-12, -5], [-12, 5], [-15, 5], [-15, -5]], CH + Hh); g.fill(); }
  if (C.wipers) { const a = Math.sin(t * 4.2) * .9; g.strokeStyle = 'rgba(30,30,34,.8)'; g.lineWidth = .6; for (const k of [-1, 1]) { const [x0, y0] = P(7.8, k * 6 - 3, CH + .5), [x1, y1] = P(7.8 + Math.sin(a) * 1.5, k * 6 - 3 + Math.cos(a) * 7, CH + 3.5); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); } } // DRIVE: wipers in the rain
  g.restore();
  return { head: P(27, 0, CH - 2.6), tail: P(-26, 0, CH - 2.4), front: [c, s] };
}

// DRIVE (fixes 2): headlights at night: a soft cone from the lamps along the way it faces (lamps = what drawCar returned:
// head, front), with the two lamp glows; a = how strong (night x fade). For every car (yours lights the road the same way)
export function drawBeam(g, L, a, len = 90, spread = 28, one = false) { if (!L || a <= .01) return; const [hx, hy] = L.head, [fx, fy] = L.front, nx = -fy, ny = fx;
  g.save(); g.globalCompositeOperation = 'lighter'; const G2 = g.createLinearGradient(hx, hy, hx + fx * len, hy + fy * len); G2.addColorStop(0, `rgba(255,240,200,${.2 * a})`); G2.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = G2;
  g.beginPath(); g.moveTo(hx + nx * 4, hy + ny * 4); g.lineTo(hx + fx * len + nx * spread, hy + fy * len + ny * spread); g.lineTo(hx + fx * len - nx * spread, hy + fy * len - ny * spread); g.lineTo(hx - nx * 4, hy - ny * 4); g.closePath(); g.fill();
  for (const k of one ? [0] : [-1, 1]) { const x = hx + nx * 3.3 * k, y = hy + ny * 3.3 * k, R = g.createRadialGradient(x, y, 0, x, y, 4); R.addColorStop(0, `rgba(255,246,215,${.55 * a})`); R.addColorStop(1, 'rgba(255,246,215,0)'); g.fillStyle = R; g.fillRect(x - 4, y - 4, 8, 8); }
  g.restore(); }
// a closed car: the glass house (windscreen, side windows, the back window) rising off the deck to a roof in the body's
// colour (a wagon's long roof and its varnished wood sides); people inside are only a shape behind the glass
function hardtop(g, P, C, col, c, s) {
  const wagon = C.style === 'wagon', RH = 6.2, lerp = (A, B, k) => A.map(([x, y], i) => [x + (B[i][0] - x) * k, y + (B[i][1] - y) * k]);
  if (wagon) { g.strokeStyle = '#8a5a32'; g.lineWidth = 2.2; for (const k of [-1, 1]) { g.beginPath(); for (const [i, fx] of [18, 4, -10, -23].entries()) { const [x, y] = P(fx, k * 10.6, CH - 2.2); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
    g.strokeStyle = 'rgba(240,220,180,.7)'; g.lineWidth = .4; for (const k of [-1, 1]) { g.beginPath(); for (const [i, fx] of [18, -23].entries()) { const [x, y] = P(fx, k * 10.9, CH - 1); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } }
  const base = wagon ? [[10, -9.6], [10, 9.6], [-23.5, 9.8], [-23.5, -9.8]] : [[10, -9.6], [10, 9.6], [-14.5, 9.8], [-14.5, -9.8]];
  const top = wagon ? [[3, -8.2], [3, 8.2], [-22.5, 8.6], [-22.5, -8.6]] : [[3, -8.2], [3, 8.2], [-9.5, 8.4], [-9.5, -8.4]];
  for (let u = 0; u <= RH; u += .7) { const k = u / RH; g.fillStyle = `rgba(${44 + k * 30 | 0},${62 + k * 34 | 0},${78 + k * 40 | 0},.94)`; poly(g, P, lerp(base, top, k), CH + u); g.fill(); }
  // the pillars, in the body colour, and a sky glint across the windscreen
  g.strokeStyle = shade(col, .9); g.lineWidth = .8; for (const i of wagon ? [0, 1, 2, 3] : [0, 1, 2, 3]) { const [bx, by] = base[i], [tx, ty] = top[i], A = P(bx, by, CH), B = P(tx, ty, CH + RH); g.beginPath(); g.moveTo(...A); g.lineTo(...B); g.stroke(); }
  g.strokeStyle = 'rgba(235,245,255,.45)'; g.lineWidth = .5; { const A = P(8, -6, CH + 1.4), B = P(4.4, 3, CH + RH - 1); g.beginPath(); g.moveTo(...A); g.lineTo(...B); g.stroke(); }
  // the roof
  const R = top.map(([x, y]) => [x - .3, y * .97]), RG = g.createLinearGradient(...P(3, 0, CH + RH), ...P(-22, 0, CH + RH)); RG.addColorStop(0, shade(col, 1.12)); RG.addColorStop(1, shade(col, .98)); g.fillStyle = RG; poly(g, P, R, CH + RH); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = .5; poly(g, P, R, CH + RH); g.stroke();
  if (wagon) { g.strokeStyle = 'rgba(200,200,196,.85)'; g.lineWidth = .5; for (const k of [-1, 1]) { const A = P(1, k * 6, CH + RH + .3), B = P(-20.5, k * 6.3, CH + RH + .3); g.beginPath(); g.moveTo(...A); g.lineTo(...B); g.stroke(); } } // the roof rails
  if (C.wipers) { const a = Math.sin(t0() * 4.2) * .9; g.strokeStyle = 'rgba(30,30,34,.8)'; g.lineWidth = .6; for (const k of [-1, 1]) { const [x0, y0] = P(9.6, k * 5 - 2, CH + .6), [x1, y1] = P(9.6 - Math.abs(Math.sin(a)) * 3, k * 5 - 2 + Math.cos(a) * 5, CH + 2.4); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); } }
  void c; void s;
}
const t0 = () => performance.now() / 1000;

// ---- hurricane: plywood, tape, the closed card, what's blown down, what the sea gives back ----
export function drawBoards(g, x, y, w, h, seed) { // a sheet of plywood screwed over a window
  g.save(); const a = ((seed * 9301 + 49297) % 233280) / 233280 - .5;
  g.translate(x + w / 2, y + h / 2); g.rotate(a * .05); g.fillStyle = '#c9a774'; g.fillRect(-w / 2 - 1, -h / 2 - 1, w + 2, h + 2);
  g.fillStyle = 'rgba(120,84,50,.35)'; for (let k = 0; k < 3; k++) g.fillRect(-w / 2 - 1, -h / 2 - 1 + (h + 2) * (k + .5) / 3, w + 2, .3);
  g.fillStyle = 'rgba(70,50,30,.6)'; for (const [px, py] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.fillRect(px * (w / 2 - .4) - .3, py * (h / 2 - .4) - .3, .6, .6);
  if (seed % 3 === 0 && w > 6) { g.fillStyle = 'rgba(60,40,40,.7)'; g.font = '2.6px Georgia'; g.textAlign = 'center'; g.fillText(['GO AWAY', 'STAY SAFE', '♥'][seed % 9 % 3], 0, 1); }
  g.restore();
}
export function drawTape(g, x, y, w, h) { g.save(); g.strokeStyle = 'rgba(236,226,196,.9)'; g.lineWidth = .9; g.beginPath(); g.moveTo(x + .6, y + .6); g.lineTo(x + w - .6, y + h - .6); g.moveTo(x + w - .6, y + .6); g.lineTo(x + .6, y + h - .6); g.stroke(); g.restore(); }
export function drawClosed(g, x, y, text = 'CLOSED') { g.save(); g.fillStyle = '#fbf5e8'; g.fillRect(x - 5, y - 3, 10, 5); g.strokeStyle = '#3a2a2a'; g.lineWidth = .25; g.strokeRect(x - 5, y - 3, 10, 5);
  g.fillStyle = '#a8283a'; g.font = '600 2.2px Georgia'; g.textAlign = 'center'; g.fillText(text, x, y + .6); g.restore(); }
export function drawDebris(g, kind, x, y, a, s = 1) {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s);
  if (kind === 'branch') { g.strokeStyle = '#5a4030'; g.lineCap = 'round'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-12, 0); g.lineTo(10, -1); g.stroke(); g.lineWidth = .8; g.beginPath(); g.moveTo(-2, -.5); g.lineTo(4, -5); g.moveTo(3, -1); g.lineTo(8, 3); g.moveTo(-6, 0); g.lineTo(-9, 4); g.stroke();
    g.fillStyle = 'rgba(70,110,50,.85)'; for (const [lx, ly] of [[4, -5], [8, 3], [-9, 4], [10, -1], [6, -3], [-3, 2]]) { g.beginPath(); g.ellipse(lx, ly, 2.2, 1.3, lx, 0, 7); g.fill(); } }
  else if (kind === 'shingles') { for (let k = 0; k < 4; k++) { g.fillStyle = ['#8a7a6a', '#7a6a5c', '#9a8a78'][k % 3]; g.save(); g.rotate(k * 1.3); g.fillRect(k * 2 - 3, -1.5 + k, 4, 2.6); g.restore(); } }
  else if (kind === 'seaweed') { g.strokeStyle = 'rgba(70,80,40,.85)'; g.lineWidth = 1.2; g.lineCap = 'round'; g.beginPath(); for (let k = -10; k <= 10; k += 2) g.lineTo(k, Math.sin(k * .7) * 1.4); g.stroke(); g.strokeStyle = 'rgba(110,90,40,.7)'; g.lineWidth = .7; g.beginPath(); for (let k = -8; k <= 9; k += 2) g.lineTo(k, Math.cos(k * .9) * 1.6 + 1.5); g.stroke(); }
  else if (kind === 'trap') { g.fillStyle = 'rgba(30,20,20,.2)'; g.fillRect(-5, 1, 11, 2); g.fillStyle = '#6a7a5a'; g.fillRect(-5, -5, 10, 6); g.strokeStyle = 'rgba(30,40,30,.6)'; g.lineWidth = .3; for (let k = -4; k < 5; k += 1.5) { g.beginPath(); g.moveTo(k, -5); g.lineTo(k, 1); g.stroke(); } g.fillStyle = '#c8283a'; g.beginPath(); g.ellipse(7, 0, 1.5, 2.2, .5, 0, 7); g.fill(); }
  else if (kind === 'bin') { g.fillStyle = 'rgba(30,20,20,.2)'; g.beginPath(); g.ellipse(0, 1, 7, 2, 0, 0, 7); g.fill(); g.fillStyle = '#7a8088'; g.fillRect(-6, -3, 11, 5); g.fillStyle = '#5a6068'; g.beginPath(); g.ellipse(5, -.5, 1.4, 2.5, 0, 0, 7); g.fill(); g.fillStyle = '#e8e0d0'; g.fillRect(6, 1, 3, 2); g.fillStyle = '#c8b890'; g.fillRect(8, -2, 2.4, 1.6); }
  g.restore();
}
export function drawTreasure(g, kind, x, y, t) {
  g.save(); g.translate(x, y); g.fillStyle = 'rgba(40,30,30,.18)'; g.beginPath(); g.ellipse(0, .8, 4, 1.2, 0, 0, 7); g.fill();
  if (kind === 'float') { g.fillStyle = 'rgba(90,170,120,.9)'; g.beginPath(); g.arc(0, -2.5, 3, 0, 7); g.fill(); g.strokeStyle = 'rgba(120,90,60,.8)'; g.lineWidth = .35; for (const k of [-1.5, 0, 1.5]) { g.beginPath(); g.moveTo(k, -5.4); g.lineTo(k * 1.2, .3); g.stroke(); } g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(-1.4, -4, .9, .9); }
  else if (kind === 'bottle') { g.rotate(.5); g.fillStyle = 'rgba(80,140,100,.85)'; g.fillRect(-1.3, -6, 2.6, 6); g.fillRect(-.6, -8, 1.2, 2); g.fillStyle = '#d8c8a0'; g.fillRect(-.9, -4.5, 1.8, 2.6); g.fillStyle = '#8a6a48'; g.fillRect(-.6, -8.6, 1.2, .8); }
  else if (kind === 'seaglass') { for (const [dx, dy, c] of [[-1.5, 0, '#4a7ad8'], [1, -.8, '#5ab08a'], [.2, 1, '#c88a3a'], [2, .6, '#d83a4a']]) { g.fillStyle = c; g.globalAlpha = .85; g.beginPath(); g.ellipse(dx, dy - .5, 1.1, .8, dx, 0, 7); g.fill(); } }
  else if (kind === 'compass') { g.fillStyle = '#b8903a'; g.beginPath(); g.arc(0, -1, 2.6, 0, 7); g.fill(); g.fillStyle = '#e8e0c8'; g.beginPath(); g.arc(0, -1, 1.8, 0, 7); g.fill(); g.strokeStyle = '#a8283a'; g.lineWidth = .4; g.beginPath(); g.moveTo(-1.2, -1.6); g.lineTo(1.2, -.4); g.stroke(); }
  else if (kind === 'lantern') { g.fillStyle = '#9a6a3a'; g.fillRect(-2, -6, 4, 6); g.fillStyle = 'rgba(240,230,190,.7)'; g.fillRect(-1.4, -5, 2.8, 4); g.strokeStyle = '#9a6a3a'; g.lineWidth = .4; g.beginPath(); g.arc(0, -6.5, 1.3, Math.PI, 0); g.stroke(); }
  else if (kind === 'whelk') { g.fillStyle = '#e8c8a8'; g.beginPath(); g.moveTo(-3, 0); g.quadraticCurveTo(0, -5, 3.5, -1.5); g.quadraticCurveTo(1, 1, -3, 0); g.fill(); g.fillStyle = '#f4a888'; g.beginPath(); g.ellipse(.8, -1.2, 1.3, .8, -.4, 0, 7); g.fill(); }
  else if (kind === 'buoy') { g.rotate(1.2); g.fillStyle = '#c8283a'; g.beginPath(); g.ellipse(0, -2, 1.8, 3.6, 0, 0, 7); g.fill(); g.fillStyle = '#f4f0e6'; g.fillRect(-1.8, -2.6, 3.6, 1.4); g.fillStyle = '#6a4a30'; g.fillRect(-.3, -8, .6, 3); }
  else if (kind === 'driftheart') { g.fillStyle = '#b8b0a4'; g.beginPath(); g.moveTo(0, 1); g.bezierCurveTo(-4, -2, -2.4, -5.2, 0, -3); g.bezierCurveTo(2.4, -5.2, 4, -2, 0, 1); g.fill(); }
  const tw = Math.max(0, Math.sin(t * 2.2 + x * .1)); if (tw > .6) { g.fillStyle = `rgba(255,255,240,${(tw - .6) * 2.4})`; const r = 2.5 * tw; g.fillRect(-r, -3.2, r * 2, .4); g.fillRect(-.2, -3 - r, .4, r * 2); }
  g.restore();
}
// big surf on a wild day: long lines of breaking white, running up the sand and sliding back
export function drawBreakers(g, shore, x0, x1, t, k, n) {
  g.save(); g.lineCap = 'round';
  for (let i = 0; i < n; i++) { const ph = (t * .16 + i / n) % 1, xa = x0 + (x1 - x0) * ((i * .618) % 1), w = 60 + (i % 3) * 30;
    const y = (shore(xa) ?? 0) + (1 - ph) * 46 * k + 3, a = Math.sin(ph * Math.PI) * .75;
    g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = 1.4 + k * 1.6; g.beginPath(); for (let x = xa - w / 2; x <= xa + w / 2; x += 6) { const yy = y + Math.sin(x * .07 + t) * 1.6; x === xa - w / 2 ? g.moveTo(x, yy) : g.lineTo(x, yy); } g.stroke();
    g.fillStyle = `rgba(240,250,252,${a * .3})`; g.fillRect(xa - w / 2, y, w, 4 + k * 3); }
  g.restore();
}
export { rgba };
