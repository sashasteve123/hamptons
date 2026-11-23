// The view: draws a scene each frame. Ground chunks, animated water, everything that stands
// (props, buildings, furniture, people) sorted by depth, then light: the colour of the hour,
// night, lamps and windows, a soft haze and bloom over it all (the romantic, slightly
// overexposed summer look), and the state of whoever you are (tipsy sway, hangover pallor).
import { TS, clamp, hash } from '../core/util.js';
import { R } from './paint.js';
let RR = R; // canvas pixels per world unit: set by view.resize from the screen's pixel density
import { GROUND, CH } from './ground.js';
import { groundChunk, objectSprite, warmChunks } from '../world/scene.js';
import { makeAmbient } from './ambient.js';
import { WX } from './weather.js';

const CALM = { kind: 'clear', intensity: 0, rain: 0, wind: .2, wet: 0, snow: 0, snowing: 0, fog: 0, cloud: 0, heat: 0, frost: 0, washed: 0, storm: 0, front: 1 };

// what sways in the breeze outdoors: [how far it leans, how fast]
const SWAY = { tree: [.022, .7], dune_grass: [.1, 1.6], reeds: [.12, 1.4], hydrangea: [.03, 1.1], roses: [.03, 1.2], flowerbed: [.02, 1.3], umbrella: [.012, 1.9], flag: [.04, 2.4], kite: [0, 0] };
export function makeView(canvas, world) {
  const ctx = canvas.getContext('2d');
  const view = { VW: 400, VH: 225, cam: { x: 0, y: 0 }, canvas, ctx };
  const bloomC = document.createElement('canvas'), bg = bloomC.getContext('2d');
  const ambient = makeAmbient(world); // gulls, sails, surfers, kites, traffic, butterflies, fireflies
  // ---- smoothness: a governor watches how long frames really take. When they run slow it trims the costliest
  // passes first (the frame laid over itself, the heat shimmer), then refreshes the bloom less often, then draws at a
  // slightly lower resolution; when there's room again it climbs back (more cautiously each time it has to retreat).
  // Settings → Screen: Auto (this), Best looking (always level 0), Smoothest (always level 3).
  const Q = view.quality = { level: 0, ema: 16.7, at: 0, back: 10000, mode: 'auto', up: false, n: 0 }, SCALE = [1, 1, .84, .7];
  let css = [1200, 675];
  const setLevel = (lv, now) => { lv = clamp(lv, 0, 3); if (lv === Q.level) return; const res = SCALE[lv] !== SCALE[Q.level]; Q.up = lv < Q.level; Q.level = lv; Q.at = now; Q.ema = 17.5; if (res) view.resize(css[0], css[1]); };
  view.govern = (ms, now, mode = 'auto') => {
    if (mode !== Q.mode) { Q.mode = mode; setLevel(mode === 'smooth' ? 3 : 0, now); }
    if (mode !== 'auto' || !(ms > 0) || ms > 250) return; /* a hidden tab or a hitch while loading is not the steady pace */
    Q.ema += (ms - Q.ema) * .04; const since = now - Q.at;
    if (Q.ema > 24 && Q.level < 3 && since > 2000) { if (Q.up && since < 9000) Q.back = Math.min(120000, Q.back * 2); setLevel(Q.level + 1, now); }
    else if (Q.ema < 17.8 && Q.level > 0 && since > Q.back) setLevel(Q.level - 1, now); };
  view.resize = (cssW, cssH) => { css = [cssW, cssH];
    // keep the world readable: about 225 world units tall, wider or narrower with the screen
    const aspect = cssW / Math.max(1, cssH); view.VH = 225; view.VW = Math.round(clamp(225 * aspect, 150, 520));
    const base = Math.min(4, Math.max(3, Math.round(cssH * (globalThis.devicePixelRatio || 1) / 225 * 2) / 2)); /* drawn at the screen's own resolution (sharp on retina), within reason */
    view.R = Math.max(2, Math.round(base * SCALE[Q.level] * 4) / 4); RR = view.R;
    canvas.width = view.VW * RR; canvas.height = view.VH * RR;
    bloomC.width = Math.ceil(canvas.width / 6); bloomC.height = Math.ceil(canvas.height / 6);
  };
  view.resize(1200, 675);
  view.toWorld = (px, py) => ({ x: view.cam.x + px * view.VW / (view.zoom || 1), y: view.cam.y + py * view.VH / (view.zoom || 1) });

  view.draw = (sc, focus, people, state, time) => {
    if (view.items) people = view.items(sc, people, state, time); // the game's 'draw' hook: others add to the depth-sorted list
    const SW = sc.w * TS, SH = sc.h * TS, se = state.season, P = world.palette.ground;
    if (state.player) WX.frame(time); const wx = state.player && sc.outdoor ? WX.now : CALM; state.wx = wx; // the weather overhead (the title screen and rooms: calm)
    // indoors the camera frames the room you are in, far wall and all, like a photograph of it; it eases
    // between rooms rather than jumping. Outdoors it simply follows.
    const uz = state.zoom ? 1 : (state.userZoom || 1); // closer by default; the wheel, a pinch or +/- moves you in and out
    let Z = state.zoom || (sc.inside ? 1.5 : 1.36) * uz, frame = null;
    if (sc.inside && !state.zoom && sc.roomOf) {
      const r = sc.roomOf(Math.floor(focus.x / TS), Math.floor((focus.y - 4) / TS))?.rect;
      if (r) { frame = { x0: (r[0] - .6) * TS, x1: (r[0] + r[2] + .6) * TS, y0: (r[1] - 2.1) * TS, y1: (r[1] + r[3] + .5) * TS }; Z = clamp(view.VH / (frame.y1 - frame.y0), 1.12, 1.6) * uz; }
      view._room = r || null;
    }
    if (view._sc !== sc.id) { view._sc = sc.id; view._z = Z; view._cx = null; }
    view._z += (Z - view._z) * .12; Z = Math.abs(view._z - Z) < .002 ? Z : view._z;
    const VW = view.VW / Z, VH = view.VH / Z;
    view.zoom = Z;
    let cx = SW <= VW ? (SW - VW) / 2 : clamp(focus.x - VW / 2, 0, SW - VW), cy = SH <= VH ? (SH - VH) / 2 : clamp(focus.y - 18 - VH / 2, 0, SH - VH);
    if (frame) {
      const fh = frame.y1 - frame.y0, fw = frame.x1 - frame.x0;
      cy = fh <= VH ? (frame.y0 + frame.y1 - VH) / 2 : clamp(focus.y - 18 - VH / 2, frame.y0, frame.y1 - VH);
      cx = fw <= VW ? (frame.x0 + frame.x1 - VW) / 2 : clamp(focus.x - VW / 2, frame.x0, frame.x1 - VW);
      if (view._cx != null) { cx = view._cx + (cx - view._cx) * .1; cy = view._cy + (cy - view._cy) * .1; }
      view._cx = cx; view._cy = cy;
    }
    if (state.drunk > 35) { const k = (state.drunk - 35) / 65; cx += Math.sin(time / 900) * 3 * k; cy += Math.cos(time / 1150) * 2 * k; }
    { const ms = time - (view._lt ?? time); view._lt = time; Q.n++; view.govern(ms, time, state.quality || 'auto'); }
    { const px = RR * Z; cx = Math.round(cx * px) / px; cy = Math.round(cy * px) / px; } /* whole device pixels: no shimmer as the camera glides */
    view.cam.x = cx; view.cam.y = cy;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = sc.inside ? '#241c22' : '#1c2a30'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(RR * Z, 0, 0, RR * Z, -cx * RR * Z, -cy * RR * Z); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = ['high', 'medium', 'low', 'low'][Q.level];
    // 1. ground chunks
    const c0 = Math.max(0, Math.floor(cx / (CH * TS))), c1 = Math.floor((cx + VW) / (CH * TS)), r0 = Math.max(0, Math.floor(cy / (CH * TS))), r1 = Math.floor((cy + VH) / (CH * TS));
    for (let j = r0; j <= r1; j++) for (let i = c0; i <= c1; i++) { if (i * CH >= sc.w || j * CH >= sc.h) continue; const ch = groundChunk(sc, i, j, P, se); ctx.drawImage(ch, i * CH * TS, j * CH * TS, ch.width / R, ch.height / R); }
    if (state.player) { /* the ring just off screen, nearest first, painted ahead a few ms a frame: walking on never stalls on fresh ground */
      const ring = [], fx = (cx + VW / 2) / (CH * TS), fy = (cy + VH / 2) / (CH * TS);
      for (let j = r0 - 1; j <= r1 + 1; j++) for (let i = c0 - 1; i <= c1 + 1; i++) if (i >= 0 && j >= 0 && i * CH < sc.w && j * CH < sc.h && (i < c0 || i > c1 || j < r0 || j > r1)) ring.push([i, j, Math.hypot(i + .5 - fx, j + .5 - fy)]);
      ring.sort((a, b) => a[2] - b[2]); warmChunks(sc, ring, P, se, performance.now() + (Q.level >= 2 ? 2 : 3.5)); }
    // 2. water in motion
    if (sc.outdoor) water(ctx, sc, cx, cy, VW, VH, time, se, wx);
    const amb = ambient ? ambient.frame(sc, state, time, people, cx, cy, VW, VH) : null;
    if (amb) amb.under(ctx);
    if (sc.outdoor) groundWeather(ctx, sc, cx, cy, VW, VH, time, wx, Math.min(1, state.darkness / .55));
    if (state.prints?.length) prints(ctx, state.prints, cx, cy, VW, VH, time);
    // 3. everything that stands, by depth
    const inView = (x, y, m = 90) => x > cx - m && x < cx + VW + m && y > cy - m * .6 && y < cy + VH + m * 1.6;
    const list = [];
    for (const o of sc.objects) { if (o.hidden) continue; const wide = o.f ? (o.f.w || 1) * TS : 0; // test the whole width of long things (runners, counters)
      if (!inView(o.x, o.y, o.kind === 'building' ? 500 : 110) && !(wide > TS && o.x < cx + VW + 110 && o.x + wide > cx - 110 && inView(cx + VW / 2, o.y, 110))) continue; list.push(o); }
    for (const p of people) if (inView(p.x, p.y)) list.push(p);
    if (amb) list.push(...amb.items);
    list.sort((a, b) => a.z - b.z);
    // contact shadows: every standing piece of furniture sits on the floor in a soft pool of shade
    if (sc.inside) { ctx.save(); for (const o of list) { if (o.kind !== 'furniture' || o.flat || o.overhead) continue; const f = o.f, w = (f.w || 1) * TS, d = (f.d || 1) * TS, x = o.x, y = o.y;
      const G = ctx.createLinearGradient(0, y - d, 0, y + 5); G.addColorStop(0, 'rgba(50,30,30,0)'); G.addColorStop(.75, 'rgba(50,30,30,.16)'); G.addColorStop(1, 'rgba(50,30,30,0)');
      ctx.fillStyle = G; ctx.beginPath(); ctx.roundRect(x - 2, y - d * .6, w + 4, d * .6 + 5, 4); ctx.fill(); } ctx.restore(); }
    for (const o of list) {
      if (o.drawPerson) { o.drawPerson(ctx, time); continue; }
      const sp = objectSprite(o, se), sw = sc.outdoor && o.kind === 'prop' ? SWAY[o.t] : 0;
      if (sw) { // the breeze: tall things lean and come back, each in its own time, more when it blows
        const k = (Math.sin(time / 1000 * sw[1] + o.x * .031 + o.y * .017) * .7 + Math.sin(time / 1000 * sw[1] * 2.3 + o.x * .07) * .3) * sw[0] * (1 + wx.wind * wx.wind * 3.4) + (o.t === 'flag' || o.t === 'umbrella' ? Math.sin(time / 1000 * 17 + o.x) * .012 * wx.wind * wx.wind * (o.t === 'flag' ? 2.4 : 1) : 0) + wx.wind * wx.wind * .06 * (o.t === 'tree' ? .25 : 1);
        ctx.save(); ctx.translate(o.x, o.y); ctx.transform(1, 0, k, 1, 0, 0); ctx.drawImage(sp.c, sp.ox, sp.oy, sp.w, sp.h); ctx.restore(); }
      else { const P = state.player, behind = P && !o.flat && o.z > P.y + 2 && (o.kind === 'building' || o.t === 'tree' || sp.h > 78) && P.y - 22 > o.y + sp.oy + 6 && P.x > o.x + sp.ox + 4 && P.x < o.x + sp.ox + sp.w - 4 && P.y - 14 > o.y + sp.oy && P.y - 14 < o.y + sp.oy + sp.h - 4 && (o.kind === 'building' || o.t === 'tree' || o.kind === 'furniture' || o.kind === 'prop');
        o._fa = (o._fa ?? 1) + ((behind ? .38 : 1) - (o._fa ?? 1)) * .18; if (o._fa < .99) ctx.globalAlpha = o._fa; ctx.drawImage(sp.c, o.x + sp.ox, o.y + sp.oy, sp.w, sp.h); ctx.globalAlpha = 1; }
      if (o.secret && !o.found) glint(ctx, o, time);
    }
    if (amb) amb.over(ctx);
    if (sc.outdoor) fogBanks(ctx, sc, cx, cy, VW, VH, time, wx);
    // 4. light
    light(ctx, sc, state, time, cx, cy, VW, VH, wx);
    if (amb) amb.glow(ctx);
    if (sc.inside && view._room && !state.zoomOut) { const r = view._room, key = r.join(','); if (view._rk !== key) { view._rk = key; view._ra = 0; } view._ra = Math.min(1, view._ra + .05);
      const x0 = (r[0] - .15) * TS, y0 = (r[1] - 2.3) * TS, x1 = (r[0] + r[2] + .15) * TS, y1 = (r[1] + r[3] + .35) * TS, a = .86 * view._ra;
      ctx.save(); ctx.fillStyle = `rgba(14,8,14,${a})`; ctx.beginPath(); ctx.rect(cx - 40, cy - 40, VW + 80, VH + 80); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.fill('evenodd');
      ctx.strokeStyle = `rgba(14,8,14,${a * .45})`; ctx.lineWidth = 10; ctx.strokeRect(x0 - 2, y0 - 2, x1 - x0 + 4, y1 - y0 + 4); ctx.lineWidth = 4; ctx.strokeStyle = `rgba(14,8,14,${a * .3})`; ctx.strokeRect(x0 + 3, y0 + 3, x1 - x0 - 6, y1 - y0 - 6); ctx.restore(); }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // 5. haze and bloom: the overexposed, romantic summer look
    if (state.bloom !== false) haze(ctx, canvas, bloomC, bg, state, sc, Q, view._sc + (sc.inside ? view._rk : ''));
    // 6. weather and the morning after
    weather(ctx, canvas, state, sc, time, wx);
    if (sc.outdoor && wx.heat > .05 && Q.level === 0) shimmer(ctx, canvas, sc, cy, Z, time, wx.heat * (1 - Math.min(1, state.darkness / .3)));
    if (sc.outdoor) air(ctx, canvas, state, time, cx, cy, Z, wx);
    if (state.hangover > 0) { ctx.fillStyle = `rgba(236,232,224,${state.hangover * .0022})`; ctx.fillRect(0, 0, canvas.width, canvas.height); }
    if (state.drunk > 55) { ctx.globalAlpha = Math.min(.28, (state.drunk - 55) / 160); ctx.drawImage(canvas, Math.sin(time / 500) * 8, 0); ctx.globalAlpha = 1; }
    // labels, speech bubbles and the marker over what you can use: crisp, above the haze
    if (view.overlay) { ctx.setTransform(RR * Z, 0, 0, RR * Z, -cx * RR * Z, -cy * RR * Z); view.overlay(ctx, time, sc); ctx.setTransform(1, 0, 0, 1, 0, 0); }
  };
  return view;
}

