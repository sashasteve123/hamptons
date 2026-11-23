import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/')('playwright');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('http://127.0.0.1:8765/dist/hamptons/#debug'); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(3000);
// put Alix inside her own bed (a solid tile), lying down, then press a key
const r = await p.evaluate(() => { const G = __game, me = G.me(), sc = G.scene(me.def.home.scene); const spot = sc.spots[me.def.home.bed]; G.place(me, sc.id, spot[0], spot[1]); me.pose = 'sleep';
  return { at: [spot[0], spot[1]], solid: !!sc.solid[spot[1]][spot[0]] }; });
console.log('in bed', JSON.stringify(r));
await p.waitForTimeout(600); await p.keyboard.down('KeyS'); await p.waitForTimeout(700); await p.keyboard.up('KeyS'); await p.waitForTimeout(300);
console.log('after a key', await p.evaluate(() => { const G = __game, me = G.me(), sc = G.scene(me.scene), tx = Math.floor(me.x / 16), ty = Math.floor((me.y - 4) / 16); return `${tx},${ty} solid=${!!sc.solid[ty][tx]} pose=${me.pose}`; }));
// and the menu option from a solid tile
await p.evaluate(() => { const G = __game, me = G.me(), sc = G.scene(me.scene); for (let y = 0; y < sc.h; y++) for (let x = 0; x < sc.w; x++) if (sc.solid[y][x] && !sc.wallTiles?.[y]?.[x]) { me.x = x * 16 + 8; me.y = y * 16 + 12; return; } });
await p.keyboard.press('KeyU'); await p.waitForTimeout(300);
console.log('after U', await p.evaluate(() => { const G = __game, me = G.me(), sc = G.scene(me.scene), tx = Math.floor(me.x / 16), ty = Math.floor((me.y - 4) / 16); return `${tx},${ty} solid=${!!sc.solid[ty][tx]}`; }));
console.log(errs.length ? 'ERRORS ' + errs.join('\n') : 'no errors'); await b.close();
