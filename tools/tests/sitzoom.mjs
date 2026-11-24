// seated figures big: for each person, front / side / back seated (and front standing for comparison), on a plain floor with a
// simple chair drawn where the seat really is. node sitzoom.mjs tag "alix,grant:grey_suit,celeste" [scale]
import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/')('playwright');
const tag = process.argv[2] || 'x', sel = (process.argv[3] || 'alix,grant,celeste,theo').split(','), S = +(process.argv[4] || 5);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 900 } });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto(process.env.URL || 'http://127.0.0.1:8765/dist/hamptons/#debug'); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(2500);
for (const s of sel) await p.evaluate(id => __game.loadSource(__game.people[id].src), s.split(':')[0]);
await p.waitForTimeout(3500);
const url = await p.evaluate(([sel, S]) => { const G = __game, CW = 44, CH = 58, cols = [['down', 'stand'], ['down', 'sit'], ['right', 'sit'], ['up', 'sit'], ['down', 'ground'], ['right', 'ground']];
  const c = document.createElement('canvas'); c.width = CW * S * cols.length; c.height = CH * S * sel.length; const g = c.getContext('2d'); g.fillStyle = '#d8c4a8'; g.fillRect(0, 0, c.width, c.height);
  sel.forEach((s, ii) => { const [id, oo] = s.split(':'), q = G.people[id], save = { x: q.x, y: q.y, face: q.face, moving: q.moving, pose: q.pose, pair: q.pair, emote: q.emote, goal: q.goal, outfit: q.outfit, scene: q.scene };
    if (oo) q.outfit = isNaN(+oo) ? oo : q.def.wardrobe[+oo]?.id;
    cols.forEach(([face, pose], ci) => { const X = CW / 2, Yf = CH - 10;
      Object.assign(q, { x: X, y: Yf, face, moving: false, pose: pose === 'ground' ? 'sit' : pose, pair: null, emote: null, goal: { act: 'sit' }, scene: '__none' }); q._seatAt = `__none|${Math.floor(X / 16)}|${Math.floor((Yf - 4) / 16)}|${face}`; q._seatFit = { dy: 0, ground: pose === 'ground' };
      g.save(); g.translate(ci * CW * S, ii * CH * S); g.scale(S, S); g.beginPath(); g.rect(0, 0, CW, CH); g.clip();
      g.strokeStyle = 'rgba(90,60,40,.25)'; g.lineWidth = .2; for (let y = 4; y < CH; y += 4) { g.beginPath(); g.moveTo(0, y); g.lineTo(CW, y); g.stroke(); }
      // a dining chair under the hips (seen as the game draws it: furniture.js chair, facing the way they sit)
      if (pose === 'sit' && face !== 'right') { const cx = X - 5, base = face === 'down' ? Yf - 12 + 7 : Yf + 4; g.save(); g.translate(cx, base);
        if (face === 'up') { g.fillStyle = '#c8b48c'; g.fillRect(1.5, -9, 7, 3); g.fillStyle = '#7a4a2a'; g.fillRect(1.5, -17, 7, 2); g.fillRect(1.5, -17, 1.2, 17); g.fillRect(7.3, -17, 1.2, 17); g.fillRect(3.2, -15, 3.6, 1); }
        else { g.fillStyle = '#7a4a2a'; g.fillRect(1.5, -19, 7, 2); g.fillRect(1.5, -19, 1.2, 10); g.fillRect(7.3, -19, 1.2, 10); g.fillStyle = '#6a4024'; g.fillRect(3.2, -17, 3.6, 6); g.fillStyle = '#c8b48c'; g.fillRect(1, -9.5, 8, 3.5); g.fillStyle = '#7a4a2a'; g.fillRect(1.5, -6, 1, 6); g.fillRect(7.5, -6, 1, 6); }
        g.restore(); }
      try { G._drawFigure(g, q, 1000); } catch (e) { console.error(e.message); }
      if (pose === 'sit' && face === 'up') { const cx = X - 5, base = Yf + 4; g.save(); g.translate(cx, base); g.fillStyle = '#7a4a2a'; g.fillRect(1.5, -17, 7, 2); g.fillRect(1.5, -17, 1.2, 17); g.fillRect(7.3, -17, 1.2, 17); g.fillRect(3.2, -15, 3.6, 1); g.restore(); } // its back in front of them
      g.restore(); });
    Object.assign(q, save); });
  return c.toDataURL(); }, [sel, S]);
const fs = await import('fs'); const out = `/tmp/claude-0/-home-user/6baf35b6-edd4-5081-b216-fd84a6495f4c/scratchpad/sitzoom-${tag}.png`; fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
console.log(errs.length ? 'ERRORS ' + errs.slice(0, 4).join('\n') : 'ok', out); await b.close();
