// node tools/tests/purpose.mjs [port] [outDir] [only] : PURPOSE. Favours people ask (offered in person, by note and on the
// telephone; done, declined and broken; fetch, deliver, find, carry, escort, cover and tell, as several people including someone
// from the town), the Today list (made each morning, wishes coming true and rewarded, shown in the Now card and the diary), every
// spontaneous moment triggered and its choice made, every playable job played well and badly (pay, standing, the diary), and a
// phone-sized screen. Checks the effects and that nobody is left held, and that there are no errors. Screenshots pp-*.png.
import { createRequire } from 'module'; const { chromium, devices } = createRequire('/home/user/three-cities/tools/')('playwright');
const PORT = process.argv[2] || process.env.PORT || 8765, S = (process.argv[3] || process.env.OUT || '/tmp/purpose-shots') + '/pp-', only = process.argv[4] || '';
const b = await chromium.launch(); const errs = [], log = (...a) => console.log(...a); let fails = 0; const ok = (c, what) => { if (!c) { fails++; log('  FAIL', what); } else log('  ok', what); };
async function fresh(vp = { width: 1280, height: 800 }, extra = {}) { const p = await b.newPage({ viewport: vp, ...extra }); p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' '))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(`http://127.0.0.1:${PORT}/dist/hamptons/#debug`); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(3000);
  await p.evaluate(() => { const G = __game; G.endMoment?.(); G.ui.close(); { const f0 = G.calm.free; G.calm.free = k => (k === 'scene' ? false : f0(k)); } // no scenes of their own in the way
    window.__at = (day, h, w = 'clear') => { G.state.time = day * 1440 + Math.round(h * 60); G.skip(0); G.state.weather = w; G.setWeather?.(w); };
    window.__as = (id, day, h, w) => { if (G.me().id !== id) G.switchTo(id); __at(day, h, w); G.ui.close(); };
    window.__put = (place, k = 0) => { const pl = G.places[place], sc = G.scene(pl.scene), s = pl.spots.map(s => (Array.isArray(s) ? s : sc.spots?.[s])).filter(Boolean)[k] || [5, 5]; G.place(G.me(), pl.scene, s[0], s[1]); };
    window.__near = (id, dx = 2) => { const q = G.people[id], m = G.me(); q.hold = null; q.follow = null; q.approach = 0; G.place(q, m.scene, Math.round(m.x / 16 + dx - .5), Math.round(m.y / 16 - .5)); q.pose = 'stand'; q.goal = null; };
    window.__btns = () => [...document.querySelectorAll('.dlg [data-k], .ui .box button, .ui .panel button, .gm .btn')].filter(x => x.offsetParent).map(x => x.textContent.trim());
    window.__click = re => { const x = [...document.querySelectorAll('.dlg [data-k], .gm .btn, .ui .box button, .ui .panel button')].filter(x => x.offsetParent).find(x => new RegExp(re).test(x.textContent.trim())); if (x) { x.click(); return x.textContent.trim(); } return null; };
    window.__f = id => Math.round(G.social.rel(id, G.me().id).f * 10) / 10; });
  return p; }
const ev = (p, f, a) => p.evaluate(f, a), shot = (p, n) => p.screenshot({ path: S + n + '.png' }), wait = (p, ms) => p.waitForTimeout(ms);
const click = async (p, re, n = 6) => { for (let i = 0; i < n; i++) { const r = await ev(p, re => window.__click(re), re); if (r) return r;
    await ev(p, () => { const m = document.querySelector('.dlg .more'); if (m && m.offsetParent) return m.click(); const t = document.querySelector('.dlg .tog'); if (t && t.offsetParent && !document.querySelector('.dlg .box.open')) t.click(); }); await wait(p, 350); } return null; };
// wait until something is true (a new scene's first frames are slow headless)
const until = async (p, f, a, ms = 12000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(p, f, a)) return true; await wait(p, 400); } return false; };
// the talk menu itself (a story's dilemma or the town's news can claim a hello first; that's theirs to test)
const talkTo = (p, id) => ev(p, id => { const G = __game, q = G.people[id]; G.ui.close(); G.ui.converse(q, 'smile', [`${q.name}`], G.social.menu(q)); }, id);
const hello = (p, id) => ev(p, id => { __game.ui.close(); __game.social.talk(__game.people[id]); }, id);
const tick = (p, ms = 1800) => wait(p, ms);
const stageIs = (p, st) => until(p, st => { const f = __game.favours.open()[0]; return st === 'none' ? !f : f?.stage === st; }, st);
const fav = p => ev(p, () => __game.favours.open().map(f => ({ k: f.k, stage: f.stage, end0: f.end0 })));

