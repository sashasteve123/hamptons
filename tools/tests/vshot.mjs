// node tools/tests/vshot.mjs <outDir> '<json list>' : photographs places at a day and hour, retina (deviceScaleFactor 2), small JPEGs.
//   each: { n: 'name', abs: absolute day number (instead of day), scene: 'east_end', x: 56, y: 99, day: 'sat', hour: 13.3, zoom: 1.4, wait: 4000, season: 'summer', as: 'henrietta', pre: 'js to run before waiting' }
//   (x, y) is where the camera (the player, a stranger by default) stands; pick a spot beside what you want to see.
// -> <outDir>/<name>.jpg
import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/')('playwright');
import { mkdirSync } from 'fs';
const out = process.argv[2], list = JSON.parse(process.argv[3]); mkdirSync(out, { recursive: true });
const b = await chromium.launch(); let p; const errs = []; const mk = async () => { p = await (await b.newContext({ viewport: { width: 1000, height: +(process.env.VH || 620) }, deviceScaleFactor: 2 })).newPage(); p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1])); p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); }); };
for (const s of list) { // a fresh game for each (nothing carried over from the last: dialogs, bubbles, the time)
  await mk(); await p.goto(`http://127.0.0.1:${process.env.PORT || 8765}/dist/hamptons/#debug`); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(3000);
  await p.evaluate(s => { const G = __game; G.endMoment?.(); G.setSeason(s.season || 'summer'); G.state.weather = 'clear'; G.switchTo(s.as || 'henrietta'); G.state.settings.zoom = s.zoom || 1.2;
    const wk = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'], want = wk.indexOf(s.day || 'sat'); let n = 0; if (s.abs != null) { while (G.clock.dayIndex() < s.abs - 1) G.skip(1440); } else while (G.clock.weekdayName().slice(0, 3).toLowerCase() !== wk[want] && n++ < 9) G.skip(1440);
    let t = (s.abs != null ? s.abs : G.clock.dayIndex()) * 1440 + Math.round(s.hour * 60); if (t <= G.state.time && s.abs == null) t += 7 * 1440; { while (G.state.time < t) { for (const q of Object.values(G.people)) if (!q.playing) for (const k of ['food', 'energy', 'fresh', 'social', 'comfort']) q[k] = Math.max(q[k] ?? 70, 72); G.skip(Math.min(30, t - G.state.time)); } }
    { const me = G.me(), occ = s.dress || (G.clock.hour() >= 19.5 ? 'night' : 'day'), o = (G.wardrobe?.(me) || me.def.wardrobe || []).find(z => (z.for || []).includes(occ) && (!z.season || z.season === 'all' || z.season === (s.season || 'summer'))); if (o) { me.outfit = o.id; me.dressedByPlayer = true; } } /* the camera player is dressed for town, not left in swimwear */ G.place(G.me(), s.scene, s.x, s.y); G.me().face = s.face || 'down'; if (s.pre) (0, eval)(s.pre); }, s);
  await p.waitForTimeout(s.wait || 3500); await p.evaluate(() => document.querySelectorAll('.toast').forEach(e => e.remove()));
  if (process.env.WHO) console.log(await p.evaluate(([x, y, sc]) => Object.values(__game.people).filter(q => !q.playing && q.scene === sc && Math.hypot(q.x / 16 - x, q.y / 16 - y) < 16).map(q => `${q.id} ${q.outfit} ${q.pose} ${q.goal?.act}@${q.goal?.place} (${(q.x / 16).toFixed(0)},${(q.y / 16).toFixed(0)})`).join('\n'), [s.x, s.y, s.scene]));
  await p.screenshot({ path: `${out}/${s.n}.jpg`, type: 'jpeg', quality: 72 }); console.log('shot', `${out}/${s.n}.jpg`);
}
console.log(errs.length ? 'ERRORS ' + [...new Set(errs)].slice(0, 6).join('\n') : 'no errors'); await b.close();
