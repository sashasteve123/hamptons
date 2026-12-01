// Ambient life outdoors: the things that move without being anyone. Gulls wheeling (their shadows sliding
// over the ground) and gulls on the wet sand that lift off when someone walks up; boats under sail tacking
// up and down the water; surfers riding the break in and paddling back out; kites staked in the sand;
// cars and bicycles on the roads, which slow and stop for anyone in the way; butterflies over the gardens by
// day and fireflies over the lawns on summer nights. Driven by world.ambient (positions in tiles), so every
// world fills in its own. Drawn by the view in four layers: under (on the ground and water), items (sorted
// with everything that stands), over (in the air) and glow (after the light: lamps, headlights, fireflies).
import { TS, hash, clamp } from '../core/util.js';
import { sprite, ell, fillEll, shadow, rrect, shade } from './paint.js';
import { PROPS } from './props.js';
import { GROUND } from './ground.js';
import { buildingSize } from './buildings.js';
import { makeWildlife } from './wildlife.js';
import { WX } from './weather.js';
import { smoothPts, normals } from '../world/shapes.js'; // MAP: traffic that follows a road's curves
import { drawCar, drawBeam, CAR_LEN, CAR_WID } from './vehicles.js'; // MAP: a car seen from above at any heading (FEEL's), at the one scale every car has (DRIVE)

