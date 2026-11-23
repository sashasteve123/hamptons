// Wild animals: to watch, never to keep. Each lives in its own place (world.wildlife: areas in tiles), keeps its own
// hours and seasons, and gets on with it: grazing, pecking, hopping, resting, wandering. People coming close (or
// running at it) and cars make it go: the cautious ones freeze and stare first, then bolt; birds lift off; crabs go
// down their holes; squirrels go up the trunk. Later they come back, out of sight, and walk in again.
// Called from ambient.js each frame with the layers to draw into (under, items, over, glow). Only the animals near
// the view are moved or drawn, so the cost stays flat however many there are.
import { TS, hash, clamp } from '../core/util.js';
import { fillEll, shadow } from './paint.js';
import { GROUND } from './ground.js';
import { SUN } from '../core/time.js';
import { WX } from './weather.js';

const T = TS;
// how each kind behaves: speeds (units/s), alert and flee distances (tiles), how it gets away, how long it stays away (s)
const KIND = {
  deer: { walk: 9, run: 84, alert: 7.5, flee: 4.2, away: 'run', back: [70, 130], idle: ['graze', 'graze', 'stand', 'graze'], cautious: true, z: 0 },
  rabbit: { walk: 12, run: 74, alert: 4, flee: 2.3, away: 'run', back: [25, 50], idle: ['nibble', 'nibble', 'sit'], cautious: true, hop: true },
  fox: { walk: 20, run: 86, alert: 6.5, flee: 3.6, away: 'run', back: [50, 90], idle: ['sniff', 'sit', 'pounce', 'sniff'], cautious: true },
  raccoon: { walk: 8, run: 36, alert: 3.6, flee: 2.6, away: 'run', back: [40, 80], idle: ['forage', 'forage', 'rear'], cautious: true, station: true },
  sandpiper: { walk: 24, run: 40, alert: 0, flee: 1.8, away: 'hop', back: [6, 12], idle: ['probe'], flock: true },
  plover: { walk: 18, run: 40, alert: 0, flee: 2.6, away: 'hop', back: [8, 16], idle: ['stand', 'probe'] },
  crab: { walk: 16, run: 40, alert: 0, flee: 1.7, away: 'hole', back: [10, 22], idle: ['still', 'still'] },
  fiddler: { walk: 10, run: 34, alert: 0, flee: 1.6, away: 'hole', back: [10, 22], idle: ['wave', 'still'] },
  swan: { walk: 5, run: 13, alert: 0, flee: 2.6, away: 'swim', back: [0, 0], idle: ['glide', 'dabble', 'preen'], water: true },
  mallard: { walk: 6, run: 16, alert: 0, flee: 2.2, away: 'swim', back: [20, 40], idle: ['glide', 'dabble', 'glide'], water: true, flyFlee: 1.3 },
  goose: { walk: 6, run: 30, alert: 4, flee: 2.2, away: 'fly', back: [60, 120], idle: ['graze', 'graze', 'sentinel'], cautious: true },
  seal: { walk: 4, run: 16, alert: 6, flee: 3.8, away: 'water', back: [40, 80], idle: ['lie', 'lie', 'banana'], cautious: true },
  sealhead: { walk: 7, run: 7, alert: 0, flee: 0, away: 'none', back: [0, 0], idle: ['bob'], water: true },
  squirrel: { walk: 22, run: 64, alert: 3.6, flee: 2.4, away: 'tree', back: [15, 35], idle: ['nibble', 'sit', 'nibble'], cautious: true, hop: true },
  songbird: { walk: 9, run: 9, alert: 0, flee: 2.3, away: 'fly', back: [12, 26], idle: ['peck', 'peck', 'look'], hop: true },
  horse: { walk: 6, run: 6, alert: 0, flee: 0, away: 'none', back: [0, 0], idle: ['graze', 'graze', 'graze', 'stand'] },
};
const COATS = { deer: { summer: '#b06a38', spring: '#a8703e', autumn: '#8e7058', winter: '#7e7064' } };
const HORSES = [{ c: '#6e3e22', mane: '#1e1614', leg: '#1e1614', blaze: true }, { c: '#a8582a', mane: '#e0c08a', leg: '#a8582a', sock: true }, { c: '#cfcac0', mane: '#8a8680', leg: '#a8a49c', dapple: true }];
const RUGS = ['#2a3a5a', '#3a5a3a', '#7a2a2a'];

