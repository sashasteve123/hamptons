// Smarter crowds (MINDS). World-agnostic; numbers in world.minds.crowds.
// In the scene you're in, people keep a little room between them: two walking toward each other ease aside and pass,
// someone walking into a group standing about steps round it, two standing on one spot drift apart within it. It is a
// nudge after everyone has moved (a bucket grid, nobody searches a path for it), never into anything solid, never
// moves the one you play or anyone held in a scene, a date or a moment; seated and lying people stay where they are.
// The passers-by (sim/extras.js) walk in twos and threes, pass each other, and walk in and out of rooms by the door;
// diners wait just inside the door to be seated and queue at a counter (sim/venues.js MINDS).
import { TS } from '../core/util.js';

export function makeCrowds(G) {
  const C = G.world.minds?.crowds || {}, SEP = C.apart ?? 9, PUSH = C.push ?? 26;
  const buckets = new Map(); let n = 0;
  const free = (sc, x, y) => sc.solid?.[Math.floor((y - 4) / TS)]?.[Math.floor(x / TS)] === false;
  const still = p => p.playing || (p.hold && p.hold !== 'venue') || p.pair || (p.pose && p.pose !== 'stand') || p.follow;
  function tick(dt) {
    const me = G.me(), sc = me?.scene && G.scene(me.scene); if (!sc || G.paused) return; dt = Math.min(dt, .05);
    buckets.clear(); n = 0; const list = G.peopleHere();
    for (const p of list) { if (p.pose === 'sit' || p.pose === 'lie' || p.pose === 'sleep' || p.pose === 'swim') continue; const k = (Math.floor(p.x / 12) << 12) ^ Math.floor(p.y / 12); let b = buckets.get(k); if (!b) buckets.set(k, b = []); b.push(p); n++; }
    if (n < 2) return;
    for (const p of list) { if (still(p) || p.pose === 'dance') continue; const bx = Math.floor(p.x / 12), by = Math.floor(p.y / 12); let ox = 0, oy = 0;
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { const b = buckets.get(((bx + dx) << 12) ^ (by + dy)); if (!b) continue;
        for (const q of b) { if (q === p) continue; const ex = p.x - q.x, ey = (p.y - q.y) * 1.5, d = Math.hypot(ex, ey); if (d >= SEP || d < .01 && q.id < p.id) continue;
          const o = (SEP - d) / SEP, ux = d < .01 ? 1 : ex / d, uy = d < .01 ? 0 : ey / d;
          if (p.moving) { // ease aside: mostly across your own way, so you pass rather than stop
            const f = p.face === 'left' || p.face === 'right'; ox += (f ? ux * .3 : ux) * o; oy += (f ? uy : uy * .3) * o; }
          else if (!q.moving) { ox += ux * o * .5; oy += uy * o * .5; } } } // two standing on one spot: apart, gently
      if (!ox && !oy) continue;
      const k = PUSH * dt, nx = p.x + ox * k, ny = p.y + oy * k / 1.5;
      if (!p.moving && (Math.floor(nx / TS) !== Math.floor(p.x / TS) || Math.floor((ny - 4) / TS) !== Math.floor((p.y - 4) / TS))) continue; // standing: within their own tile
      if (free(sc, nx, ny)) { p.x = nx; p.y = ny; } else if (free(sc, nx, p.y)) p.x = nx; else if (free(sc, p.x, ny)) p.y = ny; }
  }
  G.on('tick', dt => tick(dt), { name: 'minds:crowds', priority: -20 });
  return { tick };
}