const T = TS;
// Inside: venues that put on a show at night (world.ambient.venues: { sceneId: { fx: 'club', near: placeId, hours } }):
// beams sweeping the dance floor from the ceiling, pools of colour chasing over it, a pulse on the beat, the odd strobe.
let _world = null;
function insideFx(sc, st, time) {
  const V = _world?.ambient?.venues?.[sc.id]; if (!V || V.fx !== 'club') return null; let h = st.hour; if (h < 6) h += 24; if (h < V.hours[0] || h > V.hours[1]) return null;
  if (!V._area) { const pl = _world.places.find(p => p.id === V.near), pts = (pl?.spots || []).map(s => Array.isArray(s) ? s : sc.spots?.[s]).filter(s => s && (!V.pose || s[2] === V.pose)); if (!pts.length) return null;
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); V._area = [Math.min(...xs) * TS, Math.min(...ys) * TS, (Math.max(...xs) + 1) * TS, (Math.max(...ys) + 1) * TS]; }
  const [x0, y0, x1, y1] = V._area, t = time / 1000, beat = t * 2, cols = V.colors || ['255,60,170', '60,200,255', '255,180,60', '170,90,255'];
  return { under() {}, items: [], over() {}, glow: g => { g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) { const ox = x0 + (x1 - x0) * (i + .5) / 4, oy = y0 - 2.5 * TS, a = Math.sin(t * (.6 + i * .17) + i * 1.7) * .9, tx = ox + Math.sin(a) * (y1 - y0) * 1.1, ty = y1 + 4, c = cols[i % cols.length];
      const G = g.createLinearGradient(ox, oy, tx, ty); G.addColorStop(0, `rgba(${c},.34)`); G.addColorStop(1, `rgba(${c},0)`); g.fillStyle = G; g.beginPath(); g.moveTo(ox - 1.5, oy); g.lineTo(tx - 16, ty); g.lineTo(tx + 16, ty); g.lineTo(ox + 1.5, oy); g.closePath(); g.fill();
      const R = g.createRadialGradient(tx, ty - 6, 0, tx, ty - 6, 18); R.addColorStop(0, `rgba(${c},.3)`); R.addColorStop(1, `rgba(${c},0)`); g.fillStyle = R; g.fillRect(tx - 18, ty - 24, 36, 36); }
    for (let i = 0; i < 6; i++) { const px = x0 + (x1 - x0) * (.5 + .45 * Math.sin(t * .7 + i * 2.1)), py = y0 + (y1 - y0) * (.5 + .45 * Math.cos(t * .53 + i * 1.3)), c = cols[(i + Math.floor(beat)) % cols.length];
      const R = g.createRadialGradient(px, py, 0, px, py, 14); R.addColorStop(0, `rgba(${c},.22)`); R.addColorStop(1, `rgba(${c},0)`); g.fillStyle = R; g.fillRect(px - 14, py - 14, 28, 28); }
    const pulse = Math.pow(Math.max(0, Math.cos(beat * Math.PI)), 8); g.fillStyle = `rgba(${cols[Math.floor(beat / 4) % cols.length]},${.07 * pulse})`; g.fillRect(x0 - 3 * TS, y0 - 3 * TS, x1 - x0 + 6 * TS, y1 - y0 + 6 * TS);
    if ((t % 4.3) < .07) { g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(x0 - 3 * TS, y0 - 3 * TS, x1 - x0 + 6 * TS, y1 - y0 + 6 * TS); }
    g.restore(); } };
}
export function makeAmbient(world) { _world = world;
  const A = world.ambient; if (!A) return null; const wild = WX.wild = makeWildlife(world); // deer, foxes, shorebirds, swans... (render/wildlife.js)
  let last = 0; const cars = [], perched = (A.perched || []).map(([x, y], i) => ({ x: x * T, y: y * T, i, up: 0, fx: 0, fy: 0 }));
  // the traffic: cars spread along each lane, a bicycle or two behind them
  // ==== MAP ==== lanes along a curving road (`path`: the road's control points): each car keeps its distance `s` along
  // the curve, on the right-hand side of it; they slow and stop for anyone ahead, as the straight lanes do
  const BIKE_K = .62, pcars = [], owned = new Set(Object.values(world.feel?.drive?.colours || {})); // (the colours of people's own convertibles)
  for (const [li, L] of (A.traffic || []).entries()) { if (!L.path) continue; const P = smoothPts(L.path, false, 6), N = normals(P, false), n = P.length / 2, cum = new Float32Array(n);
    for (let i = 1; i < n; i++) cum[i] = cum[i - 1] + Math.hypot(P[i * 2] - P[i * 2 - 2], P[i * 2 + 1] - P[i * 2 - 1]);
    const lane = { P, N, cum, len: cum[n - 1], L }, m = (L.n || 0) + (L.bikes || 0);
    for (let k = 0; k < m; k++) { const bike = k >= (L.n || 0), hs = hash(li, k, 17); pcars.push({ lane, bike, s: lane.len * ((k + hash(li, k, 3) * .5) / m), v: 0, c: bike ? ['#7fb6c8', '#e8a0b0', '#f2e8d0', '#c8283a'][k % 4] : A.cars[(li * 3 + k) % A.cars.length], hair: ['#2a1c16', '#c8a060', '#6a4028', '#1a1418', '#a8682a'][(li + k) % 5], seed: li * 10 + k,
      style: bike ? null : hs < .5 ? 'saloon' : hs < .85 || owned.has(A.cars[(li * 3 + k) % A.cars.length]) ? 'wagon' : 'convertible' }); } } // DRIVE (fixes): mostly closed cars; the odd open one (never in your car's colour, data: ambient.cars)
  const along = (ln, s, off) => { const { P, N, cum } = ln, n = cum.length; let i = 1; while (i < n - 1 && cum[i] < s) i++; const f = Math.max(0, Math.min(1, (s - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1))), x = P[i * 2 - 2] + (P[i * 2] - P[i * 2 - 2]) * f, y = P[i * 2 - 1] + (P[i * 2 + 1] - P[i * 2 - 1]) * f;
    const nx = N[i * 2 - 2] + (N[i * 2] - N[i * 2 - 2]) * f, ny = N[i * 2 - 1] + (N[i * 2 + 1] - N[i * 2 - 1]) * f; return [x + nx * off, y + ny * off, Math.atan2(P[i * 2 + 1] - P[i * 2 - 1], P[i * 2] - P[i * 2 - 2])]; }; // DRIVE: `off` to the right of the way it goes (it was the left: oncoming traffic met you head-on in your lane)
  // DRIVE (fixes): where two lanes of different roads cross (a junction), a car keeps out of the crossing while one from
  // another lane is in it, and cars arriving together take turns (your car first, then the first in the list): never a knot
  // of three or four in the middle of it. crossings: { x, y, at: Map(lane -> s along it) }
  const lanes = [...new Set(pcars.map(c => c.lane))], crossings = [];
  { const offLine = ln => { const off = ln.L.off ?? 9, n = ln.cum.length, Q = []; for (let i = 0; i < n; i++) Q.push([ln.P[i * 2] + ln.N[i * 2] * off, ln.P[i * 2 + 1] + ln.N[i * 2 + 1] * off]); return Q; };
    const Qs = lanes.map(offLine);
    for (let a = 0; a < lanes.length; a++) for (let b = a + 1; b < lanes.length; b++) { const A = Qs[a], B = Qs[b];
      for (let i = 0; i < A.length - 1; i++) { const [ax, ay] = A[i], [bx, by] = A[i + 1]; for (let j = 0; j < B.length - 1; j++) { const [cx, cy] = B[j], [dx, dy] = B[j + 1];
        if (Math.max(ax, bx) < Math.min(cx, dx) - 1 || Math.min(ax, bx) > Math.max(cx, dx) + 1 || Math.max(ay, by) < Math.min(cy, dy) - 1 || Math.min(ay, by) > Math.max(cy, dy) + 1) continue;
        const den = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx); if (Math.abs(den) < 1e-9) continue; const u = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / den, v = ((cx - ax) * (by - ay) - (cy - ay) * (bx - ax)) / den; if (u < 0 || u > 1 || v < 0 || v > 1) continue;
        const x = ax + (bx - ax) * u, y = ay + (by - ay) * u, sa = lanes[a].cum[i] + (lanes[a].cum[i + 1] - lanes[a].cum[i]) * u, sb = lanes[b].cum[j] + (lanes[b].cum[j + 1] - lanes[b].cum[j]) * v;
        const sin = Math.abs(((bx - ax) * (dy - cy) - (by - ay) * (dx - cx)) / (Math.hypot(bx - ax, by - ay) * Math.hypot(dx - cx, dy - cy) || 1)), r = Math.min(70, Math.max(26, 16 / Math.max(.2, sin) + 10)); // (a slant crossing is a long one)
        let X = crossings.find(k => Math.hypot(k.x - x, k.y - y) < 40); if (!X) { X = { x, y, at: new Map(), r }; crossings.push(X); } X.r = Math.max(X.r, r);
        if (!X.at.has(lanes[a])) X.at.set(lanes[a], sa); if (!X.at.has(lanes[b])) X.at.set(lanes[b], sb); } } } }
  // (and a T: where a lane starts or ends at another road, that's a crossing too: its end and the nearest point of the other)
  { const offPt = (ln, sv) => along(ln, sv, ln.L.off ?? 9);
    for (const a of lanes) for (const sv of [0, a.len]) { const [px, py] = offPt(a, sv);
      for (const b of lanes) { if (b === a) continue; const P1 = a.P, P2 = b.P, n1 = P1.length - 2, n2 = P2.length - 2; if (Math.hypot(P1[0] - P2[n2], P1[1] - P2[n2 + 1]) < 20 && Math.hypot(P1[n1] - P2[0], P1[n1 + 1] - P2[1]) < 20) continue; /* (its own road the other way) */ let best = null, bd = 34; for (let sb = 0; sb <= b.len; sb += 6) { const [qx, qy] = offPt(b, sb), d = Math.hypot(qx - px, qy - py); if (d < bd) { bd = d; best = sb; } } if (best == null) continue;
        const [qx, qy] = offPt(b, best); let X = crossings.find(k => Math.hypot(k.x - qx, k.y - qy) < 40); if (!X) { X = { x: (px + qx) / 2, y: (py + qy) / 2, at: new Map(), r: 34 }; crossings.push(X); } if (!X.at.has(a)) X.at.set(a, sv); if (!X.at.has(b)) X.at.set(b, best); } } }
  for (const C of pcars) for (const X of crossings) { const sx = X.at.get(C.lane); if (sx != null && Math.abs(C.s - sx) < X.r + 20) C.s = Math.max(0, sx - X.r - 40 - (C.seed % 3) * 30); } // (none starts the day stopped in the middle of a crossing)
  WX.crossings = () => crossings.map(X => ({ x: X.x, y: X.y, lanes: X.at.size, r: X.r })); // (tests)
  // ==== /MAP ====
  for (const [li, L] of (A.traffic || []).entries()) { if (L.path) continue; // MAP: curved lanes are above
    const x0 = L.x[0] * T, x1 = L.x[1] * T, n = (L.n || 1) + (L.bikes || 0);
    for (let k = 0; k < n; k++) { const bike = k >= (L.n || 1); cars.push({ lane: L, li, bike, x: x0 + (x1 - x0) * ((k + hash(li, k, 3) * .5) / n), v: 0, c: bike ? ['#7fb6c8', '#e8a0b0', '#f2e8d0'][k % 3] : A.cars[(li * 3 + k) % A.cars.length], hair: ['#2a1c16', '#c8a060', '#6a4028', '#1a1418', '#a8682a'][(li + k) % 5], seed: li * 10 + k }); }
  }
  // ==== FEEL ==== where the traffic is, so a car you drive (sim/feel.js) can brake behind it
  WX.cars = () => cars.filter(c => !c.bike).map(c => ({ x: c.x, y: (c.lane.y + 1) * T - 3, d: c.lane.dir }));
  // DRIVE: every vehicle on the curving roads (where, which way, how big), so the car you drive brakes for them
  WX.vehicles = () => pcars.filter(c => !c.parked && !c.held && c.x != null && (c.fade ?? 1) > .5).map(c => ({ id: pcars.indexOf(c), x: c.x, y: c.y, h: c.h, v: c.v, len: c.bike ? 14 : CAR_LEN, wid: c.bike ? 5 : CAR_WID, bike: c.bike, wait: c.waitT || 0, pass: !!c.pass, yieldMe: !!c.yieldMe, why: c.why, fade: c.fade ?? 1 }));
  // ==== /FEEL ====
  const spr = new Map(); // car sprites, by colour and direction
  const carSprite = (c, face, hair, bike) => { const key = c + face + hair + bike; let s = spr.get(key); if (s) return s;
    s = bike ? sprite(26, 34, g => { g.translate(13, 30); if (face === 'left') g.scale(-1, 1); shadow(g, 0, 1, 9, 2, .25); PROPS.bicycle.draw(g, { c }); rider(g, hair, true); }, -13, -30)
      : sprite(60, 34, g => { g.translate(30, 30); if (face === 'left') g.scale(-1, 1); PROPS.car.draw(g, { c, face: 'right' }); rider(g, hair, false); }, -30, -30);
    spr.set(key, s); return s; };
  // nothing small flutters over a roof: the footprint of every building (and its roof above it)
  const roofs = sc => sc._roofs || (sc._roofs = sc.objects.filter(o => o.kind === 'building' && o.b).map(o => [o.x - 6, o.y - (o.b.d || 4) * T - 100, o.x + o.b.w * T + 6, o.y + 6]));
  const open = (sc, x, y) => !roofs(sc).some(([a, b, c, d]) => x > a && x < c && y > b && y < d);
  const water = (sc, x, y) => { const tx = Math.floor(x / T), ty = Math.floor(y / T); return !!GROUND[sc.ground[ty]?.[tx]]?.water; };

  return {
    frame(sc, st, time, people, cx, cy, VW, VH) {
      if (sc.id !== A.scene) return insideFx(sc, st, time);
      const dt = clamp((time - (last || time)) / 1000, 0, .1); last = time;
      const t = time / 1000, night = clamp(st.darkness / .55, 0, 1), day = 1 - night, se = st.season, wet = ['rain', 'snow', 'storm'].includes(st.weather), wx = st.wx || WX.now, gale = wx.wind > .7;
      const summer = se === 'summer' || se === 'spring', inView = (x, y, m = 80) => x > cx - m && x < cx + VW + m && y > cy - m && y < cy + VH + m * 1.5;
      const under = [], items = [], over = [], glow = [], shade = [], refl = []; // WATER: refl, what floats and is mirrored in the water (render/water.js)
      // ---- cloud shadows: big soft patches drifting over everything on a fair day ----
      if (day > .3 && ['clear', 'heat', 'wind'].includes(st.weather)) { const W = sc.w * T, H = sc.h * T, cs = 1 + wx.wind * 2.5; // they race over on a windy day
        for (let k = 0; k < 9; k++) { const span = W + 900, x = ((hash(k, 1, 91) * span + t * (9 + hash(k, 2, 91) * 5) * cs) % span) - 450, y = hash(k, 3, 91) * H, r = 130 + hash(k, 4, 91) * 160;
          if (x + r * 1.6 < cx || x - r * 1.6 > cx + VW || y + r < cy || y - r > cy + VH) continue;
          for (let j = 0; j < 4; j++) { const ox = (hash(k, 10 + j, 91) - .5) * r * 1.3, oy = (hash(k, 20 + j, 91) - .5) * r * .5, rr = r * (.55 + hash(k, 30 + j, 91) * .4); // SMOOTH: as blobs, for the view to lay down (small, when there are several)
            if (x + ox + rr > cx && x + ox - rr < cx + VW && y + oy + rr > cy && y + oy - rr < cy + VH) shade.push([x + ox, y + oy, rr, `rgba(40,48,80,${.075 * day})`, 'rgba(40,48,80,0)']); } } }
      // ---- dappled sun in the shade of the trees: flecks of light that move as the leaves do ----
      if (day > .5 && se !== 'winter' && ['clear', 'heat', 'wind'].includes(st.weather)) { const trees = sc._trees || (sc._trees = sc.objects.filter(o => o.t === 'tree'));
        for (const o of trees) { if (!inView(o.x, o.y, 40)) continue; const s = o.p?.scale || 1, rx = 34 * s, ry = 12 * s, ox = o.x + rx * .3, oy = o.y + 1;
          items.push({ z: o.y + .1, drawPerson: g => { g.save(); g.globalCompositeOperation = 'screen'; for (let i = 0; i < 9; i++) { const a = Math.max(0, Math.sin(t * (1.1 + hash(i, o.x | 0, 5)) + i * 2.1)); if (a < .2) continue;
            const fx = ox + (hash(i, o.x | 0, 6) - .5) * rx * 1.6 + Math.sin(t * .8 + i) * 1.2, fy = oy + (hash(i, o.y | 0, 7) - .5) * ry * 1.4; g.fillStyle = `rgba(255,236,180,${.22 * a * day})`; g.beginPath(); g.ellipse(fx, fy, 1.6 + hash(i, 3, 8) * 1.8, .8 + hash(i, 4, 8), 0, 0, 7); g.fill(); } g.restore(); } }); } }
      // ---- gulls in the air ----
      if (day > .25 && wx.storm < .5) for (const [gi, G] of (A.gulls || []).entries()) { const [ax, ay, aw, ah] = G.area.map(v => v * T);
        for (let k = 0; k < G.n; k++) { const s = gi * 31 + k, r = 30 + hash(s, 1) * 70, w = (hash(s, 2) > .5 ? 1 : -1) * (.16 + hash(s, 3) * .14), drift = t * (4 + hash(s, 4) * 6);
          const hx = ax + ((hash(s, 5) * aw + drift) % aw), hy = ay + hash(s, 6) * ah, a = t * w + hash(s, 7) * 6.28, x = hx + Math.cos(a) * r, y = hy + Math.sin(a) * r * .55, alt = 46 + hash(s, 8) * 40 + Math.sin(t * .4 + s) * 8;
          if (!inView(x, y - alt, 60)) continue; const flap = Math.sin(t * 7 + s) > .4 ? Math.sin(t * 9 + s) : .25, dir = Math.cos(a) * -w > 0 ? 1 : -1;
          under.push(g => { g.save(); g.globalAlpha = .06 * day; fillEll(g, x + 6, y + 2, 3.4, 1, '#2a2030'); g.restore(); });
          over.push(g => gull(g, x, y - alt, flap, dir, 1)); } }
      // ---- gulls on the sand: they lift off when someone comes close and settle again later ----
      for (const P of perched) { const near = people.some(p => Math.abs(p.x - P.x) < 34 && Math.abs(p.y - P.y) < 22);
        if (near && P.up <= 0) { P.up = 9 + hash(P.i, 3) * 6; P.fx = (hash(P.i, 4) - .5) * 2; }
        if (P.up > 0) { P.up -= dt; const f = P.up, k = Math.min(1, (15 - f) / 1.2) * Math.min(1, f / 1.5), x = P.x + P.fx * (15 - f) * 14, y = P.y - (15 - f) * 3, alt = k * 60;
          if (inView(x, y - alt) && k > .02) { under.push(g => { g.save(); g.globalAlpha = .12; fillEll(g, x + 4, y + 2, 5, 1.4, '#2a2030'); g.restore(); }); over.push(g => gull(g, x, y - alt, Math.sin(t * 12 + P.i), P.fx > 0 ? 1 : -1, 1)); }
          continue; }
        if (!inView(P.x, P.y) || night > .8) continue; const peck = Math.sin(t * 1.3 + P.i * 2) > .85;
        items.push({ z: P.y, drawPerson: g => standingGull(g, P.x, P.y, peck, P.i % 2 ? 1 : -1) }); }
      // ---- boats under sail (by day; at night they're at their moorings) ----
      for (const [bi, B] of (A.sails || []).entries()) { if (night > .7 || (se === 'winter' && B.y > 50)) continue;
        const x0 = B.x[0] * T, x1 = B.x[1] * T, span = x1 - x0, per = span / (B.speed || 7), ph = ((t + hash(bi, 9) * per * 2) % (per * 2)) / per, dir = ph < 1 ? 1 : -1, x = x0 + span * (ph < 1 ? ph : 2 - ph), y = B.y * T + Math.sin(t * .9 + bi) * 1.2;
        if (!inView(x, y, 120) || !water(sc, x, y + 2)) continue;
        if (wx.storm > .4 || (wx.rain > .5 && B.kind !== 'yacht')) continue; // everyone's run for harbour
        under.push(g => wake(g, x, y, dir, B.kind === 'yacht' ? 1.6 : 1, t)); under.push(g => (B.kind === 'yacht' ? yacht : sailboat)(g, x, y, dir, B, t, wx.wind)); refl.push({ x, y, draw: g => (B.kind === 'yacht' ? yacht : sailboat)(g, x, y, dir, B, t, wx.wind) }); }
      // ---- surfers: ride in on the break, paddle back out ----
      if (A.surf && day > .4 && !wet && (A.surf.seasons || []).includes(se)) for (let k = 0; k < A.surf.n; k++) {
        const per = 14 + hash(k, 2) * 6, ph = ((t + hash(k, 3) * per) % per) / per, x = (A.surf.x[0] + (A.surf.x[1] - A.surf.x[0]) * ((k + .5) / A.surf.n + (hash(k, 4) - .5) * .1)) * T + Math.sin(t * .2 + k) * 20;
        let y = 0, ride = ph < .32; // find the shore below x: the first water tile walking down from the sand
        let sy = 90; while (sy < 115 && !water(sc, x, sy * T)) sy++; const shore = sy * T;
        y = ride ? shore + 70 - ph / .32 * 58 : shore + 12 + (ph - .32) / .68 * 58;
        if (!inView(x, y) || !water(sc, x, y)) continue; under.push(g => surfer(g, x, y, ride, k, t)); }
      // ---- kites staked in the sand ----
      if (day > .3 && !wet && se !== 'winter' && wx.fog < .4) for (const [ki, [kx, ky, c1, c2]] of (A.kites || []).entries()) { const sx = kx * T, sy = ky * T, x = sx + 30 + Math.sin(t * .7 + ki) * 10, y = sy - 92 + Math.sin(t * 1.1 + ki * 2) * 6;
        if (!inView(sx, sy, 140)) continue; items.push({ z: sy, drawPerson: g => { g.fillStyle = '#8a7058'; g.fillRect(sx - .6, sy - 4, 1.2, 4); fillEll(g, sx, sy, 2.2, .8, 'rgba(60,40,30,.25)'); } });
        over.push(g => kite(g, sx, sy - 3, x + wx.wind * 26, y + (wx.wind < .1 ? 40 : 0), c1, c2, t * (1 + wx.wind), ki)); }
      // ---- traffic ----
      const quiet = night > .6 ? .5 : 1;
      for (const C of cars) { const L = C.lane, x0 = L.x[0] * T, x1 = L.x[1] * T, y = (L.y + 1) * T - 3, d = L.dir, want = (C.bike ? 16 : L.speed) * (C.seed % 3 === 2 && quiet < 1 ? 0 : 1);
        // stop for anyone in the road ahead, and keep a distance behind whoever is in front
        const ahead = (x, gap) => (x - C.x) * d > 0 && (x - C.x) * d < gap; let stop = people.some(p => Math.abs(p.y - y + 4) < 15 && ahead(p.x, C.bike ? 30 : 52)) || (wild?.obstacles || []).some(p => Math.abs(p.y - y + 4) < 18 && ahead(p.x, C.bike ? 40 : 70));
        if (!stop) stop = cars.some(o => o !== C && o.lane === L && ahead(o.x, C.bike || o.bike ? 34 : 64));
        C.v += ((stop ? 0 : want) - C.v) * Math.min(1, dt * (stop ? 5 : 1.2)); C.x += C.v * d * dt;
        if (C.x > x1 + 40) C.x = x0 - 40; if (C.x < x0 - 40) C.x = x1 + 40;
        if (want === 0 || !inView(C.x, y, 70)) continue; const fade = clamp(Math.min(C.x - x0 + 40, x1 + 40 - C.x) / 40, 0, 1);
        const sp = carSprite(C.c, d > 0 ? 'right' : 'left', C.hair, C.bike), bob = C.bike ? 0 : Math.sin(t * 13 + C.seed) * .15 * (C.v / 40);
        items.push({ z: y, drawPerson: g => { g.save(); g.globalAlpha = fade; g.drawImage(sp.c, C.x + sp.ox, y + sp.oy + bob, sp.w, sp.h); g.restore(); } });
        if (!C.bike && night > .2) glow.push(g => headlights(g, C.x, y, d, night * fade)); }
      // ==== MAP ==== cars and bicycles along the curving roads
      // DRIVE: each keeps its lane (cars a little right of the middle, bicycles by the verge), keeps its distance from
      // whatever is ahead in its path (a car, a bicycle, your car, someone in the road), and passes a slow or stopped one
      // when the other side is clear; one held up a long while goes on past (never stuck nose to tail)
      const veh = pcars.filter(c => !c.parked && !c.held && c.x != null).map(c => ({ c, x: c.x, y: c.y, h: c.h, v: c.v, len: c.bike ? 14 : CAR_LEN, wid: c.bike ? 5 : CAR_WID, bike: c.bike }));
      if (WX.me) veh.push({ c: null, me: true, x: WX.me.x, y: WX.me.y, h: WX.me.h, v: Math.abs(WX.me.v), len: WX.me.len, wid: WX.me.wid });
      const onRoad = WX.onRoad || (() => true);
      for (const C of pcars) { if (C.held) { const [sx, sy] = along(C.lane, 0, C.bike ? (C.lane.L.bikeOff ?? 13.5) : (C.lane.L.off ?? 9)); if (veh.some(o => o.c !== C && Math.hypot(o.x - sx, o.y - sy) < CAR_LEN + 10)) continue; C.held = false; C.s = 0; C.x = sx; C.y = sy; }
        const ci = pcars.indexOf(C), ln = C.lane, parked = C.seed % 3 === 2 && quiet < 1, want = parked ? 0 : (C.bike ? 15 : ln.L.speed), base = C.bike ? (ln.L.bikeOff ?? 13.5) : (ln.L.off ?? 9);
        C.parked = parked; if (C.off == null) C.off = base; const len = C.bike ? 14 : CAR_LEN, wid = C.bike ? 5 : CAR_WID;
        let [x, y] = along(ln, C.s, C.off); const [ax0, ay0] = along(ln, C.s - 12, C.off), [ax1, ay1] = along(ln, C.s + 12, C.off), ht = Math.atan2(ay1 - ay0, ax1 - ax0), dh = a => Math.atan2(Math.sin(a), Math.cos(a)); // DRIVE (fixes): its heading off the lane either side, eased (smooth round a bend, parallel in its lane: no yaw at a kink)
        if (C.hs == null || Math.abs(dh(ht - C.hs)) > 1.4) C.hs = ht; else { const k = (.15 + Math.min(1, Math.abs(C.v) / 25)) * 1.6 * dt; C.hs += clamp(dh(ht - C.hs), -k, k); } // (a car standing still doesn't swing round)
        { // DRIVE (fixes 2): on the road as it is drawn: where the lane's line (its own smoothing) strays toward the verge, the
          // vehicle keeps in from the edge (a cyclist by a drive's mouth was riding across the grass)
          const R0 = WX.room, need = C.bike ? 3.5 : (CAR_WID / 2 + .5), cap = C.bike ? 7.5 : 4.5, rx = -Math.sin(C.hs ?? ht), ry = Math.cos(C.hs ?? ht); let k = 0; // (only ever within its own lane: never pushed toward the oncoming one)
          if (R0 && C.bike && C.off > 0 && R0(x, y) < need) { for (k = 1.5; k <= cap && R0(x - rx * k, y - ry * k) < need; k += 1.5); k = Math.min(k, cap, Math.max(0, C.off - 3)); }
          C.adj = (C.adj || 0) + clamp(k - (C.adj || 0), -12 * dt, 12 * dt); x -= rx * C.adj; y -= ry * C.adj; }
        const h = C.hs, fx = Math.cos(h), fy = Math.sin(h), rel = (px, py) => { const dx = px - x, dy = py - y; return [dx * fx + dy * fy, -dx * fy + dy * fx]; }; // [ahead, to the right]
        let free = 1e9, blk = null, sq = 0; // sq: an oncoming car close by: keep over a little
        let blkP = null; // someone standing in the road ahead
        if (!parked) { for (const p of people) { if (p.aboard || (C.pass && C.pass.person === p) || !onRoad(p.x, p.y - 3)) continue; const [a, l] = rel(p.x, p.y - 3); if (a > 0 && a < len / 2 + 44 && Math.abs(l) < wid / 2 + 6) { const g = a - len / 2 - 5; if (g < free) { free = g; blk = null; blkP = { p, a, l }; } } }
          for (const p of wild?.obstacles || []) { const [a, l] = rel(p.x, p.y); if (a > 0 && a < len / 2 + 60 && Math.abs(l) < wid / 2 + 8) free = Math.min(free, a - len / 2 - 10); }
          const swung = C.pass && Math.abs(C.off - C.passOff) < 2; // (out round it first, then by)
          for (const o of veh) { if (o.c === C || (swung && ((o.c && o.c === C.pass) || (o.me && C.pass === 'me')))) continue; const [a, l] = rel(o.x, o.y), opp = Math.cos(o.h) * fx + Math.sin(o.h) * fy < -.5; if (opp && a > -20 && a < 130 && l < 0) sq = Math.max(sq, Math.min(6, (wid + o.wid) / 2 + 3 + l)); const ext = Math.abs(o.len / 2 * Math.sin(o.h - h)) + Math.abs(o.wid / 2 * Math.cos(o.h - h)); if (a <= 0 || a > 170 + (opp ? o.v * 1.5 : 0) || Math.abs(l) > wid / 2 + ext + (opp ? 1.5 : 1)) continue; /* (its width across your way: a car at a slant is wider) */ if (o.c && (o.c.why === 'car:' + ci || o.c.why === 'junction:' + ci) && !boxHit(x + fx * 6, y + fy * 6, h, len + 2, wid + 1, o.x, o.y, o.h, o.len, o.wid)) { free = Math.min(free, 5); continue; } // (each waiting on the other at a slant: the one that can edge on without touching creeps by) // DRIVE (fixes): two side by side, each waiting on the other (lanes that meet at a slant): the one further on goes
          const g = a - (len + o.len) / 2 - (C.bike || o.bike ? 4 : 7); if (g < free) { free = g; blk = o; } } }
        // a crossing (a junction, a car turning in, yours): if the road just ahead would run it into another vehicle it waits;
        // two that would meet: the one first in the list goes (yours always has the way); a tangle held a long while unknots
        C.yieldMe = false; let junc = null;
        if (!parked) { const knot = C.unknot > t, pr = knot ? 2 : 10 + C.v * .9, ci = pcars.indexOf(C); // (a tangle: it creeps on, but never into anyone)
          for (const o of veh) { if (o.c === C || (o.c && o.c === C.pass) || (o.me && C.pass === 'me') || Math.abs(o.x - x) > 90 || Math.abs(o.y - y) > 90) continue; const [a] = rel(o.x, o.y); if (a < -len / 2) continue;
            if (!boxHit(x + fx * pr / 2, y + fy * pr / 2, h, len + pr, wid + 2, o.x, o.y, o.h, o.len, o.wid)) continue;
            let yieldIt = true; if (!o.me) { /* (in a tangle too: the first in the list goes, never everyone waiting) */ const opr = 10 + o.v * .9; if (boxHit(o.x + Math.cos(o.h) * opr / 2, o.y + Math.sin(o.h) * opr / 2, o.h, o.len + opr, o.wid + 2, x, y, h, len, wid)) yieldIt = pcars.indexOf(o.c) < ci; if (o.c.why === 'car:' + ci) yieldIt = false; } /* DRIVE (fixes): never give way to one queued behind you (it can't go till you do: a knot) */
            if (yieldIt) { if (o.me) C.yieldMe = true; junc = o; free = Math.min(free, 0); } } }
        C.xme = false; if (!parked) for (const X of crossings) { /* (bicycles too) */ const sx = X.at.get(ln); if (sx == null) continue; const XR = X.r, toX = sx - C.s; if (toX < -XR || toX > XR + 70) continue; // (passing through it, or past)
          if (Math.hypot(x - X.x, y - X.y) < XR || toX < XR * .6) continue; // (in it already: carry on through)
          let wait = !!(blk?.c && blk.c.lane === ln && blk.v < 5 && Math.hypot(blk.x - X.x, blk.y - X.y) < XR + len + 8); // (don't block the box: no room on the far side of it, wait short of it)
          for (const o of veh) { if (o.c === C || (o.bike && !C.bike)) continue; const d = Math.hypot(o.x - X.x, o.y - X.y); if (d > XR + 70) continue; const oln = o.c?.lane, os = oln ? X.at.get(oln) : null;
            if (oln === ln) continue; // (one of your own lane: the following distance minds it)
            if (d < XR) { wait = true; break; } // someone of another lane is in it
            if (o.me) { const ah = (X.x - o.x) * Math.cos(o.h) + (X.y - o.y) * Math.sin(o.h), [ma, ml] = rel(o.x, o.y), behind = ma < 0 && Math.abs(ml) < 14 && Math.cos(o.h - h) > .6; if (!behind && ah > 0 && d < XR + 45) { wait = true; C.xme = true; break; } continue; } // (unless it's behind you, the same way) // (your car coming up to it: yours first)
            if (os != null && os - o.c.s > 0 && os - o.c.s < toX - 4) { wait = true; break; } // (one nearer it than you: its turn)
            if (os != null && os - o.c.s > 0 && Math.abs((os - o.c.s) - toX) <= 4 && pcars.indexOf(o.c) < ci) { wait = true; break; } } // (neck and neck: the first in the list)
          if (wait) free = Math.min(free, Math.max(0, toX - XR - len / 2)); }
        if (!parked && !(C.backUp > t)) { const [nx, ny] = along(ln, C.s + 4, C.off); if (veh.some(o => o.c !== C && Math.abs(o.x - x) < 60 && Math.abs(o.y - y) < 60 && boxHit(nx, ny, ht, len, wid + .5, o.x, o.y, o.h, o.len, o.wid) && (!boxHit(x, y, h, len, wid, o.x, o.y, o.h, o.len, o.wid) || Math.hypot(nx - o.x, ny - o.y) < Math.hypot(x - o.x, y - o.y)))) { free = Math.min(free, 0); C.v = Math.min(C.v, 0); } } // (or closer to one it's already touching: it stops dead) // (its next step, turning as the lane turns, would touch someone: it holds)
        if (junc && C.waitT > 9) C.unknot = t + 2.5;
        C.why = C.xme && free < 1e8 && !junc && !blk && !blkP ? 'crossing:you' : junc ? 'junction:' + (junc.me ? 'you' : pcars.indexOf(junc.c)) : blkP ? 'someone' : blk ? (blk.me ? 'you' : 'car:' + pcars.indexOf(blk.c)) : free < 1e8 ? 'other' : ''; // (tests)
        // pass a bicycle or a stopped car, the other side clear for a good way
        // DRIVE (fixes): never on a bridge or into a lane too narrow (WX.noPass, sim/drive.js); round your car only when you've
        // stood a good while (a car stopped at the kerb to let you out moves on in a moment: it waits); the oncoming lane clear
        // for as far as the two would close while it's out there
        const passLane = (lo, far) => { for (let d = -len / 2; d <= far; d += 8) { const px = x + fx * d - fy * lo, py = y + fy * d + fx * lo; if (WX.noPass?.(px, py, wid)) return false; } return true; };
        const oppClear = (lo, far) => !veh.some(o => o !== blk && o.c !== C && !(o.c && o.c === C.pass) && !(o.me && C.pass === 'me') && (() => { const [a, l] = rel(o.x, o.y), opp = Math.cos(o.h) * fx + Math.sin(o.h) * fy < -.5; return a > -CAR_LEN && a < far + (opp ? o.v * 4 : 0) && l < Math.max(base, lo + wid) && l > lo - wid - o.wid; })());
        if (!C.bike && !C.pass && !junc && blk && free < 26 && blk.bike && C.waitT > .5) { /* DRIVE (fixes 2): only ever round a bicycle (a stopped car, or yours: it waits; someone in the road steps aside, sim/drive.js); never stuck nose to nose in the other lane */ const lo = blk.bike ? base - 9.5 : -base, clearL = oppClear(lo, 280) && passLane(lo, 160) && !people.some(p => { const [a, l] = rel(p.x, p.y - 3); return a > 0 && a < 120 && l < base && l > lo - wid && onRoad(p.x, p.y - 3); });
          if (clearL) { C.pass = blk.me ? 'me' : blk.c; C.passOff = lo; C.passT = t; } }
        // out on the other side and something coming: back in behind (unless already alongside: then on past, briskly)
        if (C.pass) { const Pv = C.pass === 'me' ? WX.me : C.pass; const [pa] = Pv ? rel(Pv.x, Pv.y) : [-99]; if (pa > (len + (C.pass.person ? 4 : Pv?.len || CAR_LEN)) / 2 + 4 && (!oppClear(C.passOff, 120) || (C.pass === 'me' && Math.abs(WX.me?.v || 0) > 4))) { C.pass = null; } } // (or your car moves off: back in behind it)
        // (DRIVE fixes 2: no more swinging out round someone in the road: they step aside for the traffic, sim/drive.js)
        if (C.pass === 'me' && !WX.me) C.pass = null; const P = C.pass === 'me' ? WX.me : C.pass;
        if (P) { const [a] = rel(P.x, P.y); if (a < -(len + (P.bike ? 14 : CAR_LEN)) / 2 - 10 || P.parked) C.pass = null; }
        const tOff = C.pass ? C.passOff : base + (sq > 0 && !C.bike ? sq : 0); { const k = (1.5 + Math.abs(C.v) * .35) * dt; C.off += clamp(tOff - C.off, -k, k); } // (nor slide sideways: it steers over as it goes)
        const target = Math.min(want, free < 1e8 ? Math.sqrt(2 * 90 * Math.max(0, free)) : want);
        if (C.backUp > t && veh.some(o => o.c !== C && Math.abs(o.x - x) < 80 && Math.abs(o.y - y) < 80 && rel(o.x, o.y)[0] < 2 && boxHit(x - fx * 3, y - fy * 3, h, len + 4, wid + 1, o.x, o.y, o.h, o.len, o.wid))) C.backUp = 0; // (someone come up behind: stop backing)
        if (C.backUp > t) { C.v = -9; C.waitT = 0; } else { if (C.v < 0) C.v = 0; C.v += (target - C.v) * Math.min(1, dt * (target < C.v ? 5 : 1.2)); C.waitT = want > 0 && C.v < 3 ? (C.waitT || 0) + dt : 0; }
        if (C.waitT > 12 && !inView(x, y, 120)) { C.s += Math.max(0, free) + len + 60; C.waitT = 0; C.pass = null; } // held up far too long, out of sight: on past it
        C.s = Math.max(0, C.s + C.v * dt); if (C.s > ln.len) { C.s -= ln.len; C.held = true; C.v = 0; } // round again from the start (faded out at the end), once the start is clear
        // DRIVE (fixes): a knot that won't untie (each waiting on the other), or face to face with your car: out of sight, the later one
        // turns off and comes round again; in sight, never (they creep it undone: C.unknot)
        const knotWith = (junc?.c || blk?.c), mutual = knotWith && (knotWith.why === 'car:' + ci || knotWith.why === 'junction:' + ci);
        // back up a length (the way clear behind); if one is queued right behind, waiting on this one, that one backs up first
        // (two deep: the one behind that too), so the knot comes undone from the back
        const backOff = () => { if (canBack()) { C.backUp = t + 1.6; C.waitT = 0; return; } let cur = { c: C, x, y, h }, idx = ci;
          for (let depth = 0; depth < 3; depth++) { const b = veh.find(o => o.c && o.c !== cur.c && ((o.x - cur.x) * Math.cos(cur.h) + (o.y - cur.y) * Math.sin(cur.h)) < 0 && Math.hypot(o.x - cur.x, o.y - cur.y) < 60 && (o.c.why === 'car:' + idx || o.c.why === 'junction:' + idx)); if (!b || b.c.backUp > t) return;
            const bx = b.x - Math.cos(b.h) * 9, by = b.y - Math.sin(b.h) * 9; if (!veh.some(o => o !== b && o.c !== cur.c && Math.abs(o.x - b.x) < 80 && Math.abs(o.y - b.y) < 80 && boxHit(bx, by, b.h, b.len + 18, b.wid + 2, o.x, o.y, o.h, o.len, o.wid) && ((o.x - b.x) * Math.cos(b.h) + (o.y - b.y) * Math.sin(b.h)) < 2)) { b.c.backUp = t + 1.6; return; }
            cur = { c: b.c, x: b.x, y: b.y, h: b.h }; idx = pcars.indexOf(b.c); } };
        const canBack = () => !veh.some(o => o.c !== C && Math.abs(o.x - x) < 80 && Math.abs(o.y - y) < 80 && rel(o.x, o.y)[0] < 2 && boxHit(x - fx * 9, y - fy * 9, h, len + 18, wid + 2, o.x, o.y, o.h, o.len, o.wid)); // (the whole of the way back clear)
        if (!C.gone && mutual && C.waitT > 5) { const later = ci > pcars.indexOf(knotWith); if (later && C.waitT > 8 && !inView(x, y, 140)) C.gone = true; // (out of sight: the later one turns off and comes round again)
          else if (!(C.backUp > t) && (later || C.waitT > 7)) backOff(); } // (in sight: one with room behind backs up a length, out of the other's way, and the other goes)
        if (!C.gone && C.waitT > 4 && (blk?.me || junc?.me || C.xme) && WX.me && WX.me.wait === ci && Math.abs(WX.me.v) < 2) { if (!inView(x, y, 140)) C.gone = true; else if (!(C.backUp > t)) backOff(); } // (face to face with your car, each waiting on the other: it backs up out of your way; out of sight it turns off)
        const atEnd = ln.len - C.s < 60; if (!C.gone && atEnd && C.waitT > 1.5) { C.gone = true; C.endGone = true; } // (held up in the last stretch of its lane, where it fades out anyway: it goes now)
        if (C.gone && !C.endGone && inView(x, y, 100)) { C.gone = false; C.goneA = 1; } if (C.gone) { C.goneA = (C.goneA ?? 1) - dt / 1.2; if (C.goneA <= 0) { C.gone = false; C.endGone = false; C.goneA = 1; C.held = true; C.s = 0; C.v = 0; C.pass = null; C.waitT = 0; } }
        { // DRIVE (fixes 3): never inside another vehicle, however long the frame was (a dropped frame, a step too far): where it
          // would stand touching one, it is set back (or on) along its own lane to the nearest clear spot, so two can never stand locked together
          const hits = (px, py) => pcars.some(o => o !== C && !o.parked && !o.held && o.x != null && Math.abs(o.x - px) < 40 && Math.abs(o.y - py) < 40 && boxHit(px, py, h, len, wid, o.x, o.y, o.h, o.bike ? 14 : CAR_LEN, o.bike ? 5 : CAR_WID) && !(C.pass && o === C.pass) && !(o.pass && o.pass === C))
            || (!!WX.me && Math.abs(WX.me.x - px) < 40 && Math.abs(WX.me.y - py) < 40 && boxHit(px, py, h, len, wid, WX.me.x, WX.me.y, WX.me.h, WX.me.len + 1, WX.me.wid + 1));
          if (!parked && hits(x, y)) {
            for (let m = 1.5; m <= 36; m += 1.5) { let done = false; for (const d of [-m, m]) { const s2 = C.s + d; if (s2 < 0 || s2 > ln.len) continue; let [px, py] = along(ln, s2, C.off); px -= -Math.sin(C.hs ?? ht) * (C.adj || 0); py -= Math.cos(C.hs ?? ht) * (C.adj || 0);
                if (!hits(px, py)) { C.s = s2; x = px; y = py; C.v = Math.min(C.v, d < 0 ? 0 : C.v); WX.seps = (WX.seps || 0) + 1; done = true; break; } } if (done) break; } } }
        C.x = x; C.y = y; C.h = h; C.fade = clamp(Math.min(C.s, ln.len - C.s) / 50, 0, 1) * (C.goneA ?? 1);
        if (want === 0 || !inView(x, y, 70)) continue; const fade = C.fade; if (fade <= 0) continue;
        if (C.bike) { const sp = carSprite(C.c, fx >= 0 ? 'right' : 'left', C.hair, true), k = BIKE_K; if (night > .2) glow.push(g => drawBeam(g, { head: [x + fx * 6, y + fy * 6 - 5 * k], front: [fx, fy] }, night * fade * .5, 34, 9, true)); items.push({ z: y, drawPerson: g => { g.save(); g.globalAlpha = fade; g.drawImage(sp.c, x + sp.ox * k, y + sp.oy * k, sp.w * k, sp.h * k); g.restore(); } }); continue; } // DRIVE (fixes 2): at the cars' scale (a full-size rider towered over the side of a passing car)
        const car = { x, y, h, color: C.c, v: C.v, style: C.style, night: night > .2, brake: C.v > 1 && target < C.v - 3 || C.v < 1, top: wet ? 1 : 0, wipers: wet && C.v > 2, signal: C.pass || Math.abs(C.off - tOff) > 2 ? (tOff < C.off ? -1 : 1) : 0, crew: C.style === 'convertible' ? [{ p: null, fx: -6, fy: -4.6 }] : [] };
        items.push({ z: y + 6, drawPerson: g => { g.save(); g.globalAlpha = fade; C._lamps = drawCar(g, car, t, (pp, bx, by) => { fillEll(g, bx, by - 3, 2.8, 3.2, '#e8c0a0'); fillEll(g, bx - .4, by - 4.4, 3, 2.2, C.hair); }); g.restore(); } });
        if (night > .2) glow.push(g => drawBeam(g, C._lamps, night * fade)); } // DRIVE (fixes 2): a beam from its own lamps, the way it goes (the old glow was sized for a side view and lit sideways on a north-south road)
      // ==== /MAP ====
      // ---- butterflies by day, fireflies on summer nights ----
      if (summer && day > .5 && !wet && !gale && wx.fog < .5) for (const [ai, [ax, ay, aw, ah]] of (A.gardens || []).entries()) { const n = Math.round(aw * ah / 60) + 1;
        for (let k = 0; k < n; k++) { const s = ai * 50 + k, x = (ax + hash(s, 1) * aw) * T + Math.sin(t * .5 + s) * 24 + Math.sin(t * 1.7 + s * 3) * 6, y = (ay + hash(s, 2) * ah) * T + Math.cos(t * .4 + s) * 14;
          if (inView(x, y, 20) && open(sc, x, y)) over.push(g => butterfly(g, x, y - 10 - Math.sin(t * 2 + s) * 3, t, s)); } }
      if (se === 'summer' && night > .45 && !wet) for (const [ai, [ax, ay, aw, ah]] of (A.fireflies || []).entries()) { const n = Math.round(aw * ah / 22) + 2;
        for (let k = 0; k < n; k++) { const s = ai * 70 + k, x = (ax + hash(s, 1) * aw) * T + Math.sin(t * .3 + s) * 16, y = (ay + hash(s, 2) * ah) * T + Math.cos(t * .27 + s) * 12 - 8, on = Math.max(0, Math.sin(t * (1 + hash(s, 3)) + s * 5));
          if (on > .2 && inView(x, y, 20) && open(sc, x, y)) glow.push(g => firefly(g, x, y, on * night)); } }
      // ---- fireworks over the water on the big nights: a burst every second or so, falling, fading ----
      if (st.fireworks && night > .25) { const per = .75; for (let j = 0; j < 5; j++) { const n = Math.floor(t / per) - j, age = t - n * per; if (age > 3.2) continue;
        const bx = cx + VW * (.12 + hash(n, 1, 77) * .76), by = cy + VH * (.1 + hash(n, 2, 77) * .32), col = ['255,90,120', '255,210,90', '120,190,255', '200,120,255', '255,250,235', '120,255,190'][Math.floor(hash(n, 3, 77) * 6)], R = 55 + hash(n, 4, 77) * 45, kind = hash(n, 5, 77) > .65 ? 'willow' : 'peony';
        glow.push(g => { g.save(); g.globalCompositeOperation = 'lighter'; const k = Math.min(1, age / .45), fade = Math.max(0, 1 - (age - .45) / 2.6), spread = Math.min(1, (age - .45) * 1.7);
          if (age < .45) { g.fillStyle = `rgba(255,236,200,${.9 * (1 - k * .3)})`; g.fillRect(bx - .7, by + 90 * (1 - k), 1.4, 10); }
          else { if (age < .8) { g.fillStyle = `rgba(${col},${.09 * (1 - (age - .45) / .35)})`; g.fillRect(cx, cy, VW, VH); } // the whole sky lights up for a moment
            const H = g.createRadialGradient(bx, by, 0, bx, by, R * 1.5); H.addColorStop(0, `rgba(${col},${.22 * fade})`); H.addColorStop(1, `rgba(${col},0)`); g.fillStyle = H; g.fillRect(bx - R * 1.5, by - R * 1.5, R * 3, R * 3);
            const N = 38; for (let i = 0; i < N; i++) { const a = i / N * 6.283 + hash(n, i, 78) * .15, d = R * spread * (.8 + hash(n, i, 79) * .25), drop = (age - .45) ** 2 * (kind === 'willow' ? 26 : 10);
              const px = bx + Math.cos(a) * d, py = by + Math.sin(a) * d + drop; const tl = (kind === 'willow' ? 14 : 9) * spread, tg = g.createLinearGradient(px - Math.cos(a) * tl, py - Math.sin(a) * tl - (kind === 'willow' ? 5 : 0), px, py); tg.addColorStop(0, `rgba(${col},0)`); tg.addColorStop(1, `rgba(${col},${fade * .7})`);
              g.strokeStyle = tg; g.lineWidth = .55; g.beginPath(); g.moveTo(px - Math.cos(a) * tl, py - Math.sin(a) * tl - (kind === 'willow' ? 5 : 0)); g.lineTo(px, py); g.stroke();
              g.fillStyle = `rgba(${col},${fade * .22})`; g.beginPath(); g.arc(px, py, 2.2, 0, 7); g.fill(); g.fillStyle = `rgba(255,250,235,${fade})`; g.fillRect(px - .45, py - .45, .9, .9); if (fade < .5 && hash(n, i, 80) > .5) { g.fillStyle = `rgba(255,255,240,${fade * 1.6 * (Math.sin(t * 40 + i) > 0 ? 1 : 0)})`; g.fillRect(px - .6, py - .6, 1.2, 1.2); } } } // crackle as they die
          g.restore(); }); } }
      // ---- chimney smoke in the cold months; lights along the eaves at Christmas ----
      const cold = se === 'winter' || se === 'autumn', houses = sc._houses || (sc._houses = sc.objects.filter(o => o.kind === 'building' && o.b).map(o => { const z = buildingSize(o.b); return { o, z, chim: z.st.roofType === 'flat' ? [] : Array.from({ length: z.st.chimneys || 0 }, (_, i) => [z.st.chimneys === 1 ? z.W * .7 : i === 0 ? z.W * .18 : z.W * .82, -z.wallH - z.roofH - 12]) }; }));
      for (const { o, z, chim } of houses) { if (o.x > cx + VW + 40 || o.x + z.W < cx - 40 || o.y < cy - 20 || o.y - z.top > cy + VH + 20) continue;
        if (cold && chim.length && (se === 'winter' || st.hour > 16 || st.hour < 9)) for (const [hx, hy] of chim) { const X = o.x + hx, Y = o.y + hy; over.push(g => { for (let k = 0; k < 7; k++) { const ph = (t * .12 + k / 7 + hash(X | 0, k, 3) * .1) % 1, r = 2.5 + ph * 9;
          g.fillStyle = `rgba(${night > .5 ? '120,120,140' : '235,235,240'},${(1 - ph) * .28})`; g.beginPath(); g.arc(X + ph * 22 + Math.sin(t * .8 + k) * 2, Y - ph * 34, r, 0, 7); g.fill(); } }); }
        if (se === 'winter' && night > .3 && z.st.siding !== 'glass' && z.st.roofType !== 'flat') { const Y = o.y - z.wallH + 1.5, n = Math.floor(z.W / 6); glow.push(g => { g.save(); g.globalCompositeOperation = 'lighter';
          for (let k = 0; k <= n; k++) { const X = o.x + 2 + k * (z.W - 4) / n, c = ['255,214,150', '255,90,90', '120,220,140', '120,170,255'][k % 4], tw = .6 + .4 * Math.sin(t * 2.3 + k * 1.7), yy = Y + Math.sin(k / n * Math.PI * 6) * 1.2;
            g.fillStyle = `rgba(${c},${.95 * tw * night})`; g.beginPath(); g.arc(X, yy, 1.3, 0, 7); g.fill(); g.fillStyle = `rgba(${c},${.24 * tw * night})`; g.beginPath(); g.arc(X, yy, 4.6, 0, 7); g.fill(); } g.restore(); }); } }
      // ---- bonfires burning after dark, the lighthouse sweeping the water ----
      const fx = sc._fx || (sc._fx = sc.objects.filter(o => o.t === 'bonfire' || o.t === 'lighthouse'));
      if (night > .3) for (const o of fx) { if (o.t === 'bonfire' && !wet && se !== 'winter' && inView(o.x, o.y, 60)) items.push({ z: o.y + .5, drawPerson: g => flames(g, o.x, o.y - 3, t, Math.min(1, night * 1.6), o.x) }); // sorted, so whoever stands in front of the fire is in front of it
        if (o.t === 'lighthouse' && inView(o.x, o.y, 500)) glow.push(g => beam(g, o.x, o.y - BEAM.h, t, night, wx.fog)); } // WATER: in fog the beam shows as a shaft; it catches the water (render/water.js)
      // ---- after rain: drips falling from the eaves, a little splash where each lands ----
      if (wx.wet > .35 && (wx.rain > .05 || wx.wet > .55)) { const k = Math.min(1, (wx.wet - .35) * 2.5); for (const { o, z } of houses) { if (o.x > cx + VW + 20 || o.x + z.W < cx - 20 || o.y < cy - 10 || o.y - z.wallH > cy + VH + 10 || z.st.roofType === 'flat') continue;
        const n = Math.max(2, Math.floor(z.W / 18)), y0 = o.y - z.wallH + 1, fall = z.wallH; over.push(g => { for (let i = 0; i < n; i++) { const X = o.x + 4 + (i + hash(i, o.x | 0, 41) * .6) * (z.W - 8) / n, per = .9 + hash(i, o.y | 0, 42) * 1.4, p = ((t + hash(i, o.x | 0, 43) * per) % per) / per;
          if (p < .55) { const yy = y0 + fall * (p / .55) ** 2; g.fillStyle = `rgba(226,236,250,${.75 * k})`; g.fillRect(X - .35, yy, .7, 1.8); } else if (p < .75) { const q = (p - .55) / .2; g.strokeStyle = `rgba(230,240,252,${(1 - q) * .6 * k})`; g.lineWidth = .4; g.beginPath(); g.ellipse(X, o.y + 2, .5 + q * 2.4, (.5 + q * 2.4) * .4, 0, 0, 7); g.stroke(); } } }); } }
      // ---- wild animals ----
      if (wild) { const threats = people.map(p => ({ x: p.x, y: p.y })); if (st.player) threats.push({ x: st.player.x, y: st.player.y, me: true }); for (const C of cars) if (C.v > 6 || !C.bike) threats.push({ x: C.x, y: (C.lane.y + 1) * T - 3, car: true, dir: C.lane.dir });
        for (const C of pcars) if (C.v > 6 && C.x != null) threats.push({ x: C.x, y: C.y, car: true, dir: Math.cos(C.h) >= 0 ? 1 : -1 }); // MAP
        wild.frame(sc, st, time, threats, cx, cy, VW, VH, { under, items, over, glow }); }
      return { under: g => under.forEach(f => f(g)), refl, items, shade, over: g => over.forEach(f => f(g)), glow: g => glow.forEach(f => f(g)) };
    },
  };
}

