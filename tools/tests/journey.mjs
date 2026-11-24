import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/')('playwright');
const S = '/tmp/claude-0/-home-user/6baf35b6-edd4-5081-b216-fd84a6495f4c/scratchpad/jn-';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1])); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('http://127.0.0.1:8765/dist/hamptons/#debug'); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(3500);
await p.evaluate(() => { const G = __game; G.state.settings.alwaysRun = true; G.place(G.me(), 'hart_upstairs', 8, 6); }); await p.waitForTimeout(1500);
// open the map, pick a place, choose "watch"
await p.click('[data-a="map"]'); await p.waitForTimeout(600);
const rows = await p.$$('.maplist .row'); let picked = '';
for (const r of rows) { const t = await r.textContent(); if (/Dot/.test(t)) { picked = t; await r.click(); break; } }
// the ways to go: the sheet under the map (EASE: one clear Go, the others beside it), or the quiet box when there's no panel
await p.waitForTimeout(500); console.log('picked', picked.trim().slice(0, 40), '| choices:', (await p.$$eval('.gosheet [data-way], .dlg .choices button', bs => bs.map(x => x.textContent))).join(' | '));
if (await p.$('.gosheet [data-way="watch"]')) await p.click('.gosheet [data-way="watch"]');
else { const bs = await p.$$('.dlg .choices button'); for (const x of bs) if ((await x.textContent()).startsWith('Walk there and watch')) { await x.click(); break; } }
await p.waitForTimeout(500); { const gb = await p.$$('.dlg .choices button'); for (const x of gb) if (/Go as I am/.test(await x.textContent())) { await x.click(); break; } }
for (let i = 0; i < 40; i++) { await p.waitForTimeout(1500); const st = await p.evaluate(() => { const G = __game, j = G.journey(); return `${G.here()} ${Math.floor(G.me().x / 16)},${Math.floor(G.me().y / 16)} ${j ? 'going' : 'done'}`; }); if (i % 4 === 0 || st.endsWith('done')) console.log(i, st, await p.evaluate(() => [...document.querySelectorAll('.toast')].map(t => t.textContent).join(' / '))); if (i === 8) await p.screenshot({ path: S + 'mid.png' }); if (st.endsWith('done')) break; }
await p.screenshot({ path: S + 'end.png' });
console.log(errs.length ? 'ERRORS ' + [...new Set(errs)].slice(0, 6).join('\n') : 'no errors'); await b.close();
