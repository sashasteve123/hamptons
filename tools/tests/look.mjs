// The look, photographed: a fixed set of scenes, close-ups and portraits to compare an art pass before and after.
// Rooms (Alix's room at noon and night, the Hart living room, the Grand Dune hall, Ondine and Saint at night), the
// outdoors (the beach at noon and the golden hour, Main Street, the marina, a garden, the Linden Hill lawn), close-ups of
// Alix, Celeste and Grant standing and seated in a room and on the lawn (deviceScaleFactor 2, zoomed in), a contact sheet
// of them walking and seated (big), and their portraits. Works on an old build (for the "before" pictures).
//   PORT=8809 [QUALITY=best|smooth] node tools/tests/look.mjs [outDir] [tag] [only,names]
import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/')('playwright');
import { mkdirSync, writeFileSync } from 'fs';
const PORT = process.env.PORT || 8765, OUT = process.argv[2] || '/tmp/claude-0/-home-user/6baf35b6-edd4-5081-b216-fd84a6495f4c/scratchpad/look', TAG = process.argv[3] || 'after';
const QUAL = process.env.QUALITY || 'best', ONLY = process.argv[4] ? process.argv[4].split(',') : null;
mkdirSync(OUT, { recursive: true });
// [name, season, hour, [scene, x, y], cast to stage [[id, x, y, face, pose]] | null, close (dsf 2, zoomed)]
const SHOTS = [
  ['alix-room-noon', 'summer', 12, ['hart_upstairs', 7, 7.5], null],
  ['alix-room-night', 'summer', 22.5, ['hart_upstairs', 7, 7.5], null],
  ['hart-living', 'summer', 15, ['hart_house', 7, 5.5], null],
  ['grand-dune-hall', 'summer', 16, ['grand_dune', 27, 16], null],
  ['ondine-night', 'summer', 22, ['dune_club', 33, 30], null],
  ['saint-night', 'summer', 23.5, ['saint', 10, 8], null],
  ['beach-noon', 'summer', 12, ['east_end', 48, 103.6], null],
  ['beach-golden', 'summer', 19.7, ['east_end', 90, 103.6], null],
  ['main-street', 'summer', 15, ['east_end', 42, 35], null],
  ['marina', 'summer', 14, ['east_end', 52, 10], null],
  ['garden', 'summer', 10.5, ['east_end', 149, 57], null],
  ['linden-lawn', 'summer', 16.5, ['east_end', 9, 55], null],
  ['close-room', 'summer', 15, ['hart_house', 8, 5.5], [['celeste', 7, 7, 'up', 'sit'], ['grant', 10, 5, 'left', 'stand']], true],
  ['close-room-night', 'summer', 22, ['hart_house', 8, 5.5], [['celeste', 7, 7, 'up', 'sit'], ['grant', 10, 5, 'left', 'stand']], true],
  ['close-lawn', 'summer', 17.5, ['east_end', 148, 76], [['celeste', 150, 76, 'left', 'stand'], ['grant', 146, 75.5, 'right', 'stand']], true],
];
const b = await chromium.launch(); const errs = [];
async function page(dsf) { const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: dsf });
  p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1])); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(`http://127.0.0.1:${PORT}/dist/hamptons/#debug`); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(3500);
  await p.evaluate(() => { __game.endMoment?.(); for (const id of ['alix', 'celeste', 'grant']) __game.loadSource(__game.people[id].src); }); await p.waitForTimeout(1500); return p; }
