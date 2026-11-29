// Ground: the floor of every scene, painted on a fine pixel grid (1 world unit = 1 art pixel),
// in cached chunks. Soft grounds (sand, grass, dunes) meet with organic edges; built grounds
// (roads, terraces, floors) keep crisp edges. Water is shaded by its real distance from the shore.
import { TS, hash, clamp, hexToRgb, lerp, smooth } from '../core/util.js';
import { R, canvas, LOOK } from './paint.js';
import { shapeDist, HIT } from '../world/shapes.js'; // MAP: curved vector shapes on the ground

// ---- value noise (smooth, deterministic) ----
function vnoise(x, y, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = smooth(x - xi), fy = smooth(y - yi);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
export function fbm(x, y, s = 0) { return vnoise(x, y, s) * .6 + vnoise(x * 2.1, y * 2.1, s + 7) * .28 + vnoise(x * 4.3, y * 4.3, s + 13) * .12; }

const C = hexToRgb;
const mixRgb = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const mulRgb = (a, f) => [a[0] * f, a[1] * f, a[2] * f];

// ---- default palette (a world can override any of these in its art palette) ----
export const DEFAULT_GROUND_PAL = {
  lawn: { summer: ['#5fa84a', '#6cb655'], spring: ['#74be55', '#82c962'], autumn: ['#93a24a', '#a3ae55'], winter: ['#8f9a72', '#9aa47e'] },
  grass: { summer: ['#69a84a', '#7bb957', '#5c9a40'], spring: ['#7cbd52', '#8dca62', '#6fae49'], autumn: ['#a8a24a', '#c0a650', '#98923f'], winter: ['#979a78', '#a3a584', '#8c9072'] },
  sand: ['#f0cf98', '#e8c088', '#f6dcb0'], wetsand: ['#cfa572', '#c49a68'], dune: ['#ebcd96', '#e0bf86'],
  ocean: { shallow: '#7ee6d6', mid: '#2fa6c4', deep: '#1c5f99' }, bay: { shallow: '#86d6cc', mid: '#3d9cb6', deep: '#246f98' },
  pool: ['#6fe2ee', '#55cfe2'], pond: { shallow: '#86c4a2', mid: '#4a8e82', deep: '#2f6668' },
  road: ['#6f6b6c', '#787374', '#666263'], gravel: ['#efdfc2', '#e2cfaf', '#f6ead4', '#cfbc9a'], path: ['#cf8366', '#c07558', '#da9478'],
  terrace: ['#efe3cc', '#e6d8be', '#f5ecda'], boardwalk: ['#c99c6e', '#b88c60', '#d5a97c'], dock: ['#9a7356', '#8a664b', '#a67f60'],
  field: ['#8a5f42', '#7d553b'], crop: ['#69a240', '#7bb34c'], bed: ['#5f4335', '#563b2d'], woods: ['#557f3f', '#62894a', '#4c7238'],
  marsh: ['#8fa85a', '#809a50'], snow: ['#f6f7fb', '#e9eef6', '#fdfdff'],
  // MAP: the forest floor, trails, cobbles, flagstones, steps, bridges, streams
  forest: { summer: ['#4f7a3a', '#5d8a42', '#46703a'], spring: ['#5f9a44', '#6faa4e', '#558c3e'], autumn: ['#8a7a3e', '#9a6a36', '#7a6a3a'], winter: ['#7a7660', '#86826a', '#6e6c58'] },
  moss: ['#5f8a3a', '#78a04a'], trail: ['#b89a72', '#a88a64', '#c4a880'], cobble: ['#b8aea2', '#a89c90', '#c8beb0', '#9a8e84'], flag: ['#d8cfbf', '#cfc4b2', '#e2dacb'],
  steps: ['#a8907a', '#9a8270', '#b49c84'], bridge: ['#a8885e', '#9a7a52', '#b4946a'], stream: { shallow: '#9cc8b4', mid: '#5f9e96', deep: '#3f7a80' },
  // floors
  oak: ['#cdb08e', '#c3a582', '#d6bb9a'], pine: ['#d8bf9c', '#cfb491', '#e0c9a8'], dark_wood: ['#6a4632', '#5e3d2b', '#755039'],
  marble: ['#f7f2ea', '#ebe4d8'], checker: ['#f5efe4', '#5a4e4c'], tile: ['#f4f0e8', '#e8e3d9'], terracotta: ['#d27c58', '#c46f4c'],
  carpet: ['#e2cdb0'], concrete: ['#cfccc6', '#c4c1bb'], sisal: ['#d9bf92', '#cdb284'], linoleum: ['#efe3cf', '#d8655a'],
};

// ---- ground types ----
// soft: edges blend with other soft grounds. walk: can be walked on. water: swim / animated.
export const GROUND = {
  void: { walk: false }, lawn: { walk: true, soft: true }, grass: { walk: true, soft: true }, meadow: { walk: true, soft: true },
  sand: { walk: true, soft: true }, dune: { walk: true, soft: true }, woods: { walk: true, soft: true }, marsh: { walk: true, soft: true },
  ocean: { walk: false, swim: true, water: 'ocean', soft: true }, bay: { walk: false, swim: true, water: 'bay', soft: true },
  pond: { walk: false, swim: true, water: 'pond', soft: true }, pool: { walk: false, swim: true, water: 'pool' },
  road: { walk: true }, gravel: { walk: true }, path: { walk: true }, terrace: { walk: true }, boardwalk: { walk: true }, dock: { walk: true },
  field: { walk: true }, bed: { walk: true, soft: false },
  // MAP: a forest floor, a trail, cobbles, flagstones, steps, a bridge; a stream (and its stepping stones), a reed bed
  forest: { walk: true, soft: true }, trail: { walk: true }, cobble: { walk: true }, flag: { walk: true }, steps: { walk: true }, bridge: { walk: true },
  stream: { walk: false, water: 'stream' }, ford: { walk: true, water: 'stream' }, reedbed: { walk: false, water: 'reed', soft: true },
  // floors
  oak: { walk: true, floor: 1 }, pine: { walk: true, floor: 1 }, dark_wood: { walk: true, floor: 1 }, herringbone: { walk: true, floor: 1 },
  marble: { walk: true, floor: 1 }, checker: { walk: true, floor: 1 }, tile: { walk: true, floor: 1 }, terracotta: { walk: true, floor: 1 },
  carpet: { walk: true, floor: 1 }, concrete: { walk: true, floor: 1 }, sisal: { walk: true, floor: 1 }, linoleum: { walk: true, floor: 1 },
};

// Distances to water / land per tile (multi-source BFS), for shallows, foam and wet sand.
export function computeShore(sc) {
  const W = sc.w, H = sc.h, isW = (x, y) => !!GROUND[sc.ground[y][x]]?.water && GROUND[sc.ground[y][x]].water !== 'pool';
  const dl = new Float32Array(W * H).fill(99), dw = new Float32Array(W * H).fill(99), q1 = [], q2 = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (isW(x, y)) { dw[y * W + x] = 0; q2.push(x, y); } else { dl[y * W + x] = 0; q1.push(x, y); } }
  const bfs = (d, q) => { for (let i = 0; i < q.length; i += 2) { const x = q[i], y = q[i + 1], v = d[y * W + x]; if (v > 12) continue; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const k = ny * W + nx; if (d[k] > v + 1) { d[k] = v + 1; q.push(nx, ny); } } } };
  bfs(dl, q1); bfs(dw, q2);
  sc.distLand = dl; sc.distWater = dw;
}
export function sampleDist(arr, sc, ux, uy) { // bilinear, in tiles (exported for render/water.js: the same shoreline)
  const W = sc.w, H = sc.h, fx = ux / TS - .5, fy = uy / TS - .5, x0 = clamp(Math.floor(fx), 0, W - 1), y0 = clamp(Math.floor(fy), 0, H - 1), x1 = Math.min(W - 1, x0 + 1), y1 = Math.min(H - 1, y0 + 1), tx = clamp(fx - x0, 0, 1), ty = clamp(fy - y0, 0, 1);
  const a = arr[y0 * W + x0], b = arr[y0 * W + x1], c = arr[y1 * W + x0], d = arr[y1 * W + x1];
  return lerp(lerp(a, b, tx), lerp(c, d, tx), ty);
}