export function makeWildlife(world) {
  const D = world.wildlife; if (!D?.species?.length) return null;
  let agents = null, flocks = [], skein = null, pl = null, plFast = 0, lastT = 0, crossing = null, cross = null, nextCross = 0, sc0 = null, curSe = 'summer', V = null;
  const obstacles = [], birdsAt = []; let TH = []; // a deer standing in the road: the cars stop for it; who's about (for where to turn up)
  const ground = (sc, x, y) => sc.ground[Math.floor(y / T)]?.[Math.floor(x / T)];
  const okAt = (sp, sc, x, y) => { const g = ground(sc, x, y); if (!g || !sp.groundSet.has(g)) return false; return KIND[sp.kind]?.water ? true : !sc.solid[Math.floor((y - 2) / T)]?.[Math.floor(x / T)]; };
  // the waterline: the first ocean row below the beach, per column (tiles)
  const shoreRow = sc => sc._shore || (sc._shore = Array.from({ length: sc.w }, (_, tx) => { for (let ty = 86; ty < sc.h; ty++) if (GROUND[sc.ground[ty][tx]]?.water) return ty; return 100; }));
  const washY = (sc, x, t) => { const tx = clamp(Math.floor(x / T), 0, sc.w - 1), br = (Math.sin(t * .9 + tx * .21) + 1) / 2; return shoreRow(sc)[tx] * T + br * 4; };
  const washV = (sc, x, t) => { const tx = clamp(Math.floor(x / T), 0, sc.w - 1); return Math.cos(t * .9 + tx * .21); }; // >0: the wash going out
  function windows(se) { const [rise, set] = SUN[se] || [6, 19]; return { dawn: [rise - 1, rise + 2.2], day: [rise + 1, set - .5], evening: [set - 3, set + .8], dusk: [set - 1.4, set + 1.8], night: [set + .8, rise - .6] }; }
  const inH = (h, [a, b]) => { if (b - a >= 24) return true; a = (a + 24) % 24; b = (b + 24) % 24; return a <= b ? h >= a && h < b : h >= a || h < b; };
  function active(sp, st) {
    const se = st.season; if (sp.seasons && !sp.seasons.includes(se)) return false;
    if (sp.late) { const d = st.day ? ((st.day - 1) % (world.calendar?.seasonLength || 7)) + 1 : 4; if (!(se === 'summer' && d >= 4) && !(se === 'autumn' && d <= 3)) return false; } // monarchs: the end of summer, the start of autumn
    const w = st.weather || 'clear', ok = sp.weather || ['clear', 'fog', 'heat', 'wind']; if (!ok.includes(w)) return false;
    const W = windows(se); return (sp.when || ['day']).some(k => inH(st.hour, Array.isArray(k) ? k : W[k] || [0, 24]));
  }
  function build(sc) {
    agents = []; flocks = [];
    for (const [si, sp] of D.species.entries()) { sp.groundSet = new Set(sp.ground || []); sp.si = si; const K = KIND[sp.kind];
      const add = (a) => { const A = { sp, K, si, i: agents.length, x: 0, y: 0, z: 0, face: hash(si, agents.length, 3) > .5 ? 1 : -1, mode: 'hidden', t: 0, ph: hash(si, agents.length, 4) * 6, seed: hash(si, agents.length, 5), back: 0, calm: 0, spawned: false, ...a }; agents.push(A); return A; };
      if (sp.crossing) { crossing = sp; continue; }
      if (sp.kind === 'monarch' || sp.kind === 'osprey') continue; // the air: drawn from the clock, no state
      if (sp.points) { sp.points.forEach(([px, py], k) => add({ home: [px * T, py * T], k, bin: true })); continue; }
      if (sp.shore) { sp.shore.forEach(([x0, x1], k) => { const F = { sp, x0: x0 * T, x1: x1 * T, x: (x0 + x1) / 2 * T, dir: 1, t: 0, up: 0, members: [] }; flocks.push(F); if (sp.kind === 'crab') F.holes = Array.from({ length: sp.n * 2 }, (_, j) => ({ x: (x0 + hash(k, j, 61) * (x1 - x0)) * T, off: 5 + hash(k, j, 62) * 9 }));
        for (let j = 0; j < sp.n; j++) F.members.push(add({ flock: F, ox: (hash(k, j, 63) - .5) * 40, oy: hash(k, j, 64) * 6, area: [x0 * T, 0, (x1 - x0) * T, 0] })); }); continue; }
      if (sp.rocks) { const [rx, ry, rw, rh] = sp.rocks, rocks = sc.objects.filter(o => o.t === 'rock' && o.x >= rx * T && o.x <= (rx + rw) * T && o.y >= ry * T && o.y <= (ry + rh) * T);
        rocks.slice(0, sp.n).forEach((o, k) => add({ home: [o.x + 6 + (k % 2) * 6, o.y + 3], rock: o, k })); /* lying up against the rock */ continue; }
      if (sp.trees) { const trees = sc.objects.filter(o => o.t === 'tree' && ['oak', 'maple', 'elm'].includes(o.p?.kind) && hash(o.x | 0, o.y | 0, 71) < (sp.chance || .15));
        for (const o of trees) add({ tree: o, home: [o.x + 8, o.y], trunk: (o.p.kind === 'elm' ? 34 : 26) * (o.p.scale || 1) }); continue; }
      if (sp.paddock) { const [px, py, pw, ph] = sp.paddock; sp.groundSet = null; for (let j = 0; j < sp.n; j++) add({ area: [px * T + 14, py * T + 20, pw * T - 28, ph * T - 26], look: HORSES[j % HORSES.length], rug: RUGS[j % RUGS.length] }); continue; }
      for (const [k, ar] of (sp.areas || []).entries()) { const area = ar.map(v => v * T); let lead = null;
        for (let j = 0; j < sp.n; j++) { const A = add({ area, k, lead, young: false }); if (sp.herd && !lead) lead = A; if (sp.kind === 'deer' && j === 1) A.buck = true;
          if (sp.kind === 'songbird') A.bird = j % 3; if (sp.kind === 'mallard') A.hen = j % 2 === 1; }
        if (sp.cygnets) { const mum = agents[agents.length - 1]; for (let j = 0; j < sp.cygnets; j++) add({ area, k, lead: mum, young: true }); }
        if (sp.kind === 'deer') { const mum = agents.find(a => a.sp === sp && a.k === k && !a.buck); if (mum) add({ area, k, lead: mum, young: true, fawn: true }); } }
    }
    sc0 = sc;
  }
  // somewhere to be: a free spot in its place (out of sight if it's arriving while you watch)
  function spot(A, sc, inView, hidden) { // hidden: arriving, so out of sight but not far off
    const sp = A.sp;
    if (A.home && !A.area) { const [hx, hy] = A.home; return [hx + (A.tree ? (hash(A.i, Math.random() * 99 | 0, 9) - .5) * 60 : 0), hy + (A.tree ? 6 + Math.random() * 20 : 0)]; }
    if (A.flock) return [A.flock.x + A.ox, washY(sc, A.flock.x + A.ox, 0) - 3 - A.oy];
    const [ax, ay, aw, ah] = A.area;
    let [bx, by, bw, bh] = [ax, ay, aw, ah];
    if (!A.spawned && V && Math.random() < .7) { const x0 = Math.max(ax, V.cx), y0 = Math.max(ay, V.cy), x1 = Math.min(ax + aw, V.cx + V.VW), y1 = Math.min(ay + ah, V.cy + V.VH); if (x1 > x0 + 10 && y1 > y0 + 10) { [bx, by, bw, bh] = [x0, y0, x1 - x0, y1 - y0]; hidden = false; } } // you've just come: they're already here
    if (hidden && V) { const x0 = Math.max(ax, V.cx - 260), y0 = Math.max(ay, V.cy - 200), x1 = Math.min(ax + aw, V.cx + V.VW + 260), y1 = Math.min(ay + ah, V.cy + V.VH + 200); if (x1 > x0 && y1 > y0) [bx, by, bw, bh] = [x0, y0, x1 - x0, y1 - y0]; }
    for (let k = 0; k < 24; k++) { let x = bx + Math.random() * bw, y = by + Math.random() * bh;
      if (A.lead && A.lead !== A && A.lead.mode !== 'hidden') { x = A.lead.x + (Math.random() - .5) * 90; y = A.lead.y + (Math.random() - .5) * 40; if (agents.some(B => B !== A && B.sp === A.sp && B.mode !== 'hidden' && Math.abs(B.x - x) < 22 && Math.abs(B.y - y) < 9)) continue; } // near the others, not on top of them
      if (!sp.groundSet ? true : okAt(sp, sc, x, y)) { if (hidden && inView(x, y, 30) && A.spawned) continue; const fr = (A.K.alert || A.K.flee || 0) * T * 1.1; if (fr && k < 20 && TH.some(p => Math.hypot(p.x - x, p.y - y) < fr)) continue; return [x, y]; } }
    return null;
  }
  function goal(A, sc) { const [ax, ay, aw, ah] = A.area, x0 = Math.max(ax, V.cx + 20), y0 = Math.max(ay, V.cy + 20), x1 = Math.min(ax + aw, V.cx + V.VW - 20), y1 = Math.min(ay + ah, V.cy + V.VH - 20);
    if (x1 <= x0 || y1 <= y0) return null; for (let k = 0; k < 12; k++) { const x = x0 + Math.random() * (x1 - x0), y = y0 + Math.random() * (y1 - y0); if (okAt(A.sp, sc, x, y)) return [x, y]; } return null; }
  function hide(A, back) { A.mode = 'hidden'; A.back = back ?? A.K.back[0] + Math.random() * (A.K.back[1] - A.K.back[0]); A.z = 0; }

  return {
    obstacles, debug: () => ({ agents, flocks, birdsAt, crossNow: () => { nextCross = lastT + .1; }, frozen: () => cross?.mode === "frozen" }),
    frame(sc, st, time, threats, cx, cy, VW, VH, L) {
      if (sc.id !== D.scene) return;
      if (!agents || sc0 !== sc) build(sc);
      const t = time / 1000, dt = clamp(t - (lastT || t), 0, .1); lastT = t; const night = clamp(st.darkness / .55, 0, 1); curSe = st.season; V = { cx, cy, VW, VH };
      const inView = (x, y, m = 40) => x > cx - m && x < cx + VW + m && y > cy - m * .6 && y < cy + VH + m;
      const near = (x, y) => x > cx - 360 && x < cx + VW + 360 && y > cy - 260 && y < cy + VH + 260;
      // the player running makes everything jumpier
      if (st.player) { if (pl && dt > 0) { const v = Math.hypot(st.player.x - pl.x, st.player.y - pl.y) / dt; plFast = v > 82 && v < 600 ? .7 : Math.max(0, plFast - dt); } pl = { x: st.player.x, y: st.player.y }; }
      TH = threats;
      const nearest = (x, y) => { let best = null, bd = 1e9; for (const p of threats) { const d = Math.hypot(p.x - x, (p.y - y) * 1.15); if (d < bd) { bd = d; best = p; } } return best ? { p: best, d: bd, fast: (best.me && plFast > 0) || best.car } : null; };
      obstacles.length = 0;
      for (const sp of D.species) if (sp.paddock) paddockFence(L, sp, inView); // the fence is there whether the horses are out or not
      for (const A of agents) if (A.bin && inView(A.home[0], A.home[1], 30)) { const open = A.mode !== 'hidden' && night > .3; L.items.push({ z: A.home[1] - .5, drawPerson: g => bin(g, A.home[0] + 7, A.home[1], open) }); } // the bins by the back doors (knocked open when a raccoon is at them)
      const areaNear = A => { if (!A.area) return near(A.home?.[0] ?? A.x, A.home?.[1] ?? A.y); const [ax, ay, aw, ah] = A.area; return near(clamp(cx + VW / 2, ax, ax + aw), clamp(cy + VH / 2, ay, ay + ah)); };
      // ---- the ground and the water: everyone with a place ----
      for (const F of flocks) flockStep(F, sc, t, dt, nearest, inView, st);
      for (const A of agents) {
        if (A.flock) { if (!A.flock.hidden) drawAgent(A, sc, t, night, L, inView); continue; }
        const on = active(A.sp, st);
        if (A.mode === 'hidden') { if (!on) continue; if ((A.back -= dt) > 0) continue; if (!areaNear(A)) continue;
          const was = A.spawned, s = spot(A, sc, inView, true); if (!s) { A.back = 1; continue; } [A.x, A.y] = s; A.spawned = true; A.mode = A.tree && inView(A.x, A.y) ? 'descend' : 'idle'; A.z = A.mode === 'descend' ? A.trunk : 0; A.t = 2 + Math.random() * 4; A.idle = A.K.idle[Math.floor(Math.random() * A.K.idle.length)]; if (A.tree) { A.x = A.tree.x + 1; A.y = A.tree.y + .5; }
          else if (was && A.area && A.sp.groundSet && !A.lead) { const g = goal(A, sc); if (g) { A.mode = 'walk'; [A.tx, A.ty] = g; A.t = 0; } } // coming back: out of the trees, into the open
          continue; }
        if (!near(A.x, A.y)) { if (!on || (A.far = (A.far || 0) + dt) > 8) { A.far = 0; hide(A, 0); } continue; } A.far = 0;
        if (!on && !inView(A.x, A.y, 60) && A.mode !== 'flee') { hide(A, 5); continue; }
        step(A, sc, t, dt, nearest, inView, st, on);
        if (A.mode !== 'hidden') drawAgent(A, sc, t, night, L, inView);
      }
      // ---- a deer crossing Further Lane after dark ----
      if (crossing && active(crossing, st)) crossStep(sc, t, dt, cx, cy, VW, VH, inView, L, night, threats);
      // ---- the air: skeins of geese, the osprey, monarchs ----
      for (const sp of D.species) { if (!active(sp, st)) continue;
        if (sp.kind === 'osprey') for (const [k, ar] of sp.areas.entries()) osprey(sp, k, ar.map(v => v * T), t, inView, L, st);
        if (sp.kind === 'monarch') for (const [k, ar] of sp.areas.entries()) { const [ax, ay, aw, ah] = ar.map(v => v * T), n = Math.max(2, Math.round(sp.n * aw / (24 * T))); for (let j = 0; j < n; j++) { const s = k * 31 + j, /* sp.n per 24 tiles of width */ per = 60 + hash(s, 1, 81) * 40, ph = ((t + hash(s, 2, 81) * per) % per) / per;
          const x = ax + aw * ((hash(s, 3, 81) + ph * .35) % 1) + Math.sin(t * .7 + s) * 30, y = ay + ah * hash(s, 4, 81) + ph * 40 + Math.cos(t * .5 + s) * 16; // drifting south-west, the way they all go
          if (inView(x, y, 20) && WX.now.wind < .7) L.over.push(g => monarch(g, x, y - 14 - Math.sin(t * 1.6 + s) * 4, t, s)); } }
        if (sp.kind === 'goose' && sp.skein) skeinStep(sp, t, dt, cx, cy, VW, VH, L); }
    },
  };

  // ---- one animal's minute ----
  function step(A, sc, t, dt, nearest, inView, st, on) {
    const K = A.K, sp = A.sp; A.t -= dt; A.calm = Math.max(0, A.calm - dt);
    const th = K.flee || K.alert ? nearest(A.x, A.y) : null, R = th && th.fast ? 1.7 : 1;
    // something is coming
    if (th && !['flee', 'fly', 'climb', 'hole', 'dive', 'hidden', 'leave'].includes(A.mode)) {
      if (th.d < K.flee * T * R || (A.mode === 'alert' && (th.d < A.alertD - 10 || th.fast))) { startFlee(A, th, sc); }
      else if (K.cautious && th.d < K.alert * T * R && A.mode !== 'alert' && A.calm <= 0) { A.mode = 'alert'; A.t = 1.2 + Math.random() * 1.6; A.alertD = th.d; A.face = th.p.x > A.x ? 1 : -1; A.stare = th.p; }
    }
    if (A.sp.kind === 'horse') { horseStep(A, sc, t, dt, st); return; }
    switch (A.mode) {
      case 'alert': A.face = A.stare.x > A.x ? 1 : -1; if (A.t <= 0) { A.mode = 'idle'; A.t = 2 + Math.random() * 3; A.calm = 6; } break;
      case 'idle': if (A.t <= 0) { if (!on) { A.mode = 'leave'; A.tx = A.x + (A.x < (A.area?.[0] ?? A.x) + (A.area?.[2] ?? 0) / 2 ? -1 : 1) * 300; A.ty = A.y; break; }
          if (Math.random() < .55) { let s = A.tree ? spot(A, sc, inView, false) : A.lead && A.lead !== A && A.lead.mode !== 'hidden' ? [A.lead.x + (Math.random() < .5 ? -1 : 1) * (16 + Math.random() * 30), A.lead.y + (Math.random() - .5) * 26] : wander(A, sc);
            if (s && agents.some(B => B !== A && B.sp === A.sp && B.mode !== 'hidden' && Math.abs(B.x - s[0]) < 20 && Math.abs(B.y - s[1]) < 8)) s = null;
            if (s && (!sp.groundSet || okAt(sp, sc, s[0], s[1]))) { A.mode = 'walk'; [A.tx, A.ty] = s; } else A.t = 1; }
          else { A.idle = K.idle[Math.floor(Math.random() * K.idle.length)]; A.t = 3 + Math.random() * 6; } } break;
      case 'walk': case 'leave': { const dx = A.tx - A.x, dy = A.ty - A.y, d = Math.hypot(dx, dy), v = K.walk * (A.young ? 1.15 : 1);
        if (d < 2 || (A.mode === 'walk' && A.t < -12)) { A.mode = 'idle'; A.t = 3 + Math.random() * 7; A.idle = K.idle[Math.floor(Math.random() * K.idle.length)]; break; }
        if (A.mode === 'leave' && !inView(A.x, A.y, 30)) { hide(A, 5); break; }
        move(A, sc, dx / d * v * dt, dy / d * v * dt, A.mode === 'leave'); A.face = dx > 0 ? 1 : -1; A.ph += dt * v * (K.hop ? .5 : .33); break; }
      case 'flee': { const v = K.run, dx = A.fx, dy = A.fy, moved = move(A, sc, dx * v * dt, dy * v * dt, true); A.face = dx > 0 ? 1 : -1; A.ph += dt * v * .22;
        if (!moved) { const a = Math.atan2(dy, dx) + (Math.random() < .5 ? 1 : -1) * 1.2; A.fx = Math.cos(a); A.fy = Math.sin(a) * .7; }
        if (K.hop && Math.random() < dt * 1.5) { const a = Math.atan2(A.fy, A.fx) + (Math.random() - .5) * 1.1; A.fx = Math.cos(a); A.fy = Math.sin(a); } // a rabbit jinks
        if (!inView(A.x, A.y, 30) || A.t < -6) { if (K.away === 'swim') { A.mode = 'idle'; A.t = 4; } else hide(A); }
        if (K.away === 'swim' && A.t < -2.5) { A.mode = 'idle'; A.t = 3 + Math.random() * 4; A.calm = 3; } break; }
      case 'fly': { A.z += dt * 46; A.x += A.fx * 70 * dt; A.y += A.fy * 40 * dt; A.ph += dt * 14; if (!inView(A.x, A.y - A.z, 20) || A.z > 140) hide(A); break; }
      case 'climb': { A.z += dt * 30; if (A.z > A.trunk) hide(A); break; }
      case 'descend': { A.z -= dt * 22; if (A.z <= 0) { A.z = 0; A.mode = 'walk'; [A.tx, A.ty] = spot(A, sc, inView, false); } break; }
      case 'hole': { A.t -= dt; if (A.t < -.35) hide(A); break; }
      case 'water': { const dy = -1; move(A, sc, 0, dy * 14 * dt, true); A.ph += dt * 3; if (GROUND[ground(sc, A.x, A.y - 4)]?.water || A.t < -5) { A.splash = t; hide(A); } break; }
    }
  }
  function wander(A, sc) { const r = A.sp.kind === 'raccoon' ? 22 : A.K.water ? 60 : 70; const bx = A.home ? A.home[0] : A.x, by = A.home ? A.home[1] : A.y;
    let x = bx + (Math.random() - .5) * r * 2, y = by + (Math.random() - .5) * r; if (A.area) { const [ax, ay, aw, ah] = A.area; x = clamp(x, ax, ax + aw); y = clamp(y, ay, ay + ah); } return [x, y]; }
  function move(A, sc, dx, dy, free) {
    const nx = A.x + dx, ny = A.y + dy, sp = A.sp, ok = (x, y) => { if (!sp.groundSet) { const [ax, ay, aw, ah] = A.area; return x > ax && x < ax + aw && y > ay && y < ay + ah; }
      if (okAt(sp, sc, x, y)) return true; if (!free || A.K.water) return false; /* water birds never leave the water on foot */ const g = ground(sc, x, y); return !!g && !GROUND[g]?.water && !sc.solid[Math.floor((y - 2) / T)]?.[Math.floor(x / T)]; };
    if (ok(nx, ny)) { A.x = nx; A.y = ny; return true; } if (ok(nx, A.y)) { A.x = nx; return true; } if (ok(A.x, ny)) { A.y = ny; return true; } return false;
  }
  function startFlee(A, th, sc) {
    const K = A.K; let dx = A.x - th.p.x, dy = (A.y - th.p.y) * 1.2, d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
    if (A.sp.kind === 'goose') for (const B of agents) if (B.sp === A.sp && B.k === A.k && B.mode !== 'hidden' && B !== A) { B.mode = 'fly'; B.fx = dx + (Math.random() - .5) * .3; B.fy = dy * .5 - .3; B.ph = Math.random() * 6; } // the whole flock goes up together
    if (K.away === 'fly' || (K.flyFlee && th.d < K.flyFlee * T)) { A.mode = 'fly'; A.fx = dx; A.fy = dy * .5 - .35; A.ph = Math.random() * 6; if (A.sp.kind === 'goose' || A.sp.kind === 'mallard') WX.hooks.animal?.(A.sp.kind, .8); return; }
    if (K.away === 'tree') { A.mode = 'climb'; A.x = A.tree.x + 1; A.y = A.tree.y + .5; A.z = 0; A.dash = .35; return; }
    if (K.away === 'hole') { A.mode = 'hole'; A.t = 0; return; }
    if (K.away === 'water') { A.mode = 'water'; A.t = 0; return; }
    if (K.away === 'none') return;
    A.mode = 'flee'; A.t = 0; A.fx = dx; A.fy = dy;
  }
  // horses: graze along, swish, and come over to the fence to look at you if you stand by it quietly
  function horseStep(A, sc, t, dt, st) {
    const [ax, ay, aw, ah] = A.area, P = st.player, by = P && P.x > ax - 50 && P.x < ax + aw + 50 && P.y > ay - 40 && P.y < ay + ah + 60 && plFast <= 0;
    if (by && A.mode !== 'walk' && Math.random() < dt * .15 && A.i % 3 !== 2) { A.mode = 'walk'; A.tx = clamp(P.x + (A.i % 2 ? 12 : -12), ax, ax + aw); A.ty = clamp(P.y, ay, ay + ah); A.curious = true; }
    if (A.mode === 'walk') { const dx = A.tx - A.x, dy = A.ty - A.y, d = Math.hypot(dx, dy); if (d < 3) { A.mode = 'idle'; A.idle = A.curious ? 'stand' : 'graze'; A.t = 6 + Math.random() * 8; A.curious = false; }
      else { A.x += dx / d * 7 * dt; A.y += dy / d * 7 * dt; A.face = dx > 0 ? 1 : -1; A.ph += dt * 2.2; } }
    else if (A.t <= 0) { if (Math.random() < .5) { A.mode = 'walk'; A.tx = ax + Math.random() * aw; A.ty = ay + Math.random() * ah; } else { A.idle = Math.random() < .8 ? 'graze' : 'stand'; A.t = 5 + Math.random() * 10; } }
    if (A.idle === 'stand' && P && by) A.face = P.x > A.x ? 1 : -1;
    if (Math.random() < dt / 22 && st.player && Math.hypot(P.x - A.x, P.y - A.y) < 200) WX.hooks.animal?.('horse', .6); // a snort, a whicker
  }
  // the shorebirds run with the wash: down the wet sand as it pulls back, up again ahead of the next wave; crabs sidle and bolt
  function flockStep(F, sc, t, dt, nearest, inView, st) {
    const on = active(F.sp, st), crab = F.sp.kind === 'crab', show = on && (crab ? true : true);
    F.hidden = !show; if (!show) return;
    if (!inView(F.x, washY(sc, F.x, t), 200)) return;
    F.t -= dt; if (F.t <= 0) { F.dir = Math.random() < .5 ? -1 : 1; F.t = 3 + Math.random() * 6; }
    if (!crab) { const th = nearest(F.x, washY(sc, F.x, t)); if (th && th.d < 110) F.dir = F.x > th.p.x ? 1 : -1; F.x = clamp(F.x + F.dir * dt * (th && th.d < 110 ? 26 : 5), F.x0 + 20, F.x1 - 20); } // the flock works along the shore, away from whoever's coming
    for (const A of F.members) { if (A.mode === 'hidden') { if ((A.back -= dt) > 0) continue; const th = nearest(F.x + A.ox, washY(sc, F.x + A.ox, t)); if (th && th.d < 45) { A.back = 2; continue; } A.mode = crab ? 'idle' : 'land'; A.z = crab ? 0 : 30; A.t = 0; A.x = F.x + A.ox; A.y = washY(sc, A.x, t) - 3 - A.oy; continue; }
      const goalX = F.x + A.ox + Math.sin(t * .6 + A.seed * 9) * 6, wash = washY(sc, goalX, t), goalY = crab ? wash - 9 - A.oy * 1.4 : wash - 2.5 - A.oy;
      const th = nearest(A.x, A.y);
      if (th && th.d < A.K.flee * T * (th.fast ? 1.6 : 1) && !['hop', 'hole', 'land'].includes(A.mode)) {
        if (crab) { A.mode = 'hole'; A.t = 0; A.hx = A.x + (A.x < th.p.x ? -6 : 6); } else { A.mode = 'hop'; A.z = 0; A.fx = A.x < th.p.x ? -1 : 1; A.t = 0; }
      }
      if (A.mode === 'hop') { A.t += dt; A.z = Math.sin(Math.min(1, A.t / 2.4) * Math.PI) * 26; A.x += A.fx * 52 * dt; A.ph += dt * 16; A.y += (goalY - A.y) * Math.min(1, dt * 2);
        if (A.t > 2.4) { A.mode = 'idle'; A.z = 0; A.ox = clamp(A.x - F.x, -60, 60); if (Math.abs(A.ox) > 55) { A.ox *= .5; } } continue; }
      if (A.mode === 'land') { A.z = Math.max(0, A.z - dt * 40); A.ph += dt * 16; if (A.z <= 0) A.mode = 'idle'; continue; }
      if (A.mode === 'hole') { A.x += (A.hx - A.x) * Math.min(1, dt * 10); A.t += dt; if (A.t > .45) { A.mode = 'hidden'; A.back = A.K.back[0] + Math.random() * (A.K.back[1] - A.K.back[0]); } continue; }
      // running after the water: quick legs while the wash moves, a peck when it stops
      const dx = goalX - A.x, dy = goalY - A.y, d = Math.hypot(dx, dy), v = crab ? (Math.random() < dt * .6 ? 60 : 0) : A.K.walk;
      if (!crab && d > 1.2) { const k = Math.min(1, v * dt / d); A.x += dx * k; A.y += dy * k; A.ph += dt * 30; A.run = Math.min(1, d / 3); if (Math.abs(dx) > .5) A.face = dx > 0 ? 1 : -1; }
      else if (crab) { if (!A.scut && Math.random() < dt * .25) A.scut = .4; if (A.scut > 0) { A.scut -= dt; A.x += (A.seed > .5 ? 1 : -1) * 34 * dt * Math.sign(Math.sin(t + A.seed * 20)); A.ph += dt * 30; } A.y += (goalY - A.y) * Math.min(1, dt * .5); A.run = A.scut > 0 ? 1 : 0; }
      else A.run = 0;
      A.peck = !crab && A.run < .3 && Math.sin(t * 7 + A.seed * 30) > .3;
    }
  }
  // the deer in the road: steps out of the dark, stops dead in a car's lights, then bounds across
  function crossStep(sc, t, dt, cx, cy, VW, VH, inView, L, night, threats) {
    const C = crossing, road = C.crossing.road * T + 16;
    if (!cross) { if (road < cy - 40 || road > cy + VH + 40) { nextCross = Math.max(nextCross, t + 8); return; } if (!nextCross) nextCross = t + 20 + Math.random() * 40; if (t < nextCross) return;
      const x = cx + VW * (.25 + Math.random() * .5), down = Math.random() < .6; cross = { sp: C, K: KIND.deer, x, y: (down ? C.crossing.from : C.crossing.to) * T, ty: (down ? C.crossing.to : C.crossing.from) * T, face: hash(x | 0, 1) > .5 ? 1 : -1, mode: 'walk', ph: 0, t: 0, seed: Math.random(), i: 999, z: 0, stop: 0 }; }
    const A = cross, inRoad = A.y > road - 18 && A.y < road + 20, inLane = A.y > road - 10 && A.y < road + 12;
    const car = threats.find(p => p.car && Math.abs(p.y - road) < 26 && Math.abs(p.x - A.x) < 150 && (p.dir || 0) * (A.x - p.x) > 0); // a car coming at it
    if (A.mode === 'walk') { if (inLane && car && !A.stopped) { A.mode = 'frozen'; A.t = 1.6 + Math.random() * 1.2; A.stopped = true; A.face = car.x > A.x ? 1 : -1; } else { A.y += Math.sign(A.ty - A.y) * (inRoad ? 16 : 10) * dt; A.ph += dt * 3; } }
    else if (A.mode === 'frozen') { A.t -= dt; if (A.t <= 0) { A.mode = 'bound'; } }
    else if (A.mode === 'bound') { A.y += Math.sign(A.ty - A.y) * 70 * dt; A.x += A.face * -10 * dt; A.ph += dt * 15; }
    if (Math.abs(A.y - A.ty) < 4 || A.y < C.crossing.from * T - 20 || A.y > C.crossing.to * T + 20) { cross = null; nextCross = t + 50 + Math.random() * 100; return; }
    if (inRoad) obstacles.push({ x: A.x, y: A.y });
    const pose = A.mode === 'frozen' ? 'alert' : A.mode === 'bound' ? 'run' : 'walk', fdir = A.mode === 'walk' ? (A.ty > A.y ? 0 : 0) : 0; void fdir;
    if (inView(A.x, A.y, 40)) { L.items.push({ z: A.y, drawPerson: g => { shadow(g, A.x, A.y + 1, 13, 2.4, .25); deer(g, A.x, A.y, A.face, pose, A.ph, t, A.seed, { season: 'summer', buck: false, flag: A.mode !== 'walk', turn: A.mode === 'frozen' }); } });
      if (A.mode === 'frozen' && night > .3) L.glow.push(g => eyes(g, A.x + A.face * 11, A.y - 23, 1)); }
  }
  // skeins: a V of geese going over, high, honking
  function skeinStep(sp, t, dt, cx, cy, VW, VH, L) {
    if (!skein) skein = { next: t + 30 + Math.random() * 40 };
    if (!skein.on) { if (t < skein.next) return; skein.on = true; skein.t = 0; skein.dir = Math.random() < .7 ? -1 : 1; skein.y = cy + VH * (.2 + Math.random() * .5); skein.n = 7 + Math.floor(Math.random() * 8); WX.hooks.animal?.('geese', .5); }
    skein.t += dt; const x0 = skein.dir < 0 ? cx + VW + 120 - skein.t * 46 : cx - 120 + skein.t * 46, y0 = skein.y - skein.t * 8;
    if (skein.t > (VW + 300) / 46) { skein.on = false; skein.next = t + 60 + Math.random() * 90; return; }
    for (let i = 0; i < skein.n; i++) { const side = i % 2 ? 1 : -1, rank = Math.ceil(i / 2), x = x0 - skein.dir * rank * 13, y = y0 + side * rank * 8, fl = Math.sin(t * 6 + i * .7);
      L.under.push(g => { g.save(); g.globalAlpha = .07; fillEll(g, x + 30, y + 60, 5, 1.4, '#2a2030'); g.restore(); }); L.over.push(g => gooseFly(g, x, y, fl, -skein.dir, .8)); }
  }
  // the osprey: wide circles, a hover, a fold and a drop to the water, and up again with a fish
  function osprey(sp, k, [ax, ay, aw, ah], t, inView, L, st) {
    const s = k * 7 + 3, cyc = 70, ph = ((t + hash(s, 1, 91) * cyc) % cyc) / cyc, hx = ax + aw * (.5 + .4 * Math.sin(t * .011 + s)), hy = ay + ah * (.82 + .1 * Math.cos(t * .017 + s));
    let x, y, alt, dive = 0; const a = t * .22 + s;
    if (ph < .82) { x = hx + Math.cos(a) * 110; y = hy + Math.sin(a) * 40; alt = 46 + Math.sin(t * .3) * 6; }
    else { const q = (ph - .82) / .18; x = hx + Math.cos(a) * 110 * (1 - q * .2); y = hy + Math.sin(a) * 50; dive = q < .45 ? q / .45 : 1 - (q - .45) / .55; alt = 46 * (1 - dive) + 3; if (q > .43 && q < .5 && inView(x, y, 40)) L.under.push(g => splash(g, x, y, (q - .43) / .07)); }
    birdsAt[k] = { x, y: y - alt };
    if (!inView(x, y - alt, 80) && !inView(x, y, 40)) return;
    L.under.push(g => { g.save(); g.globalAlpha = .09 * (1 - dive * .3); fillEll(g, x + alt * .35, y + alt * .2, 9 - dive * 4, 2.4, '#1a2030'); g.restore(); });
    L.over.push(g => ospreyBird(g, x, y - alt, t, dive, ph > .91));
  }
  // draw one animal where it is
  function drawAgent(A, sc, t, night, L, inView) {
    const sp = A.sp, kind = sp.kind; if (A.mode === 'hidden') { if (A.splash && t - A.splash < 1.2 && inView(A.x, A.y)) { const k = (t - A.splash) / 1.2; L.under.push(g => splash(g, A.x, A.y - 8, k)); } return; }
    if (!inView(A.x, A.y - A.z, 60)) return;
    const x = A.x, y = A.y, f = A.face, se = curSe;
    const pose = A.mode === 'alert' ? 'alert' : A.mode === 'flee' ? 'run' : A.mode === 'walk' || A.mode === 'leave' ? 'walk' : A.idle || 'stand';
    switch (kind) {
      case 'deer': L.items.push({ z: y, drawPerson: g => { shadow(g, x + 2, y + 1, (A.fawn ? 8 : 13), 2.4, .24); deer(g, x, y, f, pose, A.ph, t, A.seed, { season: se, buck: A.buck && (se === 'autumn' || se === 'winter'), fawn: A.fawn && se === 'summer', young: A.young, flag: A.mode === 'flee' || (A.mode === 'alert' && A.t < .6) }); } });
        if (night > .4 && A.mode === 'alert') L.glow.push(g => eyes(g, x + f * (A.young ? 7 : 11), y - (A.young ? 15 : 23), .7)); break;
      case 'rabbit': L.items.push({ z: y, drawPerson: g => { shadow(g, x, y + .5, 4.5, 1.2, .2); rabbit(g, x, y, f, pose, A.ph, t, A.seed, A.mode === 'flee'); } }); break;
      case 'fox': L.items.push({ z: y, drawPerson: g => { shadow(g, x, y + .5, 9, 1.8, .22); fox(g, x, y, f, pose, A.ph, t, A.seed, A.t); } }); if (night > .4 && A.mode === 'alert') L.glow.push(g => eyes(g, x + f * 9, y - 9, .8)); break;
      case 'raccoon': L.items.push({ z: y + .6, drawPerson: g => { shadow(g, x, y + .5, 6.5, 1.5, .22); raccoon(g, x, y, f, pose, A.ph, t, A.seed); } }); if (night > .3) L.glow.push(g => eyes(g, x + f * 5, y - (pose === 'rear' ? 11 : 6), .55)); break;
      case 'sandpiper': case 'plover': L.items.push({ z: y, drawPerson: g => shorebird(g, x, y, f, A.z, A.ph, t, A.seed, kind === 'plover', A.run || 0, A.peck || pose === 'probe' && Math.sin(t * 5 + A.seed * 20) > .5) }); if (A.z > 3) L.under.push(g => { g.save(); g.globalAlpha = .14; fillEll(g, x, y + 1, 3, .8, '#2a2030'); g.restore(); }); break;
      case 'crab': case 'fiddler': L.items.push({ z: y - 2, drawPerson: g => crab(g, x, y, A.ph, t, A.seed, kind === 'fiddler', A.mode === 'hole' ? clamp(A.t / .45, 0, 1) : 0) }); break;
      case 'swan': L.under.push(g => swan(g, x, y, f, pose, A.ph, t, A.seed, A.young, A.mode === 'flee' || A.mode === 'walk')); break;
      case 'mallard': if (A.mode === 'fly') L.over.push(g => duckFly(g, x, y - A.z, A.ph, f, A.hen)); else L.under.push(g => mallard(g, x, y, f, pose, A.ph, t, A.seed, A.hen, A.mode === 'flee' || A.mode === 'walk')); break;
      case 'goose': if (A.mode === 'fly') { L.under.push(g => { g.save(); g.globalAlpha = .1; fillEll(g, x + A.z * .3, y + A.z * .2, 7, 1.6, '#2a2030'); g.restore(); }); L.over.push(g => gooseFly(g, x, y - A.z, Math.sin(A.ph), A.fx > 0 ? 1 : -1, 1)); }
        else L.items.push({ z: y, drawPerson: g => { shadow(g, x, y + .5, 8, 1.6, .2); goose(g, x, y, f, pose, A.ph, t, A.seed); } }); break;
      case 'seal': L.items.push({ z: y + 2, drawPerson: g => seal(g, x, y, f, pose, A.ph, t, A.seed, A.mode === 'water') }); break;
      case 'sealhead': L.under.push(g => sealHead(g, x, y, t, A.seed)); break;
      case 'squirrel': if (A.mode === 'climb' || A.mode === 'descend') L.items.push({ z: A.tree.y + .8, drawPerson: g => squirrelUp(g, x, y - A.z, t, A.mode === 'descend', A.z / A.trunk) });
        else L.items.push({ z: y, drawPerson: g => { shadow(g, x, y + .4, 3, .8, .2); squirrel(g, x, y, f, pose, A.ph, t, A.seed, A.mode === 'flee'); } }); break;
      case 'songbird': if (A.mode === 'fly') L.over.push(g => birdFly(g, x, y - A.z, A.ph, f, A.bird, se)); else L.items.push({ z: y, drawPerson: g => songbird(g, x, y, f, pose, A.ph, t, A.seed, A.bird, se) }); break;
      case 'horse': L.items.push({ z: y, drawPerson: g => { shadow(g, x + 3, y + 1, 19, 3, .26); horse(g, x, y, f, A.mode === 'walk' ? 'walk' : A.idle || 'graze', A.ph, t, A.seed, A.look, se === 'winter' ? A.rug : null); } }); break;
    }
  }
}

