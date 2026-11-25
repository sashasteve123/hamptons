import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/')('playwright');
const S = '/tmp/claude-0/-home-user/6baf35b6-edd4-5081-b216-fd84a6495f4c/scratchpad/';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('http://127.0.0.1:8765/dist/hamptons/#debug'); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(3000);
// 1: a stale routine 'read' goal no longer puts a book in your hand
console.log('stale goal act:', await p.evaluate(() => { const me = __game.me(); me.goal = { ...(me.goal || {}), act: 'read' }; return me.goal.act + ' held=' + JSON.stringify(me.held || null); }));
// 2: bag with a book, flowers and a dish; at home near a table
await p.evaluate(() => { const G = __game, me = G.me(); G.bag().push({ id: 'book', name: 'A borrowed book', kind: 'gift' }, { id: 'flowers', name: 'Peonies', kind: 'gift', flowers: true }, { id: 'dish:lobster_roll', name: 'A lobster roll', kind: 'dish', food: 55, q: .7 });
  const sc = G.scene(me.def.home.scene); const t = sc.objects.find(o => o.kind === 'furniture' && ['dining_table', 'table', 'coffee_table', 'counter', 'desk'].includes(o.t));
  const f = t.f; let spot = null; for (const [x, y] of [[f.x, f.y + (f.d || 1)], [f.x, f.y - 1], [f.x - 1, f.y], [f.x + (f.w || 1), f.y]]) if (!sc.solid[y]?.[x]) { spot = [x, y]; break; }
  G.place(me, sc.id, spot[0], spot[1]); window._t = t.t; });
await p.waitForTimeout(800);
await p.keyboard.press('KeyI'); await p.waitForTimeout(500);
console.log('panel rows:', await p.$$eval('.inv .it b', bs => bs.map(x => x.textContent).join(' | ')));
console.log('dish actions:', await p.$$eval('.inv .it', rs => rs.map(r => [...r.querySelectorAll('.chip')].map(c => c.textContent).join('/')).join(' ;; ')));
await p.screenshot({ path: S + 'inv1.png' });
// hold the flowers
await p.click('.inv .it:nth-child(2) [data-a2="hold"]'); await p.waitForTimeout(300);
console.log('held:', await p.evaluate(() => JSON.stringify({ k: __game.me().held?.k, n: __game.me().held?.name })), 'hands row:', await p.$eval('.inv .hands', e => e.textContent.trim()));
// set dish on table
const tb = await p.$('.inv [data-a2="table"]'); if (tb) { await tb.click(); await p.waitForTimeout(300); }
console.log('plates:', await p.evaluate(() => JSON.stringify(__game.inventory.plates().map(q => ({ n: q.name, x: Math.round(q.x), y: Math.round(q.y), ap: q.ap })))), 'table', await p.evaluate(() => window._t));
await p.keyboard.press('KeyI'); await p.waitForTimeout(300); // close
await p.evaluate(() => { const v = __game.view; v.zoom = 2.2; }); await p.waitForTimeout(600);
await p.screenshot({ path: S + 'inv2.png' });
// put away
for (let k = 0; k < 4 && !(await p.$('.inv [data-h="away"]')); k++) { await p.evaluate(() => __game.ui.close()); await p.keyboard.press('KeyI'); await p.waitForTimeout(400); } // (the telephone may ring first on a new game's Monday: let it ring)
await p.click('.inv [data-h="away"]'); await p.waitForTimeout(300);
console.log('after put away held=', await p.evaluate(() => JSON.stringify(__game.me().held || null)), 'bag:', await p.evaluate(() => __game.bag().map(x => x.name).join(', ')));
await p.keyboard.press('Escape');
// an NPC eats it: bring a hungry housemate and wait
console.log(await p.evaluate(() => { const G = __game, me = G.me(), pl = G.inventory.plates()[0]; if (!pl) return 'no plate'; pl.at -= 30; const q = Object.values(G.people).find(x => x !== me && !x.extra && x.def && x.def.home && !/work|sleep|train/.test(G.routineNow(x).act)); /* someone free (a new game starts on a Monday, when Celeste is at the atelier) */ G.place(q, pl.scene, pl.ap[0], pl.ap[1] + 2); q.food = 20; q.hold = null; q.follow = null; return 'brought ' + q.id; }));
for (let i = 0; i < 12; i++) { await p.waitForTimeout(1000); const n = await p.evaluate(() => __game.inventory.plates().length); if (!n) { console.log('eaten after', i + 1, 's'); break; } }
console.log(errs.length ? 'ERRORS ' + errs.join('\n') : 'no errors'); await b.close();