// ---- the drawings ----
// DRIVE: two oriented boxes (centre, heading, length, width) overlap (separating axes)
function boxHit(ax, ay, ah, al, aw, bx, by, bh, bl, bw) { const dx = bx - ax, dy = by - ay;
  for (const a of [ah, ah + Math.PI / 2, bh, bh + Math.PI / 2]) { const c = Math.cos(a), s = Math.sin(a), pa = Math.abs(al / 2 * Math.cos(ah - a)) + Math.abs(aw / 2 * Math.sin(ah - a)), pb = Math.abs(bl / 2 * Math.cos(bh - a)) + Math.abs(bw / 2 * Math.sin(bh - a)); if (Math.abs(dx * c + dy * s) > pa + pb) return false; }
  return true; }
function rider(g, hair, bike) { // whoever is driving: shoulders, a head, hair (and the odd pair of sunglasses)
  const x = bike ? 1 : -3, y = bike ? -20 : -15;
  if (bike) { g.strokeStyle = '#e8c8a8'; g.lineWidth = 1.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y + 2); g.lineTo(-1, -6); g.moveTo(x + 1, y + 2); g.lineTo(5, -12); g.stroke(); fillEll(g, x, y, 2.6, 4, '#f4f0e6'); }
  else { fillEll(g, x, y + 1.4, 3.6, 2.4, '#f4f0e6'); }
  fillEll(g, x + .4, y - 4.2, 2.3, 2.6, '#e8c0a0'); fillEll(g, x - .4, y - 5.4, 2.6, 2, hair); g.fillStyle = hair; g.fillRect(x - 2.8, y - 5.4, 1.6, 3.4);
  g.fillStyle = '#1a1418'; g.fillRect(x + .8, y - 4.6, 2, .9);
}
function gull(g, x, y, flap, dir, s) { // a gull from a little above: white body, grey wings with dark tips, bent at the wrist
  g.save(); g.translate(x, y); g.scale(dir * s, s); const up = flap * 3.2;
  g.strokeStyle = '#9aa4ae'; g.lineWidth = 1.6; g.lineCap = 'round'; g.lineJoin = 'round';
  for (const k of [-1, 1]) { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(k * 2.5, -2.2 - up, k * 4.2, -1.4 - up * .9); g.quadraticCurveTo(k * 6, -1.2 - up * .4, k * 7.6, .4 - up * .2); g.stroke(); }
  g.strokeStyle = '#2a2a30'; g.lineWidth = 1.2; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(k * 6.5, -.2 - up * .3); g.lineTo(k * 7.8, .5 - up * .2); g.stroke(); }
  fillEll(g, 0, 0, 2.6, 1.3, '#fbfbf8'); fillEll(g, 2.4, -.3, 1.1, .9, '#fbfbf8'); g.fillStyle = '#e8b830'; g.fillRect(3.3, -.4, 1.1, .5); g.restore();
}
function standingGull(g, x, y, peck, dir) {
  g.save(); g.translate(x, y); g.scale(dir, 1); fillEll(g, 0, .6, 3.6, 1, 'rgba(50,40,50,.18)');
  g.strokeStyle = '#d89a4a'; g.lineWidth = .5; g.beginPath(); g.moveTo(-.6, 0); g.lineTo(-.6, -2.4); g.moveTo(.8, 0); g.lineTo(.8, -2.4); g.stroke();
  fillEll(g, 0, -3.6, 3.4, 1.9, '#fbfbf8'); fillEll(g, -.6, -3.9, 3, 1.3, '#a8b0b8'); g.fillStyle = '#2a2a30'; g.fillRect(-3.8, -4.3, 1.6, .9);
  const hx = peck ? 3.2 : 2.6, hy = peck ? -3.2 : -5.8; fillEll(g, hx, hy, 1.4, 1.2, '#fbfbf8'); g.fillStyle = '#e8b830'; g.fillRect(hx + 1, hy - .1, 1.4, .55); g.fillStyle = '#1a1418'; g.fillRect(hx + .3, hy - .5, .4, .4);
  g.restore();
}
function wake(g, x, y, dir, s, t) { g.save(); g.translate(x, y); g.scale(dir, 1); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = .8;
  for (let k = 0; k < 4; k++) { const d = 10 + k * 9 + ((t * 8) % 9); g.globalAlpha = (1 - k / 4) * .8; g.beginPath(); g.moveTo(-16 * s - d, -1 - d * .14); g.lineTo(-14 * s - d + 4, 0); g.lineTo(-16 * s - d, 1 + d * .14); g.stroke(); }
  g.globalAlpha = .55; fillEll(g, 18 * s, 0, 3 * s, 1, 'rgba(255,255,255,.7)'); g.restore(); }