// Which ground is at a world-unit position, with organic edges for soft grounds.
// ==== MAP ==== which smooth shape (if any) covers this pixel: the topmost in the tile's list whose signed distance
// (wobbled a little for soft-edged things like trails and streams) is inside. VH holds the hit for the pixel painter.
const VH = { sh: null, d: 0, c: 0, i: 0 };
function vecHit(sc, ux, uy, tx, ty) {
  const L = sc.vec.tiles.get(ty * sc.w + tx); if (!L) return null;
  for (let k = L.length - 1; k >= 0; k--) { const e = L[k], sh = sc.vec.shapes[e.s]; let d = shapeDist(sh, e.segs, ux, uy, sc.w);
    if (sh.amp) d += (fbm(ux / (sh.ns || 7), uy / (sh.ns || 7), sh.seed || 7) - .5) * 2 * sh.amp;
    if (d < 0) { VH.sh = sh; VH.d = d; VH.c = HIT.c; VH.i = HIT.i; return sh; } }
  return false;
}
// ==== /MAP ====
function typeAt(sc, ux, uy) {
  const tx = Math.floor(ux / TS), ty = Math.floor(uy / TS);
  VH.sh = null;
  let t0 = sc.ground[clamp(ty, 0, sc.h - 1)][clamp(tx, 0, sc.w - 1)];
  if (sc.vec) { const hit = vecHit(sc, ux, uy, clamp(tx, 0, sc.w - 1), clamp(ty, 0, sc.h - 1)); if (hit) return hit.type; if (sc.under) t0 = sc.under[clamp(ty, 0, sc.h - 1)][clamp(tx, 0, sc.w - 1)]; } // MAP: outside every shape here: what lies under them
  if (!GROUND[t0]?.soft) return t0;
  // the shoreline follows a smooth field (distance to land minus distance to water), not tile steps
  const wet = t => GROUND[t]?.swim && GROUND[t]?.soft;
  if (sc.distLand && sc.distWater && (wet(t0) ? sc.distLand[ty * sc.w + tx] <= 2 : sc.distWater[ty * sc.w + tx] <= 2)) {
    const f = sampleDist(sc.distLand, sc, ux, uy) - sampleDist(sc.distWater, sc, ux, uy) + (fbm(ux / 16, uy / 16, 23) - .5) * 1.1;
    if ((f > 0) !== !!wet(t0)) { let best = null, bd = 9; for (let oy = -2; oy <= 2; oy++) for (let ox = -2; ox <= 2; ox++) { const x = clamp(tx + ox, 0, sc.w - 1), y = clamp(ty + oy, 0, sc.h - 1), t = sc.ground[y][x]; if (!!wet(t) === f > 0 && GROUND[t]?.soft && ox * ox + oy * oy < bd) { bd = ox * ox + oy * oy; best = t; } } if (best) return best; }
    return t0;
  }
  const n = 7, dx = (fbm(ux / 9, uy / 9, 3) - .5) * n * 2, dy = (fbm(ux / 9, uy / 9, 17) - .5) * n * 2;
  const sx = clamp(Math.floor((ux + dx) / TS), 0, sc.w - 1), sy = clamp(Math.floor((uy + dy) / TS), 0, sc.h - 1), t1 = (sc.under || sc.ground)[sy][sx];
  return GROUND[t1]?.soft ? t1 : t0;
}

