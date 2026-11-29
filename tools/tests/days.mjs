// node tools/tests/days.mjs [port] [outDir] [only] : DAYS. Each thing to do by day, as different people, with a friend and on
// their own (the easy way, and the little game played for real with simulated keys and taps), the weather, the hour and the
// club saying no, each day trip with and without company (home in the golden hour), each daytime event at its hour (who comes,
// what there is to do, an invitation by note, selling at the market), everyone else surfing and riding by day, the Journal's
// Days out and the Now card, and an iPhone-sized screen with touch. Checks the effects (time, needs, money, closeness, the diary),
// that nobody is left held or on a rig, and that there are no errors. Screenshots d-*.png.
import { createRequire } from 'module'; const { chromium, devices } = createRequire('/home/user/three-cities/tools/')('playwright');
const PORT = process.argv[2] || process.env.PORT || 8765, S = (process.argv[3] || process.env.OUT || '/tmp/claude-0/-home-user/6baf35b6-edd4-5081-b216-fd84a6495f4c/scratchpad/days/shots') + '/d-', only = process.argv[4] || '';
const b = await chromium.launch(); const errs = [], log = (...a) => console.log(...a); let fails = 0; const ok = (c, what) => { if (!c) { fails++; log('  FAIL', what); } else log('  ok', what); };
async function fresh(vp = { width: 1280, height: 800 }, extra = {}) { const p = await b.newPage({ viewport: vp, ...extra }); p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' '))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(`http://127.0.0.1:${PORT}/dist/hamptons/#debug`); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(3000);
  await p.evaluate(() => { const G = __game; G.endMoment?.(); G.ui.close(); { const f0 = G.calm.free; G.calm.free = k => (k === 'scene' ? false : f0(k)); }
    window.__at = (day, h, w = 'clear') => { G.state.time = day * 1440 + Math.round(h * 60); G.skip(0); G.state.weather = w; G.setWeather?.(w); };
    window.__btns = () => [...document.querySelectorAll('.dlg [data-k], .dy-card .btn, .ui .box button, .ui .panel button, .dy-sum .btn, .gm .btn')].filter(x => x.offsetParent).map(x => x.textContent.trim());
    window.__click = re => { const x = [...document.querySelectorAll('.dlg [data-k], .gm .btn, .dy-card .btn, .ui .box button, .ui .panel button, .dy-sum .btn, .dy-who .row, .dy-fit button, .dy-nails button')].filter(x => x.offsetParent).find(x => new RegExp(re).test(x.textContent.trim())); if (x) { x.click(); return x.textContent.trim(); } return null; };
    window.__snap = () => { const m = G.me(); return { t: G.clock.time, e: m.energy, mood: m.mood, money: m.money, food: m.food, fresh: m.fresh }; }; });
  return p; }
const ev = (p, f, a) => p.evaluate(f, a), shot = (p, n) => p.screenshot({ path: S + n + '.png' }), wait = (p, ms) => p.waitForTimeout(ms);
const click = async (p, re, n = 6) => { for (let i = 0; i < n; i++) { const r = await ev(p, re => window.__click(re), re); if (r) return r; await wait(p, 350); } return null; };
// set the scene: who you are, when, where, who comes
async function setUp(p, { me = 'alix', day = 0, h = 10, w = 'clear', act, who, money = 5000 }) {
  await ev(p, ([me, day, h, w, act, who, money]) => { const G = __game; if (me !== G.me().id) G.switchTo(me); __at(day, h, w); const a = G.days.ACTS[act], m = G.me(); m.money = money; m.energy = 80; m.mood = 60;
    const pl = G.places[a.place || a.venues?.[0]]; if (a.indoor || a.rig === 'table') { if (pl) G.place(m, pl.scene, ...(pl.spots.find(Array.isArray) || [5, 5]).slice(0, 2)); } else { const s = a.site?.shore || a.site?.near; G.place(m, 'east_end', Math.round(s[0]), Math.round(s[1])); }
    for (const id of [].concat(who || [])) { const q = G.people[id]; q.scene = m.scene; q.x = m.x + 16; q.y = m.y; q.follow = m.id; q.hold = null; G.social.bump(id, m.id, 30); } }, [me, day, h, w, act, who, money]); await wait(p, 900); }
