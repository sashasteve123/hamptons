// ROOMLIGHT: the light inside a room, as the hours move it. The sun comes in at each real window of the home and lies on
// the floor as a patch with the window's panes in it (and a faint shaft through the air with dust turning in it): short and
// pale under the window at noon, slanting long and honeyed toward the golden hour, from the east in the morning and the west
// in the evening, gone at night (a cool trace of moonlight on clear nights instead), thinned by cloud, fog and rain.
// Lamps come on one by one at dusk (earlier on a dark wet afternoon) and grow warmer as the evening deepens: each throws a
// pool on the floor, a shade that glows, sconces wash the wall above and below them, pendants and chandeliers light the
// floor beneath. Candles and fires flicker like flames, not like a metronome, and a fire throws a warm pulsing wash on the
// floor before the hearth and up the chimney breast. Sheers stir now and then at open windows on a fair day.
// World-agnostic: it reads the scene (windows, lights, furniture, wall decor) and the clock; nothing to configure.
// Cost (SMOOTH): the steady light (sun patches, pools, washes) is drawn once into a small picture of the part of the scene
// in view (1 px a world unit) and rebuilt only when it changes (every few game minutes, or a lamp switching), then added
// into the view's soft glow layer with one draw; only flames, fire washes, curtains and motes are drawn live.
import { TS, clamp, hash } from '../core/util.js';
import { SUN } from '../core/time.js';
import { WX } from './weather.js';

const CALMWX = { cloud: 0, fog: 0, rain: 0, storm: 0, wind: .2, snow: 0, heat: 0 };
const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t].map(v => Math.round(v));
const rgb = c => c.join(',');
const smooth = t => t * t * (3 - 2 * t);
const OVER = { pendant: 'pendant', chandelier: 'chandelier', ceiling_fan: 'pendant' }, TABLE = { side_table: 1, nightstand: 1, console: 1, dresser: 1, desk: 1, vanity: 1 };
const sunLen = (w, elev) => w.H * (.6 + 3 * Math.pow(1 - elev, 1.2)); // a high sun lies close under the window, a low one reaches across the room
// a flame's breath: a few unrelated waves and, now and then, a gutter (a dip when a draught finds it)
export function flick(t, s, kind) { const f = Math.sin(t * 7.3 + s) * .05 + Math.sin(t * 12.7 + s * 1.7) * .035 + Math.sin(t * 23.1 + s * .37) * .022 + Math.sin(t * 2.1 + s * 2.3) * .03;
  const gut = Math.pow(Math.max(0, Math.sin(t * .53 + s * 3.1)), 18) * (kind === 'fire' ? .1 : .16); return (kind === 'fire' ? .88 : .92) + f * (kind === 'fire' ? 1.6 : 1) - gut; }