// Lush greens: broad patches (a), a warm-cool drift (w) and the grain of blades, so no two yards of grass match.
function lush(c, ux, uy, a, w) {
  const big = fbm(ux / 64, uy / 64, 31), warm = fbm(ux / 46, uy / 46, 37) - .5, fine = fbm(ux / 2.2, uy / 2.2, 5);
  c = mulRgb(c, 1 - a / 2 + big * a); c = [c[0] * (1 + warm * w * 1.2), c[1] * (1 + warm * w * .3), c[2] * (1 - warm * w * 1.4)];
  return mulRgb(c, .95 + fine * .1);
}
// Outdoors, the ground darkens softly where it meets a house (the foot of the wall, under the eaves).
function houseShade(sc) {
  if (sc._hs !== undefined) return sc._hs; const rects = (sc.objects || []).filter(o => o.kind === 'building' && o.b).map(o => [o.b.x * TS, o.b.y * TS, (o.b.x + o.b.w) * TS, (o.b.y + o.b.d) * TS]);
  if (!rects.length) return (sc._hs = null);
  const near = new Map(); for (const r of rects) for (let ty = Math.floor(r[1] / TS) - 1; ty <= Math.ceil(r[3] / TS); ty++) for (let tx = Math.floor(r[0] / TS) - 1; tx <= Math.ceil(r[2] / TS); tx++) { const k = ty * sc.w + tx; if (!near.has(k)) near.set(k, []); near.get(k).push(r); }
  return (sc._hs = (ux, uy) => { const L = near.get(Math.floor(uy / TS) * sc.w + Math.floor(ux / TS)); if (!L) return 1; let k = 1;
    for (const [x0, y0, x1, y1] of L) { const dx = Math.max(x0 - ux, 0, ux - x1), dy = Math.max(y0 - uy, 0, uy - y1), d = Math.hypot(dx, dy); if (d < 12) k = Math.min(k, 1 - (uy > y1 - 1 ? .3 : .18) * (1 - d / 12) ** 1.6); }
    return k; });
}
// LOOK: richer materials (set per chunk: knots and sheen in the boards, bevelled tiles, pebbles, cracks in the tarmac)
let MATS = true;
// Colour of one art pixel.
function pixel(sc, t, ux, uy, P, se) {
  const h = hash(ux, uy, 5), n = fbm(ux / 14, uy / 14, 1), v = (a, b = .06) => mulRgb(a, 1 - b + n * b * 2);
  const snow = se === 'winter' && sc.outdoor;
  // MAP: a soft, even blanket of snow on the soft ground (gentle drifts, a little sparkle) rather than spilled patches
  const blanket = (base, cover0 = .82) => { if (!snow) return base; const drift = fbm(ux / 38, uy / 38, 41), fine = fbm(ux / 7, uy / 7, 43), cover = clamp(cover0 + (drift - .5) * .3 + (fine - .5) * .1, .45, .97);
    let w = mixRgb([242, 245, 250], [222, 230, 240], fbm(ux / 14, uy / 14, 44)); if (h > .997) w = [255, 255, 255]; return mixRgb(base, w, cover); };
  const snowy = base => { if (!snow) return base; const s = fbm(ux / 22, uy / 22, 41); return s > .52 ? mixRgb(C(P.snow[h < .5 ? 0 : 1]), base, s > .6 ? 0 : (0.6 - s) * 8) : base; };
  switch (t) {
    case 'lawn': { // mown: soft stripes, broad patches of deeper and lighter green, a warm-cool drift, the grain of the blades, clover
      const L = P.lawn[se] || P.lawn.summer, stripe = Math.floor(ux / (TS * 2)) % 2; let c = mixRgb(C(L[0]), C(L[1]), stripe ? .8 : .2);
      c = lush(c, ux, uy, .16, .1); if (fbm(ux / 9, uy / 9, 44) > .7) c = mixRgb(c, [66, 132, 70], .22); if (h > .985) c = mulRgb(c, .88); return sc.canopy ? blanket(c, .86) : snowy(c); }
    case 'grass': case 'meadow': { const L = P.grass[se] || P.grass.summer; let c = C(L[Math.floor(fbm(ux / 5, uy / 5, 2) * 2.99)]); c = lush(c, ux, uy, .22, .16); if (h > .93) c = mulRgb(c, 1.12); if (h < .05) c = mulRgb(c, .84);
      if ((se === 'summer' || se === 'autumn') && fbm(ux / 30, uy / 30, 52) > .66) c = mixRgb(c, C(se === 'summer' ? '#b8b864' : '#c8a458'), .28); // sun-bleached patches
      if (t === 'meadow' && (se === 'summer' || se === 'spring') && h > .992) c = C(['#f4f0e4', '#e9b9c8', '#f0d66a', '#b9a6d8'][Math.floor(hash(ux, uy, 9) * 4)]); return sc.canopy ? blanket(c) : snowy(c); }
    case 'woods': { let c = C(P.woods[Math.floor(fbm(ux / 4, uy / 4, 8) * 2.99)]); c = lush(c, ux, uy, .26, .12); if (fbm(ux / 12, uy / 12, 61) > .62) c = mixRgb(c, [92, 70, 48], .3); /* leaf litter */ if (se === 'autumn' && h > .9) c = C(['#c98a3a', '#b5562e', '#d9a548'][Math.floor(h * 30) % 3]); return snowy(c); }
    case 'marsh': return snowy(v(C(P.marsh[h < .5 ? 0 : 1]), .1));
    case 'sand': case 'dune': {
      const dw = sc.distWater ? sampleDist(sc.distWater, sc, ux, uy) : 99;
      // sand is one warm colour that drifts slowly, with wind ripples and fine grain, never camouflage blotches
      const S = t === 'dune' ? P.dune : P.sand, f = smooth(clamp((fbm(ux / 26, uy / 26, 4) - .3) * 2.2, 0, 1));
      let c = mixRgb(C(S[0]), C(S[1]), f);
      const rip = Math.sin(ux * .42 + fbm(ux / 30, uy / 30, 6) * 7 + uy * .12); c = mulRgb(c, 1 + rip * .018);
      c = mulRgb(c, .975 + hash(ux, uy, 12) * .05);
      if (dw < 1.4) { const k = smooth(clamp((1.4 - dw) / 1.1, 0, 1)); c = mixRgb(c, C(P.wetsand[h < .5 ? 0 : 1]), k); }
      if (h > .996) c = C(['#f7f2ea', '#d9c3a4', '#c9b6a0'][Math.floor(hash(ux, uy, 2) * 3)]); // shells and pebbles
      return snowy(v(c, .04));
    }
    case 'pond': if (se === 'winter' && sc.outdoor) { // frozen: grey-blue ice, frosted where it's thin, a few long cracks
        let c = mixRgb(C('#c4d8e2'), C('#e8f0f4'), fbm(ux / 22, uy / 22, 61)); c = mulRgb(c, .95 + hash(ux, uy, 62) * .05);
        const cr = Math.abs(Math.sin(ux * .045 + fbm(ux / 14, uy / 14, 63) * 6 - uy * .03)); if (cr < .025) c = mulRgb(c, .82); return c; }
    // falls through
    case 'ocean': case 'bay': {
      const W = P[t], dl = sc.distLand ? sampleDist(sc.distLand, sc, ux, uy) : 6, k1 = smooth(clamp(dl / 2.2, 0, 1)), k2 = smooth(clamp((dl - 2) / 5, 0, 1));
      let c = mixRgb(mixRgb(C(W.shallow), C(W.mid), k1), C(W.deep), k2);
      const ripple = fbm(ux / 7 + uy / 30, uy / 3, 9); c = mulRgb(c, .95 + ripple * .1);
      if (se === 'winter') c = mixRgb(c, [120, 140, 160], .22);
      return c;
    }
    case 'pool': if (se === 'winter' && sc.outdoor) { const lx = ux % 12, ly = uy % 12; let c = mulRgb(C('#3c5a4c'), .94 + fbm(ux / 9, uy / 9, 64) * .1); if (lx < .6 || ly < .6) c = mulRgb(c, .8); return c; } // covered for the winter
    // falls through
    { /* the pool in season */ const c = C(P.pool[0]), lx = (ux % TS), ly = (uy % TS); const cau = Math.sin(ux * .7 + Math.sin(uy * .5) * 2) * Math.sin(uy * .6 + Math.sin(ux * .4) * 2); let p = mulRgb(c, .92 + cau * .06); if (lx === 0 || ly === 0) p = mulRgb(p, .94); return p; }
    case 'road': { let c = C(P.road[Math.floor(fbm(ux / 3, uy / 3, 3) * 2.99)]); if (h > .97) c = mulRgb(c, 1.12); if (h < .02) c = mulRgb(c, .85);
      c = mulRgb(c, .92 + fbm(ux / 40, uy / 40, 71) * .14); const ly = uy % 16; if (ly > 4 && ly < 7 || ly > 10 && ly < 13) c = mulRgb(c, 1.05); // the tyre lanes, polished lighter
      if (fbm(ux / 18, uy / 18, 73) > .74) c = mulRgb(c, .9); // patched asphalt
      if (MATS) { const a = h; if (a > .9) c = mulRgb(c, 1.1 + (a - .9) * 1.5); else if (a < .07) c = mulRgb(c, .86); // LOOK: the aggregate catching the light, and hairline cracks
        const cr = Math.abs(Math.sin(ux * .09 + n * 9 + uy * .05)); if (cr < .02 && hash(ux >> 3, uy >> 3, 75) > .55) c = mulRgb(c, .78); }
      return snowy(v(c, .05)); }
    case 'gravel': { let c = C(P.gravel[Math.floor(h * 4) % 4]); if (hash(ux >> 1, uy >> 1, 3) > .8) c = mulRgb(c, .9);
      if (MATS) { const gx = ux / 2.6, gy = uy / 2.2 + (Math.floor(ux / 2.6) % 2) * .5, ix = Math.floor(gx), iy = Math.floor(gy), fx = gx - ix, fy = gy - iy; // LOOK: pebbles, each lit on top and shaded under, with gaps between
        c = mulRgb(C(P.gravel[Math.floor(hash(ix, iy, 37) * 4)]), .94 + hash(ix, iy, 38) * .1); const e = Math.min(fx, 1 - fx, fy, 1 - fy); if (e < .12) c = mulRgb(c, .8); else if (fy < .4 && fx < .6) c = mulRgb(c, 1.05); else if (fy > .7) c = mulRgb(c, .93); } return sc.canopy ? blanket(c, VH.sh ? .5 - clamp(-VH.d / Math.max(2, VH.sh.hw), 0, 1) * .3 : .4) : snowy(c); }
    case 'path': { // laid brick, herringbone-ish running bond
      const bw = 6, bh = 3, row = Math.floor(uy / bh), off = row % 2 ? 3 : 0, bx = Math.floor((ux + off) / bw), lx = (ux + off) % bw, ly = uy % bh;
      let c = C(P.path[Math.floor(hash(bx, row, 4) * 3)]); if (lx === 0 || ly === 0) c = [216, 200, 180];
      else if (MATS) { c = mulRgb(c, .92 + hash(bx, row, 41) * .14); if (ly === 1 && lx < bw - 1) c = mulRgb(c, 1.06); if (ly === bh - 1) c = mulRgb(c, .9); if (h > .95) c = mulRgb(c, .88); } // LOOK: each brick its own fire, lit along its top, worn
      return sc.canopy ? blanket(v(c, .05), .32) : snowy(v(c, .05)); }
    case 'terrace': { const s = 8, bx = Math.floor(ux / s), by = Math.floor(uy / s), lx = ux % s, ly = uy % s; let c = C(P.terrace[Math.floor(hash(bx, by, 6) * 3)]); if (lx === 0 || ly === 0) c = mulRgb(c, .9); if (h > .99) c = mulRgb(c, .94);
      if (MATS) { c = mulRgb(c, .965 + hash(bx, by, 42) * .05 + (n - .5) * .05); if (lx === 1 || ly === 1) c = mulRgb(c, 1.03); if (h < .015) c = mulRgb(c, .88); } // LOOK: limestone: each slab its own, the fossils and pits, weathered in drifts
      return snowy(c); }
    case 'boardwalk': case 'dock': { if (VH.sh && VH.sh.kind === 'line') { const pal = P[t]; let c = mixRgb(C(pal[0]), C(pal[2]), fbm(ux / 6, uy / 6, 8)); c = mulRgb(c, .95 + hash(ux >> 1, uy >> 1, 7) * .08); if (VH.d > -1.2) c = mulRgb(c, .78); return snowy(c); } // MAP: curved: the planks are laid across it (drawn after)
      const pal = P[t], pw = 4, row = Math.floor(ux / pw), lx = ux % pw; let c = C(pal[Math.floor(hash(row, Math.floor(uy / 40), 7) * 3)]); if (lx === 0) c = mulRgb(c, .7); if ((uy + row * 13) % 40 === 0) c = mulRgb(c, .8); if (h > .97) c = mulRgb(c, .92);
      if (MATS) { const yl = (uy + row * 13) % 40; c = mulRgb(c, 1 + Math.sin(uy * .5 + hash(row, 1, 39) * 9 + Math.sin(uy * .07 + row) * 3) * .035); // LOOK: weathered grain along each plank, a silvered drift
        c = mixRgb(c, [176, 168, 156], clamp((fbm(ux / 30, uy / 30, 40) - .5) * .9, 0, .3)); if (lx === 1) c = mulRgb(c, 1.03); }
      return snowy(c); }
    case 'field': { const row = Math.floor(uy / 6) % 2, rr = uy % 6; let c = C(P.field[row]); if ((se === 'summer' || se === 'spring') && rr >= 2 && rr <= 3 && fbm(ux / 3, uy, 2) > .35) c = C(P.crop[h < .5 ? 0 : 1]); if (se === 'autumn' && rr === 2 && h > .6) c = [150, 140, 80]; return snowy(v(c, .08)); }
    case 'bed': { let c = C(P.bed[h < .5 ? 0 : 1]); if (h > .9) c = mulRgb(c, 1.15); return snowy(c); }
    // ==== MAP ==== the forest floor, trails, streams, cobbles, flagstones, steps, a bridge, a reed bed
    case 'forest': { const L = P.forest[se] || P.forest.summer; let c = C(L[Math.floor(fbm(ux / 6, uy / 6, 8) * 2.99)]); c = lush(c, ux, uy, .3, .14);
      const moss = fbm(ux / 18, uy / 18, 66); if (moss > .58 && se !== 'winter') c = mixRgb(c, C(P.moss[h < .5 ? 0 : 1]), clamp((moss - .58) * 4, 0, .7)); // cushions of moss
      const lit = fbm(ux / 10, uy / 10, 67); if (lit > .55) c = mixRgb(c, se === 'autumn' ? [168, 98, 46] : se === 'spring' ? [120, 96, 64] : [104, 80, 56], clamp((lit - .55) * 2.6, 0, .55)); // leaf litter and needles
      if (se === 'autumn' && h > .82) c = C(['#d0802e', '#b8482a', '#e0a83a', '#9a5a2a'][Math.floor(h * 40) % 4]);
      if (se === 'spring' && h > .985) c = C(['#8a9ae8', '#f4f0f6', '#f2d84a'][Math.floor(h * 300) % 3]);
      return blanket(c); }
    case 'trail': { const L = P.trail; let c = mixRgb(C(L[0]), C(L[1]), fbm(ux / 5, uy / 5, 31)); const worn = VH.sh ? clamp(1 + VH.d / Math.max(2, VH.sh.hw * .7), 0, 1) : .5; c = mixRgb(c, C(L[2]), (1 - worn) * .45); // the middle, walked lighter
      if (fbm(ux / 3, uy / 3, 33) > .66) c = mulRgb(c, .9); if (h > .97) c = mulRgb(c, 1.1); if (h < .015) c = [140, 128, 112];
      if (VH.sh && VH.d > -2.5) c = mixRgb(c, se === 'winter' ? [128, 124, 100] : [86, 110, 58], clamp((VH.d + 2.5) / 2.5, 0, 1) * .45); // the edge, where the moss and grass come in
      if (se === 'autumn' && h > .9) c = C(['#c8742a', '#d8a038', '#a8442a'][Math.floor(h * 33) % 3]);
      return blanket(v(c, .05), .62 - (VH.sh ? clamp(1 + VH.d / Math.max(2, VH.sh.hw * .7), 0, 1) : .5) * .3); } // trodden down the middle
    case 'stream': case 'ford': { const W = P.stream, dep = VH.sh ? clamp(-VH.d / Math.max(4, VH.sh.hw), 0, 1) : .6;
      if (se === 'winter' && fbm(ux / 9, uy / 9, 91) > .55 && dep < .6) return mixRgb(C('#d8e4ea'), C('#bccad4'), hash(ux, uy, 92)); // ice at the edges
      let c = mixRgb(C(W.shallow), C(W.mid), smooth(dep)); c = mixRgb(c, C(W.deep), smooth(clamp(dep - .5, 0, 1) * 2) * .6);
      const flow = Math.sin(ux * .18 + uy * .11 + fbm(ux / 6, uy / 6, 93) * 6); c = mulRgb(c, 1 + flow * .035);
      if (dep < .18) c = mixRgb(c, [128, 110, 84], (.18 - dep) / .18 * .55); // the muddy lip of the bank
      if (dep > .3 && hash(ux >> 1, uy >> 1, 94) > .985) c = [176, 170, 150]; // a pebble on the bed
      return c; }
    case 'reedbed': { let c = mixRgb(C(P.pond.shallow), C(P.marsh[0]), .35 + fbm(ux / 4, uy / 4, 95) * .4); if (h > .8) c = mixRgb(c, se === 'autumn' || se === 'winter' ? [190, 170, 110] : [110, 150, 70], .5); return se === 'winter' ? mixRgb(c, [210, 222, 230], .45) : c; }
    case 'cobble': { const s = 4.6, row = Math.floor(uy / s), off = row % 2 ? s / 2 : 0, bx = Math.floor((ux + off) / s), lx = (ux + off) - bx * s, ly = uy - row * s, e = Math.min(lx, s - lx, ly, s - ly);
      let c = C(P.cobble[Math.floor(hash(bx, row, 21) * 4)]); c = mulRgb(c, .94 + hash(bx, row, 22) * .1); if (e < .7) c = mixRgb(c, [96, 88, 80], .55); else if (lx < 1.6 && ly < 1.6) c = mulRgb(c, 1.08); // rounded: a lit corner, a dark joint
      return blanket(c, .3); }
    case 'flag': { const s = 7, gx = Math.floor(ux / s), gy = Math.floor(uy / s); let best = 1e9, sec = 1e9, id = 0; // irregular slabs: the nearest of a few jittered centres
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const cx = (gx + i + .2 + hash(gx + i, gy + j, 23) * .6) * s, cy = (gy + j + .2 + hash(gx + i, gy + j, 24) * .6) * s, d = Math.hypot(ux - cx, uy - cy); if (d < best) { sec = best; best = d; id = (gx + i) * 31 + gy + j; } else if (d < sec) sec = d; }
      let c = C(P.flag[Math.abs(id) % 3]); c = mulRgb(c, .95 + hash(id, 1, 25) * .08); if (sec - best < 1) c = se === 'winter' ? [150, 146, 136] : mixRgb([90, 120, 64], c, .3); return blanket(c, .3); }
    case 'steps': { let c = C(P.steps[Math.floor(fbm(ux / 4, uy / 4, 26) * 2.99)]); c = mulRgb(c, .95 + hash(ux, uy, 27) * .06); return blanket(c, .4); }
    case 'bridge': { let c = C(P.bridge[Math.floor(fbm(ux / 3, uy / 9, 28) * 2.99)]); c = mulRgb(c, .95 + hash(ux, uy, 29) * .06); if (VH.sh && VH.d > -2) c = mulRgb(c, .72); return blanket(c, .35); }
    // ==== /MAP ====
    // ---- floors ----
    case 'oak': case 'pine': case 'dark_wood': { // long boards: each its own tone, fine grain along it, a soft hairline between
      const pal = P[t], pw = t === 'pine' ? 5.2 : 4, row = Math.floor(uy / pw), len = 40 + (row % 3) * 11, off = (row * 17.3) % len, bx = Math.floor((ux + off) / len), ly = uy - row * pw, lx = (ux + off) - bx * len;
      let c = mixRgb(C(pal[Math.floor(hash(bx, row, 3) * 3)]), C(pal[0]), .35); c = mulRgb(c, .975 + hash(bx, row, 9) * .05);
      const grain = Math.sin(ux * .38 + fbm(ux / 16, row * 5 + bx, 4) * 8 + ly * 1.1); c = mulRgb(c, 1 + grain * (t === 'dark_wood' ? .04 : .022));
      if (ly < .45) c = mulRgb(c, t === 'dark_wood' ? .8 : .9); if (lx < .45) c = mulRgb(c, .93);
      if (MATS) { // LOOK: each board's own figure: a knot now and then, the open grain (pores), a board end cut darker, a little wax sheen along it
        const kh = hash(bx, row, 21); if (kh > .88) { const kx = (kh - .88) / .12 * len, dx = (lx - kx) / 1.6, dy = (ly - pw * .5) / (pw * .22), r2 = dx * dx + dy * dy; if (r2 < 1) c = mulRgb(c, r2 < .3 ? .86 : .93 + r2 * .06); else if (r2 < 4) c = mulRgb(c, 1 + Math.sin(Math.sqrt(r2) * 6) * .018); }
        if (h > .93) c = mulRgb(c, .9); if (lx > len - .5) c = mulRgb(c, .9);
        c = mulRgb(c, .985 + kh * .04 - Math.abs(ly / pw - .4) * .03); }
      return mulRgb(c, 1 + Math.max(0, .5 - Math.abs(ly / pw - .5)) * .04); }
    case 'herringbone': { // chevron parquet: columns of short boards meeting in a point, as in a Paris flat or a Southampton drawing room
      const pal = P.oak, C2 = 9, col = Math.floor(ux / C2), lx = ux - col * C2, sl = (col % 2 ? 1 : -1) * .62, w = 2.4, v = uy + sl * lx, k = Math.floor(v / w), fv = v - k * w;
      let c = mixRgb(C(pal[Math.floor(hash(col, k, 2) * 3)]), C(pal[0]), .3); c = mulRgb(c, .97 + hash(col, k, 5) * .06);
      c = mulRgb(c, 1 + Math.sin((lx - sl * uy) * .9 + hash(col, k, 7) * 6) * .02);
      if (fv < .35) c = mulRgb(c, .9); if (lx < .4) c = mulRgb(c, .9);
      return c; }
    case 'marble': { // big slabs, soft cloudy veining, a fine joint
      const sx = Math.floor(ux / 24), sy = Math.floor(uy / 24), tint = sc.floorColor?.marble, m0 = tint ? C(tint) : C(P.marble[0]), m1 = tint ? mulRgb(C(tint), .9) : C(P.marble[1]), dark = (m0[0] + m0[1] + m0[2]) < 300;
      let c = mixRgb(m0, m1, fbm(ux / 16 + sx * 7, uy / 16, 5));
      const vein = Math.abs(Math.sin(ux * .07 + fbm(ux / 11 + sx * 3, uy / 11 + sy, 5) * 8 + uy * .04)); if (vein < .07) c = mixRgb(c, dark ? [214, 196, 160] : [176, 168, 160], .45 * (1 - vein / .07));
      const vein2 = Math.abs(Math.sin(uy * .05 - ux * .02 + fbm(ux / 7, uy / 7, 13) * 5)); if (vein2 < .03) c = mixRgb(c, [205, 190, 168], .4);
      if (ux % 24 < .5 || uy % 24 < .5) c = mulRgb(c, .9); return c; }
    case 'checker': { const s = 6, k = (Math.floor(ux / s) + Math.floor(uy / s)) % 2; let c = C(P.checker[k]); if (k === 0) { const vein = Math.abs(Math.sin(ux * .1 + fbm(ux / 8, uy / 8, 5) * 6)); if (vein < .05) c = mulRgb(c, .9); }
      if (MATS) { const lx = ux % s, ly = uy % s; if (lx < .5 || ly < .5) c = mulRgb(c, k ? 1.12 : .9); else if (lx < 1) c = mulRgb(c, 1.03); c = mulRgb(c, .985 + hash(Math.floor(ux / s), Math.floor(uy / s), 36) * .03); } // LOOK: the joint, a bevel, each slab its own
      return c; }
    case 'tile': { const s = 6, lx = ux % s, ly = uy % s; let c = C(P.tile[0]);
      if (MATS) { const tx = Math.floor(ux / s), ty = Math.floor(uy / s); c = mulRgb(c, .975 + hash(tx, ty, 31) * .04); if (lx < .5 || ly < .5) return mulRgb(c, .8); if (lx < 1 || ly < 1) return mulRgb(c, 1.035); if (lx > s - .5 || ly > s - .5) return mulRgb(c, .95); return mulRgb(c, 1 - ((lx + ly) / (s * 2)) * .03); } // LOOK: grout, each tile's bevel and glaze
      if (lx === 0 || ly === 0) c = mulRgb(c, .86); return c; }
    case 'terracotta': { const s = 8, lx = ux % s, ly = uy % s, tx = Math.floor(ux / s), ty = Math.floor(uy / s); let c = C(P.terracotta[Math.floor(hash(tx, ty, 3) * 2)]);
      if (MATS) { if (lx < .5 || ly < .5) return [214, 200, 182]; c = mulRgb(c, .93 + hash(tx, ty, 33) * .1); if (lx < 1.2 || ly < 1.2) c = mulRgb(c, 1.05); else if (lx > s - 1 || ly > s - 1) c = mulRgb(c, .9); if (h > .96) c = mulRgb(c, .86); return v(c, .07); } // LOOK: handmade tiles: each its own fire, worn edges, pitted
      if (lx === 0 || ly === 0) c = [226, 214, 196]; return v(c, .05); }
    case 'carpet': { const base = C(sc.floorColor?.carpet || P.carpet[0]); if (MATS) return mulRgb(base, .955 + h * .06 + (n - .5) * .05 + (h > .9 ? .03 : 0)); return mulRgb(base, .97 + h * .05); } // LOOK: pile, pressed into soft drifts
    case 'concrete': return mulRgb(C(P.concrete[0]), .96 + fbm(ux / 10, uy / 10, 3) * .08);
    case 'sisal': { const c = C(P.sisal[(ux + uy) % 3 === 0 ? 1 : 0]); return mulRgb(c, .96 + h * .06); }
    case 'linoleum': { const s = 8, k = (Math.floor(ux / s) + Math.floor(uy / s)) % 2; return C(P.linoleum[k]); }
    default: return [20, 18, 24];
  }
}