function sailboat(g, x, y, dir, B, t, wind = .2) { // heeled a little (hard over in a blow), the mainsail and jib full of wind
  g.save(); g.translate(x, y); g.scale(dir, 1); const heel = .04 + wind * .22 + Math.sin(t * (.8 + wind)) * (.02 + wind * .03);
  fillEll(g, 2, 1.2, 22, 3.6, 'rgba(20,40,60,.22)'); g.rotate(-heel * .3);
  g.fillStyle = B.hull || '#1f3a62'; g.beginPath(); g.moveTo(-19, -6); g.quadraticCurveTo(-16, 0, -8, 0); g.lineTo(13, 0); g.quadraticCurveTo(20, -2, 22, -7); g.closePath(); g.fill();
  g.fillStyle = '#f4f0e6'; g.fillRect(-19, -7.4, 41, 1.5); if (B.stripe) { g.fillStyle = B.stripe; g.fillRect(-17, -3.6, 36, 1); }
  g.fillStyle = '#c8a070'; g.fillRect(-12, -9, 22, 1.6); g.rotate(-heel);
  g.fillStyle = '#d8d2c6'; g.fillRect(-.6, -48, 1.2, 40);
  g.fillStyle = B.c || '#f4f0e6'; g.beginPath(); g.moveTo(-.6, -46); g.quadraticCurveTo(-11, -26, -17, -10); g.lineTo(-.6, -10); g.closePath(); g.fill(); // main, sheeted out behind
  g.fillStyle = 'rgba(0,0,0,.08)'; g.beginPath(); g.moveTo(-.6, -46); g.quadraticCurveTo(-6, -26, -8, -10); g.lineTo(-.6, -10); g.fill();
  g.fillStyle = shade(B.c || '#f4f0e6', .96); g.beginPath(); g.moveTo(1, -44); g.quadraticCurveTo(12, -24, 18, -9); g.lineTo(1, -9); g.closePath(); g.fill(); // jib
  g.fillStyle = '#c8283a'; g.beginPath(); g.moveTo(.6, -48); g.lineTo(5, -47); g.lineTo(.6, -46); g.fill(); g.restore(); }
