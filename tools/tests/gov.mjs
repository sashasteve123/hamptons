import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/')('playwright');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('http://127.0.0.1:8765/dist/hamptons/#debug'); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(2000);
await p.evaluate(() => { const G = __game; G.setSeason('summer'); G.jumpTo(15); G.place(G.me(), 'east_end', 90, 97); });
const log = []; for (let i = 0; i < 10; i++) { await p.waitForTimeout(1500); log.push(await p.evaluate(() => { const Q = __game.view.quality; return `L${Q.level} ema${Q.ema.toFixed(0)} R${__game.view.R}`; })); }
console.log(log.join(' | '));
await p.evaluate(() => { __game.state.settings.quality = 'best'; }); await p.waitForTimeout(800); console.log('best ->', await p.evaluate(() => `L${__game.view.quality.level} R${__game.view.R}`));
await p.evaluate(() => { __game.state.settings.quality = 'smooth'; }); await p.waitForTimeout(800); console.log('smooth ->', await p.evaluate(() => `L${__game.view.quality.level} R${__game.view.R}`));
console.log(errs.length ? 'ERRORS ' + errs.join('\n') : 'no errors'); await b.close();
