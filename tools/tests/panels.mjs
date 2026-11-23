import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/')('playwright');
const S = '/tmp/claude-0/-home-user/6baf35b6-edd4-5081-b216-fd84a6495f4c/scratchpad/';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('http://127.0.0.1:8765/dist/hamptons/artifact.html#debug'); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(2500);
for (let i = 0; i < 30 && await p.evaluate(() => !!__game.momentView?.()); i++) await p.waitForTimeout(1000);
await p.evaluate(() => document.querySelector('.layer .x')?.click()); await p.waitForTimeout(300);
const title = () => p.evaluate(() => { const h = document.querySelector('.layer .panel h2, .layer h2'); return h ? h.textContent : '(none)'; });
for (const [k, name] of [['KeyK', 'People'], ['KeyC', 'People-play'], ['KeyI', 'Things'], ['KeyO', 'Things-pastimes'], ['KeyN', 'Journal'], ['KeyM', 'Map'], ['Backquote', 'Cheats'], ['Shift+Backquote', 'Debug']]) { await p.keyboard.press(k); await p.waitForTimeout(700); console.log(name, '→', await title()); await p.screenshot({ path: `${S}panel-${name}.png` }); await p.evaluate(() => __game.ui?.close?.() ?? document.querySelector('.layer .x')?.click()); await p.waitForTimeout(400); }
console.log('HUD buttons:', await p.$$eval('.btns .btn', bs => bs.map(b => b.textContent.trim() || b.getAttribute('aria-label')).join(' | ')));
console.log(errs.length ? 'ERRORS ' + errs.join('\n') : 'no errors'); await b.close();
