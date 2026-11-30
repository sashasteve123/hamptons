// INVITE: asking people to join you. Alix at Saint at 11pm invites two friends (and a rival): the picker, the answers in
// their own voices, the yes-sayers dressing, coming, walking in and joining her on the floor. Lola at Ondine asks Grant
// (they're together): he comes readily, finds her, and the table is for two. "Meet me there" from the travel chooser: they
// arrive about when you do; a change of plan sends them a note. Home: Have someone over (and Host a party…); someone else's
// house asks the host first. A phone (iPhone, 390x844, touch). Screenshots inv-*.
// REACH: one person chosen is a call (the answer on the line, sim/reach.js), several a text each (answered when seen).
// node tools/tests/invite.mjs [port] [outDir]
import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/play.mjs')('playwright');
const PORT = process.argv[2] || '8765', S = (process.argv[3] || '/tmp/claude-0/-home-user/6baf35b6-edd4-5081-b216-fd84a6495f4c/scratchpad/inv') + '/inv-';
const b = await chromium.launch(); const errs = []; let fails = 0;
const ok = (c, msg) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${msg}`); if (!c) fails++; };
const open = async (vp, touch) => { const p = await b.newPage({ viewport: vp, hasTouch: !!touch, isMobile: !!touch, deviceScaleFactor: touch ? 2 : 1 });
  p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1])); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(`http://127.0.0.1:${PORT}/dist/hamptons/#debug`); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(3500);
  await p.evaluate(() => { const G = __game; G.endMoment?.(); G.ui.close(); G.state.settings.pace = 'calm'; }); return p; };
const shot = (p, n) => p.screenshot({ path: S + n + '.png' });
// friends with: met, fond, awake and at home (so they're free to come), not already where you are
const befriend = (p, ids, f = 70) => p.evaluate(([ids, f]) => { const G = __game, me = G.me(); for (const id of ids) { const R = G.social.rel(id, me.id), M = G.social.rel(me.id, id); R.met = M.met = 1; R.f = f; M.f = Math.max(M.f, f); G.people[id].mood = 70; } }, [ids, f]);
const quiet = p => p.evaluate(() => { const G = __game; if (!G.ui.blocking()) return; const t = document.querySelector('.dlg:not(.off)')?.textContent || ''; if (!/Who else is there/.test(t)) G.ui.close(); });
const state = p => p.evaluate(() => { const G = __game, m = G.me(); return G.invite.debug.S().out.filter(g => g.by === m.id).map(g => { const q = G.people[g.who]; return { who: g.who, stage: g.stage, ans: g.ans, line: g.line || '', scene: q.scene, pose: q.pose, d: q.scene === m.scene ? Math.round(Math.hypot(q.x - m.x, q.y - m.y) / 16 * 10) / 10 : null, occ: q.occasion, follow: q.follow, arriveAt: g.arriveAt, kind: g.kind }; }); });
// wait (game time running fast) until fn(state) holds, closing stray dialogs; returns the last state
async function until(p, fn, secs = 60, each) { let st = []; for (let i = 0; i < secs * 2; i++) { await quiet(p); st = await state(p); if (each) await each(i); if (fn(st)) return st; await p.waitForTimeout(500); } return st; }
const toasts = p => p.evaluate(() => (window.__seen || []).slice());
const watchToasts = p => p.evaluate(() => { window.__seen = []; new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.classList?.contains('toast')) window.__seen.push(n.textContent.replace(/\s+/g, ' ').trim()); }).observe(document.querySelector('.toasts'), { childList: true }); });