// ---- water: foam rolling onto the sand, sparkles on deep water ----
function water(ctx, sc, cx, cy, VW, VH, time, se, wx) {
  const blow = clamp((wx.wind - .35) / .6, 0, 1); // a hard wind: bigger swell, whitecaps out on the water
  const t0 = Math.max(0, Math.floor(cx / TS)), t1 = Math.min(sc.w - 1, Math.ceil((cx + VW) / TS)), u0 = Math.max(0, Math.floor(cy / TS)), u1 = Math.min(sc.h - 1, Math.ceil((cy + VH) / TS));
  const t = time / 1000;
  for (let ty = u0; ty <= u1; ty++) for (let tx = t0; tx <= t1; tx++) {
    const g = sc.ground[ty][tx], W = GROUND[g]?.water; if (!W) continue;
    const dl = sc.distLand ? sc.distLand[ty * sc.w + tx] : 9, X = tx * TS, Y = ty * TS;
    if (W === 'pool') { if (hash(tx, ty, Math.floor(t * 2)) > .7) { ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fillRect(X + hash(tx, ty, 3) * 14, Y + hash(ty, tx, 4) * 14, 2.4, .5); } continue; }
    // swell lines travelling toward the beach (the ocean is to the south, so they move up the screen)
    if (W === 'ocean' && dl < 7) {
      for (let k = 0; k < 2; k++) { const ph = ((t * .16 + k * .5 + tx * .013) % 1), yy = Y + TS - ph * TS; const a = Math.min(.8, (1 - ph) * (dl < 2 ? .55 : .22) * (1 - dl / 8) * (1 + blow * 1.2)); if (a <= 0) continue; ctx.strokeStyle = `rgba(255,255,255,${a.toFixed(3)})`; ctx.lineWidth = dl < 2 ? 1.1 : .7; ctx.beginPath(); ctx.moveTo(X, yy + Math.sin(tx * .7 + t) * .8); ctx.quadraticCurveTo(X + TS / 2, yy - 1 + Math.sin(tx + t * 1.3), X + TS, yy + Math.sin(tx * .7 + .7 + t) * .8); ctx.stroke(); }
    }
    // the wash: a lace of foam right on the shore, breathing in and out
    if (dl <= 1 && (W === 'ocean' || W === 'bay')) { const breathe = (Math.sin(t * .9 + tx * .21) + 1) / 2; ctx.fillStyle = `rgba(255,255,255,${(.25 + breathe * .35).toFixed(3)})`; for (let i = 0; i < 4; i++) { const x = X + hash(tx, i, 7) * TS, y = Y + 2 + breathe * 4 + hash(i, tx, 8) * 3; ctx.beginPath(); ctx.ellipse(x, y, 2.8, .7, 0, 0, 7); ctx.fill(); } }
    if (blow > 0 && dl > 2 && W !== 'pond' && W !== 'pool') { const cyc = t * .55 + hash(tx, ty, 41) * 9, n = Math.floor(cyc), ph = cyc - n; // whitecaps: a crest breaks, foams and fades
      if (hash(tx, ty, n) < blow * .42) { const a = Math.sin(ph * Math.PI) * .75, x = X + 3 + hash(ty, tx, n) * 10, y = Y + 4 + hash(tx, n, ty) * 8, w = 3 + hash(n, tx, ty) * 4;
        ctx.strokeStyle = `rgba(255,255,255,${a.toFixed(3)})`; ctx.lineWidth = .9; ctx.beginPath(); ctx.moveTo(x - w, y + .6); ctx.quadraticCurveTo(x, y - 1.2, x + w, y + .4); ctx.stroke();
        ctx.fillStyle = `rgba(255,255,255,${(a * .45).toFixed(3)})`; ctx.beginPath(); ctx.ellipse(x + ph * 2, y + 1, w * .8, .9, 0, 0, 7); ctx.fill(); } }
    // glints on deeper water
    if (dl > 2 && hash(tx, ty, Math.floor(t * 1.5)) > .93) { ctx.fillStyle = 'rgba(255,255,240,.75)'; const x = X + hash(ty, tx, Math.floor(t)) * TS, y = Y + hash(tx, ty, Math.floor(t) + 1) * TS; ctx.fillRect(x - 1.2, y, 2.4, .5); ctx.fillRect(x, y - .8, .5, 1.6); }
  }
}

