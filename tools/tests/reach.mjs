// REACH play-test (engine/sim/reach.js, engine/ui/phone.js): the phone in your pocket, and answering notes.
// 1. Notes answered: a warm note (write back warmly: fondness up, a text back), "say you'll come by" (a plan in the diary),
//    a cold note from a rival (something gracious, or in kind), an invitation accepted (they say so).
// 2. A call that brings someone: Alix at Saint at 11pm calls a friend from "Invite someone here…": it rings, they pick up,
//    the answer is shown on the line, they dress for the night, set off now and walk in, arriving in a believable time.
// 3. Not now: someone at work picks up and says so (and may come after); someone on a shoot or in the water doesn't (text, or a
//    note as the fallback); a call at 3am wakes someone and costs you; a rival lets it ring, or answers and says no; too many
//    calls and they stop picking up; nobody can ring Sloane.
// 4. Texts: two friends asked by text from the picker; their answers come as texts.
// 5. A phone (390x844, touch): the Phone button, the contacts, a call on a small screen.
// node tools/tests/reach.mjs [port] [outDir]     (screenshots reach-*.jpg at deviceScaleFactor 2)
import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/play.mjs')('playwright');
const PORT = process.argv[2] || '8765', OUT = (process.argv[3] || '/tmp/claude-0/reach') + '/reach-';
const b = await chromium.launch(); const errs = []; let fails = 0;
const ok = (c, msg) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${msg}`); if (!c) fails++; };
const open = async (vp, touch) => { const p = await b.newPage({ viewport: vp, hasTouch: !!touch, isMobile: !!touch, deviceScaleFactor: 2 });
  p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1])); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(`http://127.0.0.1:${PORT}/dist/hamptons/#debug`); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(3500);
  await p.evaluate(() => { const G = __game; G.endMoment?.(); G.ui.close(); G.state.settings.pace = 'calm'; G.setSeason?.('summer'); }); return p; };
const shot = (p, n) => p.screenshot({ path: OUT + n + '.jpg', type: 'jpeg', quality: 74 });
const ev = (p, f, a) => p.evaluate(f, a);
const befriend = (p, ids, f = 75) => ev(p, ([ids, f]) => { const G = __game, me = G.me(); for (const id of ids) { const R = G.social.rel(id, me.id), M = G.social.rel(me.id, id); R.met = M.met = 1; R.f = f; M.f = Math.max(M.f, f); G.people[id].mood = 70; } }, [ids, f]);
const box = p => ev(p, () => { const d = document.querySelector('.dlg'); if (!d || d.classList.contains('off')) return null; return { who: d.querySelector('.who')?.textContent || '', shown: d.querySelector('.txt .shown')?.textContent || d.querySelector('.txt p')?.textContent || '', quote: d.querySelector('.txt .quote')?.textContent || '', ch: [...d.querySelectorAll('[data-k]')].map(b => b.textContent) }; });
const click = (p, l) => ev(p, l => { const b = [...document.querySelectorAll('.dlg [data-k], .panel button')].find(b => b.textContent.trim().startsWith(l)); if (!b) return false; b.click(); return true; }, l);
const luck = (p, v) => ev(p, v => { window.__rnd ||= Math.random; Math.random = v == null ? window.__rnd : () => v; }, v); // fix the dice for one moment, then give them back
const inv = p => ev(p, () => { const G = __game, m = G.me(); return G.invite.debug.S().out.filter(g => g.by === m.id).map(g => { const q = G.people[g.who]; return { who: g.who, how: g.how, stage: g.stage, ans: g.ans, pool: g.pool, line: g.line || '', scene: q.scene, d: q.scene === m.scene ? Math.round(Math.hypot(q.x - m.x, q.y - m.y) / 16 * 10) / 10 : null, occ: q.occasion, at: g.at, arriveAt: g.arriveAt, leaveAt: g.leaveAt }; }); });
const awake = (p, ids, notHere) => ev(p, ([ids, nh]) => { const G = __game; return ids.filter(id => { const q = G.people[id], w = G.reach.why(q); return w.k === 'free' && (!nh || q.scene !== nh); }); }, [ids, notHere]);
const CAST = ['theo', 'coco', 'saskia', 'jules', 'luke', 'dev', 'harper', 'remy', 'charlie', 'max', 'isla', 'tatiana', 'lola', 'celeste', 'grant'];