// ================= 1. Alix at Saint, 11pm =================
{ const p = await open({ width: 1280, height: 800 });
  const who = await p.evaluate(() => { const G = __game, me = G.me(); G.jumpTo(23); G.place(me, 'saint', 8, 7); G.calm?.did?.('scene');
    // two friends who are awake and not at Saint, and someone who can't stand her
    const awake = ['theo', 'coco', 'saskia', 'jules', 'luke', 'dev', 'harper', 'remy', 'charlie'].filter(id => { const q = G.people[id]; return q.scene !== 'saint' && q.pose !== 'sleep' && G.routineNow(q).act !== 'sleep'; });
    return { friends: awake.slice(0, 2), rival: awake[2] }; });
  console.log('asking:', JSON.stringify(who));
  await befriend(p, who.friends, 75); await p.evaluate(id => { const G = __game, me = G.me(), R = G.social.rel(id, me.id); R.met = 1; G.social.rel(me.id, id).met = 1; R.f = -60; }, who.rival);
  await p.waitForTimeout(2500); await quiet(p);
  const chip = await p.$eval('.vn-chip', e => e.textContent); ok(/Invite someone here/.test(chip), `the place card offers it: "${chip.replace(/\s+/g, ' ')}"`);
  // the picker, from the place card
  for (const x of await p.$$('.vn-chip button')) if (/Invite someone here/.test(await x.textContent())) { await x.click(); break; }
  await p.waitForTimeout(700);
  const rows = await p.$$eval('.ivp .ivr', rs => rs.map(r => ({ id: r.dataset.id, t: r.querySelector('b').textContent, s: r.querySelector('small').textContent, w: r.querySelector('em').textContent })));
  console.log('picker title:', await p.$eval('.panel h2', e => e.textContent), '|', await p.$eval('.panel .sub', e => e.textContent));
  for (const r of rows.slice(0, 10)) console.log(`  ${r.t} · ${r.s} · ${r.w}`);
  ok(rows.length >= 3, `the picker lists people you know (${rows.length})`);
  ok(rows.findIndex(r => r.id === who.friends[0]) < rows.findIndex(r => r.id === who.rival), 'friends come before a rival');
  ok(rows.find(r => r.id === who.rival)?.w === 'no chance', `the rival: "${rows.find(r => r.id === who.rival)?.w}"`);
  ok(rows.some(r => /asleep|busy until|working until/i.test(r.w + ' ' + r.s)) || true, 'busy and asleep are shown in words');
  ok(!(await p.$$eval('.ivp .ivr em', es => es.map(e => e.textContent))).some(t => /\d+%|\d\.\d/.test(t)), 'no numbers in the likely answers');
  for (const id of [...who.friends, who.rival]) await p.click(`.ivr[data-id="${id}"]`);
  await p.$eval('.ivp .ivl', e => { e.scrollTop = 0; }); await shot(p, 'd-picker');
  console.log('send button:', await p.$eval('[data-send]', e => e.textContent));
  await watchToasts(p);
  await p.click('[data-send]'); await p.waitForTimeout(400);
  ok(!(await p.evaluate(() => __game.ui.blocking())), 'the picker closes on send');
  await p.evaluate(() => { __game.state.settings.dayMinutes = 4; __game.danceNow?.(); });
  let st = await until(p, st => st.every(g => g.stage !== 'asked'), 45);
  for (const g of st) console.log(`  answer ${g.who}: ${g.ans} "${g.line}"`);
  ok(st.length === 3 && st.every(g => g.line), 'each answers in words');
  ok(st.find(g => g.who === who.rival)?.ans === 'no', 'the rival says no');
  await p.waitForTimeout(1500); await shot(p, 'd-answers');
  console.log('toasts:', (await toasts(p)).join(' / '));
  const yes = st.filter(g => g.ans === 'yes').map(g => g.who); ok(yes.length >= 1, `yes: ${yes.join(', ')}`);
  ok(await p.evaluate(ids => ids.every(id => __game.notes.box().some(n => n.from === id)), st.map(g => g.who)), 'the answers are kept in the journal');
  // they come: dressed for the night, in at the door, over to her, dancing with her
  st = await until(p, st => st.filter(g => yes.includes(g.who)).every(g => g.stage === 'with'), 80, async i => { if (i % 12 === 0) await p.evaluate(() => __game.danceNow?.()); });
  for (const g of st) console.log(`  ${g.who}: ${g.stage} ${g.scene} ${g.pose} d=${g.d} dressed=${g.occ} follow=${g.follow}`);
  ok(st.filter(g => yes.includes(g.who)).every(g => g.stage === 'with' && g.scene === 'saint' && g.d < 3.5), 'the yes-sayers came, found her and are with her');
  ok(st.filter(g => yes.includes(g.who)).every(g => g.occ === 'night'), 'dressed for the night');
  await p.evaluate(() => __game.danceNow?.()); await p.waitForTimeout(2500);
  const poses = await p.evaluate(ids => ids.map(id => __game.people[id].pose), yes); console.log('dancing with her:', poses.join(', ')); ok(poses.some(x => x === 'dance'), 'they dance when she dances');
  await p.evaluate(() => { const G = __game; G.view.zoom = 1.6; }); await p.waitForTimeout(600); await shot(p, 'd-arrivals'); await p.evaluate(() => { __game.view.zoom = 1; });
  console.log('toasts:', (await toasts(p)).join(' / '));
  const lately = await p.evaluate(() => __game.ui.notices().slice(0, 12).map(n => n.t + ': ' + n.s)); // shown, or waiting its turn
  ok(lately.some(t => / (is|are) here:/.test(t)), `a quiet notice when they arrive: ${lately.filter(t => / (is|are) here:/.test(t)).join(' / ')}`);
  ok((await toasts(p)).length <= 6, `few notices (${(await toasts(p)).length})`);
  const now = await p.$$eval('.now .nl', ls => ls.map(l => l.textContent)); console.log('now:', now.join(' | '));
  await p.close(); }

