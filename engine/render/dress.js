// Bodies and clothes, generated. The painted people keep only their faces and hair; everything from
// the neck down is drawn here from the outfit's layers (see SCHEMA.md "How outfits are drawn"), so a
// summer dress is a summer dress and nobody is wearing a Victorian gown to the beach.
import { hexToRgb, clamp } from '../core/util.js';

// ---- what an outfit is, in shapes ----
const SLEEVES = { tee: 'short', band_tee: 'short', polo: 'short', crop: 'short', camisole: 'none', bikini: 'none', leotard: 'none',
  shirt: 'long', blouse: 'long', sweater: 'long', turtleneck: 'long' };
const NECK = { tee: 'crew', band_tee: 'crew', crop: 'crew', sweater: 'crew', turtleneck: 'turtle', polo: 'collar', shirt: 'collar', blouse: 'collar',
  camisole: 'straps', bikini: 'straps', leotard: 'scoop',
  slip: 'straps', sundress: 'straps', gown: 'strapless', shift: 'boat', shirtdress: 'collar', kaftan: 'v', wrap: 'v', tutu: 'straps' };
const HEM = { mini: .57, short: .6, knee: .7, midi: .8, long: .985 };
// GLAM: pieces chosen one by one in the dressing room may name their own neckline and sleeves (`neck`, `sleeves` on a
// top or a dress layer); new necklines halter, bardot (off the shoulder), sweetheart and square; sleeves puff and elbow.
const NECK2 = { halter: 'halter', bardot: 'bardot', sweetheart: 'sweetheart', corset: 'sweetheart', bodysuit: 'scoop', tank: 'scoop' };
const SLEEVES2 = { halter: 'none', bardot: 'none', corset: 'none', bodysuit: 'long', tank: 'none' }; // (a vest was drawn with long sleeves before)

export function outfitSpec(layers = []) {
  const by = k => layers.find(l => l.k === k);
  const dress = by('dress'), top = by('top'), bottom = by('bottom'), outer = by('outer'), swim = by('swimsuit'), shoes = by('shoes'), neck = by('neck');
  const ears = by('earrings'), wrist = by('wrist'), bag = layers.find(l => l.k === 'hand' && BAGS[l.type]);
  const s = { shoes: shoes ? { t: shoes.type, c: shoes.c || '#3a2a24' } : { t: 'barefoot' }, jewel: neck ? { t: neck.type, c: neck.c } : null,
    ears: ears ? { t: ears.type, c: ears.c } : null, wrist: wrist ? { t: wrist.type, c: wrist.c } : null, bag: bag ? { t: BAGS[bag.type], c: bag.c || '#c8a070' } : null };
  if (swim) { s.top = { c: swim.c, neck: swim.neck || 'scoop', sleeves: 'none', len: 'onepiece', pat: swim.pat, patC: swim.patC }; s.lower = { kind: 'briefs', c: swim.c, pat: swim.pat, patC: swim.patC }; s.swim = true; }
  else if (dress) {
    const len = HEM[dress.len] || (dress.cut === 'gown' ? .985 : .7);
    s.top = { c: dress.c, neck: dress.neck || NECK[dress.cut] || 'scoop', sleeves: dress.sleeves || (dress.cut === 'shirtdress' ? 'rolled' : dress.cut === 'kaftan' ? 'wide' : 'none'), pat: dress.pat, patC: dress.patC, sheen: dress.sheen, sequins: dress.sequins };
    s.lower = { kind: 'skirt', c: dress.c, hem: len, flare: dress.cut === 'gown' ? 1.6 : dress.cut === 'slip' ? .7 : dress.cut === 'shift' ? .55 : 1, pat: dress.pat, patC: dress.patC, sheen: dress.sheen, sequins: dress.sequins, pleats: dress.pleats };
  } else {
    if (top) s.top = { c: top.c, neck: top.neck || NECK2[top.type] || NECK[top.type] || 'crew', sleeves: top.sleeves || (top.oversized && SLEEVES[top.type] === 'short' ? 'short' : SLEEVES2[top.type] || SLEEVES[top.type] || 'long'), pat: top.pat, patC: top.patC, sheen: top.sheen, cropped: top.type === 'crop' || top.type === 'bikini', bikini: top.type === 'bikini', loose: !!top.oversized };
    if (bottom) {
      const t = bottom.type;
      s.lower = t === 'bikini' ? { kind: 'briefs', c: bottom.c, pat: bottom.pat, patC: bottom.patC } : t === 'swim_shorts' ? { kind: 'trunks', c: bottom.c, pat: bottom.pat, patC: bottom.patC } : t === 'shorts' || t === 'cutoffs' ? { kind: 'shorts', c: bottom.c, frayed: t === 'cutoffs', pat: bottom.pat, patC: bottom.patC }
        : t === 'skirt' ? { kind: 'skirt', c: bottom.c, hem: HEM[bottom.len] || .7, flare: bottom.pleats ? 1.2 : 1, pat: bottom.pat, patC: bottom.patC, pleats: bottom.pleats, sheen: bottom.sheen }
        : { kind: 'trousers', c: bottom.c, tight: t === 'leggings' || t === 'cigarette', wide: t === 'wide' || !!bottom.wide, pat: bottom.pat, patC: bottom.patC };
      if (t === 'bikini' || t === 'swim_shorts') s.swim = true;
    }
    if (!top && !s.swim) s.top = { c: s.lower?.c || '#f2ece2', neck: 'crew', sleeves: 'long' };
    if (top?.oversized && !bottom) s.lower = { kind: 'skirt', c: top.c, hem: .58, flare: .9 }; // a big shirt or sweater worn as a dress
  }
  if (outer) s.outer = { c: outer.c, kind: outer.type, len: outer.len || ({ coat: 'long', trench: 'long', robe: 'long', fur: 'long', wrap: 'short', cardigan: 'short' }[outer.type] || 'short'), open: outer.open !== false };
  return s;
}
// GLAM: what kind of bag a `hand` layer is (others in the hand, a planner or a camera, aren't drawn on the restyled body)
const BAGS = { bag: 'shoulder', shoulder_bag: 'shoulder', clutch: 'clutch', tote: 'tote', basket: 'basket', ballet_bag: 'tote', bucket_bag: 'shoulder' };
// GLAM: a print or a weave over a piece of cloth, at any scale (s: one repeat, in the drawing's own units)
function printOn(g, path, pat, c2, x0, y0, x1, y1, s, base) {
  if (!pat || pat === 'flag') return; const C = c2 || '#ffffff';
  g.save(); path(); g.clip();
  if (pat === 'stripe' || pat === 'breton') { g.fillStyle = rgb(C, 1, .9); for (let y = y0 + s * .3; y < y1; y += s) g.fillRect(x0 - s, y, x1 - x0 + 2 * s, s * (pat === 'breton' ? .36 : .42)); }
  else if (pat === 'pinstripe') { g.fillStyle = rgb(C, 1, .75); for (let x = x0; x < x1; x += s * .7) g.fillRect(x, y0, Math.max(.3, s * .06), y1 - y0); }
  else if (pat === 'check') { g.fillStyle = rgb(C, 1, .42); for (let y = y0; y < y1; y += s) g.fillRect(x0 - s, y, x1 - x0 + 2 * s, s * .5); for (let x = x0; x < x1; x += s) g.fillRect(x, y0, s * .5, y1 - y0); }
  else if (pat === 'dots') { g.fillStyle = rgb(C, 1, .95); let r = 0; for (let y = y0 + s * .4; y < y1 + s; y += s * .8, r++) for (let x = x0 + (r % 2 ? s * .5 : 0); x < x1 + s; x += s) { g.beginPath(); g.arc(x, y, s * .17, 0, 7); g.fill(); } }
  else if (pat === 'floral') { // little blooms scattered on the ground colour, each with a heart and two leaves
    const leaf = rgb(base && lum(base) > .55 ? '#6a9a5a' : '#9ac08a', 1, .8); let k = 0;
    for (let y = y0 + s * .3; y < y1 + s; y += s * .72) for (let x = x0 + ((k * .37) % 1) * s; x < x1 + s; x += s, k++) {
      const jx = x + Math.sin(k * 12.9) * s * .22, jy = y + Math.cos(k * 7.3) * s * .18, r = s * (.14 + (k % 3) * .03);
      g.fillStyle = leaf; g.beginPath(); g.ellipse(jx + r * 1.3, jy + r * .7, r * .9, r * .4, .6, 0, 7); g.ellipse(jx - r * 1.2, jy + r * .9, r * .8, r * .35, -.5, 0, 7); g.fill();
      g.fillStyle = rgb(C, 1, .95); for (let p = 0; p < 5; p++) { const a = p / 5 * 6.283 + k; g.beginPath(); g.arc(jx + Math.cos(a) * r * .75, jy + Math.sin(a) * r * .75, r * .62, 0, 7); g.fill(); }
      g.fillStyle = lum(C) > .6 ? 'rgba(236,190,70,.95)' : 'rgba(255,240,200,.9)'; g.beginPath(); g.arc(jx, jy, r * .4, 0, 7); g.fill(); } }
  g.restore();
}

// ---- drawing helpers ----
const rgb = (h, f = 1, a = 1) => { const [r, g, b] = hexToRgb(h || '#888888'); return `rgba(${clamp(r * f, 0, 255) | 0},${clamp(g * f, 0, 255) | 0},${clamp(b * f, 0, 255) | 0},${a})`; };
const lum = h => { const [r, g, b] = hexToRgb(h || '#888888'); return (.299 * r + .587 * g + .114 * b) / 255; };
// fill a path with cloth: lit from the upper left, rounder at the edges, a soft coloured outline
function cloth(g, path, c, x0, x1, opts = {}) {
  const dark = lum(c) < .25, lift = dark ? 1.5 : 1.08, low = dark ? .85 : .8;
  const G = g.createLinearGradient(x0, 0, x1, 0); G.addColorStop(0, rgb(c, low)); G.addColorStop(.35, rgb(c, lift)); G.addColorStop(.6, rgb(c, 1)); G.addColorStop(1, rgb(c, low * .96));
  g.fillStyle = G; path(); g.fill();
  if (opts.sheen) { const S = g.createLinearGradient(x0, 0, x1, 0); S.addColorStop(.25, 'rgba(255,255,255,0)'); S.addColorStop(.4, 'rgba(255,255,255,.28)'); S.addColorStop(.55, 'rgba(255,255,255,0)'); g.fillStyle = S; path(); g.fill(); }
  if (opts.outline !== false) { g.strokeStyle = rgb(c, dark ? 1.9 : .66, dark ? .45 : .55); g.lineWidth = opts.lw || .5; path(); g.stroke(); }
}
function skinFill(g, path, c, x0, x1) {
  const G = g.createLinearGradient(x0, 0, x1, 0); G.addColorStop(0, rgb(c, .84)); G.addColorStop(.3, rgb(c, 1.03)); G.addColorStop(.38, rgb(c, 1.12)); G.addColorStop(.46, rgb(c, 1.03)); G.addColorStop(1, rgb(c, .8));
  g.fillStyle = G; path(); g.fill(); g.strokeStyle = rgb(c, .7, .45); g.lineWidth = .4; path(); g.stroke();
}
const poly = (g, pts) => () => { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); };
function stripes(g, path, c2, y0, y1, gap) { g.save(); path(); g.clip(); g.fillStyle = rgb(c2, 1, .9); for (let y = y0; y < y1; y += gap) g.fillRect(-1e4, y, 2e4, gap * .42); g.restore(); }
function sparkle(g, path, x0, y0, x1, y1, n) { g.save(); path(); g.clip(); for (let i = 0; i < n; i++) { const x = x0 + ((i * 37.7) % 1 + (Math.sin(i * 12.9) * .5 + .5)) % 1 * (x1 - x0), y = y0 + ((Math.sin(i * 78.2) * .5 + .5)) * (y1 - y0); g.fillStyle = `rgba(255,255,255,${.35 + (i % 3) * .2})`; g.fillRect(x, y, .7, .7); } g.restore(); }

