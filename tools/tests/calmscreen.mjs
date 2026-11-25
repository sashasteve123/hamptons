// CALM SCREEN: a calmer screen (the cards whisper while you walk, one text at the top at a time, the chip lets routine news
// go, smaller names), quieter crowded nights (scenes between strangers play in place, bubbles never overlap), doing it from
// where you are (tap a seat, a person across the room; right-click or hold for a thing's list), quick skips that stop early,
// and a phone (bottom sheets, swipes, the thumb stick, the long press). Desktop 1280x800, phones 390x844 and 430x932.
// node tools/tests/calmscreen.mjs [port] [outDir] [tag]   (an old build without G.calmScreen gets the screenshots only)
import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/play.mjs')('playwright');
import { mkdirSync } from 'fs';
const PORT = process.argv[2] || '8765', DIR = process.argv[3] || '/tmp/claude-0/-home-user/6baf35b6-edd4-5081-b216-fd84a6495f4c/scratchpad/calm', TAG = process.argv[4] || 'after';
mkdirSync(DIR, { recursive: true }); const S = `${DIR}/${TAG}-`;
const b = await chromium.launch(); const errs = [], fails = [];
const ok = (c, what) => { console.log((c ? 'ok   ' : 'FAIL ') + what); if (!c) fails.push(what); };
const open = async (vp, touch) => { const p = await b.newPage({ viewport: vp, hasTouch: !!touch, isMobile: !!touch, deviceScaleFactor: touch ? 2 : 1 });
  p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1])); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(`http://127.0.0.1:${PORT}/dist/hamptons/#debug`); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(1500);
  if (touch) await p.tap('[data-s]'); else await p.click('[data-s]'); await p.waitForTimeout(3500);
  await p.evaluate(() => { const G = __game; G.endMoment?.(); G.ui.close(); G.state.settings.pace = 'calm'; }); return p; };
const shot = (p, n) => p.screenshot({ path: S + n + '.png' });
const has = p => p.evaluate(() => !!__game.calmScreen);
const wait = async (p, fn, ms = 10000, arg) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(fn, arg)) return true; await p.waitForTimeout(200); } return false; };
// world to screen (as ui/ease.js does it)
const scr = (p, x, y) => p.evaluate(([x, y]) => { const G = __game, v = G.view, c = v.canvas.getBoundingClientRect(), k = Math.min(c.width / v.VW, c.height / v.VH), w = v.VW * k, h = v.VH * k, z = v.zoom || 1;
  return [c.left + (c.width - w) / 2 + (x - v.cam.x) * z / v.VW * w, c.top + (c.height - h) / 2 + (y - v.cam.y) * z / v.VH * h]; }, [x, y]);
const who = async (p, id) => { const [x, y] = await p.evaluate(id => [__game.people[id].x, __game.people[id].y - 20], id); return scr(p, x, y); };
// the Dune Club, early evening: Grant across the room, a dinner with him tonight, an invitation waiting, a little hungry
const club = p => p.evaluate(() => { const G = __game, me = G.me(), gr = G.people.grant; G.jumpTo(18.5);
  G.place(me, 'dune_club', 24, 23); G.place(gr, 'dune_club', 19, 22); gr.hold = true; const R = G.social.rel(gr.id, me.id), M = G.social.rel(me.id, gr.id); R.met = M.met = 1; R.f = 45; R.r = 30;
  me.food = 30; G.state.plans.push({ id: 900, with: gr.id, by: me.id, what: 'dinner', place: 'ondine', act: 'eat', at: G.clock.at(G.clock.day(), 20), until: G.clock.at(G.clock.day(), 20) + 150, tag: 'date', comes: true });
  G.notes.deliver(me.id, { from: 'celeste', kind: 'invite', text: 'Drinks at the library bar? Say yes.\n— C.', invite: { text: 'Drinks, tomorrow at 7pm', place: 'dune_club_bar', at: G.clock.at(G.clock.day() + 1, 19), what: 'drinks', act: 'drink', state: 'open', tag: 'friends' } });
  G.ui.close(); G.calm?.did?.('scene'); });
