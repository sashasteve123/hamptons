// BLOOM: a summer that blooms. The gardens fill out through each season's week: hydrangeas open from green buds to full
// blue heads, roses climb their trellises and open, the farm stand fills up toward the end of the week (pumpkins and apples
// in autumn), spring beds come up in tulips, autumn borders in chrysanthemums, petals carpet the grass under the blossom
// trees late in spring and leaves pile up under the others through the autumn; lawns are mown in stripes on their days
// and the stripes grow out; a heat wave wilts the flowers and browns the grass. Hammocks sway and laundry lifts on its line
// in the breeze (as hard as the weather blows), sails cross far out at sea, a ferry plies the bay, and the town dresses up
// for each big night of the calendar: bunting, lanterns, flags, the club's colours on the polo tent, a red carpet.
// World-agnostic: everything comes from world.bloom (positions in tiles) and world.drama.calendar (which night is when).
// Drawn by the view in the same four layers as render/ambient.js (under, items, over, glow); only what is in view is drawn.
// Garden growth is a parameter on the props themselves (`p.grow = { k, wilt, se }`, read by their drawings in props.js):
// set once a game hour at most, and only repainted (once) when the stage changes. Nothing saved: it is all from the date.
import { TS, clamp, hash } from '../core/util.js';
import { WX } from './weather.js';
import { lanternPoints, drawLanterns, glowLanterns } from './nights.js';

const P2 = Math.PI * 2;
const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const GROWS = new Set(['hydrangea', 'roses', 'flowerbed', 'stand', 'tree']);
const ell = (g, x, y, rx, ry, c, r = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, Math.max(.01, rx), Math.max(.01, ry), r, 0, P2); g.fill(); };
const line = (g, x0, y0, x1, y1, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };

