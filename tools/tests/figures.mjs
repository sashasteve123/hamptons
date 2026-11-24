// node figures.mjs tag "alix:oxford_dress,grant:grey_suit" [scale=4] [walk|walk12|stand|hold|sit] -> scratchpad/figures/gal-<tag>.png
// rows down/side/up per person (an outfit id or wardrobe index after the colon), drawn through G._drawFigure; walk12: every gait pose
import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/')('playwright');
const OUT = '/tmp/claude-0/-home-user/6baf35b6-edd4-5081-b216-fd84a6495f4c/scratchpad/figures';
const tag = process.argv[2] || 'x', list = (process.argv[3] || 'alix:oxford_dress').split(','), S = +(process.argv[4] || 4), mode = process.argv[5] || 'walk';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 900 } });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('http://127.0.0.1:8765/dist/hamptons/#debug'); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(2500);
const ids = [...new Set(list.map(s => s.split(':')[0]))];
for (const id of ids) await p.evaluate(id => __game.loadSource(__game.people[id].src), id);
await p.waitForTimeout(3500);
const url = await p.evaluate(([list, S, mode]) => { const G = __game, CW = 34, CH = 54, faces = ['down', 'right', 'up'], steps = mode === 'stand' || mode === 'hold' ? [0] : mode === 'sit' ? [0, 1] : mode === 'walk12' ? [...Array(12).keys()].map(k => k / 3) : [0, .5, 1, 1.5, 2, 2.5, 3, 3.5];
  const sel = list.map(s => { const [id, o] = s.split(':'); const q = G.people[id]; const w = q.def.wardrobe || []; const oo = o ? (isNaN(+o) ? o : w[+o]?.id) : q.outfit; return [q, oo]; });
  const wc = document.createElement('canvas').getContext('2d'); for (const [q, oo] of sel) { const save = q.outfit; q.outfit = oo; for (let k = 0; k < 3; k++) { G._drawFigure(wc, q, 1000); const t0 = performance.now(); while (performance.now() - t0 < 10); } q.outfit = save; }
  const c = document.createElement('canvas'); c.width = CW * S * steps.length; c.height = CH * S * faces.length * sel.length; const g = c.getContext('2d'); g.fillStyle = '#b8d8a0'; g.fillRect(0, 0, c.width, c.height);
  sel.forEach(([q, oo], ii) => faces.forEach((f, fi) => steps.forEach((st, si) => { const save = { x: q.x, y: q.y, face: q.face, moving: q.moving, pose: q.pose, step: q.step, pair: q.pair, emote: q.emote, goal: q.goal, outfit: q.outfit };
    Object.assign(q, { x: CW / 2, y: CH - (mode === 'sit' ? 8 : 4), face: f, moving: !['stand', 'hold', 'sit'].includes(mode), pose: mode === 'sit' ? 'sit' : 'stand', step: st, pair: null, emote: null, goal: mode === 'hold' ? { act: ['drink', 'tea', 'read', 'flowers'][ii % 4] } : mode === 'sit' ? { act: si ? 'drink' : 'sit' } : null, outfit: oo });
    g.save(); g.translate(si * CW * S, (ii * faces.length + fi) * CH * S); g.scale(S, S); g.beginPath(); g.rect(0, 0, CW, CH); g.clip(); if (mode === 'sit') { g.fillStyle = '#a8504a'; g.fillRect(CW / 2 - 9, CH - 30, 18, 16); g.fillStyle = '#c0605a'; g.fillRect(CW / 2 - 8, CH - 20, 16, 6); } try { G._drawFigure(g, q, 1000); } catch (e) { console.error(e.message); } g.restore(); Object.assign(q, save); })));
  return c.toDataURL(); }, [list, S, mode]);
const fs = await import('fs'); fs.writeFileSync(`${OUT}/gal-${tag}.png`, Buffer.from(url.split(',')[1], 'base64'));
console.log(errs.length ? 'ERRORS ' + errs.slice(0, 4).join('\n') : 'ok', `${OUT}/gal-${tag}.png`); await b.close();
