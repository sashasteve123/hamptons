// Moods you can read: a contact sheet. Rows: people; columns: each mood standing (front, side) and seated front, then the
// portrait in that mood. node moodsheet.mjs tag "alix,grant,celeste" [scale]
import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/')('playwright');
const S = '/tmp/claude-0/-home-user/6baf35b6-edd4-5081-b216-fd84a6495f4c/scratchpad/';
const tag = process.argv[2] || 'x', sel = (process.argv[3] || 'alix,grant,celeste,theo').split(','), K = +(process.argv[4] || 5);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 900 } });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('http://127.0.0.1:8765/dist/hamptons/#debug'); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(2500);
for (const id of sel) await p.evaluate(id => { __game.loadSource(__game.people[id].src); __game.portrait(__game.people[id], 'happy', 2); }, id);
await p.waitForTimeout(4000);
const url = await p.evaluate(([sel, K]) => { const G = __game, MOODS = [['', null], ['happy', { k: 'happy', head: 1 }], ['sad', { k: 'sad', head: -1 }], ['hungover', { k: 'hungover', head: -.5, glasses: true, hand: true }], ['angry', { k: 'angry', fold: true }], ['love', { k: 'love', head: 1 }]];
  const CW = 26, CH = 50, PWD = 44, cols = [['down', 'stand'], ['right', 'stand'], ['down', 'sit']], cellW = CW * cols.length + PWD, W = cellW * MOODS.length * K, H = (CH + 6) * sel.length * K;
  const c = document.createElement('canvas'); c.width = W; c.height = H + 30; const g = c.getContext('2d'); g.fillStyle = '#d8c4a8'; g.fillRect(0, 0, W, H + 30);
  g.fillStyle = '#3a2a24'; g.font = `${8 * K / 2}px serif`; MOODS.forEach(([m], i) => g.fillText(m || 'calm', i * cellW * K + 6, 20));
  sel.forEach((id, r) => { const q = G.people[id], save = { x: q.x, y: q.y, face: q.face, moving: q.moving, pose: q.pose, pair: q.pair, emote: q.emote, goal: q.goal, scene: q.scene, _ml: q._ml, playing: q.playing };
    MOODS.forEach(([mood, ml], mi) => { cols.forEach(([face, pose], ci) => { const X = CW / 2, Yf = CH - 6;
        Object.assign(q, { x: X, y: Yf, face, moving: false, pose, pair: null, emote: null, goal: { act: 'wait' }, scene: '__none', _ml: ml, playing: false }); q._seatAt = null;
        g.save(); g.translate((mi * cellW + ci * CW) * K, 30 + r * (CH + 6) * K); g.scale(K, K); g.beginPath(); g.rect(0, 0, CW, CH); g.clip();
        try { G._drawFigure(g, q, 1000); } catch (e) { console.error(e.message); } g.restore(); });
      const pc = G.portrait(q, mood || 'smile', 2); if (pc) g.drawImage(pc, (mi * cellW + CW * 3 + 2) * K, 30 + (r * (CH + 6) + 4) * K, (PWD - 4) * K, (PWD - 4) * 1.2 * K); });
    Object.assign(q, save); });
  return c.toDataURL(); }, [sel, K]);
const fs = await import('fs'); const out = `${S}moods-${tag}.png`; fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
console.log(errs.length ? 'ERRORS ' + errs.slice(0, 4).join('\n') : 'ok', out); await b.close();
