import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/')('playwright');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('http://127.0.0.1:8765/dist/hamptons/#debug'); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(2500);
await p.evaluate(() => { const G = __game; G.jumpTo(11); G.place(G.me(), 'east_end', 60, 17); }); await p.waitForTimeout(1200);
const cam = () => p.evaluate(() => { const v = __game.view, me = __game.me(); return { cx: Math.round(v.cam.x), cy: Math.round(v.cam.y), mx: Math.round(me.x), my: Math.round(me.y), path: !!me.path?.length, look: [Math.round(__game.look.x), Math.round(__game.look.y)] }; });
console.log('moment:', await p.evaluate(() => JSON.stringify(__game.momentView?.() || null)), 'build cam:', await p.evaluate(() => JSON.stringify(__game.build?.camera?.() || null)), 'scene', await p.evaluate(() => __game.here()));
for (let i = 0; i < 30 && await p.evaluate(() => !!__game.momentView?.()); i++) await p.waitForTimeout(1000);
await p.evaluate(() => { __game.place(__game.me(), 'east_end', 60, 17); }); await p.waitForTimeout(800);
const a = await cam(); console.log('start', JSON.stringify(a));
// drag left by 300px: camera should move right (look.x > 0), and the player must NOT walk
await p.mouse.move(700, 400); await p.mouse.down(); for (let i = 1; i <= 15; i++) { await p.mouse.move(700 - i * 20, 400); await p.waitForTimeout(16); } await p.mouse.up(); await p.waitForTimeout(500);
const bb = await cam(); console.log('after drag', JSON.stringify(bb), bb.cx > a.cx + 20 && bb.mx === a.mx && !bb.path ? 'OK camera moved, player stayed' : 'FAIL');
// R brings it back
await p.keyboard.press('KeyR'); await p.waitForTimeout(900); const c = await cam(); console.log('after R', JSON.stringify(c), Math.abs(c.cx - a.cx) < 4 ? 'OK back' : 'FAIL');
// a short click still walks
await p.mouse.click(760, 430); await p.waitForTimeout(150); const d = await cam(); console.log('after click: walking?', d.path || d.mx !== c.mx ? 'OK' : 'FAIL');
// drag then walk: look eases back
await p.mouse.move(700, 400); await p.mouse.down(); for (let i = 1; i <= 10; i++) { await p.mouse.move(700, 400 - i * 20); await p.waitForTimeout(16); } await p.mouse.up();
const e1 = await cam(); await p.keyboard.down('KeyA'); await p.waitForTimeout(1200); await p.keyboard.up('KeyA'); const e2 = await cam(); console.log('look before/after walking', e1.look, e2.look, Math.abs(e2.look[1]) < Math.abs(e1.look[1]) / 3 ? 'OK eases back' : 'FAIL');
// unstick: in a bed -> U
const u = await p.evaluate(() => { const G = __game, me = G.me(), sc = G.scene(me.def.home.scene), s = sc.spots[me.def.home.bed]; G.place(me, sc.id, s[0], s[1]); me.pose = 'sleep'; return !!sc.solid[s[1]][s[0]]; });
await p.waitForTimeout(500); await p.keyboard.press('KeyU'); await p.waitForTimeout(300);
console.log('in bed (solid', u + ') → U:', await p.evaluate(() => { const G = __game, me = G.me(), sc = G.scene(me.scene), tx = Math.floor(me.x / 16), ty = Math.floor((me.y - 4) / 16); return sc.solid[ty][tx] ? 'FAIL still in solid' : 'OK free at ' + tx + ',' + ty; }));
console.log(errs.length ? 'ERRORS ' + errs.join('\n') : 'no errors'); await b.close();
