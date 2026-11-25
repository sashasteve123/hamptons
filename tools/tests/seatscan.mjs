// every 'sit' spot of every place, and every venue seat: what the seat fit says it sits on (nothing = the floor)
import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/')('playwright');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 760 } });
const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto('http://127.0.0.1:8765/dist/hamptons/#debug'); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(2500);
const out = await p.evaluate(() => { const G = __game, q = G.people.harper, save = { ...q }, bad = [], ok = [];
  const test = (scene, x, y, face, what) => { const sc = G.scene(scene); if (!sc || sc.outdoor) return; Object.assign(q, { scene, x, y, face, pose: 'sit', moving: false, goal: { act: 'sit' } }); q._seatAt = null;
    G._drawFigure(document.createElement('canvas').getContext('2d'), q, 1000); const f = q._seatFit || {}; const tx = Math.floor(x / 16), ty = Math.floor((y - 4) / 16);
    const on = sc.objects.filter(o => o.kind === 'furniture' && o.f && tx >= o.f.x && tx < o.f.x + (o.f.w || 1) && ty >= o.f.y && ty < o.f.y + (o.f.d || 1)).map(o => o.t);
    (f.on || on.some(t => ['booth', 'sofa', 'armchair', 'chair', 'bench', 'pew', 'stool', 'bed', 'chaise', 'piano'].includes(t)) ? ok : bad).push(`${what} ${scene} ${tx},${ty} ${face} fit=${JSON.stringify(f)} on=${on.join('+') || '-'}`); };
  for (const pl of Object.values(G.places)) { const sc = G.scene(pl.scene); for (const s0 of pl.spots || []) { const s = typeof s0 === 'string' ? sc?.spots[s0] : s0; if (!s) continue; const pose = typeof s0 === 'string' ? ({ sit: 'sit', eat: 'sit' })[s[2]] : s[2]; if (pose !== 'sit') continue;
      test(pl.scene, s[0] * 16 + 8, s[1] * 16 + 12, s[3] || 'down', 'place:' + pl.id + (typeof s0 === 'string' ? '/' + s0 : '')); } }
  for (const d of G.venues.defs) { if (d.type !== 'menu') continue; for (const s of G.venues.seatsOf(d)) if (!s.standing && s.pose !== 'lie' && !s.tray) test(d.scene, s.px, s.py, s.face, 'seat:' + d.id); }
  Object.assign(q, save); return { bad, n: ok.length }; });
console.log('ok seats:', out.n); console.log('on the floor (or nothing found):\n' + out.bad.join('\n'));
console.log(errs.length ? 'ERRORS ' + errs.join('\n') : 'no errors'); await b.close();
