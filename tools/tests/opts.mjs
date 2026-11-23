import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/')('playwright');
const S = '/tmp/claude-0/-home-user/6baf35b6-edd4-5081-b216-fd84a6495f4c/scratchpad/op-';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1])); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('http://127.0.0.1:8765/dist/hamptons/#debug'); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(3500);
// 1. rooms not darkened
await p.evaluate(() => { const G = __game; G.place(G.me(), 'hart_house', 26, 5); }); await p.waitForTimeout(2500); await p.screenshot({ path: S + 'room.png' });
// 2. running: hold Shift + D for 1 s vs D alone
const dist = async shift => { const x0 = await p.evaluate(() => __game.me().x); if (shift) await p.keyboard.down('Shift'); await p.keyboard.down('KeyD'); await p.waitForTimeout(800); await p.keyboard.up('KeyD'); if (shift) await p.keyboard.up('Shift'); await p.waitForTimeout(200); return Math.round(await p.evaluate(() => __game.me().x) - x0); };
await p.evaluate(() => { const G = __game; G.place(G.me(), 'east_end', 40, 96); }); await p.waitForTimeout(1500);
console.log('walk', await dist(false), 'run', await dist(true));
// 3. saves: save to slot 2, change money, load back
await p.evaluate(() => __game.saves.open()); await p.waitForTimeout(500); const sb = await p.$$('.saves [data-a="save"]'); await sb[1].click(); await p.waitForTimeout(600); await p.screenshot({ path: S + 'saves.png' });
const before = await p.evaluate(() => __game.me().money); await p.evaluate(() => { __game.me().money += 99999; __game.saveNow?.(); });
await p.evaluate(() => __game.saves.loadFrom(2)); await p.waitForTimeout(2500); await p.click('[data-s]').catch(() => {}); await p.waitForTimeout(2500);
console.log('money before', before, 'after load', await p.evaluate(() => __game.me().money));
// 4. debug panel + overlays
await p.keyboard.press('Shift+Backquote'); await p.waitForTimeout(500); await p.screenshot({ path: S + 'debug.png' });
for (const k of ['fps', 'who', 'grid']) await p.click(`.dbg [data-tog="${k}"]`); await p.keyboard.press('Escape'); await p.waitForTimeout(1500); await p.screenshot({ path: S + 'overlays.png' });
await p.evaluate(() => __game.debug.open()); await p.waitForTimeout(300); await p.selectOption('.dbg [data-who]', 'celeste'); await p.click('.dbg [data-act="inspect"]'); await p.waitForTimeout(300); console.log('inspect:', (await p.textContent('.dbg [data-out]')).slice(0, 200).replace(/\n/g, ' '));
// 5. menu has the rows
await p.keyboard.press('Escape'); await p.click('[data-a="menu"]'); await p.waitForTimeout(300); console.log('menu:', (await p.$$eval('.panel .row b', bs => bs.map(x => x.textContent))).join(' | '));
console.log(errs.length ? 'ERRORS ' + [...new Set(errs)].slice(0, 6).join('\n') : 'no errors'); await b.close();