// ================================================================== favours
async function favours() { const p = await fresh();
  log('== favours: Celeste\'s pearls, by note, as Alix (fetch from the jeweller, hand over in the talk)');
  await ev(p, () => { __as('alix', 1, 11); __game.social.bump('celeste', 'alix', 40); });
  const f0 = await ev(p, () => __f('celeste'));
  const off = await ev(p, () => __game.favours.debug.offer('celeste_pearls', 'celeste', 'note')?.k); ok(off, 'offered by note: ' + off);
  await ev(p, () => __game.ui.openNotes()); await wait(p, 400); await ev(p, () => document.querySelector('.notes .msg')?.click()); await wait(p, 500); await shot(p, 'fav-note');
  ok(await click(p, '^I\'ll do it'), 'the note has its own answer: I\'ll do it'); await wait(p, 400);
  let F = await fav(p); ok(F[0]?.stage === 'get', 'stage: pick it up (' + F[0]?.stage + ')');
  await ev(p, () => { __game.ui.close(); __game.ui.openDiary(); }); await wait(p, 500); await shot(p, 'fav-diary'); ok(await ev(p, () => !!document.querySelector('.fav-diary')), 'the diary lists it, with Go'); await ev(p, () => __game.ui.close());
  await ev(p, () => __put('jewellers', 1)); ok(await stageIs(p, 'give') && await ev(p, () => __game.bag().some(i => i.fav)), 'collected at the jeweller (in the bag)'); await shot(p, 'fav-collect');
  await ev(p, () => __near('celeste')); await talkTo(p, 'celeste'); await wait(p, 600); log('   talk:', (await ev(p, () => __btns())).slice(0, 5).join(' | ')); await shot(p, 'fav-hand');
  ok(await click(p, '^Here|^Your'), 'hand it over from the talk menu'); await stageIs(p, 'none'); await wait(p, 800);
  const f1 = await ev(p, () => __f('celeste')); F = await fav(p); ok(!F.length && f1 > f0, `done, Celeste warmer (${f0}→${f1})`); await shot(p, 'fav-thanks');
  ok(await ev(p, () => !__game.bag().some(i => i.fav)), 'the errand left the bag');
  ok(await ev(p, () => JSON.stringify(__game.state.own?.d?.alix || {}).includes('favour_done')), 'a line in her diary');

  log('== favours: Isla\'s canvas, in person, as Harper (she walks over, asks, you carry it together to the gallery)');
  await ev(p, () => { __as('harper', 2, 11); __put('cafe_lila', 2); __game.social.bump('isla', 'harper', 40); __near('isla', 5); });
  const o2 = await ev(p, () => __game.favours.debug.offer('isla_canvas', 'isla', 'person')?.how); ok(o2 === 'person', 'offered in person'); await wait(p, 2600); await shot(p, 'fav-person');
  ok(await ev(p, () => __game.ease.lines().some(l => /wants a word/.test(l.t))), 'the Now card: "Isla wants a word"');
  await hello(p, 'isla'); await wait(p, 600); log('   ask:', (await ev(p, () => __btns())).join(' | ')); await shot(p, 'fav-ask');
  ok(await click(p, 'Of course|Consider|Happy'), 'said yes'); await wait(p, 500); F = await fav(p); ok(F[0]?.stage === 'go' && await ev(p, () => __game.people.isla.follow === 'harper'), 'Isla comes along, the canvas in your hands');
  await ev(p, () => { __put('gallery', 0); const q = __game.people.isla; __game.place(q, __game.me().scene, 6, 5); }); ok(await stageIs(p, 'none'), 'at the gallery: done'); await shot(p, 'fav-carry-done');
  ok(await ev(p, () => !__game.people.isla.follow), 'Isla goes her own way after');

  log('== favours: declined on the telephone, as Coco (Luke\'s book)');
  await ev(p, () => { __as('coco', 3, 12); const h = __game.me().def.home.scene; __game.place(__game.me(), h, 10, 10); __game.social.bump('luke', 'coco', 40); });
  const o3 = await ev(p, () => __game.favours.debug.offer('luke_book', 'luke', 'phone')?.how); ok(o3 === 'phone', 'the telephone rings'); await wait(p, 500); await shot(p, 'fav-phone');
  ok(await click(p, '^Pick up'), 'pick up'); await wait(p, 500); const fl0 = await ev(p, () => __f('luke'));
  ok(await click(p, 'can\'t|wish I could'), '"I can\'t"'); await wait(p, 600); F = await fav(p); ok(!F.length && await ev(p, () => __f('luke')) >= fl0, 'declined: no harm done');

  log('== favours: broken, as Coco (Max\'s record never taken to Saint)');
  await ev(p, () => { __game.ui.close(); __game.social.bump('max', 'coco', 40); const f = __game.favours.debug.offer('max_record', 'max', 'note'); __game.favours.accept(f); });
  const fm0 = await ev(p, () => __f('max')); await ev(p, () => __game.favours.debug.due()); await tick(p, 2200);
  F = await fav(p); const fm1 = await ev(p, () => __f('max')); ok(!F.length && fm1 < fm0, `broken: a little coolness (${fm0}→${fm1})`);
  ok(await ev(p, () => __game.notes.visible().some(n => n.from === 'max' && /without it|waited/.test(n.text))), 'Max writes'); ok(await ev(p, () => !__game.bag().some(i => i.fav)), 'the record is gone from the bag');

  log('== favours: find Harper\'s earring on the beach, as Theo');
  await ev(p, () => { __as('theo', 4, 10); __game.social.bump('harper', 'theo', 40); const f = __game.favours.debug.offer('harper_earring', 'harper', 'note'); __game.favours.accept(f); const t = f.find; __game.place(__game.me(), 'east_end', t[0], t[1]); });
  await until(p, () => !!__game.favours.lostHere()); await shot(p, 'fav-find'); ok(await ev(p, () => !!__game.favours.lostHere()), 'a glint where it lies');
  await ev(p, () => __game.act()); ok(await stageIs(p, 'give'), 'picked up (E)');
  await ev(p, () => __near('harper')); await talkTo(p, 'harper'); await wait(p, 500); ok(await click(p, 'earring'), 'given back'); ok(await stageIs(p, 'none'), 'done');

  log('== favours: cover Remy at the pool for an hour, as Saskia');
  await ev(p, () => { __as('saskia', 7, 11); __game.social.bump('remy', 'saskia', 40); const f = __game.favours.debug.offer('remy_cover', 'remy', 'note'); __game.favours.accept(f); __put('dune_club_pool', 0); });
  ok(await stageIs(p, 'cover'), 'minding the pool'); await shot(p, 'fav-cover');
  ok(await ev(p, () => __game.ease.lines().some(l => /Minding|Mind/.test(l.t))), 'the Now card: minding, with Stay');
  for (let i = 0; i < 4; i++) { await ev(p, () => { __game.state.time += 18; }); await tick(p, 1300); } ok(await stageIs(p, 'none'), 'an hour later: done');

  log('== favours: take Lola to the motel, as Alix (escort)');
  await ev(p, () => { __as('alix', 8, 14); __put('main_street', 0); __game.social.bump('lola', 'alix', 40); const f = __game.favours.debug.offer('lola_motel', 'lola', 'note'); __game.favours.accept(f); __near('lola'); });
  await talkTo(p, 'lola'); await wait(p, 500); ok(await click(p, 'Come on|Ready|show you'), 'Lola comes along'); await wait(p, 400);
  await ev(p, () => { __put('motel', 0); const q = __game.people.lola, m = __game.me(); __game.place(q, m.scene, Math.round(m.x / 16 + 1), Math.round(m.y / 16)); }); ok(await stageIs(p, 'none'), 'at the motel: done'); await shot(p, 'fav-escort');

  log('== favours: tell Alix that Theo will be late, as Celeste; a favour from the town as Lacey');
  await ev(p, () => { __as('celeste', 9, 12); __put('main_street', 1); __game.social.bump('theo', 'celeste', 40); const f = __game.favours.debug.offer('theo_tell', 'theo', 'note'); __game.favours.accept(f); __near('alix'); });
  await talkTo(p, 'alix'); await wait(p, 500); log('   talk:', (await ev(p, () => __btns())).join(' | ')); ok(await click(p, 'Theo says'), 'told'); ok(await stageIs(p, 'none'), 'done (Theo thanks by note)');
  await ev(p, () => { __as('lacey', 10, 10); __put('main_street', 2); __game.social.bump('dot', 'lacey', 40); });
  const o9 = await ev(p, () => { const f = __game.favours.debug.offer('dot_pie', 'dot', 'note'); if (f) __game.favours.accept(f); return f?.k; }); ok(o9, 'Dot asks Lacey (a background life): ' + o9);
  await ev(p, () => __near('dot')); await talkTo(p, 'dot'); await wait(p, 500); ok(await click(p, 'come for'), 'collected from Dot'); await ev(p, () => __game.ui.close());
  await ev(p, () => __near('grace')); await talkTo(p, 'grace'); await wait(p, 500); ok(await click(p, 'pie|Here'), 'the pie handed over'); ok(await stageIs(p, 'none'), 'done');
  log('== favours: one comes by itself (the pace, the limits)');
  await ev(p, () => __game.ui.close()); const nat = await ev(p, () => { __as('alix', 11, 11); const G = __game; for (const id of ['celeste', 'isla', 'theo', 'remy']) G.social.bump(id, 'alix', 40); G.state.fav.alix.last = -1e9; G.state.fav.alix.since = -1e9; let f = null; for (let i = 0; i < 60 && !f; i++) f = G.favours.offer(); const n1 = !!f; G.state.fav.alix.last = -1e9; for (let i = 0; i < 60; i++) G.favours.offer(); return { n1, n: G.state.fav.alix.n[G.clock.dayIndex()] }; });
  ok(nat.n1 && nat.n <= 2, `offered by itself, at most two a day (${nat.n})`); if (!nat.n1) log('   why:', JSON.stringify(await ev(p, () => __game.favours.debug.why())));
  await p.close(); }

