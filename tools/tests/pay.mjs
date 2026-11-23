import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/')('playwright');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1])); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('http://127.0.0.1:8765/dist/hamptons/#debug'); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(3500);
const before = await p.evaluate(() => { const G = __game, me = G.me(), gr = G.people.grant; me.money = 40; G.place(me, 'dune_club', 32, 23); G.place(gr, 'dune_club', 33, 23); gr.hold = true;
  G.state.plans.push({ id: 999, with: me.id, by: 'grant', what: 'dinner', place: 'ondine', act: 'eat', at: G.clock.time - 5, until: G.clock.time + 140, tag: 'date' });
  G.social.talk(gr); return { me: me.money, grant: gr.money }; });
await p.waitForTimeout(800);
for (let i = 0; i < 6; i++) { const m = await p.$('.dlg .more'); if (!m) break; await m.click(); await p.waitForTimeout(400); }
const opts = await p.$$('.dlg .choices button'); let found = false; for (const o of opts) { const t = await o.textContent(); if (/dinner/i.test(t)) { await o.click(); found = true; break; } }
await p.waitForTimeout(600); console.log('plan option found', found, '| who pays:', (await p.$$eval('.dlg .choices button', bs => bs.map(x => x.textContent))).join(' | '));
await p.screenshot({ path: '/tmp/claude-0/-home-user/6baf35b6-edd4-5081-b216-fd84a6495f4c/scratchpad/pay.png' });
const c = await p.$$('.dlg .choices button'); await c[0].click(); await p.waitForTimeout(2500);
console.log('before', JSON.stringify(before), 'after', JSON.stringify(await p.evaluate(() => ({ me: __game.me().money, grant: __game.people.grant.money }))));
console.log(errs.length ? 'ERRORS ' + [...new Set(errs)].slice(0, 6).join('\n') : 'no errors'); await b.close();