// Interiors: floors darken softly toward the walls (the light falls off at the skirting), more under the
// wall that faces you (its shadow), returning a multiplier for a world position.
function wallShade(sc) {
  if (sc._ao) return sc._ao;
  const W = sc.w, H = sc.h, wall = (x, y) => x < 0 || y < 0 || x >= W || y >= H || sc.wallTiles[y][x];
  sc._ao = (ux, uy) => {
    const tx = Math.floor(ux / TS), ty = Math.floor(uy / TS), fx = ux / TS - tx, fy = uy / TS - ty; let k = 1;
    if (wall(tx - 1, ty)) k *= 1 - .16 * Math.max(0, 1 - fx * 2.2); if (wall(tx + 1, ty)) k *= 1 - .16 * Math.max(0, 1 - (1 - fx) * 2.2);
    if (wall(tx, ty - 1)) k *= 1 - .22 * Math.max(0, 1 - fy * 1.6); if (wall(tx, ty + 1)) k *= 1 - .1 * Math.max(0, 1 - (1 - fy) * 2.4);
    return k;
  };
  return sc._ao;
}
// Paint one chunk (CH x CH tiles) of a scene's ground into a canvas.
export const CH = 16;
export function paintChunk(sc, cx, cy, P, se) { const it = paintChunkSteps(sc, cx, cy, P, se); let r; while (!(r = it.next()).done); return r.value; }
// SMOOTH: a canvas's drawing is only rasterised when it is next used; this has it done now, inside the step that drew it
// (or a chunk painted ahead would cost its strokes all at once on the frame it scrolls into view)
let _flush = null;
const rasterNow = c => { if (typeof document === 'undefined') return; const f = _flush || (_flush = document.createElement('canvas')); f.getContext('2d').drawImage(c, 0, 0, 1, 1); f.width = 1; };
// the same painting in small steps (a few rows at a time), so the ground just off screen can be painted ahead,
// a slice per frame, instead of all at once the moment it scrolls into view
export function* paintChunkSteps(sc, cx, cy, P, se) {
  const x0 = cx * CH * TS, y0 = cy * CH * TS, wU = Math.min(CH * TS, sc.w * TS - x0), hU = Math.min(CH * TS, sc.h * TS - y0);
  // 1. base colour, one sample per world unit (cheap), with a 1-unit margin so smoothing doesn't fade the edges
  // (interiors get two samples per unit: floors are seen close up, and their grain, joints and veins are fine)
  const K = sc.inside ? 2 : 1, M = 1, bw = (wU + M * 2) * K, bh = (hU + M * 2) * K, base = canvas(bw, bh), bg = base.getContext('2d'), img = bg.createImageData(bw, bh), d = img.data;
  MATS = LOOK.on && !LOOK.off('materials'); // LOOK
  const ao = sc.inside ? wallShade(sc) : null, hs = sc.outdoor ? houseShade(sc) : null, cs = sc.canopy ? canopyShade(sc, se) : null; // MAP: the shade of the trees
  for (let py = 0; py < bh; py++) for (let px = 0; px < bw; px++) {
    const ux = px / K, uy = py / K, wx = clamp(x0 + ux - M, 0, sc.w * TS - .01), wy = clamp(y0 + uy - M, 0, sc.h * TS - .01), t = typeAt(sc, wx, wy);
    let p = pixel(sc, t, wx, wy, P, se); if (ao && GROUND[t]?.floor) p = mulRgb(p, ao(wx, wy)); if (hs && !GROUND[t]?.water) p = mulRgb(p, hs(wx, wy)); if (cs && !GROUND[t]?.water) p = cs(p, wx, wy, t);
    const o = (py * bw + px) * 4;
    d[o] = clamp(p[0], 0, 255); d[o + 1] = clamp(p[1], 0, 255); d[o + 2] = clamp(p[2], 0, 255); d[o + 3] = 255;
    if (px === bw - 1 && (py & 3) === 3) yield; // (SMOOTH: small steps, so the painting ahead keeps to its few ms a frame)
  }
  bg.putImageData(img, 0, 0); yield;
  // 2. upscale smoothly: soft, brushed ground rather than hard pixels
  const c = canvas(wU * R, hU * R), g = c.getContext('2d');
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(base, M * K, M * K, wU * K, hU * K, 0, 0, wU * R, hU * R);
  // 3. crisp painterly details on top
  g.scale(R, R); g.translate(-x0, -y0); yield;
  for (let y = 0; y < hU; y += TS) { decorate(g, sc, x0, y0 + y, wU, Math.min(TS, hU - y), se, P); rasterNow(c); yield; } /* tile row by tile row: the same strokes in the same order */
  if (sc.vec) { vecDetails(g, sc, x0, y0, wU, hU, se, P); yield; } // MAP: kerbs, lines, planks, stones and banks along the curves
  (sc.decals || []).forEach(dc => { if (dc.x + dc.w >= x0 && dc.x <= x0 + wU && dc.y + dc.h >= y0 && dc.y <= y0 + hU) dc.draw(g, se); });
  return c;
}