// a smooth outline through [[x, y], ...] (x increasing), monotone between the points (Fritsch-Carlson) -> f(x)
function mono(pts) {
  const n = pts.length, xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), d = [], m = [];
  for (let i = 0; i < n - 1; i++) d[i] = (ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]);
  m[0] = d[0]; m[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) { if (!d[i]) { m[i] = m[i + 1] = 0; continue; } const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b; if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; } }
  return x => { if (x <= xs[0]) return ys[0]; if (x >= xs[n - 1]) return ys[n - 1]; let i = 0; while (x > xs[i + 1]) i++; const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1]; };
}
const sm = (x, a, b) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
// a tube through centre points with a half-width at each (wa on the left of the direction of travel, wb on the right),
// smooth sides and rounded ends: a thigh to a knee to a calf to an ankle, an upper arm to an elbow to a wrist
const tube = (g, P, wa, wb = wa) => () => {
  const n = P.length, N = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; });
  const L = P.map((p, i) => [p[0] + N[i][0] * wa[i], p[1] + N[i][1] * wa[i]]), R = P.map((p, i) => [p[0] - N[i][0] * wb[i], p[1] - N[i][1] * wb[i]]);
  const side = (S, rev) => { const Q = rev ? S.slice().reverse() : S; for (let i = 1; i < Q.length - 1; i++) g.quadraticCurveTo(Q[i][0], Q[i][1], (Q[i][0] + Q[i + 1][0]) / 2, (Q[i][1] + Q[i + 1][1]) / 2); g.lineTo(Q[Q.length - 1][0], Q[Q.length - 1][1]); };
  const ang = (v) => Math.atan2(v[1], v[0]);
  g.beginPath(); g.moveTo(L[0][0], L[0][1]); side(L);
  const e = n - 1; if (wa[e] > .05 && Math.abs(wa[e] - wb[e]) < .5 * Math.max(wa[e], wb[e])) g.arc(P[e][0], P[e][1], (wa[e] + wb[e]) / 2, ang(N[e]), ang(N[e]) + Math.PI, true); else g.lineTo(R[e][0], R[e][1]);
  side(R, true); g.arc(P[0][0], P[0][1], (wa[0] + wb[0]) / 2, ang(N[0]) + Math.PI, ang(N[0]), true); g.closePath();
};
// shading across a limb: lit on the side toward the light (upper left), a shade side, and a soft rim at the shaded edge
// opts.via: a bent limb (hip, knee, ankle): each part is shaded along its own line, or a bent knee leaves the whole leg in one flat shade
function round(g, path, c, a, b, w, opts = {}) {
  const dark = opts.skin ? false : lum(c) < .25, f = opts.dim || 1;
  const across = (a, b) => { let nx = -(b[1] - a[1]), ny = b[0] - a[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; if (nx * -1 + ny * -.55 < 0) { nx = -nx; ny = -ny; } const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; return [mx + nx * w, my + ny * w, mx - nx * w, my - ny * w]; };
  const stops = G => {
  // skin in shade goes warmer, not greyer (a plain darkening reads as grey stockings)
  if (opts.skin) { const [r0, g0, b0] = hexToRgb(c), fg = 1 - (1 - f) * .75, fr = 1 - (1 - f) * .45, fb = fg * .985, S = k => `rgba(${clamp(r0 * k * fr, 0, 255) | 0},${clamp(g0 * k * fg, 0, 255) | 0},${clamp(b0 * k * fb, 0, 255) | 0},1)`;
    G.addColorStop(0, S(.98)); G.addColorStop(.24, S(1.1)); G.addColorStop(.5, S(1.0)); G.addColorStop(.86, S(.81)); G.addColorStop(1, S(.83)); }
  else { G.addColorStop(0, rgb(c, (dark ? 1.25 : 1.0) * f)); G.addColorStop(.26, rgb(c, (dark ? 1.55 : 1.09) * f)); G.addColorStop(.55, rgb(c, 1 * f)); G.addColorStop(.88, rgb(c, (dark ? .85 : .78) * f)); G.addColorStop(1, rgb(c, (dark ? 1.1 : .86) * f)); }
  return G; };
  // the region of one part of the limb: from p (stretched back past it) to q, wide
  const part = (p, q, back) => { const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, R = w * 4, bx = p[0] - ux * back, by = p[1] - uy * back; g.beginPath(); g.moveTo(bx - uy * R, by + ux * R); g.lineTo(bx + uy * R, by - ux * R); g.lineTo(q[0] + ux * R + uy * R, q[1] + uy * R - ux * R); g.lineTo(q[0] + ux * R - uy * R, q[1] + uy * R + ux * R); g.closePath(); };
  const bent = opts.via && Math.abs((opts.via[0] - a[0]) * (b[1] - a[1]) - (opts.via[1] - a[1]) * (b[0] - a[0])) / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1) > w * .2;
  const fillAlong = make => { if (!bent) { g.fillStyle = make(...across(a, b)); path(); g.fill(); return; }
    g.fillStyle = make(...across(a, opts.via)); path(); g.fill(); g.save(); path(); g.clip(); g.fillStyle = make(...across(opts.via, b)); part(opts.via, b, w * .15); g.fill(); g.restore(); };
  fillAlong((x0, y0, x1, y1) => stops(g.createLinearGradient(x0, y0, x1, y1)));
  if (opts.sheen) fillAlong((x0, y0, x1, y1) => { const S = g.createLinearGradient(x0, y0, x1, y1); S.addColorStop(.12, 'rgba(255,255,255,0)'); S.addColorStop(.28, 'rgba(255,255,255,.3)'); S.addColorStop(.45, 'rgba(255,255,255,0)'); return S; });
  if (opts.outline !== false) { g.strokeStyle = opts.skin ? rgb(c, .66 * f, .5) : rgb(c, dark ? 1.9 : .62, dark ? .4 : .5); g.lineWidth = opts.lw || .4; path(); g.stroke(); }
}

// ---- the body ----
// Proportions in u (a hundredth of the standing height; half-widths unless named), measured down from the neck: about seven
// and a half heads tall (the painted heads are a little large), long in the leg but not a stick: thigh to knee to calf to a
// slim ankle, upper arm to elbow to forearm to a slender hand. Her shoulders and hips are near the same width over a small
// waist; he is broader in the shoulder and chest, straighter at the waist, narrower in the hip.
// pf: the body in profile, [y, front, back] from its centre line.
const BODY = {
  f: { neck: 2.1, sh: 7.9, bust: 6.7, ub: 5.85, wa: 4.9, hi: 7.6, spread: 3.45, feet: .42, thigh: 4.45, knee: 2.18, calf: 2.6, ankle: 1.02,
    up: 2.0, el: 1.35, fore: 1.6, wr: .88, hand: 1.45, handL: 7.4, Lu: 13.9, Lf: 11.8, foot: 8.6, ah: 2.6, abd: .09, bob: .8, sway: .9, tilt: .045, A: 11.5, lift: 4.4, swing: .3,
    pf: [[-1, 1.9, -2.3], [1.2, 2.3, -3.1], [3, 2.9, -3.7], [6, 4.5, -3.6], [8.5, 5.5, -3.4], [11, 4.0, -3.0], [16.5, 2.9, -2.5], [20.5, 3.2, -3.7], [24, 3.4, -4.5], [27.5, 3.1, -4.0], [30.5, 2.2, -2.4]] },
  m: { neck: 2.8, sh: 9.7, bust: 8.3, ub: 7.9, wa: 6.8, hi: 7.2, spread: 3.85, feet: .78, thigh: 4.7, knee: 2.6, calf: 2.95, ankle: 1.38,
    up: 2.55, el: 1.75, fore: 2.05, wr: 1.18, hand: 1.75, handL: 8.3, Lu: 14.3, Lf: 12.2, foot: 9.8, ah: 3, abd: .1, bob: .9, sway: .45, tilt: .02, A: 12.5, lift: 4.6, swing: .32,
    pf: [[-1, 2.6, -2.8], [1.2, 3.0, -3.6], [3, 3.6, -4.4], [6, 4.8, -4.5], [8.5, 5.0, -4.4], [11, 4.8, -4.0], [16.5, 4.0, -3.4], [20.5, 3.9, -3.9], [24, 3.8, -4.4], [27.5, 3.5, -4.1], [30.5, 2.6, -2.8]] },
};
const BUILD = { petite: [.95, .96], slight: [.94, .95], lean: [.95, .96], tall: [.98, .99], broad: [1.07, 1.05] }; // [widths, limbs]
const rigs = new Map();
function bodyOf(sex, build) {
  const key = sex + (build || ''); let b = rigs.get(key); if (b) return b; const m = sex === 'm', B = BODY[m ? 'm' : 'f'], [kw, kl] = BUILD[build] || [1, 1];
  b = { ...B }; for (const k of ['neck', 'sh', 'bust', 'ub', 'wa', 'hi', 'spread']) b[k] = B[k] * kw; for (const k of ['thigh', 'knee', 'calf', 'ankle', 'up', 'el', 'fore', 'wr', 'hand']) b[k] = B[k] * kl;
  b.fw = mono(m ? [[-1, b.neck], [.8, b.neck + .2], [1.7, b.neck + 2.2], [2.5, b.sh - 1.1], [3.3, b.sh - .15], [4.4, b.sh], [6.2, b.sh - .3], [8.5, b.bust], [11, b.ub], [16.5, b.wa], [21, b.wa + .35], [25, b.hi], [28, b.hi - .45], [30.5, b.hi - 1.6]]
    : [[-1, b.neck], [.8, b.neck + .12], [1.7, b.neck + 1.5], [2.4, b.sh - 1.3], [3.1, b.sh - .2], [4.1, b.sh], [5.7, b.sh - .5], [7.6, b.bust], [9.3, b.bust - .1], [11, b.ub], [14, b.wa + .35], [16.5, b.wa], [19.5, (b.wa + b.hi) / 2 + .55], [23, b.hi - .1], [25.2, b.hi], [27.6, b.hi - .5], [30.5, b.hi - 1.8]]);
  b.pfr = mono(B.pf.map(p => [p[0], p[1] * kw])); b.pbk = mono(B.pf.map(p => [p[0], p[2] * kw]));
  rigs.set(key, b); return b;
}
// the walk: the vertical drop of the body round the stride (lowest with both feet down, highest over the standing leg)
export const gaitBob = (ph, sex) => BODY[sex === 'm' ? 'm' : 'f'].bob * (.5 + .5 * Math.cos(2 * (ph - .1 * Math.PI)));

