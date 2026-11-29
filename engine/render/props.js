// Outdoor props: everything that stands on the ground outside. Each prop is painted once into a
// cached sprite (per season) and drawn depth-sorted with the people. Anchor (0,0) = base centre.
// Light comes from the upper left; shadows fall to the lower right.
import { hash, shade, mix, rgba, clamp } from '../core/util.js';
import { rrect, ell, fillEll, shadow, radial, vgradFill, hgradFill, speckle, LOOK } from './paint.js';
import { OUTDOOR_PROPS } from './props-outdoor.js';
import { CAR_SCALE } from './vehicles.js'; // DRIVE: one scale for every car in the world
import { DAY_PROPS } from './days.js'; // DAYS: a kayak rack, paddleboards, the first tee, a putting green, a mounting block
import { NATURE_PROPS } from './props-nature.js'; // NATURE

const LEAF = {
  spring: ['#5f9e3e', '#7cbb4e', '#9ad064', '#c4e488'], summer: ['#3f7f34', '#55973d', '#6fae47', '#94c75c'],
  autumn: ['#b8562a', '#d9822f', '#e8b04a', '#9a3f24'], winter: null,
};

// ---- trees ----
// ==== LOOK ==== foliage with depth: a dark, cool core; clumps of leaves layered back to front, each one shaded (a lit
// cap on the sun's side, its own shade beneath where it sits on the clump below), made of leaves rather than one smooth
// disc (a scatter of small leaf shapes, lighter on top, darker underneath); warm light caught at the upper-left rim,
// a few gaps into the dark inside, and glints
function canopy(g, cx, cy, rx, ry, cols, seed, n = 26) {
  if (!LOOK.on || LOOK.off('foliage')) return canopy0(g, cx, cy, rx, ry, cols, seed, n);
  const dark = shade(cols[0], .6), small = rx < 10, leaf = Math.max(.6, rx * .048);
  // the mass: lobed, dark and cool underneath
  g.fillStyle = dark; blob(g, cx + 1.2, cy + 1.5, rx, ry, 16, k => .93 + hash(k, seed, 31) * .12); g.fill();
  // clumps, back (low, dark) to front (high, lit): each a cluster of leaves, lighter where it faces the sun
  const C = []; for (let i = 0; i < n; i++) { const a = hash(i, seed, 1) * Math.PI * 2, d = Math.sqrt(hash(i, seed, 2)), x = cx + Math.cos(a) * rx * d * .76, y = cy + Math.sin(a) * ry * d * .76, r = (rx * .29) * (.7 + hash(i, seed, 3) * .6);
    C.push([x, y, r, clamp(.5 - (x - cx) / rx * .45 - (y - cy) / ry * .45, 0, 1), i]); }
  C.sort((a, b) => a[3] - b[3]);
  const lo = shade(cols[0], .8);
  for (const [x, y, r, lit, i] of C) {
    fillEll(g, x + r * .18, y + r * .26, r * .98, r * .86, rgba(dark, .45)); // where it sits on the clump below
    g.fillStyle = mix(cols[0], cols[2], lit * .75); blob(g, x, y, r, r * .9, small ? 6 : 9, k => .86 + hash(i, k, seed + 5) * .2); g.fill();
    const m = small ? 5 : 14, D = [[], [], [], []]; // single leaves, gathered by how much light they catch (four fills a clump, not one a leaf)
    for (let k = 0; k < m; k++) { const t = hash(i, k, seed + 9) * Math.PI * 2, dd = Math.sqrt(hash(k, i, seed + 11)) * r * .88, lx = x + Math.cos(t) * dd, ly = y + Math.sin(t) * dd * .9;
      const l = clamp(lit * .55 + (-(lx - x) - (ly - y)) / r * .55 + .18, 0, 1); D[Math.min(3, l * 4 | 0)].push([lx, ly, leaf * (1 + hash(k, i, 13) * .7), t]); }
    D.forEach((L, q) => { if (!L.length) return; g.fillStyle = mix(lo, cols[3], (q + .5) / 4); g.beginPath(); for (const [lx, ly, rr, t] of L) { g.moveTo(lx + Math.cos(t) * rr, ly + Math.sin(t) * rr); g.ellipse(lx, ly, rr, leaf * .62, t, 0, Math.PI * 2); } g.fill(); });
  }
  // a few gaps into the dark inside, and glints where the sun catches a leaf
  if (!small) for (let i = 0; i < 5; i++) { const a = hash(i, seed, 21) * 7, d = .3 + hash(i, seed, 22) * .45; fillEll(g, cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d, rx * .04 + .35, ry * .03 + .3, rgba(dark, .85)); }
  for (let i = 0; i < n * 1.4; i++) { const a = hash(i, seed, 7) * 7, d = Math.sqrt(hash(i, seed, 8)), x = cx + Math.cos(a) * rx * d * .85, y = cy + Math.sin(a) * ry * d * .85; if (x - cx + y - cy < rx * .1) { g.fillStyle = rgba(mix(cols[3], '#fffbe0', .35), .75); g.fillRect(x, y, .8, .6); } }
}
// a soft lobed outline (a cloud of leaves): n bumps, smoothed through their midpoints
function blob(g, x, y, rx, ry, n, rad) { const P = []; for (let k = 0; k < n; k++) { const t = k / n * Math.PI * 2, r = rad(k); P.push([x + Math.cos(t) * rx * r, y + Math.sin(t) * ry * r]); }
  g.beginPath(); const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], s0 = m(P[n - 1], P[0]); g.moveTo(s0[0], s0[1]);
  for (let k = 0; k < n; k++) { const q = m(P[k], P[(k + 1) % n]); g.quadraticCurveTo(P[k][0], P[k][1], q[0], q[1]); } g.closePath(); }
function canopy0(g, cx, cy, rx, ry, cols, seed, n = 26) {
  // dark mass, then clumps lit from the upper left, then glints
  fillEll(g, cx + 2, cy + 2, rx, ry, shade(cols[0], .78));
  for (let i = 0; i < n; i++) {
    const a = hash(i, seed, 1) * Math.PI * 2, d = Math.sqrt(hash(i, seed, 2)), x = cx + Math.cos(a) * rx * d * .78, y = cy + Math.sin(a) * ry * d * .78, r = (rx * .28) * (.7 + hash(i, seed, 3) * .6);
    const lit = clamp(.5 - (x - cx) / rx * .45 - (y - cy) / ry * .45, 0, 1);
    fillEll(g, x, y, r, r * .9, mix(cols[0], cols[2], lit));
    fillEll(g, x - r * .25, y - r * .3, r * .55, r * .45, mix(cols[1], cols[3], lit * .9));
  }
  for (let i = 0; i < n * 1.6; i++) { const a = hash(i, seed, 7) * 7, d = Math.sqrt(hash(i, seed, 8)), x = cx + Math.cos(a) * rx * d * .85, y = cy + Math.sin(a) * ry * d * .85; if (x - cx + y - cy < rx * .2) { g.fillStyle = rgba(cols[3], .7); g.fillRect(x, y, 1, 1); } }
}
function trunk(g, h, w, c = '#6b5240') {
  g.fillStyle = hgradFill(g, -w, w, shade(c, 1.15), shade(c, .7)); g.beginPath(); g.moveTo(-w, 0); g.quadraticCurveTo(-w * .6, -h * .5, -w * .55, -h); g.lineTo(w * .55, -h); g.quadraticCurveTo(w * .6, -h * .5, w, 0); g.closePath(); g.fill();
  g.fillStyle = shade(c, .85); g.beginPath(); g.moveTo(-w - 1.5, 0); g.lineTo(-w + 1, -2); g.lineTo(-w + 1, 0); g.fill(); g.beginPath(); g.moveTo(w + 1.5, 0); g.lineTo(w - 1, -2); g.lineTo(w - 1, 0); g.fill();
}
function bareBranches(g, cx, cy, rx, ry, seed, c = '#6f5a4a') {
  g.strokeStyle = c; g.lineCap = 'round';
  const branch = (x, y, a, len, w, d) => { if (d > 4 || len < 2) return; const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); branch(x2, y2, a - .45 + hash(d, len | 0, seed) * .2, len * .72, w * .66, d + 1); branch(x2, y2, a + .4 + hash(len | 0, d, seed) * .2, len * .7, w * .62, d + 1); };
  branch(cx, cy + ry * .6, -Math.PI / 2, ry * .55, 2.4, 0);
}
function snowCap(g, cx, cy, rx, ry, seed) { for (let i = 0; i < 18; i++) { const a = Math.PI + hash(i, seed, 4) * Math.PI, x = cx + Math.cos(a) * rx * .8 * hash(i, seed, 5), y = cy + Math.sin(a) * ry * .7; fillEll(g, x, y, 3 + hash(i, seed, 6) * 3, 1.6, 'rgba(250,252,255,.92)'); } }