function glint(ctx, o, time) { // a secret object catches the light now and then
  const p = (time / 1000 + (o.x % 7)) % 4; if (p > .6) return;
  const a = Math.sin(p / .6 * Math.PI), x = o.x + (o.f?.w || 1) * 8, y = o.y - 6;
  ctx.fillStyle = `rgba(255,250,225,${a * .9})`; ctx.beginPath(); ctx.moveTo(x, y - 4 * a); ctx.lineTo(x + .6, y - .6); ctx.lineTo(x + 4 * a, y); ctx.lineTo(x + .6, y + .6); ctx.lineTo(x, y + 4 * a); ctx.lineTo(x - .6, y + .6); ctx.lineTo(x - 4 * a, y); ctx.lineTo(x - .6, y - .6); ctx.fill();
}

function glow(ctx, x, y, r, rgb, a) { if (a <= .004) return; const G = ctx.createRadialGradient(x, y, 1, x, y, r); G.addColorStop(0, `rgba(${rgb},${a})`); G.addColorStop(.45, `rgba(${rgb},${a * .42})`); G.addColorStop(1, `rgba(${rgb},0)`); ctx.fillStyle = G; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }

// a candle flame: a soft teardrop that leans and breathes, a bright core (drawn live, so the candles can be lit and put out)
function flame(ctx, x, y, t, seed) { const k = Math.sin(t * 7.3 + seed) * .5 + Math.sin(t * 12.1 + seed * 1.7) * .25, h = 1.9 + k * .25, lean = Math.sin(t * 2.1 + seed) * .22;
  ctx.save(); ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = 'rgba(255,196,96,.85)'; ctx.beginPath(); ctx.moveTo(x + lean, y - h); ctx.quadraticCurveTo(x + .62, y - .3, x, y + .35); ctx.quadraticCurveTo(x - .62, y - .3, x + lean, y - h); ctx.fill();
  ctx.fillStyle = 'rgba(255,248,224,.95)'; ctx.beginPath(); ctx.ellipse(x + lean * .3, y - .2, .22, .45, 0, 0, 7); ctx.fill(); ctx.restore(); }
