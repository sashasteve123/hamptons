// TIDY: rooms that get messy, and putting things away (engine/sim/tidy.js, render/mess.js; data world.tidy).
// Alix's and Lola's rooms over a few days (screenshots each morning), single things picked up (a tap: Put it away; a
// right-click: Pick it up), the whole room tidied and the bed made (before and after), Lola's room done while she's out
// and her reaction when she comes home (in a bubble, then in her hello), asking her first while she's there, and Celeste
// living in her own room (a slow mess). Desktop 1280x800 and a phone 390x844 (a long press on a thing and on bare floor).
// node tools/tests/tidy.mjs [port] [outDir]
import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/play.mjs')('playwright');
const PORT = process.argv[2] || '8765', S = (process.argv[3] || '/tmp/claude-0/-home-user/6baf35b6-edd4-5081-b216-fd84a6495f4c/scratchpad/tidy') + '/tidy-';
const b = await chromium.launch(); const errs = [], fails = [];
const ok = (c, what) => { console.log((c ? 'ok   ' : 'FAIL ') + what); if (!c) fails.push(what); };
const open = async (vp, touch) => { const p = await b.newPage({ viewport: vp, hasTouch: !!touch, isMobile: !!touch, deviceScaleFactor: touch ? 2 : 1 });
  p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1])); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(`http://127.0.0.1:${PORT}/dist/hamptons/#debug`); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(1500);
  if (touch) await p.tap('[data-s]'); else await p.click('[data-s]'); await p.waitForTimeout(3500);
  await p.evaluate(() => { const G = __game; G.endMoment?.(); G.ui.close(); G.state.settings.pace = 'calm'; const o = G.inner; G.inner = (t, x) => { (window.__said ||= []).push(t); return o(t, x); }; }); return p; };
const shot = (p, n) => p.screenshot({ path: S + n + '.png' });
const wait = async (p, fn, ms = 10000, arg) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(fn, arg)) return true; await p.waitForTimeout(200); } return false; };
const scr = (p, x, y) => p.evaluate(([x, y]) => { const G = __game, v = G.view, c = v.canvas.getBoundingClientRect(), k = Math.min(c.width / v.VW, c.height / v.VH), w = v.VW * k, h = v.VH * k, z = v.zoom || 1;
  return [c.left + (c.width - w) / 2 + (x - v.cam.x) * z / v.VW * w, c.top + (c.height - h) / 2 + (y - v.cam.y) * z / v.VH * h]; }, [x, y]);
const room = (p, sid, name) => p.evaluate(([s, n]) => { const x = __game.tidy.room(s, n); return x && { v: Math.round(x.r.v), n: x.n, gen: x.r.it.length, away: x.r.away.length, word: x.word || '(lived in)', bed: x.bed.map(m => (m ? 'made' : 'unmade')).join(',') }; }, [sid, name]);
const fmt = r => r ? `mess ${r.v}, ${r.n} things (${r.gen} new, ${r.away} put away), ${r.word}, bed ${r.bed}` : '(no room)';
const ALIX = ['hart_upstairs', "Alix's room"], LOLA = ['halloway_house', "Lola's room"], CEL = ['hart_upstairs', "Celeste's guest suite"];
const settle = p => p.waitForTimeout(900);
// wait for a Tidy the room… to finish; the town may knock or ring meanwhile (it waits for you, as it should): answer it by closing it
const waitJob = async p => { const t = Date.now(); while (Date.now() - t < 60000) { const s = await p.evaluate(() => { const G = __game; if (!G.tidy.job()) return 'done'; const d = document.querySelector('.dlg'); if (G.ui.blocking() && d && !d.classList.contains('off')) { const x = d.textContent.replace(/\s+/g, ' ').slice(0, 60); G.ui.close(); return 'closed: ' + x; } return ''; });
    if (s === 'done') return true; if (s) console.log('  (while tidying, ' + s + ')'); await p.waitForTimeout(250); } return false; };
