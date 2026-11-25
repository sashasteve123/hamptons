// Seated people drawn exactly as the game draws them (the room's own furniture sprites and the people, depth-sorted, with
// the seat fit), cropped to small windows of real rooms, bigger than in game. node seatsheet.mjs tag [scale]
// Panels: "scene:x0,y0,w,h:id@x,y,face;id@x,y,face" joined by |   (x, y: the spot tile)
import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/')('playwright');
const S = '/tmp/claude-0/-home-user/6baf35b6-edd4-5081-b216-fd84a6495f4c/scratchpad/';
const tag = process.argv[2] || 'x', K = +(process.argv[3] || 6);
const PANELS = (process.argv[4] || [
  'hart_house:9,3,5,5:alix@11,5,down;celeste@11,6,up',
  'hart_house:9,7,5,4:theo@10,10,down;grant@11,10,down;coco@12,10,down',
  'bookshop:13,2,7,6:alix@14,5,down;celeste@14,6,up;lola@18,5,down;isla@18,6,up',
  'dune_club:28,13,5,7:alix@29,17,down;celeste@29,18,up;grant@30,17,down;theo@30,18,up;lola@31,17,down',
  'dune_club:32,13,5,7:remy@33,17,down;saskia@34,17,down;max@33,18,up;dev@35,18,up',
].join('|')).split('|');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 900 } });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('http://127.0.0.1:8765/dist/hamptons/#debug'); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(2500);
const ids = [...new Set(PANELS.flatMap(s => s.split(':')[2].split(';').map(w => w.split('@')[0])))];
for (const id of ids) await p.evaluate(id => __game.loadSource(__game.people[id].src), id);
await p.waitForTimeout(3500);
const url = await p.evaluate(([PANELS, K]) => { const G = __game, TS = 16, cells = [];
  let W = 0, H = 0; const specs = PANELS.map(s => { const [scene, box, who] = s.split(':'), [x0, y0, w, h] = box.split(',').map(Number); return { scene, x0, y0, w, h, who: who.split(';').map(q => { const [id, r] = q.split('@'), [x, y, face] = r.split(','); return { id, x: +x, y: +y, face }; }) }; });
  for (const sp of specs) { W += sp.w * TS * K + 10; H = Math.max(H, sp.h * TS * K); }
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = '#222'; g.fillRect(0, 0, W, H);
  let ox = 0; const saved = [];
  for (const sp of specs) { const sc = G.scene(sp.scene); g.save(); g.translate(ox, 0); g.beginPath(); g.rect(0, 0, sp.w * TS * K, sp.h * TS * K); g.clip(); g.scale(K, K); g.translate(-sp.x0 * TS, -sp.y0 * TS);
    g.fillStyle = '#c9a77c'; g.fillRect(sp.x0 * TS, sp.y0 * TS, sp.w * TS, sp.h * TS);
    const list = [];
    for (const o of sc.objects) if (o.kind === 'furniture' && !o.hidden && o.x > (sp.x0 - 4) * TS && o.x < (sp.x0 + sp.w + 2) * TS && o.y > sp.y0 * TS - 20 && o.y < (sp.y0 + sp.h + 3) * TS && !o.overhead) list.push({ z: o.z, o });
    for (const w of sp.who) { const q = G.people[w.id]; saved.push([q, { scene: q.scene, x: q.x, y: q.y, face: q.face, pose: q.pose, moving: q.moving, hold: q.hold, goal: q.goal, pair: q.pair, emote: q.emote }]);
      Object.assign(q, { scene: sp.scene, x: w.x * TS + 8, y: w.y * TS + 12, face: w.face, pose: 'sit', moving: false, hold: 'test', pair: null, emote: null, goal: { scene: sp.scene, act: 'sit', pose: 'sit' } }); q._seatAt = null;
      G._drawFigure(document.createElement('canvas').getContext('2d'), q, 1000); // fit it first (seatFit, cached)
      list.push({ z: q.y + (q._seatFit?.z != null ? q._seatFit.z - q.y : 0), q }); }
    list.sort((a, b) => a.z - b.z);
    for (const it of list) { if (it.o) { const s = it.o.paint('summer'); g.drawImage(s.c, it.o.x + s.ox, it.o.y + s.oy, s.w, s.h); } else { try { G._drawFigure(g, it.q, 1000); } catch (e) { console.error(e.message); } } }
    g.restore(); ox += sp.w * TS * K + 10; }
  for (const [q, s] of saved) Object.assign(q, s);
  return c.toDataURL(); }, [PANELS, K]);
const fs = await import('fs'); const out = `${S}seatsheet-${tag}.png`; fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
console.log(errs.length ? 'ERRORS ' + errs.slice(0, 4).join('\n') : 'ok', out); await b.close();
