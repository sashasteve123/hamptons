// EASE: the Now card, who's this (hover and a long press), money sense (an invitation you can't afford, the bill's
// "who pays"), notices that don't pile up, the map's one-tap sheet with your usual places, and the route on the ground.
// Desktop 1280x800 and a phone 390x844. node tools/tests/ease.mjs [port] [outDir]
import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/play.mjs')('playwright');
const PORT = process.argv[2] || '8765', S = (process.argv[3] || '/tmp/claude-0/-home-user/6baf35b6-edd4-5081-b216-fd84a6495f4c/scratchpad/ease') + '/ease-';
const b = await chromium.launch(); const errs = [];
const open = async (vp, touch) => { const p = await b.newPage({ viewport: vp, hasTouch: !!touch, isMobile: !!touch, deviceScaleFactor: touch ? 2 : 1 });
  p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1])); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(`http://127.0.0.1:${PORT}/dist/hamptons/#debug`); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(3500);
  await p.evaluate(() => { const G = __game; G.endMoment?.(); G.ui.close(); G.state.settings.pace = 'calm'; }); return p; };
const nowLines = p => p.$$eval('.now:not(.off) .nl:not(.gone)', ls => ls.map(l => l.textContent.replace(/\s+/g, ' ').trim()));
const shot = (p, n) => p.screenshot({ path: S + n + '.png' });
// a scene to stand in: the Dune Club, Grant across the room, a dinner tonight, an invitation, hungry
const setup = p => p.evaluate(() => { const G = __game, me = G.me(), gr = G.people.grant, isla = G.people.isla; G.jumpTo(18.5);
  G.place(me, 'dune_club', 24, 23); G.place(gr, 'dune_club', 19, 22); gr.hold = true; G.social.rel(gr.id, me.id).met = 1; G.social.rel(me.id, gr.id).met = 1; G.social.rel(gr.id, me.id).f = 45; G.social.rel(gr.id, me.id).r = 30;
  if (isla) { G.social.rel(isla.id, me.id).met = 1; G.social.rel(me.id, isla.id).met = 1; G.social.rel(isla.id, me.id).f = 60; G.social.rel(me.id, isla.id).f = 60; }
  me.food = 24; G.state.ease ||= {}; G.state.ease.ate ||= {}; G.state.ease.ate[me.id] = G.clock.time - 9 * 60;
  G.state.plans.push({ id: 900, with: gr.id, by: me.id, what: 'dinner', place: 'ondine', act: 'eat', at: G.clock.at(G.clock.day(), 20), until: G.clock.at(G.clock.day(), 20) + 150, tag: 'date', comes: true });
  const ce = G.people.celeste; G.notes.deliver(me.id, { from: 'celeste', kind: 'invite', text: 'Drinks at the library bar? Say yes.\n— C.', invite: { text: 'Drinks, tomorrow at 7pm', place: 'dune_club_bar', at: G.clock.at(G.clock.day() + 1, 19), what: 'drinks', act: 'drink', state: 'open', tag: 'friends' } }); G.ui.close(); G.calm?.did?.('scene'); }); // (no scene starting while we look)
const scr = (p, who) => p.evaluate(id => { const G = __game, q = G.people[id], v = G.view, c = v.canvas.getBoundingClientRect(), k = Math.min(c.width / v.VW, c.height / v.VH), w = v.VW * k, h = v.VH * k, z = v.zoom || 1;
  return [c.left + (c.width - w) / 2 + (q.x - v.cam.x) * z / v.VW * w, c.top + (c.height - h) / 2 + (q.y - 20 - v.cam.y) * z / v.VH * h]; }, who);