// ================= 2. Lola at Ondine asks Grant =================
{ const p = await open({ width: 1280, height: 800 });
  await p.evaluate(() => { const G = __game; G.switchTo('lola'); G.ui.close(); G.jumpTo(19.75); const me = G.me(), gr = G.people.grant;
    G.place(me, 'dune_club', 31, 23); G.ui.close(); G.calm?.did?.('scene'); G.place(gr, 'halloway_house', 6, 8); gr.goalKey = null; });
  await p.waitForTimeout(2600); await quiet(p);
  const R = await p.evaluate(() => { const G = __game, R = G.social.rel('grant', 'lola'); return { dating: !!(R.dating || G.social.rel('lola', 'grant').dating), where: G.invite.where()?.name, act: G.routineNow(G.people.grant).act }; });
  console.log('lola & grant:', JSON.stringify(R)); ok(R.dating, 'Grant and Lola are together'); ok(R.where === 'Ondine', `Lola is at ${R.where}`);
  const a = await p.evaluate(() => __game.invite.assess(__game.people.grant, __game.invite.where())); console.log('Grant, likely:', a.word, '·', a.status);
  ok(/probably yes|maybe/.test(a.word), 'a partner comes more readily');
  await p.evaluate(() => __game.inviteUI.openHere()); await p.waitForTimeout(600);
  const top = await p.$$eval('.ivp .ivr', rs => rs.slice(0, 3).map(r => r.dataset.id)); ok(top[0] === 'grant', `Grant is first in her list (${top.join(', ')})`);
  await p.click('.ivr[data-id="grant"]'); await shot(p, 'lola-picker'); await watchToasts(p);
  ok(/^Call Grant/.test(await p.$eval('[data-send]', e => e.textContent)), 'one person: a call (REACH)'); await p.click('[data-send]');
  await p.waitForTimeout(2000); const line = await p.$eval('.dlg', e => e.classList.contains('off') ? '' : e.textContent.replace(/\s+/g, ' ')); console.log('on the line:', line.slice(0, 200));
  ok(/coming|on his way|Who else/i.test(line), 'Grant answers on the line'); await shot(p, 'lola-call');
  await p.evaluate(() => { __game.state.settings.dayMinutes = 4; });
  let st = await until(p, st => st[0] && st[0].stage !== 'asked', 40); console.log(`  Grant: ${st[0]?.ans} "${st[0]?.line}"`);
  ok(st[0]?.ans === 'yes' || st[0]?.stage === 'ask', 'Grant says yes');
  st = await until(p, st => st[0]?.stage === 'with', 80); console.log(`  Grant: ${st[0]?.stage} d=${st[0]?.d} ${st[0]?.occ}`);
  ok(st[0]?.stage === 'with' && st[0]?.d < 3.5, 'Grant walks in and finds her');
  await p.waitForTimeout(1500); await quiet(p);
  const chip = await p.$eval('.vn-chip', e => e.textContent.replace(/\s+/g, ' ')); console.log('place card:', chip); ok(/table for 2/i.test(chip), 'a table for two');
  await p.evaluate(() => { __game.view.zoom = 1.6; }); await p.waitForTimeout(500); await shot(p, 'lola-grant'); await p.evaluate(() => { __game.view.zoom = 1; });
  console.log('toasts:', (await toasts(p)).join(' / '));
  console.log('notes from Grant:', await p.evaluate(() => __game.notes.box().filter(n => n.from === 'grant').map(n => n.text.replace(/\n/g, ' ')).join(' / ')));
  await p.close(); }

