// Passers-by: the crowd that makes a summer afternoon look like one. Not characters (you can't talk to them,
// they have no lives): people on the towels nobody else is using, swimmers and paddlers in the shallows,
// strollers along the waterline, the sidewalks and the bay walk, little groups chatting on the green. They
// borrow the looks and wardrobes of the background cast (each dresses from it in their own way), keep to the
// hours and seasons a crowd would, step round anything in their way and wait for anyone standing in it.
// Driven by world.ambient.crowds (tiles): see data/SCHEMA.md.
import { TS, hash, clamp } from '../core/util.js';
import { dress } from './people.js';

export function makeExtras(G, world) {
  const A = world.ambient?.crowds, scene = world.ambient?.scene; if (!A) return { here: () => [] };
  let made = null, season = null; const spotsOf = id => (world.places.find(p => p.id === id)?.spots || []).filter(s => Array.isArray(s) && s[2] === 'lie');
  function build(se) {
    const pool = Object.values(G.people).filter(p => !p.def.core && p.src && p.def.wardrobe?.length); if (!pool.length) return;
    made = []; season = se;
    A.forEach((C, ci) => { const towels = C.kind === 'towel' ? spotsOf(C.place) : null;
      for (let k = 0; k < (towels ? Math.min(C.n, towels.length) : C.n); k++) {
        const base = pool[Math.floor(hash(ci, k, 5) * pool.length)];
        const e = { id: `extra_${ci}_${k}`, extra: true, def: base.def, src: base.src, sex: base.sex, keepHair: base.keepHair, makeup: base.makeup, wet: false, crowd: C, k,
          x: 0, y: 0, face: 'down', step: 0, moving: false, pose: 'stand', u: hash(ci, k, 6), dir: hash(ci, k, 7) > .5 ? 1 : -1, wait: 0 };
        dress(e, C.dress || 'day', se); G.loadSource(e.src);
        if (towels) { const s = towels[Math.floor(hash(ci, k, 8) * towels.length * 7) % towels.length]; if (made.some(o => o.towel === s)) continue; e.towel = s; }
        e.goal = { act: C.act || (C.pose === 'dance' ? 'dance' : C.kind === 'room' || C.kind === 'spots' ? 'drink' : null) };
        made.push(e); } });
  }
  const sceneOf = C => (C.place || C.near) ? world.places.find(p => p.id === (C.place || C.near))?.scene : scene;
  // a place in a room for one of a crowd: 'room' scatters them over an open floor area (never on furniture, never
  // two on one spot); 'spots' uses a place's named seats and spots
  function placeIn(sc, C, e) {
    if (C.kind === 'spots') { const pl = world.places.find(p => p.id === C.place), list = (pl?.spots || []).map(s => Array.isArray(s) ? s : sc.spots?.[s]).filter(Boolean); if (!list.length) return null;
      const s = list[e.k % list.length]; if (made.some(o => o !== e && o.pos && o.crowd.place === C.place && o.pos.k === e.k % list.length)) return null; const r = [(s[0] + .5) * TS, (s[1] + .5) * TS + 4, C.pose || (s[2] === 'work' ? 'stand' : s[2] === 'lie' ? 'lie' : s[2] === 'sit' ? 'sit' : 'stand'), s[3] || C.face]; r.k = e.k % list.length; return r; }
    if (!C.area && C.near) { const pl = world.places.find(p => p.id === C.near), pts = (pl?.spots || []).map(s => Array.isArray(s) ? s : sc.spots?.[s]).filter(Boolean); if (!pts.length) return null; // the floor around a place's own spots
      C.rooms = new Set(pts.map(p => sc.roomOf?.(p[0], p[1])?.name).filter(Boolean)); // and never out of the room those spots are in
      const m = C.margin ?? 2, xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.max(1, Math.min(...xs) - m), y0 = Math.max(1, Math.min(...ys) - m); C.area = [x0, y0, Math.min(sc.w - 1, Math.max(...xs) + m + 1) - x0, Math.min(sc.h - 1, Math.max(...ys) + m + 1) - y0]; }
    const [ax, ay, aw, ah] = C.area; for (let tries = 0; tries < 40; tries++) { const x = ax + hash(e.k, tries, 11) * aw, y = ay + hash(e.k, tries, 12) * ah, tx = Math.floor(x), ty = Math.floor(y);
      if (sc.solid?.[ty]?.[tx]) continue; if (C.rooms?.size && sc.roomOf && !C.rooms.has(sc.roomOf(tx, ty)?.name)) continue; const px = x * TS, py = y * TS + 4; if (made.some(o => o !== e && o.pos && Math.hypot(o.pos[0] - px, (o.pos[1] - py) * 1.4) < 11)) continue;
      return [px, py, C.pose || 'stand', ['down', 'left', 'right', 'up'][Math.floor(hash(e.k, 13, 13) * 4)]]; }
    return null;
  }
  const open = (sc, x, y) => { const tx = Math.floor(x / TS), ty = Math.floor(y / TS); return !sc.solid?.[ty]?.[tx]; };
  return {
    // everyone of the crowd who is out at this hour, placed and moving; dt in seconds
    here(sc, dt, clock, weather, people) {
      const se = clock.season(); if (!made || season !== se) build(se); if (!made) return [];
      const t = performance.now() / 1000, out = [], party = G.partyPlace?.();
      for (const e of made) { const C = e.crowd; if ((C.scene || sceneOf(C)) !== sc.id) continue;
        if (C.seasons && !C.seasons.includes(se)) continue; if (sc.outdoor && C.wet !== true && (weather === 'rain' || weather === 'snow')) continue;
        if (C.party && party !== C.party) continue; // only on the night it's the party
        // ==== MAP ==== lively streets: on their days only; the market's crowd only while it's on; little groups lingering
        // to talk, people at the café tables and on the benches, a busker playing for coins
        if (C.days && !C.days.includes(clock.weekday())) continue;
        if (C.kind === 'market' && !G.mapLife?.marketOn(C.market)) continue;
        if (C.kind === 'linger' || C.kind === 'market' || C.kind === 'busk' || C.kind === 'sit') { const list = C.spots.map(s => Array.isArray(s) ? s : sc.spots?.[s]).filter(Boolean); if (!list.length) continue; const s = list[e.k % list.length];
          if (made.some(o => o !== e && o.crowd === C && o.k % list.length === e.k % list.length && o.k < e.k)) continue; // one to a spot
          const sitting = C.kind === 'sit' || s[2] === 'sit', x = (s[0] + .5) * TS, y = (s[1] + .5) * TS + 4; if (people.some(p => !p.extra && Math.abs(p.x - x) < 9 && Math.abs(p.y - y) < 8)) continue;
          e.x = x; e.y = y; e.moving = false; e.pose = C.kind === 'busk' ? 'use' : sitting ? 'sit' : 'stand'; e.goal = { act: C.kind === 'busk' ? 'music' : C.kind === 'market' ? 'shop' : e.goal?.act };
          e.face = (typeof s[2] === 'string' && s[2] !== 'sit' && s[2] !== 'stand' ? s[2] : s[3]) || (C.kind === 'linger' ? (e.k % 2 ? 'left' : 'right') : 'down');
          if (C.kind === 'linger') e.chatting = true; out.push(e); continue; }
        // ==== /MAP ====
        const [h0, h1] = C.hours || [8, 20]; let h = clock.hour(); if (h1 > 24 && h < h1 - 24) h += 24; // a night that runs past midnight
        const span = h1 - h0, come = h0 + e.u * span * .25, go = h1 - (1 - e.u) * span * .25; if (h < come || h > go) continue; // they don't all arrive and leave as one
        if (C.kind === 'room' || C.kind === 'spots') { const pos = e.pos || (e.pos = placeIn(sc, C, e)); if (!pos) continue; const [x, y, pose, face] = pos;
          e.x = x; e.y = y; e.pose = pose; e.face = face || e.face || 'down'; e.moving = false; if (people.some(p => p !== e && !p.extra && Math.abs(p.x - x) < 8 && Math.abs(p.y - y) < 6)) continue; out.push(e); continue; }
        if (C.kind === 'towel') { const [x, y] = e.towel; e.x = (x + .5) * TS; e.y = (y + .5) * TS + 4; e.pose = 'lie'; e.face = 'down'; e.moving = false;
          if (people.some(p => Math.abs(p.x - e.x) < 10 && Math.abs(p.y - e.y) < 10)) continue; out.push(e); continue; }
        if (C.kind === 'swim') { const x0 = C.x[0] * TS, x1 = C.x[1] * TS; e.x = x0 + (x1 - x0) * e.u + Math.sin(t * .05 + e.k) * 30;
          let sy = Math.floor(C.from || 90); while (sy < 118 && !(sc.ground[sy]?.[Math.floor(e.x / TS)] || '').match(/ocean|bay/)) sy++;
          e.y = (sy + .8 + hash(e.k, 3, 9) * 2.2) * TS + Math.sin(t * .7 + e.k) * 2; e.pose = 'swim'; e.face = 'down'; e.moving = false; e.wet = true; out.push(e); continue; }
        if (C.kind === 'stand') { const s = C.spots[e.k % C.spots.length]; e.x = (s[0] + .5) * TS; e.y = (s[1] + .5) * TS + 4; e.face = s[2] || 'down'; e.pose = 'stand'; e.moving = false; out.push(e); continue; }
        if (C.kind === 'stroll') { // back and forth along a path, at their own pace, waiting for anyone in the way
          const P = C.path.map(([x, y]) => [x * TS + TS / 2, y * TS + TS / 2 + 4]), len = P.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - P[i][0], p[1] - P[i][1]), 0);
          if (e.s == null) e.s = e.u * len; const v = (14 + hash(e.k, 4, 9) * 10) * (C.speed || 1);
          let x = 0, y = 0, dx = 0, dy = 0; const at = s => { let r = clamp(s, 0, len); for (let i = 1; i < P.length; i++) { const L = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (r <= L || i === P.length - 1) { const f = L ? r / L : 0; return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * f, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * f, (P[i][0] - P[i - 1][0]) / (L || 1), (P[i][1] - P[i - 1][1]) / (L || 1)]; } r -= L; } };
          [x, y, dx, dy] = at(e.s); const lane = (hash(e.k, 5, 9) - .5) * (C.wide || 8); x += -dy * lane; y += dx * lane;
          const nx = x + dx * e.dir * 12, ny = y + dy * e.dir * 12, blocked = people.some(p => p !== e && Math.abs(p.x - nx) < 9 && Math.abs(p.y - ny) < 7);
          if (blocked) { e.moving = false; e.wait += dt; if (e.wait > 4) { e.dir *= -1; e.wait = 0; } }
          else { e.wait = 0; e.s += v * dt * e.dir; e.moving = true; e.step += dt * v / 7; if (e.s <= 0 || e.s >= len) { e.dir *= -1; e.s = clamp(e.s, 0, len); } }
          // step round a lamp post or a planter: drift to the open side of the path
          if (!open(sc, x, y - 4)) { x += -dy * 10; y += dx * 10; }
          e.x = x; e.y = y; e.pose = 'stand'; const fx = dx * e.dir, fy = dy * e.dir; e.face = Math.abs(fx) > Math.abs(fy) ? (fx > 0 ? 'right' : 'left') : (fy > 0 ? 'down' : 'up'); out.push(e); }
      }
      return out;
    },
  };
}
