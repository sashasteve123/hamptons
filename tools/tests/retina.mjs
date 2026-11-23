import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/')('playwright');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('http://127.0.0.1:8765/dist/hamptons/#debug'); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(3500);
await p.evaluate(() => { const G = __game; G.place(G.me(), 'east_end', 76, 72); }); await p.waitForTimeout(2500);
console.log('canvas', await p.evaluate(() => { const c = document.querySelector('canvas'); return `${c.width}x${c.height} R=${__game.view.R}`; }));
await p.screenshot({ path: '/tmp/claude-0/-home-user/6baf35b6-edd4-5081-b216-fd84a6495f4c/scratchpad/retina.png', clip: { x: 440, y: 200, width: 400, height: 300 } });
const ms = await p.evaluate(async () => { const t = performance.now(); let n = 0; await new Promise(r => { const f = () => { if (++n < 90) requestAnimationFrame(f); else r(); }; requestAnimationFrame(f); }); return (performance.now() - t) / 90; });
console.log('retina ms/frame', ms.toFixed(1)); console.log(errs.length ? 'ERRORS ' + [...new Set(errs)].slice(0, 5).join('\n') : 'no errors'); await b.close();
