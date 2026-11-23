// Floor plans: describe rooms as rectangles and this draws the walls around them.
// plan({ w, h, rooms: [{ name, x, y, w, h, floor, wall, owner, ... }], doors: [[x, y], ...],
//        windows: [[x, y], ...], exits: { A: [[x, y], ...] } })  ->  { layout, rooms }
// Leave two rows of wall between rooms stacked vertically (the upper row is the wall top, the
// lower row is the painted face you see), and one column between rooms side by side.
// A door in a two-row wall needs both tiles listed (or use doorsV for a vertical pair).
export function plan(p) {
  const g = Array.from({ length: p.h }, () => new Array(p.w).fill('#'));
  const rooms = [];
  for (const r of p.rooms) {
    for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) g[y][x] = r.ch || '.';
    const { x, y, w, h, ch, ...meta } = r;
    rooms.push({ ...meta, at: [x + Math.floor(w / 2), y + Math.floor(h / 2)], rect: [x, y, w, h] });
  }
  for (const [x, y] of p.doors || []) { g[y][x] = 'd'; }
  for (const [x, y] of p.doorsV || []) { g[y][x] = 'd'; g[y + 1][x] = 'd'; }
  for (const [x, y] of p.windows || []) g[y][x] = 'W';
  for (const k in p.exits || {}) for (const [x, y] of p.exits[k]) g[y][x] = k;
  return { layout: g.map(r => r.join('')), rooms };
}
