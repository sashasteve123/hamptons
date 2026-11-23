import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/')('playwright');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 760 } });
await p.goto('http://127.0.0.1:8765/dist/hamptons/#debug'); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(3000);
for (const [x, y] of [[90, 97], [60, 20], [120, 66]]) { await p.evaluate(([x, y]) => { const G = __game; G.setSeason('summer'); G.jumpTo(14); G.place(G.me(), 'east_end', x, y); }, [x, y]); await p.waitForTimeout(2500);
  const ms = await p.evaluate(async () => { const t = performance.now(); let n = 0; await new Promise(r => { const f = () => { if (++n < 90) requestAnimationFrame(f); else r(); }; requestAnimationFrame(f); }); return (performance.now() - t) / 90; }); console.log(x, y, ms.toFixed(1), 'ms/frame'); }
await b.close();