const TREES = {
  elm: { rx: 30, ry: 25, h: 34, tw: 3.4 }, oak: { rx: 26, ry: 22, h: 26, tw: 3.6 }, maple: { rx: 22, ry: 20, h: 26, tw: 2.8, autumn: ['#a32a22', '#d0402c', '#e8743a', '#f2a24c'] },
  apple: { rx: 14, ry: 12, h: 14, tw: 2.2, blossom: true }, cherry: { rx: 15, ry: 12, h: 16, tw: 2.2, blossom: true },
  willow: { rx: 26, ry: 22, h: 26, tw: 3.2, willow: true }, pine: { rx: 14, ry: 26, h: 10, tw: 2.2, pine: true }, black_pine: { rx: 18, ry: 13, h: 22, tw: 2.4, windswept: true },
};
function drawTree(g, o, se) {
  const T = TREES[o.kind] || TREES.elm, s = o.scale || 1, rx = T.rx * s, ry = T.ry * s, h = T.h * s, seed = o.seed || 1;
  shadow(g, rx * .35, 2, rx * 1.05, ry * .42, .3);
  if (T.pine) {
    trunk(g, h + 6, T.tw);
    const cols = se === 'winter' ? ['#2c4a3a', '#3a5e48', '#4d7258', '#6a8c70'] : ['#22493a', '#2f5e46', '#3f7553', '#5e9168'];
    for (let k = 0; k < 5; k++) { const y = -h - k * ry * .32, w = rx * (1 - k * .17); g.fillStyle = mix(cols[0], cols[2], .3 + k * .1); g.beginPath(); g.moveTo(-w, y); g.quadraticCurveTo(0, y - ry * .55, w, y); g.quadraticCurveTo(0, y + 3, -w, y); g.fill(); g.fillStyle = rgba(cols[3], .55); g.beginPath(); g.moveTo(-w * .7, y - 1); g.quadraticCurveTo(-w * .2, y - ry * .4, w * .1, y - 2); g.fill(); }
    if (se === 'winter') snowCap(g, 0, -h - ry * .7, rx, ry * .5, seed);
    return;
  }
  trunk(g, h, T.tw * s);
  const cy = -h - ry * .55;
  if (T.windswept) { // coastal black pine: flat, leaning layers
    const cols = ['#24443a', '#2f5a46', '#3e7055', '#5f8f6c'];
    [[-6, cy + 6, 1], [6, cy - 2, .85], [-2, cy - 9, .7]].forEach(([x, y, k], i) => canopy(g, x * s, y, rx * k, ry * .45 * k, cols, seed + i, 12));
    if (se === 'winter') snowCap(g, 0, cy - 6, rx, ry * .4, seed);
    return;
  }
  let cols = LEAF[se];
  if (se === 'autumn' && T.autumn) cols = T.autumn;
  if (o.kind === 'oak' && se === 'autumn') cols = ['#8a5a2a', '#a8702e', '#c79245', '#ddb15a'];
  if (!cols) { bareBranches(g, 0, cy, rx, ry, seed); snowCap(g, 0, cy - ry * .2, rx * .8, ry * .7, seed); return; }
  if (T.willow) {
    canopy(g, 0, cy, rx, ry * .8, cols, seed, 20);
    g.lineWidth = .9; for (let i = 0; i < 60; i++) { const x = (hash(i, seed, 1) - .5) * rx * 2, y0 = cy + (hash(i, seed, 2) - .5) * ry * .6, L = 10 + hash(i, seed, 3) * 16; g.strokeStyle = rgba(cols[1 + (i % 3)], .85); g.beginPath(); g.moveTo(x, y0); g.quadraticCurveTo(x + 1.5, y0 + L * .6, x + .5, y0 + L); g.stroke(); }
    return;
  }
  canopy(g, 0, cy, rx, ry, cols, seed);
  if (T.blossom && se === 'spring') for (let i = 0, n = o.grow ? Math.round(18 + 92 * Math.sin(Math.PI * Math.min(1, o.grow.k * 1.1))) : 70; i < n; i++) /* BLOOM: buds, then the full blossom mid-week, thinning as the petals fall */ { const a = hash(i, seed, 9) * 7, d = Math.sqrt(hash(i, seed, 10)); g.fillStyle = ['#ffd9e6', '#ffffff', '#f7b7cf'][i % 3]; g.fillRect(Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d, 1.4, 1.4); }
  if (o.kind === 'apple' && (se === 'summer' || se === 'autumn')) for (let i = 0; i < 14; i++) { const a = hash(i, seed, 11) * 7, d = Math.sqrt(hash(i, seed, 12)) * .8; fillEll(g, Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d, 1.3, 1.3, '#d0342c'); }
}

// ---- shrubs and flowers ----
const BLOOM = { blue: ['#5d7fd6', '#7d9ce6', '#a9bff2', '#8d7fd8'], white: ['#f4f2ec', '#ffffff', '#e4e8e2', '#dfe6f0'], pink: ['#e88aa8', '#f2a9c0', '#f7c8d6', '#d97096'], lavender: ['#a68ad6', '#bda4e4', '#d2c2f0', '#9478c8'] };
function drawHydrangea(g, o, se) {
  const s = o.scale || 1, rx = 9 * s, ry = 7 * s, seed = o.seed || 3;
  shadow(g, 3, 1, rx * 1.1, 3.2, .26);
  const leaf = se === 'winter' ? ['#7a6a52', '#8a7a60', '#9a8a70', '#b0a080'] : ['#2f6a34', '#3f7f3c', '#56974a', '#76b25e'];
  canopy(g, 0, -ry, rx, ry * (o.grow?.wilt ? .86 : 1), leaf, seed, 12);
  if (se === 'winter') return;
  if (o.grow && (se === 'summer' || se === 'spring')) { growHydrangea(g, o, se, o.grow, rx, ry, s, seed); return; } // BLOOM: through the week (render/bloom.js)
  const B = se === 'autumn' ? ['#a8786a', '#b88e7c', '#c9a490', '#8e6a62'] : se === 'spring' ? null : BLOOM[o.color || 'blue'];
  if (!B) return;
  for (let i = 0; i < 7; i++) { const a = hash(i, seed, 1) * 7, d = Math.sqrt(hash(i, seed, 2)) * .75, x = Math.cos(a) * rx * d, y = -ry + Math.sin(a) * ry * d - 1.5, r = 3.2 * s;
    fillEll(g, x + .6, y + .6, r, r * .9, shade(B[0], .8)); fillEll(g, x, y, r, r * .9, B[0]);
    for (let k = 0; k < 9; k++) { g.fillStyle = B[1 + (k % 3)]; g.fillRect(x - r * .7 + hash(i, k, 3) * r * 1.3, y - r * .7 + hash(k, i, 4) * r * 1.2, 1.1, 1.1); } }
}
// ==== BLOOM ==== garden plants through the season's week: o.grow = { k: 0 (the first day) .. 1 (the last), wilt } (render/bloom.js)
const BUDS = ['#b8d088', '#cfe0a0', '#e2ecc0', '#a8c47a'];
function growHydrangea(g, o, se, G, rx, ry, s, seed) { // spring: little lime buds swelling; summer: green-white heads that open and turn their colour by the week's end
  const k = G.k, B = BLOOM[o.color || 'blue'], turn = se === 'spring' ? 0 : clamp((k - .12) / .6, 0, 1), n = se === 'spring' ? Math.round(2 + k * 4) : 5 + Math.round(k * 3), size = se === 'spring' ? .32 + k * .3 : .66 + k * .42, drop = G.wilt ? 1.8 : 0;
  for (let i = 0; i < n; i++) { const a = hash(i, seed, 1) * 7, d = Math.sqrt(hash(i, seed, 2)) * .75, x = Math.cos(a) * rx * d, y = -ry + Math.sin(a) * ry * d - 1.5 + drop * (.6 + hash(i, seed, 5) * .4), r = 3.2 * s * size;
    const c = j => { const m = mix(BUDS[j], B[j], turn); return G.wilt ? mix(m, '#d8cfb0', .32) : m; };
    fillEll(g, x + .6, y + .6, r, r * .9, shade(c(0), .8)); fillEll(g, x, y, r, r * (G.wilt ? .78 : .9), c(0));
    for (let j = 0; j < Math.round(4 + 7 * size); j++) { g.fillStyle = c(1 + (j % 3)); g.fillRect(x - r * .7 + hash(i, j, 3) * r * 1.3, y - r * .7 + hash(j, i, 4) * r * 1.2, 1.1, 1.1); } } }
