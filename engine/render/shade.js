// ==== SHADE ==== The sun's shadows outdoors, and the switch for the realism pass (LOOK).
// The sun crosses the sky by the hour and the season (core/time.js SUN): from the east in the morning (shadows lean left),
// high and to the south at noon (short shadows, falling a little down and right, as the painted light has always come from
// the upper left), from the west in the evening (shadows long to the right; longest in the golden hour). Every standing
// thing outdoors casts one:
// - props cast their own silhouette (the sprite, made opaque and softened once, then sheared along the sun: a lamp post
//   throws a thin line, a tree its crown, an umbrella a disc on the sand), so the shapes are right without being drawn;
// - buildings, hedges, fences and walls cast their footprint pushed up to their height (a prism's shadow);
// The shadows are drawn into small pictures per ground chunk (1 px a world unit: they are soft), as one opaque union (no
// darker overlaps), and laid into the view's ground layer at the sun's strength: free a frame. The sun moves in 64 steps a
// day; a new step's chunks are built a few ms a frame in the background and swapped in when all in view are ready.
// `globalThis.__lookOff = true` (or { shadows: true }) turns the pass off for A/B measurements and pictures.
import { TS, clamp } from '../core/util.js';
import { SUN } from '../core/time.js';
import { canvas, LOOK, SHADOWS } from './paint.js';
import { CH, fbm } from './ground.js';
import { PROPS } from './props.js';
import { buildingSize } from './buildings.js';

export { LOOK };
// outdoor props paint only their contact shade (paint.js shadow): their cast shadow is this module's
for (const def of Object.values(PROPS)) { const d0 = def.draw; if (!d0 || d0._shade) continue; def.draw = (g, o, se) => { const was = SHADOWS.cast; SHADOWS.cast = LOOK.on && !LOOK.off('shadows') && !def.water && !def.flat; try { return d0(g, o, se); } finally { SHADOWS.cast = was; } }; def.draw._shade = true; }

// the sun at an hour: { a: strength 0..1, dx, dy: the way shadows fall (unit), L: shadow length per unit of height, k: step key }
const ELEV = { summer: 70, spring: 56, autumn: 46, winter: 32 };
export function sunAt(hour, season, darkness = 0, wx = null) {
  const [rise, set] = SUN[season] || SUN.summer, u0 = (hour - rise) / (set - rise);
  if (!(u0 > 0 && u0 < 1)) return null;
  const step = Math.round(u0 * 64), u = clamp(step / 64, .01, .99), el = Math.max(5, (ELEV[season] || 60) * Math.sin(u * Math.PI)) * Math.PI / 180;
  const L = clamp(1 / Math.tan(el), .32, 2.7), ang = 2.55 - 2.25 * u;
  let a = Math.min(1, Math.sin(u0 * Math.PI) * 5) * clamp(1 - darkness / .45, 0, 1);
  if (wx) a *= clamp(1 - (wx.cloud || 0) * .85 - (wx.fog || 0) * .9 - (wx.rain || 0) * .5, 0, 1);
  return { a, dx: Math.cos(ang), dy: Math.sin(ang), L, ang, k: `${season}|${step}` };
}