// ================================================================== the drawings (side views, facing right; flipped for left)
const leg = (g, x0, y0, x1, y1, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
const leg2 = (g, x0, y0, kx, ky, x1, y1, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(kx, ky); g.lineTo(x1, y1); g.stroke(); };
function eyes(g, x, y, a) { g.save(); g.globalCompositeOperation = 'lighter'; const G = g.createRadialGradient(x, y, 0, x, y, 3.5); G.addColorStop(0, `rgba(220,255,200,${.8 * a})`); G.addColorStop(1, 'rgba(220,255,200,0)'); g.fillStyle = G; g.fillRect(x - 4, y - 4, 8, 8); g.fillStyle = `rgba(250,255,230,${a})`; g.fillRect(x - .5, y - .5, 1, 1); g.restore(); }
function splash(g, x, y, k) { if (k < 0 || k > 1) return; g.save(); g.strokeStyle = `rgba(255,255,255,${(1 - k) * .7})`; g.lineWidth = .7; for (const r of [1, .6]) { g.beginPath(); g.ellipse(x, y, 2 + k * 12 * r, (2 + k * 12 * r) * .4, 0, 0, 7); g.stroke(); }
  g.fillStyle = `rgba(255,255,255,${(1 - k) * .8})`; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; g.fillRect(x + Math.cos(a) * k * 7, y - Math.sin(k * Math.PI) * 6 + Math.sin(a) * k * 2, .8, .8); } g.restore(); }