function growRoses(g, o, se, G, B, seed, s, h) { // the climbers reach up the trellis through spring into summer; buds first, then the roses open; hips in autumn
  const k = G.k, up = se === 'spring' ? .25 + k * .45 : se === 'summer' ? .7 + k * .3 : 1, leaf = se === 'autumn' ? ['#5e6a30', '#7a7a38', '#a08a48', '#b89a58'] : ['#2e5e30', '#3d7438', '#518c48', '#6aa65a'];
  const top = o.climb ? Math.max(2, Math.round(5 * up)) : 1; if (o.climb) for (let i = 0; i < top; i++) canopy(g, (hash(i, seed, 1) - .5) * 10, -4 - i * 5, 6, 4, leaf, seed + i, 6); else canopy(g, 0, -5 * s, 8 * s * (.8 + up * .2), 5.5 * s * (.8 + up * .2), leaf, seed, 10);
  const reach = o.climb ? -4 - (top - 1) * 5 - 3 : -9 * s, n = o.climb ? 26 : 9, open = se === 'summer' ? clamp(k * 1.25 - .05, .15, 1) : se === 'autumn' ? .25 * (1 - k) : 0, buds = se === 'spring' ? k * .5 : se === 'summer' ? (1 - open) * .8 : 0;
  for (let i = 0; i < n; i++) { const x = (hash(i, seed, 2) - .5) * (o.climb ? 14 : 13) * s, y = -2 + hash(i, seed, 3) * (reach + 2), r = hash(i, seed, 6);
    if (r < open) { const c0 = G.wilt ? mix(B[0], '#d8c0b0', .3) : B[0]; fillEll(g, x, y + (G.wilt ? .6 : 0), 1.6, 1.4, c0); fillEll(g, x - .3, y - .3, .9, .8, B[1 + (i % 2)]); }
    else if (r < open + buds) { fillEll(g, x, y, .7, .9, shade(B[0], .75)); fillEll(g, x, y + .6, .5, .4, '#4a7a3a'); }
    else if (se === 'autumn' && r > .7) fillEll(g, x, y, .8, .8, '#d0582a'); } } // rose hips
function growBed(g, o, se, G, W, D, seed, cols, n) { // spring tulips coming up; summer's mixed border filling out; chrysanthemums in autumn
  const k = G.k, spring = se === 'spring', autumn = se === 'autumn', C = spring ? ['#e8506a', '#f6d26a', '#ffffff', '#f4a0b8', '#c86ad8'] : autumn ? ['#c8642a', '#e8b04a', '#8a2a3a', '#f0d8a0'] : cols;
  const m = Math.round(n * (spring ? .25 + .55 * k : autumn ? .6 - .25 * k : .45 + .45 * k));
  for (let i = 0; i < m; i++) { const x = -W / 2 + 2 + hash(i, seed, 3) * (W - 4), y = -D + 1 + hash(i, seed, 4) * (D - 4), c = G.wilt ? mix(C[i % C.length], '#c8b890', .3) : C[i % C.length];
    if (spring) { g.fillStyle = '#4a8a3a'; g.fillRect(x - .15, y - 2.4, .3, 2.2); fillEll(g, x, y - 2.8, .9, 1.25, c); fillEll(g, x - .25, y - 3.1, .3, .5, shade(c, 1.25)); }
    else if (autumn) { fillEll(g, x, y - 1.4, 1.5, 1.3, c); for (let j = 0; j < 3; j++) { g.fillStyle = shade(c, 1.2); g.fillRect(x - 1 + hash(i, j, 7) * 2, y - 2.4 + hash(j, i, 8) * 1.6, .5, .5); } }
    else { fillEll(g, x, y - 1.6 + (G.wilt ? .5 : 0), 1.7, G.wilt ? 1.2 : 1.5, c); fillEll(g, x - .4, y - 2, .8, .7, shade(c, 1.2)); } } }
function growStand(g, o, se, G, W) { // the farm stand: the week's harvest coming in (a few greens on Monday, overflowing by Sunday); pumpkins in autumn; shut in winter
  const k = G.k, fill = se === 'winter' ? 0 : se === 'spring' ? .25 + k * .35 : .3 + k * .7, cols = se === 'spring' ? ['#d8342c', '#6aa040', '#8ac050', '#f4a0b8'] : se === 'autumn' ? ['#d0342c', '#e8842e', '#c8a03a', '#8a3a2a', '#6aa040'] : ['#d8342c', '#e8a03a', '#6aa040', '#f0d050', '#8a3a7a', '#f0b080'];
  if (!fill) { g.fillStyle = '#8a6a4a'; for (let y = -20; y < -11; y += 2.3) g.fillRect(-W / 2 + 3, y, W - 6, 1.9); g.fillStyle = '#f6efe2'; g.fillRect(-7, -17.6, 14, 4); g.fillStyle = '#5a4a40'; g.font = 'italic 2.6px Georgia, serif'; g.textAlign = 'center'; g.fillText('closed till spring', 0, -14.8); return; }
  const n = Math.round(4 + 14 * fill); for (let i = 0; i < n; i++) { const x = -W / 2 + 5 + (i % 9) * (W - 10) / 8 + (i >= 9 ? 2 : 0), y = -12 - (i % 2) - (i >= 9 ? 2.2 : 0); fillEll(g, x, y, 2, 1.6, cols[(i * 7 + 3) % cols.length]); fillEll(g, x - .5, y - .5, .7, .5, 'rgba(255,255,255,.35)'); }
  if (se === 'summer' && k > .45) for (const [dx, c] of [[-W / 2 + 5, '#f0d050'], [W / 2 - 14, '#f0b080']]) { g.fillStyle = '#a8845e'; g.fillRect(dx - 3.5, -5, 7, 5); for (let j = 0; j < 6; j++) fillEll(g, dx - 2.4 + (j % 3) * 2.4, -5.4 - Math.floor(j / 3) * 1.2, 1.3, 1, c); } // crates out front: corn, peaches
  if (se === 'summer' && k > .75) { const x = W / 2 - 4; g.fillStyle = '#7a8a9a'; g.fillRect(x - 2, -4, 4, 4); for (let j = 0; j < 3; j++) { g.strokeStyle = '#4a7a3a'; g.lineWidth = .5; g.beginPath(); g.moveTo(x - 1 + j, -4); g.lineTo(x - 2 + j * 2, -12 - j); g.stroke(); fillEll(g, x - 2 + j * 2, -12.5 - j, 2, 2, '#f2c030'); fillEll(g, x - 2 + j * 2, -12.5 - j, .9, .9, '#6a4020'); } } // a bucket of sunflowers
  if (se === 'autumn') for (let j = 0; j < 3 + Math.round(k * 4); j++) { const x = -W / 2 + 3 + j * 5.2, r = 2 + hash(j, 2, 9); fillEll(g, x, -r, r * 1.2, r, j % 3 ? '#e8842e' : '#d8742a'); g.fillStyle = '#5a6a2a'; g.fillRect(x - .3, -r * 2 - .6, .6, 1); } }