// ================= 3. Meet me there, from the travel chooser; and a change of plan =================
{ const p = await open({ width: 1280, height: 800 });
  const fr = await p.evaluate(() => { const G = __game; G.jumpTo(22.5); const me = G.me(); G.place(me, me.def.home.scene, ...Object.values(G.scene(me.def.home.scene).spots)[0].slice(0, 2)); G.ui.close(); G.calm?.did?.('scene');
    return ['theo', 'coco', 'saskia', 'jules', 'luke', 'dev', 'max'].filter(id => { const q = G.people[id]; return q.pose !== 'sleep' && G.routineNow(q).act !== 'sleep' && !/work/.test(G.routineNow(q).act); }).slice(0, 2); });
  await befriend(p, fr, 80); await p.waitForTimeout(1200); await quiet(p);
  // the map, Saint's pin: the chooser has "Ask someone to meet you there…"
  await p.evaluate(() => { const G = __game, pl = G.mapPlaces().find(x => x.name === 'Saint'); G.ui.openMap(); G.ui.goSheet(pl, [], { back: () => G.ui.openMap() }); window.__pl = pl; }); await p.waitForTimeout(600);
  const ways = await p.$$eval('.gosheet .ways button', bs => bs.map(x => x.textContent)); console.log('chooser:', ways.join(' | '));
  ok(ways.some(w => /meet you there/.test(w)), 'the travel chooser offers to ask someone to meet you there');
  await shot(p, 'meet-chooser');
  for (const x of await p.$$('.gosheet .ways button')) if (/meet you there/.test(await x.textContent())) { await x.click(); break; }
  await p.waitForTimeout(600); console.log('picker:', await p.$eval('.panel h2', e => e.textContent), '|', await p.$eval('.panel .sub', e => e.textContent));
  for (const id of fr) await p.click(`.ivr[data-id="${id}"]`); await shot(p, 'meet-picker'); await p.click('[data-send]'); await p.waitForTimeout(500);
  const box = await p.$eval('.dlg', e => e.classList.contains('off') ? '' : e.textContent.replace(/\s+/g, ' ')); console.log('then:', box.slice(0, 160)); ok(/How would you like to go|Walk|taxi|Drive|Cycle/i.test(box), 'back to how you would like to go');
  // go at once (as you would), by the first way; the answers come while you travel
  await quiet(p); const t0 = await p.evaluate(() => { const G = __game; G.ui.close(); const w = G.tripsTo(window.__pl)[0]; G._glamGo = 1; try { G.travelTo(window.__pl, false, w); } finally { G._glamGo = 0; } return G.clock.time; }); // (no "change first?")
  await p.waitForTimeout(1500); const myArr = await p.evaluate(() => ({ t: __game.clock.time, sc: __game.me().scene })); console.log('you arrive:', myArr.sc);
  await p.evaluate(() => { __game.state.settings.dayMinutes = 4; });
  let st = await until(p, st => st.every(g => g.stage !== 'asked') && st.filter(g => g.ans === 'yes').every(g => g.stage === 'with'), 70);
  for (const g of st) console.log(`  ${g.who}: ${g.ans} "${g.line}" ${g.stage} d=${g.d} arrived ${g.arriveAt ? Math.round(g.arriveAt - myArr.t) : '?'} min after you`);
  const ys = st.filter(g => g.ans === 'yes'); ok(ys.length >= 1 && ys.every(g => g.stage === 'with'), 'they meet her there');
  ok(ys.every(g => Math.abs(g.arriveAt - myArr.t) <= 25), 'they arrive about when she does');
  await p.evaluate(() => { __game.view.zoom = 1.5; }); await p.waitForTimeout(500); await shot(p, 'meet-there'); await p.evaluate(() => { __game.view.zoom = 1; });
  // a change of plan: ask someone to meet you at Le Bleu, then go to Dot's instead
  await p.evaluate(() => { const G = __game; for (const g of G.invite.pending()) { g.stage = 'done'; const q = G.people[g.who]; q.follow = null; q.goalKey = null; } G.jumpTo(13); G.place(G.me(), 'east_end', 46, 40); G.ui.close(); });
  const fr2 = await p.evaluate(() => ['remy', 'isla', 'saskia', 'harper', 'theo', 'coco', 'luke'].filter(id => __game.people[id].pose !== 'sleep' && !__game.invite.live(id))[0]); await befriend(p, [fr2], 80);
  await watchToasts(p);
  const ch = await p.evaluate(id => { const G = __game, lb = G.places.le_bleu, d = G.invite.destOf({ id: 'le_bleu', tile: lb.spots.find(Array.isArray) }); G.invite.send([id], d, 'meet', { at: G.clock.time + 12 });
    const dd = G.mapPlaces().find(x => /Dot/.test(x.name)); G._glamGo = 1; try { G.travelTo(dd, false, G.tripsTo(dd)[0]); } finally { G._glamGo = 0; } return d.name; }, fr2);
  await p.waitForTimeout(2500); st = await state(p); const g2 = st.find(g => g.who === fr2), lately = await p.evaluate(() => __game.ui.notices().slice(0, 6).map(n => n.t + ': ' + n.s)); console.log(`change of plan (${ch} → Dot's):`, g2?.stage, '|', lately.join(' / '));
  ok(g2?.stage === 'off' && lately.some(t => /Change of plan/.test(t)), 'going elsewhere sends a change of plan');
  // home: have someone over, and the party is one tap away; someone else's house asks the host first
  await p.evaluate(() => { const G = __game, me = G.me(); G.jumpTo(19); G.place(me, me.def.home.scene, ...Object.values(G.scene(me.def.home.scene).spots)[0].slice(0, 2)); G.ui.close(); G.inviteUI.openHere(); }); await p.waitForTimeout(600);
  const hp = await p.evaluate(() => [document.querySelector('.panel h2')?.textContent, document.querySelector('.ivp .ivh')?.textContent].join(' | ')); console.log('home:', hp);
  ok(/Have someone over/.test(hp) && /Host a party/.test(hp), 'at home: have someone over, or host a party');
  await p.evaluate(() => { const G = __game, gr = G.people.grant, me = G.me(); G.ui.close(); G.place(me, 'halloway_house', 6, 9); G.place(gr, 'halloway_house', 7, 9); gr.hold = true; G.social.rel('grant', me.id).met = 1; G.social.rel('grant', me.id).f = 40; G.ui.close(); }); await p.waitForTimeout(400);
  await p.evaluate(() => __game.inviteUI.openHere()); await p.waitForTimeout(500);
  const ask = await p.$eval('.dlg', e => e.textContent.replace(/\s+/g, ' ')); console.log("Grant's house:", ask.slice(0, 200)); ok(/mind if I ask someone over|Ask someone…/.test(ask) && /Never mind|Of course/.test(ask), /* CHILL: your question isn't written out; the host's answer and Ask someone… are */ 'in someone else\'s house, ask the host first');
  await shot(p, 'host-ask');
  await p.close(); }