// a point on bare floor in the room you're in, with nothing under it (as a tap or a finger would find it), on screen
const bare = async (p, touch, box) => { const pts = await p.evaluate(touch => { const G = __game, m = G.me(), sc = G.scene(m.scene), ri = sc.roomAt[Math.floor((m.y - 4) / 16)][Math.floor(m.x / 16)], out = [];
    for (let y = 0; y < sc.h; y++) for (let x = 0; x < sc.w; x++) { if (sc.roomAt[y][x] !== ri || sc.solid[y][x]) continue; const pt = { x: x * 16 + 8, y: y * 16 + 10 }; if (!G.thingAt(pt, touch) && !(G.edges[m.scene] || []).some(e => Math.abs(e.tile[0] - x) <= 1 && Math.abs(e.tile[1] - y) <= 2)) out.push([pt.x, pt.y, Math.hypot(pt.x - m.x, pt.y - m.y)]); }
    return out.sort((a, b) => a[2] - b[2]); }, !!touch);
  for (const [x, y] of pts) { const [sx, sy] = await scr(p, x, y); if (sx > box[0] && sx < box[2] && sy > box[1] && sy < box[3]) return [sx, sy]; } return null; };
const inner = p => p.evaluate(() => (window.__said || []).at(-1) || ''); // the last thing the inner voice was given to say
const items = (p, sid, rn, gen) => p.evaluate(([s, rn, gen]) => __game.tidy.items(s).filter(i => i.room === rn && (!gen || !i.auth)), [sid, rn, gen]);
// HOVER: things are picked on their painted shape, so a thing dropped behind a rail or a chair is the rail's to click: the
// ones in the open first (nothing standing is painted over the point the test clicks)
const inOpen = (p, list) => p.evaluate(list => { const sc = __game.scene(__game.me().scene), open = it => { const x = it.x + 8, y = it.y - 8; return !sc.objects.some(q => q._sp && !q.flat && !q.hidden && q.x + q._sp.ox < x && q.x + q._sp.ox + q._sp.w > x && q.y + q._sp.oy < y && q.y + q._sp.oy + q._sp.h > y); };
  return [...list.filter(open), ...list.filter(it => !open(it))]; }, list);
// stand somewhere in a room, clear of the mess: its free floor, the tile with nothing on it nearest the middle
const standIn = (p, sid, rn, h) => p.evaluate(([s, rn, h]) => { const G = __game, T = G.tidy, x = T.room(s, rn), R = x.R, r = x.r, taken = new Set(r.it.filter(i => i.x != null).map(i => i.y * 1000 + i.x));
  const [rx, ry, rw, rh] = R.rect, cx = rx + rw / 2, cy = ry + rh / 2, t = R.floor.filter(t => !taken.has(t.y * 1000 + t.x) && !t.under).sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy))[0];
  if (h != null) G.jumpTo(h); G.place(G.me(), s, t.x, t.y); G.ui.close(); return [t.x, t.y]; }, [sid, rn, h]);