// ---------------- desktop ----------------
{ const p = await open({ width: 1280, height: 800 });
  await setup(p); await p.waitForTimeout(2600);
  console.log('now:', JSON.stringify(await nowLines(p)));
  await shot(p, 'd-now');
  // who's this: rest the mouse on Grant
  const [gx, gy] = await scr(p, 'grant'); await p.mouse.move(gx, gy); await p.waitForTimeout(800);
  console.log('card:', (await p.$eval('.pcard', e => (e.classList.contains('off') ? '(hidden) ' : '') + e.textContent)));
  await shot(p, 'd-who');
  // a tap still walks over and talks
  await p.mouse.click(gx, gy); let talked = false; for (let i = 0; i < 12 && !talked; i++) { await p.waitForTimeout(500); talked = await p.evaluate(() => !document.querySelector('.dlg').classList.contains('off')); }
  console.log('tap talks:', talked, '| card hidden while talking:', await p.$eval('.pcard', e => e.classList.contains('off')), '| now hidden:', await p.$eval('.now', e => e.classList.contains('off')));
  await p.evaluate(() => __game.ui.close()); await p.mouse.move(5, 400);
  // notices: the taxi, a reminder for a plan you're at, then "Grant is here": the one that matters shows first
  for (let i = 0; i < 30 && await p.$('.toast'); i++) await p.waitForTimeout(500); // a quiet moment first
  await p.evaluate(() => { window.__seen = []; new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.classList?.contains('toast')) window.__seen.push(n.querySelector('b').textContent); }).observe(document.querySelector('.toasts'), { childList: true }); });
  await p.evaluate(() => { const G = __game, ui = G.ui; ui.toast('Saved', '', { pri: 0 }); ui.toast('12 minutes by taxi', 'The Dune Club', { pri: 0, key: 'arrive' }); ui.toast('9 minutes on foot', 'The Dune Club', { pri: 0, key: 'arrive' });
    ui.toast('In an hour: dinner at Ondine', 'With Grant, Ondine.', { key: 'plan900', stale: () => G.here() === 'dune_club' }); ui.toast('Grant is here, as promised.', 'Look for the ♥ over his name.', { pri: 2, key: 'plan900' }); ui.toast('Grant is here, as promised.', 'Look for the ♥ over his name.', { pri: 2 }); });
  await p.waitForTimeout(1700); console.log('toast showing:', await p.$$eval('.toast', ts => ts.map(t => t.textContent).join(' / ')));
  await shot(p, 'd-toast');
  await p.waitForTimeout(9000); console.log('shown, in order:', await p.evaluate(() => window.__seen.join(' > '))); console.log('lately:', await p.evaluate(() => __game.ui.notices().slice(0, 6).map(n => `${n.t}${n.times > 1 ? ' ×' + n.times : ''}${n.seen ? '' : ' (chip)'}${n.dropped ? ' (stale)' : ''}${n.merged ? ' (merged)' : ''}`).join(' | ')));
  // money: an invitation that costs more than you have
  await p.evaluate(() => { const G = __game; for (const n of G.notes.box()) if (n.invite?.state === 'open' && n.invite.what !== 'drinks') n.invite.state = 'no'; /* the opening's walk (free) aside: Celeste's drinks first */ G.me().money = 40; G.ui.openDiary(); }); await p.waitForTimeout(500);
  await p.click('[data-yes]'); await p.waitForTimeout(500);
  console.log('afford:', await p.$eval('.dlg', e => e.textContent.replace(/\s+/g, ' ')));
  await shot(p, 'd-afford');
  for (const x of await p.$$('.dlg .choices button')) if (/treat/.test(await x.textContent())) { await x.click(); break; }
  console.log('plan:', await p.evaluate(() => JSON.stringify(__game.state.plans.filter(x => x.what === 'drinks').map(x => ({ treat: x.treat, payer: x.payer })))));
  // making a plan you can't afford
  await p.evaluate(() => { __game.ui.close(); __game.ui.planWith(__game.people.grant); }); await p.waitForTimeout(300);
  for (const x of await p.$$('.dlg .choices button')) if (/^Dinner/.test(await x.textContent())) { await x.click(); break; } await p.waitForTimeout(300);
  console.log('plan afford:', await p.$eval('.dlg', e => e.textContent.replace(/\s+/g, ' ')));
  // the bill: whoever invited you is paying unless you say otherwise
  await p.evaluate(() => { const G = __game, gr = G.people.grant; G.ui.close(); gr.money = 9000; G.state.plans.push({ id: 901, with: gr.id, by: G.me().id, what: 'dinner', place: 'ondine', act: 'eat', at: G.clock.time - 10, until: G.clock.time + 140, treat: gr.id, comes: true });
    G.venueUI.bill({ id: 'ondine', name: 'Ondine', tier: 3 }, [{ n: 'Oysters', p: 48 }, { n: 'Sole meunière', p: 64 }, { n: 'Champagne', p: 90, who: 'Grant' }], [gr], r => { window.__paid = r; }); });
  await p.waitForTimeout(600); console.log('bill who pays:', await p.$$eval('[data-g="who"] button', bs => bs.map(x => x.textContent + (x.classList.contains('on') ? ' (on)' : '')).join(' | ')), '|', await p.$eval('.vn-bill .tot', e => e.textContent));
  await shot(p, 'd-bill'); await p.click('[data-pay]'); await p.waitForTimeout(300); console.log('paid by:', await p.evaluate(() => window.__paid?.payer?.short + ' ' + window.__paid?.who));
  // your usual places: stay a while at Dot's and it counts
  await p.evaluate(() => { const G = __game; G.ui.close(); G.state.ease.usual = {}; G.goQuietly('dots_diner'); }); await p.waitForTimeout(19000);
  console.log('counted:', await p.evaluate(() => { const G = __game, k = G.ease.keyOf(G.mapPlaces().find(x => /Dot/.test(x.name))); return `${G.here()} ${k} -> ${JSON.stringify(G.state.ease.usual[k])}`; }));
  // the map: usual places, a place, one clear Go, the dotted line
  await p.evaluate(() => { const G = __game; const pl = G.mapPlaces(), k = x => G.ease.keyOf(x); (G.state.ease.usual[k(pl.find(x => /Dot/.test(x.name)))] ||= { n: 0, at: 0 }).n = 5; G.state.ease.usual[k(pl.find(x => x.id === 'beach'))] = { n: 3, at: G.clock.time }; G.state.ease.usual[k(pl.find(x => /Dune Club/.test(x.name)))] = { n: 2, at: G.clock.time }; G.place(G.me(), 'east_end', 60, 60); });
  await p.waitForTimeout(800); await p.click('[data-a="map"]'); await p.waitForTimeout(700);
  console.log('usual:', await p.$$eval('.maplist .usual .row b', bs => bs.map(x => x.textContent).join(', ')));
  for (const r of await p.$$('.maplist .usual .row')) { if (/Dot/.test(await r.textContent())) { await r.click(); break; } } await p.waitForTimeout(500);
  console.log('sheet:', await p.$eval('.gosheet', e => e.textContent.replace(/\s+/g, ' ')));
  await shot(p, 'd-map');
  await p.click('.gosheet [data-way="watch"]'); await p.waitForTimeout(500);
  for (const x of await p.$$('.dlg .choices button')) if (/Go as I am/.test(await x.textContent())) { await x.click(); break; }
  await p.waitForTimeout(2500); console.log('walking:', await p.evaluate(() => `${!!__game.journey()} path ${__game.me().path?.length}`));
  await shot(p, 'd-route');
  // Who's where and a person's page: the same sheet
  await p.keyboard.press('KeyR'); await p.evaluate(() => { const G = __game; G.input.emit('move'); G.me().path = null; G.ui.openMap(); }); await p.waitForTimeout(500); await p.click('.mapswitch [data-v="people"]'); await p.waitForTimeout(600);
  for (const r of await p.$$('.maplist .row.person')) if (/Grant/.test(await r.textContent())) { await r.click(); break; } await p.waitForTimeout(400);
  console.log('who\'s where sheet:', await p.$eval('.gosheet', e => e.textContent.replace(/\s+/g, ' ').slice(0, 160)));
  await p.evaluate(() => { __game.ui.close(); __game.relations.open('all', 'grant'); }); await p.waitForTimeout(600);
  for (const x of await p.$$('.panel .acts .btn')) if (/Go to Grant/.test(await x.textContent())) { await x.click(); break; } await p.waitForTimeout(400);
  console.log('people page sheet:', await p.$eval('.gosheet', e => e.textContent.replace(/\s+/g, ' ').slice(0, 160)).catch(() => 'none'));
  await shot(p, 'd-people');
  await p.close(); }