// ================================================================== today
async function today() { const p = await fresh();
  log('== today: lists for several people');
  for (const [id, d] of [['alix', 1], ['isla', 1], ['luke', 2], ['remy', 2], ['dot', 3], ['grant', 3]]) { const L = await ev(p, ([id, d]) => { __as(id, d, 7.5); return __game.today.debug.make().map(t => t.t); }, [id, d]); ok(L.length >= 2 && L.length <= 3, `${id}: ${L.join(' · ')}`); }
  log('== today: wishes coming true (a place, a person, a skill, a favour, a need)');
  await ev(p, () => { __as('isla', 4, 9); __game.ui.close(); });
  const r = await ev(p, () => { const G = __game; G.today.debug.set(['isla_paint', 'isla_books', 'family']); return G.today.list().map(t => t.t); }); log('   set:', r.join(' · '));
  await wait(p, 1200); await shot(p, 'today-now');
  const m0 = await ev(p, () => __game.me().mood);
  await ev(p, () => __game.skills.practise('painting', 4)); await tick(p, 2000);
  ok(await ev(p, () => __game.today.list().find(t => t.id === 'isla_paint')?.done), 'Finish the painting: done (painting practised)');
  await ev(p, () => __put('bookshop', 2)); for (let i = 0; i < 3; i++) { await ev(p, () => { __game.state.time += 9; }); await tick(p, 1700); }
  ok(await ev(p, () => __game.today.list().find(t => t.id === 'isla_books')?.done), 'Get lost in the bookshop: done (twenty minutes there)');
  const fam = await ev(p, () => __game.today.list().find(t => t.kind === 'family')?.who); if (fam) { await ev(p, id => { __near(id); __game.social.talk(__game.people[id]); }, fam); await wait(p, 600); await ev(p, () => __game.ui.close()); await tick(p, 2000); }
  ok(await ev(p, () => __game.today.list().find(t => t.kind === 'family')?.done), `See ${fam}: done (talked)`); await shot(p, 'today-done');
  ok(await ev(p, () => __game.me().mood) > m0, 'mood rose with them');
  ok(await ev(p, () => !!document.querySelector('.now .today') && document.querySelector('.now .today small')?.textContent), 'the Now card shows Today');
  await ev(p, () => __game.ui.openDiary()); await wait(p, 500); ok(await ev(p, () => !!document.querySelector('.today-diary')), 'the diary shows Today'); await shot(p, 'today-diary'); await ev(p, () => __game.ui.close());
  ok(await ev(p, () => JSON.stringify(__game.state.own?.d?.isla || {}).includes('"wish"')), 'lines in her own diary');
  log('== today: a favour and a need as Remy; nothing lost by skipping');
  await ev(p, () => { __as('remy', 5, 8); __game.today.debug.set(['remy_kind', 'sleep']); __game.social.bump('isla', 'remy', 40); const f = __game.favours.debug.offer('isla_coffee', 'isla', 'note'); __game.favours.accept(f); __game.favours.done(f); });
  await tick(p, 2000); ok(await ev(p, () => __game.today.list().find(t => t.id === 'remy_kind')?.done), 'Do someone a kindness: done (a favour)');
  await ev(p, () => { __game.me().energy = 96; }); await tick(p, 2000); ok(await ev(p, () => __game.today.list().find(t => t.id === 'sleep')?.done), 'A proper night\'s sleep: done');
  const next = await ev(p, () => { __at(6, 7); return __game.today.list().map(t => t.t); }); await tick(p, 2200); const nx = await ev(p, () => __game.today.list().map(t => t.done)); ok(nx.length >= 2 && nx.every(d => !d), 'a new day, a new list');
  await p.close(); }