let _mask = null;
function view_mask(c) { if (!_mask) _mask = document.createElement('canvas'); const w = Math.ceil(c.width / 2), h = Math.ceil(c.height / 2); if (_mask.width !== w || _mask.height !== h) { _mask.width = w; _mask.height = h; } return _mask; } /* half resolution: it's all soft gradients */
function light(ctx, sc, state, time, cx, cy, VW, VH, wx) {
  const d = state.darkness, night = Math.min(1, d / .55), t = time / 1000, inside = !!sc.inside;
  ctx.save();
  // the colour of the hour (strong outside, softer through windows)
  for (const [op, rgb, a] of state.grade) { if (inside && rgb[2] > rgb[0]) continue; // indoors the night is lamplight, not blue
    ctx.globalCompositeOperation = op; ctx.fillStyle = `rgba(${rgb},${inside ? a * .5 : a})`; ctx.fillRect(cx, cy, VW, VH); }
  if (!inside) { // the sky: a storm's slate dark, a grey rain light, the white glare of a heat wave, snow light
    if (wx.cloud > .01) { ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = `rgba(${wx.storm > .3 ? '84,92,118' : '138,146,162'},${((wx.storm > .3 ? .62 : .5) * wx.cloud).toFixed(3)})`; ctx.fillRect(cx, cy, VW, VH);
      ctx.globalCompositeOperation = 'saturation'; ctx.fillStyle = `rgba(128,128,128,${(.32 * wx.cloud).toFixed(3)})`; ctx.fillRect(cx, cy, VW, VH); }
    if (wx.heat > .01) { ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = `rgba(255,246,222,${(.34 * wx.heat * (1 - night)).toFixed(3)})`; ctx.fillRect(cx, cy, VW, VH); }
    if (wx.snow > .2 && night < .5) { ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = `rgba(200,212,236,${(.09 * wx.snow * (1 - night)).toFixed(3)})`; ctx.fillRect(cx, cy, VW, VH); } }
  // rooms at night: the dark gathers in the corners and the lamps cut warm pools out of it
  if (inside && night > .05) {
    const k = view_mask(ctx.canvas), mg = k.getContext('2d'); { const m = ctx.getTransform(); mg.setTransform(m.a / 2, m.b / 2, m.c / 2, m.d / 2, m.e / 2, m.f / 2); } mg.globalCompositeOperation = 'copy';
    mg.fillStyle = `rgba(32,17,22,${.56 * night})`; /* rooms stay light at night: the lamps warm them rather than cut them out of the dark (a warm umber dark, not a cold one) */ mg.fillRect(cx, cy, VW, VH); mg.globalCompositeOperation = 'destination-out';
    for (const L of sc.lights) { if (L.kind === 'window' || L.off || (L.seasons && !L.seasons.includes(state.season))) continue; const r = L.r * (L.kind === 'fire' ? 1.9 : L.kind === 'candle' ? 1.7 : 1.85); /* lamps throw wide warm pools: the room reads lamplit, and nobody near one is lost in the dark */
      if (L.x < cx - r || L.x > cx + VW + r || L.y < cy - r || L.y > cy + VH + r) continue;
      const fl = L.kind === 'fire' || L.kind === 'candle' ? .94 + Math.sin(t * 8 + L.x) * .06 : 1, G = mg.createRadialGradient(L.x, L.y + 10, 2, L.x, L.y + 10, r * fl);
      G.addColorStop(0, 'rgba(0,0,0,.95)'); G.addColorStop(.45, 'rgba(0,0,0,.6)'); G.addColorStop(1, 'rgba(0,0,0,0)'); mg.fillStyle = G; mg.fillRect(L.x - r, L.y + 10 - r, r * 2, r * 2); }
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'low'; ctx.drawImage(k, 0, 0, k.width * 2, k.height * 2); ctx.restore();
    ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = `rgba(255,168,90,${.48 * night})`; ctx.fillRect(cx, cy, VW, VH); // amber: lamplight in every corner
  }
  // daylight through the windows: slanting beams with dust in them
  if (inside && night < .9) { ctx.globalCompositeOperation = 'screen'; const day = 1 - night, h = state.hour, drift = (h - 13) * 2.6, gold = state.golden || 0, warm = h < 9 || gold > .3 ? '255,200,138' : gold > .05 ? '255,224,180' : '255,238,208';
    for (const L of sc.lights) { if (L.kind !== 'window') continue; const w = L.window, a = .22 * day * (1 + gold * .6); /* late in the day the light pours in honeyed and long */ const G = ctx.createLinearGradient(0, w.Y + w.H, 0, w.Y + w.H + 66); G.addColorStop(0, `rgba(${warm},${a})`); G.addColorStop(1, `rgba(${warm},0)`); ctx.fillStyle = G; ctx.beginPath(); ctx.moveTo(w.X, w.Y + w.H + 5); ctx.lineTo(w.X + w.W, w.Y + w.H + 5); ctx.lineTo(w.X + w.W + 14 - drift, w.Y + w.H + 70); ctx.lineTo(w.X + 14 - drift, w.Y + w.H + 70); ctx.closePath(); ctx.fill();
      ctx.fillStyle = `rgba(255,250,232,${.6 * day})`; for (let i = 0; i < 3; i++) { const p = (t / 5 + i * .33) % 1; ctx.fillRect(w.X + 2 + hash(i, w.X | 0) * w.W + p * 8, w.Y + w.H + 8 + p * 50, .7, .7); } } }
  // lamps, candles, fires, lit windows at night, neon
  ctx.globalCompositeOperation = 'lighter';
  for (const L of sc.lights) {
    if (L.kind === 'window') { if (inside && night > .2) { /* a window at night is dark blue glass */ } continue; }
    if (L.off || (L.seasons && !L.seasons.includes(state.season))) continue;
    const x = L.x, y = L.y; if (x < cx - L.r || x > cx + VW + L.r || y < cy - L.r || y > cy + VH + L.r) continue;
    const fl = L.kind === 'fire' ? .84 + Math.sin(t * 9 + x) * .08 + Math.sin(t * 23 + y) * .05 : L.kind === 'candle' ? .9 + Math.sin(t * 7 + x) * .05 + Math.sin(t * 17) * .03 : 1;
    const base = (L.kind === 'fire' ? .3 : L.kind === 'candle' ? .18 : inside ? .1 + night * .06 : .34) * (L.always ? .6 + night * .6 : inside ? .3 + night * .45 : night * 1.1); // indoors the lamps warm, they don't bleach
    glow(ctx, x, y, L.r * (.96 + (fl - .9) * .5) * (inside ? 1 + night * .14 : 1.35), L.c.join(','), base * fl);
    if (L.flames) for (const [fx, fy] of L.flames) flame(ctx, fx, fy, t, fx); // candles someone lit: the little flames themselves
    if (!inside && L.kind === 'lamp' && night > .1) { // a pool of light on the ground beneath a street lamp
      ctx.save(); ctx.translate(x, y + 34); ctx.scale(1, .42); glow(ctx, 0, 0, 46, L.c.join(','), .3 * night); ctx.restore(); } /* lamplit: a warm pool to walk into */
    if (L.kind === 'fire' || L.kind === 'candle') glow(ctx, x, y, L.r * .25, '255,238,200', base * fl);
  }
  // buildings at night: lit windows, a warm spill on the ground; neon signs always buzz after dusk
  if (!inside && night > .08) for (const o of sc.objects) {
    if (o.kind !== 'building' || !o.glows) continue; if (o.x > cx + VW + 50 || o.x + o.b.w * TS < cx - 50) continue;
    o.glows.forEach((gw, i) => { const X = o.x + gw.x, Y = o.y + gw.y; if (Y < cy - 60 || Y > cy + VH + 40) return;
      const lit = gw.k === 'neon' || gw.k === 'lamp' || gw.k === 'stained' || hash(i, o.x | 0, state.day || 0) > .32;
      if (!lit) return; const c = gw.k === 'neon' ? hexRgb(gw.c) : gw.k === 'stained' ? '200,120,255' : '255,206,128', fl = gw.k === 'neon' ? .9 + Math.sin(t * 13 + i) * .05 : 1;
      ctx.fillStyle = `rgba(${c},${(gw.k === 'neon' ? .5 : .55) * night * fl})`; ctx.fillRect(X, Y, gw.w, gw.h);
      glow(ctx, X + gw.w / 2, Y + gw.h / 2, Math.max(gw.w, gw.h) * (gw.k === 'neon' ? 2.2 : 1.6), c, .2 * night * fl);
      if (gw.k === 'win' && Y > o.y - 30) glow(ctx, X + gw.w / 2, o.y + 6, 14, c, .08 * night); });
  }
  ctx.restore();
}
const hexRgb = h => { const n = parseInt((h || '#ff5fa0').slice(1), 16); return `${n >> 16 & 255},${n >> 8 & 255},${n & 255}`; };

