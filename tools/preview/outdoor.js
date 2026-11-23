// Preview: the outdoor map, surveyed (development only).
//   dist/preview-outdoor.html?zoom=.55&hour=15            a grid over the whole map
//   &at=45,20;118,72&zoom=1.18                           particular tiles, at game zoom
import world from '../../worlds/hamptons/world.js';
import { buildOutdoor, groundChunk } from '../../engine/world/scene.js';
import { _typeAt } from '../../engine/render/ground.js';
import { makeView } from '../../engine/render/view.js';
import { makeClock } from '../../engine/core/time.js';
const qs = new URLSearchParams(location.search), hour = +(qs.get('hour') || 15), zoom = +(qs.get('zoom') || .55), season = qs.get('season') || 'summer';
document.body.style.cssText = 'margin:0;background:#111;color:#eee;font:13px Georgia;display:flex;flex-wrap:wrap;gap:6px;padding:6px';
const T0 = performance.now(); const sc = buildOutdoor(world.map, world), clock = makeClock({ time: hour * 60 }, { seasonLength: 7, startSeason: 'summer' });
const vw = 225 / zoom * 16 / 9 / 16, vh = 225 / zoom / 16;
let shots = qs.get('at') ? qs.get('at').split(';').map(s => s.split(',').map(Number)) : [];
const planOnly = !!qs.get('plan') || !!qs.get('bench') || !!qs.get('types');
if (!shots.length && !planOnly) for (let y = vh / 2; y < sc.h + vh / 2 - 2; y += vh * .95) for (let x = vw / 2; x < sc.w + vw / 2 - 2; x += vw * .95) shots.push([Math.round(Math.min(x, sc.w - vw / 2)), Math.round(Math.min(y, sc.h - vh / 2))]);
for (const [x, y] of shots) {
  const wrap = document.createElement('div'), c = document.createElement('canvas'); c.style.width = qs.get('w') || '720px'; wrap.appendChild(c);
  const cap = document.createElement('div'); cap.textContent = `centred on ${x},${y}`; wrap.appendChild(cap); document.body.appendChild(wrap);
  const view = makeView(c, world); view.resize(1280, 720);
  view.draw(sc, { x: x * 16, y: y * 16 + 18 }, [], { season, darkness: clock.darkness(), grade: clock.grade(), hour, weather: 'clear', drunk: 0, hangover: 0, day: 1, bloom: true, zoom }, 5000);
  if (qs.get('grid')) { const g = c.getContext('2d'), k = c.width / (view.VW / zoom), x0 = Math.floor(view.cam.x / 16), y0 = Math.floor(view.cam.y / 16); g.font = '11px monospace'; // a tile grid, numbered every other tile
    for (let tx = x0; tx < x0 + vw + 2; tx++) { const px = (tx * 16 - view.cam.x) * k; g.fillStyle = tx % 5 ? 'rgba(255,255,255,.18)' : 'rgba(255,60,60,.5)'; g.fillRect(px, 0, 1, c.height); if (tx % 2 === 0) { g.fillStyle = '#fff'; g.fillText(tx, px + 2, 11); } }
    for (let ty = y0; ty < y0 + vh + 2; ty++) { const py = (ty * 16 - view.cam.y) * k; g.fillStyle = ty % 5 ? 'rgba(255,255,255,.18)' : 'rgba(255,60,60,.5)'; g.fillRect(0, py, c.width, 1); if (ty % 2 === 0) { g.fillStyle = '#fff'; g.fillText(ty, 2, py + 11); } } }
}
// MAP: &plan=1 — the whole map as a plan: ground types as flat colours, buildings, doors, props, tile numbers
if (qs.get('plan')) { document.body.innerHTML = ''; const k = +(qs.get('k') || 8), c = document.createElement('canvas'); c.width = sc.w * k; c.height = sc.h * k; document.body.appendChild(c); const g = c.getContext('2d');
  const cols = { ocean: '#3a8ab0', bay: '#4a9ab8', pond: '#4f8a80', pool: '#8fe2ea', sand: '#efd3a0', dune: '#ddc48e', lawn: '#7cc060', grass: '#8ab660', meadow: '#a0c070', woods: '#4a7a3e', forest: '#3f6e36', marsh: '#8ea860', reedbed: '#6a9a7a', road: '#77716e', gravel: '#e0d2b4', path: '#c88a70', terrace: '#e6dccb', boardwalk: '#c09a70', dock: '#a88060', bridge: '#9a7050', field: '#b0905a', bed: '#7a5a3a', trail: '#c0a070', cobble: '#b0a69a', flag: '#d4cab8', steps: '#a08870', stream: '#5a9ab0', ford: '#8ab0c0' };
  for (let y = 0; y < sc.h; y++) for (let x = 0; x < sc.w; x++) { g.fillStyle = cols[sc.ground[y][x]] || '#f0f'; g.fillRect(x * k, y * k, k, k); if (sc.solid[y][x]) { g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x * k + 1, y * k + 1, k - 2, k - 2); } }
  for (const o of sc.objects) { if (o.kind === 'building') { const b = o.b; g.fillStyle = 'rgba(120,40,40,.55)'; g.fillRect(b.x * k, b.y * k, b.w * k, b.d * k); g.fillStyle = '#fff'; g.font = `${Math.max(9, k)}px sans-serif`; g.fillText(b.id, b.x * k + 2, b.y * k + k); }
    else if (o.kind === 'prop') { g.fillStyle = o.t === 'tree' || o.t === 'wood_tree' ? 'rgba(20,60,20,.7)' : o.t === 'run' ? 'rgba(30,90,30,.9)' : 'rgba(250,240,60,.9)'; g.fillRect(o.x / 16 * k - 1.5, o.y / 16 * k - 1.5, 3, 3); } }
  for (const d of sc.doors) { g.fillStyle = '#f0f'; g.fillRect(d.x * k + 1, d.y * k + 1, k - 2, k - 2); }
  g.font = '9px monospace'; g.fillStyle = 'rgba(0,0,0,.7)'; for (let x = 0; x < sc.w; x += 5) g.fillText(x, x * k + 1, 9); for (let y = 0; y < sc.h; y += 5) g.fillText(y, 1, y * k + 9);
  g.strokeStyle = 'rgba(0,0,0,.15)'; for (let x = 0; x < sc.w; x += 10) { g.beginPath(); g.moveTo(x * k, 0); g.lineTo(x * k, sc.h * k); g.stroke(); } for (let y = 0; y < sc.h; y += 10) { g.beginPath(); g.moveTo(0, y * k); g.lineTo(sc.w * k, y * k); g.stroke(); }
  for (const [id, s0] of Object.entries(sc.spots)) if (Array.isArray(s0) && !id.startsWith('door:')) { g.fillStyle = '#00f'; g.fillRect(s0[0] * k + 2, s0[1] * k + 2, k - 4, k - 4); }
  for (const pl of world.places) if (pl.scene === sc.id) for (const s0 of pl.spots) if (Array.isArray(s0)) { g.fillStyle = sc.solid[s0[1]]?.[s0[0]] ? '#f00' : '#0ff'; g.fillRect(s0[0] * k + 2, s0[1] * k + 2, k - 4, k - 4); }
}
// MAP: &bench=x,y;x,y — how long each ground chunk (16x16 tiles) takes to paint, in ms
if (qs.get('bench')) { const out = []; const t0 = performance.now(); for (const [cx, cy] of qs.get('bench').split(';').map(s => s.split(',').map(Number))) { const t = performance.now(); groundChunk(sc, cx, cy, world.palette.ground, season); out.push(`${cx},${cy}: ${(performance.now() - t).toFixed(0)}ms`); } out.push('build ' + (t0 - T0).toFixed(0) + 'ms'); document.body.innerHTML = '<pre id=bench>' + out.join('\n') + '</pre>'; }
if (qs.get('types')) { const [x0, y0, x1, y1] = qs.get('types').split(',').map(Number); const rows = []; for (let y = y0; y <= y1; y++) { let r = ''; for (let x = x0; x <= x1; x++) { const t = _typeAt(sc, x * 16 + 8, y * 16 + 8); r += (t || '?').slice(0, 2) + '/' + (sc.ground[y][x] || '?').slice(0, 2) + ' '; } rows.push(y + ': ' + r); } document.body.innerHTML = '<pre>' + rows.join('\n') + '</pre>'; }
document.title = 'ready';
