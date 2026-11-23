import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/')('playwright');
const [sc, X, Y] = [process.argv[2], +process.argv[3], +process.argv[4]];
const b = await chromium.launch(); const p = await b.newPage();
await p.goto('http://127.0.0.1:8765/dist/hamptons/#debug'); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(2500);
console.log(await p.evaluate(([sc, X, Y]) => { const s = __game.scene(sc), out = []; for (let y = Y - 5; y <= Y + 5; y++) { let r = String(y).padStart(3) + ' '; for (let x = X - 8; x <= X + 8; x++) { const e = (__game.edges[sc] || []).find(e => e.tile[0] === x && e.tile[1] === y); r += e ? 'E' : s.wallTiles?.[y]?.[x] ? '#' : s.solid?.[y]?.[x] ? 'x' : '.'; } out.push(r); } return '    ' + Array.from({ length: 17 }, (_, i) => (X - 8 + i) % 10).join('') + '\n' + out.join('\n'); }, [sc, X, Y]));
await b.close();