// ================================================================ desktop
{ const p = await open({ width: 1280, height: 800 });
  // ---- 1. a few days of living: Alix (you) and Lola (her own life) ----
  await p.evaluate(() => { const G = __game, L = G.people.lola; G.jumpTo(10); });
  console.log('tidiness:', await p.evaluate(() => Object.values(__game.people).filter(q => q.core).map(q => `${q.short} ${__game.tidy.tidyOf(q).toFixed(2)}`).join(', ')));
  console.log('day 1  Alix:', fmt(await room(p, ...ALIX)), '| Lola:', fmt(await room(p, ...LOLA)), '| Celeste:', fmt(await room(p, ...CEL)));
  await standIn(p, ...ALIX, 10); await settle(p); await shot(p, 'd-alix-day1');
  await standIn(p, ...LOLA); await settle(p); await shot(p, 'd-lola-day1');
  for (let d = 2; d <= 4; d++) {
    // the evening: Alix dresses to go out at her closet, drinks, comes home and sleeps
    await p.evaluate(() => { const G = __game; G.jumpTo(19.5); const sc = G.scene('hart_upstairs'), cl = sc.objects.find(o => o.f?.id === 'alix_closet'); G.place(G.me(), 'hart_upstairs', 11, 4);
      const A = G.actionsFor(G.thingsHere().find(o => o.obj === cl)); A.items.find(i => /Dress for tonight/.test(i.t))?.f(); G.ui.close(); });
    await settle(p); await p.evaluate(() => { const G = __game, m = G.me(); G.jumpTo(23.5); G.place(m, 'hart_upstairs', 6, 8); m.drunk = 55; m.peak = 62; }); await settle(p);
    await p.evaluate(() => __game.sleepTillMorning()); await p.waitForTimeout(2600);
    await p.evaluate(() => { const G = __game; G.ui.close(); G.jumpTo(11.5); }); await settle(p);
    const a = await room(p, ...ALIX), l = await room(p, ...LOLA), c = await room(p, ...CEL);
    console.log(`day ${d}  Alix:`, fmt(a), '| Lola:', fmt(l), '| Celeste:', fmt(c));
    if (d === 4) { ok(a.v >= 70 && a.n >= 5 && a.bed === 'unmade', `Alix's room is a mess after three nights out (${a.v}, ${a.n} things)`); ok(l.v >= 60 && l.n >= 2, `Lola's room is a mess (${l.v}, ${l.n} things)`); ok(c.v < 15 && c.bed === 'made', `Celeste's room stays near spotless (${c.v})`); }
    await standIn(p, ...ALIX); await settle(p); await shot(p, `d-alix-day${d}`); await standIn(p, ...LOLA); await settle(p); await shot(p, `d-lola-day${d}`); }
  console.log('Alix room things:', (await items(p, 'hart_upstairs', "Alix's room")).map(i => i.k).join(', '));
  console.log('Lola room things:', (await items(p, 'halloway_house', "Lola's room")).map(i => i.k).join(', '));

  // ---- 2. single things: a tap (Put it away, carried where it goes), a right-click (Pick it up) ----
  await p.evaluate(() => { const G = __game; G.tidy.set('hart_upstairs', "Alix's room", 100); }); await standIn(p, ...ALIX, 11); await settle(p); await shot(p, 'd-alix-before');
  let gen = await inOpen(p, await items(p, 'hart_upstairs', "Alix's room", true)); ok(gen.length >= 3, `things lying about to pick up (${gen.length}: ${gen.map(i => i.k).join(', ')})`);
  const before = (await items(p, 'hart_upstairs', "Alix's room")).length, t0 = await p.evaluate(() => __game.state.time);
  { const it = gen[0], [sx, sy] = await scr(p, it.x + 8, it.y - 8); await p.mouse.click(sx, sy);
    const opened = await wait(p, () => !document.querySelector('.dlg').classList.contains('off'), 12000); const ch = opened ? await p.$$eval('.dlg .choices button', bs => bs.map(x => x.textContent)) : [];
    ok(opened && ch.includes('Put it away') && ch.includes('Pick it up'), `a tap on ${it.name} walks over and offers: ${ch.join(' | ')}`); await shot(p, 'd-item-menu');
    if (opened) { await p.click('.dlg .choices button:has-text("Put it away")'); await p.waitForTimeout(3500); }
    const after = (await items(p, 'hart_upstairs', "Alix's room")).length; ok(after === before - 1, `put away: ${before} -> ${after} things; "${await inner(p)}"`); }
  { gen = await inOpen(p, await items(p, 'hart_upstairs', "Alix's room", true)); const it = gen[0], [sx, sy] = await scr(p, it.x + 8, it.y - 8); await p.mouse.click(sx, sy, { button: 'right' }); await p.waitForTimeout(500);
    const mt = await p.$$eval('.cs-menu .cs-it', bs => bs.map(x => x.textContent)).catch(() => []); ok(mt.includes('Pick it up'), `right-click on ${it.name}: ${mt.join(' | ')}`); await shot(p, 'd-item-right');
    const n0 = (await items(p, 'hart_upstairs', "Alix's room")).length; if (mt.includes('Pick it up')) await p.click('.cs-menu .cs-it:has-text("Pick it up")');
    await wait(p, n => __game.tidy.items('hart_upstairs').filter(i => i.room === "Alix's room").length < n, 12000, n0); ok((await items(p, 'hart_upstairs', "Alix's room")).length === n0 - 1, `picked up (${n0} -> ${(await items(p, 'hart_upstairs', "Alix's room")).length}): "${await inner(p)}"`); }
  // the room's own heap: Pick it all up
  { const A = await p.evaluate(() => { const G = __game, o = G.thingsHere().find(o => o.obj?.tidyAuth && o.t === 'clutter'); return o ? G.actionsFor(o).items.map(i => i.t) : null; }); ok(A && A[0] === 'Pick it all up', `the heap of clothes offers: ${A?.join(' | ')}`); }

  // ---- 3. Tidy the room… (a right-click on bare floor), then the bed; before and after ----
  await p.evaluate(() => __game.tidy.set('hart_upstairs', "Alix's room", 100)); const [fx, fy] = await standIn(p, ...ALIX, 11); await settle(p); await shot(p, 'd-alix-tidy-before');
  const tb = await p.evaluate(() => __game.state.time), r0 = await room(p, ...ALIX);
  { const [sx, sy] = (await bare(p, false, [300, 200, 1240, 740])) || await scr(p, fx * 16 + 8, fy * 16 + 10); await p.mouse.click(sx, sy, { button: 'right' }); await p.waitForTimeout(500);
    const mt = await p.$$eval('.cs-menu .cs-it', bs => bs.map(x => x.textContent)).catch(() => []); ok(mt.some(t => /Tidy the room/.test(t)) && mt.includes('Make the bed') && mt.includes('Walk here'), `right-click on bare floor: ${mt.join(' | ')}`); await shot(p, 'd-floor-menu');
    await p.click('.cs-menu .cs-it:has-text("Tidy the room")'); await p.waitForTimeout(2500); await shot(p, 'd-alix-tidying');
    const done = await waitJob(p); await p.waitForTimeout(1600); const r1 = await room(p, ...ALIX), mins = Math.round(await p.evaluate(() => __game.state.time) - tb);
    ok(done && r1.n === 0 && r1.bed === 'made' && r1.word === 'spotless', `Tidy the room: ${fmt(r0)} -> ${fmt(r1)} in ${mins} game minutes; "${await inner(p)}"`); ok(mins >= 18 && mins <= 48, `it took ${mins} minutes (20-40 and a walk)`);
    await shot(p, 'd-alix-tidy-after'); }
  // make the bed by itself: sleep in it, then right-click the bed
  { await p.evaluate(() => __game.sleepTillMorning()); await p.waitForTimeout(2600); await p.evaluate(() => __game.ui.close()); ok((await room(p, ...ALIX)).bed === 'unmade', 'slept in, the bed is unmade again');
    await standIn(p, ...ALIX); await settle(p); const [bx, by] = await p.evaluate(() => { const o = __game.scene('hart_upstairs').objects.find(o => o.f?.id === 'alix_bed'); return [o.x + 16, o.y - 24]; }); const [sx, sy] = await scr(p, bx, by);
    await p.mouse.click(sx, sy, { button: 'right' }); await p.waitForTimeout(500); const mt = await p.$$eval('.cs-menu .cs-it', bs => bs.map(x => x.textContent)).catch(() => []); ok(mt.includes('Make the bed'), `right-click on the bed: ${mt.join(' | ')}`);
    if (mt.includes('Make the bed')) await p.click('.cs-menu .cs-it:has-text("Make the bed")'); await wait(p, () => __game.tidy.room('hart_upstairs', "Alix's room").bed[0], 12000); ok((await room(p, ...ALIX)).bed === 'made', `bed made: "${await inner(p)}"`); await shot(p, 'd-alix-bed-made'); }
  // a made bed is a better night
  { const m0 = await p.evaluate(() => { const G = __game; G.jumpTo(23); return G.me().mood; }); await p.evaluate(() => __game.sleepTillMorning()); await p.waitForTimeout(5200); const m1 = await p.evaluate(() => __game.me().mood); console.log(`slept in a made bed: mood ${Math.round(m0)} -> ${Math.round(m1)}; "${await inner(p)}"`); await p.evaluate(() => __game.ui.close()); }

  // ---- 4. Lola's room while she's out; she comes home to it ----
  await p.evaluate(() => { const G = __game, L = G.people.lola; G.jumpTo(14); G.place(L, 'east_end', 48, 99); L.hold = true; G.tidy.set('halloway_house', "Lola's room", 90); const R = G.social.rel('lola', G.me().id); R.met = 1; R.f = 35; G.social.rel(G.me().id, 'lola').met = 1; });
  await standIn(p, ...LOLA); await settle(p); await shot(p, 'd-lola-before'); const l0 = await room(p, ...LOLA);
  await p.keyboard.press('KeyE'); await p.waitForTimeout(600); const lm = await p.$$eval('.dlg:not(.off) .choices button', bs => bs.map(x => x.textContent)).catch(() => []);
  ok(lm.some(t => /Tidy the room/.test(t)), `E in Lola's room: ${lm.join(' | ')}`);
  if (lm.some(t => /Tidy the room/.test(t))) await p.click('.dlg .choices button:has-text("Tidy the room")');
  await waitJob(p); await p.waitForTimeout(1500); const l1 = await room(p, ...LOLA); ok(l1.n === 0 && l1.bed === 'made', `Lola's room: ${fmt(l0)} -> ${fmt(l1)}; "${await inner(p)}"`); await shot(p, 'd-lola-after');
  const f0 = await p.evaluate(() => __game.social.rel('lola', __game.me().id).f);
  await p.evaluate(() => { const G = __game, L = G.people.lola; G.state.time += 30; L.hold = false; G.place(L, 'halloway_house', 20, 6); L.hold = true; L.pose = 'stand'; });
  const said = await wait(p, () => __game.bubbles().some(b => b.p.id === 'lola'), 8000); const line = await p.evaluate(() => __game.bubbles().filter(b => b.p.id === 'lola').map(b => b.text).join(' / '));
  ok(said, `Lola comes home to it: "${line}"`); await p.waitForTimeout(600); await shot(p, 'd-lola-notices');
  console.log('  friendship', f0, '->', await p.evaluate(() => __game.social.rel('lola', __game.me().id).f), '| remembered:', await p.evaluate(() => (__game.memory.of('lola') || []).filter(m => m.k === 'tidied').length));
  // again another day, and you're not there when she comes in: she says it when you next talk
  await p.evaluate(() => { const G = __game, L = G.people.lola; G.jumpTo(13); L.hold = false; G.place(L, 'east_end', 48, 99); L.hold = true; G.tidy.set('halloway_house', "Lola's room", 85); });
  await standIn(p, ...LOLA); await settle(p); await p.evaluate(() => { const G = __game, x = G.tidy.room('halloway_house', "Lola's room"); G.tidy.tidy('halloway_house', "Lola's room"); }); await waitJob(p); await p.waitForTimeout(1200);
  await p.evaluate(() => { const G = __game, L = G.people.lola; G.place(G.me(), 'east_end', 60, 30); G.state.time += 30; L.hold = false; G.place(L, 'halloway_house', 20, 6); L.hold = true; }); ok(await wait(p, () => { const G = __game; if (G.ui.blocking()) G.ui.close(); return G.state.tidy.n.lola?.stage === 1; }, 8000), 'she came home to it while you were out'); // (a call or a knock holds the clock: answer it)
  await p.evaluate(() => { const G = __game, L = G.people.lola; G.place(L, 'east_end', 61, 30); G.place(G.me(), 'east_end', 60, 30); G.ui.close(); G.social.talk(L); }); await p.waitForTimeout(900);
  const hello = await p.evaluate(() => document.querySelector('.dlg .text, .dlg .say, .dlg')?.textContent.replace(/\s+/g, ' ').slice(0, 220)); ok(/fold|tidied|did my room|Who|hung|room/i.test(hello), `her hello, next time you talk: ${hello}`); await shot(p, 'd-lola-hello'); await p.evaluate(() => __game.ui.close());

  // ---- 5. asking first, while she's there (a friend: a little ritual, her talking while you fold) ----
  await p.evaluate(() => { const G = __game, L = G.people.lola; G.jumpTo(16); G.tidy.set('halloway_house', "Lola's room", 80); L.hold = false; G.place(L, 'halloway_house', 21, 6); L.hold = true; L.pose = 'stand'; G.social.rel('lola', G.me().id).f = 55; });
  await standIn(p, ...LOLA); await settle(p); await p.evaluate(() => __game.tidy.tidy('halloway_house', "Lola's room")); await p.waitForTimeout(500);
  const ask = await p.$$eval('.dlg:not(.off) .choices button', bs => bs.map(x => x.textContent)).catch(() => []); ok(ask.some(t => /Ask Lola first/.test(t)), `she's there: ${ask.join(' | ')}`); await shot(p, 'd-lola-ask');
  if (ask.length) await p.click('.dlg .choices button:has-text("Ask Lola first")'); await p.waitForTimeout(700); ok(await wait(p, () => !!__game.tidy.job(), 5000), 'she says yes, and you start');
  console.log('  Lola:', await p.evaluate(() => __game.bubbles().filter(b => b.p.id === 'lola').map(b => b.text).join(' / ')));
  const chat = new Set(); const t1 = Date.now(); while (Date.now() - t1 < 60000) { for (const t of await p.evaluate(() => __game.bubbles().filter(b => b.p.id === 'lola').map(b => b.text))) chat.add(t); if (await p.evaluate(() => !__game.tidy.job())) break; await p.waitForTimeout(400); }
  await p.waitForTimeout(1500); for (const t of await p.evaluate(() => __game.bubbles().filter(b => b.p.id === 'lola').map(b => b.text))) chat.add(t);
  ok(chat.size >= 2, `while you tidy, she talks: ${[...chat].join(' / ')}`); await shot(p, 'd-lola-ritual'); ok((await room(p, ...LOLA)).n === 0, 'and the room is done');

  // ---- 6. as Celeste: her own room, a slow mess ----
  await p.evaluate(() => { const G = __game; G.switchTo('celeste'); G.jumpTo(10); G.tidy.set('hart_upstairs', "Celeste's guest suite", 0); }); await p.waitForTimeout(800);
  for (let d = 1; d <= 4; d++) { await p.evaluate(() => { const G = __game; G.jumpTo(19); const cl = G.scene('hart_upstairs').objects.find(o => o.f?.id === 'celeste_closet'); G.place(G.me(), 'hart_upstairs', 30, 4); const A = G.actionsFor(G.thingsHere().find(o => o.obj === cl)); A.items.find(i => /Dress for tonight/.test(i.t))?.f(); G.ui.close(); });
    await settle(p); await p.evaluate(() => { const G = __game; G.jumpTo(23.5); G.place(G.me(), 'hart_upstairs', 26, 6); G.me().peak = 30; }); await settle(p); await p.evaluate(() => __game.sleepTillMorning()); await p.waitForTimeout(2600); await p.evaluate(() => { __game.ui.close(); __game.jumpTo(11); }); await settle(p);
    console.log(`as Celeste, day ${d}:`, fmt(await room(p, ...CEL))); }
  const c4 = await room(p, ...CEL); ok(c4.v > 5 && c4.v < 45, `Celeste's own room as she lives in it: a slow mess (${c4.v})`); await standIn(p, ...CEL); await settle(p); await shot(p, 'd-celeste-day4');
  // the staff: Grant's house is done every morning, but not Lola's room
  await p.evaluate(() => { const G = __game; G.place(G.me(), 'east_end', 60, 30); G.tidy.set('halloway_house', "Lola's room", 70); G.tidy.set('halloway_house', "Grant's suite", 50); G.jumpTo(8); G.jumpTo(12); }); await wait(p, () => { const G = __game; if (G.ui.blocking()) G.ui.close(); return G.state.tidy.st.halloway_house === G.clock.dayIndex(); }, 8000); await p.waitForTimeout(600); // (a call or a knock holds the clock: answer it)
  const gs = await room(p, 'halloway_house', "Grant's suite"), ls = await room(p, ...LOLA); ok(gs && gs.v <= 3 && ls.v >= 60, `the housekeeper: Grant's suite ${gs?.v}, Lola's room (locked) ${ls.v} ${await p.evaluate(() => JSON.stringify([__game.clock.dayIndex(), __game.clock.hour(), __game.state.tidy.st.halloway_house, __game.people.grant.scene, __game.people.grant.pose]))}`);
  await p.close(); }