async function shoot(p, [name, se, h, at, cast, close], file) {
  await p.evaluate(([se, h, at, cast, close, Q]) => { const G = __game; G.paused = false; G.state.settings.quality = Q; G.state.settings.zoom = close ? 1.9 : 1; G.setSeason(se); G.jumpTo(h); G.setWeather?.('clear');
    if (G.state.cur !== 'alix' && G.people.alix) G.state.cur = 'alix';
    G.place(G.me(), ...at); G.me().face = 'down'; G.endMoment?.();
    for (const [id, x, y, face, pose] of cast || []) { const q = G.people[id]; G.place(q, at[0], x, y); Object.assign(q, { face, pose, moving: false, pair: null, emote: null, goal: { scene: at[0], act: pose, pose } }); q._seatAt = null; q._seatFit = null; }
  }, [se, h, at, cast, !!close, QUAL]);
  await p.waitForTimeout(cast ? 2500 : 700); if (cast) await p.evaluate(cast => { const G = __game; G.paused = true; for (const [id, x, y, face, pose] of cast) { const q = G.people[id]; G.place(q, G.me().scene, x, y); Object.assign(q, { face, pose, moving: false }); } }, cast);
  await p.waitForTimeout(2600); await p.evaluate(() => __game.endMoment?.()); await p.waitForTimeout(600);
  await p.evaluate(() => { const st = document.createElement('style'); st.id = 'look-clean'; st.textContent = '#game > :not(#stage), #stage > :not(canvas), .ui, .toast, .banner { visibility: hidden !important; }'; document.head.append(st); }); // the picture only: no HUD
  await p.screenshot({ path: file }); await p.evaluate(() => document.getElementById('look-clean')?.remove()); await p.evaluate(() => { __game.paused = false; __game.state.settings.zoom = 1; });
  const info = await p.evaluate(() => { const G = __game; return `${G.clock?.clockStr?.() || ''} q${G.view.quality.level}`; });
  console.log(name.padEnd(18), info, '->', file);
}
const p1 = await page(1);
for (const s of SHOTS) { if (s[5] || (ONLY && !ONLY.includes(s[0]))) continue; await shoot(p1, s, `${OUT}/${TAG}-${s[0]}.png`); }
// the cast big: walking (down, right, up; four steps) and seated, drawn as the game draws them, on a sunlit lawn colour
if (!ONLY || ONLY.includes('figures')) {
  const url = await p1.evaluate(async () => { const G = __game, ids = ['alix', 'celeste', 'grant'], S = 5, CW = 34, CH = 56, cols = [['down', 0], ['down', 1], ['down', 2], ['right', 0], ['right', 1], ['right', 2], ['up', 1], ['down', 's'], ['right', 's'], ['up', 's']];
    const wc = document.createElement('canvas').getContext('2d'); for (let k = 0; k < 40; k++) { for (const id of ids) { const q = G.people[id]; for (const [f, st] of cols) { const sv = { face: q.face, moving: q.moving, pose: q.pose, step: q.step }; Object.assign(q, { face: f, moving: st !== 's', pose: st === 's' ? 'sit' : 'stand', step: st === 's' ? 0 : st }); try { G._drawFigure(wc, q, 1000); } catch (e) {} Object.assign(q, sv); } } await new Promise(r => setTimeout(r, 30)); }
    const c = document.createElement('canvas'); c.width = CW * S * cols.length; c.height = CH * S * ids.length; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, c.height); gr.addColorStop(0, '#9cc47a'); gr.addColorStop(1, '#86b466'); g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
    ids.forEach((id, ii) => cols.forEach(([f, st], ci) => { const q = G.people[id], sv = { x: q.x, y: q.y, face: q.face, moving: q.moving, pose: q.pose, step: q.step, pair: q.pair, emote: q.emote, goal: q.goal };
      Object.assign(q, { x: CW / 2, y: CH - (st === 's' ? 10 : 5), face: f, moving: st !== 's', pose: st === 's' ? 'sit' : 'stand', step: st === 's' ? 0 : st, pair: null, emote: null, goal: st === 's' ? { act: 'sit' } : null });
      g.save(); g.translate(ci * CW * S, ii * CH * S); g.scale(S, S); g.beginPath(); g.rect(0, 0, CW, CH); g.clip(); if (st === 's') { g.fillStyle = '#8a5a3c'; g.fillRect(CW / 2 - 9, CH - 30, 18, 18); g.fillStyle = '#e8dcc8'; g.fillRect(CW / 2 - 8, CH - 22, 16, 7); }
      try { G._drawFigure(g, q, 1000); } catch (e) { console.error(e.message); } g.restore(); Object.assign(q, sv); }));
    return c.toDataURL(); });
  writeFileSync(`${OUT}/${TAG}-figures.png`, Buffer.from(url.split(',')[1], 'base64')); console.log('figures'.padEnd(18), '->', `${OUT}/${TAG}-figures.png`);
}
if (!ONLY || ONLY.includes('portraits')) {
  const url = await p1.evaluate(async () => { const G = __game, ids = ['alix', 'celeste', 'grant'], W = 500, H = 600; for (let k = 0; k < 10; k++) { ids.forEach(id => G.portrait(G.people[id], 'smile', 2)); await new Promise(r => setTimeout(r, 200)); }
    const c = document.createElement('canvas'); c.width = W * ids.length; c.height = H; const g = c.getContext('2d'); g.fillStyle = '#2a2228'; g.fillRect(0, 0, c.width, c.height);
    ids.forEach((id, k) => { const pc = G.portrait(G.people[id], 'smile', 2); if (pc) g.drawImage(pc, k * W, 0, W, H); }); return c.toDataURL(); });
  writeFileSync(`${OUT}/${TAG}-portraits.png`, Buffer.from(url.split(',')[1], 'base64')); console.log('portraits'.padEnd(18), '->', `${OUT}/${TAG}-portraits.png`);
}
await p1.close();
const p2 = await page(2);
for (const s of SHOTS) { if (!s[5] || (ONLY && !ONLY.includes(s[0]))) continue; await shoot(p2, s, `${OUT}/${TAG}-${s[0]}.png`); }
await p2.close();
console.log(errs.length ? 'ERRORS ' + [...new Set(errs)].slice(0, 8).join('\n') : 'no errors'); await b.close();