// ---- a whole figure below the neck, for one sprite frame ----
// geo: { cx, ny (neck y), feet (y), u (height/100), dir: front|side|back, sex, build, phase (radians round a stride, walking),
//   step (-1|0|1: a frozen stride, for dancing), bob (how far ny was lowered for this point of the stride), sit (a painted
//   seated frame), seat (seated on a chair: the floor at geo.floor), hold (one hand up, holding something), out (filled
//   with where the hands are) }
export function drawBody(g, spec, geo, skin) {
  const { ny, feet, u, dir, sex } = geo, side = dir === 'side', back = dir === 'back', m = sex === 'm', B = bodyOf(sex, geo.build);
  const seated = !!(geo.sit || geo.seat), hold = !!geo.hold, floor = geo.floor ?? feet;
  const ph = seated ? null : geo.phase != null ? geo.phase : geo.step ? (geo.step > 0 ? 0 : Math.PI) : null, amp = geo.phase != null ? 1 : .55, gait = ph != null;
  const Y = k => ny + k * u, ny0 = ny - (geo.bob || 0), D = .32, DL = .22;
  const lower = spec.lower || {}, top = spec.top, outer = spec.outer, sh = spec.shoes || { t: 'barefoot' }, st = sh.t;
  const legC = lower.kind === 'trousers' ? lower.c : null, cx = geo.cx;
  const shY = Y(1.6), bustY = Y(8), waistY = Y(16.5), hipY = Y(25), crotchY = Y(30.5);
  // the hips over the standing leg, the shoulders a touch the other way, the swinging side of the pelvis a little lower
  const sw0 = gait ? Math.sin(ph - .1 * Math.PI) : 0, swayX = gait && !side ? -B.sway * amp * sw0 * u : 0, shX = -swayX * .3;
  const cxAt = y => { const k = (y - ny) / u; return cx + shX * sm(k, 1, 4) * (1 - sm(k, 8, 22)) + swayX * sm(k, 8, 22); };
  const c0 = cx + (side ? .5 * u : 0);
  const P = (lat, y, z) => side ? [c0 + z, y + lat * DL] : back ? [cx + lat, y - z * D] : [cx + lat, y + z * D];
  // the body's outline at a height: [left, right] (in profile: [back, front])
  const edges = (y, gk0 = 1) => { const k = (y - ny) / u, gk = typeof gk0 === 'function' ? gk0(k) : gk0; if (side) return [c0 + B.pbk(k) * u * gk, c0 + B.pfr(k) * u * gk];
    const w = B.fw(k) * u * gk, c = cxAt(y), e = Math.max(-1, Math.min(1, swayX / (B.sway * u || 1))), h = sm(k, 15, 24);
    return [c - w - Math.max(0, -e) * .55 * u * h + Math.max(0, e) * .2 * u * h, c + w + Math.max(0, e) * .55 * u * h - Math.max(0, -e) * .2 * u * h]; };
  // a piece of the body between two heights (pad: cloth standing off the skin; gk: wider or narrower, a number or by height)
  const torso = (top0, bottom0, pad = 0, gk = 1, dip = 0) => () => { const L = [], R = []; for (let y = top0; ; y += .75 * u) { const yy = Math.min(y, bottom0), [l, r] = edges(yy, gk); L.push([l - pad, yy]); R.push([r + pad, yy]); if (yy >= bottom0) break; }
    g.beginPath(); g.moveTo(L[0][0], L[0][1]); if (dip) g.quadraticCurveTo((L[0][0] + R[0][0]) / 2 + (side ? (R[0][0] - L[0][0]) * .3 : 0), top0 + dip, R[0][0], R[0][1]); else g.lineTo(R[0][0], R[0][1]);
    for (const p of R) g.lineTo(p[0], p[1]); for (let i = L.length - 1; i >= 0; i--) g.lineTo(L[i][0], L[i][1]); g.closePath(); };
  const [bx0, bx1] = side ? [c0 - 4.6 * u, c0 + 5.6 * u] : [cx - B.sh * u, cx + B.sh * u];

  // ---- the legs and feet ----
  const fl = B.foot * u * (st === 'heels' ? .96 : 1), ah = B.ah * u, solT = ({ sneakers: .85, espadrilles: .75, boat_shoes: .5, loafers: .42, boots: .55, riding_boots: .5, flipflops: .32, sandals: .3, heels: .18, flats: .2 }[st] || 0) * u;
  const hh = st === 'heels' ? 2.5 * u : st === 'boots' || st === 'riding_boots' ? .6 * u : st === 'loafers' || st === 'boat_shoes' ? .3 * u : 0;
  const gY = floor - solT, heelL = [-1.5 * u, 0], ballL = [fl * .62, 0], p0 = hh ? Math.asin(clamp(hh / (fl * .62 + 1.5 * u), 0, .9)) : 0;
  const rot = (p, c, a) => { const dz = p[0] - c[0], dy = p[1] - c[1], co = Math.cos(a), si = Math.sin(a); return [c[0] + dz * co - dy * si, c[1] + dy * co + dz * si]; };
  const ankL = [0, -ah]; // the ankle seen from the ball of the foot, flat: [z forward, y down]
  const planted = (zb, p) => { // the ball of the foot on the ground at zb, the foot pitched p (heel up +, toe up -): where's the ankle
    const ball = [zb, gY]; if (p >= p0) { const a = rot([ball[0] - fl * .62, gY - ah], ball, p); return { a, p }; }
    const hc = rot([zb - fl * .62 - 1.5 * u, gY], ball, p0); hc[1] += hh; const a0 = rot([zb - fl * .62, gY - ah], ball, p0); return { a: rot(a0, hc, p - p0), p }; };
  const legT = i => gait ? (((ph / (2 * Math.PI) + i * .5) % 1) + 1) % 1 : 0; // leg 0 is on the screen's left (in profile, the far one)
  const A = B.A * amp * u, zOff = fl * .3;
  const stance = t => { const zb = A - 2 * A * t / .6 + zOff, p = p0 + (t < .1 ? -.24 * (1 - t / .1) ** 1.2 : t > .36 ? .62 * ((t - .36) / .24) ** 1.4 : 0); return planted(zb, p); };
  const footPose = i => {
    if (!gait) return planted(zOff - fl * .3 + (seated ? 0 : 0), p0);
    const t = legT(i); if (t < .6) return stance(t);
    const s2 = (t - .6) / .4, a = stance(.6), b = stance(0), e = .5 - .5 * Math.cos(Math.PI * s2);
    return { a: [lerp(a.a[0], b.a[0], e), lerp(a.a[1], b.a[1], s2) - B.lift * (side ? 1 : 1.3) * amp * u * Math.sin(Math.PI * s2 ** .8)], p: lerp(a.p, b.p, s2) + .22 * Math.sin(Math.PI * s2), swing: Math.sin(Math.PI * s2) };
  };
  const hipJY = Y(25.5), hipJY0 = ny0 + 25.5 * u;
  const footLat = s => s * B.spread * B.feet * u, hipLat = s => s * B.spread * u;
  const stand0 = planted(0, p0), legLen = Math.hypot(hipLat(1) - footLat(1), stand0.a[1] - hipJY0), Lt = legLen * .525, Ls = legLen * .475;
  const legs = [0, 1].map(i => {
    const s = i ? 1 : -1, t = legT(i), fp = footPose(i);
    const hipZ = gait ? .9 * u * amp * Math.cos(2 * Math.PI * (t - .08)) : 0, hipY = hipJY + (gait ? s * B.tilt * sw0 * B.spread * u * 2 : 0);
    const H3 = [hipLat(s) + swayX, hipY, side ? hipZ - .3 * u : hipZ], A3 = [footLat(s), fp.a[1], fp.a[0]];
    // the knee: two bones, bending forward
    const dx = A3[0] - H3[0], dy = A3[1] - H3[1], dz = A3[2] - H3[2], L = Math.hypot(dx, dy, dz); let K3;
    if (L >= Lt + Ls - .01) K3 = [H3[0] + dx * Lt / L, H3[1] + dy * Lt / L, H3[2] + dz * Lt / L];
    else { const a = (Lt * Lt - Ls * Ls + L * L) / (2 * L), h = Math.sqrt(Math.max(0, Lt * Lt - a * a)), ux = dx / L, uy = dy / L, uz = dz / L; let px = -uz * ux, py = -uz * uy, pz = 1 - uz * uz; const pl = Math.hypot(px, py, pz) || 1;
      K3 = [H3[0] + ux * a + px / pl * h, H3[1] + uy * a + py / pl * h, H3[2] + uz * a + pz / pl * h]; }
    const lift = gait ? Math.max(0, gY - ah - fp.a[1]) : 0;
    return { i, s, t, H3, K3, A3, p: fp.p, lift, swing: fp.swing || 0, vel: gait ? (t < .6 ? -.5 : 1.6 * Math.sin(Math.PI * (t - .6) / .4)) : 0 };
  });
  // seated: the floor (geo.floor) is the floor under the hips, which rest on the seat; the thighs lie along it, level, out
  // toward the knees (front on they come toward you: short, the knees nearest), the shins drop to the floor under the knees
  // (front on the feet are in front of the hips, so lower in the picture). A painted seated frame (geo.sit) keeps its old pose.
  const kneeH = 26 * u, thighZ = Lt * .96; // the knee's height over the floor; how far forward of the hip it is
  if (seated && geo.ground) for (const l of legs) { const s = l.s, hy = hipJY + 3 * u; // on the ground (a blanket, the sand): the legs out in front, the knees a little up
    if (side) { l.H3 = [s * 1.2 * u, hy, -1 * u]; l.K3 = [s * 1.2 * u, floor - 8 * u, Lt * .95 + (s > 0 ? 0 : .8 * u)]; const a = planted(Lt * .95 + Ls * .9 + (s > 0 ? 0 : 1.4 * u), p0 - .5).a; l.A3 = [s * 1.2 * u, a[1], a[0]]; }
    else { const zk = 8 * u / D, kx = s * (m ? 4.4 : 3.6) * u, ax = s * (m ? 5 : 4.2) * u, fz = zk + 6.5 * u / D; l.H3 = [hipLat(s) * .95, hy, 0]; l.K3 = [kx, floor - 6 * u, zk]; const a = planted(0, p0 - .5).a; l.A3 = [ax, a[1], fz]; } }
  else if (seated && geo.seat) for (const l of legs) { const s = l.s, hy = hipJY + 3 * u;
    if (side) { l.H3 = [s * 1.2 * u, hy, -1 * u]; l.K3 = [s * 1.2 * u, Math.min(floor - kneeH, hy + 1.2 * u), thighZ + (s > 0 ? 0 : .8 * u)]; const a = planted(l.K3[2] + .8 * u + zOff - fl * .3, p0).a; l.A3 = [s * 1.2 * u, a[1], a[0]]; }
    else { // (the lap drawn a little deeper than the camera would see it, 13u, so it reads as a lap and the knees as nearest)
      const zk = 10 * u / D, kx = s * (m ? 3.5 : 2.4) * u, ax = s * (m ? 3.3 : 2.0) * u, fz = zk + 1 * u; l.H3 = [hipLat(s) * .92, hy, 0]; l.K3 = [kx, hy + .8 * u, zk]; const a = planted(0, p0).a; l.A3 = [ax, a[1], fz]; } }
  else if (seated) for (const l of legs) { const s = l.s, hy = hipJY + 3 * u;
    if (side) { l.H3 = [s * 1.2 * u, hy, -1 * u]; l.K3 = [s * 1.2 * u, floor - 28 * u, 21 * u + (s > 0 ? 0 : .8 * u)]; const a = planted(l.K3[2] + 1.6 * u + zOff - fl * .3 + 1 * u, p0).a; l.A3 = [s * 1.2 * u, a[1], a[0]]; }
    else { const kx = s * (m ? 3.9 : 2.1) * u, ax = s * (m ? 4.1 : 1.8) * u; l.H3 = [hipLat(s), hy, 0]; l.K3 = [kx, floor - 29.5 * u, 0]; const a = planted(0, p0).a; l.A3 = [ax, a[1], 0]; } }
  const proj = l => ({ H: P(...l.H3), K: P(...l.K3), A: P(...l.A3) });
  for (const l of legs) Object.assign(l, proj(l));
  const out = geo.out || {}; out.hands = [];
  const tr = lower.kind === 'trousers' ? lower : null, wide = tr && tr.wide, tight = tr && tr.tight;
  const legW = (l) => { const T = B.thigh * u, K = B.knee * u, C = B.calf * u, An = B.ankle * u;
    if (!tr) return { P: [l.H, lerp2(l.H, l.K, .45), l.K, lerp2(l.K, l.A, .3), l.A], back: [T, T * .84, K * .96, C * (side ? 1.12 : 1.02), An], front: [T, T * .9, K, C * (side ? .86 : 1), An] };
    const k = tight ? 1.04 : 1, hemW = tight ? An * 1.15 : wide ? K * 2.1 : K * 1.4, kneeW = tight ? K * 1.05 : wide ? K * 1.75 : K * 1.4;
    const ext = lerp2(l.A, [l.A[0] + (l.A[0] - l.K[0]) * .06 - (side && wide ? l.vel * .7 * u : 0), l.A[1] + (l.A[1] - l.K[1]) * .06], 1);
    const fw = wide && !side ? 1 + .12 * Math.max(0, l.vel) : 1;
    return { P: [l.H, lerp2(l.H, l.K, .45), l.K, lerp2(l.K, ext, .5), ext], back: [T * 1.07 * k, T * .95 * k, kneeW, (kneeW + hemW) / 2, hemW * fw], front: [T * 1.07 * k, T * .95 * k, kneeW, (kneeW + hemW) / 2, hemW * fw] };
  };
  // the far side (in profile) a little in shadow
  const dim = l => side && l.s < 0 ? .8 : 1;
  const drawLeg = l => {
    const w = legW(l), wa = side ? w.back : l.s < 0 ? w.back : w.front, wb = side ? w.front : l.s < 0 ? w.front : w.back;
    const path = tube(g, w.P, wa, wb);
    footDraw(l, false);
    if (tr) { round(g, path, tr.c, l.H, l.A, B.thigh * u * 1.2, { dim: dim(l), lw: .45, via: l.K }); if (tr.pat) printOn(g, path, tr.pat, tr.patC, Math.min(l.H[0], l.A[0]) - 8 * u, l.H[1] - 6 * u, Math.max(l.H[0], l.A[0]) + 8 * u, l.A[1] + 3 * u, 1.6 * u, tr.c);
      // a crease down the front of the leg
      g.strokeStyle = rgb(tr.c, .8, .35); g.lineWidth = .25 * u; g.beginPath(); const c1 = lerp2(l.H, l.K, .3), c2 = l.A; g.moveTo(c1[0] + (side ? 1 : 0) * u, c1[1]); g.quadraticCurveTo(l.K[0] + (side ? 1.2 : 0) * u, l.K[1], c2[0] + (side ? 1.2 : 0) * u, c2[1]); g.stroke(); }
    else { round(g, path, skin, l.H, l.A, B.thigh * u, { skin: true, dim: dim(l), via: l.K });
      // the knee catches the light, softly
      const KG = g.createRadialGradient(l.K[0] - .5 * u, l.K[1] - .4 * u, .1 * u, l.K[0] - .5 * u, l.K[1] - .4 * u, B.knee * u * 1.1); KG.addColorStop(0, rgb(skin, 1.14 * dim(l), .32)); KG.addColorStop(1, rgb(skin, 1.14, 0)); g.fillStyle = KG; g.beginPath(); g.arc(l.K[0] - .5 * u, l.K[1] - .4 * u, B.knee * u * 1.1, 0, 7); g.fill(); }
    // from the front or behind, the knee coming through bends toward (or away from) us: a soft fold of shadow across it
    const th = [l.K3[0] - l.H3[0], l.K3[1] - l.H3[1], l.K3[2] - l.H3[2]], sn = [l.A3[0] - l.K3[0], l.A3[1] - l.K3[1], l.A3[2] - l.K3[2]];
    const fx = Math.acos(clamp((th[0] * sn[0] + th[1] * sn[1] + th[2] * sn[2]) / ((Math.hypot(...th) * Math.hypot(...sn)) || 1), -1, 1));
    if (fx > .25 && !seated && !side) { const a = Math.min(1, (fx - .25) / .6), kw = (tr ? B.knee * (wide ? 1.7 : 1.35) : B.knee) * u, y0 = l.K[1] + (back ? -.4 : .5) * u;
      if (tr) { g.strokeStyle = rgb(tr.c, lum(tr.c) < .25 ? 1.8 : .62, .55 * a); g.lineWidth = .45 * u; g.beginPath(); g.moveTo(l.K[0] - kw * .9, y0 - .2 * u); g.quadraticCurveTo(l.K[0], y0 + (back ? -.7 : .9) * u, l.K[0] + kw * .9, y0 - .2 * u); g.stroke();
        if (!back) { g.fillStyle = rgb(tr.c, lum(tr.c) < .25 ? 1.6 : 1.12, .45 * a); g.beginPath(); g.ellipse(l.K[0] - .3 * u, l.K[1] - .9 * u, kw * .6, .8 * u, 0, 0, 7); g.fill(); } }
      else { g.fillStyle = `rgba(120,60,50,${.1 * a})`; g.beginPath(); g.ellipse(l.K[0], y0 + .5 * u, kw * .85, 1.1 * u, 0, 0, 7); g.fill(); } }
    if (seated && !side) { // seated, from the front: the thighs come toward us (their tops in the light), the shins drop into the shade under the knees
      g.save(); path(); g.clip(); const SG = g.createLinearGradient(0, l.K[1], 0, l.A[1]); SG.addColorStop(0, 'rgba(66,30,30,.44)'); SG.addColorStop(.3, 'rgba(66,30,30,.34)'); SG.addColorStop(1, 'rgba(66,30,30,.16)'); /* LIVES: deeper under the lap */ g.fillStyle = SG; g.fillRect(l.K[0] - 6 * u, l.K[1], 12 * u, l.A[1] - l.K[1]);
      const TG = g.createLinearGradient(0, l.H[1], 0, l.K[1]); TG.addColorStop(0, 'rgba(255,248,240,0)'); TG.addColorStop(.5, 'rgba(255,248,240,.26)'); TG.addColorStop(1, 'rgba(255,248,240,.4)'); g.fillStyle = TG; g.fillRect(l.K[0] - 7 * u, l.H[1], 14 * u, l.K[1] - l.H[1]); g.restore();
      const kc = g.createRadialGradient(l.K[0] - .4 * u, l.K[1] - .5 * u, .2 * u, l.K[0], l.K[1], B.knee * u * 1.5); kc.addColorStop(0, 'rgba(255,250,240,.32)'); kc.addColorStop(1, 'rgba(255,250,240,0)'); g.fillStyle = kc; g.beginPath(); g.arc(l.K[0], l.K[1], B.knee * u * 1.5, 0, 7); g.fill();
      g.strokeStyle = tr ? rgb(tr.c, lum(tr.c) < .25 ? 1.8 : .6, .5) : 'rgba(110,60,50,.25)'; g.lineWidth = .35 * u; g.beginPath(); g.moveTo(l.K[0] - B.knee * u * (tr ? 1.3 : .95), l.K[1] + .9 * u); g.quadraticCurveTo(l.K[0], l.K[1] + 2 * u, l.K[0] + B.knee * u * (tr ? 1.3 : .95), l.K[1] + .9 * u); g.stroke(); }
    if (!tr && (st === 'boots' || st === 'riding_boots')) { const top = lerp2(l.A, l.K, st === 'riding_boots' ? .88 : .55), bp = tube(g, [l.A, lerp2(l.A, top, .5), top], [B.ankle * u * 1.35, B.calf * u * 1.12, B.calf * u * 1.12]); round(g, bp, sh.c, l.A, top, B.calf * u * 1.2, { dim: dim(l), sheen: true }); }
    footDraw(l, true);
    // shorts and trunks: a short leg of cloth round the top of the thigh
    if (lower.kind === 'shorts' || lower.kind === 'trunks') { const f = lower.kind === 'trunks' ? .26 : .36, e = lerp2(l.H, l.K, f), bp = tube(g, [l.H, lerp2(l.H, e, .5), e], [B.thigh * u * 1.12, B.thigh * u * 1.12, B.thigh * u * 1.02]);
      round(g, bp, lower.c, l.H, e, B.thigh * u * 1.2, { dim: dim(l) }); printOn(g, bp, lower.pat, lower.patC, e[0] - 8 * u, l.H[1] - 5 * u, e[0] + 8 * u, e[1] + 3 * u, 1.6 * u, lower.c);
      if (lower.frayed) { g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = .3 * u; g.beginPath(); for (let x = -1; x <= 1; x += .25) { g.moveTo(e[0] + x * B.thigh * u, e[1]); g.lineTo(e[0] + x * B.thigh * u + .2 * u, e[1] + .7 * u); } g.stroke(); } }
  };
  // a foot, and its shoe: the shape follows the stride (the heel striking, the toe pushing off), and each kind of shoe its own
  const footDraw = (l, over) => {
    const a2 = l.A, p = l.p, s = l.s, lat = l.A3[0], z0 = l.A3[2], y0 = l.A3[1];
    const L = (zf, yf) => { const r = rot([zf, yf], [0, 0], p); return P(lat, y0 + r[1], z0 + r[0]); }; // foot-local (z forward, y down from the ankle) to the picture
    const bare = st === 'barefoot', skinFoot = bare || st === 'sandals' || st === 'flipflops' || st === 'heels' || st === 'flats', covered = !skinFoot;
    const sc = sh.c || '#3a2a24', soleC = st === 'sneakers' ? '#f4f1ea' : st === 'espadrilles' ? '#d8c08a' : st === 'boat_shoes' ? '#efe6d6' : st === 'flipflops' ? sc : rgb(sc, .55);
    const fw = (m ? 2.05 : 1.7) * u * (covered ? 1.1 : 1), d = dim(l);
    if (!over) { // under the leg: the shadow on the ground
      if (l.lift < 1.2 * u && !seated) { const gp = P(lat, floor, z0 + fl * .25), a = .13 * (1 - l.lift / (1.2 * u)), rx = side ? fl * .7 : 3.2 * u; g.fillStyle = `rgba(40,24,36,${a})`; g.beginPath(); g.ellipse(gp[0], gp[1], rx, 1.1 * u, 0, 0, 7); g.ellipse(gp[0], gp[1], rx * .6, .6 * u, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(gp[0], gp[1], rx * .6, .6 * u, 0, 0, 7); g.fill(); }
      return; }
    const toeY = ah - (st === 'heels' ? .35 : .45) * u;
    if (side) {
      const pts = [[-.9 * u, -.6 * u], [-1.6 * u, ah * .45], [-1.45 * u, ah], [fl * .3, ah - .18 * u], [fl * .62, ah], [fl * (st === 'heels' ? 1 : .94), toeY], [fl * .88, ah - (covered ? 1.25 : 1.0) * u], [fl * .45, ah - (covered ? 2.2 : 1.95) * u], [1.1 * u, .15 * u]].map(q => L(q[0], q[1]));
      const fp = () => { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let k = 1; k < pts.length; k++) { const q = pts[k], r = pts[(k + 1) % pts.length]; g.quadraticCurveTo(q[0], q[1], (q[0] + r[0]) / 2, (q[1] + r[1]) / 2); } g.closePath(); };
      const ax = L(0, 0), bx = L(fl, ah);
      if (skinFoot) round(g, fp, skin, ax, bx, 2 * u, { skin: true, dim: d });
      // the sole, under the whole foot
      if (!bare) { const s1 = L(-1.5 * u, ah), s2 = L(fl * .3, ah - .1 * u), s3 = L(fl * .62, ah), s4 = L(fl * (st === 'heels' ? 1 : .95), toeY + .1 * u), dn = solT;
        g.fillStyle = soleC; g.beginPath(); g.moveTo(s1[0], s1[1] - .3 * u); g.quadraticCurveTo(s2[0], s2[1], s3[0], s3[1] - .2 * u); g.lineTo(s4[0], s4[1] - .2 * u); g.lineTo(s4[0] + .3 * u, s4[1] + dn * .7); g.lineTo(s3[0], s3[1] + dn); g.quadraticCurveTo(s2[0], s2[1] + dn, s1[0], s1[1] + dn); g.closePath(); g.fill(); }
      if (covered) { // loafers, boat shoes, plimsolls, boots, espadrilles: the upper over the whole foot
        round(g, fp, sc, ax, bx, 2 * u, { dim: d, sheen: st === 'loafers' || st === 'boots' || st === 'riding_boots' });
        if (st === 'sneakers' || st === 'boat_shoes') { g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = .3 * u; g.beginPath(); const q1 = L(fl * .38, ah - 1.9 * u), q2 = L(fl * .62, ah - 1.4 * u); g.moveTo(q1[0], q1[1]); g.lineTo(q2[0], q2[1]); g.stroke(); }
        if (st === 'loafers') { g.strokeStyle = rgb(sc, .6); g.lineWidth = .22 * u; g.beginPath(); const q1 = L(fl * .5, ah - 1.75 * u), q2 = L(fl * .78, ah - 1.3 * u); g.moveTo(q1[0], q1[1]); g.lineTo(q2[0], q2[1]); g.stroke(); }
      } else if (st === 'heels' || st === 'flats') { // a pump: the toe box and the heel cup, the instep bare
        g.save(); fp(); g.clip(); const cut = L(fl * (st === 'heels' ? .5 : .55), 0), cut2 = L(fl * .2, ah * 1.3), hb = L(-.4 * u, -.2 * u);
        g.fillStyle = rgb(sc, d); g.beginPath(); g.moveTo(cut[0], cut[1] - 3 * u); g.lineTo(cut2[0] + 6 * u, cut2[1] + 3 * u); g.lineTo(cut2[0] + 20 * u, cut2[1]); g.lineTo(cut[0] + 20 * u, cut[1] - 3 * u); g.fill();
        g.beginPath(); g.moveTo(hb[0], hb[1] + .8 * u); g.lineTo(hb[0] - 4 * u, hb[1] + .8 * u); g.lineTo(hb[0] - 4 * u, hb[1] + 6 * u); g.lineTo(hb[0] + .5 * u, hb[1] + 6 * u); g.fill();
        g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(cut[0], cut[1] - 3 * u, 20 * u, .7 * u); g.restore(); }
      else if (st === 'sandals' || st === 'flipflops') { g.strokeStyle = rgb(sc, st === 'flipflops' ? 1 : .85 * d); g.lineWidth = .4 * u; g.beginPath(); const q1 = L(fl * .55, ah - 1.6 * u), q2 = L(fl * .72, ah - .2 * u); g.moveTo(q1[0], q1[1]); g.lineTo(q2[0], q2[1]); if (st === 'sandals') { const q3 = L(-.9 * u, .2 * u), q4 = L(1 * u, .5 * u); g.moveTo(q3[0], q3[1]); g.lineTo(q4[0], q4[1]); } g.stroke(); }
      if (st === 'heels') { const h0 = L(-1.3 * u, ah - .1 * u), h1 = L(-.7 * u, ah + .1 * u), gp = [h0[0] + .5 * u, Math.max(h0[1], floor - .05 * u)]; g.fillStyle = rgb(sc, .8 * d); g.beginPath(); g.moveTo(h0[0], h0[1]); g.lineTo(h1[0], h1[1]); g.lineTo(gp[0] + .15 * u, floor); g.lineTo(gp[0] - .3 * u, floor); g.closePath(); g.fill(); }
      if (hh && st !== 'heels') { const h0 = L(-1.5 * u, ah), h1 = L(.4 * u, ah); g.fillStyle = rgb(soleC, .8); g.beginPath(); g.moveTo(h0[0], h0[1]); g.lineTo(h1[0], h1[1]); g.lineTo(h1[0], h1[1] + hh + solT); g.lineTo(h0[0], h0[1] + hh + solT); g.fill(); }
      if (st === 'espadrilles') { g.strokeStyle = 'rgba(150,110,60,.5)'; g.lineWidth = .15 * u; g.beginPath(); for (let k = 0; k < 5; k++) { const q = L(-1.2 * u + k * fl * .24, ah + .35 * u); g.moveTo(q[0] - .3 * u, q[1] - .3 * u); g.lineTo(q[0] + .3 * u, q[1] + .3 * u); } g.stroke(); }
      return; }
    // front or back: the foot comes toward you (or goes away), foreshortened
    const A0 = L(.6 * u, back ? .2 * u : ah * .35), T = L(fl * .95, toeY), Hh = L(-1.5 * u, ah * .9), Bl = L(fl * .55, ah), out = s * .6 * u, aw = B.ankle * u * 1.1;
    const tip = back ? Hh : [T[0] + out, T[1]], mid = back ? [lerp(A0[0], Hh[0], .6), lerp(A0[1], Hh[1], .6)] : [Bl[0] + out * .6, Bl[1]];
    const fpath = (grow = 0) => () => { const w0 = aw + grow, w1 = (back ? fw * .78 : fw) + grow; g.beginPath(); g.moveTo(A0[0] - w0, A0[1]); g.quadraticCurveTo(mid[0] - w1 * 1.05, mid[1] - .2 * u, tip[0] - w1 * .9, tip[1] - .4 * u); g.quadraticCurveTo(tip[0], tip[1] + (back ? .7 : 1.0) * u + grow, tip[0] + w1 * .9, tip[1] - .4 * u); g.quadraticCurveTo(mid[0] + w1 * 1.05, mid[1] - .2 * u, A0[0] + w0, A0[1]); g.closePath(); };
    if (back && !bare) { const fo = [T[0] + out, T[1]]; g.fillStyle = rgb(covered ? sc : skin, .8 * d); g.beginPath(); g.ellipse(fo[0], Math.min(fo[1], tip[1] - .3 * u), fw * 1.05, .9 * u, 0, 0, 7); g.fill(); } // the forefoot, peeping past the heel
    if (!bare) { const sp = fpath(.25 * u); g.save(); g.translate(0, solT); g.fillStyle = soleC; sp(); g.fill(); g.restore(); }
    if (skinFoot) round(g, fpath(), skin, [A0[0], A0[1]], tip, fw, { skin: true, dim: d });
    if (covered) round(g, fpath(.15 * u), sc, [A0[0], A0[1]], tip, fw, { dim: d, sheen: st === 'loafers' || st === 'boots' || st === 'riding_boots' });
    else if ((st === 'heels' || st === 'flats') && !back) { g.save(); fpath(.12 * u)(); g.clip(); g.fillStyle = rgb(sc, d); const vy = lerp(A0[1], tip[1], st === 'heels' ? .5 : .56); g.beginPath(); g.moveTo(tip[0] - 4 * u, vy + .5 * u); g.quadraticCurveTo(tip[0], vy - .5 * u, tip[0] + 4 * u, vy + .5 * u); g.lineTo(tip[0] + 4 * u, tip[1] + 3 * u); g.lineTo(tip[0] - 4 * u, tip[1] + 3 * u); g.fill(); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(tip[0] - 3 * u, vy + .1 * u, 2 * u, .4 * u); g.restore(); }
    else if ((st === 'heels' || st === 'flats') && back) { g.save(); fpath(.12 * u)(); g.clip(); g.fillStyle = rgb(sc, d); g.fillRect(tip[0] - 4 * u, lerp(A0[1], tip[1], .45), 8 * u, 6 * u); g.restore(); }
    if (st === 'heels' && back) { g.fillStyle = rgb(sc, .75 * d); g.beginPath(); g.moveTo(tip[0] - .55 * u, tip[1]); g.lineTo(tip[0] + .55 * u, tip[1]); g.lineTo(tip[0] + .18 * u, tip[1] + hh * .95); g.lineTo(tip[0] - .18 * u, tip[1] + hh * .95); g.closePath(); g.fill(); }
    if (st === 'sandals' || st === 'flipflops') { g.strokeStyle = rgb(sc, st === 'flipflops' ? 1 : .85 * d); g.lineWidth = .42 * u; g.beginPath(); const yb = lerp(A0[1], tip[1], .62);
      if (st === 'flipflops') { if (!back) { g.moveTo(tip[0] - fw * .9, yb); g.lineTo(tip[0] + out * .5, tip[1] - .2 * u); g.lineTo(tip[0] + fw * .9, yb); } }
      else { g.moveTo(tip[0] - fw, yb); g.quadraticCurveTo(tip[0], yb - .6 * u, tip[0] + fw, yb); g.moveTo(A0[0] - aw * 1.1, A0[1] + .4 * u); g.quadraticCurveTo(A0[0], A0[1] + 1 * u, A0[0] + aw * 1.1, A0[1] + .4 * u); } g.stroke(); }
    if (st === 'sneakers' && !back) { g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = .22 * u; g.beginPath(); for (let k = 0; k < 3; k++) { const yy = lerp(A0[1], tip[1], .2 + k * .13); g.moveTo(A0[0] - aw * .6, yy); g.lineTo(A0[0] + aw * .6, yy); } g.stroke(); }
    if (bare && !back) { g.strokeStyle = rgb(skin, .72, .45); g.lineWidth = .14 * u; g.beginPath(); for (const k of [-.45, 0, .45]) { g.moveTo(tip[0] + k * fw, tip[1] + .2 * u); g.lineTo(tip[0] + k * fw, tip[1] + .8 * u); } g.stroke(); }
  };

  // ---- the arms ----
  const sleeveC = outer ? outer.c : top ? top.c : null, sleeves = outer ? 'long' : top?.sleeves || 'none';
  const holdS = 1; // the hand that holds things: the right one on the screen from the front, the near one in profile
  const arms = [-1, 1].map(s => {
    const lt = legs[s < 0 ? 0 : 1].t; let a, flex, abd = B.abd, inw = 0, wf = .14;
    if (hold && s === holdS && !back) { a = .14; flex = 2.2; abd = .14; inw = -.38; wf = -.35; }
    else if (geo.fold && !back) { a = .24; flex = 1.55; abd = .08; inw = -1.15; wf = .05; } // LIVES: arms folded across the chest (cross, or keeping someone out)
    else if (seated) { a = .3; flex = side ? .4 : 1.05; abd = .05; inw = side ? -.22 : -.5; wf = .25; } // LIVES: from the front the hands come forward onto the lap
    else if (gait) { const c = Math.cos(2 * Math.PI * (lt - .06)); a = -B.swing * (side ? .85 : 1) * amp * c; flex = .22 + (side ? .3 : .62) * amp * Math.max(0, -c) ** 1.2; abd += .04 * c; inw = -.3 * amp * Math.max(0, -c); wf = .14 + .15 * Math.max(0, -c); }
    else { a = .03; flex = .2; }
    const S3 = [s * (B.sh - B.up * (m ? 1.1 : .95)) * u + (side ? 0 : shX), Y(2.8 + B.up * (m ? .9 : .8)) + (gait && !side ? -s * sw0 * .3 * u : 0), side ? 0 : gait ? -.7 * u * amp * Math.cos(2 * Math.PI * (lt - .06)) : 0];
    if (side) S3[0] = s * 1.8 * u;
    const dirv = (al, ab) => [s * Math.sin(ab), Math.cos(ab) * Math.cos(al), Math.cos(ab) * Math.sin(al)];
    const d1 = dirv(a, abd), E3 = [S3[0] + d1[0] * B.Lu * u, S3[1] + d1[1] * B.Lu * u, S3[2] + d1[2] * B.Lu * u];
    const d2 = dirv(a + flex, abd * .5 + inw), W3 = [E3[0] + d2[0] * B.Lf * u, E3[1] + d2[1] * B.Lf * u, E3[2] + d2[2] * B.Lf * u];
    const d3 = dirv(a + flex + wf, abd * .4 + inw * 1.1), T3 = [W3[0] + d3[0] * B.handL * u, W3[1] + d3[1] * B.handL * u, W3[2] + d3[2] * B.handL * u];
    return { s, S: P(...S3), E: P(...E3), W: P(...W3), T: P(...T3), z: (side ? S3[0] : back ? -W3[2] : W3[2]), held: hold && s === holdS && !back };
  });
  const drawArm = ar => {
    const { s, S, E, W, T } = ar, d = side && s < 0 ? .8 : 1, up = B.up * u, el = B.el * u, fo = B.fore * u, wr = B.wr * u;
    const upFill = sleeves === 'none' || sleeves === 'puff' ? null : sleeveC, foreC = sleeves === 'long' || sleeves === 'wide' ? sleeveC : null;
    const upper = tube(g, [S, lerp2(S, E, .45), E], [up, up * .9, el], [up, up * .92, el]), fore = tube(g, [E, lerp2(E, W, .28), W], [el * 1.02, fo, wr], [el * 1.02, fo * .95, wr]);
    // the hand: a slender palm, the fingers together, tapering
    const hand = tube(g, [W, lerp2(W, T, .42), lerp2(W, T, .75), T], [wr * 1.05, B.hand * u, B.hand * u * .78, B.hand * u * .3], [wr * 1.05, B.hand * u * .95, B.hand * u * .72, B.hand * u * .3]);
    round(g, hand, skin, W, T, B.hand * u, { skin: true, dim: d, lw: .3 });
    const sx = (outer ? (outer.kind === 'fur' ? 1 : .55) : .28) * u; if (upFill) round(g, tube(g, [S, lerp2(S, E, .45), E], [up + sx, up * .95 + sx + .04 * u, el + sx + .12 * u]), upFill, S, E, up * 1.2, { dim: d, sheen: top?.sheen });
    else round(g, upper, skin, S, E, up, { skin: true, dim: d });
    if (foreC) { const wd = sleeves === 'wide' ? 1.7 : 1; round(g, tube(g, [E, lerp2(E, W, .5), W], [el + sx + .17 * u, (fo + sx) * (1 + (wd - 1) * .5), (wr + sx + .12 * u) * wd]), foreC, E, W, fo * 1.3, { dim: d }); }
    else round(g, fore, skin, E, W, fo, { skin: true, dim: d });
    if (sleeves === 'puff') { const P2 = () => { g.beginPath(); g.ellipse(lerp(S[0], E[0], .15), lerp(S[1], E[1], .15) + .6 * u, up * 1.5, up * 1.75, 0, 0, 7); }; round(g, P2, sleeveC, S, E, up * 1.6, { dim: d, sheen: top?.sheen }); }
    if (sleeves === 'elbow') round(g, tube(g, [E, lerp2(E, W, .25)], [el + .5 * u, fo + .45 * u]), sleeveC, E, W, fo * 1.3, { dim: d });
    if (sleeves === 'short' || sleeves === 'rolled') { const e2 = lerp2(S, E, sleeves === 'rolled' ? .78 : .5); round(g, tube(g, [S, lerp2(S, e2, .5), e2], [up + .3 * u, up + .38 * u, up * .98 + .55 * u]), sleeveC, S, e2, up * 1.3, { dim: d, sheen: top?.sheen }); }
    if (spec.wrist && (side ? s > 0 : s > 0) && !foreC) { const q = lerp2(W, E, .06), n = [-(W[1] - E[1]), W[0] - E[0]], nl = Math.hypot(...n) || 1; g.strokeStyle = spec.wrist.t === 'watch' ? rgb(spec.wrist.c || '#e2c06a', .9) : rgb(spec.wrist.c || '#e8c25a', 1.05); g.lineWidth = (spec.wrist.t === 'cuffs' ? .7 : .4) * u; g.beginPath(); g.moveTo(q[0] + n[0] / nl * wr * 1.2, q[1] + n[1] / nl * wr * 1.2); g.lineTo(q[0] - n[0] / nl * wr * 1.2, q[1] - n[1] / nl * wr * 1.2); g.stroke(); }
    const grip = lerp2(W, T, .4); out.hands[side ? (s > 0 ? 1 : 0) : s > 0 ? 1 : 0] = grip;
  };
  // draw order: what's furthest from us first
  const behind = ar => side ? ar.s < 0 : ar.z < -1.6 * u && !seated;
  for (const ar of arms) if (behind(ar)) drawArm(ar);
  const legOrder = side ? [legs[0], legs[1]] : legs.slice().sort((a, b) => (back ? b.K3[2] - a.K3[2] : a.K3[2] - b.K3[2]));
  if (seated && geo.seat && !side && !back && !geo.ground) { // LIVES: the shade under the seat, between and behind the shins: the lap reads as a ledge
    const [l0, l1] = legs, x0 = Math.min(l0.K[0], l1.K[0]) - B.knee * u * 1.6, x1 = Math.max(l0.K[0], l1.K[0]) + B.knee * u * 1.6, y0 = Math.min(l0.K[1], l1.K[1]), y1 = Math.max(l0.A[1], l1.A[1]);
    const UG = g.createLinearGradient(0, y0, 0, y1); UG.addColorStop(0, 'rgba(40,22,26,.46)'); UG.addColorStop(.7, 'rgba(40,22,26,.3)'); UG.addColorStop(1, 'rgba(40,22,26,0)'); g.fillStyle = UG;
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y0); g.lineTo(x1 - .8 * u, y1); g.lineTo(x0 + .8 * u, y1); g.closePath(); g.fill(); }
  if (!(seated && back)) for (const l of legOrder) drawLeg(l);

  // ---- the torso ----
  skinFill(g, tube(g, [[cx + (side ? .3 * u : 0), ny - 3.2 * u], [cx + (side ? .3 * u : 0), shY + .6 * u]], [B.neck * u * (side ? .9 : 1), B.neck * u * (side ? .95 : 1.05)]), skin, cx - 3 * u, cx + 3 * u); // the neck, under the chin
  const body = torso(shY - .6 * u, crotchY);
  skinFill(g, body, skin, bx0, bx1);
  if (!top || top.bikini || top.len === 'onepiece' || top.cropped || top.neck !== 'crew') { // a little modelling on bare skin: collarbones, the line under the bust
    g.strokeStyle = rgb(skin, .78, .4); g.lineWidth = .3 * u; g.lineCap = 'round'; g.beginPath(); if (!side && !back) for (const s of [-1, 1]) { g.moveTo(cx + s * 1.2 * u, shY + .9 * u); g.quadraticCurveTo(cx + s * 3.2 * u, shY + .5 * u, cx + s * (B.sh - 2.2) * u, shY + 1.1 * u); }
    if (back && !side) { g.moveTo(cx, shY + 2 * u); g.lineTo(cx, waistY); } g.stroke(); g.lineCap = 'butt'; }
  // what covers the hips: briefs, trunks, shorts, the top of trousers
  if (lower.kind === 'briefs') { const bp = torso(hipY - 1.8 * u, crotchY + .6 * u, .15 * u, k => k > 28 ? lerp(1, .55, (k - 28) / 3) : 1); cloth(g, bp, lower.c, bx0, bx1); if (!top || top.len !== 'onepiece') printOn(g, bp, lower.pat, lower.patC, bx0, hipY - 2 * u, bx1, crotchY + u, 1.4 * u, lower.c); }
  if (lower.kind === 'trunks' || lower.kind === 'shorts' || lower.kind === 'trousers') { const t0 = lower.kind === 'trunks' ? hipY - 2.4 * u : waistY + .6 * u, bp = torso(t0, crotchY + 1.2 * u, .3 * u);
    cloth(g, bp, lower.c, bx0, bx1); printOn(g, bp, lower.pat, lower.patC, bx0, t0, bx1, crotchY + u, 1.6 * u, lower.c);
    if (lower.kind !== 'trunks' && !side) { g.strokeStyle = rgb(lower.c, .7, .45); g.lineWidth = .22 * u; g.beginPath(); g.moveTo(cxAt(crotchY), waistY + 2 * u); g.lineTo(cxAt(crotchY), crotchY); g.stroke(); } }
  // the top / bodice
  if (top) {
    const bottom0 = top.bikini ? bustY + 2.4 * u : top.len === 'onepiece' ? crotchY + .6 * u : top.cropped ? waistY - 1.5 * u : lower.kind === 'skirt' ? waistY + .8 * u : lower.kind === 'trousers' || lower.kind === 'shorts' ? waistY + (top.loose ? 5 : 1.6) * u : hipY + 1 * u;
    const nk = top.neck, bare = nk === 'strapless' || nk === 'sweetheart' || nk === 'halter';
    const neckTop = bare ? bustY - (nk === 'halter' ? 2.6 : 2.2) * u : nk === 'straps' ? bustY - 2.6 * u : nk === 'scoop' || nk === 'square' ? shY + 2.4 * u : nk === 'boat' ? shY + .9 * u : nk === 'bardot' ? shY + 2.2 * u : shY - .3 * u;
    const narrow = nk === 'straps' || bare || nk === 'scoop' || nk === 'square', gk = nk === 'bardot' ? (k => k < 6 ? 1.07 : 1) : narrow ? (k => k < 8 ? lerp(nk === 'halter' ? .7 : .8, 1, sm(k, 3, 8)) : 1) : top.loose ? 1.1 : 1;
    const shape = torso(neckTop, bottom0, .22 * u, gk, back || side ? 0 : nk === 'sweetheart' ? 1.4 * u : nk === 'scoop' ? 1.1 * u : nk === 'v' ? 0 : 0);
    if (top.bikini) { // two triangles and a string
      const bw = B.bust / 6.7; if (!back) for (const s2 of side ? [1] : [-1, 1]) { const ox = side ? c0 + 1.6 * u : cxAt(bustY); cloth(g, poly(g, [[ox + s2 * .4 * u * bw + (side ? 1.4 * u : 0), bustY + 1.6 * u], [ox + s2 * 2.6 * u * bw + (side ? 1.8 * u : 0), bustY - 2.2 * u], [ox + s2 * 4.6 * u * bw * (side ? .62 : 1) + (side ? 1.8 * u : 0), bustY + 1.6 * u]]), top.c, ox - 5 * u, ox + 5 * u, { lw: .3 }); }
      const [l, r] = edges(bustY + 1.3 * u); g.strokeStyle = rgb(top.c, .85); g.lineWidth = .4 * u; g.beginPath(); g.moveTo(l, bustY + 1.3 * u); g.lineTo(r, bustY + 1.3 * u); g.stroke();
    } else {
      cloth(g, shape, top.c, bx0, bx1, { sheen: top.sheen });
      printOn(g, shape, top.pat, top.patC, bx0 - 2 * u, neckTop + (top.pat === 'stripe' || top.pat === 'breton' ? 1 * u : 0), bx1 + 2 * u, bottom0, 1.6 * u, top.c);
      if (top.sequins) sparkle(g, shape, bx0, neckTop, bx1, bottom0, 40);
      if (!side) { const V = g.createLinearGradient(0, bustY + 1 * u, 0, bustY + 3.5 * u); V.addColorStop(0, 'rgba(40,20,30,0)'); V.addColorStop(.5, 'rgba(40,20,30,.07)'); V.addColorStop(1, 'rgba(40,20,30,0)'); g.fillStyle = V; shape(); g.fill(); } // the soft shadow under the bust
      if (nk === 'halter' && !back) { g.strokeStyle = rgb(top.c, .9); g.lineWidth = .45 * u; g.beginPath(); for (const s2 of side ? [1] : [-1, 1]) { g.moveTo(cx + s2 * B.sh * .4 * u, neckTop + .4 * u); g.lineTo(cx + s2 * .9 * u, shY - 1.2 * u); } g.stroke(); }
      if (nk === 'bardot' && !back) { g.strokeStyle = rgb(top.c, 1.1, .8); g.lineWidth = .4 * u; const [l, r] = edges(neckTop, 1.07); g.beginPath(); g.moveTo(l, neckTop + .2 * u); g.quadraticCurveTo(cx, neckTop + .9 * u, r, neckTop + .2 * u); g.stroke(); }
      if (nk === 'straps' && !back) { g.strokeStyle = rgb(top.c, .9); g.lineWidth = .35 * u; g.beginPath(); for (const s2 of side ? [1] : [-1, 1]) { g.moveTo(cx + s2 * B.sh * .42 * u, neckTop); g.lineTo(cx + s2 * B.sh * .55 * u, shY + .6 * u); } g.stroke(); }
      if (nk === 'straps' && back) { g.strokeStyle = rgb(top.c, .9); g.lineWidth = .35 * u; g.beginPath(); for (const s2 of [-1, 1]) { g.moveTo(cx + s2 * B.sh * .42 * u, neckTop); g.lineTo(cx + s2 * B.sh * .55 * u, shY + .6 * u); } g.stroke(); }
      if (!back && !side) neckline(g, top, cx, shY, u, skin, m, B.neck);
      if (top.len !== 'onepiece' && lower.kind !== 'skirt' && !top.cropped) { const [l, r] = edges(bottom0 - .3 * u); g.strokeStyle = rgb(top.c, .8, .5); g.lineWidth = .3 * u; g.beginPath(); g.moveTo(l + .4 * u, bottom0 - .2 * u); g.quadraticCurveTo((l + r) / 2, bottom0 + .5 * u, r - .4 * u, bottom0 - .2 * u); g.stroke(); }
    }
  }
  // how the cloth below the hips moves: where the legs are at a height (to push a hem out), and the swish that follows the hips
  const legAt = (l, y) => { const q = y <= l.K[1] ? (y - l.H[1]) / ((l.K[1] - l.H[1]) || 1) : 1 + (y - l.K[1]) / ((l.A[1] - l.K[1]) || 1), a = q <= 1 ? l.H3 : l.K3, b = q <= 1 ? l.K3 : l.A3, t = clamp(q <= 1 ? q : q - 1, 0, 1); return [lerp(a[0], b[0], t), lerp(a[2], b[2], t)]; };
  const swish = gait ? -B.sway * 1.5 * amp * u * Math.sin(ph - .1 * Math.PI - .75) : 0;
  const hemOf = (hem, fl0, flare) => { // -> { l, r, yl, yr, yc } the hem's corners and its lowest point, pushed by the legs
    if (seated) return null;
    if (side) { let f = fl0 * .85, b = -fl0 * .95; for (const l of legs) { const [, z] = legAt(l, hem), w = B.thigh * u * .7 + .6 * u; f = Math.max(f, z + w); b = Math.min(b, z - w); }
      const lag = gait ? -.7 * u * amp * Math.sin(2 * ph) : 0; return { l: c0 + b + lag, r: c0 + f + lag * .5, yl: hem - .5 * u, yr: hem - .6 * u - Math.max(0, legs[1].lift + legs[0].lift) * .12, yc: hem + .9 * u }; }
    let lw = fl0, rw = fl0, zf = 0; for (const l of legs) { const [x, z] = legAt(l, hem), w = B.thigh * u * .75 + .8 * u; if (x < 0) lw = Math.max(lw, -x + w); else rw = Math.max(rw, x + w); zf = Math.max(zf, back ? -z : z); }
    const tip = gait ? (legs[0].K3[2] - legs[1].K3[2]) / (2 * A || 1) : 0;
    return { l: cx - lw + swish, r: cx + rw + swish, yl: hem - .6 * u + (back ? -1 : 1) * tip * .9 * u * flare, yr: hem - .6 * u - (back ? -1 : 1) * tip * .9 * u * flare, yc: hem + 1.4 * u + zf * D * .8 };
  };
  // a skirt, from the waist, swinging with the stride
  if (lower.kind === 'skirt') skirt(lower, waistY, Math.min(feet - .4 * u, ny0 + (feet - ny0) * ((lower.hem - .2) / .8)), lower.flare || 1, false);
  function skirt(L0, top0, hem, flare, coat) {
    const [wl, wr] = edges(top0, coat ? 1.12 : 1), [hl, hr] = edges(hipY, coat ? 1.18 : 1.04), fl0 = (B.hi * u + (hem - hipY) * .12 * flare) * (side ? .8 : 1);
    if (seated) return seatSkirt(L0, top0, hem, coat);
    const h = hemOf(hem, fl0, flare); const c = L0.c;
    // in profile the cloth also has to clear a knee coming through above the hem: its edges, sampled down from the hips
    let F = null, Bk = null; if (side && gait && hem > hipY + 4 * u) { F = []; Bk = []; for (let i = 1; i <= 3; i++) { const t = i / 4, y = lerp(hipY, hem, t); let f = lerp(hr + .3 * u, h.r, t * t), b = lerp(hl - .3 * u, h.l, t * t);
      for (const l of legs) { const [, z] = legAt(l, y), w = B.thigh * u * (1 - t * .45) + .5 * u; f = Math.max(f, c0 + z + w); b = Math.min(b, c0 + z - w); } F.push([f, y]); Bk.push([b, y]); } }
    const via = (P, x1, y1) => { let px = P[0][0], py = P[0][1]; for (let i = 1; i < P.length; i++) { g.quadraticCurveTo(px, py, (px + P[i][0]) / 2, (py + P[i][1]) / 2); px = P[i][0]; py = P[i][1]; } g.quadraticCurveTo(px, py, x1, y1); };
    const sk = () => { g.beginPath(); g.moveTo(wl, top0); g.lineTo(wr, top0);
      if (F) { g.quadraticCurveTo(hr + .3 * u, hipY, (hr + .3 * u + F[0][0]) / 2, (hipY + F[0][1]) / 2); via(F, h.r, h.yr); } else g.quadraticCurveTo(hr + .3 * u, hipY, h.r, h.yr);
      g.quadraticCurveTo((h.l + h.r) / 2 + (side ? (h.r - h.l) * .15 : 0), h.yc + (side ? .4 * u : 0), h.l, h.yl);
      if (Bk) { const R2 = Bk.slice().reverse(); g.lineTo(h.l, h.yl); via(R2, (hl - .3 * u + Bk[0][0]) / 2, (hipY + Bk[0][1]) / 2); g.quadraticCurveTo(hl - .3 * u, hipY, wl, top0); } else g.quadraticCurveTo(hl - .3 * u, hipY, wl, top0); g.closePath(); };
    cloth(g, sk, c, Math.min(h.l, hl), Math.max(h.r, hr), { sheen: L0.sheen });
    printOn(g, sk, L0.pat, L0.patC, h.l - 2 * u, top0, h.r + 2 * u, h.yc + 2 * u, 1.6 * u, c);
    // folds from the hips to the hem, following its swing
    g.strokeStyle = rgb(c, lum(c) < .25 ? 1.8 : .76, .5); g.lineWidth = .28 * u; g.beginPath();
    for (const t of L0.pleats ? [-.8, -.4, 0, .4, .8] : [-.55, -.1, .4]) { const x0 = lerp((wl + wr) / 2, t < 0 ? wl : wr, Math.abs(t)), x1 = lerp((h.l + h.r) / 2, t < 0 ? h.l : h.r, Math.abs(t) * .95), y1 = lerp(h.yc - .6 * u, t < 0 ? h.yl : h.yr, Math.abs(t));
      g.moveTo(x0, top0 + 2.5 * u); g.quadraticCurveTo(lerp(x0, x1, .5) + swish * .3, (top0 + hem) / 2, x1, y1 - .5 * u); } g.stroke();
    // a long skirt drapes over the knee coming through: a soft light down from it
    if (!side && hem > legs[0].K[1] + 2 * u && gait) for (const l of legs) { const zt = back ? -l.K3[2] : l.K3[2]; if (zt < .5 * u) continue; const a = Math.min(1, zt / (6 * u)), x0 = l.K[0] + swish * .4, y0 = l.K[1] - 2 * u;
      const HG = g.createLinearGradient(x0 - 2.4 * u, 0, x0 + 2.4 * u, 0); HG.addColorStop(0, rgb(c, 1, 0)); HG.addColorStop(.45, rgb(c, lum(c) < .25 ? 1.9 : 1.18, .55 * a)); HG.addColorStop(1, rgb(c, 1, 0));
      g.save(); sk(); g.clip(); g.fillStyle = HG; g.beginPath(); g.moveTo(x0 - 1.2 * u, y0); g.lineTo(x0 + 1.2 * u, y0); g.lineTo(x0 + 2.6 * u + swish * .3, hem + 2 * u); g.lineTo(x0 - 2.6 * u + swish * .3, hem + 2 * u); g.closePath(); g.fill(); g.restore(); }
    // the hem catches the light, its underside in shade
    g.strokeStyle = rgb(c, .62, .45); g.lineWidth = .3 * u; g.beginPath(); g.moveTo(h.l, h.yl); g.quadraticCurveTo((h.l + h.r) / 2 + (side ? (h.r - h.l) * .15 : 0), h.yc + (side ? .4 * u : 0), h.r, h.yr); g.stroke();
    if (L0.sequins) sparkle(g, sk, h.l, top0, h.r, hem, 60);
  }
  function seatSkirt(L0, top0, hem, coat) { // seated: over the lap to the hem (to the knee, or down the shins, or to the floor)
    const c = L0.c, frac = clamp(((L0.hem ?? .985) - .5) / .2, .3, 2.45), drop = clamp((frac - 1) / 1.4, 0, 1), [wl, wr] = edges(top0, coat ? 1.12 : 1);
    if (side) { const l = legs[1], K = l.K, H = l.H, ft = Math.min(1, frac), hx = lerp(H[0], K[0], ft) + (frac > 1 ? 1.2 * u : .6 * u), long = frac > 1, low = long ? lerp(K[1], floor - .5 * u, drop) : K[1] + 1.2 * u;
      const sk = () => { g.beginPath(); g.moveTo(wl, top0); g.lineTo(wr, top0); g.quadraticCurveTo(wr + 1 * u, H[1] - 3 * u, hx - 2 * u, lerp(H[1], K[1], ft) - B.thigh * u * 1.05); g.lineTo(hx + (long ? 1.6 * u : 0), long ? K[1] - 1 * u : lerp(H[1], K[1], ft) + .2 * u); if (long) { g.lineTo(K[0] + 3.2 * u, low); g.lineTo(K[0] - 2.5 * u, low + .3 * u); } g.lineTo(lerp(H[0], K[0], ft * .5), H[1] + B.thigh * u * 1.1); g.lineTo(edges(crotchY)[0] - .4 * u, H[1] + B.thigh * u * .9); g.closePath(); };
      cloth(g, sk, c, wl, hx + 3 * u, { sheen: L0.sheen }); printOn(g, sk, L0.pat, L0.patC, wl - 2 * u, top0, hx + 4 * u, low + 2 * u, 1.6 * u, c); return; }
    const [l, r] = [legs[0], legs[1]], ft = Math.min(1, frac), yk = lerp(l.H[1], l.K[1], ft), long = frac > 1, low = long ? lerp(l.K[1] + 1 * u, floor - .5 * u, drop) : yk, wk = Math.abs(r.K[0] - l.K[0]) / 2 + B.knee * u * 1.6 + (long ? drop * 4 * u : 0);
    const sk = () => { g.beginPath(); g.moveTo(wl, top0); g.lineTo(wr, top0); g.quadraticCurveTo(wr + 2.4 * u, hipY, cx + wk + .4 * u, low - .6 * u); g.quadraticCurveTo(cx, low + (long ? 1 : 1.6) * u, cx - wk - .4 * u, low - .6 * u); g.quadraticCurveTo(wl - 2.4 * u, hipY, wl, top0); g.closePath(); };
    if (!back) { cloth(g, sk, c, cx - wk, cx + wk, { sheen: L0.sheen }); printOn(g, sk, L0.pat, L0.patC, cx - wk - 2 * u, top0, cx + wk + 2 * u, low + 2 * u, 1.6 * u, c); g.strokeStyle = rgb(c, .7, .45); g.lineWidth = .28 * u; g.beginPath(); g.moveTo(cx, hipY); g.lineTo(cx, low); g.stroke(); }
    else { const bs = torso(top0, crotchY + 1.5 * u, .4 * u, 1.06); cloth(g, bs, c, bx0, bx1); }
  }
  // a coat or jacket over everything, open down the front; a long one swings like a skirt below the waist
  if (outer) {
    const long = outer.len === 'long', bot = long ? Math.min(feet - 6 * u, ny0 + (feet - ny0) * .76) : hipY + 2 * u, wide = outer.kind === 'fur' ? 1.16 : 1.08;
    const paint = () => { const coat = torso(shY - .5 * u, long ? waistY + .4 * u : bot, .45 * u, k => k < 6 ? 1 + (wide - 1) * .4 : k < 16 ? lerp(1 + (wide - 1) * .4, 1.1, (k - 6) / 10) : 1.12);
      cloth(g, coat, outer.c, bx0, bx1); if (long) skirt({ c: outer.c, hem: (bot - ny0) / (feet - ny0) * .8 + .2 }, waistY, bot, 1.15, true); };
    if (outer.open && !back && !side) { g.save(); g.beginPath(); g.rect(cx - 50 * u, 0, 50 * u - 1.7 * u, 1e4); g.rect(cx + 1.7 * u, 0, 50 * u, 1e4); g.clip('evenodd'); paint(); g.restore();
      g.strokeStyle = rgb(outer.c, .7); g.lineWidth = .35 * u; g.beginPath(); for (const s2 of [-1, 1]) { g.moveTo(cx + s2 * 2.7 * u, shY); g.lineTo(cx + s2 * 1.7 * u, bustY + 2.4 * u); } g.stroke(); } // lapels
    else paint();
    if (outer.kind === 'fur') { g.fillStyle = rgb(outer.c, 1.12, .7); for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; g.beginPath(); g.arc(cx + Math.cos(a) * B.sh * .8 * u, shY + 1 * u + Math.abs(Math.sin(a)) * 1.5 * u, .9 * u, 0, 7); g.fill(); } }
  }
  if (spec.jewel && !back) jewel(g, spec.jewel, cx, shY, u, side);
  // the arms in front of the body
  for (const ar of arms) if (!behind(ar)) drawArm(ar);
  if (spec.bag) bagOn(g, spec.bag, { cx, shY, hipY, waistY, shW: B.sh * u, hiW: B.hi * u, u, side, back, hands: out.hands });
  out.hold = arms.find(a => a.held) ? out.hands[1] : null;
}
const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// GLAM: a bag, worn the way that kind is worn: a shoulder bag on its strap at the hip, a tote over the shoulder,
// a clutch in the hand, a straw basket on the arm
function bagOn(g, b, o) {
  const { cx, shY, hipY, waistY, shW, hiW, u, side, back, hands } = o, s = back ? -1 : 1, c = b.c, edge = rgb(c, .62, .7);
  const rr = (x, y, w, h, r) => () => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  if (b.t === 'clutch') { const [hx, hy] = hands[1] || [cx + s * (hiW + 1.4 * u), hipY]; const x = hx - 1.7 * u + (side ? 1 * u : 0), y = hy - 1.6 * u; cloth(g, rr(x, y, 3.4 * u, 1.7 * u, .4 * u), c, x, x + 3.4 * u, { lw: .25 }); g.strokeStyle = edge; g.lineWidth = .18 * u; g.beginPath(); g.moveTo(x + .3 * u, y + .7 * u); g.lineTo(x + 3.1 * u, y + .7 * u); g.stroke(); return; }
  if (b.t === 'basket') { const [hx, hy] = hands[1] || [cx + s * (hiW + 1.4 * u), hipY]; const x = hx + (side ? .6 * u : 0), y = hy + 1.8 * u;
    g.strokeStyle = rgb('#b88a50', .9); g.lineWidth = .32 * u; g.beginPath(); g.ellipse(x, y - 1.4 * u, 1.7 * u, 2.2 * u, 0, Math.PI, 0); g.stroke();
    cloth(g, () => { g.beginPath(); g.moveTo(x - 2.3 * u, y - 1.4 * u); g.lineTo(x + 2.3 * u, y - 1.4 * u); g.lineTo(x + 1.8 * u, y + 1.4 * u); g.lineTo(x - 1.8 * u, y + 1.4 * u); g.closePath(); }, c || '#d8b07a', x - 2.3 * u, x + 2.3 * u, { lw: .25 });
    g.strokeStyle = 'rgba(120,80,40,.35)'; g.lineWidth = .16 * u; g.beginPath(); for (const k of [-.7, 0, .7]) { g.moveTo(x - 2.1 * u, y + k * u); g.lineTo(x + 2.1 * u, y + k * u); } g.stroke(); return; }
  const tote = b.t === 'tote', px = side ? cx - .6 * u : cx + s * (hiW + (tote ? 1.1 : 1.6) * u), py = tote ? waistY + 2.5 * u : hipY - .4 * u, w = (tote ? 4.4 : 3.4) * u, h = (tote ? 4.2 : 2.6) * u;
  g.strokeStyle = rgb(c, .7); g.lineWidth = (tote ? .45 : .26) * u; g.beginPath();
  if (side) { g.moveTo(cx + .2 * u, shY + .4 * u); g.lineTo(px, py); } else if (tote) { g.moveTo(cx + s * shW * .62, shY + .6 * u); g.lineTo(px - w * .3, py); g.moveTo(cx + s * shW * .82, shY + 1 * u); g.lineTo(px + w * .3, py); } else { g.moveTo(cx - s * shW * .5, shY + .4 * u); g.lineTo(px, py); }
  g.stroke();
  const P = rr(px - w / 2, py, w, h, (tote ? .5 : .7) * u); cloth(g, P, c, px - w / 2, px + w / 2, { lw: .25 });
  if (!tote) { g.strokeStyle = edge; g.lineWidth = .18 * u; g.beginPath(); g.moveTo(px - w / 2 + .2 * u, py + 1.1 * u); g.quadraticCurveTo(px, py + 1.6 * u, px + w / 2 - .2 * u, py + 1.1 * u); g.stroke(); g.fillStyle = '#e8c25a'; g.fillRect(px - .25 * u, py + 1.1 * u, .5 * u, .4 * u); }
}

