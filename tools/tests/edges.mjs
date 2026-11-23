import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/')('playwright');
const b = await chromium.launch(); const p = await b.newPage();
await p.goto('http://127.0.0.1:8765/dist/hamptons/#debug'); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(2500);
console.log(await p.evaluate(() => { const G = __game, out = [];
  for (const [s, es] of Object.entries(G.edges)) for (const e of es) {
    // bounce: arriving at e.arrive in e.to stands on an edge of e.to that leads straight back
    const back = (G.edges[e.to] || []).find(x => x.tile[0] === e.arrive[0] && x.tile[1] === e.arrive[1]);
    const near = (G.edges[e.to] || []).find(x => Math.abs(x.tile[0] - e.arrive[0]) + Math.abs(x.tile[1] - e.arrive[1]) <= 0);
    const sc = G.scene(e.to), solid = sc?.solid?.[e.arrive[1]]?.[e.arrive[0]];
    if (back || solid) out.push(`${s} -> ${e.to} arrive ${e.arrive} ${back ? 'ON EDGE back to ' + back.to : ''} ${solid ? 'SOLID' : ''}`); }
  return out.join('\n') || 'none'; }));
await b.close();