// ==== /BLOOM ====
function drawRoses(g, o, se) { // a rose bush, or roses climbing a trellis when o.climb
  const s = o.scale || 1, seed = o.seed || 5, c = o.color || 'pink', B = { pink: ['#e8708e', '#f4a0b4', '#ffc8d4'], red: ['#b8202e', '#d8394a', '#f06070'], white: ['#f6f0e6', '#ffffff', '#efe2d0'], peach: ['#f0a07a', '#f8c0a0', '#ffdcc4'] }[c];
  const h = o.climb ? 26 : 9;
  shadow(g, 3, 1, 8 * s, 2.8, .24);
  if (o.climb) { g.strokeStyle = '#f4efe6'; g.lineWidth = 1; for (let x = -6; x <= 6; x += 4) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, -h); g.stroke(); } for (let y = -4; y > -h; y -= 5) { g.beginPath(); g.moveTo(-7, y); g.lineTo(7, y); g.stroke(); } }
  const leaf = se === 'winter' ? ['#6a5a48', '#7a6a58', '#8a7a68', '#9a8a78'] : ['#2e5e30', '#3d7438', '#518c48', '#6aa65a'];
  if (o.grow && se !== 'winter') { growRoses(g, o, se, o.grow, B, seed, s, h); return; } // BLOOM
  if (o.climb) for (let i = 0; i < 5; i++) canopy(g, (hash(i, seed, 1) - .5) * 10, -4 - i * 5, 6, 4, leaf, seed + i, 6);
  else canopy(g, 0, -5 * s, 8 * s, 5.5 * s, leaf, seed, 10);
  if (se === 'winter' || se === 'spring' && !o.climb) return;
  const n = o.climb ? 26 : 9;
  for (let i = 0; i < n; i++) { const x = (hash(i, seed, 2) - .5) * (o.climb ? 14 : 13) * s, y = o.climb ? -2 - hash(i, seed, 3) * (h - 2) : -2 - hash(i, seed, 3) * 8 * s; fillEll(g, x, y, 1.6, 1.4, B[0]); fillEll(g, x - .3, y - .3, .9, .8, B[1 + (i % 2)]); }
}
function drawPeonyBed(g, o, se) { // a flower border: o.w x o.d tiles of mixed garden flowers
  const W = o.w * 16, D = o.d * 16, seed = o.seed || 7;
  g.fillStyle = '#5f4335'; rrect(g, -W / 2, -D, W, D, 3); g.fill();
  if (se === 'winter') return;
  const cols = o.colors || ['#f4a0b8', '#ffffff', '#e86a90', '#f6d2dc', '#b8a0e0'];
  const n = Math.floor(W * D / 10);
  for (let i = 0; i < n; i++) { const x = -W / 2 + 2 + hash(i, seed, 1) * (W - 4), y = -D + 2 + hash(i, seed, 2) * (D - 4); fillEll(g, x + .5, y + .6, 2.2, 1.8, '#3d7438'); }
  if (o.grow) { growBed(g, o, se, o.grow, W, D, seed, cols, n); return; } // BLOOM
  if (se === 'autumn') return;
  for (let i = 0; i < n * .8; i++) { const x = -W / 2 + 2 + hash(i, seed, 3) * (W - 4), y = -D + 1 + hash(i, seed, 4) * (D - 4), c = cols[i % cols.length]; fillEll(g, x, y - 1.6, 1.7, 1.5, c); fillEll(g, x - .4, y - 2, .8, .7, shade(c, 1.2)); }
}
function drawDuneGrass(g, o, se) {
  const s = o.scale || 1, seed = o.seed || 9, cols = se === 'winter' ? ['#b8a882', '#c8b892', '#a89872'] : se === 'autumn' ? ['#c4a868', '#d4b878', '#b49858'] : ['#9aa85a', '#b4b86a', '#c8c27a'];
  shadow(g, 2, .5, 7 * s, 2, .18);
  g.lineCap = 'round';
  for (let i = 0; i < 22; i++) { const x = (hash(i, seed, 1) - .5) * 12 * s, L = (8 + hash(i, seed, 2) * 9) * s, bend = (hash(i, seed, 3) - .3) * 6; g.strokeStyle = cols[i % 3]; g.lineWidth = .7; g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + bend * .3, -L * .6, x + bend, -L); g.stroke(); }
}
function drawReeds(g, o, se) { const seed = o.seed || 4; g.lineCap = 'round'; for (let i = 0; i < 14; i++) { const x = (hash(i, seed, 1) - .5) * 10, L = 10 + hash(i, seed, 2) * 8; g.strokeStyle = se === 'winter' ? '#a89878' : '#6a8a4a'; g.lineWidth = .8; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 1, -L); g.stroke(); if (i % 3 === 0) fillEll(g, x + 1, -L - 1.5, .9, 2.4, '#6a4a30'); } }
function drawTopiary(g, o, se) { // a clipped box ball in a stone urn
  shadow(g, 3, 1, 7, 2.4, .26);
  g.fillStyle = hgradFill(g, -5, 5, '#f2ede2', '#bdb5a6'); g.beginPath(); g.moveTo(-5, 0); g.lineTo(-4, -6); g.lineTo(-6, -8); g.lineTo(6, -8); g.lineTo(4, -6); g.lineTo(5, 0); g.fill();
  canopy(g, 0, -15, 7, 7, se === 'winter' ? ['#3a5a40', '#4a6a4e', '#5a7a5e', '#8aa090'] : ['#2a5a30', '#3a7038', '#4e8a46', '#74aa62'], o.seed || 2, 10);
  if (se === 'winter') snowCap(g, 0, -19, 6, 3, 3);
}

// ---- hedges, fences, walls (segments: o.w x o.d tiles, anchor = bottom-left of footprint) ----
function drawHedge(g, o, se) {
  const W = o.w * 16, D = o.d * 16, H = o.h || 22, seed = o.seed || 11;
  const cols = se === 'winter' ? ['#3e5a3e', '#4a6a48', '#5a7a56', '#c8d6d0'] : se === 'autumn' ? ['#3f5e32', '#4e7038', '#64843f', '#8aa556'] : ['#265a2c', '#2f6a32', '#3f8040', '#62a050'];
  shadow(g, W / 2 + 6, 3, W / 2 + 6, 5, .3);
  // front face
  g.fillStyle = vgradFill(g, -H, 0, cols[1], shade(cols[0], .7)); g.fillRect(0, -H, W, H);
  for (let i = 0; i < W * H / 9; i++) { const x = hash(i, seed, 1) * W, y = -H + hash(i, seed, 2) * H; fillEll(g, x, y, 1.7, 1.3, rgba(i % 3 ? cols[2] : cols[0], .5 + (1 - (y + H) / H) * .3)); }
  // top face
  g.fillStyle = cols[2]; g.fillRect(0, -H - D, W, D);
  for (let i = 0; i < W * D / 7; i++) { const x = hash(i, seed, 3) * W, y = -H - D + hash(i, seed, 4) * D; fillEll(g, x, y, 1.8, 1.4, i % 4 ? cols[3] : cols[1]); }
  g.fillStyle = rgba(cols[3], .55); g.fillRect(0, -H - .6, W, 1.2);
  // soft rounded ends
  g.fillStyle = rgba('#000000', .12); g.fillRect(W - 1.5, -H - D, 1.5, H + D);
  if (LOOK.on && !LOOK.off('foliage') && se !== 'winter') { // LOOK: a clipped hedge has depth: small leaves all over, dark pockets between the sprigs, the top's edge rounded over and lit, the foot in shade
    const batch = (n, at, col) => { const G = new Map(); for (let i = 0; i < n; i++) { const [x, y, c, rr] = at(i); let L = G.get(c); if (!L) G.set(c, L = []); L.push(x, y, rr); } // leaves gathered by colour: a fill per colour, not per leaf
      for (const [c, L] of G) { g.fillStyle = c; g.beginPath(); for (let k = 0; k < L.length; k += 3) { const a = (L[k] * 7 + L[k + 1] * 5) % 3; g.moveTo(L[k] + Math.cos(a) * L[k + 2], L[k + 1] + Math.sin(a) * L[k + 2] * .6); g.ellipse(L[k], L[k + 1], L[k + 2], L[k + 2] * .6, a, 0, Math.PI * 2); } g.fill(); } };
    const pocket = rgba(shade(cols[0], .6), .45), lit = [0, 1, 2].map(q => rgba(mix(cols[1], cols[3], q * .3), .6 + q * .1));
    batch(W * H / 14, i => [hash(i, seed, 31) * W, -H + hash(i, seed, 32) * H, pocket, 1.1]);
    batch(W * H / 5, i => { const x = hash(i, seed, 33) * W, y = -H + hash(i, seed, 34) * H, up = 1 - (y + H) / H; return [x, y, hash(i, seed, 35) > .5 ? rgba(cols[2], .6) : lit[Math.min(2, up * 3 | 0)], .9]; });
    batch(W * D / 4, i => [hash(i, seed, 36) * W, -H - D + hash(i, seed, 37) * D, hash(i, seed, 38) > .35 ? rgba(cols[3], .7) : rgba(cols[1], .7), .9]);
    for (let x = 0; x < W; x += 2.4) { const r = 1.6 + hash(Math.round(x), seed, 39) * .8; fillEll(g, x + 1.2, -H, r, 1.1, mix(cols[2], cols[3], .4)); fillEll(g, x + .9, -H - .4, r * .55, .5, rgba(mix(cols[3], '#f6f8d0', .3), .7)); }
    g.fillStyle = vgradFill(g, -5, 0, 'rgba(20,30,16,0)', 'rgba(20,30,16,.32)'); g.fillRect(0, -5, W, 5); }
  if (se === 'winter') { g.fillStyle = 'rgba(250,252,255,.85)'; for (let i = 0; i < W * D / 10; i++) fillEll(g, hash(i, seed, 5) * W, -H - D + hash(i, seed, 6) * D, 2.6, 1.6, 'rgba(250,252,255,.88)'); }
}
function drawPicket(g, o, se) { // picket fence along x (o.w tiles) or y (o.d)
  const W = o.w * 16, H = 10, c = o.c || '#f6f2ea';
  shadow(g, W / 2 + 2, 1, W / 2 + 2, 2, .15);
  if (o.w >= o.d) { for (let x = 1; x < W; x += 3) { g.fillStyle = shade(c, .86); g.fillRect(x + .5, -H + 1, 2, H); g.fillStyle = c; g.beginPath(); g.moveTo(x, -H + 2); g.lineTo(x + 1, -H); g.lineTo(x + 2, -H + 2); g.lineTo(x + 2, 0); g.lineTo(x, 0); g.fill(); } g.fillStyle = shade(c, .9); g.fillRect(0, -H + 3, W, 1.2); g.fillRect(0, -3.5, W, 1.2); }
  else { const D = o.d * 16; g.fillStyle = c; g.fillRect(-1, -H - D, 2, D + H); for (let y = -D; y < 0; y += 3) { g.fillStyle = shade(c, .9); g.fillRect(-1.5, y - H, 3, 1); } }
}
function drawStoneWall(g, o, se) {
  const W = o.w * 16, D = o.d * 16, H = o.h || 8;
  shadow(g, W / 2 + 3, 2, W / 2 + 3, 3, .22);
  g.fillStyle = '#b8ad9a'; g.fillRect(0, -H, W, H); g.fillStyle = '#d8cfbe'; g.fillRect(0, -H - D, W, D);
  for (let y = -H; y < 0; y += 3) for (let x = (y % 6 ? 0 : -3); x < W; x += 6) { g.fillStyle = shade('#c4b8a2', .9 + hash(x, y, 2) * .2); rrect(g, x + .4, y + .4, 5.2, 2.4, 1); g.fill(); }
  if (se === 'summer' || se === 'spring') for (let i = 0; i < W / 3; i++) fillEll(g, hash(i, 3, 1) * W, -H - D + hash(i, 4, 1) * 2, 1.8, 1.2, '#4e8a46');
}