function yacht(g, x, y, dir, B, t) { // a white motor yacht with a dark band of windows
  g.save(); g.translate(x, y); g.scale(dir, 1); fillEll(g, 0, 1.5, 42, 5, 'rgba(20,40,60,.22)');
  g.fillStyle = '#fbfaf6'; g.beginPath(); g.moveTo(-38, -10); g.lineTo(-38, -2); g.quadraticCurveTo(-36, 0, -30, 0); g.lineTo(30, 0); g.quadraticCurveTo(40, -3, 44, -11); g.closePath(); g.fill();
  g.fillStyle = '#1f3a62'; g.fillRect(-36, -4, 74, 1.4); g.fillStyle = '#f4f2ec'; rrect(g, -26, -19, 46, 9, 2); g.fill(); rrect(g, -18, -25, 26, 7, 2); g.fill();
  g.fillStyle = '#2a3440'; g.fillRect(-22, -16, 38, 3); g.fillRect(-14, -23, 18, 2.4); g.fillStyle = '#c8c8c8'; g.fillRect(-4, -31, 1, 6); g.restore(); }
function surfer(g, x, y, ride, k, t) {
  g.save(); g.translate(x, y); const s = ['#f2d040', '#f4f0e6', '#e8506a', '#3d8fae'][k % 4];
  if (ride) { g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-18, 4); g.quadraticCurveTo(0, 7 + Math.sin(t * 3) * .6, 18, 4); g.stroke(); fillEll(g, 0, 5, 16, 2.2, 'rgba(255,255,255,.35)'); }
  g.rotate(ride ? -.25 : 0); fillEll(g, 0, 0, ride ? 3 : 2.4, ride ? 10 : 8.5, s); fillEll(g, 0, -1, .5, 8, shade(s, .8));
  if (ride) { g.strokeStyle = '#2a2830'; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath(); g.moveTo(-1, 3); g.lineTo(0, -4); g.lineTo(1, -2); g.moveTo(0, -4); g.lineTo(0, -8); g.stroke(); g.strokeStyle = '#d8a880'; g.lineWidth = 1; g.beginPath(); g.moveTo(-4, -7); g.lineTo(4, -6); g.stroke(); fillEll(g, 0, -10, 1.7, 1.8, '#c8946a'); fillEll(g, -.3, -10.8, 1.8, 1.1, '#5a3a20'); }
  else { fillEll(g, 0, -1, 1.9, 4, '#2a2830'); fillEll(g, 0, -6, 1.6, 1.7, '#c8946a'); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = .7; const a = Math.sin(t * 4 + k); g.beginPath(); g.moveTo(-2, -2); g.lineTo(-5, -2 + a * 2); g.moveTo(2, -2); g.lineTo(5, -2 - a * 2); g.stroke(); }
  g.restore(); }