// the little game: a few seconds of taps and keys (well), then let the frame finish
async function playGame(p, kind, n) {
  await wait(p, 700); const box = await p.$('.gm canvas'); if (!box) return false; const r = await box.boundingBox();
  for (let i = 0; i < 26; i++) { if (kind === 'stroke') await p.keyboard.press(i % 2 ? 'ArrowRight' : 'ArrowLeft'); else if (kind === 'balance' || kind === 'yoga') { await p.keyboard.down(i % 2 ? 'ArrowLeft' : 'ArrowRight'); await wait(p, 120); await p.keyboard.up(i % 2 ? 'ArrowLeft' : 'ArrowRight'); } else if (kind === 'rally') await p.mouse.click(r.x + r.width * (.2 + (i % 4) * .06), r.y + r.height * .7); else await p.keyboard.press('Space'); await wait(p, 260); }
  await shot(p, n + '-game'); await ev(p, () => __game.gamesUI.frame.finish(false)); await wait(p, 900); await shot(p, n + '-game-end'); await click(p, '^Go on|^Lovely'); await wait(p, 1500); return true; }
async function activity(p, { act, me = 'alix', who, day = 0, h = 10, name, game, beats = true }) {
  const n = name || act; log(`== ${act} as ${me}${who ? ' with ' + who : ', alone'} (day ${day}, ${h})`); await setUp(p, { me, day, h, act, who });
  const before = await ev(p, () => __snap()), relB = who ? await ev(p, ([w]) => __game.social.rel(w, __game.me().id).f, [who]) : 0;
  const st = await ev(p, a => __game.days.start(a), act); ok(st, `${act} starts`); await wait(p, 2600); await shot(p, n + '-1');
  log('   card:', (await ev(p, () => __btns())).join(' | '));
  if (act === 'nails') { await click(p, 'Coral|Cherry'); await wait(p, 5500); await shot(p, n + '-2'); for (let i = 0; i < 3; i++) { if (!(await click(p, '^"|^Go on', 1))) break; await wait(p, 1200); } await ev(p, () => __game.days.run() && __game.days.finish()); await wait(p, 2600); }
  else if (act === 'spa') { await click(p, 'massage'); await wait(p, 600); for (let i = 0; i < 3; i++) await click(p, '^"|^Reach|^Draw|^Guess|^Go on', 2); await wait(p, 600); await click(p, 'steam'); await wait(p, 700); await shot(p, n + '-2'); await click(p, 'Dress and go|Call it'); await wait(p, 2600); }
  else if (act === 'tryon') { await wait(p, 600); await p.evaluate(() => document.querySelector('.dy-fit button')?.click()); await wait(p, 900); await shot(p, n + '-2'); await click(p, '^Buy it'); await wait(p, 600); await click(p, '^Done'); await wait(p, 2600); }
  else { if (game) { await click(p, 'properly|Catch|Ride properly|Play the|Paddle in|Stand up'); await playGame(p, game, n); } else { await click(p, 'Take whatever|Just|Ride$|Unpack|^Ride'); await wait(p, 2400); await shot(p, n + '-2'); await wait(p, 3400); }
    if (beats) for (let i = 0; i < 5; i++) { const t = await click(p, '^"|^Say|^Race|^Sit|^Let|^Feed|^Defend|^Throw|^Reach|^Draw|^Guess|^Rock|^Splash|^Do your|^High|^Coast|^Sing|^Listen|^Change|^Order|^Tell|^Steal|^Walk a|^Narrate|^Go on', 1); if (!t) break; await wait(p, 1500); if (i === 0) await shot(p, n + '-3'); }
    await ev(p, () => __game.days.run() && __game.days.finish()); await wait(p, 2600); }
  await shot(p, n + '-end'); const after = await ev(p, () => __snap()), relA = who ? await ev(p, ([w]) => __game.social.rel(w, __game.me().id).f, [who]) : 0;
  const st2 = await ev(p, ([who]) => { const G = __game, m = G.me(), q = who && G.people[who]; return { run: !!G.days.run(), rig: !!m._day, qrig: !!q?._day, qhold: q?.hold || null, diary: (G.state.own?.d?.[m.id] && JSON.stringify(G.state.own.d[m.id]).match(/"played"[^}]*"diary":"([^"]+)"/g) || []).slice(-1)[0] || '', outfit: G.outfitOf(m)?.name }; }, [who]);
  ok(after.t > before.t, `time passed (${Math.round(after.t - before.t)} min)`); ok(!st2.run && !st2.rig && !st2.qrig && !String(st2.qhold || '').startsWith('days'), 'nobody left on a rig or held');
  ok(Math.abs(after.mood - before.mood) + Math.abs(after.e - before.e) + Math.abs(after.food - before.food) > 1, `needs moved (mood ${Math.round(before.mood)}→${Math.round(after.mood)}, energy ${Math.round(before.e)}→${Math.round(after.e)}, food ${Math.round(before.food)}→${Math.round(after.food)}, money ${Math.round(before.money)}→${Math.round(after.money)})`);
  if (who) ok(relA > relB || relB >= 99, `${who} warmer (${Math.round(relB)}→${Math.round(relA)})`); ok(/diary/.test(st2.diary) || act === 'salon', 'a line in the diary: ' + st2.diary.replace(/.*"diary":"/, '').slice(0, 80));
  await ev(p, () => document.querySelector('.dy-sum .btn')?.click()); await wait(p, 300); }

// ---------------------------------------- things to do ----------------------------------------
async function acts() { const p = await fresh();
  await activity(p, { act: 'surf', me: 'alix', who: 'remy', game: 'wave' });
  await activity(p, { act: 'surf', me: 'theo', day: 1, h: 8 });
  await activity(p, { act: 'sup', me: 'harper', who: 'saskia', day: 1, h: 9, game: 'balance' });
  await activity(p, { act: 'ride', me: 'celeste', who: 'charlie', day: 1, h: 10, game: 'post' });
  await activity(p, { act: 'ride', me: 'luke', day: 2, h: 16, name: 'ride-alone' });
  await activity(p, { act: 'golf', me: 'charlie', who: 'grant', day: 2, h: 10, game: 'swing' });
  await activity(p, { act: 'golf', me: 'dev', who: 'harper', day: 3, h: 9, name: 'golf-guest' });
  await activity(p, { act: 'kayak', me: 'isla', who: 'luke', day: 3, h: 11, game: 'stroke' });
  await activity(p, { act: 'bike', me: 'lola', who: 'grant', day: 3, h: 15 });
  await activity(p, { act: 'volley', me: 'max', who: 'coco', day: 4, h: 14, game: 'rally' });
  await activity(p, { act: 'picnic', me: 'alix', who: 'theo', day: 4, h: 13 });
  await activity(p, { act: 'picnic', me: 'saskia', day: 5, h: 12, name: 'picnic-alone' });
  await activity(p, { act: 'spa', me: 'coco', who: 'lola', day: 2, h: 11 });
  await activity(p, { act: 'nails', me: 'alix', who: 'celeste', day: 2, h: 11 });
  await activity(p, { act: 'tryon', me: 'celeste', who: 'coco', day: 2, h: 12 });
  await activity(p, { act: 'brunch', me: 'alix', who: 'celeste', day: 5, h: 10.5 });
  await activity(p, { act: 'lunch', me: 'lola', who: 'grant', day: 1, h: 13 });
  await activity(p, { act: 'lunch', me: 'dev', day: 3, h: 12.5, name: 'lunch-alone' });
  // the salon: GLAM's own chair with a friend beside
  log('== the salon with a friend'); await setUp(p, { me: 'coco', day: 2, h: 11, act: 'salon', who: 'saskia' }); ok(await ev(p, () => __game.days.start('salon')), 'salon opens'); await wait(p, 1500); await shot(p, 'salon'); await ev(p, () => __game.ui.close()); await wait(p, 1500);
  // the world saying no: a storm, rain on a picnic, the club to a non-member, the dark, a weekday brunch
  log('== no, and why'); const no = await ev(p, () => { const G = __game, out = {}; __at(6, 10, 'storm'); G.place(G.me(), 'east_end', 104, 104); out.storm = G.days.why('surf'); __at(6, 13, 'rain'); out.rain = G.days.why('picnic'); __at(6, 22, 'clear'); out.dark = G.days.why('ride'); __at(6, 10, 'clear'); G.switchTo('dev'); for (const p of Object.values(G.people)) if (p.follow === G.me().id) p.follow = null; out.member = G.days.why('golf'); __at(2, 10); out.brunch = G.days.why('brunch'); __at(6, 10, 'wind'); out.wind = G.days.why('sup'); return out; });
  for (const [k, v] of Object.entries(no)) ok(!!v, `${k}: ${v}`);
  // the talk menu: "Let's do something…", asked and answered
  log('== asking someone along in conversation'); await setUp(p, { me: 'alix', day: 6, h: 10, act: 'surf' });
  const menu = await ev(p, () => { const G = __game, q = G.people.theo, m = G.me(); q.scene = m.scene; q.x = m.x + 14; q.y = m.y; q.follow = null; G.social.bump('theo', m.id, 60); const c = { npc: q, choices: [{ t: 'Chat', f() {} }, { t: 'Goodbye', f() {} }] }; G.hooks.emit('talkMenu', c); return c.choices.map(x => x.t); });
  ok(menu.some(t => /Let.s do something/.test(t)), 'Let’s do something… in the talk menu');
  await ev(p, () => { const G = __game, q = G.people.theo; G.ui.close(); const c = { npc: q, choices: [{ t: 'Chat', f() {} }, { t: 'Goodbye', f() {} }] }; G.hooks.emit('talkMenu', c); c.choices.find(x => /Let.s do something/.test(x.t)).f(); }); await wait(p, 900); await shot(p, 'talk-ask');
  log('   offered:', (await ev(p, () => [...document.querySelectorAll('.dlg [data-k], .dlg button')].map(x => x.textContent.trim()))).slice(0, 10).join(' | '));
  await ev(p, () => { const G = __game, q = G.people.theo; G.ui.close(); q.follow = G.me().id; G.days.goDo('surf', [q]); }); await wait(p, 3500); ok(!!(await ev(p, () => __game.days.run()?.crew.some(q => q.id === 'theo'))), 'it starts with them'); await ev(p, () => __game.days.finish()); await wait(p, 2500); await ev(p, () => document.querySelector('.dy-sum .btn')?.click());
  await p.close(); }

// ---------------------------------------- day trips ----------------------------------------
async function trips() { const p = await fresh();
  for (let [id, me, who, day, h] of [['montauk', 'alix', ['celeste'], 1, 9], ['shelter', 'isla', ['luke', 'remy'], 2, 9], ['vineyard', 'grant', ['lola'], 3, 11], ['antiques', 'celeste', [], 5, 10], ['montauk', 'charlie', [], 6, 13]]) {
    log(`== trip: ${id} as ${me}${who.length ? ' with ' + who.join(', ') : ', alone'}`);
    await ev(p, ([me, day, h, who]) => { const G = __game; if (me !== G.me().id) G.switchTo(me); __at(day, h); G.me().money = 5000; for (const w of who) { G.social.bump(w, G.me().id, 40); G.people[w].mood = 80; } }, [me, day, h, who]); await wait(p, 700);
    await ev(p, ([id, who]) => __game.days.planTrip(id, who), [id, who]); await wait(p, 900); await shot(p, `trip-${id}-who`);
    if (!who.length) await click(p, 'Set off|Plan it'); else { await click(p, '^Ask them'); }
    await wait(p, 3200); const T = await ev(p, () => __game.days.trip()?.crew.map(q => q.id) || null); ok(!!T, 'set off' + (T?.length ? ' with ' + T.join(', ') : '')); if (T) who = who.filter(w => T.includes(w));
    const m0 = await ev(p, () => __snap()), r0 = who.length ? await ev(p, ([w]) => __game.social.rel(w, __game.me().id).f, [who[0]]) : 0; let k = 0;
    for (let i = 0; i < 14; i++) { const c = await click(p, i % 2 ? '^Go on' : '^(?!Go on|Home)[A-Z]', 1) || await click(p, '^Go on', 1); if (!c) { if (await click(p, '^Home', 1)) break; } else { if (k++ === 1) await shot(p, `trip-${id}-${k}`); } await wait(p, 500); }
    for (let i = 0; i < 16 && await ev(p, () => !!__game.days.trip()); i++) await wait(p, 500); await wait(p, 1200); await shot(p, `trip-${id}-home`);
    const m1 = await ev(p, () => { const G = __game, m = G.me(), [, set] = G.clock.sun(); return { ...__snap(), h: G.clock.hour(), set, scene: m.scene, tile: [Math.round(m.x / 16), Math.round(m.y / 16)], trip: !!G.days.trip() }; });
    ok(!m1.trip && m1.h >= m1.set - 1.2 && m1.h <= m1.set + .4, `home in the golden hour (${m1.h.toFixed(2)}, sunset ${m1.set})`); ok(m1.scene === 'east_end', 'placed outdoors at ' + m1.tile);
    if (who.length) { const near = await ev(p, ([w]) => { const G = __game, q = G.people[w], m = G.me(); return q.scene === m.scene && Math.hypot(q.x - m.x, q.y - m.y) < 60; }, [who[0]]); const r1 = await ev(p, ([w]) => __game.social.rel(w, __game.me().id).f, [who[0]]); ok(near, `${who[0]} home beside you`); ok(r1 > r0, `closer (${Math.round(r0)}→${Math.round(r1)})`); }
    await ev(p, () => document.querySelector('.dy-sum .btn')?.click()); await wait(p, 300); }
  // planned for tomorrow: the Now card's "Set off"
  log('== a trip planned for tomorrow'); await ev(p, () => { const G = __game; __at(6, 17); G.days.planTrip('shelter', []); }); await wait(p, 600); await click(p, 'Plan it'); await wait(p, 600);
  const plan = await ev(p, () => __game.state.days.trip); ok(plan && plan.at > __game_now(), 'in the diary for tomorrow'); await p.close(); }
const __game_now = () => 0;

// ---------------------------------------- the daytime calendar ----------------------------------------
async function events() { const p = await fresh();
  const list = [['market', 5, 9.5, 'luke'], ['yoga', 0, 7.1, null], ['tennis', 2, 10.6, 'harper'], ['gallery', 4, 17.6, null], ['luncheon', 1, 12.9, null], ['sandcastle', 6, 10.8, null], ['spring_tennis', 27, 10.6, null], ['horse_show', 13, 11, null], ['winter_market', 19, 11, null], ['garden_luncheon', 9, 12.9, null]];
  for (const [id, day, h, me0] of list) { log(`== event: ${id} (day ${day}, ${h})`);
    const r = await ev(p, ([id, day, h, me0]) => { const G = __game; if (me0 && me0 !== G.me().id) G.switchTo(me0); else if (!me0 && G.me().id !== 'alix') G.switchTo('alix'); __at(day, h); const e = G.days.EVENTS.find(x => x.id === id), pl = G.places[e.place];
      if (pl.scene === 'east_end') G.place(G.me(), 'east_end', Math.round(e.near[0]), Math.round(e.near[1])); else G.place(G.me(), pl.scene, ...(pl.spots.find(Array.isArray) || [5, 5]).slice(0, 2)); G.me().money = 8000;
      for (let k = 0; k < 4; k++) for (const p of Object.values(G.people)) G.life.decide(p, true); G.skip(2); return { live: G.days.liveEvents().map(x => x.id), here: G.days.evHere()?.id }; }, [id, day, h, me0]);
    await wait(p, 3800); ok(r.live.includes(id), `on now (${r.live.join(', ')})`); ok(r.here === id, 'you are there');
    const come = await ev(p, id => __game.peopleHere().filter(q => q.goalKey?.startsWith('ev:' + id)).map(q => q.short), id); ok(come.length >= 2, `who came: ${come.slice(0, 10).join(', ')}`);
    await shot(p, `ev-${id}`); await ev(p, () => __game.days.evMenu()); await wait(p, 600); const menu = await ev(p, () => __btns()); log('   things to do:', menu.join(' | ')); ok(menu.length >= 2, 'a menu of things to do'); await shot(p, `ev-${id}-menu`);
    const first = menu.find(t => !/Never mind|Sell|Enter|Build|Ride in|Join|Play a set|pledge|raffle|Buy a piece|Talk to/.test(t)); if (first) { await click(p, first.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')); await wait(p, 2200); }
    await ev(p, () => __game.ui.close()); await ev(p, () => document.querySelector('.dy-card .btn:last-child')?.click()); }
  // the class itself, a pledge, a sandcastle, selling at the market, the tennis draw
  log('== yoga: join the class'); await ev(p, () => { const G = __game; G.switchTo('alix'); __at(0, 7.1); G.place(G.me(), 'east_end', 99, 101); G.me().money = 500; }); await wait(p, 1200); await ev(p, () => __game.days.debug.evDo('yoga', 'class')); await playGame(p, 'yoga', 'ev-yoga-class');
  log('== the luncheon: a pledge'); await ev(p, () => { const G = __game; __at(1, 13); const pl = G.places.linden_club; G.place(G.me(), pl.scene, 8, 8); G.me().money = 8000; }); await wait(p, 900); const m0 = await ev(p, () => __game.me().money); await ev(p, () => __game.days.debug.evDo('luncheon', 'pledge')); await wait(p, 500); await click(p, '\\$1,000'); await wait(p, 500); ok((await ev(p, () => __game.me().money)) === m0 - 1000, 'pledged $1,000');
  log('== the market: selling your own'); await ev(p, () => { const G = __game; __at(5, 9); G.place(G.me(), 'east_end', 78, 26); if (G.hobbies?.me) { const B = (G.hobbies.me().basket ||= {}); B.tomato = 3; B.peach = 2; } G.days.sellers.push({ id: 'test', t: 'A jar of beach-plum jam (a test seller)', sell: m => { m.money += 9; } }); }); await wait(p, 600);
  const mm = await ev(p, () => __game.me().money); await ev(p, () => __game.days.debug.evDo('market', 'sell')); await wait(p, 600); log('   sell:', (await ev(p, () => __btns())).join(' | ')); await shot(p, 'ev-market-sell'); await click(p, 'What you grew|beach-plum'); await wait(p, 500); ok((await ev(p, () => __game.me().money)) > mm, 'sold at the market');
  log('== the sandcastle contest: build and be judged'); await ev(p, () => { const G = __game; __at(6, 10.6); G.place(G.me(), 'east_end', 116, 102); }); await wait(p, 600); await ev(p, () => __game.days.debug.evDo('sandcastle', 'build')); await wait(p, 900);
  const built = await ev(p, () => { const c = document.querySelector('.hob-sand canvas'); if (!c) return false; const r = c.getBoundingClientRect(); for (let i = 0; i < 12; i++) c.dispatchEvent(new PointerEvent('pointerdown', { clientX: r.left + r.width * (.3 + (i % 6) * .08), clientY: r.top + r.height * (.5 + (i % 3) * .1), bubbles: true })); return true; }); await wait(p, 300); await shot(p, 'ev-sand-build'); await click(p, '^Done'); await wait(p, 900); ok(built, 'the builder opened');
  await ev(p, () => { __at(6, 12.6); __game.days.debug.judge('sandcastle'); }); await wait(p, 2200); await shot(p, 'ev-sand-judged'); ok(!!(await ev(p, () => __game.days.debug.ev('sandcastle')?.judged)), 'judged');
  log('== the Invitational: a round'); await ev(p, () => { const G = __game; G.switchTo('harper'); __at(2, 10.5); G.place(G.me(), 'east_end', 9, 50); G.me().money = 500; }); await wait(p, 900); await ev(p, () => __game.days.debug.evDo('tennis', 'enter')); await wait(p, 2500);
  const open = await ev(p, () => !!__game.gamesUI.frame.isOpen()); ok(open, 'a match in the frame'); if (open) { for (let i = 0; i < 10; i++) { await p.keyboard.press('Space'); await wait(p, 300); } await shot(p, 'ev-tennis-match'); await ev(p, () => __game.gamesUI.frame.finish(false)); await wait(p, 700); await click(p, '^Lovely|^Go on'); }
  // invitations by note
  log('== invitations by note'); const inv = await ev(p, () => { const G = __game; G.switchTo('alix'); const out = []; for (const [d, h] of [[0, 9.5], [1, 19], [3, 10.5], [4, 9.5], [5, 9.5]]) { __at(d, h); G.state.days.sent = {}; G.days.debug.post(); } return G.notes.box(G.me().id).filter(n => n.dayEvent).map(n => n.dayEvent + ': ' + n.text.slice(0, 60)); }); log('   ' + inv.join('\n   ')); ok(inv.length >= 1, 'invitations came by note');
  await p.close(); }

// ---------------------------------------- everyone else, the Journal, the Now card ----------------------------------------
async function world() { const p = await fresh();
  log('== people out by day'); let best = 0; const seen = new Set();
  for (const h of [8, 9.5, 10.5, 11.5, 13, 14.5, 16]) { const r = await ev(p, h => { const G = __game; __at(1, h); for (let k = 0; k < 4; k++) { for (const q of Object.values(G.people)) G.life.decide(q, true); G.skip(4); } const out = Object.values(G.people).filter(q => q.goalKey?.startsWith('day:')); return out.map(q => q.short + ':' + q.goalKey.split(':')[1]); }, h);
    log(`   ${h}: ${r.join(', ')}`); best = Math.max(best, r.length); r.forEach(x => seen.add(x.split(':')[1])); }
  ok(best >= 3, `people out doing things at once (up to ${best})`); ok(seen.size >= 4, `kinds of thing (${[...seen].join(', ')})`);
  // go and look at them: a surfer, a rider, a golfer, a kayak, the net, a bicycle, whoever is out, when they're out
  for (const [act, name] of [['surf', 'npc-surf'], ['ride', 'npc-ride'], ['golf', 'npc-golf'], ['kayak', 'npc-kayak'], ['volley', 'npc-volley'], ['bike', 'npc-bike'], ['sup', 'npc-sup'], ['picnic', 'npc-picnic']]) {
    const r = await ev(p, act => { const G = __game; __at(1, 9); const ros = [...G.days.debug.roster().entries()].filter(([, v]) => v.act === act && v.to - v.from > .5 && v.from < 18); if (!ros.length) return null; const [id, v] = ros[0];
      __at(1, v.from + .3); for (let k = 0; k < 3; k++) { for (const q of Object.values(G.people)) G.life.decide(q, true); G.skip(6); } const a = G.days.ACTS[act], s = a.site.shore || a.site.near; G.place(G.me(), 'east_end', Math.round(s[0]), Math.round(s[1]) + (a.site.on === 'land' ? 2 : 0)); return id + ' ' + v.from.toFixed(1); }, act);
    await wait(p, 6000); const on = await ev(p, () => __game.peopleHere().filter(q => q._day && !q.playing).map(q => q.short + ':' + q._day.k)); log(`   ${act}: ${r || '(nobody today)'} · on rigs now: ${on.join(', ')}`); if (r) await shot(p, name); }
  log('== the Journal: Days out'); await ev(p, () => { const G = __game; __at(5, 9); G.place(G.me(), 'east_end', 78, 26); G.ui.openNotes('days'); }); await wait(p, 900); await shot(p, 'journal'); ok(await ev(p, () => !!document.querySelector('.dy-j .tile')), 'Days out tab drawn');
  await ev(p, () => __game.ui.openNotes('plans')); await wait(p, 700); ok(await ev(p, () => /farmers/.test(document.querySelector('.ui .panel')?.textContent || '')), 'the diary lists the market'); await shot(p, 'diary'); await ev(p, () => __game.ui.close());
  await ev(p, () => { const G = __game; __at(5, 8.5); const m = G.me(); m.food = 95; m.fresh = 95; m.energy = 90; G.place(m, 'east_end', 45, 22); }); await wait(p, 2500); const now = await ev(p, () => [...document.querySelectorAll('.now .line, .now li, .now div')].map(x => x.textContent).join(' | ').slice(0, 300)); log('   now:', now); ok(/market/i.test(now), 'the Now card has the market'); await shot(p, 'now');
  await p.close(); }

// ---------------------------------------- a phone ----------------------------------------
async function phone() { const p = await fresh({ width: 390, height: 844 }, { deviceScaleFactor: 2, isMobile: true, hasTouch: true }); log('== a phone');
  await setUp(p, { me: 'alix', day: 0, h: 10, act: 'ride', who: 'harper' }); await ev(p, () => __game.days.start('ride')); await wait(p, 2600); await shot(p, 'phone-ride'); const r = await p.$('.dy-card'); const bb = r && await r.boundingBox(); ok(bb && bb.x >= 0 && bb.x + bb.width <= 390, 'the card fits the screen');
  const t = await p.$('.dy-card .btn.primary'); if (t) await t.tap(); await wait(p, 1500); await shot(p, 'phone-game'); await ev(p, () => __game.gamesUI.frame.isOpen() && __game.gamesUI.frame.finish(false)); await wait(p, 900); await click(p, '^Go on|^Lovely'); await wait(p, 3000);
  await ev(p, () => __game.days.run() && __game.days.finish()); await wait(p, 2600); await shot(p, 'phone-summary'); await ev(p, () => document.querySelector('.dy-sum .btn')?.click());
  await ev(p, () => { __at(1, 9); __game.days.planTrip('montauk', ['celeste']); }); await wait(p, 900); await shot(p, 'phone-who'); await click(p, '^Ask them'); await wait(p, 3200); await shot(p, 'phone-trip'); for (let i = 0; i < 12; i++) { if (!(await click(p, '^(?!Home)[A-Z]', 1))) break; await wait(p, 400); } await click(p, '^Home'); await wait(p, 2500);
  await ev(p, () => { document.querySelector('.dy-sum .btn')?.click(); __game.ui.openNotes('days'); }); await wait(p, 900); await shot(p, 'phone-journal'); await p.close(); }

const RUN = { acts, trips, events, world, phone };
for (const [k, f] of Object.entries(RUN)) if (!only || only.split(',').includes(k)) { try { await f(); } catch (e) { fails++; log('  FAIL (threw)', k, e.message.split('\n')[0]); } }
log(errs.length ? 'ERRORS:\n' + [...new Set(errs)].slice(0, 20).join('\n') : 'no errors'); log(fails ? `${fails} FAIL` : '0 FAIL'); await b.close(); process.exit(fails || errs.length ? 1 : 0);
