// MAP: smooth shapes on the ground. Curving roads and lanes, trails, streams, organic lawns, coves and ponds are
// given as a few control points in tiles; they are smoothed (Catmull-Rom) into dense polylines in world units.
// Each shape is laid onto the tile grid (so A* and the per-tile `solid` grid work as before), and the hard ones
// (roads, paths, trails, streams, boardwalks...) are also kept as vectors, indexed per tile, so the ground
// painter can give them exact curved edges instead of tile steps (ground.js asks `vecHit` per pixel).
import { TS, clamp } from '../core/util.js';

// Catmull-Rom through the points (tiles in, world units out), a sample every `step` units; closed: a loop
export function smoothPts(pts, closed = false, step = 3) {
  const P = pts.map(([x, y]) => [x * TS, y * TS]), n = P.length, out = [];
  if (n < 2) return P.flat();
  const at = i => closed ? P[(i + n) % n] : P[clamp(i, 0, n - 1)];
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2), L = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), k = Math.max(1, Math.ceil(L / step));
    for (let j = 0; j < k; j++) { const t = j / k, t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => .5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push(f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])); }
  }
  if (!closed) out.push(P[n - 1][0], P[n - 1][1]);
  return out;
}
// per-vertex unit normals of a polyline (left-hand side), for offset strokes (kerbs, banks, rails)
export function normals(pts, closed) {
  const n = pts.length / 2, N = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { const a = closed ? (i - 1 + n) % n : Math.max(0, i - 1), b = closed ? (i + 1) % n : Math.min(n - 1, i + 1);
    const dx = pts[b * 2] - pts[a * 2], dy = pts[b * 2 + 1] - pts[a * 2 + 1], L = Math.hypot(dx, dy) || 1; N[i * 2] = -dy / L; N[i * 2 + 1] = dx / L; }
  return N;
}
// signed area (to orient polygons: negative distance inside)
const area = p => { let a = 0; for (let i = 0, n = p.length / 2; i < n; i++) { const j = (i + 1) % n; a += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1]; } return a / 2; };
export function inPoly(p, x, y) { let c = false; for (let i = 0, n = p.length / 2, j = n - 1; i < n; j = i++) { const xi = p[i * 2], yi = p[i * 2 + 1], xj = p[j * 2], yj = p[j * 2 + 1]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
// distance from (x, y) to the segment a-b, and which side (cross product sign)
function segDist(ax, ay, bx, by, x, y) { const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1, t = clamp(((x - ax) * dx + (y - ay) * dy) / L2, 0, 1), px = ax + dx * t, py = ay + dy * t; SD.side = dx * (y - ay) - dy * (x - ax); SD.t = t; return Math.hypot(x - px, y - py); }
const SD = { side: 0, t: 0 };

// A shape: { type, kind: 'line' | 'poly', pts (units), hw (lines: half width, units), amp (edge wobble, units), opts }
// Lay it into the tile grid with `set(x, y, type)`; lines take every tile whose centre is within the half width
// (at least `minR`, so a narrow bridge or boardwalk is never a chain of diagonal steps).
export function rasterShape(sh, W, H, set) {
  const p = sh.pts, n = p.length / 2; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (let i = 0; i < n; i++) { x0 = Math.min(x0, p[i * 2]); x1 = Math.max(x1, p[i * 2]); y0 = Math.min(y0, p[i * 2 + 1]); y1 = Math.max(y1, p[i * 2 + 1]); }
  const m = (sh.hw || 0) + TS; sh.bbox = [x0 - m, y0 - m, x1 + m, y1 + m];
  const tx0 = clamp(Math.floor((x0 - m) / TS), 0, W - 1), tx1 = clamp(Math.ceil((x1 + m) / TS), 0, W - 1), ty0 = clamp(Math.floor((y0 - m) / TS), 0, H - 1), ty1 = clamp(Math.ceil((y1 + m) / TS), 0, H - 1);
  const r = Math.max(sh.hw || 0, sh.minR || 0);
  if (sh.kind === 'poly') { sh.inside = new Uint8Array(W * H); for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) if (inPoly(p, (tx + .5) * TS, (ty + .5) * TS)) { sh.inside[ty * W + tx] = 1; set(tx, ty, sh.type); } return; }
  // lines: segment by segment, the tiles near each
  const hit = new Set();
  for (let i = 0; i < n - 1; i++) { const ax = p[i * 2], ay = p[i * 2 + 1], bx = p[i * 2 + 2], by = p[i * 2 + 3];
    const sx0 = clamp(Math.floor((Math.min(ax, bx) - r) / TS), 0, W - 1), sx1 = clamp(Math.floor((Math.max(ax, bx) + r) / TS), 0, W - 1), sy0 = clamp(Math.floor((Math.min(ay, by) - r) / TS), 0, H - 1), sy1 = clamp(Math.floor((Math.max(ay, by) + r) / TS), 0, H - 1);
    for (let ty = sy0; ty <= sy1; ty++) for (let tx = sx0; tx <= sx1; tx++) { const k = ty * W + tx; if (hit.has(k)) continue; if (segDist(ax, ay, bx, by, (tx + .5) * TS, (ty + .5) * TS) <= r + .01) hit.add(k); } }
  // a narrow line must still be one connected walk: fill the corner where two tiles only meet diagonally
  if (sh.connect) for (const k of [...hit]) { const tx = k % W, ty = (k / W) | 0; for (const [dx, dy] of [[1, 1], [-1, 1]]) { const k2 = (ty + dy) * W + tx + dx; if (ty + dy < H && tx + dx >= 0 && tx + dx < W && hit.has(k2) && !hit.has(ty * W + tx + dx) && !hit.has((ty + dy) * W + tx)) hit.add(ty * W + tx + dx); } }
  if (sh.opts?.cap === 'butt' && n > 1) { const beyond = (cx, cy, i, j) => ((cx - p[i * 2]) * (p[j * 2] - p[i * 2]) + (cy - p[i * 2 + 1]) * (p[j * 2 + 1] - p[i * 2 + 1])) < 0; // DRIVE: square ends (a bridge's deck)
    for (const k of [...hit]) { const cx = (k % W + .5) * TS, cy = (((k / W) | 0) + .5) * TS; if (beyond(cx, cy, 0, 1) || beyond(cx, cy, n - 1, n - 2)) hit.delete(k); } }
  for (const k of hit) set(k % W, (k / W) | 0, sh.type);
}

// The per-tile index of vector edges: for each tile, the shapes (in order) whose edge passes near it.
// `cut[tile]`: how many shapes came before the last plain (tile) ground laid there: those no longer show in that tile.
// A polygon's tiles far from its edges get an entry with no segments (wholly inside).
export function indexShapes(shapes, W, H, cut) {
  const tiles = new Map();
  shapes.forEach((sh, si) => { const p = sh.pts, n = p.length / 2, closed = sh.kind === 'poly', m = (sh.kind === 'line' ? sh.hw : 0) + (sh.amp || 0) + (closed ? TS : 4);
    if (closed && area(p) > 0) { /* orient clockwise in screen space so the inside is on the negative side */ const q = new Float32Array(p.length); for (let i = 0; i < n; i++) { q[i * 2] = p[(n - 1 - i) * 2]; q[i * 2 + 1] = p[(n - 1 - i) * 2 + 1]; } sh.pts = q; }
    const P = sh.pts; sh.N = normals(P, closed);
    const per = new Map();
    for (let i = 0; i < (closed ? n : n - 1); i++) { const j = (i + 1) % n, ax = P[i * 2], ay = P[i * 2 + 1], bx = P[j * 2], by = P[j * 2 + 1];
      const tx0 = clamp(Math.floor((Math.min(ax, bx) - m) / TS), 0, W - 1), tx1 = clamp(Math.floor((Math.max(ax, bx) + m) / TS), 0, W - 1), ty0 = clamp(Math.floor((Math.min(ay, by) - m) / TS), 0, H - 1), ty1 = clamp(Math.floor((Math.max(ay, by) + m) / TS), 0, H - 1);
      for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) { const k = ty * W + tx; let L = per.get(k); if (!L) per.set(k, L = []); L.push(i); } }
    if (closed && sh.inside) for (let k = 0; k < W * H; k++) if (sh.inside[k] && !per.has(k)) per.set(k, []);
    for (const [k, segs] of per) { if (cut && cut[k] > si) continue; let L = tiles.get(k); if (!L) tiles.set(k, L = []); L.push({ s: si, segs: Int32Array.from(segs) }); }
  });
  return tiles;
}
// Signed distance from a point to a shape, using only the segments listed for its tile (negative: inside).
// Lines: distance to the centre line minus the half width. Polygons: distance to the edge, signed by side; far from
// any listed edge, the tile's own inside/outside answers. HIT.u is how far along the line (0..1 of the nearest segment) and HIT.c the distance to the centre.
export const HIT = { d: 0, c: 0, i: 0 };
export function shapeDist(sh, segs, x, y, W) {
  const P = sh.pts, n = P.length / 2; let best = 1e9, side = 0, bi = 0;
  for (let k = 0; k < segs.length; k++) { const i = segs[k], j = (i + 1) % n, d = segDist(P[i * 2], P[i * 2 + 1], P[j * 2], P[j * 2 + 1], x, y); if (d < best) { best = d; side = SD.side; bi = i; } }
  HIT.i = bi; HIT.c = best;
  if (sh.kind === 'line') { let d = best - sh.hw; // DRIVE: `cap: 'butt'` (a bridge's deck): square at both ends, not round
    if (sh.opts?.cap === 'butt' && n > 1) { const e = (i, j) => { const ex = P[j * 2] - P[i * 2], ey = P[j * 2 + 1] - P[i * 2 + 1], L = Math.hypot(ex, ey) || 1; return ((x - P[i * 2]) * ex + (y - P[i * 2 + 1]) * ey) / L; }; d = Math.max(d, -e(0, 1), -e(n - 1, n - 2)); }
    return (HIT.d = d); }
  if (best > TS) { const tx = Math.floor(x / TS), ty = Math.floor(y / TS); return (HIT.d = sh.inside?.[ty * W + tx] ? -best : best); }
  return (HIT.d = side < 0 ? -best : best);
}