// ================================================================== moments
const MOMENTS = [
  ['wave', 'alix', 1, 11, 'clear', p => ev(p, () => { __put('cafe_lila', 0); const q = __game.people.coco, m = __game.me(); __game.social.bump('coco', 'alix', 40); q.hold = null; __game.place(q, m.scene, Math.round(m.x / 16 + 4), Math.round(m.y / 16)); q.pose = 'sit'; q.goal = { scene: m.scene, x: Math.round(m.x / 16 + 4), y: Math.round(m.y / 16), pose: 'sit', act: 'sit' }; }), 'Go and sit'],
  ['shower', 'theo', 1, 13, 'clear', p => ev(p, () => __put('main_street', 2)), 'Dance in the rain'],
  ['rainbow', 'theo', 1, 15, 'clear', p => ev(p, () => { __put('main_street', 2); __game.state.wx.washed = .8; }), 'Make a wish|Stand and look'],
  ['truck', 'celeste', 2, 14, 'clear', p => ev(p, () => __put('main_street', 1)), 'An ice cream'],
  ['lost', 'isla', 2, 11, 'clear', p => ev(p, () => __put('main_street', 3)), null],
  ['sighting', 'coco', 2, 13, 'clear', p => ev(p, () => __put('beach', 4)), 'photograph'],
  ['kite', 'luke', 3, 12, 'clear', p => ev(p, () => { __game.place(__game.me(), 'east_end', 31, 50); }), 'Climb up'],
  ['busker', 'harper', 3, 15, 'clear', p => ev(p, () => __put('main_street', 2)), 'Request a song'],
  ['hat', 'charlie', 4, 14, 'clear', p => ev(p, () => __put('beach', 3)), 'Run after it'],
  ['party', 'max', 5, 15, 'clear', p => ev(p, () => __put('village_green', 1)), 'Offer to take it'],
];
async function moments() { const p = await fresh();
  for (const [id, me, d, h, w, setup, choice] of MOMENTS) { log(`== moment: ${id}, as ${me}`);
    await ev(p, ([me, d, h, w]) => { __as(me, d, h, w); __game.me().money = 500; }, [me, d, h, w]); await setup(p); await wait(p, 700);
    const st = await ev(p, id => __game.moments.debug.start(id), id); ok(st, `${id} starts`); if (!st) { log('   why:', JSON.stringify(await ev(p, id => ({ ok: __game.moments.ok(id, true), zones: __game.placeName() }), id))); continue; }
    const mood0 = await ev(p, () => __game.me().mood);
    if (id === 'lost') { await wait(p, 900); await shot(p, 'mom-lost'); await ev(p, () => { const r = __game.moments.run(); __game.place(__game.me(), 'east_end', r.at[0], r.at[1]); }); await wait(p, 400); await ev(p, () => __game.act()); await wait(p, 600); await shot(p, 'mom-lost-pick'); ok(await click(p, '^Keep it safe'), 'kept safe to give back');
      await wait(p, 600); const own = await ev(p, () => __game.moments.debug.found()[0]?.owner); ok(!!own, 'in the bag, for ' + own); if (own) { await ev(p, o => __near(o), own); await talkTo(p, own); await wait(p, 500); ok(await click(p, 'Is it yours'), 'given back to ' + own); await wait(p, 1200); } continue; }
    for (let i = 0; i < 50 && !(await ev(p, () => !!document.querySelector('.dlg.on, .ui .box') && window.__btns().length)); i++) await wait(p, 500);
    await shot(p, 'mom-' + id); log('   choice:', (await ev(p, () => __btns())).join(' | '));
    ok(await click(p, choice), `chose: ${choice}`); await wait(p, id === 'hat' ? 5000 : 2600); await shot(p, 'mom-' + id + '-after');
    for (let i = 0; i < 12 && await ev(p, () => !!__game.moments.run()); i++) await wait(p, 900);
    const after = await ev(p, () => ({ run: !!__game.moments.run(), held: Object.values(__game.people).filter(q => q._mom || String(q.hold || '') === 'moment').map(q => q.id), mood: __game.me().mood }));
    ok(!after.run && !after.held.length, `over, nobody left held ${after.held.join(',')}`); ok(after.mood !== mood0 || id === 'wave', `mood ${Math.round(mood0)}→${Math.round(after.mood)}`);
    await ev(p, () => __game.ui.close()); }
  await p.close(); }


