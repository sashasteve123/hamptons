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
// a tapered limb as a smooth capsule from (x1,y1,w1) to (x2,y2,w2)
const limbPath = (g, x1, y1, x2, y2, w1, w2) => () => {
  const a = Math.atan2(y2 - y1, x2 - x1), c = Math.cos(a + Math.PI / 2), s = Math.sin(a + Math.PI / 2);
  g.beginPath(); g.moveTo(x1 + c * w1, y1 + s * w1); g.lineTo(x2 + c * w2, y2 + s * w2); g.arc(x2, y2, w2, a + Math.PI / 2, a - Math.PI / 2, true); g.lineTo(x1 - c * w1, y1 - s * w1); g.arc(x1, y1, w1, a - Math.PI / 2, a + Math.PI / 2, true); g.closePath();
};
const legPath = (g, hx, hy, kx, ky, fx, fy, wT, wK, wA, calf = 1.12) => () => {
  const n = (x1, y1, x2, y2) => { const a = Math.atan2(y2 - y1, x2 - x1); return [Math.cos(a + Math.PI / 2), Math.sin(a + Math.PI / 2)]; };
  const [n1x, n1y] = n(hx, hy, kx, ky), [n2x, n2y] = n(kx, ky, fx, fy);
  const side = s => [[hx + n1x * wT * s, hy + n1y * wT * s], [(hx + kx) / 2 + n1x * wT * .92 * s, (hy + ky) / 2 + n1y * wT * .92 * s], [kx + (n1x + n2x) / 2 * wK * s, ky + (n1y + n2y) / 2 * wK * s], [kx * .62 + fx * .38 + n2x * wK * calf * s, ky * .62 + fy * .38 + n2y * wK * calf * s], [fx + n2x * wA * s, fy + n2y * wA * s]];
  const A = side(1), B = side(-1);
  g.beginPath(); g.moveTo(A[0][0], A[0][1]); g.quadraticCurveTo(A[1][0], A[1][1], A[2][0], A[2][1]); g.quadraticCurveTo(A[3][0], A[3][1], A[4][0], A[4][1]);
  g.arc(fx, fy, wA, Math.atan2(n2y, n2x), Math.atan2(-n2y, -n2x)); g.lineTo(B[4][0], B[4][1]); g.quadraticCurveTo(B[3][0], B[3][1], B[2][0], B[2][1]); g.quadraticCurveTo(B[1][0], B[1][1], B[0][0], B[0][1]); g.closePath();
};
function stripes(g, path, c2, y0, y1, gap) { g.save(); path(); g.clip(); g.fillStyle = rgb(c2, 1, .9); for (let y = y0; y < y1; y += gap) g.fillRect(-1e4, y, 2e4, gap * .42); g.restore(); }
function sparkle(g, path, x0, y0, x1, y1, n) { g.save(); path(); g.clip(); for (let i = 0; i < n; i++) { const x = x0 + ((i * 37.7) % 1 + (Math.sin(i * 12.9) * .5 + .5)) % 1 * (x1 - x0), y = y0 + ((Math.sin(i * 78.2) * .5 + .5)) * (y1 - y0); g.fillStyle = `rgba(255,255,255,${.35 + (i % 3) * .2})`; g.fillRect(x, y, .7, .7); } g.restore(); }

