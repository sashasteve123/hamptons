// MAP: hedges, fences and walls that follow a curve (a garden's edge, a winding lane, a dune path). A run is cut
// into short pieces, each its own depth-sorted sprite; this paints one piece. `pts` are world units relative to the
// piece's anchor (its bottom-left: x from the left edge, y up negative), sampled every ~2 units along the curve.
// Kinds: hedge (clipped privet, with a lit top and a leafy face), picket (white pickets on two rails), stone (a low
// dry-stone wall), rail (a split-rail fence), rope (a sagging rope on posts, along the dune paths).
import { hash, shade, mix, rgba } from '../core/util.js';
import { fillEll, LOOK } from './paint.js';

const HEDGE = { summer: ['#2f5a2e', '#3f7038', '#55893f', '#78a456'], spring: ['#3d6a32', '#4f8238', '#6aa044', '#94c464'], autumn: ['#4a5a2a', '#5e6a30', '#7a7a3a', '#a89a4a'], winter: ['#3a4a34', '#46583e', '#5a6a4c', '#76846a'] };
function order(pts) { const n = pts.length / 2, idx = Array.from({ length: n }, (_, i) => i); return idx.sort((a, b) => pts[a * 2 + 1] - pts[b * 2 + 1]); }
export function drawRun(g, r, pts, se, seed) {
  const n = pts.length / 2, kind = r.kind || 'hedge', h = r.h || ({ hedge: 18, picket: 10, stone: 7, rail: 11, rope: 8 }[kind] || 12);
  const P = i => [pts[i * 2], pts[i * 2 + 1]];
  // a soft shadow along the foot, cast down and right
  const sun = LOOK.on && !LOOK.off('shadows'); // SHADE: the sun's shadow is render/shade.js's; here only the contact shade at the foot
  g.save(); g.fillStyle = sun ? 'rgba(40,30,40,.2)' : 'rgba(40,30,40,.16)'; for (let i = 0; i < n; i++) { const [x, y] = P(i); g.beginPath(); g.ellipse(x + (sun ? .6 : 3), y + (sun ? .5 : 1.2), kind === 'hedge' ? (sun ? 3.6 : 5) : sun ? 2 : 3, kind === 'hedge' ? (sun ? 1.6 : 2.4) : sun ? .9 : 1.2, 0, 0, 7); g.fill(); } g.restore();
  if (kind === 'hedge') {
    const C = r.c ? [shade(r.c, .7), shade(r.c, .85), r.c, shade(r.c, 1.25)] : HEDGE[se] || HEDGE.summer;
    const ord = order(pts);
    for (const i of ord) { const [x, y] = P(i), w = 2.6;
      // the face, darker toward the foot
      const G = g.createLinearGradient(0, y - h, 0, y); G.addColorStop(0, C[1]); G.addColorStop(1, shade(C[0], .85)); g.fillStyle = G; g.fillRect(x - w / 2 - .3, y - h, w + .6, h);
      for (let k = 0; k < 3; k++) { const ly = y - h + hash(i + seed, k, 3) * h, lx = x + (hash(i + seed, k, 4) - .5) * w; fillEll(g, lx, ly, 1.1, .8, rgba(C[2], .55)); }
      if (LOOK.on && !LOOK.off('foliage')) { for (let k = 0; k < 5; k++) { const ly = y - h + hash(i + seed, k, 13) * h, lx = x + (hash(i + seed, k, 14) - .5) * w * 1.1, up = 1 - (y - ly) / h; fillEll(g, lx, ly, .8, .5, k % 3 ? rgba(mix(C[1], C[3], (1 - up) * .5), .6) : rgba(shade(C[0], .6), .5)); } // LOOK: leaves and dark pockets
        const F = g.createLinearGradient(0, y - 4, 0, y); F.addColorStop(0, 'rgba(20,30,16,0)'); F.addColorStop(1, 'rgba(20,30,16,.3)'); g.fillStyle = F; g.fillRect(x - w / 2 - .3, y - 4, w + .6, 4); } }
    for (const i of ord) { const [x, y] = P(i); // the clipped top, catching the light from the upper left
      fillEll(g, x, y - h - 2.4, 2.8, 3.6, C[2]); fillEll(g, x - .6, y - h - 3.2, 1.9, 2.2, C[3]);
      if (hash(i + seed, 5, 6) > .6) fillEll(g, x + .8, y - h - 1.4, 1, .7, rgba(shade(C[0], .9), .6));
      if (se === 'winter') fillEll(g, x - .3, y - h - 3.6, 2.4, 1.6, 'rgba(250,252,255,.85)');
      if (se === 'spring' && r.flowers && hash(i + seed, 7, 8) > .8) fillEll(g, x, y - h - 2, .8, .8, r.flowers); }
    return;
  }
  if (kind === 'stone') {
    const ord = order(pts), cols = ['#a8a296', '#bab4a6', '#9a9488', '#c4beb2', '#8e887e'];
    for (const i of ord) { const [x, y] = P(i);
      for (let row = 0; row < 3; row++) { const sy = y - 1.6 - row * 2.2, c = cols[Math.floor(hash(i + seed, row, 9) * 5)]; fillEll(g, x + (row % 2) * .8, sy, 1.8, 1.25, shade(c, .8)); fillEll(g, x + (row % 2) * .8 - .3, sy - .3, 1.5, 1, c); }
      if (se === 'winter') fillEll(g, x, y - 7.2, 1.8, .8, 'rgba(250,252,255,.9)'); else if (hash(i + seed, 3, 10) > .82) fillEll(g, x, y - 6.6, 1.2, .6, 'rgba(110,140,70,.7)'); }
    return;
  }
  // fences: posts along the run, rails (or rope) between them
  const c = r.c || { picket: '#f6f2ea', rail: '#8a6a4a', rope: '#a8906e' }[kind] || '#f6f2ea', post = kind === 'picket' ? 2.6 : kind === 'rail' ? 12 : 14;
  let acc = 0; const posts = [P(0)];
  for (let i = 1; i < n; i++) { const [x, y] = P(i), [px, py] = P(i - 1); acc += Math.hypot(x - px, y - py); if (acc >= post) { posts.push([x, y]); acc = 0; } }
  if (kind === 'picket') {
    const rail = k => { g.beginPath(); for (let i = 0; i < n; i++) { const [x, y] = P(i); i ? g.lineTo(x, y - h * k) : g.moveTo(x, y - h * k); } g.stroke(); };
    g.strokeStyle = shade(c, .78); g.lineWidth = 1.1; rail(.34); rail(.72);
    for (const [x, y] of posts.sort((a, b) => a[1] - b[1])) { g.fillStyle = 'rgba(40,30,40,.16)'; g.fillRect(x + .6, y - h + 1, 1.2, h - 1); g.fillStyle = c; g.beginPath(); g.moveTo(x - .75, y); g.lineTo(x - .75, y - h + 1.2); g.lineTo(x, y - h); g.lineTo(x + .75, y - h + 1.2); g.lineTo(x + .75, y); g.fill(); g.fillStyle = shade(c, .86); g.fillRect(x + .2, y - h + 1.2, .55, h - 1.2); }
    return;
  }
  if (kind === 'rail') {
    const seg = (k, dy) => { g.strokeStyle = shade(c, .75); g.lineWidth = 1.6; g.beginPath(); for (let i = 0; i < n; i++) { const [x, y] = P(i); const yy = y - h * k + Math.sin(i * .7 + seed) * .3; i ? g.lineTo(x, yy) : g.moveTo(x, yy); } g.stroke(); g.strokeStyle = shade(c, 1.15); g.lineWidth = .5; g.beginPath(); for (let i = 0; i < n; i++) { const [x, y] = P(i); const yy = y - h * k - .5 + Math.sin(i * .7 + seed) * .3; i ? g.lineTo(x, yy) : g.moveTo(x, yy); } g.stroke(); };
    seg(.42); seg(.82);
    for (const [x, y] of posts) { g.fillStyle = shade(c, .8); g.fillRect(x - 1, y - h - 1, 2, h + 1); g.fillStyle = shade(c, 1.1); g.fillRect(x - 1, y - h - 1, .7, h + 1); if (se === 'winter') { g.fillStyle = '#fbfcfd'; g.fillRect(x - 1.1, y - h - 1.8, 2.2, 1); } }
    return;
  }
  if (kind === 'rope') {
    for (let k = 1; k < posts.length; k++) { const [ax, ay] = posts[k - 1], [bx, by] = posts[k]; g.strokeStyle = rgba(mix(c, '#5a4a3a', .3), .9); g.lineWidth = .6; g.beginPath(); g.moveTo(ax, ay - h + 1); g.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 - h + 4.5, bx, by - h + 1); g.stroke(); }
    for (const [x, y] of posts) { g.fillStyle = '#8a7458'; g.fillRect(x - .8, y - h, 1.6, h); g.fillStyle = '#a8906e'; g.fillRect(x - .8, y - h, .6, h); }
  }
}