function haze(ctx, canvas, bloomC, bg, state, sc, Q, where) {
  const W = canvas.width, H = canvas.height, night = Math.min(1, state.darkness / .55);
  // bloom: a blurred copy of the brightest of the frame, laid back over it (it's soft enough to refresh every other frame)
  const fresh = bloomC._where !== where || bloomC._w !== W || Q.n % (Q.level ? 4 : 2) === 0; bloomC._where = where; bloomC._w = W;
  if (fresh) { bg.globalCompositeOperation = 'copy'; bg.filter = `blur(2px) brightness(${(1.05 - night * .42).toFixed(3)}) contrast(${(1 + night * 1.1).toFixed(3)}) saturate(${(1.3 + night * .3).toFixed(3)}) sepia(${(.1 + night * .2 + (state.golden || 0) * .1).toFixed(3)})`; /* the glow itself honeyed: free, it's the same pass */ bg.drawImage(canvas, 0, 0, bloomC.width, bloomC.height); bg.filter = 'none'; }
  ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = sc.inside ? .03 + night * .03 : .05 + night * .16; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'low'; /* it's already a blur: plain smoothing looks the same, at a fraction of the cost */ ctx.drawImage(bloomC, 0, 0, W, H); ctx.restore();
  // a warm haze, strongest at the top of the frame (the sun is always somewhere behind the haze)
  if (!sc.inside) { const G = ctx.createLinearGradient(0, 0, 0, H); const hz = night > .5 ? '72,70,146' : '255,234,208'; G.addColorStop(0, `rgba(${hz},${.07 - night * .03})`); G.addColorStop(.5, `rgba(${hz},${.03 - night * .02})`); G.addColorStop(1, `rgba(${hz},0)`); ctx.fillStyle = G; ctx.fillRect(0, 0, W, H);
    const gold = (state.golden || 0) * (1 - night); if (gold > .02) { // the low sun from the west: a warm wash on that side, long soft shafts across the frame
      ctx.save(); ctx.globalCompositeOperation = 'screen'; const S = ctx.createLinearGradient(0, 0, W * .8, H * .6); S.addColorStop(0, `rgba(255,186,110,${.3 * gold})`); S.addColorStop(.55, `rgba(255,170,100,${.06 * gold})`); S.addColorStop(1, 'rgba(255,170,100,0)'); ctx.fillStyle = S; ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = .07 * gold; ctx.fillStyle = '#ffd8a0'; for (let i = 0; i < 4; i++) { const x0 = W * (-.1 + i * .22); ctx.beginPath(); ctx.moveTo(x0, 0); ctx.lineTo(x0 + W * .09, 0); ctx.lineTo(x0 + W * .55, H); ctx.lineTo(x0 + W * .4, H); ctx.closePath(); ctx.fill(); } ctx.restore(); } }
  // depth: the frame laid over itself, so shadows deepen and colours stand up (by day, mostly); then a touch of warmth
  if (!Q.level) { ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = sc.inside ? .14 : .22 - night * .1; ctx.drawImage(canvas, 0, 0); ctx.restore(); }
  ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = sc.inside ? 'rgba(255,198,150,.2)' : 'rgba(255,190,146,.13)'; ctx.fillRect(0, 0, W, H);
  // rooms: deeper and richer than outdoors (lamplit, polished): a little contrast and a warm low end
  if (sc.inside) { ctx.fillStyle = 'rgba(70,36,28,.12)'; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgba(255,236,212,.27)'; ctx.fillRect(0, 0, W, H); } // honeyed, not pink
  ctx.restore();
  // soft vignette
  const V = ctx.createRadialGradient(W / 2, H / 2, H * .45, W / 2, H / 2, W * .72); V.addColorStop(0, 'rgba(64,34,32,0)'); V.addColorStop(1, `rgba(58,30,34,${sc.inside ? .14 + night * .1 : .3 + night * .26 + (state.golden || 0) * .08})`); ctx.fillStyle = V; ctx.fillRect(0, 0, W, H);
}

function weather(ctx, canvas, state, sc, time, wx) {
  const W = canvas.width, H = canvas.height, t = time / 1000, k = RR / 3, night = Math.min(1, state.darkness / .55);
  const fl = state.player ? WX.flash(time) : 0;
  if (sc.inside) { if (fl > .01) { ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = `rgba(214,222,255,${(.22 * fl).toFixed(3)})`; ctx.fillRect(0, 0, W, H); ctx.restore(); } return; } // through the windows
  ctx.save();
  const lean = wx.wind * 9 + 2; // rain and snow drive with the wind
  if (wx.rain > .02) { const r = wx.rain, col = night > .5 ? '170,186,215' : '214,226,240';
    ctx.fillStyle = `rgba(110,126,148,${(.13 * r).toFixed(3)})`; ctx.fillRect(0, 0, W, H); // the air thick with it
    for (const [n, len, sp, lw, a] of [[Math.round(60 + 160 * r), 13, 800, 1.1, .26], [Math.round(20 + 90 * r * r), 26, 1500, 1.7, .34]]) {
      ctx.strokeStyle = `rgba(${col},${(a * (.5 + r * .6)).toFixed(3)})`; ctx.lineWidth = lw * k; ctx.beginPath();
      for (let i = 0; i < n; i++) { const v = sp * (1 + hash(i, 3, len)) * k, y = (hash(i, 2, len) * (H + 60) + t * v) % (H + 60) - 30, x = ((hash(i, 1, len) * (W + 80) + t * v * lean / 16) % (W + 80)) - 40; ctx.moveTo(x, y); ctx.lineTo(x - lean * k * len / 16, y + len * k); }
      ctx.stroke(); } }
  if (wx.snowing > .02) { const n = Math.round(40 + 220 * wx.snowing); ctx.fillStyle = 'rgba(255,255,255,.86)';
    for (const half of [0, 1]) { ctx.globalAlpha = half ? .95 : .6; ctx.beginPath(); for (let i = half; i < n; i += 2) { const s = (1.2 + hash(i, 4, 3) * 2.4) * k, fall = 30 * (1 + hash(i, 3, 5)) * k, x = (((hash(i, 1, 5) * W + Math.sin(t * .8 + i) * 18 * k + t * (8 + wx.wind * 70) * k) % W) + W) % W, y = (hash(i, 2, 5) * H + t * fall) % H; ctx.moveTo(x + s, y); ctx.arc(x, y, s, 0, 7); } ctx.fill(); }
    ctx.globalAlpha = 1; ctx.fillStyle = `rgba(226,232,244,${(.1 * wx.snowing).toFixed(3)})`; ctx.fillRect(0, 0, W, H); }
  if (wx.heat > .02 && night < .8) { ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = `rgba(255,236,200,${(.08 * wx.heat * (1 - night)).toFixed(3)})`; ctx.fillRect(0, 0, W, H); }
  if (wx.washed > .02 && night < .9) { ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = `rgba(255,252,246,${(.22 * wx.washed).toFixed(3)})`; ctx.fillRect(0, 0, W, H); } // after the storm: rinsed, bright, every colour clean
  if (fl > .01) { ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = `rgba(222,228,255,${(.8 * fl).toFixed(3)})`; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'overlay'; ctx.fillStyle = `rgba(255,255,255,${(.35 * fl).toFixed(3)})`; ctx.fillRect(0, 0, W, H); } // the whole world lit white for an instant
  ctx.restore();
}

// ---- weather on the ground (world space, under everything that stands): wet sheen, puddles, rain splashing, snow lying, frost, sand blowing ----
const HARD = new Set(['road', 'path', 'gravel', 'terrace']);
function groundWeather(ctx, sc, cx, cy, VW, VH, time, wx, night) {
  const t = time / 1000; if (wx.snow < .01 && wx.frost < .01 && wx.wet < .02 && wx.rain < .02 && wx.wind < .55) return;
  ctx.save();
  if (wx.snow > .01 || wx.frost > .01) { const m = snowMask(sc), x0 = Math.max(0, cx), y0 = Math.max(0, cy), w = Math.min(sc.w * TS, cx + VW) - x0, h = Math.min(sc.h * TS, cy + VH) - y0, q = 1 / SNOW_U;
    if (w > 0 && h > 0) { ctx.imageSmoothingEnabled = true;
      const dust = Math.min(1, wx.snow * 2.4 + wx.frost * .55), full = clamp((wx.snow - .3) / .6, 0, 1);
      if (dust > .01) { ctx.globalAlpha = dust; ctx.drawImage(m.dust, x0 * q, y0 * q, w * q, h * q, x0, y0, w, h); }
      if (full > .01) { ctx.globalAlpha = full; ctx.drawImage(m.full, x0 * q, y0 * q, w * q, h * q, x0, y0, w, h); }
      ctx.globalAlpha = 1;
      if (wx.frost > .1 && night < .6) { ctx.fillStyle = `rgba(255,255,255,${(.8 * wx.frost).toFixed(3)})`; for (let i = 0; i < 40; i++) { const p = (t * .7 + hash(i, 1, 61)) % 1; if (p > .3) continue; const x = cx + hash(i, Math.floor(t * .7 + hash(i, 1, 61)), 62) * VW, y = cy + hash(i, 3, Math.floor(t * .7 + hash(i, 1, 61))) * VH, a = Math.sin(p / .3 * Math.PI); ctx.fillRect(x - a, y - .2, a * 2, .4); ctx.fillRect(x - .2, y - a, .4, a * 2); } } } }
  if (wx.wet > .02) { // the ground darkens and shines; puddles gather on the roads and paths and hold the sky
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = `rgba(150,158,176,${(.42 * wx.wet).toFixed(3)})`; ctx.fillRect(cx, cy, VW, VH);
    ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = `rgba(196,214,240,${(.22 * wx.wet).toFixed(3)})`; ctx.fillRect(cx, cy, VW, VH); ctx.globalCompositeOperation = 'source-over';
    const k = clamp((wx.wet - .18) / .5, 0, 1);
    if (k > 0) for (const p of puddles(sc)) { if (p.x < cx - 20 || p.x > cx + VW + 20 || p.y < cy - 12 || p.y > cy + VH + 12) continue;
      const rx = p.r * (.35 + .65 * k), ry = rx * .46, shape = () => { ctx.beginPath(); ctx.ellipse(p.x, p.y, rx, ry, 0, 0, 7); ctx.ellipse(p.x + p.dx * rx * .8, p.y + p.dy * ry, rx * .6, ry * .78, 0, 0, 7); ctx.ellipse(p.x - p.dx * rx * .5, p.y - p.dy * ry * .6, rx * .45, ry * .7, 0, 0, 7); };
      ctx.save(); ctx.translate(p.x, p.y); ctx.scale(1.18, 1.25); ctx.translate(-p.x, -p.y); ctx.fillStyle = `rgba(58,62,74,${(.22 * k).toFixed(3)})`; shape(); ctx.fill(); ctx.restore(); // the soaked ground round it
      const sky = night > .5 ? '40,50,82' : wx.cloud > .5 ? '136,146,164' : '178,198,226'; ctx.fillStyle = `rgba(${sky},${(.78 * k).toFixed(3)})`; shape(); ctx.fill(); // flat water, holding the sky
      ctx.save(); shape(); ctx.clip(); ctx.fillStyle = night > .5 ? `rgba(120,140,190,${(.25 * k).toFixed(3)})` : `rgba(255,255,255,${(.38 * k).toFixed(3)})`;
      for (let j = 0; j < 3; j++) { const yy = p.y - ry * .5 + j * ry * .45, w = rx * (1.2 - j * .3); ctx.fillRect(p.x - w * .6 + hash(p.i, j, 9) * 3, yy, w, .45); } // the light lying across it in streaks
      ctx.fillStyle = `rgba(30,36,48,${(.18 * k).toFixed(3)})`; ctx.fillRect(p.x - rx * 1.6, p.y + ry * .35, rx * 3.2, ry); ctx.restore(); // the near half darker (the ground's reflection)
      if (wx.rain > .05) for (let j = 0; j < 3; j++) { const ph = (t * (1.1 + j * .3) + hash(p.i, j, 5)) % 1, n = Math.floor(t * (1.1 + j * .3) + hash(p.i, j, 5)), ox = (hash(p.i, n, j) - .5) * rx * 1.2, oy = (hash(n, p.i, j) - .5) * ry;
        ctx.strokeStyle = `rgba(255,255,255,${((1 - ph) * .55 * wx.rain).toFixed(3)})`; ctx.lineWidth = .4; ctx.beginPath(); ctx.ellipse(p.x + ox, p.y + oy, .5 + ph * 3.2, (.5 + ph * 3.2) * .45, 0, 0, 7); ctx.stroke(); } } }
  if (wx.rain > .03) { const n = Math.round(80 * wx.rain), r = wx.rain; ctx.lineWidth = .45; // rain hitting the ground: little crowns and rings everywhere
    for (let i = 0; i < n; i++) { const sp = 2.3 + hash(i, 9, 4), c = t * sp + hash(i, 1, 4), m = Math.floor(c), ph = c - m, x = cx + hash(i, m, 2) * VW, y = cy + hash(m, i, 3) * VH, a = (1 - ph) * (.35 + .35 * r);
      ctx.strokeStyle = `rgba(232,240,252,${a.toFixed(3)})`; ctx.beginPath(); ctx.ellipse(x, y, .4 + ph * 2.4, (.4 + ph * 2.4) * .42, 0, 0, 7); ctx.stroke();
      if (ph < .3) { ctx.fillStyle = `rgba(240,246,255,${(a * .9).toFixed(3)})`; const u = ph / .3 * 3; ctx.fillRect(x - 1 - u * .3, y - u, .5, .5); ctx.fillRect(x + .6 + u * .3, y - u * .8, .5, .5); } } }
  if (wx.wind > .5) { const w = Math.min(1, (wx.wind - .5) / .4), n = Math.round(170 * w); ctx.lineCap = 'round'; // sand lifting off the beach and the dunes in streamers
    for (let i = 0; i < n; i++) { const v = 70 + hash(i, 2, 8) * 90, x = cx - 30 + ((((hash(i, 1, 8) * (VW + 60) + t * v * (.5 + w)) % (VW + 60)) + VW + 60) % (VW + 60)), y = cy + hash(i, 3, 8) * VH + Math.sin(t * 2.6 + i) * 2;
      const g = sc.ground[Math.floor(y / TS)]?.[Math.floor(x / TS)]; if (g !== 'sand' && g !== 'dune') continue; const L = 6 + hash(i, 4, 8) * 12;
      ctx.strokeStyle = `rgba(250,236,204,${(.8 * w * (.5 + hash(i, 5, 8) * .5)).toFixed(3)})`; ctx.lineWidth = .5 + hash(i, 6, 8) * .5; ctx.beginPath(); ctx.moveTo(x - L, y + .4); ctx.quadraticCurveTo(x - L * .4, y - .6, x, y); ctx.stroke(); } }
  ctx.restore();
}
// puddles: where the ground is hard and a little low (fixed places, so they come back where they were)
function puddles(sc) { if (sc._puddles) return sc._puddles; const L = [];
  for (let ty = 0; ty < sc.h; ty++) for (let tx = 0; tx < sc.w; tx++) { const g = sc.ground[ty][tx]; if (!HARD.has(g) || hash(tx, ty, 313) < (g === 'road' ? .84 : .9)) continue;
    L.push({ i: L.length, x: tx * TS + 3 + hash(tx, ty, 314) * 10, y: ty * TS + 4 + hash(tx, ty, 315) * 8, r: 5 + hash(tx, ty, 316) * 7, dx: hash(tx, ty, 317) > .5 ? .7 : -.7, dy: hash(tx, ty, 318) - .5 }); }
  return (sc._puddles = L); }
// the snow lying, as two soft masks over the whole map (a dusting in patches; a full cover with drifts and wheel ruts on the roads)
const SNOW_U = 4; // world units per mask pixel
function snowMask(sc) {
  if (sc._snow) return sc._snow; const w = sc.w * TS / SNOW_U, h = sc.h * TS / SNOW_U, mk = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const dust = mk(), full = mk(), dd = dust.getContext('2d').createImageData(w, h), fd = full.getContext('2d').createImageData(w, h);
  const vn = (x, y, s) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  const per = TS / SNOW_U;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const tx = Math.floor(i / per), ty = Math.floor(j / per), g = sc.ground[ty]?.[tx], G = GROUND[g], o = (j * w + i) * 4;
    if (!g || (G?.water && g !== 'pond') || g === 'void') continue;
    const n = vn(i / 2.2, j / 2.2, 71) * .55 + vn(i / 6, j / 6, 72) * .45, drift = vn(i / 16, j / 16, 73) * .7 + vn(i / 5, j / 5, 74) * .3, road = g === 'road';
    let rut = 1; if (road) { const vert = sc.ground[ty - 1]?.[tx] === 'road' && sc.ground[ty + 1]?.[tx] === 'road' && sc.ground[ty]?.[tx - 1] !== 'road', q = (vert ? i : j) % per; rut = q === 1 ? .3 : .74; } // two wheel ruts a lane
    const hard = HARD.has(g) && !road ? .9 : 1, a = (.94 + drift * .06) * rut * hard, blue = 1 - drift * .5;
    fd.data[o] = 226 + 26 * drift; fd.data[o + 1] = 232 + 21 * drift; fd.data[o + 2] = 246 + 9 * drift; /* drifts: soft blue hollows, bright crests */ fd.data[o + 3] = Math.round(255 * Math.min(1, a) * (g === 'pond' ? .6 : 1));
    const da = clamp((n - .5) * 4, 0, 1) * (road ? .35 : 1); dd.data[o] = 236 + 12 * blue; dd.data[o + 1] = 240 + 10 * blue; dd.data[o + 2] = 252; dd.data[o + 3] = Math.round(240 * da); }
  dust.getContext('2d').putImageData(dd, 0, 0); full.getContext('2d').putImageData(fd, 0, 0);
  return (sc._snow = { dust, full });
}
// ---- fog rolling in from the sea: banks that drift along the shore and work inland, thick behind the front ----
let _puff = null;
function puff() { if (_puff) return _puff; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), G = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  G.addColorStop(0, 'rgba(236,240,244,1)'); G.addColorStop(.45, 'rgba(232,236,242,.7)'); G.addColorStop(1, 'rgba(228,232,240,0)'); g.fillStyle = G; g.fillRect(0, 0, 128, 128); return (_puff = c); }
let _fogC = null;
function fogBanks(ctx, sc, cx, cy, VW, VH, time, wx) {
  const f = wx.fog; if (f < .02) return; const t = time / 1000, SH = sc.h * TS, front = SH * .86 - wx.front * (SH * .86 + 300), P = puff(), sp = 4 + wx.wind * 12, gx = 210, gy = 58;
  const dens = y => f * clamp((y - front) / 220 + .3, 0, 1);
  // long banks lying along the shore, drifting with the air; between them it thins and you can see a little way.
  // Soft as they are, they're drawn small (a sixth of the screen) and laid over it once: cheap however many there are
  const W = ctx.canvas.width, H = ctx.canvas.height, k6 = 6; if (!_fogC) _fogC = document.createElement('canvas'); const fw = Math.ceil(W / k6), fh = Math.ceil(H / k6); if (_fogC.width !== fw || _fogC.height !== fh) { _fogC.width = fw; _fogC.height = fh; }
  const fg = _fogC.getContext('2d'), m = ctx.getTransform(); fg.setTransform(1, 0, 0, 1, 0, 0); fg.clearRect(0, 0, fw, fh); fg.setTransform(m.a / k6, 0, 0, m.d / k6, m.e / k6, m.f / k6);
  const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, a = hash(xi, yi, 601), b = hash(xi + 1, yi, 601), c = hash(xi, yi + 1, 601), d = hash(xi + 1, yi + 1, 601), U = u * u * (3 - 2 * u), V = v * v * (3 - 2 * v); return a + (b - a) * U + (c - a) * V + (a - b - c + d) * U * V; };
  const off = t * sp, i0 = Math.floor((cx - 260 - off) / gx), i1 = Math.ceil((cx + VW + 260 - off) / gx), j0 = Math.floor((cy - 80) / gy), j1 = Math.ceil((cy + VH + 80) / gy);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = i * gx + off + hash(i, j, 501) * 60, y = j * gy + hash(i, j, 502) * 20 + Math.sin(t * .11 + i) * 6, d = dens(y); if (d < .02) continue;
    const bank = vn(i * .55 + t * .006, j * .5); if (bank < .48) continue; const k = Math.min(1, (bank - .48) / .3), rx = 170 + hash(i, j, 503) * 120, ry = 30 + hash(i, j, 504) * 22;
    fg.globalAlpha = Math.min(1, d * k * .85); fg.drawImage(P, x - rx, y - ry, rx * 2, ry * 2); }
  fg.globalAlpha = 1; const mid = dens(cy + VH * .6); fg.fillStyle = `rgba(222,226,232,${(.1 * mid).toFixed(3)})`; fg.fillRect(cx, cy, VW, VH);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'low'; ctx.drawImage(_fogC, 0, 0, fw * k6, fh * k6); ctx.restore();
}
// ---- the heat coming off the road and the sand: the light wobbles in thin bands ----
let _tmp = null;
function shimmer(ctx, canvas, sc, cy, Z, time, heat) {
  if (heat < .05) return; const hot = sc._hot || (sc._hot = sc.ground.map(row => row.filter(g => g === 'road' || g === 'sand' || g === 'dune').length / row.length));
  const H = canvas.height, W = canvas.width, k = RR * Z, t = time / 1000, band = 4; let any = false;
  for (let y = 0; y < H; y += 40) if ((hot[Math.floor((cy + y / k) / TS)] || 0) > .5) { any = true; break; } if (!any) return;
  if (!_tmp) _tmp = document.createElement('canvas'); if (_tmp.width !== W || _tmp.height !== H) { _tmp.width = W; _tmp.height = H; } const tg = _tmp.getContext('2d'); tg.drawImage(canvas, 0, 0);
  ctx.save(); ctx.imageSmoothingQuality = 'low';
  for (let y = 0; y < H; y += band) { const wy = cy + y / k; if ((hot[Math.floor(wy / TS)] || 0) < .5) continue; const off = Math.sin(t * 5.2 + wy * 1.3) * Math.sin(t * 1.7 + wy * .21) * 1.6 * heat * RR / 3;
    if (Math.abs(off) > .15) ctx.drawImage(_tmp, 0, y, W, band, off, y, W, band); }
  ctx.restore();
}