export function makeBloom(world) {
  const B = world.bloom; if (!B) return null;
  const len = world.calendar?.seasonLength || 7, cal = world.drama?.calendar || [], A = world.ambient || {};
  let stageKey = '', last = 0;
  const litter = new Map(); // little pictures of leaves or petals lying under a tree, by kind and how many
  // ---- the date, the way the garden feels it ----
  function when(state) { const day = (state.day || 1) - 1, se = state.season || 'summer', dos = day % len, k = len > 1 ? dos / (len - 1) : 1;
    return { day, se, dos, k, wd: DAYS[day % 7], h: state.hour ?? 12 }; }
  // ---- the gardens: each growing prop gets its stage (and is repainted only when it changes) ----
  function grow(sc, W, wx) {
    const wilt = wx.heat > .45 && W.se === 'summer' ? 1 : 0, key = `${W.se}|${Math.round(W.k * 12)}|${wilt}`; if (key === stageKey && sc._bloomed) return; stageKey = key; sc._bloomed = true;
    for (const o of sc.objects) { if (o.kind !== 'prop' || !GROWS.has(o.t)) continue; const p = o.p; if (o.t === 'stand' && p.goods !== 'produce') continue; if (o.t === 'tree' && (W.se !== 'spring' || !(B.litter?.spring || []).includes(p.kind))) { if (p.grow) { p.grow = undefined; o._sp = null; } continue; } // blossom trees only, in spring
      const kk = clamp(W.k + (hash(Math.round(p.x * 3), Math.round(p.y * 3), 41) - .5) * .18, 0, 1), g = { k: Math.round(kk * 12) / 12, wilt, se: W.se };
      if (p.grow && p.grow.k === g.k && p.grow.wilt === g.wilt && p.grow.se === g.se) continue; p.grow = g; o._sp = null; } }
  // ---- lawns: mown in stripes on their days; the stripes grow out over the next three; a heat wave browns them ----
  const lawnPic = new Map();
  function lawnCanvas(L, i, sc) { let c = lawnPic.get(i); if (c) return c; const pts = L.pts.map(([x, y]) => [x * TS, y * TS]), xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0, q = .5, cv = document.createElement('canvas'); cv.width = Math.ceil(w * q) + 2; cv.height = Math.ceil(h * q) + 2;
    const g = cv.getContext('2d'); g.scale(q, q); g.translate(-x0, -y0); g.beginPath(); pts.forEach(([x, y], j) => (j ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.clip();
    const band = (L.band || 1.5) * TS, vert = L.dir === 'v'; for (let s = 0, n = 0; s < (vert ? w : h) + band; s += band, n++) { g.fillStyle = n % 2 ? 'rgba(255,255,226,.13)' : 'rgba(20,60,20,.1)'; if (vert) g.fillRect(x0 + s, y0, band, h); else g.fillRect(x0, y0 + s, w, band); }
    const dry = document.createElement('canvas'); dry.width = cv.width; dry.height = cv.height; const d = dry.getContext('2d'); d.scale(q, q); d.translate(-x0, -y0); d.beginPath(); pts.forEach(([x, y], j) => (j ? d.lineTo(x, y) : d.moveTo(x, y))); d.closePath(); d.fillStyle = 'rgba(206,182,104,.42)'; d.fill();
    for (let j = 0; j < w * h / 90; j++) { d.fillStyle = 'rgba(180,150,80,.35)'; d.fillRect(x0 + hash(j, i, 3) * w, y0 + hash(i, j, 4) * h, 2.4, 1.2); } // the burnt patches
    for (const ctx2 of [g, d]) for (let ty = Math.floor(y0 / TS); ty < Math.ceil((y0 + h) / TS); ty++) for (let tx = Math.floor(x0 / TS); tx < Math.ceil((x0 + w) / TS); tx++) if (!(L.on || ["lawn"]).includes(sc.ground[ty]?.[tx])) ctx2.clearRect(tx * TS, ty * TS, TS, TS); // only the lawn itself
    c = { cv, dry, x0, y0, w, h }; lawnPic.set(i, c); return c; }
  function mown(L, W) { if (W.se === 'winter') return 0; const days = L.days || ['mon', 'thu']; let best = 99; // days since the last mowing (at 9 in the morning)
    for (let b = 0; b < 7; b++) { const wd = DAYS[((W.day - b) % 7 + 7) % 7]; if (!days.includes(wd)) continue; if (b === 0 && W.h < 9.5) continue; best = b + (b === 0 ? (W.h - 9.5) / 24 : (W.h - 9.5) / 24); break; }
    return clamp(1 - best / 3.2, 0, 1) * (W.se === 'autumn' ? .6 : 1); }
  // ---- leaves or petals lying under a tree ----
  function litterPic(kind, n, seed) { const k = `${kind}|${n}|${seed}`; let c = litter.get(k); if (c) return c; const R = 2, w = 110, h = 44; c = document.createElement('canvas'); c.width = w * R; c.height = h * R;
    const g = c.getContext('2d'); g.scale(R, R); const cols = kind === 'petal' ? ['#ffd9e6', '#ffffff', '#f7b7cf', '#fbe6ee'] : ['#c8642a', '#d8a038', '#a8402a', '#b8803a', '#e0b050', '#8a4a2a'];
    for (let i = 0; i < n; i++) { const a = hash(i, seed, 1) * P2, d = Math.sqrt(hash(i, seed, 2)), x = w / 2 + Math.cos(a) * d * w * .46, y = h / 2 + Math.sin(a) * d * h * .44;
      g.save(); g.translate(x, y); g.rotate(hash(i, seed, 3) * 6); g.fillStyle = cols[i % cols.length]; g.globalAlpha = .65 + hash(i, seed, 4) * .35; g.beginPath(); g.ellipse(0, 0, kind === 'petal' ? .8 : 1.5, kind === 'petal' ? .55 : .8, 0, 0, P2); g.fill(); g.restore(); }
    litter.set(k, c); return c; }
  // ---- the far sea: sails crossing on the horizon, a ferry on the bay, specks of gulls far out ----
  const H = B.horizon || {};
  const water = (sc, x, y) => { const g = sc.ground[Math.floor(y / TS)]?.[Math.floor(x / TS)]; return g === 'ocean' || g === 'bay' || g === 'sea'; };
  // ---- the town dressed for its nights: which of them is on today (or still on, after midnight) ----
  function nightsNow(W) { const out = []; for (const e of cal) { const D = B.dress?.[e.id]; if (!D) continue; const dd = e.day - 1;
      if (e.season === W.se && dd === W.dos && W.h >= (D.from ?? 7) && W.h <= Math.min(24, (e.to ?? 24) + .5)) out.push([e, D]);
      else if (e.season === W.se && dd === W.dos - 1 && (e.to ?? 24) > 24 && W.h <= e.to - 24 + .5) out.push([e, D]); }
    return out; }

  return {
    // lawns: stripes after the mowing, a heat wave's straw. SMOOTH: they lie in the view's ground layer (render/blit.js), so
    // they cost nothing a frame: `sig` goes in the layer's key (it is redrawn when a lawn's state changes, in steps), `draw`
    // paints them into whatever part of the layer is being drawn (world units)
    // (the leaves or petals lying under the trees are ground too, and go in the same way)
    lawns(sc, state, wx) { if (!sc.outdoor || sc.id !== (B.scene || A.scene)) return null; const W = when(state), on = [];
      for (const [i, L] of (B.lawns || []).entries()) { const s = Math.round(mown(L, W) * 6) / 6, heat = W.se === 'summer' ? Math.round(clamp((wx.heat - .25) / .6, 0, 1) * 4) / 4 : 0; if (s > 0 || heat > 0) on.push([i, L, s, heat]); }
      // under the trees: petals at the end of spring, leaves piling up through the autumn
      const lit = W.se === 'autumn' ? 'leaf' : W.se === 'spring' && W.k > .45 ? 'petal' : null, kinds = lit ? (B.litter || {})[W.se] || [] : [], n = !lit ? 0 : Math.round((lit === 'leaf' ? 10 + W.k * 70 : (W.k - .45) * 120) / 5) * 5;
      const trees = !n ? [] : (sc._bloomTrees || (sc._bloomTrees = sc.objects.filter(o => o.kind === 'prop' && o.t === 'tree'))).filter(o => kinds.includes(o.p.kind));
      if (!on.length && !trees.length) return null;
      return { sig: on.map(([i, , s, h]) => `${i}:${s.toFixed(2)}:${h}`).join(',') + (trees.length ? `|${lit}${n}` : ''), draw(g, X0, Y0, X1, Y1) { for (const [i, L, s, heat] of on) { const pic = lawnCanvas(L, i, sc); if (pic.x0 > X1 || pic.x0 + pic.w < X0 || pic.y0 > Y1 || pic.y0 + pic.h < Y0) continue;
        g.save(); g.imageSmoothingEnabled = true; if (s > 0) { g.globalAlpha = s; g.drawImage(pic.cv, pic.x0, pic.y0, pic.cv.width * 2, pic.cv.height * 2); } if (heat > 0) { g.globalAlpha = heat; g.drawImage(pic.dry, pic.x0, pic.y0, pic.dry.width * 2, pic.dry.height * 2); } g.restore(); }
        for (const o of trees) { const s = o.p.scale || 1, x = o.x - 55 * s + 8, y = o.y - 18 * s; if (x > X1 || x + 110 * s < X0 || y > Y1 || y + 44 * s < Y0) continue; g.drawImage(litterPic(lit, n, (o.p.seed || 1) % 4), x, y, 110 * s, 44 * s); } } }; },
    frame(sc, state, time, people, cx, cy, VW, VH, wx) {
      if (!sc.outdoor || sc.id !== (B.scene || A.scene)) return null;
      const t = time / 1000, W = when(state), night = clamp((state.darkness || 0) / .55, 0, 1), day = 1 - night, wind = wx.wind ?? .2, wet = wx.rain > .1 || wx.storm > .1 || wx.snowing > .1;
      const inView = (x, y, m = 60) => x > cx - m && x < cx + VW + m && y > cy - m && y < cy + VH + m * 1.4;
      if (time - last > 500 || !sc._bloomed) { last = time; grow(sc, W, wx); }
      const under = [], items = [], over = [], glow = [], soft = [];
      // hammocks: the cloth swings between its posts (the posts are the prop's own picture: p.live)
      const hams = sc._bloomHams || (sc._bloomHams = sc.objects.filter(o => o.kind === 'prop' && o.t === 'hammock'));
      for (const o of hams) { if (!o.p.live) { o.p.live = true; o._sp = null; } if (!inView(o.x, o.y)) continue; const busy = people.some(p => p.pose === 'lie' && Math.abs(p.x - o.x) < 14 && Math.abs(p.y - o.y) < 10), seed = (o.x * .37) % 6.28;
        const amp = (busy ? .5 : 1) * (.8 + wind * wind * 5.5), sw = Math.sin(t * (1.05 + wind * .7) + seed) * amp + Math.sin(t * 2.7 + seed) * wind * .6;
        items.push({ z: o.y - .5, drawPerson: g => hammock(g, o.x, o.y, sw, wind, t) }); }
      // laundry: out on its days, in the daytime, in when it rains; lifting and snapping with the wind
      if (!wet && day > .5 && W.se !== 'winter') for (const L of B.laundry || []) { if (L.days && !L.days.includes(W.wd)) continue; if (W.h < (L.hours?.[0] ?? 8.5) || W.h > (L.hours?.[1] ?? 18.5)) continue;
        const x = L.at[0] * TS, y = L.at[1] * TS, w = (L.w || 4) * TS; if (!inView(x + w / 2, y, w)) continue; items.push({ z: y + .5, drawPerson: g => laundry(g, x, y, w, L, wind, t) }); }
      // the far sea
      if (day > .25 && wx.storm < .3 && wx.fog < .6) {
        // the horizon is a far layer: it keeps to the bottom of the view (things at sea's edge don't move as you walk along
        // the beach, only slowly sideways) and shows only where the bottom of the view is open sea, well out from the shore
        const deep = (x, y) => water(sc, x, y) && (!sc.distLand || (sc.distLand[Math.floor(y / TS) * sc.w + Math.floor(x / TS)] ?? 9) >= (H.out ?? 3));
        for (let k = 0; k < (H.sails?.n || 0); k++) { const S = H.sails, band = S.band || [.8, .95], span = VW + 240, sp = (2 + hash(k, 2, 61) * 3) * (.6 + wind), dir = hash(k, 3, 61) > .5 ? 1 : -1;
          const x = cx - 120 + ((((hash(k, 4, 61) * span + t * sp * dir - cx * .35) % span) + span) % span), v = hash(k, 5, 61), y = cy + VH * (band[0] + v * (band[1] - band[0])) + Math.sin(t * .7 + k) * .5;
          if (!deep(x, y)) continue; const s = .26 + v * .16, c = ['#fbf8f0', '#f6efe0', '#fbf8f0', '#f2c8c0', '#fbf8f0', '#c8d8f0'][k % 6];
          under.push(g => farSail(g, x, y, dir, s, c, wind, t, k, day)); }
        if (H.ferry) { const F = H.ferry; if (W.h >= F.hours[0] && W.h <= F.hours[1]) { const per = (F.every || 1.5) * 60, mins = (W.h - F.hours[0]) * 60 % per, run = (F.run || .6) * 60, u = mins / run;
            if (u <= 1) { const back = Math.floor((W.h - F.hours[0]) * 60 / per) % 2, [[ax, ay], [bx, by]] = back ? [F.path[1], F.path[0]] : F.path, e = u * u * (3 - 2 * u), x = (ax + (bx - ax) * e) * TS, y = (ay + (by - ay) * e) * TS;
              if (inView(x, y, 80) && water(sc, x, y)) under.push(g => ferry(g, x, y, bx > ax ? 1 : -1, t, wind, night)); } } }
        if (H.gulls) { const span = VW + 80; for (let k = 0; k < H.gulls.n; k++) { const x = cx - 40 + ((((hash(k, 1, 63) * span + t * (3 + hash(k, 2, 63) * 3) - cx * .35) % span) + span) % span), y = cy + VH * (.72 + hash(k, 3, 63) * .22) + Math.sin(t * .5 + k) * 4;
          if (!deep(x, y)) continue; const f = Math.sin(t * 6 + k * 2) * .6; over.push(g => { g.strokeStyle = `rgba(70,74,90,${(.45 * day).toFixed(3)})`; g.lineWidth = .35; g.beginPath(); g.moveTo(x - 1.6, y - .4 * f); g.quadraticCurveTo(x - .7, y - .9, x, y); g.quadraticCurveTo(x + .7, y - .9, x + 1.6, y - .4 * f); g.stroke(); }); } } }
      // the town dressed for tonight
      for (const [e, D] of nightsNow(W)) for (const it of D.items || []) dress(it, e, { items, glow, soft, inView, t, wind, night, wet });
      return { soft, under: g => under.forEach(f => f(g)), items, over: g => over.forEach(f => f(g)), glow: g => glow.forEach(f => f(g)) };
    },
  };
}

// ---- the drawings ----
function hammock(g, x, y, sw, wind, t) { // the cloth hung between two posts 32 apart, at (x, y) the middle of the ground between them
  const L = x - 14, R = x + 14, top = y - 16, k = sw * .5; g.save();
  ell(g, x + k * .7 + 3, y + 1, 11, 2.2, 'rgba(40,30,40,.16)'); // its shadow swings under it
  g.strokeStyle = '#efe4cf'; g.lineWidth = .6; g.beginPath(); g.moveTo(L, top); g.lineTo(L + 3 + k * .3, top + 3); g.moveTo(R, top); g.lineTo(R - 3 + k * .3, top + 3); g.stroke(); // the ropes from the hooks
  g.fillStyle = '#f2e8d6'; g.beginPath(); g.moveTo(L + 3 + k * .3, top + 3); g.quadraticCurveTo(x + k, y - 1.5 + Math.abs(k) * .15, R - 3 + k * .3, top + 3); g.quadraticCurveTo(x + k, y - 7, L + 3 + k * .3, top + 3); g.fill();
  g.fillStyle = 'rgba(200,80,90,.6)'; for (let i = -3; i <= 3; i++) { const u = (i + 3.5) / 7, xx = L + 3 + k * .3 + (22 - 0) * u, yy = top + 3 + Math.sin(u * Math.PI) * 9.5; g.fillRect(xx + k * Math.sin(u * Math.PI) * .7, yy - 2.4, .9, 2); } // its stripes
  g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = .3; g.beginPath(); g.moveTo(L + 3 + k * .3, top + 3); g.quadraticCurveTo(x + k, y - 7, R - 3 + k * .3, top + 3); g.stroke(); // the near edge
  for (let i = 0; i < 6; i++) { const u = (i + .5) / 6, xx = L + 3 + 22 * u + k * Math.sin(u * Math.PI); line(g, xx, top + 3 + Math.sin(u * Math.PI) * 9.4, xx + Math.sin(t * 3 + i) * wind * .6, top + 4.6 + Math.sin(u * Math.PI) * 9.4, .3, '#e8dcc4'); } // the fringe
  g.restore(); }
const SHIRT = (g, w, h) => { g.beginPath(); g.moveTo(-w / 2, 0); g.lineTo(w / 2, 0); g.lineTo(w / 2 + 1.4, 1.6); g.lineTo(w / 2 - .4, 2.6); g.lineTo(w / 2 - .4, h); g.lineTo(-w / 2 + .4, h); g.lineTo(-w / 2 + .4, 2.6); g.lineTo(-w / 2 - 1.4, 1.6); g.closePath(); };
function laundry(g, x, y, w, L, wind, t) { // two T-posts, a line between them sagging, and what's pegged on it lifting with the wind
  const pole = 21, items = L.items || [['sheet', '#f6f2ea'], ['shirt', '#a8c8e0'], ['towel', '#e88aa0'], ['shirt', '#ffffff'], ['dress', '#f2d6a0'], ['towel', '#7fb6c8']]; g.save();
  for (const px of [x, x + w]) { ell(g, px + 1.5, y + .6, 2.4, .8, 'rgba(40,30,40,.2)'); g.fillStyle = '#e8e0d0'; g.fillRect(px - .6, y - pole, 1.2, pole); g.fillRect(px - 3, y - pole, 6, 1); }
  const sag = 3.4 + (1 - wind) * 1.2, at = u => y - pole + .6 + Math.sin(u * Math.PI) * sag; g.strokeStyle = 'rgba(90,80,70,.7)'; g.lineWidth = .3; g.beginPath(); for (let i = 0; i <= 12; i++) { const u = i / 12; (i ? g.lineTo : g.moveTo).call(g, x + w * u, at(u)); } g.stroke();
  let u = .06; const blow = clamp(wind, 0, 1);
  for (const [i, [kind, c]] of items.entries()) { const iw = kind === 'sheet' ? 14 : kind === 'towel' ? 6 : kind === 'dress' ? 6 : 7, ih = kind === 'sheet' ? 13 : kind === 'towel' ? 9 : kind === 'dress' ? 12 : 8, uw = iw / w; if (u + uw > .97) break;
    const cx = x + w * (u + uw / 2), top = at(u + uw / 2), lift = blow * 1.05 + Math.sin(t * (2.2 + blow * 7) + i * 1.7) * (.08 + blow * .22), flap = Math.sin(t * (3 + blow * 9) + i) * (.4 + blow * 1.8);
    g.save(); g.translate(cx, top); const k = Math.cos(Math.min(1.35, lift)), sx = Math.sin(Math.min(1.35, lift)) * ih; // swung out on the line: seen from above it shortens and leans away downwind
    g.transform(1, 0, sx / ih * .9, k, 0, 0); ell(g, 2 + sx * .3, ih * .95 + 2, iw * .5, 1, 'rgba(40,30,40,.08)');
    g.fillStyle = c; if (kind === 'shirt') SHIRT(g, iw, ih); else if (kind === 'dress') { g.beginPath(); g.moveTo(-iw * .3, 0); g.lineTo(iw * .3, 0); g.lineTo(iw * .5 + flap * .3, ih); g.lineTo(-iw * .5 + flap * .3, ih); g.closePath(); }
    else { g.beginPath(); g.moveTo(-iw / 2, 0); g.lineTo(iw / 2, 0); g.quadraticCurveTo(iw / 2 + flap * .3, ih * .6, iw / 2 + flap * .5, ih); for (let j = 4; j >= 0; j--) g.lineTo(-iw / 2 + iw * j / 4 + flap * .5, ih + Math.sin(t * 5 + j + i) * blow * .8); g.quadraticCurveTo(-iw / 2 + flap * .3, ih * .6, -iw / 2, 0); }
    g.fill(); g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(-iw / 2 + .3, ih * .55, iw - .6, ih * .45); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(-iw / 2 + .4, .3, iw * .35, ih * .5);
    if (kind === 'towel') { g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(-iw / 2, ih * .75, iw, .7); } g.restore();
    g.fillStyle = '#c8a878'; g.fillRect(cx - iw / 2 + .6, top - .8, .5, 1.6); g.fillRect(cx + iw / 2 - 1.1, top - .8, .5, 1.6); // the pegs
    u += uw + .025; }
  g.restore(); }
function farSail(g, x, y, dir, s, c, wind, t, k, day) { // a small boat far out: a sliver of hull, a main and a jib, heeled, a little hazed
  g.save(); g.translate(x, y); g.scale(s * dir, s); g.globalAlpha = .55 + .3 * day; const heel = -.12 - wind * .3 + Math.sin(t * .9 + k) * .03;
  g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = .8; g.beginPath(); g.moveTo(-9, 1.2); g.lineTo(-22, 2.2); g.stroke(); // a thread of wake
  ell(g, 0, 1, 9, 1.6, k % 3 ? '#f4f0e6' : '#2a3a5a'); g.rotate(heel);
  g.fillStyle = c; g.beginPath(); g.moveTo(0, -1); g.lineTo(0, -22); g.lineTo(9, -1.5); g.closePath(); g.fill(); g.fillStyle = 'rgba(0,0,0,.08)'; g.beginPath(); g.moveTo(0, -1); g.lineTo(0, -22); g.lineTo(3, -2); g.fill();
  g.fillStyle = k % 4 === 1 ? '#c84a4a' : k % 4 === 3 ? '#3a6aa8' : '#f6f2ea'; g.beginPath(); g.moveTo(-1, -1); g.lineTo(-1, -17); g.lineTo(-7.5, -1.2); g.closePath(); g.fill(); // the jib (some fly a coloured one)
  g.restore(); }
function ferry(g, x, y, dir, t, wind, night) { // the island ferry: a low white hull, a dark band of windows, a funnel, cars on the open deck, a long wake
  g.save(); g.translate(x, y); g.scale(dir, 1);
  g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1; for (const sgn of [-1, 1]) { g.beginPath(); g.moveTo(-22, sgn * 2); g.quadraticCurveTo(-40, sgn * 6, -64, sgn * 10); g.stroke(); }
  g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(-60, -1.5, 38, 3); ell(g, 0, 3, 26, 3, 'rgba(20,40,60,.2)');
  g.fillStyle = '#f4f0e8'; g.beginPath(); g.moveTo(-24, -2); g.lineTo(22, -2); g.quadraticCurveTo(27, -1, 24, 3); g.lineTo(-23, 3); g.closePath(); g.fill(); g.fillStyle = '#1f3a62'; g.fillRect(-24, 1.6, 47, 1.4);
  for (let i = 0; i < 4; i++) { g.fillStyle = ['#c84a4a', '#e8d8b0', '#2f5a8a', '#f4f0e8'][i]; g.fillRect(-20 + i * 6.2, -5.2, 5, 2.6); } // cars on the deck
  g.fillStyle = '#ffffff'; g.fillRect(4, -10, 14, 8); g.fillStyle = night > .4 ? '#ffd890' : '#2a3a4a'; for (let i = 0; i < 5; i++) g.fillRect(5.2 + i * 2.6, -8.6, 1.8, 2.2); // the wheelhouse
  g.fillStyle = '#1f3a62'; g.fillRect(13, -15, 3, 5); g.fillStyle = '#c84a4a'; g.fillRect(13, -15, 3, 1.2);
  if (wind < .7) { g.fillStyle = 'rgba(230,230,236,.35)'; for (let i = 0; i < 4; i++) { const p = (t * .25 + i / 4) % 1; ell(g, 14 - p * 14, -16 - p * 8, 1.4 + p * 3, 1 + p * 2, `rgba(230,230,236,${(.35 * (1 - p)).toFixed(3)})`); } }
  g.restore(); }

// ---- the town dressed for a night ----
const SIGNAL = [['#c8283a', '#f2d040'], ['#1f3a8a', '#ffffff'], ['#f2d040', '#1f3a8a'], ['#ffffff', '#c8283a'], ['#1d1a1c', '#f2d040'], ['#c8283a', '#ffffff']];
function bunting(g, a, b, it, t, wind) { // a line between two points (world units, h above the ground) with pennants (or signal flags) hanging off it
  const ax = a[0], ay = a[1] - a[2], bx = b[0], by = b[1] - b[2], L = Math.hypot(bx - ax, by - ay), sag = Math.min(7, L * .07), n = Math.max(2, Math.floor(L / (it.style === 'signal' ? 4.4 : 3.6))), cols = it.colors || ['#c8283a', '#ffffff', '#1f3a62'];
  const P = u => [ax + (bx - ax) * u, ay + (by - ay) * u + Math.sin(u * Math.PI) * sag];
  if (it.posts) for (const p of [a, b]) { g.fillStyle = it.postC || '#f4efe4'; g.fillRect(p[0] - .5, p[1] - p[2] - 1, 1, p[2] + 1); ell(g, p[0] + 1, p[1] + .3, 1.6, .5, 'rgba(40,30,40,.18)'); }
  g.strokeStyle = 'rgba(70,60,60,.65)'; g.lineWidth = .3; g.beginPath(); for (let i = 0; i <= 16; i++) { const [x, y] = P(i / 16); (i ? g.lineTo : g.moveTo).call(g, x, y); } g.stroke();
  for (let i = 0; i < n; i++) { const u = (i + .5) / n, [x, y] = P(u), fl = Math.sin(t * (3 + wind * 7) + i * 1.3) * (.25 + wind * .9), dx = wind * 1.6 + fl;
    if (it.style === 'signal') { const [c1, c2] = SIGNAL[(i + (it.seed || 0)) % SIGNAL.length], s = 2.8; g.save(); g.translate(x, y); g.transform(1, 0, dx / s * .4, 1, 0, 0); g.fillStyle = c1; g.fillRect(-s / 2, 0, s, s); g.fillStyle = c2;
      if (i % 3 === 0) g.fillRect(-s / 2, s / 2, s, s / 2); else if (i % 3 === 1) g.fillRect(-s / 6, 0, s / 3, s); else { g.fillRect(-s / 2, 0, s / 2, s / 2); g.fillRect(0, s / 2, s / 2, s / 2); } g.restore(); }
    else { g.fillStyle = cols[i % cols.length]; g.beginPath(); g.moveTo(x - 1.3, y); g.lineTo(x + 1.3, y); g.lineTo(x + dx * .9, y + 3.6 - Math.abs(dx) * .3); g.closePath(); g.fill(); } } }
function pennant(g, x, y, h, t, wind, i, [c1, c2]) { // a long swallowtailed pennant in two colours on a tall pole
  ell(g, x + 1.5, y + .4, 2, .6, 'rgba(40,30,40,.18)'); g.fillStyle = '#f4efe4'; g.fillRect(x - .35, y - h, .7, h); ell(g, x, y - h, .6, .6, '#d8b04a');
  const fl = Math.sin(t * (3 + wind * 6) + i * 2) * (.4 + wind), L = 9 + wind * 2; for (const [k, c] of [[0, c1], [1, c2]]) { g.fillStyle = c; g.beginPath(); g.moveTo(x + .3, y - h + .4 + k * 1.6); g.quadraticCurveTo(x + L * .5, y - h + 1 + k * 1.6 + fl * .5, x + L + fl, y - h + 1.2 + k * 1.6 + fl * .6); g.lineTo(x + L * .8 + fl, y - h + 2 + k * .8 + fl * .5); g.lineTo(x + .3, y - h + 2 + k * 1.6); g.closePath(); g.fill(); } }
function flag(g, x, y, h, t, wind, i) { // a little flag on a pole: stripes, a blue canton with stars, waving
  ell(g, x + 1.5, y + .4, 2, .6, 'rgba(40,30,40,.18)'); g.fillStyle = '#d8d0c0'; g.fillRect(x - .35, y - h, .7, h); ell(g, x, y - h, .6, .6, '#d8b04a');
  const fw = 7, fh = 4.4, wv = .5 + wind * 1.2;
  for (let s = 0; s < 7; s++) for (let c = 0; c < 7; c++) { const xx = x + .4 + c, yy = y - h + .5 + s * fh / 7 + Math.sin(t * (3 + wind * 5) - c * .9 + i) * wv * (c / 7); g.fillStyle = s % 2 ? '#fbf8f2' : '#c8283a'; g.fillRect(xx, yy, 1.05, fh / 7 + .05); }
  for (let c = 0; c < 3; c++) { const yy = y - h + .5 + Math.sin(t * (3 + wind * 5) - c * .9 + i) * wv * (c / 7); g.fillStyle = '#1f3a62'; g.fillRect(x + .4 + c, yy, 1.05, fh * .54); g.fillStyle = '#ffffff'; if (c !== 1) g.fillRect(x + .8 + c, yy + .5, .3, .3); g.fillRect(x + .9 + c, yy + 1.5, .3, .3); } void fw; }
function fan(g, x, y, r) { // a pleated half-fan of bunting on a façade: blue at the heart, white, red at the rim
  for (const [rr, c] of [[r, '#c8283a'], [r * .72, '#fbf8f2'], [r * .42, '#1f3a62']]) { g.fillStyle = c; g.beginPath(); g.moveTo(x - rr, y); g.arc(x, y, rr, Math.PI, 0, true); g.closePath(); g.fill(); }
  g.strokeStyle = 'rgba(0,0,0,.14)'; g.lineWidth = .25; for (let k = 1; k < 8; k++) { const a = k / 8 * Math.PI; g.beginPath(); g.moveTo(x, y); g.lineTo(x - Math.cos(a) * r, y + Math.sin(a) * r); g.stroke(); }
  g.fillStyle = '#d8b04a'; ell(g, x, y + .2, .8, .5, '#d8b04a'); }
function tentDress(g, x, y, w, d, c, t, wind) { // the club's colours on a marquee: striped roof panels, a scalloped valance, pennants on its poles
  const W = w * 16, D = d * 16, top = -20 - D * .55; g.save(); g.translate(x, y);
  g.fillStyle = c; g.globalAlpha = .88; for (let i = 0; i < 10; i += 2) { const x0 = -W / 2 + W * i / 10, x1 = -W / 2 + W * (i + 1) / 10, X0 = -W / 2 + 6 + (W - 12) * i / 10, X1 = -W / 2 + 6 + (W - 12) * (i + 1) / 10; g.beginPath(); g.moveTo(x0, -20); g.lineTo(X0, top); g.lineTo(X1, top); g.lineTo(x1, -20); g.closePath(); g.fill(); }
  g.globalAlpha = 1; for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? '#fbf8f2' : c; const x0 = -W / 2 + W * i / 10; g.beginPath(); g.moveTo(x0, -20.5); g.lineTo(x0 + W / 10, -20.5); g.lineTo(x0 + W / 10, -18.5); g.quadraticCurveTo(x0 + W / 20, -15.6, x0, -18.5); g.closePath(); g.fill(); }
  for (const px of [-W / 2 + 6, W / 2 - 6]) { g.fillStyle = '#f4efe4'; g.fillRect(px - .4, top - 9, .8, 9); const fl = Math.sin(t * (3 + wind * 6) + px) * (.4 + wind); g.fillStyle = c; g.beginPath(); g.moveTo(px + .4, top - 9); g.lineTo(px + 6 + fl, top - 7.6 + fl * .3); g.lineTo(px + 3.6 + fl * .6, top - 7); g.lineTo(px + 6 + fl, top - 6.2 + fl * .3); g.lineTo(px + .4, top - 5.4); g.closePath(); g.fill(); }
  g.restore(); }
function carpet(g, x, y, w, d, t) { // a red carpet to the door, brass stanchions and a velvet rope
  g.fillStyle = 'rgba(40,10,20,.2)'; g.fillRect(x + 1, y + 1, w, d); g.fillStyle = '#a81e30'; g.fillRect(x, y, w, d); g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(x, y, w, 1.2); g.fillStyle = '#d8b04a'; g.fillRect(x, y, .6, d); g.fillRect(x + w - .6, y, .6, d); void t; }
function stanchions(g, x, y, w, d) { for (const sx of [x - 3, x + w + 3]) { for (let k = 0; k <= 2; k++) { const yy = y + d * k / 2; ell(g, sx + .8, yy + .4, 1.4, .5, 'rgba(40,30,30,.2)'); g.fillStyle = '#d8b04a'; g.fillRect(sx - .4, yy - 7, .8, 7); ell(g, sx, yy - 7.2, .8, .8, '#f2d878'); }
  g.strokeStyle = '#8a1a2a'; g.lineWidth = .7; g.beginPath(); g.moveTo(sx, y - 6.4); g.quadraticCurveTo(sx, y + d / 4 - 3.5, sx, y + d / 2 - 6.4); g.quadraticCurveTo(sx, y + d * .75 - 3.5, sx, y + d - 6.4); g.stroke(); } }
function hurricane(g, x, y, lit, t, i) { ell(g, x + .8, y + .3, 1.6, .5, 'rgba(40,30,40,.2)'); g.fillStyle = 'rgba(236,242,246,.7)'; g.beginPath(); g.ellipse(x, y - 3, 1.3, 3, 0, 0, P2); g.fill(); g.fillStyle = '#fbf6ea'; g.fillRect(x - .5, y - 2.6, 1, 2.4);
  if (lit) { const f = .85 + Math.sin(t * 9 + i) * .1; ell(g, x, y - 3.4, .3 * f, .7 * f, '#ffd070'); } g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(x - .9, y - 5, .3, 3); }
function pumpkin(g, x, y, lit, t, i) { ell(g, x + .6, y + .3, 2.6, .7, 'rgba(40,30,30,.22)'); for (const [dx, rx] of [[-1.1, 1.3], [1.1, 1.3], [0, 1.5]]) ell(g, x + dx, y - 1.6, rx, 1.6, dx ? '#d8742a' : '#e8842e'); g.fillStyle = '#5a6a2a'; g.fillRect(x - .25, y - 3.6, .5, .8);
  if (lit) { const f = .8 + Math.sin(t * 8 + i) * .15; g.fillStyle = `rgba(255,214,110,${f})`; g.beginPath(); g.moveTo(x - 1, y - 2.2); g.lineTo(x - .5, y - 1.6); g.lineTo(x - 1.2, y - 1.6); g.fill(); g.beginPath(); g.moveTo(x + 1, y - 2.2); g.lineTo(x + .5, y - 1.6); g.lineTo(x + 1.2, y - 1.6); g.fill(); g.fillRect(x - .9, y - 1.1, 1.8, .4); } }
function beams(g, x, y, t, a) { g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 2; i++) { const ang = -Math.PI / 2 + Math.sin(t * .35 + i * 2.4) * .55, L = 260; const G = g.createLinearGradient(x, y, x + Math.cos(ang) * L, y + Math.sin(ang) * L);
  G.addColorStop(0, `rgba(255,246,220,${(.22 * a).toFixed(3)})`); G.addColorStop(1, 'rgba(255,246,220,0)'); g.fillStyle = G; g.beginPath(); g.moveTo(x - 1.5, y); g.lineTo(x + Math.cos(ang - .05) * L, y + Math.sin(ang - .05) * L); g.lineTo(x + Math.cos(ang + .05) * L, y + Math.sin(ang + .05) * L); g.lineTo(x + 1.5, y); g.closePath(); g.fill(); } g.restore(); }
