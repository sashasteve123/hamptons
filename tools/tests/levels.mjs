import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/')('playwright');
const S = '/tmp/claude-0/-home-user/6baf35b6-edd4-5081-b216-fd84a6495f4c/scratchpad/';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('http://127.0.0.1:8765/dist/hamptons/#debug'); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(3000);
const spots = [['east_end', 90, 97, 15, 'heat'], ['east_end', 60, 22, 15, 'clear'], ['east_end', 60, 22, 21.5, 'clear']];
const timeIt = () => p.evaluate(async () => { const t = performance.now(); let f = 0; await new Promise(r => { const k = () => { if (++f < 50) requestAnimationFrame(k); else r(); }; requestAnimationFrame(k); }); return ((performance.now() - t) / 50).toFixed(1); });
for (const [sc, x, y, h, w] of spots) {
  await p.evaluate(([sc, x, y, h, w]) => { const G = __game; G.setSeason('summer'); G.setWeather?.(w); G.jumpTo(h); G.place(G.me(), sc, x, y); }, [sc, x, y, h, w]); await p.waitForTimeout(2500);
  const out = [];
  for (const lv of [0, 1, 2, 3]) { await p.evaluate(lv => { const v = __game.view, Q = v.quality; Q.mode = 'fixed'; Q.level = -1; v.govern(0, performance.now(), 'auto'); Q.mode = 'fixed'; }, lv);
    await p.evaluate(lv => { const v = __game.view, Q = v.quality; /* force the level */ const css = [v.canvas.getBoundingClientRect().width, v.canvas.getBoundingClientRect().height]; Q.level = lv; v.resize(css[0], css[1]); }, lv);
    await p.evaluate(() => { __game.state.settings.quality = 'fixed'; });
    await p.waitForTimeout(400); out.push(`L${lv}: ${await timeIt()}ms R=${await p.evaluate(() => __game.view.R)}`);
    await p.screenshot({ path: `${S}lv${lv}-${sc}-${h}.png` }); }
  console.log(sc, x, y, h, w, '|', out.join(' · '));
}
await p.evaluate(() => { __game.state.settings.quality = 'auto'; });
console.log(errs.length ? 'ERRORS ' + errs.join('\n') : 'no errors'); await b.close();