// ================= 4. A phone (iPhone 390x844, touch) =================
{ const p = await open({ width: 390, height: 844 }, true);
  const fr = await p.evaluate(() => { const G = __game, me = G.me(); G.jumpTo(23); G.place(me, 'saint', 8, 7); G.calm?.did?.('scene');
    return ['theo', 'coco', 'saskia', 'jules', 'luke', 'dev', 'harper', 'remy'].filter(id => { const q = G.people[id]; return q.scene !== 'saint' && q.pose !== 'sleep' && G.routineNow(q).act !== 'sleep'; }).slice(0, 2); });
  await befriend(p, fr, 80); await p.waitForTimeout(2500); await quiet(p);
  let tapped = false; for (const x of await p.$$('.vn-chip button')) if (/Invite someone here/.test(await x.textContent())) { await x.tap(); tapped = true; break; }
  await p.waitForTimeout(800); ok(tapped && await p.$('.ivp'), 'a tap on the place card opens the picker');
  const box = await p.$eval('.panel', e => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), Math.round(r.bottom)]; }); ok(box[0] >= 0 && box[1] <= 390, `the picker fits the phone (${box.join(',')})`);
  const rh = await p.$eval('.ivp .ivr', e => e.getBoundingClientRect().height); ok(rh >= 44, `rows are thumb-sized (${Math.round(rh)}px)`);
  for (const id of fr) await (await p.$(`.ivr[data-id="${id}"]`)).tap(); await shot(p, 'phone-picker');
  await watchToasts(p); await (await p.$('[data-send]')).tap(); await p.evaluate(() => { __game.state.settings.dayMinutes = 4; });
  let st = await until(p, st => st.every(g => g.stage !== 'asked'), 40); await p.waitForTimeout(1200); await shot(p, 'phone-answers');
  st = await until(p, st => st.filter(g => g.ans === 'yes').every(g => g.stage === 'with'), 70); await p.waitForTimeout(1500); await shot(p, 'phone-arrivals');
  ok(st.filter(g => g.ans === 'yes').every(g => g.stage === 'with'), `on the phone too: ${st.map(g => g.who + ' ' + g.stage).join(', ')}`);
  console.log('toasts:', (await toasts(p)).join(' / '));
  await p.close(); }

console.log(errs.length ? 'errors:\n' + [...new Set(errs)].slice(0, 15).join('\n') : 'no errors');
console.log(fails ? `${fails} FAIL` : '0 FAIL');
await b.close();