export function makeRoomLight() {
  const RL = { on: false };
  let cache = null, cacheKey = '', now = null;
  // ---- the scene, once: its windows (from the layout itself), what each light belongs to, the wall sconces ----
  function prepare(sc) {
    if (sc._rl && sc._rl.n === sc.objects.length) return sc._rl;
    const wins = [];
    for (const w of sc.windows || []) { const below = sc.roomOf?.(w.tx, w.ty + 1); if (!below || sc.wallTiles?.[w.ty + 1]?.[w.tx]) continue; // a window in a face, with the room in front of it
      const F = (w.ty + 1) * TS; wins.push({ tx: w.tx, ty: w.ty, X: w.tx * TS + 3, Y: F - 22, W: TS - 6, H: 18, F, rect: below.rect, room: below, seed: hash(w.tx, w.ty, 77) }); }
    const furn = sc.objects.filter(o => o.kind === 'furniture');
    for (const L of sc.lights) { if (L.kind === 'window' || L._rl) continue;
      const o = L.of || furn.find(o => Math.abs(o.x + (o.f.w || 1) * TS / 2 - L.x) < 1.2 && o.y - L.y >= -2 && o.y - L.y < 72);
      const t = o ? (OVER[o.t] || (o.t === 'floor_lamp' ? 'floor' : o.t === 'fireplace' ? 'fire' : TABLE[o.t] ? 'table' : L.kind === 'candle' ? 'candle' : 'other')) : L.kind === 'fire' ? 'fire' : L.kind === 'candle' ? 'candle' : 'other';
      const fy = o ? o.y : L.y + 22, rm = sc.roomOf?.(Math.floor(L.x / TS), Math.floor((fy - 2) / TS)); L._rl = { t, fy, s: hash(Math.round(L.x), Math.round(L.y), 5) * 40, dark: !!rm && !wins.some(w => w.room === rm) }; } // dark: a room with no window (its lamps are on all day)
    // wall sconces: a light of their own (so the night keeps a pool round them too)
    if (!sc._rlSconce) { sc._rlSconce = true; for (const d of sc.home?.decor || []) if (d.t === 'sconce') { const x = d.x * TS + (d.w || 1) * TS / 2, F = d.y * TS;
      sc.lights.push({ x, y: F - 18, r: 30, c: [255, 210, 150], kind: 'lamp', sconce: true, _rl: { t: 'sconce', fy: F, s: hash(d.x, d.y, 6) * 40 } }); } }
    // candles set on a restaurant's tables (`candles: true`) are lit in the evening; at home COZY lights its own
    if (!sc._rlCandles && !sc._cozy) { sc._rlCandles = true; for (const o of furn) if (o.t === 'dining_table' && o.f.candles && !o.f.candelabra) { const W = (o.f.w || 1) * TS, D = (o.f.d || 1) * TS;
      sc.lights.push({ x: o.x + W / 2, y: o.y - D / 2 - 8, r: 18, c: [255, 190, 118], kind: 'candle', venue: true, off: true, flames: [-8, 8].map(dx => [o.x + W / 2 + dx, o.y - D / 2 - 6.4]), _rl: { t: 'candle', fy: o.y - 2, s: hash(o.x, o.y, 8) * 40 } }); } }
    return (sc._rl = { n: sc.objects.length, wins });
  }

  // ---- the hour: the sun's arc, the moon's, the sky, how deep into the evening ----
  function hour(state) {
    const se = state.season || 'summer', [rise, set] = SUN[se] || SUN.summer, h = state.hour ?? 12, wx = state.player ? WX.now || CALMWX : CALMWX, night = Math.min(1, (state.darkness || 0) / .55);
    const u = (h - rise) / (set - rise), elev = u > 0 && u < 1 ? Math.sin(u * Math.PI) : 0, gold = state.golden ?? clamp(1 - Math.abs(h - (set - 1.1)) / 1.8, 0, 1);
    const sky = clamp(1 - wx.cloud * .92, 0, 1) * (1 - (wx.fog || 0) * .6) * (1 - (wx.rain || 0) * .5) * (se === 'winter' ? .82 : 1);
    const sunA = elev > 0 ? clamp(elev * 5, 0, 1) * sky * (1 - night) * (1 + gold * .5) * (1 - .5 * clamp(Math.max(wx.rain || 0, (wx.storm || 0) * 1.2, (wx.fog || 0) * .8), 0, 1)) : 0, /* SKY: dimmer still in rain, storm and fog */ morning = clamp(1 - (h - rise) / 3, 0, 1);
    const wet = clamp(Math.max(wx.rain || 0, (wx.storm || 0) * 1.2, (wx.fog || 0) * .8, (wx.cloud || 0) * .7), 0, 1); // SKY: rain, a storm, fog: a thin grey-blue light, not sunshine
    const col = mixc(mixc(mixc([255, 246, 226], [255, 212, 170], morning), [255, 170, 92], Math.pow(gold, .8)), [196, 208, 228], wet * .85);
    const hh = h < 6 ? h + 24 : h, deep = clamp((hh - set) / 4.5, 0, 1), um = clamp(((hh - set - 1) / (rise + 24 - set - 2)), 0, 1);
    const moonA = night > .6 && Q < 2 ? .085 * (night - .6) / .4 * clamp(1 - wx.cloud * 1.2, 0, 1) * (1 - (wx.fog || 0)) : 0;
    // a dark afternoon: cloud, rain, a storm or thick fog bring the lamps on early
    const gloom = clamp((Math.max(wx.cloud, (wx.fog || 0) * .8) - .4) / .35, 0, 1);
    return { h, hh, rise, set, u, elev, sunA, col, gold, deep, um, moonA, gloom, night, wx, se, morning };
  }
  let Q = 0;
  // how far on a lamp is (0..1): it comes on at its own minute about sunset (each lamp a little different, as people go round
  // the house switching them on), stays on into the night a little lower after one, and is off by day unless it's gloomy
  RL.lamp = L => { const r = L._rl; if (!now || !r || L.always) return 1; if (!(L.kind === 'lamp' || r.t === 'chandelier')) return 1;
    const { hh, set, rise, gloom } = now, s = r.s / 40, on = set - .95 + s * 1.15, off = rise + 24 + .2 + s * .9; // hh runs from 6 am to 6 am
    let k = clamp((hh - on) / .06, 0, 1) * clamp((off - hh) / .06, 0, 1);
    if (r.dark) k = Math.max(k, .8); // a room without a window keeps its lamps on
    if (gloom > 0 && s < .72) k = Math.max(k, gloom * clamp((hh - (rise + .5)) / .1, 0, 1)); // a grey afternoon: most of the lamps on
    return k * (hh > 25 ? .72 : 1) * (r.t === 'chandelier' ? 1 - .4 * now.deep : 1); }; // chandeliers dimmed for dinner as the evening goes on
  // a lamp's colour: its own at dusk, warming toward amber as the evening goes on
  RL.color = L => { if (!now || !L._rl || L.always || L.kind === 'fire') return L.c.join(','); return rgb(mixc(L.c, [255, 168, 92], (L.kind === 'candle' ? .25 : .55) * now.deep)); };
  RL.flick = (L, t) => flick(t, L._rl?.s ?? L.x * .13, L.kind);
  // a grey day dims the room like an early dusk (the view treats it as that much night indoors), so the lamps tell
  RL.dim = () => (RL.on && now ? now.gloom * .52 * (1 - now.night) : 0);

  // ---- per frame: what changes live, and the steady light (from the cache) ----
  RL.frame = (sc, state, level) => { Q = level || 0; if (!sc.inside || globalThis.__noRoomLight) { RL.on = false; now = null; return; } /* (__noRoomLight: for measuring) */ RL.on = true; RL.sc = sc; RL.state = state; RL.P = prepare(sc); now = hour(state);
    const eve = (state.darkness || 0) > .08 || now.hh >= now.set - .4; for (const L of sc.lights) if (L.venue) L.off = !eve; }; // a restaurant's candles: lit for dinner

  // the floor pane of sunlight for a window: [near-left, near-right, far-right, far-left] in world units, panes split
  function patch(w, slant, len, d0) { const a = w.F + d0, b = a + len, sx = d => slant * (d * .85 + 3);
    return { a, b, ax: sx(d0), bx: sx(d0 + len) }; }
  function drawSun(g, w, A, col, elev, slant, moon) {
    const len = sunLen(w, elev), d0 = 1 + 4 * (1 - elev), P = patch(w, slant, len, d0), [rx, ry, rw, rh] = w.rect;
    g.save(); g.beginPath(); g.rect(rx * TS, ry * TS - 26, rw * TS, rh * TS + 26); g.clip(); // its own room (and the wall face it comes through)
    // the shaft through the air: from the glass down to the far edge of the patch, faint, strongest with a low sun
    const sh = A * (moon ? .5 : .2 + .55 * (1 - elev)), Gs = g.createLinearGradient(0, w.Y + 2, 0, P.b), fk = clamp((w.F - w.Y - 2) / (P.b - w.Y - 2), .05, .9);
    Gs.addColorStop(0, `rgba(${col},${(sh * .3).toFixed(3)})`); Gs.addColorStop(fk, `rgba(${col},${(sh * .7).toFixed(3)})`); Gs.addColorStop(1, `rgba(${col},0)`); // faint against the wall, thickest where it meets the floor
    g.fillStyle = Gs; g.beginPath(); g.moveTo(w.X, w.Y + 2); g.lineTo(w.X + w.W, w.Y + 2); g.lineTo(w.X + w.W + P.bx, P.b); g.lineTo(w.X + P.bx, P.b); g.closePath(); g.fill();
    // the patch itself: four panes (the glazing bars cross it), brightest nearest the window, softening along its length
    const G = g.createLinearGradient(0, P.a, 0, P.b); G.addColorStop(0, `rgba(${col},${A.toFixed(3)})`); G.addColorStop(.65, `rgba(${col},${(A * .75).toFixed(3)})`); G.addColorStop(1, `rgba(${col},${(A * .25).toFixed(3)})`);
    g.fillStyle = G; g.beginPath(); const gap = 1.3, mid = (P.a + P.b) / 2, gy = Math.min(2.2, 1 + len * .03), at = y => P.ax + (P.bx - P.ax) * (y - P.a) / (P.b - P.a || 1);
    for (const [y0, y1] of [[P.a, mid - gy / 2], [mid + gy / 2, P.b]]) for (const [x0, x1] of [[0, w.W / 2 - gap / 2], [w.W / 2 + gap / 2, w.W]]) {
      g.moveTo(w.X + x0 + at(y0), y0); g.lineTo(w.X + x1 + at(y0), y0); g.lineTo(w.X + x1 + at(y1), y1); g.lineTo(w.X + x0 + at(y1), y1); g.closePath(); }
    g.fill();
    // a soft halo round it (light bouncing off the boards)
    const cxh = w.X + w.W / 2 + (P.ax + P.bx) / 2, cyh = mid, R = Math.max(w.W, len) * .9, H = g.createRadialGradient(cxh, cyh, 1, cxh, cyh, R); H.addColorStop(0, `rgba(${col},${(A * .22).toFixed(3)})`); H.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = H; g.fillRect(cxh - R, cyh - R, R * 2, R * 2); g.restore(); }
  function pool(g, x, y, rx, ry, col, a) { if (a < .004) return; g.save(); g.translate(x, y); g.scale(1, ry / rx); const G = g.createRadialGradient(0, 0, 0, 0, 0, rx); G.addColorStop(0, `rgba(${col},${a.toFixed(3)})`); G.addColorStop(.5, `rgba(${col},${(a * .45).toFixed(3)})`); G.addColorStop(1, `rgba(${col},0)`); g.fillStyle = G; g.fillRect(-rx, -rx, rx * 2, rx * 2); g.restore(); }

  // the steady light of what's in view, into a picture of its own (1 px a unit), rebuilt when the light changes
  function steady(sc, state, x0, y0, x1, y1) {
    const N = now, slant = (N.u - .5) * 2.1, lit = [];
    for (const L of sc.lights) { if (L.kind === 'window' || !L._rl || L.off || (L.seasons && !L.seasons.includes(state.season))) continue; if (L.x < x0 - 60 || L.x > x1 + 60 || L.y < y0 - 60 || L.y > y1 + 80) continue;
      const k = RL.lamp(L); if (k > .01) lit.push([L, k]); }
    const sunWins = N.sunA > .01 || N.moonA > .005 ? RL.P.wins.filter(w => w.X > x0 - 80 && w.X < x1 + 80 && w.F > y0 - 20 && w.F < y1 + 40) : [];
    const key = `${sc.id}|${x0},${y0},${x1},${y1}|${N.sunA > .01 ? Math.round(N.h * 24) + ':' + Math.round(N.sunA * 20) + ':' + Math.round(N.gold * 10) : N.moonA > .005 ? 'm' + Math.round(N.um * 20) : '-'}|${Math.round(N.deep * 6)}|${lit.map(([L, k]) => Math.round(k * 6)).join('')}|${Q > 1 ? 1 : 0}`;
    if (key === cacheKey && cache) return cache; cacheKey = key;
    const q = Q > 1 ? .75 : 1, w = Math.ceil((x1 - x0) * q), h = Math.ceil((y1 - y0) * q);
    const c = cache || (cache = document.createElement('canvas')); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const g = c.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.setTransform(q, 0, 0, q, -x0 * q, -y0 * q); g.globalCompositeOperation = 'lighter';
    // the sun on the floor (or the moon)
    if (N.sunA > .01) for (const wn of sunWins) drawSun(g, wn, (.34 + .14 * N.morning) * N.sunA, rgb(N.col), N.elev, slant, false);
    else if (N.moonA > .005) for (const wn of sunWins) if (hash(wn.tx, wn.ty, 9) < .8) drawSun(g, wn, N.moonA, '168,188,255', .55, (N.um - .5) * 1.6, true);
    // lamps: a pool on the floor, the shade itself aglow; sconces wash the wall; pendants and chandeliers light what's beneath
    for (const [L, k] of lit) { const r = L._rl, col = RL.color(L), t = r.t;
      if (t === 'sconce') { pool(g, L.x, L.y - 1, 9, 14, col, .24 * k); pool(g, L.x, r.fy + 4, 22, 9, col, .1 * k); continue; }
      if (t === 'pendant' || t === 'chandelier') { pool(g, L.x, r.fy - 6, t === 'chandelier' ? 46 : 30, t === 'chandelier' ? 20 : 13, col, (t === 'chandelier' ? .07 : .11) * k); pool(g, L.x, L.y, 8, 8, '255,240,214', (t === 'chandelier' ? .14 : .26) * k); continue; }
      if (t === 'fire') continue; // drawn live (it flickers)
      if (t === 'candle') { pool(g, L.x, L.y + 6, 16, 8, col, .06 * k); continue; }
      if (L.kind === 'lamp') { pool(g, L.x, r.fy + 2, L.r * (t === 'floor' ? .95 : .8), L.r * .36, col, .15 * k); pool(g, L.x, L.y - 1, 6, 5, '255,238,206', .34 * k); pool(g, L.x, L.y - 8, 12, 9, col, .09 * k); } }
    return c; }

  // contributions to the view's glow layer (added up small and laid on once, 'lighter'), in world units
  RL.glows = (glows, cx, cy, VW, VH, t) => { if (!RL.on) return; const sc = RL.sc, state = RL.state;
    const S = 64, x0 = Math.floor((cx - 48) / S) * S, y0 = Math.floor((cy - 48) / S) * S, x1 = Math.ceil((cx + VW + 48) / S) * S, y1 = Math.ceil((cy + VH + 48) / S) * S;
    const c = steady(sc, state, x0, y0, x1, y1); glows.push(g => { g.save(); g.globalCompositeOperation = 'lighter'; g.imageSmoothingEnabled = true; g.drawImage(c, x0, y0, x1 - x0, y1 - y0); g.restore(); });
    // fires, live: a pulsing wash on the floor before the hearth and up the chimney breast
    for (const L of sc.lights) { if (L._rl?.t !== 'fire' || L.off || (L.seasons && !L.seasons.includes(state.season))) continue; if (L.x < cx - 90 || L.x > cx + VW + 90 || L.y < cy - 90 || L.y > cy + VH + 90) continue;
      const f = flick(t, L._rl.s, 'fire'), f2 = flick(t * .8 + 3, L._rl.s + 7, 'fire'), fy = L._rl.fy;
      glows.push(g => { pool(g, L.x + Math.sin(t * 1.3 + L._rl.s) * 1.5, fy + 14, 64 * (.95 + (f - .88) * .6), 24, '255,140,60', .32 * f); pool(g, L.x, fy - 24, 34, 26, '255,156,76', .2 * f2); pool(g, L.x, fy + 3, 26, 9, '255,196,120', .26 * f); }); } };

  // dust turning in the shafts (crisp, after the glow): a few motes in each, catching the light as they cross
  RL.motes = (ctx, cx, cy, VW, VH, t) => { if (!RL.on || Q > 1 || !(now?.sunA > .05)) return; const slant = (now.u - .5) * 2.1, a = Math.min(1, now.sunA * 1.4);
    for (const w of RL.P.wins) { if (w.X < cx - 20 || w.X > cx + VW + 20 || w.F < cy - 10 || w.F > cy + VH + 60) continue; const len = sunLen(w, now.elev);
      for (let i = 0; i < 5; i++) { const p = (t / (7 + i) + hash(i, w.tx, 3)) % 1, y = w.Y + 6 + p * (w.F - w.Y + len * .8), d = Math.max(0, y - w.F), x = w.X + 1 + hash(i, w.tx, 4) * (w.W - 2) + slant * (d * .85 + 3) * (y > w.F ? 1 : 0) + Math.sin(t * .7 + i * 2) * 1.2;
        const tw = Math.max(0, Math.sin(t * 1.9 + i * 2.7 + w.tx)); if (tw < .15) continue; ctx.fillStyle = `rgba(255,250,232,${(.75 * a * tw * Math.sin(p * Math.PI)).toFixed(3)})`; ctx.fillRect(x, y, .6, .6); } } };

  // sheers stirring at an open window on a fair day: a breath lifts them into the room and lets them fall
  RL.items = (out, cx, cy, VW, VH, t) => { if (!RL.on || !now) return; const sc = RL.sc, N = now, wx = N.wx;
    if (N.se === 'winter' || wx.rain > .15 || wx.storm > .1 || (wx.snow || 0) > .1 || N.h < 7 || N.h > 21.5 || (N.se === 'autumn' && wx.wind > .7)) return;
    const day = RL.state.day || 0, breeze = clamp(.35 + wx.wind * 1.1, 0, 1.2);
    for (const w of RL.P.wins) { if (w.X < cx - 20 || w.X > cx + VW + 20 || w.F < cy - 4 || w.Y > cy + VH) continue; if (hash(w.tx, w.ty, day) > (N.se === 'summer' ? .6 : .4)) continue; // open today
      const per = 7 + w.seed * 9, ph = ((t + w.seed * 31) % per) / per; if (ph > .42) continue; const env = Math.pow(Math.sin(ph / .42 * Math.PI), 2) * breeze; if (env < .03) continue;
      const curtain = w.room?.curtain || sc.home?.curtain || '#f6f2ea';
      out.push({ z: w.F + .4, drawPerson: g => sheer(g, w, env, t, curtain) }); } };
  function sheer(g, w, e, t, curtain) { const X = w.X - 3, R = X + TS, top = w.Y - 4, bot = w.Y + 21, sway = Math.sin(t * 2.3 + w.seed * 9) * 2.2 * e, lift = 3.5 * e;
    g.save(); g.fillStyle = `rgba(252,250,244,${(.5 * Math.min(1, e * 1.4)).toFixed(3)})`; g.beginPath(); g.moveTo(X + 2, top); g.lineTo(R - 2, top);
    g.bezierCurveTo(R - 1 + sway * .4, top + 9, R + sway + 1.5 * e, bot - 4, R - 1 + sway, bot + lift); // the free edge lifts out into the room and sways
    g.quadraticCurveTo(X + TS / 2 + sway, bot + lift * 1.6, X + 1 + sway * .6, bot + lift * .7); g.bezierCurveTo(X - 1.5 * e + sway * .3, bot - 4, X + 1, top + 9, X + 2, top); g.fill();
    g.strokeStyle = `rgba(255,255,255,${(.5 * e).toFixed(3)})`; g.lineWidth = .35; for (const k of [.3, .55, .8]) { g.beginPath(); g.moveTo(X + TS * k, top + 1); g.quadraticCurveTo(X + TS * k + sway * .5, top + 12, X + TS * k + sway, bot + lift * 1.2); g.stroke(); } // its folds
    // the drapes' inner edges belly in with it
    g.fillStyle = curtain; g.globalAlpha = .9; for (const [x, d] of [[X, 1], [R, -1]]) { g.beginPath(); g.moveTo(x + d * 4.2, top + 1); g.quadraticCurveTo(x + d * (5 + 2.2 * e) + sway * .3, top + 12, x + d * (4.2 + 1.4 * e) + sway * .5, bot); g.lineTo(x + d * 3, bot); g.quadraticCurveTo(x + d * 3, top + 10, x + d * 3.4, top + 1); g.fill(); }
    g.restore(); }
  return RL;
}