function neckline(g, top, cx, shY, u, skin, m, nw = 2.15) {
  const c = top.c, n = nw * u;
  if (top.neck === 'collar') { // shirt collar points and an open V
    skinFill(g, poly(g, [[cx - 1.6 * u, shY - .2 * u], [cx + 1.6 * u, shY - .2 * u], [cx, shY + (m ? 3.6 : 4.6) * u]]), skin, cx - 2 * u, cx + 2 * u);
    g.fillStyle = rgb(c, 1.12); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * .6 * u, shY - .6 * u); g.lineTo(cx + s * 3.2 * u, shY - .2 * u); g.lineTo(cx + s * 1.4 * u, shY + 2.4 * u); g.closePath(); g.fill(); }
  } else if (top.neck === 'v') skinFill(g, poly(g, [[cx - 2 * u, shY - .2 * u], [cx + 2 * u, shY - .2 * u], [cx, shY + 5.6 * u]]), skin, cx - 2 * u, cx + 2 * u);
  else if (top.neck === 'crew') { g.strokeStyle = rgb(c, .78); g.lineWidth = .45 * u; g.beginPath(); g.ellipse(cx, shY - .1 * u, n + .45 * u, 1.1 * u, 0, .1, Math.PI - .1); g.stroke(); }
  else if (top.neck === 'turtle') cloth(g, poly(g, [[cx - n - .35 * u, shY - 3 * u], [cx + n + .35 * u, shY - 3 * u], [cx + n + .65 * u, shY + .6 * u], [cx - n - .65 * u, shY + .6 * u]]), c, cx - n - u, cx + n + u);
  else if (top.neck === 'boat') { g.strokeStyle = rgb(c, .78); g.lineWidth = .4 * u; g.beginPath(); g.moveTo(cx - 4.6 * u, shY + 1 * u); g.quadraticCurveTo(cx, shY + 2.2 * u, cx + 4.6 * u, shY + 1 * u); g.stroke(); }
}
function jewel(g, j, cx, shY, u, side) {
  if (j.t === 'pearls') { g.fillStyle = '#fbf6ee'; for (let i = -4; i <= 4; i++) { g.beginPath(); g.arc(cx + i * .6 * u, shY + .6 * u + (1 - Math.cos(i / 4.5)) * -1.4 * u + 1.2 * u, .32 * u, 0, 7); g.fill(); } }
  else if (j.t === 'gold_chain' || j.t === 'chains' || j.t === 'cross' || j.t === 'sapphire') { g.strokeStyle = '#e8c25a'; g.lineWidth = .22 * u; g.beginPath(); g.moveTo(cx - 2.2 * u, shY - .2 * u); g.quadraticCurveTo(cx, shY + 3 * u, cx + 2.2 * u, shY - .2 * u); g.stroke(); if (j.t !== 'gold_chain' && j.t !== 'chains') { g.fillStyle = j.t === 'sapphire' ? '#2f5ab0' : '#e8c25a'; g.beginPath(); g.arc(cx, shY + 2.4 * u, .45 * u, 0, 7); g.fill(); } }
  else if (j.t === 'scarf') { g.fillStyle = rgb(j.c || '#c9617a'); g.beginPath(); g.ellipse(cx, shY + .4 * u, 3 * u, 1.3 * u, 0, 0, 7); g.fill(); }
  else if (j.t === 'bow_tie' || j.t === 'tie') { g.fillStyle = rgb(j.c || '#1d1a1c'); if (j.t === 'tie') { g.beginPath(); g.moveTo(cx - .6 * u, shY); g.lineTo(cx + .6 * u, shY); g.lineTo(cx + .9 * u, shY + 8 * u); g.lineTo(cx, shY + 9 * u); g.lineTo(cx - .9 * u, shY + 8 * u); g.fill(); } else { g.beginPath(); g.moveTo(cx, shY + .6 * u); g.lineTo(cx - 1.6 * u, shY - .2 * u); g.lineTo(cx - 1.6 * u, shY + 1.4 * u); g.closePath(); g.moveTo(cx, shY + .6 * u); g.lineTo(cx + 1.6 * u, shY - .2 * u); g.lineTo(cx + 1.6 * u, shY + 1.4 * u); g.closePath(); g.fill(); } }
}
// GLAM: earrings on a portrait, hung from each lobe (lobes: [[x, y], [x, y]] in the 360x480 face picture). Drawn over the
// painted head; the caller masks out any hair that falls over them.
export function drawEarrings(g, e, lobes) {
  if (!e) return; const t = e.t, gold = e.c || '#e2b84a';
  lobes.forEach(([x, y], i) => {
    const glint = (X, Y, r) => { g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(X - r * .35, Y - r * .35, r * .35, 0, 7); g.fill(); };
    if (t === 'hoops') { g.strokeStyle = rgb(gold, .78); g.lineWidth = 3; g.beginPath(); g.ellipse(x, y + 11, 8, 11, 0, 0, 7); g.stroke(); g.strokeStyle = rgb(gold, 1.25, .9); g.lineWidth = 1.4; g.beginPath(); g.ellipse(x - .6, y + 10.5, 8, 11, 0, 2.2, 4.4); g.stroke(); return; }
    const stud = (c, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y + 1, r, 0, 7); g.fill(); glint(x, y + 1, r); };
    if (t === 'pearl') { g.fillStyle = rgb(gold, .9); g.beginPath(); g.arc(x, y, 1.8, 0, 7); g.fill(); const P = g.createRadialGradient(x - 1.5, y + 5, .5, x, y + 7, 5); P.addColorStop(0, '#ffffff'); P.addColorStop(1, '#e6dccc'); g.fillStyle = P; g.beginPath(); g.arc(x, y + 7, 4.6, 0, 7); g.fill(); return; }
    if (t === 'diamond') { stud('rgba(240,248,255,.98)', 3.4); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = .8; g.beginPath(); g.moveTo(x - 6, y + 1); g.lineTo(x + 6, y + 1); g.moveTo(x, y - 5); g.lineTo(x, y + 7); g.stroke(); g.fillStyle = 'rgba(240,248,255,.95)'; g.beginPath(); g.moveTo(x, y + 6); g.quadraticCurveTo(x + 4, y + 11, x, y + 15); g.quadraticCurveTo(x - 4, y + 11, x, y + 6); g.fill(); return; }
    if (t === 'gold' || t === 'drops') { g.strokeStyle = rgb(gold, .9); g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + (t === 'drops' ? 16 : 6)); g.stroke(); const Y = y + (t === 'drops' ? 20 : 10), L = g.createRadialGradient(x - 1.5, Y - 2, .5, x, Y, 6); L.addColorStop(0, '#fff2c0'); L.addColorStop(1, rgb(gold, .8)); g.fillStyle = L; g.beginPath(); g.moveTo(x, Y - 5); g.quadraticCurveTo(x + 5, Y + 1, x, Y + 6); g.quadraticCurveTo(x - 5, Y + 1, x, Y - 5); g.fill(); return; }
    if (t === 'silver_stud') return stud('#dce0e6', 2.6);
    if (t === 'mismatched') return stud(i ? '#7fb6d6' : '#e8a0c0', 3);
    stud(rgb(gold), 2.6);
  });
}