function dress(it, e, { items, glow, soft, inView, t, wind, night, wet }) { // (soft: glows added up small in the view's glow layer, lighter)
  const T = TS, P = p => [p[0] * T, p[1] * T, p[2] ?? it.h ?? 18], lit = night > .2 || (it.lit && night > .05);
  if (it.kind === 'bunting') { for (let i = 0; i < it.pts.length - 1; i++) { const a = P(it.pts[i]), b = P(it.pts[i + 1]); if (!inView((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.abs(a[0] - b[0]) / 2 + 60)) continue;
    items.push({ z: Math.max(a[1], b[1]) + (it.z ?? .5), drawPerson: g => bunting(g, a, b, it, t, wind) }); } return; }
  if (it.kind === 'lanterns') { if (wet) return; for (const [p0, p1] of it.strings) { const pts = lanternPoints(p0[0] * T, p0[1] * T + 14 - (it.h ?? 22), p1[0] * T, p1[1] * T + 14 - (it.h ?? 22), it.n || 10); if (!inView(pts[Math.floor(pts.length / 2)][0], pts[0][1], 160)) continue;
    items.push({ z: Math.max(p0[1], p1[1]) * T + 2, /* strung overhead (h above the ground), sorted by where it stands */ drawPerson: g => drawLanterns(g, pts, t, lit, it.colors) }); if (lit) soft.push(g => glowLanterns(g, pts, Math.min(1, night * 1.4))); } return; }
  if (it.kind === 'flags') { it.at.forEach((p, i) => { const x = p[0] * T, y = p[1] * T; if (inView(x, y)) items.push({ z: y, drawPerson: g => (it.style === 'pennant' ? pennant(g, x, y, p[2] ?? it.h ?? 16, t, wind, i, it.colors || ['#2f5a3a', '#fbf8f2']) : flag(g, x, y, p[2] ?? it.h ?? 16, t, wind, i)) }); }); return; }
  if (it.kind === 'fans') { for (const p of it.at) { const x = p[0] * T, y = p[1] * T; if (inView(x, y, 40)) items.push({ z: y + 1, drawPerson: g => fan(g, x, y - (p[2] ?? 24), p[3] ?? 5) }); } return; }
  if (it.kind === 'tent') { const x = (it.at[0] + .5) * T, y = (it.at[1] + 1) * T - 2; if (inView(x, y, 80)) items.push({ z: y + .2, drawPerson: g => tentDress(g, x, y, it.w || 4, it.d || 2, it.c || '#2f5a3a', t, wind) }); return; }
  if (it.kind === 'carpet') { const x = it.at[0] * T, y = it.at[1] * T, w = (it.w || 2) * T, d = (it.d || 2) * T; if (!inView(x, y, 60)) return;
    items.push({ z: y - 900, drawPerson: g => carpet(g, x, y, w, d, t) }); items.push({ z: y + d, drawPerson: g => stanchions(g, x, y, w, d) });
    if (it.searchlights && night > .3) glow.push(g => { beams(g, x - 30, y + 4, t, night); beams(g, x + w + 30, y + 4, t + 9, night); }); return; }
  if (it.kind === 'hurricanes' || it.kind === 'pumpkins') { it.at.forEach((p, i) => { const x = p[0] * T, y = p[1] * T; if (!inView(x, y)) return; const L2 = lit && !wet; items.push({ z: y, drawPerson: g => (it.kind === 'pumpkins' ? pumpkin : hurricane)(g, x, y, L2, t, i) });
    if (L2) soft.push(g => { const f = .85 + Math.sin(t * 7 + i * 2) * .1, G = g.createRadialGradient(x, y - 3, 0, x, y - 3, 12); G.addColorStop(0, `rgba(255,${it.kind === 'pumpkins' ? 170 : 206},110,${(.24 * f * Math.min(1, night * 1.5)).toFixed(3)})`); G.addColorStop(1, 'rgba(255,200,110,0)'); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = G; g.fillRect(x - 12, y - 15, 24, 24); g.restore(); }); }); return; }
  void e; }
