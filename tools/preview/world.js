// Preview: the outdoor map at a few places and hours (development only).
import map from '../../worlds/hamptons/data/map.js';
import palette from '../../worlds/hamptons/art/palette.js';
import { buildOutdoor } from '../../engine/world/scene.js';
import { makeView } from '../../engine/render/view.js';
import { makeClock } from '../../engine/core/time.js';
const qs = new URLSearchParams(location.search);
const shots = (qs.get('at') || '118,72;50,80;45,22;60,95').split(';').map(s => s.split(',').map(Number));
const hour = +(qs.get('hour') || 15), season = qs.get('season') || 'summer';
document.body.style.cssText = 'margin:0;background:#111;display:flex;flex-wrap:wrap;gap:6px';
const t0 = performance.now();
const sc = buildOutdoor(map, { palette });
console.log('built in', (performance.now() - t0) | 0, 'ms', sc.objects.length, 'objects');
const state0 = { time: hour * 60, seasonOverride: season };
const clock = makeClock(state0, { seasonLength: 7, startSeason: 'summer' });
for (const [x, y] of shots) {
  const c = document.createElement('canvas'); c.style.width = '700px'; document.body.appendChild(c);
  const view = makeView(c, { palette }); view.resize(1200, 675);
  const st = { season: clock.season(), darkness: clock.darkness(), grade: clock.grade(), hour: clock.hour(), weather: qs.get('weather') || 'clear', drunk: 0, hangover: 0, day: 1 };
  view.draw(sc, { x: x * 16, y: y * 16 }, [], st, 5000);
}
document.title = 'ready';