function decorate(g, sc, x0, y0, wU, hU, se, P) {
  const tx0 = Math.floor(x0 / TS), ty0 = Math.floor(y0 / TS), tx1 = Math.ceil((x0 + wU) / TS), ty1 = Math.ceil((y0 + hU) / TS);
  const at = (x, y) => (x < 0 || y < 0 || x >= sc.w || y >= sc.h ? 'void' : sc.ground[y][x]);
  for (let ty = ty0; ty < ty1; ty++) for (let tx = tx0; tx < tx1; tx++) {
    const t = at(tx, ty), X = tx * TS, Y = ty * TS, hh = k => hash(tx, ty, k);
    // grass tufts on grass/meadow/dune; never on lawns (they are mown)
    if ((t === 'grass' || t === 'meadow') && se !== 'winter') {
      const L = P.grass[se] || P.grass.summer;
      for (let i = 0; i < 3; i++) if (hh(20 + i) > .45) { const bx = X + hh(30 + i) * TS, by = Y + hh(40 + i) * TS; g.strokeStyle = i % 2 ? L[1] : '#5b7d3e'; g.lineWidth = .6; g.beginPath(); for (let b = -1; b <= 1; b++) { g.moveTo(bx + b, by); g.lineTo(bx + b * 1.6 + .3, by - 2.4 - hh(50 + b) * 1.4); } g.stroke(); }
    }
    // lush: blades in three greens over grass and woods, a fine fleck on mown lawns; wildflowers in the long grass;
    // fallen leaves in autumn; and wherever grass meets something hard, it spills over the edge
    if (['grass', 'meadow', 'woods', 'lawn'].includes(t) && se !== 'winter') {
      const L = P.grass[se] || P.grass.summer, mown = t === 'lawn', n = mown ? 7 : t === 'woods' ? 10 : 16;
      g.lineCap = 'round';
      for (let i = 0; i < n; i++) { const bx = X + hh(100 + i) * TS, by = Y + hh(130 + i) * TS, l = mown ? 1.1 : 1.6 + hh(160 + i) * 2.2, lean = (hh(190 + i) - .5) * 1.4;
        g.strokeStyle = i % 4 === 0 ? 'rgba(40,70,30,.35)' : i % 4 === 1 ? 'rgba(210,230,140,.32)' : L[i % 3]; g.lineWidth = mown ? .45 : .5; g.globalAlpha = mown ? .55 : .85;
        g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + lean, by - l); g.stroke(); }
      g.globalAlpha = 1;
      if ((t === 'grass' || t === 'meadow') && (se === 'summer' || se === 'spring')) { // wildflowers, in little drifts
        const drift = fbm(tx / 3, ty / 3, 81); if (drift > .55) { const cols = se === 'spring' ? ['#fbfaf2', '#f2d84a', '#c8b0e8'] : ['#fbfaf2', '#f2d84a', '#e8a0c0', '#7d9ce6'], k = Math.round((drift - .55) * 18) + (t === 'meadow' ? 3 : 0);
          for (let i = 0; i < k; i++) { const fx = X + hh(220 + i) * TS, fy = Y + hh(240 + i) * TS, cc = cols[Math.floor(hh(260 + i) * cols.length)]; g.fillStyle = 'rgba(40,70,30,.3)'; g.fillRect(fx - .2, fy, .4, 1.6); g.fillStyle = cc; g.beginPath(); g.arc(fx, fy, .75, 0, 7); g.fill(); if (cc === '#fbfaf2') { g.fillStyle = '#f2c840'; g.fillRect(fx - .25, fy - .25, .5, .5); } } } }
      if (mown && se === 'summer' && hh(280) > .82) { const fx = X + hh(281) * TS, fy = Y + hh(282) * TS; g.fillStyle = '#fbfaf2'; g.beginPath(); g.arc(fx, fy, .6, 0, 7); g.fill(); g.fillStyle = '#f2c840'; g.fillRect(fx - .2, fy - .2, .4, .4); } // a daisy the mower missed
    }
    if (se === 'autumn' && ['grass', 'lawn', 'meadow', 'woods', 'path', 'gravel', 'road', 'terrace'].includes(t)) { const k = t === 'woods' ? 6 : ['path', 'road', 'gravel', 'terrace'].includes(t) ? 1 : 3;
      for (let i = 0; i < k; i++) if (hh(300 + i) > .4) { const lx = X + hh(310 + i) * TS, ly = Y + hh(320 + i) * TS; g.fillStyle = ['#c86a2a', '#d8a038', '#a8442a', '#b88a3a'][Math.floor(hh(330 + i) * 4)]; g.beginPath(); g.ellipse(lx, ly, 1.3, .7, hh(340 + i) * 3, 0, 7); g.fill(); } }
    if (t === 'forest') forestFloor(g, X, Y, hh, se); // MAP: ferns, twigs, cones, mushrooms in autumn, bluebells in spring
    const soft = x => ['grass', 'lawn', 'meadow', 'woods'].includes(x), hard = x => ['road', 'path', 'gravel', 'terrace', 'boardwalk'].includes(x);
    if (hard(t) && se !== 'winter' && !sc.vec?.tiles.has(ty * sc.w + tx)) for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) { if (!soft(at(tx + dx, ty + dy))) continue; // grass creeping over the edge of a path or a road
      const L = P.grass[se] || P.grass.summer; g.fillStyle = 'rgba(40,30,30,.14)'; if (dy) g.fillRect(X, dy < 0 ? Y : Y + TS - 1.2, TS, 1.2); else g.fillRect(dx < 0 ? X : X + TS - 1.2, Y, 1.2, TS);
      for (let i = 0; i < 9; i++) { const u = hh(400 + i + dx * 7 + dy * 13) * TS, l = 1 + hh(420 + i + dx * 5 + dy * 3) * 2.6, ex = dy ? X + u : dx < 0 ? X : X + TS, ey = dx ? Y + u : dy < 0 ? Y : Y + TS;
        g.strokeStyle = L[i % 3]; g.lineWidth = .55; g.beginPath(); g.moveTo(ex - dx * .6, ey - dy * .6); g.lineTo(ex + (dx ? dx * -l * -1 : (hh(440 + i) - .5) * 1.2) * (dx ? -1 : 1) * -1, ey + (dy ? -dy * l * -1 : (hh(450 + i) - .5) * 1.2) * -1); g.stroke(); } }
    // the beach: the wrack line of seaweed, shells, trails of footprints
    if (t === 'sand' && sc.distWater) {
      const dw = sc.distWater[ty * sc.w + tx];
      // the wrack line: a thin, broken thread of dried seaweed where the last high tide reached
      if (dw === 2) for (let i = 0; i < 2; i++) if (hh(60 + i) > .55) { const x = X + hh(61 + i) * TS, y = Y + 4 + hh(64 + i) * 8; g.strokeStyle = ['rgba(80,86,48,.32)', 'rgba(120,92,52,.28)'][i]; g.lineWidth = .45; g.beginPath(); g.moveTo(x - 2.4, y); g.quadraticCurveTo(x, y - .5, x + 2.4, y + .2); g.stroke(); }
      if (hh(70) > .9) { const x = X + hh(71) * TS, y = Y + hh(72) * TS; g.fillStyle = 'rgba(90,60,40,.25)'; g.beginPath(); g.ellipse(x + .4, y + .5, 1.4, .7, 0, 0, 7); g.fill(); g.fillStyle = ['#fbf3ea', '#f6d2d6', '#efe2cc'][Math.floor(hh(73) * 3)]; g.beginPath(); g.ellipse(x, y, 1.3, .9, hh(74) * 3, 0, 7); g.fill(); }
      if (dw >= 2 && dw <= 6 && hh(80) > .93) { const dir = hh(81) > .5 ? 1 : -1; for (let k = 0; k < 4; k++) { const x = X + 2 + k * 3.4 * dir + (dir < 0 ? TS - 4 : 0), y = Y + 6 + (k % 2) * 2.4; g.fillStyle = 'rgba(140,100,60,.22)'; g.beginPath(); g.ellipse(x, y, 1, .55, .3 * dir, 0, 7); g.fill(); } }
    }
    if (t === 'dune' && hh(90) > .8) { const x = X + hh(91) * TS, y = Y + hh(92) * TS; g.strokeStyle = 'rgba(150,110,60,.25)'; g.lineWidth = .5; g.beginPath(); g.moveTo(x - 5, y); g.quadraticCurveTo(x, y - 1.5, x + 5, y); g.stroke(); }
    // pool coping: white stone around any pool tile
    if (t === 'pool') {
      g.fillStyle = '#f2ede2';
      if (at(tx, ty - 1) !== 'pool') { g.fillRect(X - 1, Y - 2, TS + 2, 3); g.fillStyle = 'rgba(30,60,80,.22)'; g.fillRect(X, Y + 1, TS, 2); g.fillStyle = '#f2ede2'; }
      if (at(tx, ty + 1) !== 'pool') g.fillRect(X - 1, Y + TS - 1, TS + 2, 2.5);
      if (at(tx - 1, ty) !== 'pool') { g.fillRect(X - 2, Y - 1, 2.5, TS + 2); g.fillStyle = 'rgba(30,60,80,.16)'; g.fillRect(X + .5, Y, 1.5, TS); g.fillStyle = '#f2ede2'; }
      if (at(tx + 1, ty) !== 'pool') g.fillRect(X + TS - .5, Y - 1, 2.5, TS + 2);
    }
    // a soft edge where lawn meets gravel/road: a thin darker kerb of grass
    if (t === 'lawn' && ['gravel', 'road', 'terrace', 'path'].includes(at(tx, ty + 1)) && !sc.vec?.tiles.has((ty + 1) * sc.w + tx)) { g.fillStyle = 'rgba(40,60,30,.18)'; g.fillRect(X, Y + TS - 1, TS, 1); }
    // road markings
    if (t === 'road' && sc.roadLines) { const l = sc.roadLines.find(r => (r.dir === 'h' ? ty === r.at && tx >= r.from && tx <= r.to : tx === r.at && ty >= r.from && ty <= r.to)); if (l) { g.fillStyle = se === 'winter' ? 'rgba(230,200,110,.5)' : '#d9b65a'; if (l.dir === 'h') { if (tx % 3 !== 0) g.fillRect(X, Y + TS - .6, TS, 1.2); } else if (ty % 3 !== 0) g.fillRect(X + TS - .6, Y, 1.2, TS); } }
  }
}