// the first Sunday night's party, full: the place at a quarter to eleven, a dozen people about you
const party = p => p.evaluate(() => { const G = __game, me = G.me(), t3 = G.clock.at(7, 22.75); if (G.state.time < t3) G.skip(t3 - G.state.time); else G.jumpTo(22.75); /* Sunday night, whatever came before */ const pid = G.partyPlace(), pl = G.places[pid], sc = G.scene(pl.scene);
  const sp = (pl.spots || []).map(s => (Array.isArray(s) ? s : sc.spots?.[s])).find(s => s && sc.solid[s[1] + 1]?.[s[0]] === false) || (pl.spots || []).map(s => (Array.isArray(s) ? s : sc.spots?.[s])).find(Boolean);
  G.place(me, pl.scene, sp[0], sp[1] + 1); G.unstick(me, true); G.skip(0); G.place(me, pl.scene, Math.floor(me.x / 16), Math.floor(me.y / 16)); G.unstick(me, true);
  const tx = Math.floor(me.x / 16), ty = Math.floor(me.y / 16), free = (x, y) => sc.solid[y]?.[x] === false; let k = 0;
  for (const q of Object.values(G.people)) { if (q === me || q.extra || k >= 12) continue; if (q.scene === pl.scene && Math.hypot(q.x - me.x, q.y - me.y) < 120) { k++; continue; }
    if (!q.def.core && k > 8) continue; const a = k * 2.4, x = Math.round(tx + Math.cos(a) * (2 + k % 3)), y = Math.round(ty + Math.sin(a) * (1.5 + k % 2)); if (!free(x, y)) continue; G.place(q, pl.scene, x, y); q.hold = true; q.pose = 'stand'; k++; }
  G.ui.close(); G.endMoment?.(); G.calm?.did?.('scene'); return { pid, scene: pl.scene, here: G.peopleHere().length }; });
const chatter = p => p.evaluate(() => { const G = __game, me = G.me(); G.endMoment?.(); const L = ['Did you see what she was wearing?', 'Another one of these and I am dancing, I promise you.', 'He said he would come. He always says he will come.', 'The music is far too loud for anything but shouting at each other, which is perfect.', 'Who invited the Ashbys?', 'I love this song!', 'Tell me everything. Slowly.', 'Not here. Not tonight.'];
  const ps = G.peopleHere().filter(q => q !== me && !q.extra).sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y)).slice(0, 8); ps.forEach((q, i) => G.say(q, L[i % L.length])); return ps.length; });
const overlaps = p => p.evaluate(() => { const B = __game.bubbleBoxes?.() || []; let n = 0; for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i], c = B[j]; if (a.x0 < c.x1 - .5 && a.x1 > c.x0 + .5 && a.y0 < c.y1 - 3.5 && a.y1 - 3 > c.y0 + .5) n++; } return { n, shown: B.length }; });

