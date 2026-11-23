// Screenshot a page: node tools/shot.mjs <file-or-url> out.png [width] [height] [wait ms]
// Waits for document.title === 'ready' when the page sets it.
import { createRequire } from 'module';
import { resolve } from 'path';
const { chromium } = createRequire(import.meta.url)('playwright');
const [, , target, out, w = 1400, h = 900, wait = 800] = process.argv;
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +w, height: +h } });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
const url = /^https?:/.test(target) ? target : 'file://' + resolve(target.split('?')[0]) + (target.includes('?') ? '?' + target.split('?')[1] : '');
await p.goto(url);
try { await p.waitForFunction(() => document.title === 'ready', null, { timeout: 15000 }); } catch (e) { }
await p.waitForTimeout(+wait); await p.screenshot({ path: out, fullPage: true }); await b.close();
if (errs.length) console.log('ERRORS:\n' + errs.slice(0, 10).join('\n')); else console.log('ok', out);
