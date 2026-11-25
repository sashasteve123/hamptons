// Preview: any interior, photographed end to end (development only).
//   dist/preview-room-<tag>.html?home=hart_house&hour=15        (all shots tiled to cover the whole home)
//   &at=8,5;19,14                                               (or particular tiles to centre on)
//   &grid=1 &cw=1400                                              (tile numbers over each shot; each shot drawn 1400px wide)
import homes from '../../worlds/hamptons/data/homes.js';
import palette from '../../worlds/hamptons/art/palette.js';
import { buildInterior } from '../../engine/world/scene.js';
import { makeView } from '../../engine/render/view.js';
import { makeClock } from '../../engine/core/time.js';
const qs = new URLSearchParams(location.search);
import { plan } from '../../engine/world/plan.js';
const F = (t, x, y, w = 1, d = 1, o = {}) => ({ t, x, y, w, d, ...o });
// ?home=_kit : every newer piece in one room, for checking how they draw
const KIT = { id: '_kit', name: 'Furniture kit', floor: 'oak', wall: { paper: 'stripe', c: '#f2ece2', c2: '#e2d4c0', panel: true },
  ...plan({ w: 22, h: 10, rooms: [{ name: 'Kit', x: 1, y: 2, w: 20, h: 7 }], exits: { A: [[10, 9]] } }),
  furniture: [F('sculpture', 1, 2), F('sculpture', 2, 2, 1, 1, { kind: 'bronze' }), F('sculpture', 3, 2, 1, 1, { kind: 'abstract' }), F('dress_form', 4, 2, 1, 1, { dress: '#c9617a' }), F('flower_buckets', 5, 2, 3, 1), F('shelves', 8, 2, 3, 1, { goods: 'pantry', tall: true }), F('shelves', 11, 2, 2, 1, { goods: 'linens' }), F('coat_stand', 13, 2), F('console', 14, 2, 3, 1), F('popcorn', 17, 2), F('tripod', 18, 2),
    F('side_table', 2, 5, 1, 1, { lamp: true }), F('sofa', 3, 5, 4, 1, { c: '#e8dcc8' }), F('side_table', 7, 5), F('bed', 10, 4, 2, 3, { c: '#f6f2ea' }), F('bed_bench', 10, 7, 2, 1, { throw: '#c9617a' }), F('pendant', 15, 5), F('dining_table', 14, 6, 3, 1, { cloth: true }), F('ceiling_fan', 18, 5), F('plant', 13, 4, 1, 1, { kind: 'palm' }), F('plant', 14, 4, 1, 1, { kind: 'fern' }), F('plant', 15, 4, 1, 1, { kind: 'fiddle' }), F('plant', 16, 4, 1, 1, { kind: 'orchid' }), F('plant', 17, 4, 1, 1, { kind: 'olive', pot: '#c87a5a' }), F('armchair', 3, 7, 1, 1, { facing: 'right', c: '#c9617a' }), F('fireplace', 5, 7, 2, 1), F('armchair', 7, 7, 1, 1, { facing: 'left', c: '#c9617a' }), F('table', 12, 7, 1, 1, { round: true, things: ['lemons'] })] };
const home = qs.get('home') === '_kit' ? KIT : homes.find(h => h.id === (qs.get('home') || 'hart_house'));
const hour = +(qs.get('hour') || 15);
document.body.style.cssText = 'margin:0;background:#111;color:#eee;font:13px Georgia;display:flex;flex-wrap:wrap;gap:6px;padding:6px';
if (!home) { document.body.textContent = 'no such home'; document.title = 'ready'; }
else {
  const sc = buildInterior(home, { palette });
  const clock = makeClock({ time: hour * 60 }, { seasonLength: 7, startSeason: 'summer' });
  const head = document.createElement('div'); head.style.cssText = 'width:100%'; head.textContent = `${home.name} (${home.id}) · ${sc.w}x${sc.h} tiles · rooms: ${(home.rooms || []).map(r => r.name).join(', ')}`; document.body.appendChild(head);
  // tiles to centre on: a grid that covers the whole home (each view is about 26 x 14 tiles at interior zoom)
  let shots = qs.get('at') ? qs.get('at').split(';').map(s => s.split(',').map(Number)) : [];
  if (!shots.length) { const sx = 20, sy = 10; for (let y = Math.min(6, sc.h / 2); y < sc.h + 4; y += sy) for (let x = Math.min(11, sc.w / 2); x < sc.w + 9; x += sx) shots.push([Math.min(x, sc.w - 6), Math.min(y, sc.h - 4)]); }
  for (const [x, y] of shots) {
    const wrap = document.createElement('div'); const c = document.createElement('canvas'); c.style.width = (qs.get('cw') || 720) + 'px'; wrap.appendChild(c);
    const cap = document.createElement('div'); cap.textContent = `centred on ${x},${y}`; wrap.appendChild(cap); document.body.appendChild(wrap);
    const view = makeView(c, { palette }); view.resize(1200, 675);
    view.draw(sc, { x: x * 16, y: y * 16 }, [], { season: 'summer', darkness: clock.darkness(), grade: clock.grade(), hour, weather: 'clear', drunk: 0, hangover: 0, day: 1, bloom: true }, 5000);
    if (qs.get('grid')) { // &grid=1: tile numbers over the picture, for placing furniture
      const g = c.getContext('2d'), k = c.width * view.zoom / view.VW, T = 16 * k; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.font = Math.round(T * .26) + 'px monospace'; g.lineWidth = 1;
      for (let tx = 0; tx < sc.w; tx++) for (let ty = 0; ty < sc.h; ty++) { const px = (tx * 16 - view.cam.x) * k, py = (ty * 16 - view.cam.y) * k;
        g.strokeStyle = 'rgba(0,255,255,.3)'; g.strokeRect(px, py, T, T); g.fillStyle = 'rgba(0,0,0,.6)'; g.fillText(tx + ',' + ty, px + 3, py + T * .3 + 1); g.fillStyle = '#8ff'; g.fillText(tx + ',' + ty, px + 2, py + T * .3); }
      g.restore(); }
  }
  document.title = 'ready';
}
