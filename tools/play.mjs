// Drive the built game in a browser and take screenshots (development only).
// node tools/play.mjs <url> <outprefix> [steps json]
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
const [, , url, out, stepsJson] = process.argv;
const steps = stepsJson ? JSON.parse(stepsJson) : [];
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; p.on('pageerror', e => errs.push('PAGE: ' + e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' '))); p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text().slice(0, 300)); });
await p.goto(url); await p.waitForTimeout(1500);
let i = 0;
for (const s of steps) {
  if (s.click) await p.click(s.click).catch(e => errs.push('click ' + s.click + ' ' + e.message.slice(0, 80)));
  if (s.key) for (let k = 0; k < (s.n || 1); k++) await p.keyboard.press(s.key);
  if (s.hold) { await p.keyboard.down(s.hold); await p.waitForTimeout(s.ms || 500); await p.keyboard.up(s.hold); }
  if (s.eval) { const r = await p.evaluate(s.eval).catch(e => 'ERR ' + e.message); if (r !== undefined) console.log('eval:', JSON.stringify(r).slice(0, 600)); }
  if (s.wait) await p.waitForTimeout(s.wait);
  if (s.shot) { await p.screenshot({ path: `${out}-${s.shot}.png` }); console.log('shot', `${out}-${s.shot}.png`); }
}
console.log(errs.length ? 'ERRORS:\n' + [...new Set(errs)].slice(0, 15).join('\n') : 'no errors');
await b.close();