// ---- a portrait from the shoulders up (face pictures are 360x480, faces aligned: chin near y 282) ----
// geo: { cx, sex }. Draws the neck, shoulders and the neckline of whatever they wear.
export function drawBust(g, spec, geo, skin) {
  const { cx, sex } = geo, m = sex === 'm', top = spec.top, outer = spec.outer, swim = spec.swim;
  const nw = m ? 25 : 19, shX = m ? 140 : 108, shY = m ? 352 : 356, baseX = m ? 165 : 138;
  const shoulders = (grow = 0) => () => { g.beginPath(); g.moveTo(cx - nw - 2 - grow, 300); g.bezierCurveTo(cx - nw - 6 - grow, 330, cx - shX * .55 - grow, 334 - grow, cx - shX - grow, shY - grow * .4);
    g.bezierCurveTo(cx - shX - 18 - grow, shY + 10, cx - baseX - grow, 420, cx - baseX - grow, 520); g.lineTo(cx + baseX + grow, 520); g.bezierCurveTo(cx + baseX + grow, 420, cx + shX + 18 + grow, shY + 10, cx + shX + grow, shY - grow * .4);
    g.bezierCurveTo(cx + shX * .55 + grow, 334 - grow, cx + nw + 6 + grow, 330, cx + nw + 2 + grow, 300); g.closePath(); };
  // neck and shoulders, softly lit, with a hint of collarbones
  const S = g.createLinearGradient(cx - baseX, 0, cx + baseX, 0); S.addColorStop(0, rgb(skin, .84)); S.addColorStop(.42, rgb(skin, 1.05)); S.addColorStop(.6, rgb(skin, 1.02)); S.addColorStop(1, rgb(skin, .82));
  g.fillStyle = S; g.beginPath(); g.moveTo(cx - nw, 236); g.lineTo(cx + nw, 236); g.lineTo(cx + nw + 2, 312); g.lineTo(cx - nw - 2, 312); g.closePath(); g.fill();
  g.save(); g.translate(0, -24); g.fillStyle = S; shoulders()(); g.fill();
  const N = g.createLinearGradient(0, 270, 0, 318); N.addColorStop(0, rgb(skin, .78, .55)); N.addColorStop(1, rgb(skin, .78, 0)); g.fillStyle = N; g.fillRect(cx - nw - 2, 270, nw * 2 + 4, 48); // shadow under the jaw
  g.strokeStyle = rgb(skin, .82, .45); g.lineWidth = 2.2; g.lineCap = 'round'; g.beginPath(); for (const s of [-1, 1]) { g.moveTo(cx + s * 12, 344); g.quadraticCurveTo(cx + s * 40, 336, cx + s * (m ? 78 : 66), 342); } g.stroke();
  g.restore();
  if (!top && !outer) return;
  g.save(); g.translate(0, -24);
  // the neckline: the top edge of the cloth, by kind
  const kind = top?.bikini ? 'bikini' : top?.neck || 'crew';
  const edge = {
    crew: [[cx - 34, 318], [cx, 340], [cx + 34, 318]], turtle: [[cx - nw - 3, 290], [cx, 294], [cx + nw + 3, 290]], collar: [[cx - 26, 316], [cx, 384], [cx + 26, 316]],
    v: [[cx - 30, 318], [cx, 404], [cx + 30, 318]], scoop: [[cx - 62, 336], [cx, 392], [cx + 62, 336]], boat: [[cx - 92, 340], [cx, 352], [cx + 92, 340]],
    straps: [[cx - 76, 432], [cx, 426], [cx + 76, 432]], strapless: [[cx - 84, 428], [cx, 422], [cx + 84, 428]], bikini: null,
    square: [[cx - 54, 344], [cx, 396], [cx + 54, 344]], sweetheart: [[cx - 86, 424], [cx, 432], [cx + 86, 424]], halter: [[cx - 74, 430], [cx, 430], [cx + 74, 430]], bardot: [[cx - 160, 386], [cx, 392], [cx + 160, 386]],
  }[kind] || [[cx - 34, 318], [cx, 340], [cx + 34, 318]];
  const c = top?.c || outer?.c;
  const clothPath = (e, grow = 3) => () => { g.beginPath();
    if (kind === 'halter') { g.moveTo(cx - nw + 3, 300); g.quadraticCurveTo(cx - 30, 360, cx - 72, 426); g.lineTo(cx - baseX * .72, 520); g.lineTo(cx + baseX * .72, 520); g.lineTo(cx + 72, 426); g.quadraticCurveTo(cx + 30, 360, cx + nw - 3, 300); g.closePath(); return; }
    if (kind === 'bardot') { g.moveTo(cx - baseX - 30, 390); g.quadraticCurveTo(cx, 404, cx + baseX + 30, 390); g.lineTo(cx + baseX + 30, 520); g.lineTo(cx - baseX - 30, 520); g.closePath(); return; }
    g.moveTo(e[0][0], e[0][1]);
    if (kind === 'square') { g.lineTo(e[0][0], e[1][1]); g.lineTo(e[2][0], e[1][1]); g.lineTo(e[2][0], e[2][1]); }
    else if (kind === 'sweetheart') { g.quadraticCurveTo(cx - 44, 384, cx, e[1][1]); g.quadraticCurveTo(cx + 44, 384, e[2][0], e[2][1]); }
    else if (kind === 'collar' || kind === 'v') { g.lineTo(e[1][0], e[1][1]); g.lineTo(e[2][0], e[2][1]); } else g.quadraticCurveTo(e[1][0], e[1][1] + (e[1][1] - e[0][1]) * .9, e[2][0], e[2][1]);
    if (e[2][1] < 345) { g.bezierCurveTo(cx + shX * .55 + grow, Math.max(e[2][1], 334 - grow), cx + shX * .9, shY - 6, cx + shX + grow, shY - grow * .4); g.bezierCurveTo(cx + shX + 18 + grow, shY + 10, cx + baseX + grow, 420, cx + baseX + grow, 520); }
    else g.lineTo(cx + baseX * .78, 520);
    if (e[0][1] < 345) { g.lineTo(cx - baseX - grow, 520); g.bezierCurveTo(cx - baseX - grow, 420, cx - shX - 18 - grow, shY + 10, cx - shX - grow, shY - grow * .4); g.bezierCurveTo(cx - shX * .9, shY - 6, cx - shX * .55 - grow, Math.max(e[0][1], 334 - grow), e[0][0], e[0][1]); }
    else g.lineTo(cx - baseX * .78, 520);
    g.closePath(); };
  const paintCloth = (path, col, opts = {}) => {
    const dark = lum(col) < .25, G = g.createLinearGradient(cx - baseX, 0, cx + baseX, 0); G.addColorStop(0, rgb(col, dark ? .8 : .78)); G.addColorStop(.38, rgb(col, dark ? 1.6 : 1.08)); G.addColorStop(.62, rgb(col, 1)); G.addColorStop(1, rgb(col, .76));
    g.fillStyle = G; path(); g.fill();
    const V = g.createLinearGradient(0, 300, 0, 520); V.addColorStop(0, 'rgba(255,255,255,.12)'); V.addColorStop(1, 'rgba(0,0,0,.08)'); g.fillStyle = V; path(); g.fill();
    if (opts.sheen) { const H = g.createRadialGradient(cx - 40, 400, 4, cx - 40, 400, 90); H.addColorStop(0, 'rgba(255,255,255,.3)'); H.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = H; path(); g.fill(); }
    g.save(); path(); g.clip(); g.strokeStyle = rgb(col, dark ? 1.8 : .8, .35); g.lineWidth = 2; g.beginPath(); for (const t of [-1, 1]) { g.moveTo(cx + t * 70, 372); g.quadraticCurveTo(cx + t * 60, 430, cx + t * 74, 520); } g.stroke(); g.restore();
    g.strokeStyle = rgb(col, dark ? 1.9 : .62, .5); g.lineWidth = 1.6; path(); g.stroke();
  };
  const PS = { stripe: 22, breton: 22, pinstripe: 16, check: 18, dots: 22, floral: 36 };
  if (kind === 'bikini') { // straps over the shoulders, the top of two triangles at the bottom of the frame
    g.strokeStyle = rgb(top.c, .9); g.lineWidth = 4; g.beginPath(); for (const s of [-1, 1]) { g.moveTo(cx + s * 52, 446); g.quadraticCurveTo(cx + s * 50, 380, cx + s * 30, 318); } g.stroke();
    for (const s of [-1, 1]) { const tri = () => { g.beginPath(); g.moveTo(cx + s * 8, 520); g.lineTo(cx + s * 50, 440); g.lineTo(cx + s * 92, 520); g.closePath(); }; paintCloth(tri, top.c); printOn(g, tri, top.pat, top.patC, cx - 100, 430, cx + 100, 520, PS[top.pat] || 20, top.c); }
  } else if (top) {
    const p = clothPath(edge), sleeveless = top.sleeves === 'none' && !['straps', 'strapless', 'sweetheart', 'halter', 'bardot'].includes(kind);
    if (sleeveless) { g.save(); g.beginPath(); g.rect(-1e4, -1e4, 2e4, 2e4); for (const s of [-1, 1]) { const ax = cx + s * (kind === 'boat' ? 86 : kind === 'scoop' || kind === 'square' ? 70 : 64); g.moveTo(ax, 300); g.bezierCurveTo(ax + s * 2, 380, cx + s * (shX - 22), 440, cx + s * (shX - 6), 520); g.lineTo(cx + s * 400, 520); g.lineTo(cx + s * 400, 300); g.closePath(); } g.clip('evenodd'); }
    paintCloth(p, top.c, { sheen: top.sheen });
    printOn(g, p, top.pat, top.patC, cx - baseX - 40, edge[1][1] + (top.pat === 'stripe' || top.pat === 'breton' ? 8 : 0), cx + baseX + 40, 520, PS[top.pat] || 20, top.c);
    if (sleeveless) g.restore();
    if (kind === 'halter') { g.fillStyle = rgb(top.c, .92); g.beginPath(); g.moveTo(cx - nw - 1, 300); g.quadraticCurveTo(cx, 312, cx + nw + 1, 300); g.lineTo(cx + nw, 310); g.quadraticCurveTo(cx, 322, cx - nw, 310); g.closePath(); g.fill(); }
    if (kind === 'bardot') { g.strokeStyle = rgb(top.c, 1.14, .9); g.lineWidth = 3; g.beginPath(); for (let x = -baseX - 26; x < baseX + 26; x += 14) { const y = 392 + (1 - (x / (baseX + 30)) ** 2) * 6; g.moveTo(cx + x, y); g.quadraticCurveTo(cx + x + 7, y + 7, cx + x + 14, y + .5); } g.stroke(); }
    if (top.sleeves === 'puff' && kind !== 'bardot' && kind !== 'halter') for (const s of [-1, 1]) { const P = () => { g.beginPath(); g.ellipse(cx + s * (shX - 6), shY + 10, 36, 30, s * .35, 0, 7); }; paintCloth(P, top.c, { sheen: top.sheen }); g.strokeStyle = rgb(top.c, .78, .45); g.lineWidth = 1.6; g.beginPath(); for (const t of [-14, 0, 14]) { g.moveTo(cx + s * (shX - 8 + t), shY - 14); g.quadraticCurveTo(cx + s * (shX - 2 + t * 1.2), shY + 10, cx + s * (shX - 8 + t), shY + 34); } g.stroke(); }
    if (top.sequins) { g.save(); p(); g.clip(); for (let i = 0; i < 160; i++) { const x = cx - baseX + ((i * 61.8) % 100) / 100 * baseX * 2, y = 330 + ((i * 38.2) % 100) / 100 * 160; g.fillStyle = `rgba(255,255,255,${.25 + (i % 4) * .15})`; g.fillRect(x, y, 2, 2); } g.restore(); }
    if (kind === 'straps') { g.strokeStyle = rgb(top.c, .92); g.lineWidth = 4; g.beginPath(); for (const s of [-1, 1]) { g.moveTo(cx + s * 56, 436); g.quadraticCurveTo(cx + s * 60, 380, cx + s * 64, 338); } g.stroke(); }
    if (kind === 'collar') { g.fillStyle = rgb(top.c, 1.12); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * 22, 300); g.lineTo(cx + s * 66, 330); g.lineTo(cx + s * 16, 372); g.closePath(); g.fill(); g.strokeStyle = rgb(top.c, .7, .5); g.lineWidth = 1.4; g.stroke(); }
      g.fillStyle = rgb(top.c, .7); for (let y = 400; y < 520; y += 30) { g.beginPath(); g.arc(cx, y, 3, 0, 7); g.fill(); } }
    if (kind === 'turtle') { g.strokeStyle = rgb(top.c, .78, .5); g.lineWidth = 1.6; g.beginPath(); for (const y of [304, 318, 332]) { g.moveTo(cx - nw - 3, y); g.quadraticCurveTo(cx, y + 6, cx + nw + 3, y); } g.stroke(); }
  }
  if (outer) { // a coat or jacket, open, with lapels; fur gets a soft collar
    for (const s of [-1, 1]) {
      const p = () => { g.beginPath(); g.moveTo(cx + s * (nw + 6), 304); g.bezierCurveTo(cx + s * (nw + 10), 330, cx + s * shX * .55, 334 - 6, cx + s * (shX + 6), shY - 3); g.bezierCurveTo(cx + s * (shX + 26), shY + 10, cx + s * (baseX + 8), 420, cx + s * (baseX + 8), 520); g.lineTo(cx + s * 34, 520); g.lineTo(cx + s * 30, 420); g.lineTo(cx + s * (nw + 4), 318); g.closePath(); };
      paintCloth(p, outer.c);
      if (outer.kind !== 'fur' && outer.kind !== 'cardigan' && outer.kind !== 'robe') { g.fillStyle = rgb(outer.c, lum(outer.c) < .25 ? 1.5 : 1.1); g.beginPath(); g.moveTo(cx + s * (nw + 6), 306); g.lineTo(cx + s * 70, 346); g.lineTo(cx + s * 52, 360); g.lineTo(cx + s * 34, 430); g.lineTo(cx + s * 28, 420); g.closePath(); g.fill(); }
    }
    if (outer.kind === 'fur') { for (let i = 0; i < 46; i++) { const a = Math.PI * (i / 45), x = cx - Math.cos(a) * (66 + (i % 3) * 6), y = 318 + Math.sin(a) * -4 + (i % 4) * 4 + Math.abs(Math.cos(a)) * 30; g.fillStyle = rgb(outer.c, .9 + (i % 3) * .1, .85); g.beginPath(); g.arc(x, y, 12 + (i % 3) * 3, 0, 7); g.fill(); } }
  }
  const j = spec.jewel;
  if (j?.t === 'pearls') { for (let i = -11; i <= 11; i++) { const x = cx + i * 5.2, y = 330 + (1 - Math.cos(i / 11 * 1.3)) * -2 + (i * i) * -.06 + 14; g.fillStyle = '#f8f2ea'; g.beginPath(); g.arc(x, y, 3.4, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(x - 1, y - 1, 1.1, 0, 7); g.fill(); } }
  else if (j && ['gold_chain', 'chains', 'cross', 'sapphire'].includes(j.t)) { g.strokeStyle = '#e8c25a'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(cx - nw - 2, 312); g.quadraticCurveTo(cx, 380, cx + nw + 2, 312); g.stroke(); if (j.t !== 'gold_chain' && j.t !== 'chains') { g.fillStyle = j.t === 'sapphire' ? '#2f5ab0' : '#e8c25a'; g.beginPath(); g.arc(cx, 352, 5, 0, 7); g.fill(); } }
  else if (j?.t === 'scarf') { // a silk scarf knotted at the throat, the ends tucked in
    const c = j.c || '#c9617a'; g.fillStyle = rgb(c, 1); g.beginPath(); g.moveTo(cx - nw - 4, 300); g.quadraticCurveTo(cx, 322, cx + nw + 4, 300); g.lineTo(cx + nw + 2, 314); g.quadraticCurveTo(cx, 336, cx - nw - 2, 314); g.closePath(); g.fill();
    g.fillStyle = rgb(c, .86); g.beginPath(); g.ellipse(cx + 4, 330, 9, 7, .3, 0, 7); g.fill(); g.fillStyle = rgb(c, .95); g.beginPath(); g.moveTo(cx, 334); g.lineTo(cx - 12, 372); g.lineTo(cx + 2, 368); g.closePath(); g.moveTo(cx + 6, 334); g.lineTo(cx + 18, 370); g.lineTo(cx + 6, 372); g.closePath(); g.fill(); }
  const b = spec.bag; // GLAM: the strap of a shoulder bag or a tote, over the shoulder
  if (b && (b.t === 'shoulder' || b.t === 'tote')) { const w = b.t === 'tote' ? 11 : 6, x0 = cx + (m ? 84 : 70), x1 = cx + (m ? 104 : 90), S2 = g.createLinearGradient(x0 - w, 0, x0 + w, 0); S2.addColorStop(0, rgb(b.c, .72)); S2.addColorStop(.5, rgb(b.c, 1.08)); S2.addColorStop(1, rgb(b.c, .7));
    g.fillStyle = S2; g.beginPath(); g.moveTo(x0 - w / 2 - 2, 326); g.quadraticCurveTo(x0 + 6, 330, x0 + w / 2 + 4, 334); g.lineTo(x1 + w / 2, 520); g.lineTo(x1 - w / 2, 520); g.closePath(); g.fill(); g.strokeStyle = rgb(b.c, .55, .6); g.lineWidth = 1; g.stroke();
    if (b.t === 'shoulder') { g.fillStyle = '#e8c25a'; g.fillRect(x0 + 4 + (x1 - x0) * .55 - 5, 430, 10, 7); g.fillStyle = rgb(b.c, .6); g.fillRect(x0 + 4 + (x1 - x0) * .55 - 2, 432, 4, 3); } }
  else if (j?.t === 'choker') { g.fillStyle = rgb(j.c || '#1d1a1c', 1); g.beginPath(); g.moveTo(cx - nw - 1, 304); g.quadraticCurveTo(cx, 316, cx + nw + 1, 304); g.lineTo(cx + nw + 1, 313); g.quadraticCurveTo(cx, 325, cx - nw - 1, 313); g.closePath(); g.fill(); g.fillStyle = '#f4e6c0'; g.beginPath(); g.arc(cx, 320, 3.2, 0, 7); g.fill(); }
  else if (j && ['locket', 'pendant'].includes(j.t)) { g.strokeStyle = j.c || '#e8c25a'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(cx - nw - 2, 312); g.quadraticCurveTo(cx, 396, cx + nw + 2, 312); g.stroke(); const y = 356;
    if (j.t === 'locket') { const L = g.createRadialGradient(cx - 2, y - 3, 1, cx, y, 9); L.addColorStop(0, '#fff2c0'); L.addColorStop(1, '#c8962e'); g.fillStyle = L; g.beginPath(); g.ellipse(cx, y + 2, 6, 8, 0, 0, 7); g.fill(); }
    else { g.fillStyle = 'rgba(240,250,255,.95)'; g.beginPath(); g.moveTo(cx, y - 4); g.quadraticCurveTo(cx + 6, y + 4, cx, y + 9); g.quadraticCurveTo(cx - 6, y + 4, cx, y - 4); g.fill(); g.fillStyle = '#fff'; g.fillRect(cx - 1, y, 2, 2); } }
  else if (j?.t === 'diamonds') { for (let i = -8; i <= 8; i++) { const t = i / 8, x = cx + t * (nw + 14), y = 318 + (1 - t * t) * 26; g.fillStyle = 'rgba(236,246,255,.96)'; g.beginPath(); g.arc(x, y, 3 + (1 - Math.abs(t)) * 1.6, 0, 7); g.fill(); g.fillStyle = 'rgba(150,180,220,.5)'; g.beginPath(); g.arc(x + 1, y + 1, 1.2, 0, 7); g.fill(); if (i % 3 === 0) { g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = .8; g.beginPath(); g.moveTo(x - 5, y); g.lineTo(x + 5, y); g.moveTo(x, y - 5); g.lineTo(x, y + 5); g.stroke(); } } }
  else if (j?.t === 'bow_tie') { g.fillStyle = rgb(j.c || '#1d1a1c'); g.beginPath(); g.moveTo(cx, 322); g.lineTo(cx - 22, 310); g.lineTo(cx - 22, 334); g.closePath(); g.moveTo(cx, 322); g.lineTo(cx + 22, 310); g.lineTo(cx + 22, 334); g.closePath(); g.fill(); }
  g.restore();
}