// ---- beach ----
function drawUmbrella(g, o, se) {
  const c1 = o.c || '#e8506a', c2 = o.c2 || '#fff6ea', r = 13;
  shadow(g, 8, 4, 15, 6, .22);
  g.fillStyle = '#e8e2d4'; g.fillRect(-.6, -24, 1.2, 24);
  for (let i = 0; i < 8; i++) { const a0 = Math.PI + i * Math.PI / 8, a1 = a0 + Math.PI / 8; g.fillStyle = i % 2 ? c1 : c2; g.beginPath(); g.moveTo(0, -30); g.lineTo(Math.cos(a0) * r, -24 + Math.sin(a0) * 4 + 3); g.quadraticCurveTo(Math.cos((a0 + a1) / 2) * r * 1.05, -22 + 2, Math.cos(a1) * r, -24 + Math.sin(a1) * 4 + 3); g.closePath(); g.fill(); }
  g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.moveTo(0, -30); g.lineTo(-r, -21); g.lineTo(-r * .5, -21); g.fill();
  fillEll(g, 0, -30, 1.2, 1.2, '#e8e2d4');
}
function drawLounger(g, o, se) { // a teak sun lounger, long enough to lie on, a towel over it, headrest raised at the top
  shadow(g, 3, 1, 9, 4, .2);
  g.fillStyle = '#9a7048'; rrect(g, -6.5, -30, 13, 30, 1.6); g.fill(); g.fillStyle = '#b8895e'; for (let y = -29; y < -1; y += 2.4) g.fillRect(-5.8, y, 11.6, 1.5);
  g.fillStyle = '#8a6444'; rrect(g, -6.5, -31.5, 13, 7, 1.6); g.fill(); g.fillStyle = '#a87c52'; for (let y = -30.5; y < -25; y += 2) g.fillRect(-5.8, y, 11.6, 1.2);
  const c = o.c || '#f4efe4'; g.fillStyle = c; rrect(g, -5.2, -29, 10.4, 26, 1.5); g.fill(); g.fillStyle = rgba(shade(c, .82), .55); for (let y = -27; y < -4; y += 3.2) g.fillRect(-5.2, y, 10.4, .8);
}
function drawDaybed(g, o, se) { // Le Bleu: white canopy daybed with cushions
  const c = o.c || '#f7f3ec';
  shadow(g, 5, 2, 18, 6, .22);
  g.fillStyle = '#d8cdb8'; rrect(g, -14, -16, 28, 16, 2); g.fill();
  g.fillStyle = c; rrect(g, -13, -15, 26, 13, 2); g.fill();
  [['#7fb6d6', -9], ['#f2c6d2', -1], ['#7fb6d6', 7]].forEach(([cc, x]) => { g.fillStyle = cc; rrect(g, x - 3, -15, 7, 4, 1.5); g.fill(); });
  g.fillStyle = '#e8e0d0'; [[-14, -16], [13, -16], [-14, -1], [13, -1]].forEach(([x, y]) => g.fillRect(x, y - 24, 1.2, 24));
  g.fillStyle = 'rgba(255,255,255,.88)'; g.beginPath(); g.moveTo(-15, -40); g.lineTo(15, -40); g.lineTo(15, -36); g.quadraticCurveTo(0, -33, -15, -36); g.fill();
  g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.moveTo(-15, -38); g.quadraticCurveTo(-17, -20, -14, -4); g.lineTo(-12.5, -4); g.quadraticCurveTo(-15, -20, -13, -37); g.fill();
}
function drawLifeguard(g, o, se) {
  shadow(g, 10, 3, 12, 5, .26);
  const c = '#f4f0e6', s = '#c9c2b2';
  [[-7, 0, -4, -26], [7, 0, 4, -26]].forEach(([x0, y0, x1, y1]) => { g.strokeStyle = s; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.strokeStyle = c; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); });
  g.fillStyle = c; for (let y = -6; y > -24; y -= 5) g.fillRect(-6 + (-y) * .1, y, 12 - (-y) * .2, 1.2);
  g.fillStyle = c; g.fillRect(-6, -30, 12, 4); g.fillRect(-6, -38, 1.5, 8); g.fillRect(4.5, -38, 1.5, 8); g.fillRect(-6, -38, 12, 1.5);
  g.fillStyle = '#d8344a'; g.fillRect(-5, -36.5, 10, 4); g.fillStyle = '#fff'; g.font = 'bold 3px serif'; g.textAlign = 'center'; g.fillText('+', 0, -33.4);
  g.fillStyle = '#e83a4e'; rrect(g, 7, -14, 3, 8, 1.4); g.fill(); // rescue can
}
function drawCabana(g, o, se) {
  const c1 = o.c || '#2f7fb6', c2 = '#f7f2e8';
  shadow(g, 6, 2, 20, 6, .24);
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? c1 : c2; g.fillRect(-16 + i * 4, -26, 4, 26); }
  g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(-16, -26, 32, 3);
  g.fillStyle = '#2a2420'; g.fillRect(-5, -20, 10, 20); g.fillStyle = c2; g.beginPath(); g.moveTo(-5, -20); g.lineTo(-1, -20); g.lineTo(-7, 0); g.lineTo(-5, 0); g.fill(); g.beginPath(); g.moveTo(5, -20); g.lineTo(1, -20); g.lineTo(7, 0); g.lineTo(5, 0); g.fill();
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? c1 : c2; g.beginPath(); g.moveTo(-16 + i * 4, -26); g.lineTo(0, -38); g.lineTo(-12 + i * 4, -26); g.fill(); }
  g.fillStyle = '#e8c45a'; g.beginPath(); g.moveTo(0, -42); g.lineTo(4, -40); g.lineTo(0, -38); g.fill(); g.fillStyle = '#c8b89a'; g.fillRect(-.5, -42, 1, 5);
}
function drawTowel(g, o) { // a beach towel, long enough for someone to lie on, a little rumpled at one corner
  const c = o.c || '#e85a72'; g.fillStyle = 'rgba(120,80,40,.12)'; rrect(g, -6, -27.4, 13, 28, 1.2); g.fill();
  g.fillStyle = c; rrect(g, -6.5, -28, 13, 28, 1.2); g.fill(); g.fillStyle = rgba('#ffffff', .78); for (let x = -5; x < 6; x += 3.2) g.fillRect(x, -28, 1.3, 28);
  g.fillStyle = rgba(shade(c, .75), .35); g.beginPath(); g.moveTo(6.5, -28); g.lineTo(3, -28); g.lineTo(6.5, -24); g.fill();
}
function drawSandcastle(g) { shadow(g, 2, 1, 6, 2, .15); g.fillStyle = '#e2c590'; g.fillRect(-5, -5, 10, 5); g.fillRect(-4, -9, 3, 4); g.fillRect(1, -9, 3, 4); g.fillStyle = '#d4b47e'; g.fillRect(-5, -1, 10, 1); g.fillStyle = '#e8506a'; g.fillRect(2.2, -13, .6, 4); g.fillRect(2.8, -13, 2, 1.4); }