// Footprints in the sand and the snow: a trail behind everyone, fading as the wind smooths it
function prints(ctx, P, cx, cy, VW, VH, time) {
  const now = time / 1000; ctx.save();
  for (const f of P) { if (f.x < cx - 10 || f.x > cx + VW + 10 || f.y < cy - 10 || f.y > cy + VH + 10) continue; const age = now - f.t, a = Math.max(0, 1 - age / (f.snow ? 240 : 120)); if (a <= 0) continue;
    ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.a); ctx.fillStyle = f.snow ? `rgba(150,160,190,${.38 * a})` : `rgba(130,90,50,${.2 * a})`; ctx.beginPath(); ctx.ellipse(0, f.s * 1.3, 1.25, .62, 0, 0, 7); ctx.fill(); ctx.restore(); }
  ctx.restore();
}
// The air close to the camera, outdoors: blossom in spring, pollen and dust catching the sun in summer, leaves in
// autumn, big soft flakes in winter. They drift faster than the world as you move (they're near), a little blurred.
function air(ctx, canvas, state, time, cx, cy, Z, wx) {
  const se = state.season, night = Math.min(1, state.darkness / .55), W = canvas.width, H = canvas.height, t = time / 1000, k = RR * Z;
  const kind = se === 'winter' ? 'snow' : se === 'autumn' ? 'leaf' : se === 'spring' ? 'petal' : night > .6 ? null : 'mote'; if (!kind || wx.rain > .2 || wx.fog > .5) return; const gust = 1 + Math.max(0, wx.wind - .3) * 5;
  const n = kind === 'snow' ? (state.weather === 'snow' ? 26 : 12) : kind === 'mote' ? 14 : 10;
  ctx.save();
  for (let i = 0; i < n; i++) { const h1 = Math.sin(i * 12.9898) * 43758.5453 % 1, h2 = Math.sin(i * 78.233) * 12345.678 % 1, h3 = Math.abs(Math.sin(i * 3.7) * 999 % 1), depth = 1.6 + Math.abs(h3) * 1.8;
    const fall = kind === 'mote' ? 4 : kind === 'snow' ? 22 : kind === 'leaf' ? 30 : 16, sway = Math.sin(t * (.4 + Math.abs(h2) * .5) + i) * (kind === 'leaf' ? 60 : 30);
    const x = (((Math.abs(h1) * W + sway + t * (kind === 'leaf' ? 22 : 8) * (gust > 1.5 ? gust * .8 : (h2 > 0 ? 1 : -.6)) - cx * k * (depth - 1) * .35) % (W + 80)) + W + 80) % (W + 80) - 40;
    const y = (((Math.abs(h2) * H + t * fall * depth - cy * k * (depth - 1) * .35) % (H + 80)) + H + 80) % (H + 80) - 40, s = (kind === 'mote' ? 1.6 : 3.2) * depth * (RR / 3);
    ctx.globalAlpha = (kind === 'mote' ? (.25 + .35 * Math.max(0, Math.sin(t * 1.3 + i * 2))) * (1 - night) : .72) * (depth > 2.6 ? .55 : 1); // the nearest are softest
    if (kind === 'snow') { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, s * .7, 0, 7); ctx.fill(); }
    else if (kind === 'mote') { ctx.fillStyle = '#fff4d0'; ctx.beginPath(); ctx.arc(x, y, s * .5, 0, 7); ctx.fill(); }
    else { ctx.save(); ctx.translate(x, y); ctx.rotate(t * (kind === 'leaf' ? 1.4 : .8) * (h1 > 0 ? 1 : -1) + i); ctx.scale(1, .55 + .45 * Math.sin(t * 2.2 + i));
      ctx.fillStyle = kind === 'leaf' ? ['#c8642a', '#d8a038', '#a8402a', '#b8803a'][i % 4] : ['#f8d8e0', '#fff4f6', '#f2c0d0'][i % 3]; ctx.beginPath(); ctx.ellipse(0, 0, s * (kind === 'leaf' ? 1.3 : .9), s * .6, 0, 0, 7); ctx.fill(); ctx.restore(); } }
  ctx.restore();
}