// ==== MAP ==== ------------------------------------------------------------------------------------------------
// The shade of the trees on the ground: a soft pool under each canopy (falling a little down and right, as every
// shadow here does), dappled with flecks of sun; deep in summer, light in spring and autumn, thin in winter.
const CANOPY_R = { elm: 30, oak: 26, maple: 22, apple: 14, cherry: 15, willow: 26, pine: 14, black_pine: 18, beech: 30, birch: 17, tall_pine: 18, old_oak: 38, dogwood: 16 };
function canopyShade(sc, se) {
  const dyn = LOOK.on && !LOOK.off('shadows'); // SHADE: the sun's shadow of the crown is cast by render/shade.js; this is the shade right beneath it
  if (!sc._canopy) { const idx = new Map(); for (const o of sc.objects) { if (o.kind !== 'prop' || (o.t !== 'tree' && o.t !== 'wood_tree')) continue; const r = (CANOPY_R[o.p.kind] || 22) * (o.p.scale || 1), cx = o.x + r * (dyn ? .04 : .3), cy = o.y + 1, rx = r * (dyn ? .82 : 1.05), ry = r * (dyn ? .46 : .58);
      for (let ty = Math.floor((cy - ry) / TS); ty <= Math.floor((cy + ry) / TS); ty++) for (let tx = Math.floor((cx - rx) / TS); tx <= Math.floor((cx + rx) / TS); tx++) { const k = ty * sc.w + tx; let L = idx.get(k); if (!L) idx.set(k, L = []); L.push([cx, cy, rx, ry]); } }
    sc._canopy = idx; }
  const deep0 = ({ summer: .3, spring: .22, autumn: .2, winter: .16 }[se] ?? .25) * (dyn ? .62 : 1), idx = sc._canopy; // in winter: blue-grey shade on the snow under the boughs
  return (p, ux, uy, t) => { const L = idx.get(Math.floor(uy / TS) * sc.w + Math.floor(ux / TS)); if (!L) return p; let k = 0; const deep = deep0 * (t === 'forest' || t === 'trail' || t === 'stream' ? 1.55 : 1); // under the woods' own canopy, deeper
    for (const [cx, cy, rx, ry] of L) { const q = ((ux - cx) / rx) ** 2 + ((uy - cy) / ry) ** 2; if (q < 1) k = Math.max(k, smooth(clamp((1 - q) * 2.2, 0, 1))); }
    if (!k) return p; const fleck = fbm(ux / 4.2, uy / 4.2, 71); if (fleck > .66 && se !== 'winter') return mulRgb(p, 1 + (fleck - .66) * .5 * k); // a fleck of sun through the leaves
    return [p[0] * (1 - deep * k * 1.1), p[1] * (1 - deep * k * .95), p[2] * (1 - deep * k * .7)]; }; // cool, slightly blue shade
}
// Along every curved shape, once per chunk (the whole curve is stroked; the chunk canvas clips it): kerbs and
// gutters, the yellow centre line, white edge lines, brick edging, planks across a curved boardwalk or bridge, its
// rails, treads on steps, stepping stones in a stream, the stream's banks, and grass spilling over every hard edge.
function strokeOffset(g, sh, off, i0 = 0, i1 = sh.pts.length / 2) { const P = sh.pts, N = sh.N; g.beginPath(); for (let i = i0; i < i1; i++) { const x = P[i * 2] + N[i * 2] * off, y = P[i * 2 + 1] + N[i * 2 + 1] * off; i === i0 ? g.moveTo(x, y) : g.lineTo(x, y); } if (sh.kind === 'poly') g.closePath(); g.stroke(); }
function alongEvery(sh, step, f) { const P = sh.pts, n = P.length / 2; let acc = step / 2;
  for (let i = 0; i < n - 1; i++) { const ax = P[i * 2], ay = P[i * 2 + 1], bx = P[i * 2 + 2], by = P[i * 2 + 3], L = Math.hypot(bx - ax, by - ay); if (!L) continue; let u = acc;
    while (u <= L) { const t = u / L, nx = sh.N[i * 2] * (1 - t) + sh.N[i * 2 + 2] * t, ny = sh.N[i * 2 + 1] * (1 - t) + sh.N[i * 2 + 3] * t; f(ax + (bx - ax) * t, ay + (by - ay) * t, nx, ny, (bx - ax) / L, (by - ay) / L); u += step; } acc = u - L; } }