// ================================================================ phone 390x844, touch
{ const vp = { width: 390, height: 844 }, p = await open(vp, true), cdp = await p.context().newCDPSession(p);
  const touch = async (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], i) => ({ x, y, id: i })) });
  const hold = async (x, y) => { await touch('touchStart', [[x, y]]); await p.waitForTimeout(750); await touch('touchEnd', []); await p.waitForTimeout(400); };
  await p.evaluate(() => __game.tidy.set('hart_upstairs', "Alix's room", 100)); const [fx, fy] = await standIn(p, ...ALIX, 11); await p.waitForTimeout(1800); await shot(p, 'p-alix-before');
  const gen = await inOpen(p, await items(p, 'hart_upstairs', "Alix's room", true)); const vis = []; for (const it of gen) { const [x, y] = await scr(p, it.x + 8, it.y - 8); if (x > 30 && x < 360 && y > 260 && y < 700) vis.push([it, x, y]); }
  vis.sort((a, b) => Math.abs(a[2] - 480) - Math.abs(b[2] - 480)); // clear of the HUD above and the sheet below
  ok(vis.length >= 1, `things on screen on a phone (${vis.length} of ${gen.length})`);
  if (vis.length) { const [it, x, y] = vis[0]; await hold(x, y); const mt = await p.$$eval('.cs-menu .cs-it', bs => bs.map(x => x.textContent)).catch(() => []); ok(mt.includes('Put it away'), `a long press on ${it.name}: ${mt.join(' | ')}`); await shot(p, 'p-item-hold');
    const n0 = (await items(p, 'hart_upstairs', "Alix's room")).length; if (mt.includes('Put it away')) await p.tap('.cs-menu .cs-it:has-text("Put it away")'); await wait(p, n => __game.tidy.items('hart_upstairs').filter(i => i.room === "Alix's room").length < n, 12000, n0);
    ok((await items(p, 'hart_upstairs', "Alix's room")).length === n0 - 1, `put away on a phone: "${await inner(p)}"`); }
  await p.waitForTimeout(3000); await p.evaluate(() => __game.ui.close()); const [mx, my] = await p.evaluate(() => [__game.me().x, __game.me().y]); const [sx, sy] = (await bare(p, true, [30, 260, 360, 700])) || await scr(p, mx + 4, my + 10);
  await hold(sx, sy); const mt = await p.$$eval('.cs-menu .cs-it', bs => bs.map(x => x.textContent)).catch(() => []); ok(mt.some(t => /Tidy the room/.test(t)), `a long press on bare floor: ${mt.join(' | ')}`); await shot(p, 'p-floor-hold');
  if (mt.some(t => /Tidy the room/.test(t))) await p.tap('.cs-menu .cs-it:has-text("Tidy the room")'); await p.waitForTimeout(2000); await shot(p, 'p-alix-tidying');
  await waitJob(p); await p.waitForTimeout(1500); const r1 = await room(p, ...ALIX); ok(r1.n === 0 && r1.bed === 'made', `tidied on a phone: ${fmt(r1)}`); await shot(p, 'p-alix-after');
  void fx; void fy; await p.close(); }

console.log(fails.length ? `${fails.length} FAIL` : 'all ok'); console.log(errs.length ? 'ERRORS ' + [...new Set(errs)].join('\n') : 'no errors'); await b.close();
