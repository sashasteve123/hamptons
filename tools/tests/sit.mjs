// node sit.mjs tag -> scratchpad/sit-<tag>.png : seated figures (front, side, back) for a few people, big, on an armchair-ish block
import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/')('playwright');
const tag = process.argv[2] || 'x', ids = (process.argv[3] || 'grant,alix,celeste,theo').split(',');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 900 } });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('http://127.0.0.1:8765/dist/hamptons/#debug'); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(2500);
for (const id of ids) await p.evaluate(id => __game.loadSource(__game.people[id].src), id);
await p.waitForTimeout(3500);
const url = await p.evaluate(ids => { const G = __game, S = 4, CW = 40, CH = 54, faces = ['down', 'right', 'up'];
  const c = document.createElement('canvas'); c.width = CW * S * faces.length * 2; c.height = CH * S * Math.ceil(ids.length / 2); const g = c.getContext('2d'); g.fillStyle = '#8a3a34'; g.fillRect(0, 0, c.width, c.height);
  ids.forEach((id, ii) => faces.forEach((f, fi) => { const q = G.people[id], save = { x: q.x, y: q.y, face: q.face, moving: q.moving, pose: q.pose, pair: q.pair, emote: q.emote, goal: q.goal };
    Object.assign(q, { x: CW / 2, y: CH - 8, face: f, moving: false, pose: 'sit', pair: null, emote: null, goal: { act: 'drink' } });
    const col = (ii % 2) * faces.length + fi, row = Math.floor(ii / 2);
    g.save(); g.translate(col * CW * S, row * CH * S); g.scale(S, S); g.beginPath(); g.rect(0, 0, CW, CH); g.clip();
    g.fillStyle = '#a8504a'; g.fillRect(CW / 2 - 9, CH - 26, 18, 16); g.fillStyle = '#c0605a'; g.fillRect(CW / 2 - 8, CH - 16, 16, 6); // a chair block: back and seat
    try { G._drawFigure(g, q, 1000); } catch (e) { console.error(e.message); } g.restore(); Object.assign(q, save); }));
  return c.toDataURL(); }, ids);
const fs = await import('fs'); fs.writeFileSync(`/tmp/claude-0/-home-user/6baf35b6-edd4-5081-b216-fd84a6495f4c/scratchpad/sit-${tag}.png`, Buffer.from(url.split(',')[1], 'base64'));
console.log(errs.length ? 'ERRORS ' + errs.slice(0, 4).join('\n') : 'ok'); await b.close();