// ---------------- phone ----------------
{ const p = await open({ width: 390, height: 844 }, true);
  await setup(p); await p.waitForTimeout(2600);
  console.log('phone now:', JSON.stringify(await nowLines(p)));
  await shot(p, 'p-now');
  // hold a finger on Grant
  const [gx, gy] = await scr(p, 'grant');
  await p.evaluate(([x, y]) => { const c = __game.view.canvas; c.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 7, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, isPrimary: true })); }, [gx, gy]);
  await p.waitForTimeout(700); console.log('hold:', await p.evaluate(() => { const m = document.querySelector('.cs-menu'), c = document.querySelector('.pcard'); return m ? 'list: ' + m.textContent : (c.classList.contains('off') ? '(hidden) ' : '') + c.textContent; })); // CALM SCREEN: a hold shows who they are and what you can do
  await shot(p, 'p-who');
  await p.evaluate(([x, y]) => { const c = __game.view.canvas; c.dispatchEvent(new PointerEvent('pointerup', { pointerId: 7, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, isPrimary: true })); }, [gx, gy]);
  await p.waitForTimeout(1200); console.log('after the hold, no walk:', await p.evaluate(() => !__game.me().path?.length && document.querySelector('.dlg').classList.contains('off'))); await p.evaluate(() => __game.calmScreen?.closeMenu());
  // the now card folds
  await p.click('.now .nh'); await p.waitForTimeout(400); console.log('folded:', await p.$eval('.now', e => e.className + ' | ' + e.textContent)); await shot(p, 'p-fold'); await p.click('.now .nh');
  // out in the open: the plan's Go takes you there (through "Change first?")
  await p.evaluate(() => __game.place(__game.me(), 'east_end', 60, 60)); await p.waitForTimeout(2600); console.log('outdoors now:', JSON.stringify(await nowLines(p)));
  await shot(p, 'p-now-out');
  for (const l of await p.$$('.now .nl')) if (/Dinner at Ondine/.test(await l.textContent())) { await (await l.$('button')).click(); break; } await p.waitForTimeout(600);
  for (const x of await p.$$('.dlg .choices button')) if (/Go as I am/.test(await x.textContent())) { await x.click(); break; }
  for (let i = 0; i < 10 && await p.evaluate(() => __game.here() !== 'dune_club'); i++) await p.waitForTimeout(500); console.log('the plan\'s Go ->', await p.evaluate(() => __game.here() + ' ' + __game.placeName()));
  // the map on a phone
  await p.evaluate(() => __game.place(__game.me(), 'east_end', 60, 60)); await p.waitForTimeout(600); await p.click('[data-a="map"]'); await p.waitForTimeout(700);
  const rows = await p.$$('.maplist .row'); for (const r of rows) if (/Le Bleu/.test(await r.textContent())) { await r.click(); break; } await p.waitForTimeout(500);
  await shot(p, 'p-map');
  await p.close(); }
console.log(errs.length ? 'ERRORS ' + [...new Set(errs)].slice(0, 8).join('\n') : 'no errors'); await b.close();