// white-tailed deer: a russet summer coat (grey-brown in winter), white throat and belly, the white flag of a tail
function deer(g, x, y, f, pose, ph, t, seed, o) {
  const s = o.fawn || o.young ? .64 : o.buck ? 1.05 : 1, coat = COATS.deer[o.season] || '#a86a3a', dark = '#5a3a26', belly = '#efe6d6';
  g.save(); g.translate(x, y); g.scale(f * s, s);
  const run = pose === 'run', walk = pose === 'walk', graze = pose === 'graze', alert = pose === 'alert';
  const by = run ? -15 - Math.abs(Math.sin(ph)) * 4 : -14, sw = walk ? Math.sin(ph) * .45 : 0;
  // legs: far pair darker, then body, then the near pair
  const legs = near => { const c = near ? shade2(coat, .78) : shade2(coat, .55);
    if (run) { const ext = Math.sin(ph); leg2(g, -7, by + 3, -9 - ext * 3, by + 8, -12 - ext * 6, by + 14 - Math.max(0, ext) * 3, 1.5, c); leg2(g, 7, by + 3, 10 + ext * 3, by + 8, 13 + ext * 6, by + 13 + Math.max(0, -ext) * 2, 1.4, c); return; }
    const a = near ? sw : -sw; fillEll(g, -7.5 + (near ? 1 : -1), by + 2.6, 2.6, 3.4, c); leg2(g, -7 + (near ? 1 : -1), by + 4, -8.4 + a * 3, -5.5, -7 + a * 6, 0, 1.1, c); leg2(g, 7 + (near ? 1 : -1), by + 3, 7.6 - a * 2, -6, 7 - a * 5, 0, 1.05, c);
    g.fillStyle = '#2a2018'; g.fillRect(-7.6 + a * 6, -.9, 1.4, .9); g.fillRect(6.4 - a * 5, -.9, 1.4, .9); };
  legs(false);
  fillEll(g, 0, by, 10.5, 4.6, coat); fillEll(g, 1, by + 2.6, 7.5, 1.8, belly); fillEll(g, -2, by - 2.6, 7, 1.6, shade2(coat, 1.12)); // body, belly, a sheen along the back
  if (o.fawn) { g.fillStyle = 'rgba(255,250,240,.85)'; for (let i = 0; i < 9; i++) g.fillRect(-7 + i * 1.7, by - 2 + Math.sin(i * 2.1) * 1.4, 1, 1); }
  // the tail: down and brown, or up, the white underside flashing
  if (o.flag) { g.fillStyle = '#fbf8f2'; g.beginPath(); g.moveTo(-10, by - 1); g.quadraticCurveTo(-15, by - 7, -12, by - 9); g.quadraticCurveTo(-10, by - 5, -9, by - 2); g.fill(); fillEll(g, -9.5, by + .5, 2.4, 3, '#fbf8f2'); }
  else { fillEll(g, -10.6, by - 1, 1.2, 2.2, dark, .35); fillEll(g, -10.2, by + .4, .8, 1.3, belly, .3); }
  legs(true);
  // neck and head: a long tapering muzzle, big ears held out, a white patch at the throat
  const flick = Math.sin(t * 1.3 + seed * 20) > .93 ? .5 : 0;
  let hx = 12, hy = by - 9, rot = -.15; if (graze) { const up = Math.sin(t * .4 + seed * 9) > .75; hx = up ? 12.5 : 13; hy = up ? by - 7 : -3.4; rot = up ? -.1 : 1.15; } if (run) { hx = 13; hy = by - 7; rot = .1; } if (alert) { hx = 11; hy = by - 11.5; rot = -.25; }
  g.fillStyle = coat; g.beginPath(); g.moveTo(5, by - 3.2); g.quadraticCurveTo(8, by - 6, hx - 1.4, hy - 1); g.lineTo(hx + .6, hy + 1.4); g.quadraticCurveTo(9.6, by - 1, 8.6, by + 1.6); g.closePath(); g.fill();
  g.strokeStyle = shade2(coat, .8); g.lineWidth = .5; g.beginPath(); g.moveTo(5.4, by - 3.3); g.quadraticCurveTo(8.2, by - 6.2, hx - 1.2, hy - 1.2); g.stroke(); // the line of the neck
  const turned = o.turn; g.save(); g.translate(hx, hy); g.rotate(rot);
  if (!turned) {
    g.fillStyle = coat; g.beginPath(); g.ellipse(-.2, 0, 2.6, 2.1, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(-.4, -1.8); g.quadraticCurveTo(3.2, -1.4, 5.2, .2); g.quadraticCurveTo(5.4, 1.2, 4.6, 1.5); g.quadraticCurveTo(2, 2.2, -.6, 1.9); g.fill(); // skull and muzzle
    g.fillStyle = shade2(coat, .72); g.beginPath(); g.moveTo(.6, -1.6); g.quadraticCurveTo(3, -1.3, 4.6, -.2); g.lineTo(4.4, .2); g.quadraticCurveTo(2.6, -.6, .6, -.9); g.fill(); // the darker bridge of the nose
    fillEll(g, 4.9, .5, .9, .8, '#241a16'); fillEll(g, 3.4, 1.5, 1.4, .45, '#f4ece0'); fillEll(g, -.2, 2.4, 1.6, .9, '#f4ece0'); // nose, white muzzle band, the throat patch
    fillEll(g, .9, -.5, .75, .7, '#140e0c'); g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(1, -.9, .35, .35); fillEll(g, .9, -.5, 1.1, 1, 'rgba(244,236,224,.35)');
  } else { fillEll(g, -.4, .2, 2.4, 2.4, coat); fillEll(g, -.4, 1.8, 1.3, 1, '#f4ece0'); fillEll(g, -.4, 1.6, .8, .6, '#241a16'); g.fillStyle = '#140e0c'; g.fillRect(-1.9, -.6, .8, .8); g.fillRect(.6, -.6, .8, .8); }
  for (const [ex, er] of turned ? [[-2.4, -.9], [1.6, .9]] : [[-1.2, -.5 - flick]]) { g.save(); g.translate(ex, -1.3); g.rotate(er - (alert ? .35 : .05)); g.fillStyle = shade2(coat, .92); g.beginPath(); g.ellipse(-1.6, -1.4, 1.3, 2.7, -.5, 0, 7); g.fill(); fillEll(g, -1.5, -1.3, .6, 1.8, '#ead8c8', -.5); g.restore(); }
  if (o.buck) { g.strokeStyle = '#d8c8a8'; g.lineWidth = .8; g.lineCap = 'round'; g.beginPath(); g.moveTo(-.6, -1.8); g.quadraticCurveTo(-3, -6, 1.5, -7.5); g.moveTo(-1.5, -4.6); g.lineTo(-1.2, -7); g.moveTo(-.2, -5.8); g.lineTo(.4, -8); g.moveTo(.4, -1.8); g.quadraticCurveTo(-1, -5.4, 3, -6.6); g.stroke(); }
  g.restore(); g.restore();
}
function shade2(c, k) { const n = parseInt(c.slice(1), 16), r = n >> 16 & 255, gg = n >> 8 & 255, b = n & 255, f = v => Math.round(clamp(k >= 1 ? v + (255 - v) * (k - 1) : v * k, 0, 255)); return `rgb(${f(r)},${f(gg)},${f(b)})`; }

// the Dunns' horses: a bay, a chestnut with a flaxen mane, a dapple grey; a rug in winter; tails swishing at flies
function horse(g, x, y, f, pose, ph, t, seed, L, rug) {
  g.save(); g.translate(x, y); g.scale(f, 1); const c = L.c, by = -21, sw = pose === 'walk' ? Math.sin(ph) * .35 : 0, graze = pose === 'graze';
  const legs = near => { const k = near ? 1 : .7, lc = L.leg === L.c ? shade2(c, .85 * k) : shade2(L.leg, k + .1), a = near ? sw : -sw;
    for (const [x0, d] of [[-10, 1], [9, -1]]) { leg2(g, x0 + (near ? 1.2 : -1.2), by + 3, x0 + a * 4 * d + (near ? 1 : -1), -9, x0 + a * 7 * d + (near ? .6 : -.6), 0, 2.6, shade2(c, .8 * k)); leg2(g, x0 + a * 4 * d + (near ? 1 : -1), -9, x0 + a * 4 * d + (near ? 1 : -1), -8, x0 + a * 7 * d + (near ? .6 : -.6), -1, 2, lc);
      if (L.sock && near) leg(g, x0 + a * 7 * d + .6, -3, x0 + a * 7 * d + .6, -.6, 2, '#f4efe6'); g.fillStyle = '#2a2420'; g.fillRect(x0 + a * 7 * d - .7 + (near ? .6 : -.6), -1.2, 2.6, 1.2); } };
  legs(false);
  // tail, swishing
  const swish = Math.sin(t * 1.6 + seed * 10) * (Math.sin(t * .37 + seed * 4) > .3 ? .5 : .12);
  g.strokeStyle = L.mane; g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(-15, by - 2); g.quadraticCurveTo(-18 - swish * 3, by + 6, -16 + swish * 6, by + 14); g.stroke(); g.lineWidth = 1.2; g.beginPath(); g.moveTo(-15.5, by); g.quadraticCurveTo(-19 - swish * 4, by + 8, -18 + swish * 7, by + 15); g.stroke();
  fillEll(g, 0, by, 15.5, 6.4, c); fillEll(g, -9, by - .8, 6.6, 6, c); fillEll(g, 8, by, 7, 6.2, c); // barrel, quarters, shoulder
  fillEll(g, -2, by - 3.6, 11, 2, shade2(c, 1.15)); fillEll(g, 0, by + 4.3, 10, 1.6, shade2(c, .82)); // the light along the back, the shade under the belly
  if (L.dapple) { g.strokeStyle = 'rgba(160,156,150,.35)'; g.lineWidth = .4; for (let i = 0; i < 16; i++) { const a = hash(i, 3, 7) * 6.28, d = hash(i, 4, 7); g.beginPath(); g.arc(Math.cos(a) * 12 * d - 2, by + Math.sin(a) * 4.4 * d, .9, 0, 7); g.stroke(); } fillEll(g, 9, by - 2, 4, 3, 'rgba(120,116,110,.25)'); }
  if (rug) { g.fillStyle = rug; g.beginPath(); g.moveTo(-14, by - 4); g.quadraticCurveTo(0, by - 8, 11, by - 5); g.lineTo(12, by + 4); g.quadraticCurveTo(0, by + 7, -13, by + 4); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(-13, by - 4.4, 24, 1); g.fillStyle = '#c8a060'; g.fillRect(-2, by + 3, 6, 1.2); }
  legs(true);
  // neck, mane, head
  let hx = 21, hy = by - 13, rot = .5; if (graze) { const up = Math.sin(t * .23 + seed * 7) > .82; hx = up ? 21 : 19; hy = up ? by - 12 : -4; rot = up ? .5 : 1.5; }
  g.fillStyle = c; g.beginPath(); g.moveTo(5, by - 5); g.quadraticCurveTo(hx - 6, hy - 4, hx - 1, hy - 1); g.lineTo(hx + 1, hy + 3); g.quadraticCurveTo(hx - 4, hy + 6, 11, by + 3); g.closePath(); g.fill();
  g.strokeStyle = L.mane; g.lineWidth = 2; g.beginPath(); g.moveTo(5, by - 5); g.quadraticCurveTo(hx - 6, hy - 4.6, hx - 2, hy - 2); g.stroke();
  g.save(); g.translate(hx, hy); g.rotate(rot - .5); fillEll(g, 2.4, 1.6, 5, 2.4, c, .7); fillEll(g, 4.5, 4.4, 2, 1.8, shade2(c, .7)); if (L.blaze) { g.strokeStyle = '#f4efe6'; g.lineWidth = .9; g.beginPath(); g.moveTo(1.4, -.4); g.lineTo(4.2, 3.6); g.stroke(); }
  g.fillStyle = '#121010'; g.fillRect(1, .2, 1, 1); fillEll(g, -.6, -2.6, .9, 2, shade2(c, .9), -.3); fillEll(g, .6, -2.4, .9, 2, c, .1);
  if (graze && rot > 1) { g.strokeStyle = '#4a7a3a'; g.lineWidth = .6; g.beginPath(); g.moveTo(5.4, 5.4); g.lineTo(6.6, 7); g.moveTo(4.8, 5.6); g.lineTo(5, 7.4); g.stroke(); }
  g.restore(); g.restore();
}
// the paddock fence: posts and two rails, weathered grey
export function paddockFence(L, sp, inView) {
  const [px, py, pw, ph] = sp.paddock.map(v => v * TS), runs = [[px, py, px + pw, py], [px, py + ph, px + pw, py + ph], [px, py, px, py + ph], [px + pw, py, px + pw, py + ph]];
  for (const [x0, y0, x1, y1] of runs) { if (y0 === y1) { if (!inView(px + pw / 2, y0, pw)) continue; L.items.push({ z: y0, drawPerson: g => railH(g, x0, x1, y0) }); }
    else for (let yy = y0; yy < y1; yy += 16) { const y2 = Math.min(y1, yy + 16); if (!inView(x0, y2, 60)) continue; L.items.push({ z: y2, drawPerson: g => railV(g, x0, yy, y2) }); } }
}
function post(g, x, y) { fillEll(g, x + 1.5, y + .5, 2.4, .9, 'rgba(40,30,30,.22)'); g.fillStyle = '#8a7a68'; g.fillRect(x - 1.1, y - 15, 2.2, 15); g.fillStyle = '#a89a86'; g.fillRect(x - 1.1, y - 15, 2.2, 1.2); g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(x + .4, y - 14, .7, 14); }
function railH(g, x0, x1, y) { g.fillStyle = 'rgba(40,30,30,.13)'; g.fillRect(x0, y + .2, x1 - x0, 1.4); for (const h of [12.5, 7]) { g.fillStyle = '#9a8c78'; g.fillRect(x0, y - h, x1 - x0, 1.6); g.fillStyle = '#b8ab96'; g.fillRect(x0, y - h, x1 - x0, .5); } for (let x = x0; x <= x1 + .1; x += 24) post(g, Math.min(x, x1), y); }
function railV(g, x, y0, y1) { g.fillStyle = '#9a8c78'; for (const h of [12.5, 7]) { g.beginPath(); g.moveTo(x - .8, y0 - h); g.lineTo(x + .8, y0 - h); g.lineTo(x + .8, y1 - h + 1.6); g.lineTo(x - .8, y1 - h + 1.6); g.fill(); } post(g, x, y1); }

function rabbit(g, x, y, f, pose, ph, t, seed, fleeing) {
  g.save(); g.translate(x, y); g.scale(f, 1); const hop = pose === 'walk' || fleeing ? Math.max(0, Math.sin(ph * 2)) : 0, up = hop * (fleeing ? 4 : 2.2), c = '#9a8068', sit = pose === 'sit';
  g.translate(0, -up); if (hop > .2) g.rotate(-.15 * Math.cos(ph * 2));
  fillEll(g, -1, -1, 2.6, 1.2, shade2(c, .8)); // haunch and hind foot
  fillEll(g, 0, sit ? -3.6 : -3, sit ? 3 : 3.6, sit ? 3 : 2.6, c); fillEll(g, .4, -1.6, 2.4, 1, '#d8ccbc');
  fillEll(g, -3.3, sit ? -2.6 : -3.4, 1.4, 1.3, '#fbf8f2'); // the cotton tail
  const hx = sit ? 2.4 : 3, hy = sit ? -6.6 : pose === 'nibble' ? -2.6 : -5; fillEll(g, hx, hy, 1.9, 1.6, c); g.fillStyle = '#1a1210'; g.fillRect(hx + .5, hy - .6, .7, .7);
  const tw = Math.sin(t * 18 + seed * 30) * .2, ears = pose === 'alert' || sit ? -.15 : fleeing ? .9 : .45;
  for (const k of [0, 1]) { g.save(); g.translate(hx - .6 - k * .5, hy - 1); g.rotate(-ears - k * .18 + tw * (k ? 1 : 0)); fillEll(g, 0, -2.6, .8, 2.6, shade2(c, k ? .85 : 1)); fillEll(g, .1, -2.4, .35, 1.8, '#e8c8b8'); g.restore(); }
  fillEll(g, hx + 1.7, hy + .4, .4, .35, '#7a5a50'); if (!fleeing && !sit) fillEll(g, 2.4, -.5, 1, .6, shade2(c, .85));
  g.restore();
}
function fox(g, x, y, f, pose, ph, t, seed, timer) {
  g.save(); g.translate(x, y); g.scale(f, 1); const c = '#c8602a', run = pose === 'run', walk = pose === 'walk', sit = pose === 'sit';
  let jump = 0; if (pose === 'pounce') { const q = ((t * .5 + seed) % 1); jump = q < .25 ? Math.sin(q / .25 * Math.PI) * 9 : 0; }
  g.translate(0, -jump); if (jump > 1) g.rotate(.35);
  const by = run ? -7 - Math.abs(Math.sin(ph)) * 2 : -6.5, sw = walk ? Math.sin(ph * 1.6) * .5 : 0;
  const legs = near => { const lc = near ? '#2a1c18' : '#1a1210'; if (sit) { leg(g, 3.6, by + 1, 3.8, 0, 1.2, lc); return; } if (run) { const e = Math.sin(ph); leg2(g, -4, by + 1, -5 - e * 2, by + 3.5, -7 - e * 4, by + 6.5, 1.1, lc); leg2(g, 4, by + 1, 5 + e * 2, by + 3.5, 7 + e * 4, by + 6, 1, lc); return; }
    const a = near ? sw : -sw; leg(g, -4, by + 1, -4 + a * 3, 0, 1.1, lc); leg(g, 4, by + 1, 4 - a * 3, 0, 1, lc); };
  legs(false);
  // the brush: long, full, white-tipped, carried low
  g.fillStyle = c; g.beginPath(); g.moveTo(-5, by - 1); g.quadraticCurveTo(-11, by + (sit ? 5 : 1) + Math.sin(t * 2 + seed) * .6, -15, by + (sit ? 7 : 4)); g.quadraticCurveTo(-10, by + (sit ? 8 : 4.5), -5, by + 1.5); g.fill();
  fillEll(g, -14.4, by + (sit ? 6.8 : 3.8), 1.8, 1.2, '#fbf8f2');
  if (sit) { fillEll(g, -1, by - 1, 4, 3.6, c); fillEll(g, 2.4, by - 3.2, 2.2, 3.4, '#f8f0e4'); } else { fillEll(g, 0, by, 6.5, 2.6, c); fillEll(g, 1.5, by + 1.6, 4, 1, '#f4ece0'); }
  legs(true);
  const hx = sit ? 3.6 : pose === 'sniff' ? 7.4 : 6.6, hy = sit ? by - 7 : pose === 'sniff' ? by + 4 : pose === 'pounce' && jump > 1 ? by + 3 : by - 3.4;
  fillEll(g, hx, hy, 2.4, 1.9, c); g.fillStyle = c; g.beginPath(); g.moveTo(hx + 1, hy - 1); g.lineTo(hx + 5, hy + .7); g.lineTo(hx + 1, hy + 1.6); g.fill(); // the long muzzle
  fillEll(g, hx + 1.6, hy + 1, 2, .7, '#f8f0e4'); fillEll(g, hx + 5, hy + .6, .5, .45, '#1a1210'); g.fillStyle = '#1a1210'; g.fillRect(hx + .9, hy - .9, .8, .7);
  for (const k of [0, 1]) { g.fillStyle = k ? '#2a1c18' : c; g.beginPath(); g.moveTo(hx - 1.6 + k * .9, hy - 1.2); g.lineTo(hx - 1.2 + k * .9, hy - 4.6 - (pose === 'alert' ? .6 : 0)); g.lineTo(hx + .2 + k * .9, hy - 1.4); g.fill(); }
  g.restore();
}
function raccoon(g, x, y, f, pose, ph, t, seed) {
  g.save(); g.translate(x, y); g.scale(f, 1); const c = '#80796f', rear = pose === 'rear', bob = Math.abs(Math.sin(ph * 2)) * .8;
  g.translate(0, -bob);
  // the ringed tail
  for (let i = 0; i < 5; i++) fillEll(g, -5.6 - i * 1.3, -3.4 + i * .5 + (rear ? 2 : 0), 1.5, 1.4, i % 2 ? '#2a2622' : '#a8a096');
  if (rear) { fillEll(g, 0, -6, 3.4, 4.6, c); fillEll(g, .8, -5, 2, 3, '#a8a096'); leg(g, 2.4, -8, 4, -7, 1, '#2a2622'); }
  else { fillEll(g, 0, -4.4, 5.4, 3.6, c); fillEll(g, -1, -6.4, 4, 1.4, '#9a9288'); for (const [lx, a] of [[-3.5, 1], [3, -1]]) leg(g, lx + Math.sin(ph * 2) * a, -2, lx + Math.sin(ph * 2) * a * 1.6, 0, 1.4, '#2a2622'); }
  const hx = rear ? 1.6 : pose === 'forage' ? 5.6 : 5, hy = rear ? -11 : pose === 'forage' ? -2.2 : -5.4;
  fillEll(g, hx, hy, 2.6, 2.2, '#b0a89c'); fillEll(g, hx + .8, hy - .1, 2, .9, '#1e1a18'); fillEll(g, hx + 2.2, hy + .7, 1.2, .8, '#e8e2d8'); fillEll(g, hx + 3.1, hy + .7, .45, .4, '#1a1210');
  fillEll(g, hx - .6, hy - .8, .9, .8, '#fbf8f2'); fillEll(g, hx - 1.4, hy - 2, 1, 1.1, c); fillEll(g, hx - 1.4, hy - 2, .5, .6, '#e8e2d8');
  g.restore();
}
function bin(g, x, y, open) { fillEll(g, x + 1, y + .5, 4.4, 1.3, 'rgba(40,30,30,.22)'); g.fillStyle = '#8c949a'; g.fillRect(x - 3.4, y - 9, 6.8, 9); g.fillStyle = '#a8b0b6'; for (let i = 0; i < 3; i++) g.fillRect(x - 3.4, y - 7.5 + i * 3, 6.8, .6); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x + 1.4, y - 9, 2, 9);
  if (open) { fillEll(g, x - 6, y - .6, 3.8, 1.3, '#9aa2a8'); fillEll(g, x, y - 9, 3.4, 1, '#3a3430'); fillEll(g, x + 4.2, y - .4, 1.4, .8, '#e8e0cc'); fillEll(g, x + 6, y - .2, 1, .6, '#c87a4a'); } else fillEll(g, x, y - 9.3, 3.8, 1.2, '#9aa2a8'); }