// ---- a whole figure below the neck, for one sprite frame ----
// geo: { cx, ny (neck y), feet (y), u (height/100), dir: front|side|back, step: -1|0|1, sit, sex }
export function drawBody(g, spec, geo, skin) {
  const { ny, feet, u, dir, step, sit, sex } = geo, side = dir === 'side', back = dir === 'back', m = sex === 'm', w = side ? .62 : 1;
  // a walk in motion (geo.phase, radians round one full stride): legs swing and lift, the knee of the leg that's
  // coming through bends, the arms swing against the legs, the hips sway a touch from the front
  const ph = geo.phase, gait = ph != null && !sit, sn = gait ? Math.sin(ph) : 0, cs = gait ? Math.cos(ph) : 0;
  const cx = geo.cx + (gait && !side ? sn * .35 * u : 0);
  const Y = k => ny + k * u; // body landmarks measured from the neck
  const shY = Y(1.6), bustY = Y(7.5), waistY = Y(16.5), hipY = Y(25.5), crotchY = Y(29.5);
  const shW = (m ? 8.6 : 6.6) * u * w, waW = (m ? 6.2 : 4.2) * u * w, hiW = (m ? 6.4 : 6.7) * u * w; // a woman's waist in, her hips out
  const kneeY = sit ? hipY + 4.5 * u : crotchY + (feet - crotchY) * .46;
  const swing = gait ? (side ? sn : 0) : side ? step : 0;
  // feet and legs
  const SL = gait ? 7.6 : 4.6, legX = side ? [swing * SL * u, -swing * SL * u] : [-2.5 * u * (m ? 1.2 : 1), 2.5 * u * (m ? 1.2 : 1)];
  const lift = i => gait ? Math.max(0, (i ? -1 : 1) * (side ? cs : sn)) : 0; // the leg swinging forward is off the ground
  const fwd = i => gait && !side ? (back ? -1 : 1) * (i ? -1 : 1) * sn * 5.5 * u : 0; // seen from the front, the foot stepping forward lands lower on the screen (nearer to us)
  const footY = sit ? [feet, feet] : gait ? [feet - lift(0) * (side ? 2.4 : 1.6) * u + fwd(0), feet - lift(1) * (side ? 2.4 : 1.6) * u + fwd(1)] : side ? [feet, feet] : [feet - (step === 1 ? 1.6 * u : 0), feet - (step === -1 ? 1.6 * u : 0)];
  const lower = spec.lower || {}, top = spec.top, outer = spec.outer;
  const legC = lower.kind === 'trousers' ? lower.c : null, wideLeg = !!lower.wide && !sit;
  const thigh = (m ? 3.8 : 4.3) * u, kneeW = (m ? 2.3 : 2.05) * u, ankle = (m ? 1.45 : 1) * u;
  const order = side ? [1, 0] : [0, 1];
  const leg = (i, colr, isSkin, wTop = thigh, wKnee = kneeW) => {
    const hx = cx + (side ? legX[i] * .2 : legX[i] * 1.1), fx = cx + legX[i] + (sit && side ? 12 * u : 0), fy = footY[i] - 1.1 * u;
    let kx = (hx + fx) / 2, ky = kneeY;
    if (sit && side) { kx = cx + 12 * u; ky = hipY + .5 * u; } else if (sit) { kx = hx * .9 + cx * .1; }
    else if (gait) { const l = lift(i); if (side) { kx += 3 * u * l; ky -= 1 * u * l; } else ky -= 1.4 * u * l; } // the knee bends as the leg comes through
    const fill = isSkin ? (p, a, b) => skinFill(g, p, skin, a, b) : (p, a, b) => cloth(g, p, colr, a, b);
    const lp = legPath(g, hx, crotchY - 3 * u, kx, ky, fx, fy, wTop * (wideLeg ? 1.08 : 1), wKnee * (wideLeg ? 1.35 : 1), legC ? wKnee * (wideLeg ? 1.85 : .95) : ankle, legC ? (wideLeg ? 1.2 : 1) : m ? 1.2 : 1.42);
    fill(lp, Math.min(hx, kx, fx) - wTop, Math.max(hx, kx, fx) + wTop);
    if (!isSkin && lower.pat) printOn(g, lp, lower.pat, lower.patC, Math.min(hx, kx, fx) - wTop * 2, crotchY - 3 * u, Math.max(hx, kx, fx) + wTop * 2, fy + 2 * u, 1.6 * u, colr);
    shoe(g, spec.shoes, fx, footY[i], u, side, !!legC);
  };
  // arms: drawn behind the body in profile (the far one) and in front otherwise
  const sleeveC = outer ? outer.c : top ? top.c : null, sleeves = outer ? 'long' : top?.sleeves || 'none';
  const arm = (sgn, far) => {
    const sx = cx + (side ? (far ? 1 : -.5) * u : sgn * (shW - 1.4 * u)), sy = shY + 1.2 * u;
    const sw = side ? (far ? -1 : 1) * swing * (gait ? 5.4 : 3.2) * u : 0, fa = gait && !side ? -sgn * sn : 0; // front/back: an arm swinging toward you looks shorter and comes in a little
    const ex = side ? sx + sw * .5 : cx + sgn * (shW - .2 * u + (m ? .4 : 0) * u), ey = Y(13.5);
    const hx = side ? sx + sw * (gait ? 1.25 : 1) : cx + sgn * (hiW + 1.4 * u - (back ? Math.max(0, -fa) : Math.max(0, fa)) * 1.4 * u), hy = (sit ? Y(22) : Y(25)) + (gait && !side ? (back ? -1 : 1) * fa * 4.5 * u : 0) - (gait && side ? Math.max(0, sw / u) * .35 * u : 0); // the elbow bends a little on the forward swing
    const up = (m ? 1.75 : 1.5) * u, fore = (m ? 1.45 : 1.2) * u, wrist = (m ? 1.1 : .82) * u;
    const upFill = sleeves === 'none' || sleeves === 'puff' ? null : sleeveC;
    if (upFill) cloth(g, limbPath(g, sx, sy, ex, ey, up * 1.15, fore * 1.15), upFill, Math.min(sx, ex) - up, Math.max(sx, ex) + up);
    else skinFill(g, limbPath(g, sx, sy, ex, ey, up, fore), skin, Math.min(sx, ex) - up, Math.max(sx, ex) + up);
    const foreC = sleeves === 'long' || sleeves === 'wide' ? sleeveC : null;
    if (foreC) cloth(g, limbPath(g, ex, ey, hx, hy - 1.2 * u, fore * (sleeves === 'wide' ? 1.6 : 1.1), wrist * (sleeves === 'wide' ? 2 : 1.15)), foreC, Math.min(ex, hx) - fore, Math.max(ex, hx) + fore);
    else skinFill(g, limbPath(g, ex, ey, hx, hy - 1.2 * u, fore, wrist), skin, Math.min(ex, hx) - fore, Math.max(ex, hx) + fore);
    if (sleeves === 'puff') { const P = () => { g.beginPath(); g.ellipse(sx + (side ? 0 : sgn * .3 * u), sy + 1.4 * u, up * 1.45, up * 1.75, 0, 0, 7); }; cloth(g, P, sleeveC, sx - up * 1.5, sx + up * 1.5); g.strokeStyle = rgb(sleeveC, .78, .5); g.lineWidth = .22 * u; g.beginPath(); g.moveTo(sx - up, sy + 2.6 * u); g.quadraticCurveTo(sx, sy + 3.4 * u, sx + up, sy + 2.6 * u); g.stroke(); }
    if (sleeves === 'elbow') cloth(g, limbPath(g, ex, ey, ex + (hx - ex) * .22, ey + (hy - ey) * .22, fore * 1.25, fore * 1.25), sleeveC, ex - fore * 1.4, ex + fore * 1.4);
    if (sleeves === 'short' || sleeves === 'rolled') cloth(g, limbPath(g, sx, sy, (sx + ex) / 2 + (ex - sx) * (sleeves === 'rolled' ? .45 : 0), (sy + ey) / 2 + (ey - sy) * (sleeves === 'rolled' ? .45 : 0), up * 1.25, up * 1.2), sleeveC, sx - up * 1.3, sx + up * 1.3);
    // the hand
    g.fillStyle = rgb(skin, .97); g.beginPath(); g.ellipse(hx, hy, wrist * 1.05, wrist * 1.5, 0, 0, 7); g.fill();
    if (spec.wrist && (side ? !far : sgn > 0) && !(foreC)) { g.strokeStyle = spec.wrist.t === 'watch' ? rgb(spec.wrist.c || '#e2c06a', .9) : rgb(spec.wrist.c || '#e8c25a', 1.05); g.lineWidth = (spec.wrist.t === 'cuffs' ? .7 : .38) * u; g.beginPath(); g.moveTo(hx - wrist * 1.2, hy - 1.7 * u); g.lineTo(hx + wrist * 1.2, hy - 1.5 * u); g.stroke(); }
    hands[side ? (far ? 0 : 1) : sgn > 0 ? 1 : 0] = [hx, hy];
  };
  const hands = [];
  if (side) arm(0, true);
  // legs (bare, or trouser legs); skirts and shorts go over them
  for (const i of order) leg(i, legC, !legC);
  if (!legC && !sit) { g.strokeStyle = rgb(skin, .62, .5); g.lineWidth = .5; g.beginPath(); g.moveTo(cx, crotchY); g.lineTo(cx + (legX[0] + legX[1]) * .5, kneeY); g.stroke(); }
  // the torso: skin first (shows at necklines, under crop tops, in swimwear)
  const torso = (top0, bottom0, wTop = shW, wWaist = waW, wHip = hiW, o = side ? 1.2 * u : 0) => poly(g, [
    [cx - wTop * .55 + o, top0 - .6 * u], [cx + wTop * .55 + o, top0 - .6 * u], [cx + wTop + o, shY + 1.4 * u], [cx + wTop * .93 + o + (side && !m ? 1.2 * u : 0), bustY],
    [cx + wWaist + o, waistY], [cx + wHip + o, Math.min(hipY, bottom0)], [cx + wHip * .96 + o, bottom0], [cx - wHip * .96 + o, bottom0], [cx - wHip + o, Math.min(hipY, bottom0)],
    [cx - wWaist + o, waistY], [cx - wTop * .93 + o, bustY], [cx - wTop + o, shY + 1.4 * u]]);
  skinFill(g, poly(g, [[cx - 2.2 * u * w, ny - 3 * u], [cx + 2.2 * u * w, ny - 3 * u], [cx + 2.5 * u * w, shY]]), skin, cx - 3 * u, cx + 3 * u); // the neck, under the chin
  skinFill(g, poly(g, [[cx - 2.3 * u * w, ny - 3 * u], [cx + 2.3 * u * w, ny - 3 * u], [cx + 2.6 * u * w, shY + .3 * u], [cx - 2.6 * u * w, shY + .3 * u]]), skin, cx - 3 * u, cx + 3 * u);
  skinFill(g, torso(shY, crotchY), skin, cx - shW, cx + shW);
  // what covers the hips: briefs, trunks, shorts, the top of trousers
  if (lower.kind === 'briefs') { const bp = poly(g, [[cx - hiW * 1.0, hipY - 1.6 * u], [cx + hiW * 1.0, hipY - 1.6 * u], [cx + 2 * u, crotchY + .6 * u], [cx - 2 * u, crotchY + .6 * u]]); cloth(g, bp, lower.c, cx - hiW, cx + hiW); if (!top || top.len !== 'onepiece') printOn(g, bp, lower.pat, lower.patC, cx - hiW, hipY - 2 * u, cx + hiW, crotchY + u, 1.4 * u, lower.c); }
  if (lower.kind === 'trunks' || lower.kind === 'shorts') { const bot = crotchY + (lower.kind === 'trunks' ? 3.5 : 5.5) * u, top0 = lower.kind === 'trunks' ? hipY - 2 * u : waistY + 1 * u, sp = side ? 0 : .7 * u;
    const shp = poly(g, [[cx - waW * 1.05, top0], [cx + waW * 1.05, top0], [cx + hiW * 1.04, hipY], [cx + hiW * 1.1, bot], [cx + sp, bot], [cx, crotchY], [cx - sp, bot], [cx - hiW * 1.1, bot], [cx - hiW * 1.04, hipY]]);
    cloth(g, shp, lower.c, cx - hiW, cx + hiW); printOn(g, shp, lower.pat, lower.patC, cx - hiW * 1.2, top0, cx + hiW * 1.2, bot + u, 1.6 * u, lower.c);
    if (lower.frayed) { g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = .35 * u; g.beginPath(); for (let x = -hiW; x < hiW; x += .8 * u) { g.moveTo(cx + x, bot); g.lineTo(cx + x + .25 * u, bot + .8 * u); } g.stroke(); } }
  if (lower.kind === 'trousers') cloth(g, poly(g, [[cx - waW * 1.05, waistY + .5 * u], [cx + waW * 1.05, waistY + .5 * u], [cx + hiW * 1.05, hipY], [cx + hiW, crotchY + 1.5 * u], [cx - hiW, crotchY + 1.5 * u], [cx - hiW * 1.05, hipY]]), lower.c, cx - hiW, cx + hiW);
  // the top / bodice
  if (top) {
    const bottom0 = top.bikini ? bustY + 2.2 * u : top.len === 'onepiece' ? crotchY + .6 * u : top.cropped ? waistY - 1.5 * u : lower.kind === 'skirt' ? waistY + .8 * u : lower.kind === 'trousers' || lower.kind === 'shorts' ? waistY + (top.loose ? 5 : 1.5) * u : hipY + 1 * u;
    const nk = top.neck, bare = nk === 'strapless' || nk === 'sweetheart' || nk === 'halter';
    const neckTop = bare ? bustY - (nk === 'halter' ? 2.6 : 2.2) * u : nk === 'straps' ? bustY - 2.6 * u : nk === 'scoop' || nk === 'square' ? shY + 2.4 * u : nk === 'boat' ? shY + .9 * u : nk === 'bardot' ? shY + 2.2 * u : shY;
    const shape = nk === 'bardot' ? torso(neckTop, bottom0, shW * 1.04) : nk === 'straps' || bare || nk === 'scoop' || nk === 'square' ? torso(neckTop, bottom0, shW * (nk === 'halter' ? .72 : .8)) : torso(shY, bottom0, top.loose ? shW * 1.08 : shW, top.loose ? waW * 1.3 : waW, top.loose ? hiW * 1.12 : hiW);
    if (top.bikini) { // two triangles and a string
      if (!back) for (const s2 of side ? [1] : [-1, 1]) cloth(g, poly(g, [[cx + s2 * .4 * u + (side ? 1.4 * u : 0), bustY + 1.6 * u], [cx + s2 * 2.4 * u + (side ? 1.8 * u : 0), bustY - 2.2 * u], [cx + s2 * 4.4 * u * w + (side ? 1.8 * u : 0), bustY + 1.6 * u]]), top.c, cx - 5 * u, cx + 5 * u, { lw: .3 });
      g.strokeStyle = rgb(top.c, .85); g.lineWidth = .4 * u; g.beginPath(); g.moveTo(cx - shW * .9, bustY + 1.3 * u); g.lineTo(cx + shW * .9, bustY + 1.3 * u); g.stroke();
    } else {
      cloth(g, shape, top.c, cx - shW, cx + shW, { sheen: top.sheen });
      printOn(g, shape, top.pat, top.patC, cx - shW * 1.2, neckTop + (top.pat === 'stripe' || top.pat === 'breton' ? 1 * u : 0), cx + shW * 1.2, bottom0, 1.6 * u, top.c);
      if (top.sequins) sparkle(g, shape, cx - shW, neckTop, cx + shW, bottom0, 40);
      if (nk === 'halter' && !back) { g.strokeStyle = rgb(top.c, .9); g.lineWidth = .45 * u; g.beginPath(); for (const s2 of side ? [1] : [-1, 1]) { g.moveTo(cx + s2 * shW * .42, neckTop + .4 * u); g.lineTo(cx + s2 * .9 * u, shY - 1.2 * u); } g.stroke(); }
      if (nk === 'bardot' && !back) { g.strokeStyle = rgb(top.c, 1.1, .8); g.lineWidth = .4 * u; g.beginPath(); g.moveTo(cx - shW * 1.02, neckTop + .2 * u); g.quadraticCurveTo(cx, neckTop + .9 * u, cx + shW * 1.02, neckTop + .2 * u); g.stroke(); }
      if (top.neck === 'straps' && !back) { g.strokeStyle = rgb(top.c, .9); g.lineWidth = .35 * u; g.beginPath(); for (const s2 of side ? [1] : [-1, 1]) { g.moveTo(cx + s2 * shW * .5, neckTop); g.lineTo(cx + s2 * shW * .62, shY + .6 * u); } g.stroke(); }
      if (!back && !side) neckline(g, top, cx, shY, u, skin, m);
      if (top.len !== 'onepiece' && (lower.kind === 'skirt') === false && !top.cropped) { g.strokeStyle = rgb(top.c, .8, .5); g.lineWidth = .3 * u; g.beginPath(); g.moveTo(cx - waW * .9, waistY + .2 * u); g.quadraticCurveTo(cx, waistY + .9 * u, cx + waW * .9, waistY + .2 * u); g.stroke(); }
    }
  }
  // a skirt, from the waist, swinging a little with the step
  if (lower.kind === 'skirt') {
    const hem = Math.min(feet - .4 * u, ny + (feet - ny) * ((lower.hem - .2) / .8)), top0 = waistY, fl = (hiW + (hem - hipY) * .18 * (lower.flare || 1)) * (side ? .8 : 1), sw = (gait ? sn : step) * (side ? 1.4 : .7) * u;
    const sk = () => { g.beginPath(); g.moveTo(cx - waW, top0); g.lineTo(cx + waW, top0); g.quadraticCurveTo(cx + hiW * 1.05, hipY, cx + fl + sw, hem - .6 * u); g.quadraticCurveTo(cx + sw, hem + 1.4 * u, cx - fl + sw, hem - .6 * u); g.quadraticCurveTo(cx - hiW * 1.05, hipY, cx - waW, top0); g.closePath(); };
    cloth(g, sk, lower.c, cx - fl, cx + fl, { sheen: lower.sheen });
    printOn(g, sk, lower.pat, lower.patC, cx - fl - 2 * u, top0, cx + fl + 2 * u, hem + 2 * u, 1.6 * u, lower.c);
    if (lower.pleats) { g.strokeStyle = rgb(lower.c, .72, .5); g.lineWidth = .22 * u; g.beginPath(); for (let t = -.8; t <= .81; t += .4) { g.moveTo(cx + t * waW, top0 + 1 * u); g.lineTo(cx + t * fl * .95 + sw * .7, hem - .5 * u); } g.stroke(); }
    if (lower.sequins) sparkle(g, sk, cx - fl, top0, cx + fl, hem, 60);
    g.strokeStyle = rgb(lower.c, .78, .55); g.lineWidth = .3 * u; g.beginPath(); for (const t of [-.55, -.1, .4]) { g.moveTo(cx + t * waW, top0 + 3 * u); g.quadraticCurveTo(cx + t * fl * .7 + sw * .3, (top0 + hem) / 2, cx + t * fl * .9 + sw * .7, hem - .8 * u); } g.stroke();
  }
  // a coat or jacket over everything, open down the front
  if (outer) {
    const long = outer.len === 'long', bot = long ? Math.min(feet - 6 * u, kneeY + 6 * u) : hipY + 2 * u, wide = outer.kind === 'fur' ? 1.18 : 1.08;
    const coat = torso(shY - .4 * u, bot, shW * wide, waW * (long ? 1.25 : 1.15), hiW * (long ? 1.25 : 1.12));
    if (outer.open && !back && !side) {
      g.save(); g.beginPath(); g.rect(cx - 50 * u, 0, 50 * u - 1.6 * u, 1e4); g.rect(cx + 1.6 * u, 0, 50 * u, 1e4); g.clip('evenodd');
      cloth(g, coat, outer.c, cx - shW * wide, cx + shW * wide); g.restore();
      g.strokeStyle = rgb(outer.c, .7); g.lineWidth = .35 * u; g.beginPath(); for (const s2 of [-1, 1]) { g.moveTo(cx + s2 * 2.6 * u, shY); g.lineTo(cx + s2 * 1.6 * u, bustY + 2 * u); } g.stroke(); // lapels
    } else cloth(g, coat, outer.c, cx - shW * wide, cx + shW * wide);
    if (outer.kind === 'fur') { g.fillStyle = rgb(outer.c, 1.12, .7); for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; g.beginPath(); g.arc(cx + Math.cos(a) * shW * .8, shY + 1 * u + Math.abs(Math.sin(a)) * 1.5 * u, .9 * u, 0, 7); g.fill(); } }
  }
  if (spec.jewel && !back) jewel(g, spec.jewel, cx, shY, u, side);
  // arms over the body (both in front/back views, the near one in profile)
  if (side) arm(0, false); else { arm(-1); arm(1); }
  if (spec.bag) bagOn(g, spec.bag, { cx, shY, hipY, waistY, shW, hiW, u, side, back, hands });
}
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

