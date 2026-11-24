// node walk.mjs tag -> scratchpad/walk-<tag>.png : walk frames (down/side/up, steps over a cycle) for a few people, big
import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/')('playwright');
const tag = process.argv[2] || 'x', ids = (process.argv[3] || 'alix,coco,theo').split(',');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 900 } });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('http://127.0.0.1:8765/dist/hamptons/#debug'); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(2500);
for (const id of ids) await p.evaluate(id => __game.loadSource(__game.people[id].src), id);
await p.waitForTimeout(3500);
const url = await p.evaluate(ids => { const G = __game, S = 4, CW = 34, CH = 54, faces = ['down', 'right', 'up'], steps = [0, .5, 1, 1.5, 2, 2.5, 3, 3.5];
  const c = document.createElement('canvas'); c.width = CW * S * steps.length; c.height = CH * S * faces.length * ids.length; const g = c.getContext('2d'); g.fillStyle = '#b8d8a0'; g.fillRect(0, 0, c.width, c.height);
  ids.forEach((id, ii) => faces.forEach((f, fi) => steps.forEach((st, si) => { const q = G.people[id], save = { x: q.x, y: q.y, face: q.face, moving: q.moving, pose: q.pose, step: q.step, pair: q.pair, emote: q.emote, goal: q.goal };
    Object.assign(q, { x: CW / 2, y: CH - 4, face: f, moving: true, pose: 'stand', step: st, pair: null, emote: null, goal: null });
    g.save(); g.translate(si * CW * S, (ii * faces.length + fi) * CH * S); g.scale(S, S); g.beginPath(); g.rect(0, 0, CW, CH); g.clip(); try { G._drawFigure(g, q, 1000); } catch (e) { console.error(e.message); } g.restore(); Object.assign(q, save); })));
  return c.toDataURL(); }, ids);
const fs = await import('fs'); fs.writeFileSync(`/tmp/claude-0/-home-user/6baf35b6-edd4-5081-b216-fd84a6495f4c/scratchpad/walk-${tag}.png`, Buffer.from(url.split(',')[1], 'base64'));
console.log(errs.length ? 'ERRORS ' + errs.slice(0, 4).join('\n') : 'ok'); await b.close();