function shorebird(g, x, y, f, z, ph, t, seed, plover, run, peck) {
  g.save(); g.translate(x, y); if (z > 1) { g.translate(0, -z); g.scale(f, 1); flyer(g, ph, plover ? '#c8b494' : '#a8a49c', '#fbf9f4', 1); g.restore(); return; }
  g.scale(f, 1); fillEll(g, 0, .3, 2.4, .6, 'rgba(60,50,60,.16)');
  const lc = plover ? '#e8964a' : '#1a1a1c', a = run > .3 ? Math.sin(ph) : 0; leg(g, -.3, -2.2, -.3 + a * 1.4, 0, .45, lc); leg(g, .5, -2.2, .5 - a * 1.4, 0, .45, lc);
  fillEll(g, 0, -3, 2.6, 1.5, plover ? '#e0d0b0' : '#c4c0b8'); fillEll(g, .2, -2.4, 2.2, .9, '#fbf9f4'); fillEll(g, -2.4, -3.2, 1.2, .5, plover ? '#c8b898' : '#8a8680');
  const hx = peck ? 2.4 : 2, hy = peck ? -2.4 : -4.4; fillEll(g, hx, hy, 1.2, 1.05, plover ? '#e4d4b4' : '#d4d0c8'); fillEll(g, hx + .2, hy + .5, .9, .5, '#fbf9f4');
  if (plover) { g.fillStyle = '#1a1a1c'; g.fillRect(hx - 1.2, hy + .9, 2, .5); g.fillStyle = '#e8964a'; g.fillRect(hx + 1, hy, 1.1, .45); } else { leg(g, hx + 1, hy + .1, hx + (peck ? 2.6 : 2.8), hy + (peck ? 1.8 : .5), .4, '#1a1a1c'); }
  g.fillStyle = '#1a1a1c'; g.fillRect(hx + .2, hy - .4, .45, .45); g.restore();
}
function crab(g, x, y, ph, t, seed, fiddler, gone) {
  g.save(); g.translate(x, y); fillEll(g, 0, .4, 2.2, .7, 'rgba(50,40,40,.2)'); fillEll(g, 2.6, .6, 1, .4, 'rgba(40,28,24,.5)'); // its hole, close by
  if (gone > 0) { g.globalAlpha = 1 - gone; g.translate(gone * 2.6, gone * .6); g.scale(1 - gone * .5, 1 - gone * .5); }
  const c = fiddler ? '#5a4a3e' : '#dcc6a0', lw = Math.sin(ph) * .5;
  g.strokeStyle = shade2(c, .85); g.lineWidth = .35; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(s * 1.2, -.9 + i * .4); g.lineTo(s * (2.4 + (i % 2 ? lw : -lw)), -.2 + i * .5); g.lineTo(s * 2.8, .3 + i * .3); g.stroke(); }
  fillEll(g, 0, -1, 1.7, 1.1, c); fillEll(g, -.3, -1.3, 1.1, .5, shade2(c, 1.15));
  if (fiddler) { const wave = Math.max(0, Math.sin(t * 3 + seed * 20)); fillEll(g, 2.4, -1.8 - wave * 1.2, 1.5, .9, '#f2e8d0', -.4); fillEll(g, -1.8, -1.2, .5, .35, '#c89a6a'); }
  else { fillEll(g, 1.9, -1.4, .7, .5, c); fillEll(g, -1.9, -1.4, .7, .5, c); }
  g.fillStyle = '#1a1210'; g.fillRect(-.7, -2.4, .4, .7); g.fillRect(.3, -2.4, .4, .7); g.restore();
}
// on the water: a soft reflection, a wake when it moves
function wakeV(g, f, k, t) { g.strokeStyle = `rgba(255,255,255,${.4 * k})`; g.lineWidth = .5; for (let i = 0; i < 3; i++) { const d = 4 + i * 5 + ((t * 5) % 5); g.globalAlpha = 1 - i / 3; g.beginPath(); g.moveTo(-d * f - 2 * f, -d * .3); g.lineTo(-2 * f, 0); g.lineTo(-d * f - 2 * f, d * .3); g.stroke(); } g.globalAlpha = 1; }
function ripple(g, t, seed, r) { const p = (t * .5 + seed) % 1; g.strokeStyle = `rgba(255,255,255,${(1 - p) * .3})`; g.lineWidth = .4; g.beginPath(); g.ellipse(0, 0, r + p * r, (r + p * r) * .35, 0, 0, 7); g.stroke(); }
function swan(g, x, y, f, pose, ph, t, seed, young, moving) {
  g.save(); g.translate(x, y + Math.sin(t * .8 + seed * 9) * .3); const s = young ? .45 : 1; if (moving) wakeV(g, f, 1, t); else ripple(g, t, seed, 8 * s);
  g.scale(f * s, s); const c = young ? '#a8a4a0' : '#fbfaf6', sh = young ? '#8a8682' : '#dcdcd8';
  fillEll(g, 0, 2.6, 11, 1.4, 'rgba(255,255,255,.18)'); // its reflection
  if (pose === 'dabble') { fillEll(g, 0, -2, 7, 3, c); g.fillStyle = c; g.beginPath(); g.moveTo(-7, -3); g.lineTo(-11, -9); g.lineTo(-5, -4.6); g.fill(); fillEll(g, 6, 0, 2.6, 1, 'rgba(255,255,255,.4)'); g.restore(); return; } // tail up, head down under the water
  g.fillStyle = c; g.beginPath(); g.moveTo(-10, -2.4); g.quadraticCurveTo(-11, -6.6, -6, -6.2); g.quadraticCurveTo(2, -7.8, 7, -4); g.quadraticCurveTo(9, -1, 6, .2); g.lineTo(-8, .2); g.closePath(); g.fill(); // the body, wings raised a little
  fillEll(g, -2, -5.6, 6, 1.4, '#ffffff'); g.fillStyle = sh; g.beginPath(); g.moveTo(-8, -.6); g.quadraticCurveTo(0, 1, 6, -.6); g.lineTo(6, .2); g.lineTo(-8, .2); g.fill();
  const preen = pose === 'preen' && Math.sin(t * .6 + seed * 9) > 0;
  g.strokeStyle = c; g.lineWidth = 1.9; g.lineCap = 'round'; g.beginPath(); if (preen) { g.moveTo(5, -4); g.quadraticCurveTo(7, -12, 1, -8); } else { g.moveTo(5.4, -4); g.bezierCurveTo(8.6, -8, 4, -11, 6.4, -16); } g.stroke();
  const hx = preen ? 1 : 7, hy = preen ? -8 : -16.4; fillEll(g, hx, hy, 1.9, 1.4, c);
  if (!young) { g.fillStyle = '#e0702a'; g.beginPath(); g.moveTo(hx + 1.2, hy - .3); g.lineTo(hx + 4.2, hy + 1.2); g.lineTo(hx + 1.2, hy + 1); g.fill(); fillEll(g, hx + 1.3, hy - .2, .7, .6, '#1a1414'); }
  else { g.fillStyle = '#5a5654'; g.beginPath(); g.moveTo(hx + 1.2, hy - .3); g.lineTo(hx + 3.4, hy + 1); g.lineTo(hx + 1.2, hy + .9); g.fill(); }
  g.fillStyle = '#1a1414'; g.fillRect(hx - .3, hy - .5, .6, .6); g.restore();
}
function mallard(g, x, y, f, pose, ph, t, seed, hen, moving) {
  g.save(); g.translate(x, y + Math.sin(t * 1.1 + seed * 9) * .25); if (moving) wakeV(g, f, .7, t); else ripple(g, t, seed, 4); g.scale(f, 1);
  const body = hen ? '#8a6a4a' : '#b8b4ac'; fillEll(g, 0, 1.6, 5, .8, 'rgba(255,255,255,.15)');
  if (pose === 'dabble' && Math.sin(t * .9 + seed * 7) > -.2) { fillEll(g, 0, -1, 3.4, 1.6, body); g.fillStyle = hen ? '#6a4e36' : '#1a1a1a'; g.beginPath(); g.moveTo(-3, -1.4); g.lineTo(-5, -4.4); g.lineTo(-1.6, -2); g.fill(); if (!hen) { g.fillStyle = '#fbfaf6'; g.fillRect(-4.4, -3.6, 1, .8); } g.restore(); return; }
  fillEll(g, 0, -1.4, 4.4, 1.9, body); if (!hen) { fillEll(g, 2.6, -1.6, 2, 1.7, '#7a3a2a'); fillEll(g, -1, -2.4, 3, .8, '#8a8680'); g.fillStyle = '#1a1a1a'; g.fillRect(-4.6, -2.6, 1.4, 1.2); g.strokeStyle = '#1a1a1a'; g.lineWidth = .4; g.beginPath(); g.arc(-3.8, -3.4, .7, 0, 3.5); g.stroke(); }
  else { g.fillStyle = 'rgba(60,40,24,.5)'; for (let i = 0; i < 6; i++) g.fillRect(-2.6 + i, -2.4 + (i % 2) * .6, .6, .5); }
  g.fillStyle = hen ? '#4a5ab0' : '#3a4ab8'; g.fillRect(-1.6, -2, 1.8, .6); // the blue speculum
  const hx = 3.4, hy = -3.8; fillEll(g, hx, hy, 1.4, 1.2, hen ? '#7a5a3e' : '#1e5a32'); if (!hen) { g.strokeStyle = '#fbfaf6'; g.lineWidth = .4; g.beginPath(); g.moveTo(2.4, -2.8); g.lineTo(4.2, -2.6); g.stroke(); fillEll(g, hx - .2, hy - .5, .7, .4, '#2a8a52'); }
  g.fillStyle = hen ? '#d8902a' : '#e8c83a'; g.beginPath(); g.moveTo(hx + .9, hy - .2); g.lineTo(hx + 2.8, hy + .3); g.lineTo(hx + .9, hy + .6); g.fill(); g.fillStyle = '#121010'; g.fillRect(hx, hy - .5, .45, .45); g.restore();
}
function duckFly(g, x, y, ph, f, hen) { g.save(); g.translate(x, y); g.scale(f, 1); const w = Math.sin(ph) * 3.4; g.strokeStyle = hen ? '#7a5a3e' : '#9a968e'; g.lineWidth = 1.8; g.lineCap = 'round'; g.beginPath(); g.moveTo(-1, 0); g.lineTo(-3, -w); g.lineTo(-6, -w * .6); g.moveTo(1, 0); g.lineTo(-1, w * .3 - 1); g.stroke(); fillEll(g, 0, 0, 3.4, 1.2, hen ? '#8a6a4a' : '#b8b4ac'); fillEll(g, 3.6, -.4, 1.2, 1, hen ? '#7a5a3e' : '#1e5a32'); g.restore(); }
function goose(g, x, y, f, pose, ph, t, seed) {
  g.save(); g.translate(x, y); g.scale(f, 1); const sw = pose === 'walk' || pose === 'run' ? Math.sin(ph) * .5 : 0;
  leg(g, -.6, -4, -.6 + sw * 2, 0, .9, '#2a2622'); leg(g, 1, -4, 1 - sw * 2, 0, .9, '#2a2622');
  fillEll(g, 0, -6, 6.4, 3.2, '#8a7a66'); fillEll(g, 1.6, -4.6, 4, 1.6, '#d8d0c0'); fillEll(g, -5.4, -6.4, 2, 1.2, '#1e1a18'); fillEll(g, -4.6, -4.8, 1.6, .9, '#fbf8f2');
  g.strokeStyle = 'rgba(60,48,38,.5)'; g.lineWidth = .4; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-3.6 + i * 1.6, -8.2); g.quadraticCurveTo(-3 + i * 1.6, -6.6, -3.8 + i * 1.6, -5.2); g.stroke(); }
  const graze = pose === 'graze' && Math.sin(t * .5 + seed * 9) < .6, up = pose === 'sentinel' || pose === 'alert';
  const hx = graze ? 8 : up ? 6 : 7, hy = graze ? -1.4 : up ? -16 : -13;
  g.strokeStyle = '#1e1a18'; g.lineWidth = 1.7; g.lineCap = 'round'; g.beginPath(); g.moveTo(4.4, -7); g.quadraticCurveTo(graze ? 7 : 5.6, graze ? -5 : -10, hx - .6, hy + 1); g.stroke();
  fillEll(g, hx, hy, 1.7, 1.2, '#1e1a18'); g.fillStyle = '#fbf8f2'; g.beginPath(); g.ellipse(hx - .2, hy + .5, 1, .55, -.3, 0, 7); g.fill(); g.fillStyle = '#1e1a18'; g.fillRect(hx + 1, hy - .2, 1.8, .9);
  g.restore();
}
function gooseFly(g, x, y, fl, f, s) { g.save(); g.translate(x, y); g.scale(f * s, s); const w = fl * 4; g.strokeStyle = '#6a5e50'; g.lineWidth = 2; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(-1, 0); g.quadraticCurveTo(-1, -w * .6, -1.5, -w - 1); g.moveTo(1, 0); g.quadraticCurveTo(1.2, w * .4 - 1, 2, -w * .7 - 1); g.stroke();
  fillEll(g, -.5, 0, 4.4, 1.5, '#7a6c5c'); g.strokeStyle = '#1e1a18'; g.lineWidth = 1; g.beginPath(); g.moveTo(3.4, -.2); g.lineTo(7, -.6); g.stroke(); fillEll(g, 7.4, -.6, 1, .8, '#1e1a18'); fillEll(g, -4.6, 0, 1, .7, '#fbf8f2'); g.restore(); }