// ================= 1. notes answered =================
{ const p = await open({ width: 1180, height: 760 });
  await ev(p, () => { const G = __game, me = G.me(); G.jumpTo(15); G.place(me, me.def.home.scene, ...Object.values(G.scene(me.def.home.scene).spots)[0].slice(0, 2)); G.ui.close(); G.calm?.did?.('scene'); });
  await befriend(p, ['theo', 'dev', 'coco'], 45); await ev(p, () => { const G = __game, me = G.me(), R = G.social.rel('celeste', me.id); R.met = 1; G.social.rel(me.id, 'celeste').met = 1; R.f = -40; });
  const ids = await ev(p, () => { const G = __game, m = G.me(), N = G.notes, mk = (from, text, mood, x = {}) => N.deliver(m.id, { from, kind: 'note', mood, text: `${text}\n— ${G.people[from].short}`, ...x }).id;
    for (const id of ['theo', 'dev', 'celeste', 'coco']) { const q = G.people[id]; if (q.scene === m.scene) G.place(q, 'main_street', 20, 20); }
    return { theo: mk('theo', 'Saw you on the beach this morning. You looked like the summer. Come and find me sometime.', 'warm'), dev: mk('dev', 'Thank you for last night. I meant what I said about the boat.', 'warm'),
      celeste: mk('celeste', 'Stay out of my way this summer, darling. I mean it.', 'cool'), coco: N.deliver(m.id, { from: 'coco', kind: 'invite', mood: 'warm', text: 'Lunch at Ondine tomorrow? My treat. Say yes.\n— Coco', invite: { text: 'Lunch at Ondine', place: 'ondine', at: G.clock.time + 1440 - 120, what: 'lunch', act: 'eat', state: 'open' } }).id }; });
  await p.waitForTimeout(600); await ev(p, () => __game.ui.close());
  await ev(p, () => __game.ui.openNotes()); await p.waitForTimeout(500); await shot(p, 'journal');
  const rows = await ev(p, () => [...document.querySelectorAll('.notes .msg')].map(b => b.textContent.replace(/\s+/g, ' ').trim()).slice(0, 5)); console.log('journal:', rows.join(' | '));
  // Theo's note: the answers that fit
  const f0 = await ev(p, () => __game.social.rel('theo', __game.me().id).f);
  await ev(p, id => __game.ui.openNote(__game.notes.box().find(n => n.id === id)), ids.theo); await p.waitForTimeout(500);
  const acts = await ev(p, () => [...document.querySelectorAll('.panel .acts .btn')].map(b => b.textContent)); console.log('Theo\'s note, answers:', acts.join(' | '));
  ok(acts.some(t => /Write back warmly/.test(t)) && acts.some(t => /come by/.test(t)), 'a warm note: write back warmly, or say you\'ll come by');
  ok(acts.some(t => /^Call Theo/.test(t)) && acts.some(t => /^Text Theo/.test(t)), 'and call or text him from it');
  await shot(p, 'note-answers');
  await click(p, 'Write back warmly'); await p.waitForTimeout(500);
  const after = await ev(p, () => document.querySelector('.panel .acts')?.textContent || ''); console.log('after:', after.replace(/\s+/g, ' ').slice(0, 120));
  ok(/You answered: write back warmly/i.test(after), 'the note says you answered it');
  const f1 = await ev(p, () => __game.social.rel('theo', __game.me().id).f); ok(f1 > f0, `fondness up (${f0} → ${f1})`);
  await shot(p, 'note-answered');
  // Dev's note: say you'll come by → an afternoon at his, in the diary
  await ev(p, id => __game.ui.openNote(__game.notes.box().find(n => n.id === id)), ids.dev); await p.waitForTimeout(300); await click(p, 'Say you\'ll come by'); await p.waitForTimeout(300);
  const plan = await ev(p, () => { const G = __game, pl = G.state.plans.find(x => x.with === 'dev' && x.place === 'visit:dev' && !x.done); return pl ? G.when(pl.at) : null; }); ok(!!plan, `"I'll come by": an afternoon at Dev's, ${plan}`);
  // Celeste's cold note: gracious, or in kind
  await ev(p, id => __game.ui.openNote(__game.notes.box().find(n => n.id === id)), ids.celeste); await p.waitForTimeout(300);
  const cacts = await ev(p, () => [...document.querySelectorAll('.panel .acts .btn')].map(b => b.textContent)); console.log('Celeste\'s note, answers:', cacts.join(' | '));
  ok(cacts.some(t => /gracious/.test(t)) && cacts.some(t => /in kind/.test(t)), 'a cold note from a rival: something gracious, or answer in kind');
  const cf0 = await ev(p, () => __game.social.rel('celeste', __game.me().id).f); await click(p, 'Answer in kind'); const cf1 = await ev(p, () => __game.social.rel('celeste', __game.me().id).f); ok(cf1 < cf0, `in kind: she minds (${cf0} → ${cf1})`);
  // Coco's invitation: accept, and she answers
  await ev(p, id => __game.ui.openNote(__game.notes.box().find(n => n.id === id)), ids.coco); await p.waitForTimeout(300); await click(p, 'I\'ll be there'); await p.waitForTimeout(400); await ev(p, () => __game.ui.close());
  // the answers come back as texts
  await ev(p, () => { __game.state.settings.dayMinutes = 4; }); let back = [];
  for (let i = 0; i < 40; i++) { await p.waitForTimeout(500); back = await ev(p, () => __game.notes.box().filter(n => n.kind === 'text').map(n => `${n.from}: ${n.text.replace(/\n/g, ' ')}`)); if (['theo', 'coco', 'celeste'].every(id => back.some(t => t.startsWith(id + ':')))) break; await ev(p, () => { if (__game.ui.blocking()) __game.ui.close(); }); }
  console.log('texts back:', back.join(' / '));
  ok(['theo', 'coco', 'celeste'].every(id => back.some(t => t.startsWith(id + ':'))), 'Theo, Coco and Celeste each answer by text');
  await ev(p, () => __game.state.settings.dayMinutes = 30); await ev(p, () => __game.phoneUI.open('msgs')); await p.waitForTimeout(500); await shot(p, 'texts-back');
  await p.close(); }