// ================================================================== playable jobs
const JOBS = [['celeste', 'fitting', 'atelier'], ['remy', 'guard', 'guard'], ['luke', 'till', 'shop'], ['coco', 'casting', 'casting'], ['harper', 'brief', 'clerk'], ['max', 'djset', 'saint'],
  ['jules', 'trade', 'trade'], ['isla', 'barre', 'barre'], ['charlie', 'polo', 'polo'], ['dev', 'deals', 'desk'], ['lola', 'hosting', 'dinner'], ['tatiana', 'barre', 'class'], ['ambrose', 'till', null],
  ['theo', 'deals', 'office'], ['saskia', 'bar', 'bar'], ['luke', 'column', 'column'], ['eli', 'counter', null], ['vincent', 'bar', null], ['irina', 'barre', null]];
// play the open game well or badly, with real clicks and keys, until its end card
async function playShift(p, good) { const cv = await p.$('.gm canvas'); if (!cv) return null; const t0 = Date.now();
  while (Date.now() - t0 < 70000) { if (await ev(p, () => !!document.querySelector('.gm .end'))) break;
    const a = await ev(p, good => { const S = __game.gamesUI.frame.state(); if (!S || S.done || S.between > 0 || !S.ph) return null; const ph = S.ph, P = S.game; const pt = (x, y) => { const c = document.querySelector('.gm canvas').getBoundingClientRect(); return { x: c.left + x / S.W * c.width, y: c.top + y / S.H * c.height }; };
      if (ph.rounds) { if (ph.picked != null || !S.cards) return null; const R = ph.rounds[ph.r]; if (!R) return null; let i = R.opts.map(o => o[1]).indexOf(good ? Math.max(...R.opts.map(o => o[1])) : Math.min(...R.opts.map(o => o[1]))); const c = S.cards[i]; return { click: pt(c.x + c.w / 2, c.y + c.h / 2) }; }
      if (ph.pts) { const v = ph.pts[ph.i], f = ph.pts[Math.min(ph.pts.length - 1, ph.i + 6)]; const up = f > v + .4, dn = f < v - .4; if (good) { if (ph.hold == null && up) return { key: 'KeyB' }; if (ph.hold != null && dn) return { key: 'KeyS' }; } else { if (ph.hold == null && dn) return { key: 'KeyB' }; if (ph.hold != null && up) return { key: 'KeyS' }; } return null; }
      if (ph.ppl) { const q = good ? ph.ppl.find(x => x.need > 0) : ph.ppl.find(x => x.need <= 0); if (!q || (!good && Math.random() < .85)) return null; return { click: pt(q.x * S.W, q.y * S.H) }; }
      if (ph.z != null) { const d = Math.abs(ph.x - ph.z); if (good ? d < ph.w * .2 : (d > ph.w * 2 && Math.random() < .25)) return { key: 'Space' }; return null; } return null; }, good);
    if (a?.click) await p.mouse.click(a.click.x, a.click.y); else if (a?.key) await p.keyboard.press(a.key); await wait(p, a ? 60 : 25); }
  const end = await ev(p, () => ({ h: document.querySelector('.gm .end h4')?.textContent, stars: document.querySelector('.gm .end .stars')?.textContent, grew: [...document.querySelectorAll('.gm .end li')].map(x => x.textContent), say: document.querySelector('.gm .end .say span')?.textContent }));
  return end; }