function kite(g, sx, sy, x, y, c1, c2, t, i) { // a diamond kite on a long curved line, its tail of bows streaming
  g.strokeStyle = 'rgba(60,50,50,.45)'; g.lineWidth = .4; g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo(sx + 10, y + 50, x, y + 8); g.stroke();
  g.save(); g.translate(x, y); g.rotate(Math.sin(t * 1.3 + i) * .14);
  g.strokeStyle = c2; g.lineWidth = .6; g.beginPath(); g.moveTo(0, 9); for (let k = 1; k <= 6; k++) g.lineTo(Math.sin(t * 3 + k * .9 + i) * 3 - k * .6, 9 + k * 4); g.stroke();
  for (let k = 1; k <= 6; k++) { const bx = Math.sin(t * 3 + k * .9 + i) * 3 - k * .6, by = 9 + k * 4; g.fillStyle = k % 2 ? c2 : c1; g.beginPath(); g.moveTo(bx - 1.4, by - .8); g.lineTo(bx + 1.4, by + .8); g.lineTo(bx + 1.4, by - .8); g.lineTo(bx - 1.4, by + .8); g.fill(); }
  g.fillStyle = c1; g.beginPath(); g.moveTo(0, -10); g.lineTo(7, -1); g.lineTo(0, 9); g.lineTo(-7, -1); g.closePath(); g.fill();
  g.fillStyle = shade(c1, .82); g.beginPath(); g.moveTo(0, -10); g.lineTo(7, -1); g.lineTo(0, -1); g.fill(); g.beginPath(); g.moveTo(0, 9); g.lineTo(-7, -1); g.lineTo(0, -1); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = .4; g.beginPath(); g.moveTo(0, -10); g.lineTo(0, 9); g.moveTo(-7, -1); g.lineTo(7, -1); g.stroke(); g.restore(); }