function seal(g, x, y, f, pose, ph, t, seed, going) {
  g.save(); g.translate(x, y); g.scale(f, 1); fillEll(g, 0, .6, 12, 2, 'rgba(40,30,40,.2)'); const ban = pose === 'banana' ? (Math.sin(t * .4 + seed * 9) + 1) / 2 : 0, wig = going ? Math.sin(ph * 4) * .8 : 0;
  const c = seed > .5 ? '#6e6c6a' : '#8a847a';
  g.fillStyle = c; g.beginPath(); g.moveTo(-11, -2 - ban * 4); g.quadraticCurveTo(-6, -7 + wig, 2, -6.4); g.quadraticCurveTo(7, -6, 8.6, -3 - ban * 3); g.quadraticCurveTo(9, 0, 4, 0); g.lineTo(-8, 0); g.quadraticCurveTo(-11, -.6, -11, -2 - ban * 4); g.fill();
  fillEll(g, -1, -1.4, 8, 1.4, shade2(c, 1.25)); g.fillStyle = 'rgba(40,36,36,.4)'; for (let i = 0; i < 12; i++) { g.beginPath(); g.arc(-8 + hash(i, 1, seed * 9 | 0) * 15, -5.2 + hash(i, 2, 3) * 3.6, .6, 0, 7); g.fill(); }
  g.fillStyle = shade2(c, .8); g.beginPath(); g.moveTo(-11, -2 - ban * 4); g.lineTo(-14, -4.4 - ban * 4); g.lineTo(-13.6, -.4 - ban * 3); g.closePath(); g.fill(); fillEll(g, 3, -.6, 1.6, .7, shade2(c, .7), .4);
  const hx = 9.4, hy = -4.4 - ban * 3.6; fillEll(g, hx, hy, 2.8, 2.4, c); fillEll(g, hx + 2.2, hy + .6, 1.3, 1, shade2(c, 1.15)); g.fillStyle = '#0e0c0c'; g.beginPath(); g.arc(hx + .8, hy - .7, .55, 0, 7); g.fill(); g.fillRect(hx + 2.8, hy + .2, .5, .5);
  g.strokeStyle = 'rgba(240,240,240,.6)'; g.lineWidth = .2; g.beginPath(); g.moveTo(hx + 2.6, hy + .9); g.lineTo(hx + 4.4, hy + .4); g.moveTo(hx + 2.6, hy + 1.1); g.lineTo(hx + 4.4, hy + 1.4); g.stroke(); g.restore(); }