const SOFT_EDGE = new Set(['grass', 'lawn', 'meadow', 'woods', 'forest', 'marsh']);
function vecDetails(g, sc, x0, y0, wU, hU, se, P) {
  const m = 30, X0 = x0 - m, Y0 = y0 - m, X1 = x0 + wU + m, Y1 = y0 + hU + m, winter = se === 'winter', under = sc.under || sc.ground;
  const softAt = (x, y) => { const t = typeAt(sc, clamp(x, 0, sc.w * TS - .01), clamp(y, 0, sc.h * TS - .01)); VH.sh = null; return SOFT_EDGE.has(t); }; // what is really there, beside the edge
  const G = P.grass[se] || P.grass.summer;
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  for (const sh of sc.vec.shapes) { const b = sh.bbox; if (b[2] < X0 || b[0] > X1 || b[3] < Y0 || b[1] > Y1) continue; const o = sh.opts || {}, hw = sh.hw || 0, t = sh.type;
    if (t === 'road') {
      g.strokeStyle = 'rgba(30,24,30,.14)'; g.lineWidth = 2.6; strokeOffset(g, sh, hw - 1.6); strokeOffset(g, sh, -hw + 1.6); // the gutters
      if (o.kerb !== false) { g.strokeStyle = winter ? '#e8e8ec' : '#d9d2c4'; g.lineWidth = 1.3; strokeOffset(g, sh, hw - .5); strokeOffset(g, sh, -hw + .5); g.strokeStyle = 'rgba(255,250,240,.5)'; g.lineWidth = .4; strokeOffset(g, sh, hw - .9); strokeOffset(g, sh, -hw + .9); }
      if (o.line === 'centre' || o.line === 'double') { g.strokeStyle = winter ? 'rgba(230,200,110,.55)' : '#dcb65c'; g.lineWidth = .9; if (o.line === 'double') { strokeOffset(g, sh, .9); strokeOffset(g, sh, -.9); } else { g.setLineDash([7, 6]); strokeOffset(g, sh, 0); g.setLineDash([]); } }
      if (o.edges) { g.strokeStyle = 'rgba(246,242,232,.75)'; g.lineWidth = .7; strokeOffset(g, sh, hw - 3); strokeOffset(g, sh, -hw + 3); }
    } else if (t === 'path' || t === 'cobble') { g.strokeStyle = t === 'path' ? 'rgba(150,80,60,.55)' : 'rgba(110,100,90,.5)'; g.lineWidth = 1.1; strokeOffset(g, sh, hw - .5); if (sh.kind === 'line') strokeOffset(g, sh, -hw + .5); }
    else if ((t === 'boardwalk' || t === 'dock' || t === 'bridge') && sh.kind === 'line') { // planks across, a shadow line between each; rails on a bridge
      g.strokeStyle = t === 'bridge' ? 'rgba(60,40,24,.4)' : 'rgba(80,56,36,.38)'; g.lineWidth = .5; alongEvery(sh, t === 'bridge' ? 3.2 : 4, (x, y, nx, ny) => { g.beginPath(); g.moveTo(x + nx * (hw - .6), y + ny * (hw - .6)); g.lineTo(x - nx * (hw - .6), y - ny * (hw - .6)); g.stroke(); });
      if (t === 'bridge' || o.rails) { for (const s of [1, -1]) { g.strokeStyle = 'rgba(30,20,20,.25)'; g.lineWidth = 2; strokeOffset(g, sh, s * (hw - .2) + 1.2); g.strokeStyle = o.railC || (t === 'bridge' ? '#7a5a3a' : '#9a7a58'); g.lineWidth = 1.6; strokeOffset(g, sh, s * (hw - .8));
        g.fillStyle = shade3(o.railC || '#6a4a2e'); alongEvery(sh, 9, (x, y, nx, ny) => { g.fillRect(x + nx * s * (hw - .8) - 1.1, y + ny * s * (hw - .8) - 1.1, 2.2, 2.2); }); } } }
    else if (t === 'steps') { g.strokeStyle = 'rgba(50,34,24,.5)'; g.lineWidth = .7; alongEvery(sh, 3.4, (x, y, nx, ny) => { g.beginPath(); g.moveTo(x + nx * hw, y + ny * hw); g.lineTo(x - nx * hw, y - ny * hw); g.stroke(); });
      g.strokeStyle = 'rgba(255,240,220,.25)'; g.lineWidth = .4; alongEvery(sh, 3.4, (x, y, nx, ny, dx, dy) => { g.beginPath(); g.moveTo(x + nx * hw + dx * .8, y + ny * hw + dy * .8); g.lineTo(x - nx * hw + dx * .8, y - ny * hw + dy * .8); g.stroke(); });
      for (const s of [1, -1]) { g.strokeStyle = '#6a5040'; g.lineWidth = 1.2; strokeOffset(g, sh, s * (hw - .4)); } }
    else if (t === 'stream') { // banks: tufts and reeds leaning over the water, the odd stone; a few light streaks on the current
      alongEvery(sh, 2.6, (x, y, nx, ny, dx, dy) => { for (const s of [1, -1]) { const k = hash(x | 0, y | 0, s > 0 ? 3 : 4); const ex = x + nx * s * (hw + .6), ey = y + ny * s * (hw + .6);
        if (k > .55 && !winter) { g.strokeStyle = G[Math.floor(k * 9) % 3]; g.lineWidth = .55; for (let b = -1; b <= 1; b++) { g.beginPath(); g.moveTo(ex + dx * b, ey + dy * b); g.lineTo(ex - nx * s * (1.6 + k * 2) + dx * b * 1.6, ey - ny * s * (1.6 + k * 2) - 1.5 + dy * b * 1.6); g.stroke(); } }
        else if (k < .12) { g.fillStyle = 'rgba(40,30,30,.25)'; g.beginPath(); g.ellipse(ex + .6, ey + .6, 1.6, 1, 0, 0, 7); g.fill(); g.fillStyle = '#a8a294'; g.beginPath(); g.ellipse(ex, ey, 1.5, 1, 0, 0, 7); g.fill(); } } });
      if (!winter) { g.strokeStyle = 'rgba(235,250,250,.35)'; g.lineWidth = .45; alongEvery(sh, 11, (x, y, nx, ny, dx, dy) => { const off = (hash(x | 0, y | 0, 5) - .5) * hw; g.beginPath(); g.moveTo(x + nx * off - dx * 2.4, y + ny * off - dy * 2.4); g.lineTo(x + nx * off + dx * 2.4, y + ny * off + dy * 2.4); g.stroke(); }); } }
    else if (t === 'ford') { alongEvery(sh, 5.2, (x, y, nx, ny) => { const j = (hash(x | 0, y | 0, 6) - .5) * 2, sx = x + nx * j, sy = y + ny * j, r = 2.6 + hash(x | 0, y | 0, 7);
      g.strokeStyle = 'rgba(240,252,252,.55)'; g.lineWidth = .5; g.beginPath(); g.ellipse(sx, sy + .4, r + 1, r * .7 + .8, 0, 0, 7); g.stroke(); // the water parting round it
      g.fillStyle = 'rgba(30,40,40,.3)'; g.beginPath(); g.ellipse(sx + .7, sy + .8, r, r * .66, 0, 0, 7); g.fill(); g.fillStyle = winter ? '#c8ccd0' : '#a29a8c'; g.beginPath(); g.ellipse(sx, sy, r, r * .66, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,250,240,.35)'; g.beginPath(); g.ellipse(sx - r * .3, sy - r * .25, r * .5, r * .3, 0, 0, 7); g.fill(); if (!winter && hash(x | 0, y | 0, 8) > .5) { g.fillStyle = 'rgba(110,140,70,.6)'; g.fillRect(sx + r * .2, sy - r * .4, 1.2, .8); } }); }
    // grass spilling over a hard edge (and a thin shadow where the hard ground begins)
    if (!winter && o.grassEdge !== false && ['road', 'path', 'gravel', 'terrace', 'trail', 'cobble', 'flag', 'boardwalk', 'steps'].includes(t)) {
      const L = sh.kind === 'line' ? [1, -1] : [1];
      for (const s of L) alongEvery(sh, 2.2, (x, y, nx, ny, dx, dy) => { const ex = x + nx * s * hw, ey = y + ny * s * hw; if (!softAt(ex + nx * s * 3, ey + ny * s * 3)) return; const k = hash(Math.round(ex * 3), Math.round(ey * 3), 9);
        g.strokeStyle = 'rgba(40,30,30,.1)'; g.lineWidth = .9; g.beginPath(); g.moveTo(ex - dx * 1.2 - nx * s * .5, ey - dy * 1.2 - ny * s * .5); g.lineTo(ex + dx * 1.2 - nx * s * .5, ey + dy * 1.2 - ny * s * .5); g.stroke();
        if (k < .3) return; g.strokeStyle = G[Math.floor(k * 7) % 3]; g.lineWidth = .55; const l = 1 + k * 2.4; for (let b = 0; b < 2; b++) { const bx = ex + dx * (b - .5) * 1.3, by = ey + dy * (b - .5) * 1.3; g.beginPath(); g.moveTo(bx + nx * s * 1.2, by + ny * s * 1.2); g.lineTo(bx - nx * s * l * .7 + dx * (k - .5), by - ny * s * l * .7 - .8); g.stroke(); } }); }
  }
  g.restore();
}
const shade3 = c => c;
function forestFloor(g, X, Y, hh, se) {
  if (hh(500) > .55 && se !== 'winter') { // a fern: fronds fanning from a crown
    const cx = X + 3 + hh(501) * 10, cy = Y + 4 + hh(502) * 10, n = 5 + Math.floor(hh(503) * 3), col = se === 'autumn' ? ['#a8742e', '#c08a3a', '#8a5a2a'] : se === 'spring' ? ['#6fae4a', '#8ac25a', '#5e9a3e'] : ['#3f7a36', '#55923f', '#2f6a30'];
    g.lineCap = 'round'; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i / (n - 1) - .5) * 2.6, L = 4 + hh(510 + i) * 3, ex = cx + Math.cos(a) * L, ey = cy + Math.sin(a) * L * .7;
      g.strokeStyle = col[i % 3]; g.lineWidth = .5; g.beginPath(); g.moveTo(cx, cy); g.quadraticCurveTo(cx + Math.cos(a) * L * .6, cy + Math.sin(a) * L * .6 - 1, ex, ey); g.stroke();
      for (let k = 1; k < 5; k++) { const u = k / 5, px = cx + (ex - cx) * u, py = cy + (ey - cy) * u - Math.sin(u * Math.PI) * .8, pl = (1 - u) * 1.8 + .4; g.beginPath(); g.moveTo(px, py); g.lineTo(px - Math.sin(a) * pl, py + Math.cos(a) * pl * .7); g.moveTo(px, py); g.lineTo(px + Math.sin(a) * pl, py - Math.cos(a) * pl * .7); g.stroke(); } } }
  if (hh(520) > .7) { const x = X + hh(521) * 14, y = Y + hh(522) * 14, a = hh(523) * 3; g.strokeStyle = 'rgba(90,64,44,.7)'; g.lineWidth = .6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 4, y + Math.sin(a) * 2); g.lineTo(x + Math.cos(a) * 5 + 1, y + Math.sin(a) * 2.6 - .8); g.stroke(); } // a twig
  if (hh(530) > .8) { const x = X + hh(531) * 14, y = Y + hh(532) * 14; g.fillStyle = '#7a5434'; g.beginPath(); g.ellipse(x, y, .9, 1.3, .4, 0, 7); g.fill(); g.fillStyle = 'rgba(255,230,190,.3)'; g.fillRect(x - .4, y - .6, .5, .4); } // a cone
  if (se === 'autumn' && hh(540) > .72) { const x = X + hh(541) * 13 + 1, y = Y + hh(542) * 13 + 2, red = hh(543) > .7; // a little cluster of mushrooms
    for (let k = 0; k < 2 + Math.floor(hh(544) * 2); k++) { const mx = x + k * 2.2 - 1, my = y + (k % 2) * 1.2, r = 1.1 + hh(545 + k) * .8; g.fillStyle = '#efe6d2'; g.fillRect(mx - .3, my - 1.6, .6, 1.6); g.fillStyle = red ? '#c8382a' : ['#c89a5a', '#a8784a', '#e2c896'][k % 3]; g.beginPath(); g.ellipse(mx, my - 1.6, r, r * .62, 0, Math.PI, 0); g.fill(); if (red) { g.fillStyle = '#fbf3e8'; g.fillRect(mx - .4, my - 2.1, .4, .3); g.fillRect(mx + .3, my - 1.9, .3, .3); } } }
  if (se === 'spring' && hh(550) > .6) { const x = X + hh(551) * 12 + 2, y = Y + hh(552) * 12 + 2; for (let k = 0; k < 5; k++) { const fx = x + (hh(553 + k) - .5) * 6, fy = y + (hh(560 + k) - .5) * 4; g.strokeStyle = '#4e8a3e'; g.lineWidth = .35; g.beginPath(); g.moveTo(fx, fy + 1.6); g.quadraticCurveTo(fx + .3, fy, fx + .8, fy - .2); g.stroke(); g.fillStyle = k % 4 ? '#7a8ae8' : '#f6f2fa'; g.beginPath(); g.ellipse(fx + .8, fy, .5, .7, .4, 0, 7); g.fill(); } } // bluebells
}
// ==== /MAP ====
export const _typeAt = typeAt; // MAP: for tools (the outdoor preview's checks)