async function jobs() { const p = await fresh();
  for (const [me, job, duty] of JOBS) { log(`== job: ${job}, as ${me}`);
    const set = await ev(p, ([me, job, duty]) => { const G = __game; if (G.me().id !== me) G.switchTo(me); G.ui.close(); const j = G.shifts.jobs[job];
      let d = null; for (let k = 1; k < 15 && !d; k++) { G.state.time = k * 1440 + 9 * 60; G.skip(0); if (duty) { const L = G.own.lifeOf(me)?.duties || []; const x = L.find(y => y.id === duty); if (x && (G.own.dutiesToday(me) || []).some(y => y.id === duty)) d = { k, x }; } else { const st = j.staff || []; for (let h = 8; h < 23 && !d; h++) { G.state.time = k * 1440 + h * 60; G.skip(0); const r = G.routineNow(G.me()); if (/work/.test(r.act || '') && st.includes(r.place)) d = { k, x: { at: h, place: r.place } }; } } }
      if (!d) return { err: 'no day' }; G.state.time = d.k * 1440 + Math.round((d.x.at + .3) * 60); G.skip(0); G.setWeather('clear'); G.ui.close(); G.me().money = 1000; G.me().energy = 80;
      if (d.x.place === 'home') { const h = G.me().def.home.scene; G.place(G.me(), h, 6, 6); } else __put(d.x.place === 'party' ? G.partyPlace() : d.x.place, 0); window.__t0 = G.state.time; return { day: d.k, place: d.x.place, wd: G.clock.weekday() }; }, [me, job, duty]);
    if (set.err) { ok(false, `${job}: ${set.err}`); continue; }
    const found = await until(p, () => !!__game.shifts.current(), null, 9000); ok(found, `offered at ${set.place} on ${set.wd}` + (found ? '' : ' ' + JSON.stringify(await ev(p, () => ({ here: __game.me().scene, r: __game.routineNow(__game.me()) })))));
    if (!found) continue; ok(await ev(p, () => __game.ease.lines().some(l => l.a === 'Begin')), 'the Now card: Begin');
    for (const good of JOBS.findIndex(x => x[0] === me && x[1] === job) % 2 ? [true] : [true, false]) { // played badly every other job (the long run)
      const before = await ev(p, () => { __game.state.time = window.__t0; __game.shifts.debug.reset(); const c = __game.shifts.current(); const r = { money: __game.me().money, t: __game.clock.time }; if (c) __game.shifts.play(c); return r; }); await wait(p, 900); if (good) await shot(p, `job-${job}-${me}`);
      const end = await playShift(p, good); if (good) await shot(p, `job-${job}-${me}-end`);
      ok(end?.stars, `${good ? 'played well' : 'played badly'}: ${end?.stars} ${end?.h || ''} · ${(end?.grew || []).join(' · ')}${end?.say ? ' · "' + end.say + '"' : ''}`);
      await click(p, '^Lovely'); await wait(p, 500); const after = await ev(p, () => ({ money: __game.me().money, t: __game.clock.time }));
      ok(after.t > before.t, `time passed (${Math.round(after.t - before.t)} min), money ${before.money}→${after.money}`); (good ? (jobs.good ||= []) : (jobs.bad ||= [])).push(end?.stars?.split('★').length - 1); } }
  ok((jobs.good || []).reduce((a, b) => a + b, 0) > (jobs.bad || []).reduce((a, b) => a + b, 0), `playing well earns more stars (${jobs.good} vs ${jobs.bad})`);
  log('== a job you took: the bookshop clerk, as Saskia (its shift is the till; work.js pays by rank and how it went)');
  await ev(p, () => { const G = __game; G.switchTo('saskia'); G.ui.close(); G.work.hire('bookshop_clerk'); const j = G.work.jobs.bookshop_clerk; for (let k = 1; k < 15; k++) { G.state.time = k * 1440 + Math.round((j.hours[0] + .2) * 60); G.skip(0); if (j.days.includes(G.clock.weekday())) break; }
    __put('bookshop', 2); G.me().money = 500; G.ui.close(); G.work.start('bookshop_clerk'); }); await wait(p, 2000);
  ok(await ev(p, () => __game.gamesUI.isOpen()), 'the shift opens as the till game'); const we = await playShift(p, true); ok(we?.stars, 'played: ' + we?.stars); await click(p, '^Lovely'); await wait(p, 1200);
  await until(p, () => __game.me().money > 500, null, 8000); const paid = await ev(p, () => __game.me().money); ok(paid > 500, `paid by work.js (${paid - 500})`);
  log('== job: let the hours pass (Skip)'); await ev(p, () => { __game.ui.close(); __game.shifts.debug.reset(); __game.shifts.debug.play('till'); }); await wait(p, 900); ok(await click(p, 'Let the hours'), 'skipped the quiet way'); await wait(p, 600); ok(await ev(p, () => !__game.gamesUI.isOpen()), 'closed');
  ok(await ev(p, () => JSON.stringify(__game.state.own?.d || {}).includes('"shift"')), 'lines in their diaries');
  await p.close(); }