function sealHead(g, x, y, t, seed) { const per = 14 + seed * 8, p = ((t + seed * 40) % per) / per; if (p > .72) { if (p < .76) { g.save(); splash(g, x, y, (p - .72) / .04); g.restore(); } return; } // up, looking about, then under again
  const up = Math.min(1, p / .05, (.72 - p) / .05); g.save(); g.translate(x + Math.sin(t * .2 + seed * 9) * 6, y); ripple(g, t, seed, 4); g.globalAlpha = up; fillEll(g, 0, -1.6 * up, 2.6, 2.3, '#5e5c5a'); fillEll(g, 1.6, -1.2 * up, 1.2, 1, '#7a7672');
  g.fillStyle = '#0e0c0c'; g.fillRect(.4, -2.6 * up, .55, .55); g.fillRect(-1, -2.6 * up, .55, .55); fillEll(g, 0, .2, 3.2, .7, 'rgba(255,255,255,.25)'); g.restore(); }
function squirrel(g, x, y, f, pose, ph, t, seed, fleeing) {
  g.save(); g.translate(x, y); g.scale(f, 1); const c = '#8c8a86', b = (pose === 'walk' || fleeing) ? Math.max(0, Math.sin(ph * 2.4)) * 2 : 0, sit = pose === 'sit' || pose === 'nibble';
  g.translate(0, -b);
  // the tail: a big grey question mark, flicking
  const fl = Math.sin(t * 6 + seed * 20) > .7 ? .4 : 0; g.fillStyle = shade2(c, 1.1); g.beginPath(); g.moveTo(-1.8, -1.6); g.bezierCurveTo(-6 - fl, -2, -6.4, -8, -3.4 - fl, -9.4); g.bezierCurveTo(-2, -10, -1.2, -8.6, -2.6, -8); g.bezierCurveTo(-4.4, -6.6, -3.4, -3.4, -.6, -2.6); g.fill();
  g.strokeStyle = 'rgba(240,236,230,.6)'; g.lineWidth = .35; g.beginPath(); g.moveTo(-2, -2); g.bezierCurveTo(-6.4 - fl, -2.6, -6.6, -8.6, -3.4 - fl, -9.8); g.stroke();
  if (sit) { fillEll(g, 0, -3.4, 2, 2.8, c); fillEll(g, .8, -3, 1.1, 2, '#f0ece4'); fillEll(g, .9, -6.4, 1.6, 1.4, c); if (pose === 'nibble') { fillEll(g, 2.2, -4.8, .8, .8, '#8a5a2a'); } }
  else { fillEll(g, 0, -2.2, 3, 1.7, c); fillEll(g, .4, -1.4, 2, .6, '#f0ece4'); fillEll(g, 3, -3.2, 1.5, 1.3, c); leg(g, -1.6, -1, -2.4 - Math.sin(ph * 2.4), 0, .7, shade2(c, .8)); leg(g, 1.8, -1, 2.4 + Math.sin(ph * 2.4), 0, .6, shade2(c, .8)); }
  const hx = sit ? .9 : 3, hy = sit ? -6.4 : -3.2; g.fillStyle = '#121010'; g.fillRect(hx + .4, hy - .5, .55, .55); fillEll(g, hx - .5, hy - 1.4, .5, .8, c); g.restore();
}
function squirrelUp(g, x, y, t, down, k) { g.save(); g.translate(x, y); g.globalAlpha = Math.min(1, (1 - k) * 4 + .1); const c = '#8c8a86'; if (down) g.scale(1, -1);
  fillEll(g, 0, 0, 1.4, 2.8, c); fillEll(g, 0, -3.2, 1.2, 1.2, c); g.fillStyle = shade2(c, 1.1); g.beginPath(); g.moveTo(0, 2.2); g.bezierCurveTo(2.6 + Math.sin(t * 9), 4, 1.4, 7.6, -.4, 8); g.bezierCurveTo(.6, 6, 1, 4, -.6, 2.4); g.fill();
  const a = Math.sin(t * 16) * .8; leg(g, -1.2, -1, -2.2, -1.4 + a, .6, '#6a6864'); leg(g, 1.2, -1, 2.2, -1.4 - a, .6, '#6a6864'); leg(g, -1.2, 1.4, -2, 2 - a, .6, '#6a6864'); leg(g, 1.2, 1.4, 2, 2 + a, .6, '#6a6864'); g.restore(); }
