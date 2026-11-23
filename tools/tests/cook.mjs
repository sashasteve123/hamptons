import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/')('playwright');
const S = '/tmp/claude-0/-home-user/6baf35b6-edd4-5081-b216-fd84a6495f4c/scratchpad/c-';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1360, height: 980 } });
const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1])); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('http://127.0.0.1:8765/dist/hamptons/#debug'); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(4000);
await p.evaluate(() => { const G = __game; G.place(G.me(), 'hart_house', 26, 3); G.me().face = 'up'; }); await p.waitForTimeout(1500);
await p.evaluate(() => __game.cook()); await p.waitForTimeout(600);
const V = { board: [176, 150], bowl: [470, 151], pot: [698, 110], pan: [866, 110], oven: [781, 310], plate: [470, 415] };
const cv = await p.$('.cook canvas.stagec'); const box = await cv.boundingBox();
const at = async v => { const [x, y] = V[v]; const box = await cv.boundingBox(); await p.mouse.click(box.x + x / 960 * box.width, box.y + y / 560 * box.height); await p.waitForTimeout(120); };
const ing = async k => { const g = await p.evaluate(k => __game.world.cooking.ingredients[k].g, k); await p.click(`.cook [data-sh="${g}"]`); await p.waitForTimeout(80); await p.click(`.cook .ing[data-k="${k}"]`); await p.waitForTimeout(80); };
const tool = async t => { const bs = await p.$$('.cook .tools button'); for (const x of bs) if ((await x.textContent()) === t) { await x.click(); break; } await p.waitForTimeout(120); };
const serve = async n => { await p.click('[data-serve]'); await p.waitForTimeout(300); console.log(n + ':', await p.evaluate(() => document.querySelector('.cook .done h3')?.textContent + ' / ' + document.querySelector('.cook .done .tip')?.textContent)); };
const again = async () => { const db = await p.$$('.cook .done .btn'); await db[db.length - 1].click(); await p.waitForTimeout(200); await p.click('[data-clear]'); };
// a lobster roll
await p.selectOption('.cook select', 'lobster_roll');
await ing('lobster'); await at('pot'); await tool('Boil'); await at('pot'); await at('board'); await tool('Dice');
await ing('bun'); await at('pan'); await tool('Fry'); await ing('corn'); await at('pot'); await tool('Boil');
await ing('lemon'); await at('board'); await tool('Slice');
await ing('mayonnaise'); await at('plate'); await ing('peach'); await at('oven'); await tool('Bake');
await ing('tomato'); { const box = await cv.boundingBox(); await p.mouse.move(box.x + 520 / 960 * box.width, box.y + 150 / 560 * box.height); await p.waitForTimeout(300);
await p.screenshot({ path: S + 'mid.png' });
await p.mouse.click(box.x + 10, box.y + 10); } // put the tomato back
await at('board'); await at('plate'); await at('pan'); await at('plate');
console.log('steps', await p.evaluate(() => [...document.querySelectorAll('.cook .step')].map(s => (s.classList.contains('ok') ? '✓ ' : '· ') + s.textContent).join(' | ')));
await serve('lobster roll'); await p.screenshot({ path: S + 'done.png' }); await again();
// cookies: chocolate chopped, kneaded with flour, butter, sugar, sliced, baked
await ing('chocolate'); await at('board'); await tool('Chop fine'); await at('board'); await at('bowl'); for (const k of ['flour', 'butter', 'sugar']) { await ing(k); await at('bowl'); } await tool('Knead'); await at('bowl'); await at('board'); await tool('Slice'); await at('board'); await at('oven'); await tool('Bake'); await at('oven'); await at('plate'); await serve('cookies'); await again();
// pavlova: meringue whisked and baked, cream whipped, raspberries
for (const k of ['egg', 'sugar']) { await ing(k); await at('bowl'); } await tool('Whisk'); await at('bowl'); await at('oven'); await tool('Bake'); await at('oven'); await at('plate'); await ing('cream'); await at('bowl'); await tool('Whisk'); await at('bowl'); await at('plate'); await ing('raspberries'); await at('plate'); await serve('pavlova');
await p.screenshot({ path: S + 'pavlova.png' }); await again();
// a mojito
for (const k of ['mint', 'lime', 'sugar', 'rum']) { await ing(k); await at('bowl'); } await tool('Mix'); await at('bowl'); await at('plate'); for (const k of ['soda', 'ice']) { await ing(k); await at('plate'); } await serve('mojito'); await again();
await p.click('[data-sh="sea"]'); await p.waitForTimeout(200); await p.screenshot({ path: S + 'larder.png', clip: { x: 0, y: 40, width: 1360, height: 260 } });
console.log(errs.length ? 'ERRORS ' + errs.slice(0, 6).join('\n') : 'no errors'); await b.close();
