import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/')('playwright');
const b = await chromium.launch(); const p = await b.newPage();
await p.goto('http://127.0.0.1:8765/dist/hamptons/#debug'); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(2500);
console.log(await p.evaluate(async () => { const O = await import('/engine/world/_path_old.js'), N = await import('/engine/world/path.js'), G = __game;
  const ids = ['east_end', ...Object.keys(G.edges).filter(k => k !== 'east_end').slice(0, 25)]; let n = 0, bad = [], to = 0, tn = 0, nulls = 0;
  const cost = P => { if (!P) return null; let c = 0; for (let i = 1; i < P.length; i++) c += (P[i][0] !== P[i - 1][0] && P[i][1] !== P[i - 1][1]) ? 1.41 : 1; return c; };
  let seed = 7; const rnd = m => { seed = (seed * 1103515245 + 12345) >>> 0; return seed % m; };
  for (const id of ids) { const sc = G.scene(id); if (!sc) continue; const q = id === 'east_end' ? 400 : 120;
    for (let i = 0; i < q; i++) { const sx = rnd(sc.w), sy = rnd(sc.h), tx = rnd(sc.w), ty = rnd(sc.h), o = { toSolid: i % 2 === 0 };
      let t = performance.now(); const a = O.findPath(sc, sx, sy, tx, ty, o); to += performance.now() - t; t = performance.now(); const c = N.findPath(sc, sx, sy, tx, ty, o); tn += performance.now() - t; n++;
      if (!a) nulls++;
      if (!!a !== !!c) bad.push(`${id} ${sx},${sy}->${tx},${ty} old ${a ? 'path' : 'null'} new ${c ? 'path' : 'null'}`);
      else if (a && Math.abs(cost(a) - cost(c)) > 2.5) bad.push(`${id} cost ${cost(a).toFixed(1)} vs ${cost(c).toFixed(1)}`); } }
  return `${n} queries (${nulls} unreachable): old ${to.toFixed(0)}ms, new ${tn.toFixed(0)}ms; mismatches ${bad.length}\n` + bad.slice(0, 8).join('\n'); }));
await b.close();