// ---- garden & street furniture ----
function drawLamp(g, o, se) { shadow(g, 3, 1, 4, 1.5, .25); g.fillStyle = '#2a2a2e'; g.fillRect(-1, -30, 2, 30); g.fillRect(-2.5, -2, 5, 2); g.fillStyle = '#3a3a40'; rrect(g, -3, -38, 6, 8, 1); g.fill(); g.fillStyle = '#ffe6a8'; g.fillRect(-2, -36.5, 4, 5); g.fillStyle = '#2a2a2e'; g.beginPath(); g.moveTo(-4, -38); g.lineTo(0, -41); g.lineTo(4, -38); g.fill(); }
function drawBench(g, o) { shadow(g, 3, 1, 11, 2.4, .2); const c = o.c || '#f2ede2'; g.fillStyle = shade(c, .8); g.fillRect(-10, -6, 1.5, 6); g.fillRect(8.5, -6, 1.5, 6); g.fillStyle = c; g.fillRect(-11, -8, 22, 3); g.fillRect(-11, -15, 22, 2); g.fillRect(-11, -12, 22, 1.4); g.fillStyle = shade(c, .85); g.fillRect(-11, -5.4, 22, .8); }
function drawBirdbath(g) { shadow(g, 2, 1, 5, 2, .22); g.fillStyle = hgradFill(g, -2, 2, '#efe8dc', '#b8b0a2'); g.fillRect(-1.5, -8, 3, 8); fillEll(g, 0, -9, 6, 2.2, '#d8d0c2'); fillEll(g, 0, -9.3, 4.8, 1.5, '#8ccbd6'); }
function drawFountain(g) { shadow(g, 4, 2, 16, 5, .22); fillEll(g, 0, -3, 15, 6, '#e6dfd2'); fillEll(g, 0, -3.5, 13, 4.8, '#79c6d4'); g.fillStyle = '#e6dfd2'; g.fillRect(-1.5, -14, 3, 11); fillEll(g, 0, -14, 5, 1.8, '#e6dfd2'); g.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(0, -16, 3 + i, Math.PI * 1.1, Math.PI * 1.9); g.strokeStyle = 'rgba(220,240,250,.5)'; g.lineWidth = .5; g.stroke(); } }
function drawFlag(g, o) { // a flagpole with the Stars and Stripes
  shadow(g, 2, 1, 3, 1, .2); g.fillStyle = '#e8e4dc'; g.fillRect(-.6, -46, 1.2, 46); fillEll(g, 0, -46.5, 1.1, 1.1, '#d8b04a');
  const x0 = .6, y0 = -45, W = 16, H = 9; for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? '#f6f2ea' : '#c8283a'; g.beginPath(); g.moveTo(x0, y0 + i * H / 7); g.quadraticCurveTo(x0 + W / 2, y0 + i * H / 7 - 1.4, x0 + W, y0 + i * H / 7 + .5); g.lineTo(x0 + W, y0 + (i + 1) * H / 7 + .5); g.quadraticCurveTo(x0 + W / 2, y0 + (i + 1) * H / 7 - 1.4, x0, y0 + (i + 1) * H / 7); g.fill(); }
  g.fillStyle = '#243a72'; g.fillRect(x0, y0, 7, 5); g.fillStyle = '#fff'; for (let i = 0; i < 6; i++) g.fillRect(x0 + 1 + (i % 3) * 2, y0 + 1 + Math.floor(i / 3) * 2, .6, .6);
}
function drawMailbox(g, o) { g.fillStyle = '#e8e2d4'; g.fillRect(-.8, -10, 1.6, 10); g.fillStyle = o.c || '#f4f0e6'; rrect(g, -3, -14, 6, 4.5, 2); g.fill(); g.fillStyle = '#c8283a'; g.fillRect(2.5, -15, .8, 3); }
function drawCar(g, o, se) { // a vintage convertible from the side; o.c colour, o.face 'left'|'right'
  g.scale(CAR_SCALE, CAR_SCALE); // DRIVE: the same size as the cars on the road
  if (o.face === 'left') g.scale(-1, 1);
  const c = o.c || '#c8283a';
  shadow(g, 0, 1, 26, 4, .32);
  g.fillStyle = shade(c, .7); rrect(g, -24, -11, 48, 8, 3); g.fill();
  g.fillStyle = vgradFill(g, -14, -4, shade(c, 1.25), c); g.beginPath(); g.moveTo(-24, -6); g.quadraticCurveTo(-24, -12, -16, -12); g.lineTo(-6, -13); g.lineTo(2, -13); g.lineTo(18, -12); g.quadraticCurveTo(25, -11, 25, -6); g.closePath(); g.fill();
  g.fillStyle = '#e8d8b8'; rrect(g, -8, -16, 16, 4, 1.5); g.fill(); g.fillStyle = '#c8b898'; g.fillRect(-6, -14, 12, 1);
  g.strokeStyle = 'rgba(200,230,240,.85)'; g.lineWidth = .8; g.beginPath(); g.moveTo(8, -12.5); g.lineTo(10, -18); g.stroke();
  g.fillStyle = '#d8d8d8'; g.fillRect(-25, -6, 50, 1.2); fillEll(g, 23, -9, 1.4, 1.2, '#fff6d0');
  if (LOOK.on && !LOOK.off('materials')) { // LOOK: a clear coat: the sky laid along the shoulder of the body, the ground darker in the lower panel, a hard glint, chrome that shines
    g.save(); g.beginPath(); g.moveTo(-24, -6); g.quadraticCurveTo(-24, -12, -16, -12); g.lineTo(-6, -13); g.lineTo(2, -13); g.lineTo(18, -12); g.quadraticCurveTo(25, -11, 25, -6); g.lineTo(25, -3); g.lineTo(-24, -3); g.closePath(); g.clip();
    g.fillStyle = vgradFill(g, -13, -3, 'rgba(255,255,255,0)', 'rgba(30,20,30,.28)'); g.fillRect(-25, -13, 51, 10);
    g.fillStyle = 'rgba(236,246,255,.42)'; g.beginPath(); g.moveTo(-22, -9.6); g.quadraticCurveTo(0, -11.4, 23, -9.2); g.lineTo(23, -8.4); g.quadraticCurveTo(0, -10.2, -22, -8.8); g.fill();
    g.fillStyle = 'rgba(255,255,255,.85)'; ell(g, -12, -11.2, 2.4, .45); g.fill(); g.restore();
    g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(-20, -5.9, 12, .4); g.fillStyle = 'rgba(60,60,70,.5)'; g.fillRect(-25, -5, 50, .35); }
  [[-15, -3], [15, -3]].forEach(([x, y]) => { fillEll(g, x, y, 5, 5, '#1e1c1e'); fillEll(g, x, y, 3, 3, '#e8e8e8'); fillEll(g, x, y, 1.2, 1.2, '#9a9a9a'); if (LOOK.on) { fillEll(g, x - .9, y - .9, 1.2, .7, 'rgba(255,255,255,.8)'); } });
}
function drawBicycle(g, o) { g.strokeStyle = o.c || '#7fb6c8'; g.lineWidth = .9; [[-6, -4], [6, -4]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 4, 0, 7); g.stroke(); }); g.beginPath(); g.moveTo(-6, -4); g.lineTo(-1, -10); g.lineTo(5, -10); g.lineTo(6, -4); g.moveTo(-1, -10); g.lineTo(0, -4); g.lineTo(-6, -4); g.stroke(); g.fillStyle = '#c8a070'; rrect(g, 4, -14, 6, 4, 1); g.fill(); [['#f4a0b8', 5], ['#ffffff', 7], ['#e86a90', 9]].forEach(([c, x]) => fillEll(g, x, -14.4, 1.4, 1.2, c)); }
function drawBoat(g, o, se) { // moored sailboat (o.kind sail) or a varnished speedboat (riva) or rowboat
  const k = o.boat || 'sail';
  if (k === 'riva') { g.fillStyle = 'rgba(20,40,60,.25)'; ell(g, 0, 1, 26, 5); g.fill(); g.fillStyle = vgradFill(g, -9, 0, '#c8834a', '#7a4422'); g.beginPath(); g.moveTo(-24, -5); g.quadraticCurveTo(-22, 0, -14, 0); g.lineTo(18, 0); g.quadraticCurveTo(26, -2, 27, -7); g.lineTo(-24, -7); g.fill(); g.fillStyle = '#f4f0e6'; g.fillRect(-24, -8, 51, 1.6); g.fillStyle = '#e8d8c0'; rrect(g, -10, -12, 14, 4, 1.5); g.fill(); g.strokeStyle = 'rgba(200,230,240,.8)'; g.lineWidth = .8; g.beginPath(); g.moveTo(5, -8); g.lineTo(8, -13); g.stroke(); return; }
  if (k === 'row') { g.fillStyle = 'rgba(20,40,60,.25)'; ell(g, 0, 1, 14, 3); g.fill(); g.fillStyle = o.c || '#2f6a8a'; g.beginPath(); g.moveTo(-13, -5); g.quadraticCurveTo(-10, 0, 0, 0); g.quadraticCurveTo(10, 0, 13, -5); g.fill(); g.fillStyle = '#f4f0e6'; g.fillRect(-13, -6, 26, 1.4); return; }
  g.fillStyle = 'rgba(20,40,60,.25)'; ell(g, 2, 1, 22, 4); g.fill();
  g.fillStyle = '#f6f2ea'; g.beginPath(); g.moveTo(-20, -6); g.quadraticCurveTo(-16, 0, -8, 0); g.lineTo(14, 0); g.quadraticCurveTo(20, -2, 22, -6); g.fill();
  g.fillStyle = o.c || '#1f3a62'; g.fillRect(-19, -3, 40, 1.4); g.fillStyle = '#c8a070'; g.fillRect(-14, -8, 28, 2);
  g.fillStyle = '#d8d2c6'; g.fillRect(-.6, -44, 1.2, 38); g.fillStyle = 'rgba(248,246,240,.95)'; g.beginPath(); g.moveTo(.8, -43); g.lineTo(16, -9); g.lineTo(.8, -9); g.fill(); g.beginPath(); g.moveTo(-1, -40); g.lineTo(-13, -9); g.lineTo(-1, -9); g.fill(); g.fillStyle = 'rgba(0,0,0,.06)'; g.beginPath(); g.moveTo(.8, -43); g.lineTo(6, -9); g.lineTo(.8, -9); g.fill();
}
function drawDockPost(g) { g.fillStyle = '#6a5040'; g.fillRect(-1.5, -9, 3, 9); fillEll(g, 0, -9, 1.5, .8, '#8a6a52'); }
function drawStand(g, o, se) { // ice cream / farm stand: striped awning kiosk with a sign
  const c1 = o.c || '#f08aa8', c2 = '#fff7ee', W = (o.w || 3) * 16;
  shadow(g, W * .2, 2, W * .6, 6, .26);
  g.fillStyle = '#f4ede0'; g.fillRect(-W / 2, -22, W, 22); g.fillStyle = '#e4d8c4'; g.fillRect(-W / 2, -9, W, 9); g.fillStyle = shade('#f4ede0', .85); for (let x = -W / 2; x < W / 2; x += 4) g.fillRect(x, -9, .6, 9);
  g.fillStyle = '#5a4a40'; g.fillRect(-W / 2 + 3, -20, W - 6, 9);
  if (o.goods === 'ice_cream') for (let i = 0; i < 6; i++) fillEll(g, -W / 2 + 6 + i * (W - 12) / 5, -14, 2.4, 1.8, ['#f7c6d6', '#fff2d8', '#8a5a3a', '#c6e8c0', '#f8e08a', '#e8506a'][i]);
  if (o.goods === 'produce' && o.grow) growStand(g, o, se, o.grow, W); // BLOOM: the week's harvest
  else if (o.goods === 'produce') for (let i = 0; i < 10; i++) fillEll(g, -W / 2 + 5 + i * (W - 10) / 9, -12 - (i % 2), 2, 1.6, ['#d8342c', '#e8a03a', '#6aa040', '#f0d050', '#8a3a7a'][i % 5]);
  for (let i = 0; i < W / 4; i++) { g.fillStyle = i % 2 ? c1 : c2; g.beginPath(); g.moveTo(-W / 2 - 2 + i * 4, -30); g.lineTo(-W / 2 + 2 + i * 4, -30); g.lineTo(-W / 2 + 2.5 + i * 4, -22); g.quadraticCurveTo(-W / 2 + .5 + i * 4, -20.5, -W / 2 - 1.5 + i * 4, -22); g.fill(); }
  g.fillStyle = shade(c1, .8); g.fillRect(-W / 2 - 2, -31, W + 4, 1.5);
  if (o.label) { g.fillStyle = '#fff7ee'; rrect(g, -W * .35, -38, W * .7, 7, 2); g.fill(); g.fillStyle = shade(c1, .7); g.font = 'italic 4.6px Georgia, serif'; g.textAlign = 'center'; g.fillText(o.label, 0, -33); }
}
function drawSign(g, o) { // a painted signboard on two posts
  const W = Math.max(18, (o.label || '').length * 2.6 + 6);
  shadow(g, 2, 1, W / 2, 1.5, .18); g.fillStyle = '#6a5040'; g.fillRect(-W / 2 + 2, -16, 1.4, 16); g.fillRect(W / 2 - 3.4, -16, 1.4, 16);
  g.fillStyle = o.c || '#1f3a5a'; rrect(g, -W / 2, -22, W, 9, 1.5); g.fill(); g.strokeStyle = '#e8d8a8'; g.lineWidth = .5; rrect(g, -W / 2 + 1, -21, W - 2, 7, 1); g.stroke();
  g.fillStyle = '#f4e8c4'; g.font = 'italic 4.4px Georgia, serif'; g.textAlign = 'center'; g.fillText(o.label || '', 0, -16);
}
function drawTent(g, o, se) { // white party marquee with lanterns
  const W = (o.w || 6) * 16, D = (o.d || 4) * 16;
  shadow(g, W * .1, 3, W * .6, 8, .2);
  g.fillStyle = 'rgba(250,248,242,.96)'; g.beginPath(); g.moveTo(-W / 2, -20); g.lineTo(-W / 2 + 6, -20 - D * .55); g.lineTo(W / 2 - 6, -20 - D * .55); g.lineTo(W / 2, -20); g.closePath(); g.fill();
  g.fillStyle = 'rgba(232,226,214,.95)'; for (let i = 0; i < 6; i++) { const x = -W / 2 + i * W / 5; g.beginPath(); g.moveTo(x, -20); g.lineTo(x + 4, -20 - D * .55); g.lineTo(x + 6, -20 - D * .55); g.lineTo(x + 2, -20); g.fill(); }
  g.fillStyle = 'rgba(255,255,255,.65)'; g.fillRect(-W / 2, -20, W, 18); g.fillStyle = 'rgba(255,255,255,.95)'; for (let x = -W / 2; x <= W / 2; x += W / 6) g.fillRect(x - .7, -20, 1.4, 20);
  g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 1; g.beginPath(); for (let x = -W / 2; x < W / 2; x += W / 6) { g.moveTo(x, -20); g.quadraticCurveTo(x + W / 12, -16, x + W / 6, -20); } g.stroke();
}
function drawStringLights(g, o) { // between two posts, o.w tiles apart
  const W = (o.w || 6) * 16; g.fillStyle = '#5a4a40'; g.fillRect(-1, -30, 1.6, 30); g.fillRect(W - 1, -30, 1.6, 30); g.strokeStyle = 'rgba(60,50,40,.7)'; g.lineWidth = .4; g.beginPath(); g.moveTo(0, -29); g.quadraticCurveTo(W / 2, -18, W, -29); g.stroke();
  for (let i = 1; i < 12; i++) { const t = i / 12, x = W * t, y = -29 + Math.sin(t * Math.PI) * 11 * .99; fillEll(g, x, y + 1.2, .9, 1.2, '#ffe6a0'); }
}
function drawPergola(g, o, se) { const W = (o.w || 4) * 16, D = (o.d || 2) * 16; shadow(g, W / 2 + 4, 2, W / 2 + 4, D / 3, .2); g.fillStyle = '#f2ede2'; [[0, 0], [W - 2, 0], [0, -D + 6], [W - 2, -D + 6]].forEach(([x, y]) => g.fillRect(x, y - 30, 2.4, 30)); for (let x = -2; x < W + 2; x += 4) g.fillRect(x, -32 - D * .5, 1.4, D * .5 + 2); g.fillRect(-3, -33, W + 6, 2); g.fillRect(-3, -33 - D * .5, W + 6, 2);
  if (se !== 'winter') { const leaf = ['#3d7438', '#518c48', '#6aa65a', '#8cc070']; for (let i = 0; i < W / 3; i++) canopy(g, hash(i, 1, 1) * W, -32 - hash(i, 2, 1) * D * .5, 4, 3, leaf, i, 4); if (se === 'spring' || se === 'summer') for (let i = 0; i < W / 2; i++) { const x = hash(i, 3, 1) * W, y = -30 - hash(i, 4, 1) * D * .4; g.fillStyle = '#b8a0e0'; for (let k = 0; k < 4; k++) g.fillRect(x + (k % 2) * .6, y + k * 1.4, 1, 1.2); } } }