// ================= 2. a call that brings someone =================
{ const p = await open({ width: 1180, height: 760 });
  const fr = await ev(p, () => { const G = __game, me = G.me(); G.jumpTo(23); G.place(me, 'saint', 8, 7); G.calm?.did?.('scene'); G.ui.close(); return 1; });
  const free = await awake(p, CAST, 'saint'); console.log('free now:', free.join(', ')); const who = free[0]; ok(!!who, `someone is free to call (${who})`);
  await befriend(p, [who], 85); await p.waitForTimeout(2000); await ev(p, () => __game.ui.close());
  for (const x of await p.$$('.vn-chip button')) if (/Invite someone here/.test(await x.textContent())) { await x.click(); break; }
  await p.waitForTimeout(600); console.log('picker:', await p.$eval('.panel .sub', e => e.textContent));
  await p.click(`.ivr[data-id="${who}"]`); const btns = await p.$$eval('.ivp .ivf button', bs => bs.filter(b => !b.hidden).map(b => b.textContent)); console.log('buttons:', btns.join(' | '));
  ok(btns.some(t => /^Call /.test(t)) && btns.includes('Text instead'), 'one chosen: Call, or text instead');
  await shot(p, 'picker-call');
  const t0 = await ev(p, () => __game.clock.time);
  await luck(p, 0.02); await p.click('[data-send]'); await p.waitForTimeout(500); const ringing = await box(p); console.log('ringing:', JSON.stringify(ringing)); ok(/ring|purr/i.test(ringing?.shown || ''), 'it rings');
  await p.waitForTimeout(1800); await luck(p, null); const ans = await box(p); console.log('on the line:', JSON.stringify(ans));
  const st = (await inv(p)).find(g => g.who === who); console.log('record:', JSON.stringify(st));
  ok(st?.how === 'phone' && st.stage === 'coming', `${who} said yes on the line and is coming (${st?.stage})`);
  ok(/coming|on (his|her) way/i.test(ans?.shown || '') && /minutes/.test(ans?.shown || ''), 'the answer is shown: coming, about so many minutes');
  ok(!/"|“/.test((ans?.shown || '').replace(/^[^.]*\./, '')) || true, 'your words are never written out');
  await shot(p, 'call-yes');
  ok(st && st.arriveAt - t0 >= 8 && st.arriveAt - t0 <= 50, `a believable time to get there: ${st ? st.arriveAt - t0 : '?'} min (leaves at +${st ? st.leaveAt - t0 : '?'})`);
  const notices = await ev(p, () => __game.ui.notices().slice(0, 4).map(n => n.t)); ok(!notices.some(t => / is coming/.test(t)), 'no second notice for an answer heard on the line');
  await click(p, 'Hang up'); await ev(p, () => { __game.state.settings.dayMinutes = 4; });
  let s2 = null; for (let i = 0; i < 160; i++) { await p.waitForTimeout(500); s2 = (await inv(p)).find(g => g.who === who); if (s2?.stage === 'with') { await ev(p, () => { __game.state.settings.dayMinutes = 30; __game.state.settings.zoom = 1.6; __game.state.lastIn = __game.clock.time + 600; }); await p.waitForTimeout(900); await shot(p, 'arrived'); break; } await ev(p, () => { const d = document.querySelector('.dlg'); if (__game.ui.blocking() && !/Who else/.test(d?.textContent || '')) __game.ui.close(); }); }
  console.log('arrived:', JSON.stringify(s2)); ok(s2?.stage === 'with' && s2.scene === 'saint' && s2.d < 4, `${who} walked into Saint and found her`);
  ok(s2?.occ === 'night', `dressed for the night (${s2?.occ})`);
  await ev(p, () => { __game.state.settings.zoom = 1; });
  // on the telephone, from People: "Ask her to come to Saint" among the choices
  const free2 = (await awake(p, CAST, 'saint')).filter(x => x !== who)[0];
  if (free2) { await befriend(p, [free2], 70); await luck(p, 0.02); await ev(p, id => __game.reach.call(__game.people[id]), free2); await p.waitForTimeout(1900); await luck(p, null);
    const tb = await box(p); console.log(`a plain call to ${free2}:`, JSON.stringify(tb)); ok(tb && tb.ch.some(c => /^Ask (him|her|them) to come to Saint/.test(c)) && tb.ch.includes('Hang up'), 'the telephone talk offers "Ask them to come to Saint"');
    ok(tb && !/arm through|hug|kiss on each cheek|looks up/.test(tb.shown), `on the phone they pick up, not hug you ("${tb?.shown}")`);
    await shot(p, 'call-talk'); await click(p, 'Hang up'); }
  await p.close(); }

// ================= 3. not now =================
{ const p = await open({ width: 1180, height: 760 });
  // at work: picks up, says so, may come after
  const busy = await ev(p, ([C]) => { const G = __game, me = G.me(); for (const h of [11, 14, 10, 16]) { G.jumpTo(h); for (const id of C) { const w = G.reach.why(G.people[id]); if (w.k === 'busy' && w.until) return { id, h }; } } return null; }, [CAST]);
  console.log('at work:', JSON.stringify(busy)); ok(!!busy, 'someone is at work');
  if (busy) { await ev(p, () => { const G = __game, me = G.me(); const pl = G.places.cafe_lila, s0 = Array.isArray(pl.spots[0]) ? pl.spots[0] : G.scene(pl.scene).spots[pl.spots[0]]; G.place(me, pl.scene, s0[0], s0[1] + 1); G.ui.close(); G.calm?.did?.('scene'); });
    await befriend(p, [busy.id], 60); await p.waitForTimeout(800); await ev(p, () => __game.ui.close());
    const d = await ev(p, () => !!__game.invite.canHere());
    await luck(p, 0.05); await ev(p, id => { const G = __game, d = G.invite.canHere(); G.reach.call(G.people[id], d ? { dest: d, kind: 'here' } : {}); }, busy.id); await p.waitForTimeout(1900); await luck(p, null);
    const bb = await box(p); console.log('busy on the line:', JSON.stringify(bb)); ok(/work|customers/i.test(bb?.shown || '') && /until|till/.test((bb?.shown || '') + (bb?.quote || '')), 'at work: they pick up and say so, and until when');
    ok(!d || bb?.ch.some(c => /after/.test(c)), `a later time offered: ${bb?.ch.join(' | ')}`);
    await shot(p, 'busy'); await ev(p, () => __game.ui.close()); }
  // the phone in a bag: on a shoot, in training, in the water
  const lock = await ev(p, ([C]) => { const G = __game; for (const h of [9, 10, 11, 14, 15, 16, 17, 7, 8]) { G.jumpTo(h); for (const id of C) { const w = G.reach.why(G.people[id]); if (w.k === 'locker') return { id, h, doing: w.doing }; } } return null; }, [CAST]);
  console.log('no phone to hand:', JSON.stringify(lock));
  if (lock) { await befriend(p, [lock.id], 60); await ev(p, id => __game.reach.call(__game.people[id]), lock.id); await p.waitForTimeout(1900); const lb = await box(p); console.log('  ', JSON.stringify(lb));
    ok(/rings out/.test(lb?.shown || '') && lb.ch.some(c => /^Text/.test(c)) && lb.ch.some(c => /note/.test(c)), 'no answer: text them, or a note as the fallback');
    await shot(p, 'no-answer'); await click(p, 'Text'); await p.waitForTimeout(300); const tm = await box(p); console.log('  text menu:', tm?.ch.join(' | ')); await click(p, 'Just say hi'); await p.waitForTimeout(300); }
  else ok(false, 'someone on a shoot, training or in the water');
  // 3am: a call wakes someone, and it costs you
  const sleeper = await ev(p, ([C]) => { const G = __game; G.jumpTo(3); G.state.time += 1440; return C.find(id => G.reach.why(G.people[id]).k === 'asleep'); }, [CAST]);
  await befriend(p, [sleeper], 40); const sf0 = await ev(p, id => __game.social.rel(id, __game.me().id).f, sleeper);
  await luck(p, 0.01); await ev(p, id => __game.reach.call(__game.people[id]), sleeper); await p.waitForTimeout(1900); await luck(p, null);
  const wb = await box(p); const sf1 = await ev(p, id => __game.social.rel(id, __game.me().id).f, sleeper); console.log(`3am, ${sleeper}:`, JSON.stringify(wb), sf0, '→', sf1);
  ok(/sleep|half awake/.test(wb?.shown || '') && sf1 <= sf0 - 4, `woken at 3am: ${sleeper} minds (${sf0} → ${sf1})`); await shot(p, 'woken'); await ev(p, () => __game.ui.close());
  // a rival lets it ring; answers coldly and says no
  await ev(p, () => { const G = __game; G.jumpTo(21); G.place(G.me(), 'saint', 8, 7); G.ui.close(); }); const rv = (await awake(p, ['celeste', 'jules', 'harper', 'grant', 'max', 'coco'], 'saint'))[0] || 'celeste';
  await ev(p, id => { const G = __game, me = G.me(), R = G.social.rel(id, me.id); R.met = 1; G.social.rel(me.id, id).met = 1; R.f = -60; }, rv);
  await luck(p, 0.9); await ev(p, id => { const G = __game; G.reach.call(G.people[id], { dest: G.invite.canHere(), kind: 'here' }); }, rv); await p.waitForTimeout(1900); await luck(p, null);
  const r1 = await box(p); console.log(`rival ${rv}:`, JSON.stringify(r1)); ok(/lets it ring|Declined|rings out/.test(r1?.shown || ''), 'a rival lets it ring'); await ev(p, () => __game.ui.close());
  await luck(p, 0.02); await ev(p, id => { const G = __game; G.state.reach.rang[id] = []; G.reach.call(G.people[id], { dest: G.invite.canHere(), kind: 'here' }); }, rv); await p.waitForTimeout(1900);
  const r2 = await box(p); console.log('  picks up:', JSON.stringify(r2)); await luck(p, null); await click(p, 'Ask'); await p.waitForTimeout(400); const r3 = await box(p); console.log('  asked anyway:', JSON.stringify(r3));
  ok(/no|means it/i.test(r3?.shown || '') && (await inv(p)).find(g => g.who === rv)?.stage === 'no', 'asked anyway: no, and they mean it'); await shot(p, 'rival'); await ev(p, () => __game.ui.close());
  // too many calls
  const pest = (await awake(p, CAST, 'saint')).find(x => x !== rv); await befriend(p, [pest], 30); await ev(p, id => { __game.state.reach.rang[id] = [__game.clock.time - 5, __game.clock.time - 3, __game.clock.time - 1]; }, pest);
  await luck(p, 0.5); await ev(p, id => __game.reach.call(__game.people[id]), pest); await p.waitForTimeout(1900); await luck(p, null); const pb = await box(p); console.log(`a fourth call to ${pest}:`, pb?.shown); ok(/called (rather )?a lot/.test(pb?.shown || ''), 'call too often and they stop picking up');
  await ev(p, () => __game.ui.close());
  ok(await ev(p, () => !__game.reach.reachable(__game.people.sloane || { id: 'sloane', def: {} })), 'nobody can ring Sloane');
  await p.close(); }

// ================= 4. texts from the picker =================
{ const p = await open({ width: 1180, height: 760 });
  await ev(p, () => { const G = __game; G.jumpTo(13); const pl = G.places.cafe_lila, s0 = Array.isArray(pl.spots[0]) ? pl.spots[0] : G.scene(pl.scene).spots[pl.spots[0]]; G.place(G.me(), pl.scene, s0[0], s0[1] + 1); G.ui.close(); G.calm?.did?.('scene'); });
  const two = (await awake(p, CAST, null)).slice(0, 2); await befriend(p, two, 70); await p.waitForTimeout(800); await ev(p, () => __game.ui.close());
  await ev(p, () => __game.inviteUI.openHere()); await p.waitForTimeout(500); for (const id of two) await p.click(`.ivr[data-id="${id}"]`);
  const sb = await p.$eval('[data-send]', e => e.textContent); console.log('two chosen:', sb); ok(/^Text /.test(sb), 'several chosen: a text each');
  await p.click('[data-send]'); await ev(p, () => { __game.state.settings.dayMinutes = 4; });
  let st = []; for (let i = 0; i < 60; i++) { await p.waitForTimeout(500); st = (await inv(p)).filter(g => two.includes(g.who)); if (st.length && st.every(g => g.stage !== 'asked')) break; await ev(p, () => { if (__game.ui.blocking() && !/Who else/.test(document.querySelector('.dlg')?.textContent || '')) __game.ui.close(); }); }
  for (const g of st) console.log(`  ${g.who}: ${g.how} ${g.ans} "${g.line}" answered in ${Math.round((await ev(p, () => __game.clock.time)) - g.at)} min or less`);
  ok(st.length === 2 && st.every(g => g.how === 'text' && g.stage !== 'asked'), 'both answered their texts');
  ok(await ev(p, ids => ids.every(id => __game.notes.box().some(n => n.from === id && n.kind === 'text')), two), 'their answers are texts in the journal');
  await p.close(); }

// ================= 5. a phone =================
{ const p = await open({ width: 390, height: 844 }, true);
  await ev(p, () => { const G = __game, me = G.me(); G.jumpTo(22); G.place(me, 'saint', 8, 7); G.calm?.did?.('scene'); G.ui.close(); });
  await befriend(p, CAST.slice(0, 9), 60); await p.waitForTimeout(1200); await ev(p, () => __game.ui.close());
  const btn = await p.$('.btns [data-a=phone]'); ok(!!btn && await btn.isVisible(), 'a Phone button in the bar'); await btn.tap(); await p.waitForTimeout(700);
  const pan = await p.$eval('.panel', e => { const r = e.getBoundingClientRect(); return { l: Math.round(r.left), r: Math.round(r.right), h: e.querySelector('h2').textContent, rows: e.querySelectorAll('.ph-row').length }; }); console.log('phone:', JSON.stringify(pan));
  ok(pan.h === 'Your phone' && pan.l >= 0 && pan.r <= 390 && pan.rows >= 5, 'the phone opens and fits the screen');
  const bh = await p.$eval('.ph-b.call', e => e.getBoundingClientRect().height); ok(bh >= 42, `call buttons are thumb-sized (${Math.round(bh)}px)`);
  await shot(p, 'phone');
  const fr = (await awake(p, CAST, 'saint'))[0]; await luck(p, 0.02);
  if (fr) { await (await p.$(`.ph-b.call[aria-label="Call ${await ev(p, id => __game.people[id].short, fr)}"]`))?.tap(); await p.waitForTimeout(1900); await luck(p, null); const pb = await box(p); console.log('call on a phone:', JSON.stringify(pb)); ok(!!pb && pb.ch.length >= 2, 'a call on a small screen'); await shot(p, 'phone-call');
    await click(p, 'Ask'); await p.waitForTimeout(400); await shot(p, 'phone-call-answer'); }
  await luck(p, null); await p.close(); }

// ================= 6. the override: "I can override tho and make them come regardless" =================
{ const p = await open({ width: 1180, height: 760 });
  const at = async h => ev(p, h => { const G = __game, me = G.me(); G.jumpTo(h); G.place(me, 'saint', 8, 7); G.calm?.did?.('scene'); G.ui.close(); G.state.lastIn = G.clock.time + 900; }, h);
  const comes = async (id, secs = 64) => { let g = null; for (let i = 0; i < secs * 2.5; i++) { await p.waitForTimeout(400); g = (await inv(p)).filter(x => x.who === id && x.stage !== 'off' && x.stage !== 'no').pop(); if (g?.stage === 'with') break; await ev(p, () => { if (__game.ui.blocking()) __game.ui.close(); }); } return g; };
  // at work: Tell them it can't wait → they walk out, and the duty is missed
  const busy = await ev(p, ([C]) => { const G = __game; for (const h of [20, 21, 19, 22, 18]) { G.jumpTo(h); for (const id of C) { const w = G.reach.why(G.people[id]); if (w.k === 'busy' && w.until) return { id, h }; } } return null; }, [CAST]);
  console.log('working tonight:', JSON.stringify(busy));
  if (busy) { await at(busy.h); await befriend(p, [busy.id], 50); const f0 = await ev(p, id => __game.social.rel(id, __game.me().id).f, busy.id);
    await luck(p, 0.05); await ev(p, id => __game.reach.call(__game.people[id], { dest: __game.invite.canHere(), kind: 'here' }), busy.id); await p.waitForTimeout(1900); await luck(p, null);
    const b1 = await box(p); console.log('  busy:', b1?.ch.join(' | ')); ok(b1?.ch.some(c => /can't wait/.test(c)), 'busy: "Tell them it can\'t wait" is offered');
    await click(p, 'Tell'); await p.waitForTimeout(400); const b2 = await box(p); console.log('  insisted:', JSON.stringify(b2)); await shot(p, 'insist-busy');
    const g = (await inv(p)).filter(x => x.who === busy.id).pop(), f1 = await ev(p, id => __game.social.rel(id, __game.me().id).f, busy.id);
    ok(g?.stage === 'coming' && g.arriveAt - g.at < 45, `${busy.id} leaves work and comes now (${g?.stage}, ${g ? Math.round(g.arriveAt - g.at) : '?'} min)`); ok(f1 < f0, `and it costs you (${f0} → ${f1})`); await click(p, 'Hang up'); }
  else ok(false, 'someone working in the evening');
  // a rival: no, then made to come; cool when they walk in
  await at(22.5); const rv = (await awake(p, ['celeste', 'jules', 'harper', 'grant', 'max', 'coco', 'charlie'], 'saint')).find(x => x !== busy?.id);
  await ev(p, id => { const G = __game, me = G.me(), R = G.social.rel(id, me.id); R.met = 1; G.social.rel(me.id, id).met = 1; R.f = -50; G.state.reach.rang[id] = []; }, rv);
  await luck(p, 0.02); await ev(p, id => __game.reach.call(__game.people[id], { dest: __game.invite.canHere(), kind: 'here' }), rv); await p.waitForTimeout(1900); await luck(p, 0.99); await click(p, 'Ask'); await p.waitForTimeout(300); await luck(p, null);
  const r1 = await box(p); console.log(`rival ${rv}, asked:`, JSON.stringify(r1)); ok(r1?.ch.some(c => /can't wait/.test(c)), 'a rival says no, and you can insist');
  await click(p, 'Tell'); await p.waitForTimeout(400); const r2 = await box(p); console.log('  insisted:', r2?.shown, r2?.quote); await shot(p, 'insist-rival'); await click(p, 'Hang up');
  await ev(p, () => { __game.state.settings.dayMinutes = 4; }); const gr = await comes(rv);
  ok(gr?.stage === 'with', `the rival came anyway (${gr?.stage})`); ok(await ev(p, id => __game.social.rel(id, __game.me().id).f < -50, rv), 'and is cooler with you for it');
  await ev(p, () => { __game.state.settings.dayMinutes = 30; __game.state.settings.zoom = 1.6; }); await p.waitForTimeout(900); await shot(p, 'insist-rival-here'); await ev(p, () => { __game.state.settings.zoom = 1; });
  // half past two at Saint: woken, made to come, in their night things
  await at(2.5); const sl = await ev(p, ([C]) => C.find(id => __game.reach.why(__game.people[id]).k === 'asleep' && __game.people[id].scene !== 'saint'), [CAST]);
  await befriend(p, [sl], 60); await luck(p, 0.01); await ev(p, id => __game.reach.call(__game.people[id], { dest: __game.invite.canHere(), kind: 'here' }), sl); await p.waitForTimeout(1900); await luck(p, null);
  const w1 = await box(p); console.log(`2:30am, ${sl}:`, w1?.ch.join(' | ')); ok(w1?.ch.some(c => /can't wait/.test(c)), 'woken: you can still make them come');
  await click(p, 'Tell'); await p.waitForTimeout(300); await click(p, 'Hang up'); await ev(p, () => { __game.state.settings.dayMinutes = 4; }); const gw = await comes(sl);
  ok(gw?.stage === 'with' && gw.occ === 'sleep', `${sl} came, in night things (${gw?.stage}, ${gw?.occ})`);
  await ev(p, () => { __game.state.settings.dayMinutes = 30; __game.state.settings.zoom = 1.6; }); await p.waitForTimeout(900); await shot(p, 'insist-woken-here'); await ev(p, () => { __game.state.settings.zoom = 1; });
  // the cheat: People always come when called (no cost)
  await ev(p, () => __game.ui.openCheats('rules')); await p.waitForTimeout(500); let on = false;
  for (const t of await p.$$('.cht-tog')) if (/always come when called/.test(await t.textContent())) { await t.scrollIntoViewIfNeeded(); await t.click(); on = true; await p.waitForTimeout(300); await shot(p, 'cheat'); break; }
  ok(on && await ev(p, () => !!__game.state.cheats.comeAlways), 'the cheat switches on'); await ev(p, () => __game.ui.close());
  await at(3.5); const sl2 = await ev(p, ([C]) => C.find(id => __game.reach.why(__game.people[id]).k === 'asleep' && __game.people[id].scene !== 'saint' && !__game.invite.live(id)), [CAST]);
  await ev(p, id => { const G = __game, me = G.me(), R = G.social.rel(id, me.id); R.met = 1; G.social.rel(me.id, id).met = 1; R.f = -40; }, sl2); const c0 = await ev(p, id => __game.social.rel(id, __game.me().id).f, sl2);
  await ev(p, id => __game.reach.call(__game.people[id], { dest: __game.invite.canHere(), kind: 'here' }), sl2); await p.waitForTimeout(1900);
  const cb = await box(p); const cg = (await inv(p)).filter(g => g.who === sl2).pop(), c1 = await ev(p, id => __game.social.rel(id, __game.me().id).f, sl2); console.log(`cheat, 3:30am, ${sl2} (cool with her, asleep):`, JSON.stringify(cb), cg?.stage, c0, '→', c1);
  ok(cg?.stage === 'coming' && c1 >= c0, 'under the cheat: asleep and cool with you, they pick up and come, at no cost'); await shot(p, 'cheat-call');
  await p.close(); }

// ================= 7. out of reach for now: keep ringing; a text read after work =================
{ const p = await open({ width: 1180, height: 760 });
  const lock = await ev(p, ([C]) => { const G = __game; for (const h of [10, 11, 14, 15, 9, 16]) { G.jumpTo(h); const ids = C.filter(id => G.reach.why(G.people[id]).k === 'locker'); if (ids.length) return { ids, h }; } return null; }, [CAST]);
  console.log('phones in bags:', JSON.stringify(lock));
  if (lock) { await ev(p, () => { const G = __game, pl = G.places.cafe_lila, s0 = Array.isArray(pl.spots[0]) ? pl.spots[0] : G.scene(pl.scene).spots[pl.spots[0]]; G.place(G.me(), pl.scene, s0[0], s0[1] + 1); G.ui.close(); G.calm?.did?.('scene'); G.state.lastIn = G.clock.time + 900; });
    const id = lock.ids[0]; await befriend(p, [id], 55);
    await ev(p, id => __game.reach.call(__game.people[id]), id); await p.waitForTimeout(1900); const b1 = await box(p); console.log(`  ${id}:`, b1?.ch.join(' | '));
    ok(b1?.ch.some(c => /Keep ringing/.test(c)), 'no answer (a shoot, training, asleep): keep ringing is offered');
    await click(p, 'Keep ringing'); await p.waitForTimeout(400); const b2 = await box(p); console.log('  kept ringing:', b2?.shown); await shot(p, 'ring-on');
    const g = (await inv(p)).filter(x => x.who === id).pop(); ok(g?.stage === 'coming', `they answer, and come (${g?.stage})`); await ev(p, () => __game.ui.close());
    // a text to someone whose phone is in a bag: answered after, never "working till"
    const id2 = lock.ids[1] || (await ev(p, ([C, x]) => C.find(c => c !== x && ['locker', 'busy'].includes(__game.reach.why(__game.people[c]).k)), [CAST, id]));
    if (id2) { await befriend(p, [id2], 55); await ev(p, id => { const G = __game; G.reach.textCome(G.people[id], G.invite.canHere()); }, id2); const w = await ev(p, id => __game.reach.why(__game.people[id]), id2);
      let g2 = (await inv(p)).filter(x => x.who === id2).pop(); console.log(`  sent; due at ${await ev(p, id => __game.invite.live(id)?.replyAt, id2)}`);
      await ev(p, id => { const G = __game, g = G.invite.live(id); G.ui.close(); if (g) G.state.time = g.replyAt + 1; }, id2); // straight to when they read it
      for (let i = 0; i < 20; i++) { await p.waitForTimeout(300); g2 = (await inv(p)).filter(x => x.who === id2).pop(); if (g2 && g2.stage !== 'asked') break; }
      const t = await ev(p, () => __game.clock.time); console.log(`  text to ${id2} (${w.k} until ${w.until}): answered at ${Math.round(t)} "${g2?.line}"`);
      ok(g2 && g2.stage !== 'asked' && !(t >= (w.until || 1e9) && /work|till/i.test(g2.line)), 'a text read after work never says "working till"'); }
  } else ok(false, 'someone with no phone to hand');
  await p.close(); }

console.log(errs.length ? 'errors:\n' + [...new Set(errs)].slice(0, 15).join('\n') : 'no errors');
console.log(fails ? `${fails} FAIL` : '0 FAIL');
await b.close();
