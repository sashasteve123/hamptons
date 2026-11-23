import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/')('playwright');
const b = await chromium.launch(); const p = await b.newPage();
await p.goto('http://127.0.0.1:8765/dist/hamptons/#debug'); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(2500);
console.log(await p.evaluate(() => { const G = __game, bad = []; let n = 0;
  for (const [s, es] of Object.entries(G.edges)) for (const e of es) { const sc = G.scene(e.to); if (sc.outdoor) continue; n++;
    const isEdge = (x, y) => (G.edges[e.to] || []).some(f => f.tile[0] === x && f.tile[1] === y), open = (x, y) => !sc.solid[y]?.[x] && !isEdge(x, y) && x >= 0 && y >= 0 && x < sc.w && y < sc.h;
    const [ax, ay] = e.arrive, pocket = ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => open(ax + dx, ay + dy));
    if (sc.solid[ay]?.[ax] || pocket) bad.push(`${s} -> ${e.to} ${ax},${ay} ${sc.solid[ay]?.[ax] ? 'solid' : 'dead-end'}`); }
  // and where you actually land now
  G.place(G.me(), 'dune_penthouse', 6, 9); const e = G.edges.dune_penthouse[0]; G._enter?.(e);
  return `${n} indoor arrivals; raw data problems: ${bad.length}\n` + bad.join('\n'); }));
await b.close();