// =============================== desktop ===============================
{ const p = await open({ width: 1280, height: 800 }), CS = await has(p);
  await club(p); await p.waitForTimeout(2600); await shot(p, 'd-still');
  // 1. breathing: walk, and the cards fade to a whisper; stop, and they come back
  await p.keyboard.down('ArrowLeft'); await p.waitForTimeout(1300); await shot(p, 'd-walk');
  const op = await p.evaluate(() => [getComputedStyle(document.querySelector('.needs')).opacity, document.querySelector('.ui').classList.contains('walking')]);
  await p.keyboard.up('ArrowLeft'); await p.waitForTimeout(2200);
  const op2 = await p.evaluate(() => [getComputedStyle(document.querySelector('.needs')).opacity, document.querySelector('.ui').classList.contains('walking')]);
  if (CS) { ok(op[1] && +op[0] < .5, `walking: the needs card whispers (opacity ${(+op[0]).toFixed(2)})`); ok(!op2[1] && +op2[0] > .9, `stopped: it comes back (${(+op2[0]).toFixed(2)})`); }
  if (CS) { // one text at the top: a banner, then a line waits for it; a routine notice waits for the line
    await p.waitForTimeout(6000); await p.evaluate(() => { const ui = __game.ui; ui.banner('The Dune Club', 'The lobby · Grant is here'); ui.inner('The lobby smells of lilies and somebody\'s cigar.'); ui.toast('Saved', '', { pri: 0 }); });
    await p.waitForTimeout(700); const a = await p.evaluate(() => ({ inner: !document.querySelector('.inner').classList.contains('off'), banner: !document.querySelector('.banner').classList.contains('off'), toast: [...document.querySelectorAll('.toast')].some(t => /Saved/.test(t.textContent)) }));
    ok(a.banner && !a.inner && !a.toast, `one text at a time: banner ${a.banner}, inner ${a.inner}, toast ${a.toast}`);
    const lineAfter = await wait(p, () => !document.querySelector('.inner').classList.contains('off'), 7000); ok(lineAfter, 'the line comes once the banner has gone');
    await wait(p, () => !document.querySelector('.toast') && document.querySelector('.inner').classList.contains('off'), 12000);
    const pri2 = await p.evaluate(() => { const ui = __game.ui; ui.inner('A long thought, the kind that drifts across the whole of a quiet evening and takes its time about leaving again.'); setTimeout(() => ui.toast('Grant is here', 'As promised.', { pri: 2 }), 600);
      return new Promise(r => setTimeout(() => r([!!document.querySelector('.toast.hi'), !document.querySelector('.inner').classList.contains('off')]), 2200)); }); ok(pri2[0], `news about people is not held back by the inner voice (toast, line: ${pri2})`);
    // the chip: routine news fades from it
    await p.evaluate(() => { const ui = __game.ui; for (let i = 0; i < 8; i++) ui.toast(`Routine ${i}`, '', { pri: 0 }); }); await p.waitForTimeout(400);
    const c1 = await p.evaluate(() => document.querySelector('.newchip').textContent); await p.evaluate(() => { const G = __game; for (const n of G.ui.notices()) n.ms -= 60000; G.ui.badge(); }); await p.waitForTimeout(200);
    const c2 = await p.evaluate(() => { const c = document.querySelector('.newchip'); return c.hidden ? '(none)' : c.textContent; }); ok(c1 !== c2, `the chip lets routine news go: "${c1}" then "${c2}"`); }
  // 2. names: smaller, softer far off (photographed at the party below); 3. from where you are
  if (CS) {
    // hover: a soft glow on what's under the mouse
    const [gx, gy] = await who(p, 'grant'); await p.mouse.move(gx, gy + 6); await p.waitForTimeout(500);
    ok(await p.evaluate(() => !!__game.calmScreen.hover()), 'hover: what the mouse is over glows');
    // right-click Grant: who he is and what you can do
    await p.mouse.click(gx, gy, { button: 'right' }); await p.waitForTimeout(500); await shot(p, 'd-menu-person');
    const mt = await p.$eval('.cs-menu', e => e.textContent).catch(() => ''); ok(/Talk to Grant/.test(mt), `right-click on Grant: ${mt.replace(/\s+/g, ' ').slice(0, 90)}`);
    ok(await p.evaluate(() => !__game.me().path?.length), 'a right-click never walks you');
    await p.keyboard.press('Escape'); await p.waitForTimeout(200); ok(!(await p.$('.cs-menu')), 'Esc closes it');
    // a tap on someone who walks away: you follow and talk once you're beside them
    await p.evaluate(() => { const G = __game, g = G.people.grant; g.hold = false; g.goal = { scene: 'dune_club', x: 12, y: 21, pose: 'stand', act: 'chat' }; g.path = null; g.goalKey = 'test'; });
    await p.waitForTimeout(300); const [hx, hy] = await who(p, 'grant'); await p.mouse.click(hx, hy);
    const talked = await wait(p, () => !document.querySelector('.dlg').classList.contains('off'), 12000); ok(talked, 'tap on Grant as he walks off: walked over and talking');
    await shot(p, 'd-talk'); await p.evaluate(() => __game.ui.close()); await p.waitForTimeout(400);
    // home: tap the sofa and sit; right-click the bed for its list
    const home = await p.evaluate(() => { const G = __game, me = G.me(), hs = me.def.home.scene; const scs = [hs, ...Object.keys(G.edges).filter(id => G.scene(id)?.home && G.scene(id).home.building && G.scene(id).home.building === G.scene(hs).home?.building)];
      for (const id of scs) { const sc = G.scene(id), so = sc.objects.find(o => o.kind === 'furniture' && ['sofa', 'armchair'].includes(o.t)); if (!so) continue; G.jumpTo(14); G.place(me, id, Math.floor((so.x + 8) / 16) + 3, Math.floor(so.y / 16) + 2); G.unstick(me, true); G.ui.close(); G.endMoment?.(); return { id, t: so.t }; } return null; });
    await p.waitForTimeout(1500);
    const seat = await p.evaluate(() => { const L = __game.thingsHere().filter(o => ['sofa', 'armchair'].includes(o.t)).sort((a, b) => Math.hypot(a.x - __game.me().x, a.y - __game.me().y) - Math.hypot(b.x - __game.me().x, b.y - __game.me().y)); const o = L[0]; return o ? [o.rect[0] + o.rect[2] / 2, o.rect[1] + o.rect[3] / 2, o.t] : null; });
    if (seat) { const [sx, sy] = await scr(p, seat[0], seat[1]); await p.mouse.click(sx, sy); const sat = await wait(p, () => __game.me().sitting && !__game.ui.blocking(), 9000); ok(sat, `tap on the ${seat[2]} at home (${home?.id}): sat down, no menu`); await shot(p, 'd-sat'); }
    else ok(false, 'a sofa at home');
    // 4. skips: settled on the sofa, "Until tonight" stops early for a plan coming due
    await p.evaluate(() => { const G = __game, me = G.me(), gr = G.people.grant; G.state.plans = G.state.plans.filter(x => x.id !== 900); G.state.plans.push({ id: 901, with: gr.id, by: me.id, what: 'drinks', place: 'dune_club_bar', act: 'drink', at: G.clock.at(G.clock.day(), 17), until: G.clock.at(G.clock.day(), 17) + 120, tag: 'friends', comes: true }); });
    await p.click('.clock'); await p.waitForTimeout(400); await shot(p, 'd-skip');
    const opts = await p.$$eval('.cs-skip .cs-it', bs => bs.map(b => b.textContent)); console.log('   skip options:', opts.join(' | '));
    // "Until tonight", from the sheet: it stops early, for whatever comes (a note, someone walking in, the telephone), and in the end
    // for the plan coming due at five; each time, start again
    for (const x of await p.$$('.cs-skip .cs-it')) if (/Until tonight/.test(await x.textContent())) { await x.click(); break; }
    await p.waitForTimeout(250); await shot(p, 'd-veil'); ok(await p.evaluate(() => !!__game.calmScreen.running() || !!__game.calmScreen.lastStop()), 'the veil: time running');
    let planStop = null; const stops = [];
    for (let k = 0; k < 8 && !planStop; k++) {
      if (k) { await p.waitForTimeout(1200); await p.evaluate(() => { const G = __game, cs = G.calmScreen; G.ui.close(); G.endMoment?.(); const o = cs.options().find(o => o.k === 'tonight'); if (o) cs.start(o); }); }
      await wait(p, () => !__game.calmScreen.running(), 15000); await p.waitForTimeout(700);
      const r = await p.evaluate(() => { const G = __game, L = G.calmScreen.lastStop(); return { h: G.clock.hour(), k: L?.k || 'done', s: L?.s || '', inner: document.querySelector('.inner').textContent }; }); stops.push(`${r.k} at ${r.h.toFixed(2)}`);
      if (r.k === 'plan') { planStop = r; await shot(p, 'd-stopped'); } if (r.h >= 17) break; }
    console.log('   stops:', stops.join(', ')); ok(planStop && planStop.h > 16 && planStop.h < 17, `until tonight stopped early for the plan at five: ${planStop ? planStop.h.toFixed(2) + ' "' + planStop.inner + '"' : 'no'}`);
    // a note arrives while time runs, and it stops (the town's own notes held back for this)
    await p.waitForTimeout(1500); const t1 = await p.evaluate(() => { const G = __game, cs = G.calmScreen; G.ui.close(); G.__nt = G.notes.tick; G.notes.tick = () => {}; const o = cs.options().find(o => o.k === 'tonight' || o.k === 'party') || cs.options()[0]; cs.start(o); setTimeout(() => G.notes.deliver(G.me().id, { from: 'isla', kind: 'note', text: 'Come by later?\n— I.' }), 700); return G.clock.time; });
    await wait(p, () => !__game.calmScreen.running(), 15000); const r2 = await p.evaluate(t1 => ({ mins: Math.round(__game.clock.time - t1), k: __game.calmScreen.lastStop()?.k }), t1);
    ok(r2.k === 'note' && r2.mins > 5, `a note stops it: after ${r2.mins} game minutes (${r2.k})`);
    // an hour, all the way (tried again if someone walks in)
    let r3 = null; for (let k = 0; k < 4; k++) { await p.waitForTimeout(1500); const [t2, started] = await p.evaluate(() => { const G = __game; G.ui.close(); G.endMoment?.(); const s = G.calmScreen.start(G.calmScreen.options()[0]); return [G.clock.time, s]; });
      await wait(p, () => !__game.calmScreen.running(), 12000); await p.waitForTimeout(1600); r3 = await p.evaluate(t2 => ({ mins: Math.round(__game.clock.time - t2), k: __game.calmScreen.lastStop()?.k, L: JSON.stringify(__game.calmScreen.lastStop()), veil: document.querySelector('.cs-veil').classList.contains('on') }), t2);
      console.log(`   an hour, try ${k + 1}: started ${started}, ${r3.mins} min, ${r3.L}`); if (started && !r3.k) break; }
    await p.evaluate(() => { const G = __game; G.notes.tick = G.__nt; });
    ok(r3 && !r3.k && r3.mins >= 58 && r3.mins < 80 && !r3.veil, `an hour: ${r3?.mins} minutes, veil gone`);
    // the bed: right-click for its list; at night, morning
    const bed = await p.evaluate(() => { const G = __game, me = G.me(); let o = G.thingsHere().find(o => o.use === 'bed'); if (!o) { const hs = me.def.home.scene, ids = Object.keys(G.edges).filter(id => G.scene(id)?.home && (id === hs || G.scene(id).home.building === G.scene(hs).home?.building));
        for (const id of ids) { const sc = G.scene(id), b2 = sc.objects.find(x => x.kind === 'furniture' && x.use === 'bed'); if (b2) { G.place(me, id, Math.floor((b2.x + 8) / 16), Math.floor(b2.y / 16) + 2); G.unstick(me, true); break; } } o = G.thingsHere().find(o => o.use === 'bed'); }
      G.jumpTo(22.5); return o ? [o.rect[0] + o.rect[2] / 2, o.rect[1] + o.rect[3] / 2] : null; });
    await p.waitForTimeout(1200);
    if (bed) { await p.evaluate(() => { __game.ui.close(); __game.endMoment?.(); }); await p.waitForTimeout(300); const [bx, by] = await scr(p, bed[0], bed[1]); await p.mouse.click(bx, by, { button: 'right' }); await p.waitForTimeout(500); const bt = await p.$eval('.cs-menu', e => e.textContent).catch(() => ''); await shot(p, 'd-menu-bed');
      ok(/Sleep till morning/.test(bt) && bt.indexOf('Sleep till morning') < bt.indexOf('Nap for an hour'), `right-click the bed at night: ${bt.replace(/\s+/g, ' ').slice(0, 100)}`); await p.keyboard.press('Escape'); }
    await p.click('.clock'); await p.waitForTimeout(300); const mo = await p.$$eval('.cs-skip .cs-it', bs => bs.map(b => b.textContent)); ok(mo.some(t => /Until morning/.test(t)), `at home at night: ${mo.join(' | ')}`);
    const d0 = await p.evaluate(() => __game.clock.day()); for (const x of await p.$$('.cs-skip .cs-it')) if (/Until morning/.test(await x.textContent())) { await x.click(); break; }
    const slept = await wait(p, () => { const G = __game; return G.clock.hour() > 7 && G.clock.hour() < 12; }, 20000, d0); ok(slept, `until morning: ${await p.evaluate(() => __game.clock.weekdayName() + ' ' + __game.clock.clockStr())}`);
    await p.waitForTimeout(2500); await p.evaluate(() => __game.ui.close()); }
  // a crowded night: bubbles take turns and never overlap; strangers' scenes play in place, a friend's takes the camera
  const pt = await party(p); console.log('   party:', JSON.stringify(pt)); await p.waitForTimeout(2500);
  const said = await chatter(p); await p.waitForTimeout(500); await shot(p, 'n-crowd');
  const ov = await overlaps(p), vis = await p.evaluate(() => { const t = performance.now(); return (__game.bubbles?.() || []).filter(b => b.t <= t).length; });
  console.log(`   ${said} people speak at once: ${vis} bubbles up, ${ov.shown} drawn, ${ov.n} overlapping`); if (CS) { ok(ov.n === 0, 'no bubble on top of another'); ok(vis <= 4, 'in a full room, bubbles take turns'); }
  if (CS) { await p.waitForTimeout(6000);
    const st = await p.evaluate(() => { const G = __game, me = G.me(), q = G.peopleHere().filter(x => x !== me && !x.extra && !x.def.core && !G.calmScreen.close(x)).sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y)); if (q.length < 2) return 'nobody';
      const [a, c] = q; G.calm?.reset?.(); return G.drama.stage({ kind: 'quarrel', who: [a.id, c.id], beats: [[a.id, 'You said you would come.'], [c.id, 'I said a lot of things.'], [a.id, 'Not to me you didn\'t.']] }, { at: [Math.round(me.x / 16) + 3, Math.round(me.y / 16)] }) ? a.short + ' & ' + c.short : 'no stage'; });
    await wait(p, () => { const L = __game.drama.live(); return !L || L.quiet || L.leaned; }, 30000); await p.waitForTimeout(1500); const q1 = await p.evaluate(() => ({ live: !!__game.drama.live(), quiet: !!__game.drama.live()?.quiet, moment: !!__game.momentView() })); await shot(p, 'n-quiet-scene');
    ok(q1.live && q1.quiet && !q1.moment, `strangers' scene (${st}) plays in place: ${JSON.stringify(q1)}`);
    await wait(p, () => !__game.drama.live(), 40000);
    const st2 = await p.evaluate(() => { const G = __game, me = G.me(), q = G.peopleHere().filter(x => x !== me && !x.extra).sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y)); const [a, c] = q; const R = G.social.rel(a.id, me.id); R.met = 1; R.r = 55; G.calm?.reset?.();
      return G.drama.stage({ kind: 'tender', who: [a.id, c.id], beats: [[a.id, 'Have you seen ' + me.short + ' tonight?'], [c.id, 'Over there. Go on.']] }, { at: [Math.round(me.x / 16) + 2, Math.round(me.y / 16)] }) ? a.short : 'no stage'; });
    const leaned = await wait(p, () => !!__game.momentView(), 35000); ok(leaned, `a scene with someone sweet on you (${st2}) takes the camera`); await shot(p, 'n-close-scene');
    await wait(p, () => !__game.drama.live(), 30000); await p.evaluate(() => __game.endMoment?.()); }
  await p.close(); }