const COL = [44, 34, 70]; // a cool violet: shade reads blue beside warm sunlight
const SIL = new WeakMap();
let DAP = null; const dapple = () => { if (DAP) return DAP; DAP = new Float32Array(128 * 128); for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) DAP[y * 128 + x] = fbm(x / 3.2, y / 2.6, 5); return DAP; }; // dapple noise, made once
// a sprite as an opaque, softened shape (once per picture), 1 px a world unit
function silhouette(sp, leafy) {
  let s = SIL.get(sp); if (s) return s;
  const w = Math.max(1, Math.ceil(sp.w)), h = Math.max(1, Math.ceil(sp.h)), m = 2, a = canvas(w, h), ag = a.getContext('2d', { willReadFrequently: true });
  ag.imageSmoothingEnabled = true; ag.imageSmoothingQuality = 'medium'; ag.drawImage(sp.c, 0, 0, w, h);
  const im = ag.getImageData(0, 0, w, h), d = im.data;
  for (let i = 0; i < d.length; i += 4) { const al = d[i + 3]; d[i] = COL[0]; d[i + 1] = COL[1]; d[i + 2] = COL[2]; d[i + 3] = al > 150 ? 255 : al > 90 ? (al - 90) * 4.2 : 0; } // the soft painted shadows under things don't cast
  if (leafy) { const N = dapple(), ox = leafy * 13; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (!d[i + 3]) continue; const n = N[((y + ox) & 127) * 128 + ((x + ox * 3) & 127)]; if (n > .6) d[i + 3] *= Math.max(.12, 1 - (n - .6) * 4.5); } } // sun through the leaves: dapples
  ag.putImageData(im, 0, 0);
  const c = canvas(w + m * 2, h + m * 2), cg = c.getContext('2d'); cg.globalAlpha = .5; for (const [dx, dy] of [[-.5, 0], [.5, 0], [0, -.5], [0, .5]]) cg.drawImage(a, m + dx, m + dy); // softened (four half-pixel offsets: cheaper than a blur filter)
  s = { c, m }; SIL.set(sp, s); return s;
}
// who casts, worked out once a scene: [type, o, height, bounds pad]
// how much of a picture's height is really height: a lounger or a car seen from above is mostly its length (depth), so
// its shadow is shorter than the picture is tall
const CAST_K = { lounger: .28, daybed: .45, beach_chair: .55, bench: .6, car: .5, picnic_table: .55, garden_set: .7, cafe_table: .75, cabana: .8, fountain: .5, firepit: .35, driftwood: .3, log: .45,
  boulder: .7, rock: .65, cooler: .75, surf_rack: .85, tent: .75, gazebo: .85, hammock: .45, flower_cart: .75, lobster_traps: .7, crates: .85, stump: .7, haybale: .8, kiosk: .9, market_stall: .9,
  lemonade: .9, stand: .9, bicycle: .8, sandcastle: .6, guitar_case: .3, planter: .85, ice_cream_cart: .85, beach_bar: .85 };
const LEAFY = new Set(['tree', 'wood_tree']);
const NOCAST = new Set(['string_lights', 'bunting', 'net', 'volley_net', 'tennis_court', 'croquet']);
function casters(sc) {
  if (sc._casters) return sc._casters; const out = [];
  for (const o of sc.objects) {
    if (o.kind === 'building') { const { W, D, wallH, roofH, st } = buildingSize(o.b); out.push({ t: 'box', o, x0: o.x, y0: o.y - D, x1: o.x + W, y1: o.y, h: wallH + (st.roofType === 'flat' ? 2 : roofH * .42) }); continue; }
    if (o.kind !== 'prop' || o.flat) continue; const def = PROPS[o.t];
    if (o.t === 'run') { if (o.pts) out.push({ t: 'run', o, h: o.runH || 14, x0: o.x - 4, x1: o.x + (o.runW || 60), y0: o.y - (o.runD || 60), y1: o.y + 2 }); continue; }
    if (!def || def.water || NOCAST.has(o.t)) continue;
    if (def.segment) { const p = o.p, w = (p.w || 1) * TS, d = (p.d || 1) * TS, x0 = p.x * TS, y0 = p.y * TS; out.push({ t: 'box', o, x0, y0: y0 + (d > TS ? 2 : d - 5), x1: x0 + w, y1: y0 + d - 1, h: o.t === 'hedge' ? (p.h || 22) * .9 : o.t === 'stone_wall' ? (p.h || 8) : 9, thin: o.t === 'picket' }); continue; }
    let bw = 40, bh = 40; try { const b = def.box(o.p); bw = b[0]; bh = b[1]; } catch (e) { /* a box that needs more than the params: a guess */ }
    const k = CAST_K[o.t] ?? 1; out.push({ t: 'sil', o, h: bh * k, k, leafy: LEAFY.has(o.t) ? 3 + (Math.round(o.x + o.y) % 7) : 0, x0: o.x - bw / 2 - 4, x1: o.x + bw / 2 + 4, y0: o.y - bh, y1: o.y + 6 });
  }
  return (sc._casters = out);
}
// where a caster's shadow can reach with this sun (for culling)
function reach(c, sun) { const r = c.h * sun.L + 4, ex = sun.dx * r, ey = sun.dy * r;
  return [Math.min(c.x0, c.x0 + ex) - 6, Math.min(c.y0, c.y1 + ey) - 6, Math.max(c.x1, c.x1 + ex) + 6, Math.max(c.y1, c.y1 + ey) + 6]; }