function neckline(g, top, cx, shY, u, skin, m) {
  const c = top.c;
  if (top.neck === 'collar') { // shirt collar points and an open V
    skinFill(g, poly(g, [[cx - 1.6 * u, shY - .2 * u], [cx + 1.6 * u, shY - .2 * u], [cx, shY + (m ? 3.6 : 4.6) * u]]), skin, cx - 2 * u, cx + 2 * u);
    g.fillStyle = rgb(c, 1.12); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * .6 * u, shY - .6 * u); g.lineTo(cx + s * 3.2 * u, shY - .2 * u); g.lineTo(cx + s * 1.4 * u, shY + 2.4 * u); g.closePath(); g.fill(); }
  } else if (top.neck === 'v') skinFill(g, poly(g, [[cx - 2 * u, shY - .2 * u], [cx + 2 * u, shY - .2 * u], [cx, shY + 5.6 * u]]), skin, cx - 2 * u, cx + 2 * u);
  else if (top.neck === 'crew') { g.strokeStyle = rgb(c, .78); g.lineWidth = .45 * u; g.beginPath(); g.ellipse(cx, shY - .1 * u, 2.6 * u, 1.1 * u, 0, .1, Math.PI - .1); g.stroke(); }
  else if (top.neck === 'turtle') cloth(g, poly(g, [[cx - 2.5 * u, shY - 3 * u], [cx + 2.5 * u, shY - 3 * u], [cx + 2.8 * u, shY + .6 * u], [cx - 2.8 * u, shY + .6 * u]]), c, cx - 3 * u, cx + 3 * u);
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
function shoe(g, sh, fx, fy, u, side, trousers) {
  const t = sh?.t || 'barefoot'; if (t === 'barefoot') return; const c = sh.c || '#3a2a24';
  if (t === 'boots' || t === 'riding_boots') { if (!trousers) cloth(g, limbPath(g, fx, fy - 9 * u, fx + (side ? .8 * u : 0), fy - 1.2 * u, 1.25 * u, 1.15 * u), c, fx - 1.5 * u, fx + 1.5 * u); }
  g.fillStyle = rgb(t === 'sneakers' ? (sh.c || '#f4f2ee') : c, 1);
  g.beginPath(); if (side) g.ellipse(fx + 1.2 * u, fy - .75 * u, (t === 'heels' ? 2 : 2.4) * u, (t === 'flipflops' ? .5 : .95) * u, 0, 0, 7); else g.ellipse(fx, fy - .7 * u, 1.25 * u, (t === 'flipflops' ? .5 : 1.05) * u, 0, 0, 7); g.fill();
  if (t === 'heels') { g.fillRect(fx - .2 * u + (side ? -.6 * u : 0), fy - 1.6 * u, .45 * u, 1.6 * u); }
  if (t === 'sandals' || t === 'espadrilles') { g.strokeStyle = rgb(c, .8); g.lineWidth = .25 * u; g.beginPath(); g.moveTo(fx - 1 * u, fy - 1.4 * u); g.lineTo(fx + 1 * u, fy - 1.4 * u); g.stroke(); }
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