function drawHammock(g, o) { g.fillStyle = '#6a5040'; g.fillRect(-16, -18, 2, 18); g.fillRect(14, -18, 2, 18); if (o.live) return; /* BLOOM: the cloth is drawn live, swaying (render/bloom.js) */ g.strokeStyle = '#f2e8d6'; g.lineWidth = 1; g.beginPath(); g.moveTo(-14, -16); g.quadraticCurveTo(0, -4, 14, -16); g.stroke(); g.fillStyle = '#f2e8d6'; g.beginPath(); g.moveTo(-11, -13); g.quadraticCurveTo(0, -2, 11, -13); g.quadraticCurveTo(0, -6, -11, -13); g.fill(); g.fillStyle = 'rgba(200,80,90,.6)'; for (let x = -9; x < 10; x += 3) g.fillRect(x, -10 + Math.abs(x) * .25, 1, 2); }
function drawShower(g) { shadow(g, 3, 1, 6, 2, .2); g.fillStyle = '#c9b090'; g.fillRect(-6, -24, 12, 24); g.fillStyle = '#b89e7e'; for (let x = -6; x < 6; x += 2.4) g.fillRect(x, -24, .6, 24); g.fillStyle = '#c8c8c8'; g.fillRect(-1, -32, 1.2, 8); g.fillRect(-1, -32, 5, 1.2); fillEll(g, 4, -30.5, 1.8, .8, '#d8d8d8'); }
function drawFirepit(g, o, se) { shadow(g, 2, 1, 9, 3, .2); fillEll(g, 0, -2, 8, 3.4, '#8a7a6a'); fillEll(g, 0, -2.4, 6, 2.4, '#3a2a24'); g.fillStyle = '#6a4a30'; g.fillRect(-4, -3.5, 8, 1.4); }
function drawBuoy(g) { fillEll(g, 0, 0, 3, 1.2, 'rgba(20,40,60,.2)'); g.fillStyle = '#e8503a'; rrect(g, -2, -6, 4, 6, 1.5); g.fill(); g.fillStyle = '#fff'; g.fillRect(-2, -4, 4, 1.2); }
function drawCroquet(g) { g.strokeStyle = '#f4f0e6'; g.lineWidth = .6; g.beginPath(); g.arc(0, -2, 2, Math.PI, 0); g.stroke(); fillEll(g, 4, -.6, 1.2, 1.2, '#d8342c'); }
function drawNet(g, o) { const W = (o.w || 4) * 16; g.fillStyle = '#e8e4dc'; g.fillRect(0, -9, 1.2, 9); g.fillRect(W, -9, 1.2, 9); g.strokeStyle = 'rgba(40,40,40,.55)'; g.lineWidth = .3; for (let x = 0; x < W; x += 1.6) { g.beginPath(); g.moveTo(x, -8); g.lineTo(x, -3); g.stroke(); } for (let y = -8; y <= -3; y += 1.6) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } g.fillStyle = '#ffffff'; g.fillRect(0, -9, W, 1.2); }
function drawPlanter(g, o, se) { // window-box style planter of geraniums / boxwood on a terrace
  shadow(g, 2, 1, 8, 2, .2); g.fillStyle = o.c || '#f2ede2'; g.fillRect(-7, -6, 14, 6); g.fillStyle = shade(o.c || '#f2ede2', .85); g.fillRect(-7, -1, 14, 1);
  if (se === 'winter') { canopy(g, 0, -8, 6, 2.6, ['#3a5a40', '#4a6a4e', '#5a7a5e', '#8aa090'], 2, 5); return; }
  canopy(g, 0, -8, 7, 3, ['#2f6a34', '#3f7f3c', '#56974a', '#76b25e'], 3, 7); if (se !== 'autumn') for (let i = 0; i < 8; i++) fillEll(g, -6 + i * 1.7, -9.5 + (i % 2), 1.2, 1, o.bloom || '#e8506a');
}
function drawChairs(g, o) { // café table with two chairs (outdoor bistro)
  shadow(g, 2, 1, 9, 3, .2); fillEll(g, 0, -9, 5, 2.4, o.c || '#f4f0e6'); g.fillStyle = '#3a3a3a'; g.fillRect(-.5, -8, 1, 8); [[-8, 1], [8, -1]].forEach(([x, f]) => { g.fillStyle = o.chair || '#2f6a5a'; g.fillRect(x - 2.5, -6, 5, 1.4); g.fillRect(x - 2.5 + (f > 0 ? 0 : 4), -12, 1, 7); g.fillRect(x - 2.5, -1, .8, 1); g.fillRect(x + 1.7, -1, .8, 1); g.fillRect(x - 2.5, -5, .7, 5); g.fillRect(x + 1.8, -5, .7, 5); }); fillEll(g, 0, -9.6, 1, .8, '#f4a0b8'); }