// the convex hull of a few points (a prism's shadow: its base and its top pushed along the sun)
function hull(P) { P.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
  for (const p of P) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  return lo.slice(0, -1).concat(up.slice(0, -1)); }
function poly(g, pts) { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); }
function cast(g, c, sun, se, x0, y0, objectSprite) {
  const vx = sun.dx * sun.L * (c.k || 1), vy = sun.dy * sun.L * (c.k || 1);
  if (c.t === 'sil') { const sp = objectSprite(c.o, se); if (!sp?.c) return; const s = silhouette(sp, c.leafy), o = c.o;
    g.setTransform(1, 0, -vx, -vy, o.x + sp.ox - vx * sp.oy - x0, o.y - vy * sp.oy - y0); g.drawImage(s.c, -s.m, -s.m); return; }
  g.setTransform(1, 0, 0, 1, -x0, -y0);
  if (c.t === 'box') { const ex = vx * c.h, ey = vy * c.h, R = [[c.x0, c.y0], [c.x1, c.y0], [c.x1, c.y1], [c.x0, c.y1]];
    if (c.thin) { g.globalAlpha = .55; } poly(g, hull([...R, ...R.map(([x, y]) => [x + ex, y + ey])])); g.globalAlpha = 1; return; }
  if (c.t === 'run') { const P = c.o.pts, ox = c.o.x, oy = c.o.y, ex = vx * c.h, ey = vy * c.h, k = c.o.p?.kind || 'hedge';
    if (k === 'hedge' || k === 'stone') { for (let i = 0; i + 3 < P.length; i += 2) { const ax = ox + P[i], ay = oy + P[i + 1], bx = ox + P[i + 2], by = oy + P[i + 3]; poly(g, [[ax, ay], [bx, by], [bx + ex, by + ey], [ax + ex, ay + ey]]); } return; }
    g.globalAlpha = .6; g.strokeStyle = g.fillStyle; g.lineWidth = 1.3; g.lineJoin = 'round'; for (const f of [.45, .9]) { g.beginPath(); for (let i = 0; i + 1 < P.length; i += 2) { const x = ox + P[i] + ex * f, y = oy + P[i + 1] + ey * f; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } // the rails' shadows; the posts' are lost in them
    g.globalAlpha = 1; }
}

export function makeShade(objectSprite) {
  const S = CH * TS;
  const SH = { sun: null, want: '', shown: '', a: 0 };
  const build = (sc, i, j, sun, se) => { const x0 = i * S, y0 = j * S, c = canvas(S, S), g = c.getContext('2d'); g.fillStyle = `rgb(${COL})`;
    for (const cs of casters(sc)) { const r = reach(cs, sun); if (r[2] < x0 || r[0] > x0 + S || r[3] < y0 || r[1] > y0 + S) continue; try { cast(g, cs, sun, se, x0, y0, objectSprite); } catch (e) { /* a caster that can't be drawn casts nothing */ } }
    return c; };
  const store = sc => sc._shade || (sc._shade = new Map());
  const get = (sc, i, j, key) => store(sc).get(i + ',' + j)?.[key];
  const put = (sc, i, j, key, c) => { const M = store(sc), id = i + ',' + j; let e = M.get(id); if (!e) { e = {}; } else M.delete(id); e[key] = c; for (const k of Object.keys(e)) if (k !== key && k !== SH.shown && k !== SH.want) delete e[k]; M.set(id, e);
    while (M.size > 36) M.delete(M.keys().next().value); };
  // once a frame (outdoors): the sun now, and the chunks of the next step made a few ms at a time; returns the key the ground layer should carry
  SH.frame = (sc, state, wx, vis, level) => {
    if (!sc.outdoor || !LOOK.on || LOOK.off('shadows')) { SH.sun = null; SH.shown = SH.want = ''; return ''; }
    const sun = sunAt(state.hour ?? 12, state.season, state.darkness || 0, wx); SH.se = state.season;
    if (!sun || sun.a < .02) { SH.sun = null; SH.shown = SH.want = ''; return ''; }
    const fresh = sc.id !== SH.sc; SH.sc = sc.id; SH.want = sun.k; SH.next = sun;
    if (!SH.shown || fresh || !SH.sun) { SH.shown = sun.k; SH.sun = sun; } // arriving: drawn at once, behind the fade
    else if (SH.shown !== SH.want) { const until = performance.now() + (level >= 2 ? 1.2 : 2); let all = true;
      for (const [i, j] of vis) { if (get(sc, i, j, SH.want)) continue; if (performance.now() > until) { all = false; break; } put(sc, i, j, SH.want, build(sc, i, j, sun, state.season)); }
      if (all && vis.every(([i, j]) => get(sc, i, j, SH.want))) { SH.shown = SH.want; SH.sun = sun; } }
    SH.a = Math.round(sun.a * 25) / 25; SH.sun.a = sun.a;
    return SH.shown + '|' + SH.a;
  };
  // the shadows over a rectangle of the world, into g (in world units): the ground layer's paint
  SH.draw = (g, sc, X0, Y0, X1, Y1) => {
    const sun = SH.sun; if (!sun || !SH.shown || !sc.outdoor) return; g.save(); g.globalAlpha = .36 * SH.a; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'low';
    for (let j = Math.max(0, Math.floor(Y0 / S)); j * S < Y1 && j * CH < sc.h; j++) for (let i = Math.max(0, Math.floor(X0 / S)); i * S < X1 && i * CH < sc.w; i++) {
      let c = get(sc, i, j, SH.shown); if (!c) { c = build(sc, i, j, sun, SH.se); put(sc, i, j, SH.shown, c); } g.drawImage(c, i * S, j * S, S, S); }
    g.restore(); };
  // the ring just off screen, ahead of time (with the ground's own warming)
  SH.warm = (sc, ring, until) => { const sun = SH.sun; if (!sun || !SH.shown) return; for (const [i, j] of ring) { if (performance.now() > until) return; if (!get(sc, i, j, SH.shown)) put(sc, i, j, SH.shown, build(sc, i, j, sun, SH.se)); } };
  return SH;
}
// LOOK: grounded people: a soft pool of shade round the feet and a dark core right under them (where the light can't
// reach at all), from one small picture made once (cheaper than a gradient a figure a frame)
let FOOT = null;
function footPic() { if (FOOT) return FOOT; const c = canvas(64, 24), g = c.getContext('2d'); g.translate(32, 12); g.scale(1, 12 / 32);
  const G = g.createRadialGradient(0, 0, 0, 0, 0, 32); G.addColorStop(0, 'rgba(36,22,36,1)'); G.addColorStop(.35, 'rgba(36,22,36,.62)'); G.addColorStop(.7, 'rgba(36,22,36,.2)'); G.addColorStop(1, 'rgba(36,22,36,0)'); g.fillStyle = G; g.fillRect(-32, -32, 64, 64); return (FOOT = c); }
export const SHQ = { level: 0 }; // the governor's level (view.js sets it each frame): cheaper paths when frames run long
export function footShadow(ctx, x, y, k = 1) { if (!LOOK.on || LOOK.off('people')) return false; const c = footPic();
  if (SHQ.level >= 2) { ctx.globalAlpha = .55; ctx.drawImage(c, x - 7 * k, y - 2.6 * k, 14 * k, 5.2 * k); ctx.globalAlpha = 1; return true; } // one picture, not two
  ctx.globalAlpha = .42; ctx.drawImage(c, x - 8 * k, y - 3 * k, 16 * k, 6 * k); ctx.globalAlpha = .5; ctx.drawImage(c, x - 4 * k, y - 1.3 * k, 8 * k, 2.6 * k); ctx.globalAlpha = 1; return true; }
// the people's sun (game.js G.sun): which way their shadows fall and how long ({ ang, len, a }, len for a 38-unit figure)
export function peopleSun(hour, season, darkness, weather) { if (!LOOK.on || LOOK.off('shadows')) return undefined; const s = sunAt(hour, season, darkness, null); if (!s || s.a < .02) return null; const w = ['clear', 'heat', 'wind'].includes(weather) ? 1 : .25; return { ang: s.ang, len: 38 * s.L * .92, a: s.a * w, dx: s.dx, dy: s.dy, L: s.L }; }
// ==== /SHADE ====