function butterfly(g, x, y, t, s) { const c = ['#f8f4e8', '#f2d040', '#8fb8e8', '#f2a0b8'][s % 4], w = Math.abs(Math.sin(t * 14 + s)) * 2.2 + .4;
  g.save(); g.translate(x, y); fillEll(g, 0, 7, 1.4, .5, 'rgba(40,30,40,.12)'); fillEll(g, -w * .6, -.4, w, 1.6, c); fillEll(g, w * .6, -.4, w, 1.6, c); fillEll(g, -w * .5, .9, w * .7, 1, c); fillEll(g, w * .5, .9, w * .7, 1, c); g.fillStyle = '#3a2a2a'; g.fillRect(-.3, -1.2, .6, 2.6); g.restore(); }
function firefly(g, x, y, a) { const G = g.createRadialGradient(x, y, 0, x, y, 6); G.addColorStop(0, `rgba(230,255,150,${.55 * a})`); G.addColorStop(1, 'rgba(230,255,150,0)'); g.fillStyle = G; g.fillRect(x - 6, y - 6, 12, 12); g.fillStyle = `rgba(250,255,210,${a})`; g.fillRect(x - .5, y - .5, 1, 1); }
function headlights(g, x, y, d, a) { g.save(); g.globalCompositeOperation = 'lighter'; const hx = x + d * 24, hy = y - 8, G = g.createRadialGradient(hx, hy, 0, hx + d * 26, hy + 4, 40);
  G.addColorStop(0, `rgba(255,240,200,${.5 * a})`); G.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = G; g.beginPath(); g.moveTo(hx, hy - 1); g.lineTo(hx + d * 70, hy - 10); g.lineTo(hx + d * 70, hy + 16); g.closePath(); g.fill();
  g.fillStyle = `rgba(255,250,225,${a})`; g.beginPath(); g.arc(hx, hy, 1.6, 0, 7); g.fill(); g.fillStyle = `rgba(255,60,50,${.7 * a})`; g.fillRect(x - d * 25 - 1, y - 9, 2, 2); g.restore(); }
