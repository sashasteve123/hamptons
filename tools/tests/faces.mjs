// node faces.mjs tag  -> scratchpad/faces-<tag>.png : big portraits + walking sprites of a few of the cast
import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/')('playwright');
const tag = process.argv[2] || 'x', ids = (process.argv[3] || 'alix,celeste,isla,coco,harper,saskia,theo,jules').split(',');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1600, height: 1000 } });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('http://127.0.0.1:8765/dist/hamptons/#debug'); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(2500);
for (const id of ids) await p.evaluate(id => __game.loadSource(__game.people[id].src), id);
await p.waitForTimeout(3500);
const url = await p.evaluate(ids => { const G = __game, W = 200, H = 240, c = document.createElement('canvas'); c.width = W * ids.length; c.height = H + 200; const g = c.getContext('2d'); g.fillStyle = '#2a2228'; g.fillRect(0, 0, c.width, c.height);
  ids.forEach((id, k) => { const q = G.people[id], pc = G.portrait(q, 'smile', 2); if (pc) g.drawImage(pc, k * W, 0, W, H);
    // walking sprite, big: draw the figure into an offscreen at 4x
    const o = document.createElement('canvas'); o.width = 50 * 4; o.height = 50 * 4; const og = o.getContext('2d'); og.fillStyle = '#b8d8a0'; og.fillRect(0, 0, o.width, o.height); og.scale(4, 4);
    const save = { x: q.x, y: q.y, face: q.face, moving: q.moving, pose: q.pose }; Object.assign(q, { x: 25, y: 47, face: 'down', moving: false, pose: 'stand' }); try { G._drawFigure ? G._drawFigure(og, q, 0) : null; } catch (e) {} Object.assign(q, save);
    g.drawImage(o, k * W, H, W, 200); });
  return c.toDataURL(); }, ids);
const fs = await import('fs'); fs.writeFileSync(`/tmp/claude-0/-home-user/6baf35b6-edd4-5081-b216-fd84a6495f4c/scratchpad/faces-${tag}.png`, Buffer.from(url.split(',')[1], 'base64'));
console.log(errs.length ? 'ERRORS ' + errs.slice(0, 4).join('\n') : 'ok'); await b.close();
