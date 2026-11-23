// node shoot.mjs tag '[["scene", x, y, hour, waitMs, "season?"], ...]'  -> scratchpad/sh-<tag>-<k>.png
import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/')('playwright');
const tag = process.argv[2], spots = JSON.parse(process.argv[3]);
const S = '/tmp/claude-0/-home-user/6baf35b6-edd4-5081-b216-fd84a6495f4c/scratchpad/sh-' + tag + '-';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1])); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('http://127.0.0.1:8765/dist/hamptons/#debug'); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(3000);
for (const [k, [sc, x, y, h, wait, se, day]] of spots.entries()) {
  await p.evaluate(([sc, x, y, h, se, day]) => { const G = __game; G.setSeason(se || 'summer'); if (day != null) { while (G.clock.weekday() !== day) G.jumpTo(G.clock.hour() + 24 > 47 ? 12 : G.clock.hour() + 24); } G.jumpTo(h); if (sc === 'go') G.goTo(x); else G.place(G.me(), sc, x, y); G.me().face = 'down'; }, [sc, x, y, h, se, day]);
  await p.waitForTimeout(wait || 3000);
  await p.evaluate(() => document.querySelectorAll('.toast').forEach(e => e.remove()));
  await p.screenshot({ path: `${S}${k}.png` });
}
console.log(errs.length ? 'ERRORS ' + [...new Set(errs)].slice(0, 6).join('\n') : 'no errors'); await b.close();