function flames(g, x, y, t, a, s) { g.save(); g.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 7; k++) { const ph = (t * 1.6 + k / 7) % 1, fx = x + Math.sin(k * 2.3 + t * 3) * 3 * (1 - ph), h = 10 + Math.sin(t * 7 + k) * 2.4, fy = y - 2 - ph * h, r = (1 - ph) * 3.6 + .6;
    g.fillStyle = `rgba(255,${Math.round(220 - ph * 120)},${Math.round(120 - ph * 90)},${(1 - ph) * .9 * a})`; g.beginPath(); g.ellipse(fx, fy, r * .7, r * 1.3, 0, 0, 7); g.fill(); }
  for (let k = 0; k < 4; k++) { const ph = (t * .7 + k / 4 + hash(k, s) * .3) % 1; g.fillStyle = `rgba(255,210,140,${(1 - ph) * a})`; g.fillRect(x + Math.sin(k * 4 + t * 2) * 6 * ph, y - 10 - ph * 34, .8, .8); }
  g.restore(); }
// ==== WATER ==== the lighthouse beam: where the lamp is on the tower (BEAM.h above its foot), how long and wide the beam lies
// on the ground, and which way it points (render/water.js lays the same beam on the water, glittering)
export const BEAM = { h: 105, len: 760, w: 70 };
export const beamAngle = t => t * .5;
function beam(g, x, y, t, a, fog = 0) { // seen from above, the beam turns all the way round, laid across the water and the land: a soft wide
  // cone and a brighter core; in fog it hangs in the air as a shaft; as it swings toward you the lamp flares
  const ang = beamAngle(t), len = BEAM.len, dx = Math.cos(ang), dy = Math.sin(ang) * .62, nx = -dy, ny = dx, k = 1 + fog * 1.3; g.save(); g.globalCompositeOperation = 'lighter';
  for (const [w, w0, a0, a1, reach] of [[BEAM.w * (1.15 + fog * .4), 3, .42, .14, 1], [BEAM.w * .38, 1.4, .5, .2, .85]]) {
    const G = g.createLinearGradient(x, y, x + dx * len * reach, y + dy * len * reach); G.addColorStop(0, `rgba(255,240,200,${(a0 * a * k).toFixed(3)})`); G.addColorStop(.6, `rgba(255,236,196,${(a1 * a * k).toFixed(3)})`); G.addColorStop(1, 'rgba(255,236,196,0)'); g.fillStyle = G;
    g.beginPath(); g.moveTo(x + nx * w0, y + ny * w0); g.lineTo(x + dx * len * reach + nx * w, y + dy * len * reach + ny * w); g.lineTo(x + dx * len * reach - nx * w, y + dy * len * reach - ny * w); g.lineTo(x - nx * w0, y - ny * w0); g.closePath(); g.fill(); }
  const H = g.createRadialGradient(x, y, 0, x, y, 30); H.addColorStop(0, `rgba(255,248,214,${.95 * a})`); H.addColorStop(.35, `rgba(255,236,190,${.35 * a})`); H.addColorStop(1, 'rgba(255,236,190,0)'); g.fillStyle = H; g.fillRect(x - 30, y - 30, 60, 60);
  const fl = Math.pow(Math.max(0, Math.sin(ang)), 14) * a; // turned toward you: the lamp blazes for a moment
  if (fl > .02) { const F = g.createRadialGradient(x, y, 0, x, y, 70); F.addColorStop(0, `rgba(255,250,226,${(.7 * fl).toFixed(3)})`); F.addColorStop(1, 'rgba(255,250,226,0)'); g.fillStyle = F; g.fillRect(x - 70, y - 70, 140, 140);
    g.fillStyle = `rgba(255,250,232,${(.55 * fl).toFixed(3)})`; g.beginPath(); g.ellipse(x, y, 90 * fl + 10, 1.1, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(x, y, 1, 26 * fl + 4, 0, 0, 7); g.fill(); }
  g.restore(); }
// ==== /WATER ====
