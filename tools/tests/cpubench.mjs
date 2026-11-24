// Smoothness bench by CPU time (robust when the machine is shared): for each spot, in a fresh page, the main thread's
// CPU time per frame (trace tdur of its top-level tasks / frames), at a quality level; and the arrival: the longest
// main-thread task (CPU ms) in the 3 s after arriving.
// URL=... node cpubench.mjs [indices] [best|auto|smooth]
import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/')('playwright');
const URL = process.env.URL || 'http://127.0.0.1:8765/dist/hamptons/#debug';
const SPOTS = [
  ['outdoor 90,97', 'summer', 14, "G.place(G.me(), 'east_end', 90, 97)"],
  ['outdoor 60,20', 'summer', 14, "G.place(G.me(), 'east_end', 60, 20)"],
  ['outdoor 120,66', 'summer', 14, "G.place(G.me(), 'east_end', 120, 66)"],
  ['Ondine 8:30pm', 'summer', 20.5, "G.place(G.me(), 'dune_club', 33, 30)"],
  ['beach noon', 'summer', 12, "G.place(G.me(), 'east_end', 48, 99)"],
  ['party night', 'summer', 22.5, "{ const pl = G.places[G.partyPlace()], s = pl.spots.find(s => Array.isArray(s)); G.place(G.me(), pl.scene, s[0], s[1] + 1); }"],
];
const only = process.argv[2] && process.argv[2] !== 'all' ? process.argv[2].split(',').map(Number) : null, Q = (process.argv[3] || 'best').split(',');
const b = await chromium.launch();
async function trace(p, ms) { const cdp = await p.context().newCDPSession(p); const ev = []; cdp.on('Tracing.dataCollected', e => ev.push(...e.value)); const done = new Promise(r => cdp.once('Tracing.tracingComplete', r));
  await cdp.send('Tracing.start', { categories: 'toplevel,devtools.timeline,disabled-by-default-devtools.timeline.frame' }); await p.waitForTimeout(ms); await cdp.send('Tracing.end'); await done; await cdp.detach();
  const names = {}; for (const e of ev) if (e.ph === 'M' && e.name === 'thread_name') names[e.pid + ':' + e.tid] = e.args.name;
  const main = ev.filter(e => names[e.pid + ':' + e.tid] === 'CrRendererMain'); const pid = main[0]?.pid;
  const tasks = main.filter(e => e.ph === 'X' && (e.name === 'ThreadControllerImpl::RunTask' || e.name === 'RunTask') && e.tdur != null);
  // top-level only: drop tasks nested inside another
  tasks.sort((a, b) => a.ts - b.ts); const top = []; let end = -1; for (const t of tasks) { if (t.ts >= end) { top.push(t); end = t.ts + t.dur; } }
  const frames = main.filter(e => e.name === 'FireAnimationFrame').length;
  const cpu = top.reduce((s, t) => s + t.tdur, 0) / 1000, worst = Math.max(...top.map(t => t.tdur)) / 1000, wall = top.reduce((s, t) => s + t.dur, 0) / 1000;
  return { frames, cpu, worst, wall }; }
for (const [i, [name, season, h, go]] of SPOTS.entries()) { if (only && !only.includes(i)) continue;
  const p = await b.newPage({ viewport: { width: 1280, height: 760 } }); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(URL); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(3000); await p.evaluate(() => __game.endMoment?.()); if (process.env.TWEAK) await p.evaluate(t => (0, eval)(t), process.env.TWEAK);
  await p.evaluate(([se, h, q]) => { const G = __game; G.state.settings.quality = q; G.setSeason(se); G.jumpTo(h); }, [season, h, Q[0]]); await p.waitForTimeout(2500);
  const tr = trace(p, 3000); await p.waitForTimeout(150); await p.evaluate(go => (0, eval)(go.replace(/\bG\b/g, '__game')), go); const arr = await tr;
  await p.waitForTimeout(3000); const res = [];
  for (const q of Q) { await p.evaluate(q => { __game.state.settings.quality = q; }, q); await p.waitForTimeout(2500); const s = await trace(p, 2500); const lv = await p.evaluate(() => __game.view.quality.level);
    res.push(`${q}(q${lv}) ${(s.cpu / s.frames).toFixed(1)} cpu-ms/f, ${(2500 / s.frames).toFixed(1)} ms/f wall`); }
  console.log(`${name.padEnd(15)} arrival: worst task ${arr.worst.toFixed(0)} cpu-ms | ${res.join(' | ')}${errs.length ? ' | ERR ' + errs[0] : ''}`); await p.close(); }
await b.close();