// ================================================================== a phone
async function phone() { const p = await fresh(devices['iPhone 13'].viewport, devices['iPhone 13']);
  log('== a phone: the Now card with Today, a favour in person, a moment');
  await ev(p, () => { __as('alix', 1, 11); __game.today.debug.make(); __game.social.bump('celeste', 'alix', 40); __put('main_street', 2); const f = __game.favours.debug.offer('celeste_pearls', 'celeste', 'note'); __game.favours.accept(f); });
  await wait(p, 2000); await ev(p, () => { const t = document.querySelector('.now .today .th'); if (t && document.querySelector('.now .today.fold')) t.click(); }); await wait(p, 800); await shot(p, 'phone-now');
  ok(await ev(p, () => { const r = document.querySelector('.now')?.getBoundingClientRect(); return r && r.right <= innerWidth && r.width > 100; }), 'the Now card fits the screen');
  await ev(p, () => __game.moments.debug.start('busker')); for (let i = 0; i < 20 && !(await ev(p, () => window.__btns().length)); i++) await wait(p, 500); await shot(p, 'phone-moment');
  ok(await click(p, 'Drop a few'), 'a choice by touch'); await wait(p, 1200);
  await ev(p, () => { __game.ui.close(); __game.moments.end(); __as('celeste', 2, 9.4); __put('atelier', 0); }); await wait(p, 2500); await ev(p, () => { __game.shifts.debug.reset(); __game.shifts.play(__game.shifts.current()); }); await wait(p, 1200); await shot(p, 'phone-job');
  ok(await ev(p, () => __game.gamesUI.isOpen()), 'a job on a phone (portrait stage)'); const end = await playShift(p, true); ok(end?.stars, 'played by touch: ' + end?.stars); await shot(p, 'phone-job-end'); await p.close(); }

const all = { favours, today, moments, jobs, phone };
for (const [k, f] of Object.entries(all)) { if (only && !only.split(',').includes(k)) continue; try { await f(); } catch (e) { fails++; log('  FAIL', k, e.message); } }
log(errs.length ? `ERRORS (${errs.length}):\n` + [...new Set(errs)].slice(0, 12).join('\n') : 'no errors'); log(fails ? `${fails} FAIL` : '0 FAIL');
await b.close(); process.exit(fails || errs.length ? 1 : 0);