const BIRDS = { robin: { back: '#5e5650', breast: '#d0602a', head: '#2a2624' }, cardinal: { back: '#b8222a', breast: '#d02a30', head: '#c8262c', crest: true, mask: true }, sparrow: { back: '#8a6a4a', breast: '#d8ccb8', head: '#7a5a3a', streak: true }, junco: { back: '#5a5e66', breast: '#f2f0ec', head: '#4a4e56' } };
const birdOf = (b, se) => (se === 'winter' ? ['cardinal', 'junco', 'sparrow'] : se === 'autumn' ? ['sparrow', 'robin', 'cardinal'] : ['robin', 'sparrow', 'robin'])[b || 0];
function songbird(g, x, y, f, pose, ph, t, seed, b, se) {
  const B = BIRDS[birdOf(b, se)]; g.save(); g.translate(x, y); g.scale(f, 1); const hop = pose === 'walk' ? Math.max(0, Math.sin(ph * 3)) * 1.6 : 0, peck = pose === 'peck' && Math.sin(t * 6 + seed * 30) > .4;
  fillEll(g, 0, .3, 2, .5, 'rgba(50,40,50,.16)'); g.translate(0, -hop); leg(g, 0, -1.4, -.2, 0, .35, '#6a5a50'); leg(g, .7, -1.4, .7, 0, .35, '#6a5a50');
  g.fillStyle = B.back; g.beginPath(); g.moveTo(-1.6, -2.4); g.lineTo(-3.8, -2.8); g.lineTo(-3.6, -2); g.closePath(); g.fill(); // tail
  fillEll(g, 0, -2.4, 2.1, 1.4, B.back); fillEll(g, .6, -1.9, 1.5, .9, B.breast); if (B.streak) { g.fillStyle = 'rgba(80,56,36,.5)'; g.fillRect(.2, -2.2, .4, .3); g.fillRect(.9, -1.7, .4, .3); }
  const hx = peck ? 2 : 1.6, hy = peck ? -1.6 : -3.6; fillEll(g, hx, hy, 1.1, 1, B.head); if (B.crest) { g.fillStyle = B.head; g.beginPath(); g.moveTo(hx - .8, hy - .4); g.lineTo(hx - 1.2, hy - 2); g.lineTo(hx + .2, hy - .8); g.fill(); }
  if (B.mask) { g.fillStyle = '#1a1414'; g.fillRect(hx + .1, hy - .3, .9, .7); }
  g.fillStyle = B.crest ? '#e8902a' : '#d8a038'; g.beginPath(); g.moveTo(hx + .8, hy - .3); g.lineTo(hx + 2, hy + .1); g.lineTo(hx + .8, hy + .4); g.fill(); g.fillStyle = '#0e0c0c'; g.fillRect(hx + .1, hy - .5, .45, .45); g.restore(); }
function birdFly(g, x, y, ph, f, b, se) { const B = BIRDS[birdOf(b, se)]; g.save(); g.translate(x, y); g.scale(f, 1); flyer(g, ph * 1.4, B.back, B.breast, .8); g.restore(); }
// a small bird in flight, from a little above: two pointed wings beating, a pale stripe along them, the body between
function flyer(g, ph, back, belly, s) { g.scale(s, s); const w = Math.sin(ph), up = w * 3.2;
  for (const k of [-1, 1]) { g.fillStyle = back; g.beginPath(); g.moveTo(.6, -.4 * k); g.quadraticCurveTo(-.4, (-2.6 - up * .4) * k, -1.6, (-4.2 - up) * k); g.quadraticCurveTo(-1.2, (-1.8 - up * .3) * k, -1.6, -.3 * k); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = .35; g.beginPath(); g.moveTo(.1, -.6 * k); g.quadraticCurveTo(-.6, (-2 - up * .3) * k, -1.3, (-3.4 - up * .8) * k); g.stroke(); }
  fillEll(g, 0, 0, 2.4, .95, back); fillEll(g, .2, .35, 1.8, .5, belly); fillEll(g, 2.2, -.1, .9, .75, back); g.fillStyle = '#1a1a1c'; g.fillRect(3, -.15, 1, .3); g.fillStyle = back; g.beginPath(); g.moveTo(-2.2, -.5); g.lineTo(-3.6, 0); g.lineTo(-2.2, .5); g.fill(); }
function monarch(g, x, y, t, s) { const w = Math.abs(Math.sin(t * (Math.sin(t * .7 + s) > .2 ? 10 : 3) + s)) * 2.6 + .3; g.save(); g.translate(x, y); g.rotate(Math.sin(t * .8 + s) * .3); fillEll(g, 0, 13, 1.6, .5, 'rgba(40,30,40,.1)');
  for (const k of [-1, 1]) { g.fillStyle = '#e8781e'; g.beginPath(); g.ellipse(k * w * .7, -.6, w, 1.9, k * .3, 0, 7); g.fill(); g.fillStyle = '#d86a1a'; g.beginPath(); g.ellipse(k * w * .55, 1, w * .7, 1.2, -k * .2, 0, 7); g.fill();
    g.strokeStyle = '#1a1210'; g.lineWidth = .35; g.beginPath(); g.ellipse(k * w * .7, -.6, w, 1.9, k * .3, 0, 7); g.stroke(); if (w > 1.4) { g.fillStyle = '#fbf8f2'; g.fillRect(k * (w * 1.4) - .2, -1.2, .4, .4); } }
  g.fillStyle = '#1a1210'; g.fillRect(-.3, -1.6, .6, 3); g.restore(); }
function ospreyBird(g, x, y, t, dive, fish) { // from below and a little above: long bent wings, white underneath, dark wrist patches
  g.save(); g.translate(x, y); const fold = dive > .2 ? Math.min(1, dive * 1.4) : 0, fl = fold ? 0 : Math.sin(t * 2.4) * (Math.sin(t * .4) > .5 ? 1 : .2), span = 16 * (1 - fold * .6);
  g.strokeStyle = '#4a3a30'; g.lineWidth = 2.6; g.lineCap = 'round'; g.lineJoin = 'round';
  for (const k of [-1, 1]) { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(k * span * .35, -2.6 - fl * 2, k * span * .55, -1.6 - fl * 2); g.quadraticCurveTo(k * span * .8, -.6 - fl, k * span, 1.4 - fl); g.stroke(); }
  g.strokeStyle = '#f2ede4'; g.lineWidth = 1.2; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(k * 1.5, .3); g.quadraticCurveTo(k * span * .35, -1.6 - fl * 2, k * span * .5, -.9 - fl * 2); g.stroke(); fillEll(g, k * span * .55, -1.4 - fl * 2, .9, .6, '#2a2220'); }
  fillEll(g, 0, .6, 1.8, 4, '#f2ede4'); fillEll(g, 0, -3.4, 1.4, 1.4, '#f6f2ea'); g.fillStyle = '#2a2220'; g.fillRect(-1.2, -3.8, 2.4, .5); fillEll(g, 0, 4.6, 1.6, 1.2, '#6a5a4a');
  if (fish) { fillEll(g, 0, 6.4, .9, 2.4, '#a8b4b8'); } g.restore(); }
