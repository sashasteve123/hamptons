import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/')('playwright');
const b = await chromium.launch();
for (const nowarm of [true, false]) { const p = await b.newPage({ viewport: { width: 1280, height: 800 } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8765/dist/hamptons/#debug'); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(2000);
  await p.evaluate(nw => { globalThis.__noWarm = nw; const G = __game; G.state.settings.quality = 'best'; G.state.settings.alwaysRun = true; G.jumpTo(11); G.place(G.me(), 'east_end', 30, 22); for (const s of Object.values(G.scenes || {})) s.chunks?.clear?.(); G.scene('east_end').chunks.clear(); }, nowarm);
  await p.waitForTimeout(2500);
  await p.evaluate(() => { window.__iv = []; let l = performance.now(); const k = t => { window.__iv.push(t - l); l = t; if (window.__iv.length < 100000) requestAnimationFrame(k); }; requestAnimationFrame(k); });
  await p.keyboard.down('KeyD'); await p.waitForTimeout(14000); await p.keyboard.up('KeyD');
  const r = await p.evaluate(() => { const a = window.__iv.slice(5).sort((x, y) => x - y), q = f => a[Math.floor(a.length * f)].toFixed(0); return `frames ${a.length}, median ${q(.5)}ms, p95 ${q(.95)}ms, max ${a[a.length - 1].toFixed(0)}ms, >70ms: ${a.filter(x => x > 70).length}; walked to x=${(__game.me().x / 16).toFixed(0)}`; });
  console.log(nowarm ? 'without pre-painting:' : 'with pre-painting:   ', r, errs.length ? 'ERR ' + errs[0] : ''); await p.close(); }
await b.close();