function drawRock(g, o) { const s = o.scale || 1; shadow(g, 2, 1, 7 * s, 2.4 * s, .22); g.fillStyle = '#8a8478'; ell(g, 0, -3 * s, 7 * s, 4 * s); g.fill(); g.fillStyle = '#a8a294'; ell(g, -1.5 * s, -4.5 * s, 4.4 * s, 2.4 * s); g.fill(); }
function drawLilies(g, o, se) { if (se === 'winter') return; for (let i = 0; i < 6; i++) { const x = (hash(i, o.seed || 1, 1) - .5) * 20, y = (hash(i, o.seed || 1, 2) - .5) * 10; fillEll(g, x, y, 3, 2, '#4f8a4a'); g.fillStyle = '#3a6a38'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3, y - .6); g.lineTo(x + 3, y + .6); g.fill(); if (i % 2 && se !== 'autumn') fillEll(g, x - .5, y - .6, 1.2, .9, '#f7d2e0'); } }

export const PROPS = {
  tree: { draw: drawTree, foot: [1, 1], tall: true, box: o => [120 * (o.scale || 1), 110 * (o.scale || 1)] },
  hydrangea: { draw: drawHydrangea, foot: [1, 1], box: () => [32, 26] },
  roses: { draw: drawRoses, foot: [1, 1], box: o => [26, o.climb ? 36 : 20] },
  flowerbed: { draw: drawPeonyBed, foot: o => [o.w, o.d], flat: true, anchor: 'bottom', box: o => [o.w * 16 + 4, o.d * 16 + 6] },
  dune_grass: { draw: drawDuneGrass, foot: null, box: () => [22, 22] },
  reeds: { draw: drawReeds, foot: null, box: () => [16, 24] },
  topiary: { draw: drawTopiary, foot: [1, 1], box: () => [20, 30] },
  hedge: { draw: drawHedge, foot: o => [o.w, o.d], segment: true, box: o => [o.w * 16 + 16, o.d * 16 + (o.h || 22) + 10] },
  picket: { draw: drawPicket, foot: o => [o.w, o.d], segment: true, box: o => [o.w * 16 + 6, o.d * 16 + 16] },
  stone_wall: { draw: drawStoneWall, foot: o => [o.w, o.d], segment: true, box: o => [o.w * 16 + 8, o.d * 16 + (o.h || 8) + 6] },
  umbrella: { draw: drawUmbrella, foot: null, box: () => [36, 40] },
  lounger: { draw: drawLounger, foot: null, seat: 'lie', box: () => [22, 38] },
  daybed: { draw: drawDaybed, foot: [2, 1], seat: 'lie', box: () => [40, 46] },
  lifeguard: { draw: drawLifeguard, foot: [1, 1], box: () => [36, 44], perch: 27 }, // DUTIES: someone on duty sits up in it (people.js seatFit)
  cabana: { draw: drawCabana, foot: [2, 1], box: () => [44, 46] },
  towel: { draw: drawTowel, foot: null, flat: true, seat: 'lie', box: () => [18, 34] },
  sandcastle: { draw: drawSandcastle, foot: null, box: () => [16, 16] },
  lamp: { draw: drawLamp, foot: [1, 1], light: { y: -34, r: 46, c: [255, 210, 140] }, box: () => [12, 44] },
  bench: { draw: drawBench, foot: [2, 1], seat: 'sit', seatH: 7, box: () => [26, 20] },
  birdbath: { draw: drawBirdbath, foot: [1, 1], box: () => [16, 14] },
  fountain: { draw: drawFountain, foot: [2, 1], box: () => [36, 24] },
  flag: { draw: drawFlag, foot: null, box: () => [24, 52] },
  mailbox: { draw: drawMailbox, foot: null, box: () => [10, 18] },
  car: { draw: drawCar, foot: [3, 1], box: () => [60, 24] },
  bicycle: { draw: drawBicycle, foot: null, box: () => [20, 18] },
  boat: { draw: drawBoat, foot: null, water: true, box: () => [60, 50] },
  dock_post: { draw: drawDockPost, foot: null, box: () => [6, 12] },
  stand: { draw: drawStand, foot: o => [o.w || 3, 1], box: o => [(o.w || 3) * 16 + 12, 44] },
  sign: { draw: drawSign, foot: null, box: o => [Math.max(24, (o.label || '').length * 2.6 + 12), 26] },
  tent: { draw: drawTent, foot: null, light: { y: -16, r: 80, c: [255, 220, 160] }, box: o => [(o.w || 6) * 16 + 10, (o.d || 4) * 16 * .6 + 30] },
  string_lights: { draw: drawStringLights, foot: null, anchor: 'left', light: { y: -26, r: 60, c: [255, 214, 150] }, box: o => [(o.w || 6) * 16 + 4, 34] },
  pergola: { draw: drawPergola, foot: null, anchor: 'left', box: o => [(o.w || 4) * 16 + 10, (o.d || 2) * 8 + 40] },
  hammock: { draw: drawHammock, foot: null, seat: 'lie', box: () => [36, 22] },
  shower: { draw: drawShower, foot: [1, 1], box: () => [16, 36] },
  firepit: { draw: drawFirepit, foot: [1, 1], light: { y: -3, r: 40, c: [255, 160, 80], kind: 'fire', night: true }, box: () => [20, 10] },
  buoy: { draw: drawBuoy, foot: null, water: true, box: () => [8, 10] },
  croquet: { draw: drawCroquet, foot: null, flat: true, box: () => [10, 6] },
  net: { draw: drawNet, foot: null, anchor: 'left', box: o => [(o.w || 4) * 16 + 4, 12] },
  planter: { draw: drawPlanter, foot: [1, 1], box: () => [18, 16] },
  cafe_table: { draw: drawChairs, foot: [1, 1], seat: 'sit', seatH: 6, chair: [-.5, 'right'], box: () => [24, 18] },
  rock: { draw: drawRock, foot: [1, 1], box: () => [18, 12] },
  lilies: { draw: drawLilies, foot: null, flat: true, water: true, box: () => [28, 16] },
};
Object.assign(PROPS, OUTDOOR_PROPS); // beach life, gardens, the town and harbour (props-outdoor.js)
Object.assign(PROPS, DAY_PROPS); // DAYS (render/days.js)
Object.assign(PROPS, NATURE_PROPS); // NATURE: fruit trees, berry bushes, hives, a greenhouse, a woodpile, a porch's rockers (props-nature.js)