// =============================== phones ===============================
for (const vp of [{ width: 390, height: 844 }, { width: 430, height: 932 }]) {
  const p = await open(vp, true), CS = await has(p), w = vp.width, cdp = await p.context().newCDPSession(p);
  const touch = async (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], i) => ({ x, y, id: i })) });
  const drag = async (x0, y0, x1, y1, hold = 0, steps = 10) => { await touch('touchStart', [[x0, y0]]); for (let i = 1; i <= steps; i++) { await touch('touchMove', [[x0 + (x1 - x0) * i / steps, y0 + (y1 - y0) * i / steps]]); await p.waitForTimeout(25); } if (hold) await p.waitForTimeout(hold); };
  await club(p); await p.waitForTimeout(2600); await shot(p, `p${w}-hud`);
  if (CS) {
    const sz = await p.evaluate(() => ({ btn: Math.min(...[...document.querySelectorAll('.btns .btn')].map(b => b.getBoundingClientRect().height)), hint: document.querySelector('.hint').getBoundingClientRect().height, fit: document.querySelector('.bar').scrollWidth <= innerWidth }));
    ok(sz.btn >= 40 && sz.fit, `${w}: HUD buttons ${sz.btn}px tall, all fit`);
    // People as a sheet from the bottom; swipe it down
    await p.tap('[data-a="people"]'); await p.waitForTimeout(900); await shot(p, `p${w}-sheet`);
    const pb = await p.evaluate(() => { const r = document.querySelector('.layer .panel')?.getBoundingClientRect(); return r ? [Math.round(r.bottom), Math.round(r.top), innerHeight] : null; });
    ok(pb && Math.abs(pb[0] - pb[2]) < 2, `${w}: People is a bottom sheet (${pb})`);
    if (pb) { await drag(w / 2, pb[1] + 14, w / 2, pb[1] + 190); await touch('touchEnd', []); await p.waitForTimeout(500); }
    ok(await p.evaluate(() => !document.querySelector('.layer').firstChild), `${w}: swipe down closes it`);
    // a tap on Grant talks; swipe the talk box right to close it
    const [gx, gy] = await who(p, 'grant'); await p.touchscreen.tap(gx, gy); const talked = await wait(p, () => !document.querySelector('.dlg').classList.contains('off'), 10000); ok(talked, `${w}: tap on Grant talks`);
    if (talked) { await p.waitForTimeout(400); for (let i = 0; i < 6 && await p.$('.dlg .more'); i++) { await p.tap('.dlg .more'); await p.waitForTimeout(450); } await shot(p, `p${w}-talk`); const ch = await p.evaluate(() => Math.min(...[...document.querySelectorAll('.dlg .choices button')].map(b => b.getBoundingClientRect().height))); ok(ch >= 44, `${w}: choices ${ch}px tall`);
      const r = await p.evaluate(() => { const r = document.querySelector('.dlg .box').getBoundingClientRect(); return [r.left + 30, r.top + 20]; }); await drag(r[0], r[1], r[0] + 170, r[1] + 8); await touch('touchEnd', []); await p.waitForTimeout(500);
      ok(await p.evaluate(() => document.querySelector('.dlg').classList.contains('off')), `${w}: swipe right closes the talk box`); }
    // the thumb stick: touch and drag on the ground; it goes when you let go
    await p.evaluate(() => { const G = __game; G.place(G.me(), 'dune_club', 24, 23); G.ui.close(); }); await p.waitForTimeout(600);
    const x0 = await p.evaluate(() => __game.me().x); await drag(w / 2, 600, w / 2 + 70, 600, 900); await shot(p, `p${w}-stick`);
    const sOn = await p.evaluate(() => document.querySelector('.cs-stick').classList.contains('on')); await touch('touchEnd', []); await p.waitForTimeout(300);
    const st = await p.evaluate(x0 => ({ moved: Math.round(__game.me().x - x0), off: !document.querySelector('.cs-stick').classList.contains('on') }), x0); ok(sOn && st.moved > 12 && st.off, `${w}: thumb stick shown while dragging, walked ${st.moved} to the right, gone after`);
    // hold a finger on Grant: who he is and what you can do; a tap outside closes it and does nothing else
    await p.evaluate(() => { const G = __game, g = G.people.grant; G.place(g, 'dune_club', 21, 22); g.hold = true; g.goal = null; }); await p.waitForTimeout(600);
    const [hx, hy] = await who(p, 'grant'); await touch('touchStart', [[hx, hy]]); await p.waitForTimeout(750); await touch('touchEnd', []); await p.waitForTimeout(300); await shot(p, `p${w}-hold`);
    const mt = await p.$eval('.cs-menu', e => e.textContent).catch(() => ''); ok(/Talk to Grant/.test(mt), `${w}: hold on Grant: ${mt.replace(/\s+/g, ' ').slice(0, 70)}`);
    ok(await p.evaluate(() => document.querySelector('.dlg').classList.contains('off')), `${w}: the hold didn't also talk`);
    await p.touchscreen.tap(40, 520); await p.waitForTimeout(300); ok(await p.evaluate(() => !document.querySelector('.cs-menu') && !__game.me().path?.length), `${w}: a tap outside closes it, no walk`);
    // let time pass: the sheet from the bottom
    await p.evaluate(() => { const G = __game, me = G.me(); G.place(me, me.def.home.scene, 5, 5); G.unstick(me, true); G.jumpTo(15); G.ui.close(); }); await p.waitForTimeout(1500);
    await p.tap('.clock'); await p.waitForTimeout(500); await shot(p, `p${w}-skip`); ok(!!(await p.$('.cs-skip')), `${w}: the clock opens Let time pass`);
    await p.evaluate(() => __game.calmScreen.closeSkip());
    // walking: the cards whisper on a phone too
    await drag(w / 2, 640, w / 2 - 80, 640, 1100); const wk = await p.evaluate(() => document.querySelector('.ui').classList.contains('walking')); await shot(p, `p${w}-walk`); await touch('touchEnd', []); ok(wk, `${w}: walking whispers the cards`);
  }
  // the crowded night on a phone
  await party(p); await p.waitForTimeout(2500); await chatter(p); await p.waitForTimeout(500); await shot(p, `n${w}-crowd`);
  const ov = await overlaps(p); if (CS) ok(ov.n === 0, `${w}: crowded night, ${ov.shown} bubbles drawn, none overlapping`);
  await p.close(); }

console.log(fails.length ? `${fails.length} FAILS` : 'all checks passed');
console.log(errs.length ? 'ERRORS\n' + [...new Set(errs)].join('\n') : 'no errors');
await b.close();
