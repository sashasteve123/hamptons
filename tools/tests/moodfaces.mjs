// portraits in a mood for many people: a contact sheet, and the landmarks found. node faces.mjs tag mood "ids|core"
import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/')('playwright');
const S = '/tmp/claude-0/-home-user/6baf35b6-edd4-5081-b216-fd84a6495f4c/scratchpad/';
const tag = process.argv[2] || 'x', mood = process.argv[3] || 'hungover', sel0 = process.argv[4] || 'core';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 900 } });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('http://127.0.0.1:8765/dist/hamptons/#debug'); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(2500);
const ids = await p.evaluate(s => s === 'core' ? Object.values(__game.people).filter(q => q.core).map(q => q.id).concat(['noor', 'bianca', 'nick', 'mimi', 'gabriel', 'lacey']) : s.split(','), sel0);
for (const id of ids) await p.evaluate(id => { __game.loadSource(__game.people[id].src); }, id);
await p.waitForTimeout(5000);
for (const id of ids) await p.evaluate(([id, mood]) => { try { __game.portrait(__game.people[id], mood, 2); __game.portrait(__game.people[id], 'smile', 2); } catch (e) {} }, [id, mood]);
await p.waitForTimeout(1500);
const r = await p.evaluate(([ids, mood]) => { const G = __game, N = ids.length, cols = 6, CW = 220, CH = 132, c = document.createElement('canvas'); c.width = cols * CW; c.height = Math.ceil(N / cols) * CH; const g = c.getContext('2d'); g.fillStyle = '#eee'; g.fillRect(0, 0, c.width, c.height); const lm = [];
  ids.forEach((id, i) => { const q = G.people[id], a = G.portrait(q, 'smile', 2), m = G.portrait(q, mood, 2), x = (i % cols) * CW, y = Math.floor(i / cols) * CH; if (a) g.drawImage(a, x + 4, y + 4, 100, 120); if (m) g.drawImage(m, x + 108, y + 4, 100, 120); g.fillStyle = '#000'; g.font = '11px sans-serif'; g.fillText(id, x + 6, y + 14);
    const L = m?._lm; lm.push(`${id}: eyes ${JSON.stringify((L?.eyes || []).map(e => [Math.round(e.x), Math.round(e.y)]))} mouth ${L?.mouth ? [Math.round(L.mouth.x), Math.round(L.mouth.y)] : '-'} ey ${Math.round(L?.ey || 0)} cx ${L?.cx}`); });
  return { url: c.toDataURL(), lm }; }, [ids, mood]);
const fs = await import('fs'); const out = `${S}faces-${tag}.png`; fs.writeFileSync(out, Buffer.from(r.url.split(',')[1], 'base64'));
console.log(r.lm.join('\n')); console.log(errs.length ? 'ERRORS ' + errs.slice(0, 4).join('\n') : 'ok', out); await b.close();
