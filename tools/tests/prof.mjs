// profile one frame's parts: wrap view internals by timing view.draw and the frame, plus a CPU profile
import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/')('playwright');
import fs from 'fs';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
await p.goto('http://127.0.0.1:8765/dist/hamptons/#debug'); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(3000);
const spots = JSON.parse(process.argv[2] || '[["east_end",90,97,15],["east_end",60,22,15],["dune_club",12,20,20]]');
const cdp = await p.context().newCDPSession(p); await p.evaluate(q => { window.__Q = q; }, !!process.env.Q);
for (const [sc, x, y, h] of spots) {
  await p.evaluate(([sc, x, y, h]) => { const G = __game; G.setSeason('summer'); G.jumpTo(h); G.place(G.me(), sc, x, y); if (window.__Q) G.state.settings.quality = 'smooth'; }, [sc, x, y, h]); await p.waitForTimeout(2500);
  const r = await p.evaluate(async () => { const G = __game, v = G.view, d0 = v.draw; let tv = 0, n = 0; v.draw = (...a) => { const t = performance.now(); d0(...a); tv += performance.now() - t; n++; };
    const t = performance.now(); let f = 0; await new Promise(r => { const k = () => { if (++f < 60) requestAnimationFrame(k); else r(); }; requestAnimationFrame(k); }); const tot = (performance.now() - t) / 60; v.draw = d0; return `frame ${tot.toFixed(1)} ms, view.draw ${(tv / n).toFixed(1)} ms`; });
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.start'); await p.waitForTimeout(2500); const { profile } = await cdp.send('Profiler.stop');
  const self = {}; const byId = new Map(profile.nodes.map(n => [n.id, n])); const dt = profile.timeDeltas; const counts = {};
  profile.samples.forEach((id, i) => { counts[id] = (counts[id] || 0) + (dt[i] || 0); });
  for (const [id, us] of Object.entries(counts)) { const n = byId.get(+id), cf = n.callFrame, k = `${cf.functionName || '(anon)'} :${cf.lineNumber}`; self[k] = (self[k] || 0) + us; }
  const tot = Object.values(self).reduce((a, b) => a + b, 0);
  const par = new Map(); for (const n of profile.nodes) for (const c of n.children || []) par.set(c, n.id);
  const incl = {}; for (const [id, us] of Object.entries(counts)) { const seen = new Set(); let k = +id; while (k != null) { const n = byId.get(k), nm = n.callFrame.functionName || '(anon)'; if (!seen.has(nm)) { seen.add(nm); incl[nm] = (incl[nm] || 0) + us; } k = par.get(k); } }
  console.log('  inclusive: ' + Object.entries(incl).filter(([k]) => !/^\(|^frame$|^view.draw$|^G3?\.?view.draw/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, 24).map(([k, v]) => `${k} ${(v / tot * 100).toFixed(1)}%`).join(', '));
  console.log(`== ${sc} ${x},${y} @${h}: ${r}`); console.log(Object.entries(self).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => `  ${(v / tot * 100).toFixed(1)}% ${k}`).join('\n'));
}
await b.close();
