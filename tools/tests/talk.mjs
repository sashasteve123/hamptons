// Talk play-test (TALK, engine/sim/converse.js): the shorter talk menu with six people in different moments (the few that
// fit first, then More… in groups), that it stays put while you look, that the keys 1-9 pick what you see, and conversations
// that branch: their question, your tone, their answer, where it turns, and your words coming back days later.
// PORT=8765 OUT=dir node tools/tests/talk.mjs   (screenshots talk-*.png)
import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/')('playwright');
const PORT = process.env.PORT || 8765, S = (process.env.OUT || '/tmp/claude-0/-home-user/6baf35b6-edd4-5081-b216-fd84a6495f4c/scratchpad/talk') + '/talk-';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto(`http://127.0.0.1:${PORT}/dist/hamptons/#debug`); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(3000);
const MODE = process.env.TALK || 'shown'; // CHILL: TALK=spoken for every word, as before
await p.evaluate(m => { const G = __game; G.endMoment?.(); G.ui.close(); G.setSeason?.('summer'); G.state.settings.talk = m; }, MODE);
let fails = 0; const bad = m => { fails++; console.log('  FAIL', m); };
const ev = (f, a) => p.evaluate(f, a), wait = ms => p.waitForTimeout(ms);
// the box as it stands: who, the words, the choices you can see (and the ones under More…)
const box = () => ev(() => { const d = document.querySelector('.dlg'); if (!d || d.classList.contains('off')) return null; const vis = b => !!b.offsetParent;
  return { who: d.querySelector('.who')?.textContent || '', text: d.querySelector('.txt p')?.textContent || '', more: !!d.querySelector('.more'),
    top: [...d.querySelectorAll('.choices [data-k]')].map(b => b.textContent), rest: [...d.querySelectorAll('.rest .grp')].map(g => (g.querySelector('small')?.textContent || '·') + ': ' + [...g.querySelectorAll('button')].map(b => b.textContent).join(' | ')),
    tones: [...d.querySelectorAll('.choices .tone')].map(t => t.textContent), visible: [...d.querySelectorAll('[data-k]')].filter(vis).length }; });
async function read() { const out = []; for (let k = 0; k < 10; k++) { const t = await box(); if (!t) break; out.push(t); if (!t.more) break; await ev(() => document.querySelector('.dlg .more').click()); await wait(120); } return out; }
const click = label => ev(l => { const b = [...document.querySelectorAll('.dlg [data-k]')].find(b => b.textContent === l || b.textContent.startsWith(l) || b.textContent.endsWith(l)); if (!b) return false; b.click(); return true; }, label);
// you beside someone at a place and hour (or where you are), feelings as given, then the talk
async function talkTo(id, o = {}) { cur = id;
  await ev(([id, o]) => { const G = __game, me = G.me(), n = G.people[id]; G.ui.close(); G.state.callWith = null;
    if (o.hour != null) G.jumpTo(o.hour);
    if (o.place) { const pl = G.places[o.place], sc = G.scene(pl.scene), s0 = pl.spots?.[0], t = Array.isArray(s0) ? s0 : sc.spots?.[s0]; G.place(me, pl.scene, t[0], t[1] + 1); }
    n.scene = me.scene; n.x = me.x + 20; n.y = me.y; n.pose = 'stand'; n.follow = null; n.drunk = o.drunk || 0; n.mood = o.mood ?? 70; n.goal = { ...(n.goal || {}), place: o.place || n.goal?.place };
    const R = G.social.rel(id, me.id), M = G.social.rel(me.id, id); if (o.f != null) { R.f = o.f; M.f = o.f; } if (o.r != null) { R.r = o.r; M.r = o.r; } R.met = M.met = 1;
    if (o.dating) { R.dating = M.dating = 1; } if (o.sad) G.moods.feel(id, 'sad', 6, 1); if (o.reset) { delete (G.state.converse || {}).top?.[id]; }
    G.social.talk(n); }, [id, o]);
  await wait(300); const said = await read(); return said;
}
// the main menu: as the greeting left it, or (when the town or a dilemma spoke first) opened again as Back does
let cur = null; const isMain = t => t?.top?.includes('Goodbye') && t.top.includes('Chat') || t?.top?.some(x => /^More…/.test(x));
const mainMenu = async () => { let t = await box(); for (let i = 0; i < 4 && !isMain(t); i++) { // (arriving can close a box a moment later: try again)
  await ev(id => { const G = __game, n = G.people[id]; G.ui.converse(n, G.social.moodOf(n, G.me()), [n.name + ' · ' + G.social.header(n, G.me())], G.social.menu(n)); }, cur); await wait(400); t = await box(); } return t; };
const show = (label, t) => console.log(`  ${label}\n    first: ${t?.top?.join(' | ')}\n    more:  ${(t?.rest || []).join('  /  ')}`);

console.log('== THE MENU, SIX PEOPLE, SIX MOMENTS ==');
// 1. Celeste at the Hart house in the afternoon, an old friend
let said = await talkTo('celeste', { hour: 15, f: 60, r: 0, reset: 1 }); let t = await mainMenu(); show('Celeste, home, 3 pm, friends', t);
if (!t?.top?.includes('Chat')) bad('Chat not first'); if (!t?.top?.some(x => /^More…/.test(x))) bad('no More…');
if ((t?.top?.length || 0) > 6) bad('too many first: ' + t.top.length);
await p.screenshot({ path: S + 'menu-celeste.png' });
await click('More…'); await wait(250); await p.screenshot({ path: S + 'menu-celeste-more.png' });
const all = (t.top || []).concat(...(t.rest || []).map(g => g.split(': ')[1].split(' | ')));
for (const need of ['Ask about their life', 'Compliment them', 'Gossip…', 'Make a plan…', 'Romance…', 'Quarrel…', 'Mention Sloane', 'Play as Celeste', 'Goodbye']) if (!all.some(x => x.startsWith(need))) bad('missing ' + need);
// stable: the same again, a moment later
await ev(() => __game.ui.close()); said = await talkTo('celeste', {}); const t2 = await mainMenu(); if (t2.top.join('|') !== t.top.join('|')) bad('menu reshuffled: ' + t2.top.join('|')); else console.log('    (the same a moment later)');
// 2. Theo, seeing each other, at the beach in the evening: a flirt is first
await talkTo('theo', { place: 'beach', hour: 18.5, f: 50, r: 70, dating: 1, reset: 1 }); t = await mainMenu(); show('Theo, the beach, 6:30 pm, dating', t);
if (!t.top.some(x => /^Flirt/.test(x))) bad('dating: no Flirt… first'); await p.screenshot({ path: S + 'menu-theo.png' });
// 3. Max at the Dune Club bar at 10 pm: a drink is first
await talkTo('max', { place: 'dune_club_bar', hour: 22, f: 30, r: 0, reset: 1 }); t = await mainMenu(); show('Max, the library bar, 10 pm', t);
if (!t.top.some(x => /^Buy them a drink/.test(x))) bad('bar: no drink first'); await p.screenshot({ path: S + 'menu-max.png' });
// 4. Remy, sad, at the beach in the morning: "You seem far away" first
await talkTo('remy', { place: 'beach', hour: 9.5, f: 40, sad: 1, reset: 1 }); t = await mainMenu(); show('Remy, sad, the beach, 9:30 am', t);
if (!(MODE === 'spoken' ? /far away|elsewhere|seem|miles/i : /all right|holding up/i).test(t.top[0] || '')) /* CHILL: shown, it is an action */ bad('sad: no mood ask first: ' + t.top[0]); await p.screenshot({ path: S + 'menu-remy.png' });
// 5. Luke, a chapter due: Ask about their life is first
await talkTo('luke', { place: 'bookshop', hour: 11, f: 40, reset: 1 }); const due = await ev(() => !!__game.lore.due(__game.people.luke)); t = await mainMenu(); show(`Luke, the bookshop, 11 am (chapter due: ${due})`, t);
if (due && !t.top.includes('Ask about their life')) bad('lore due: Ask not first'); await p.screenshot({ path: S + 'menu-luke.png' });
// 6. a plan with Harper happening now at Café Lila: "Our …" first
await ev(() => { const G = __game, me = G.me(); G.jumpTo(12.5); G.state.plans.push({ id: 999, with: 'harper', by: me.id, what: 'lunch', place: 'cafe_lila', act: 'eat', at: G.clock.time - 5, until: G.clock.time + 120, tag: 'friends', comes: true }); });
said = await talkTo('harper', { place: 'cafe_lila', f: 35, reset: 1 }); if (process.env.DBG) console.log(JSON.stringify(said), await ev(() => document.querySelector('.dlg').className)); t = await mainMenu(); show('Harper, Café Lila, 12:30, a plan now', t);
if (!/^Our /.test(t.top[0] || '')) bad('plan: not first'); await p.screenshot({ path: S + 'menu-harper.png' });
await ev(() => { __game.state.plans = __game.state.plans.filter(x => x.id !== 999); });
// keys: 2 picks the second choice you can see
await talkTo('celeste', { hour: 16, f: 60 }); t = await mainMenu(); const second = t.top[1];
await p.keyboard.press('Digit2'); await wait(300); const after = await box(); console.log(`  key 2 → "${second}" → ${after?.who}: ${after?.text?.slice(0, 70)}`);
if (after && after.top.join('|') === t.top.join('|') && after.text === t.text) bad('key 2 did nothing');

console.log('\n== CONVERSATIONS THAT BRANCH ==');
const conv = [];
async function converse(id, topic, tone, o = {}) {
  await talkTo(id, { f: 40, ...o }); await ev(() => __game.ui.close());
  const ok = await ev(([id, topic]) => __game.converse.debug.ask(id, topic), [id, topic]); if (!ok) { bad(`${id}: no question (${topic})`); return; }
  await wait(250); const q = await read(); const qq = q.at(-1);
  if (MODE === 'spoken' ? (qq?.tones || []).length < 2 : !(qq?.top || []).includes('Answer warmly')) bad(`${id}: no tone ${MODE === 'spoken' ? 'chips' : 'actions'}`); // CHILL: shown, your answers are tones as actions
  const lines = [`${id} (${topic || 'any'}) · ${q.map(x => `${x.who}: ${x.text}`).join(' / ')}`, `    you could say: ${qq.top.join(' | ')}`];
  if (o.shot) await p.screenshot({ path: S + o.shot + '-ask.png' });
  const pickT = await ev(tone => { const bs = [...document.querySelectorAll('.dlg .choices [data-k]')]; const b = bs.find(b => b.querySelector('.tone')?.className.includes('t-' + tone)) || bs[0]; const t = b.textContent; b.click(); return t; }, tone);
  await wait(250); const r = await read(); lines.push(`    → ${pickT}`, ...r.map(x => `    ${x.who}: ${x.text}`)); const last = r.at(-1); lines.push(`    then: ${last?.top?.join(' | ')}`);
  if (o.shot) await p.screenshot({ path: S + o.shot + '-answer.png' });
  console.log(lines.join('\n')); conv.push(lines);
}
await converse('celeste', 'celeste_pearls', 'honest', { hour: 15, f: 55, shot: 'conv-celeste' });
await converse('luke', 'think', 'cool', { place: 'bookshop', hour: 11, f: 45 });
await converse('remy', 'sea', 'honest', { place: 'beach', hour: 10, f: 50, shot: 'conv-remy' });
await converse('theo', 'theo_boat', 'tease', { place: 'beach', hour: 18, f: 50, r: 60, dating: 1, shot: 'conv-theo' });
await converse('max', 'season', 'tease', { place: 'dune_club_bar', hour: 22, f: 30 });
await converse('dev', 'family', 'warm', { hour: 14, f: 20 });
// a background bartender, by role
const bar = await ev(() => Object.values(__game.people).find(p => !p.def.core && p.def.role === 'bartender')?.id);
if (bar) await converse(bar, 'season', 'warm', { place: 'dune_club_bar', hour: 21, f: 5 });
// a day later: Remy brings back what you said
await ev(() => __game.skip(60 * 26)); await talkTo('remy', { place: 'beach', hour: 10, f: 55 }); await ev(() => __game.ui.close());
const cb = await ev(() => __game.converse.debug.back('remy')); await wait(250); const cbb = await read();
console.log(`  remy, a day later: ${cb ? cbb.map(x => x.who + ': ' + x.text).join(' / ') + '\n    you could say: ' + cbb.at(-1)?.top?.join(' | ') : '(nothing to bring back)'}`);
if (!cb) bad('no callback'); else await p.screenshot({ path: S + 'conv-remy-back.png' });
// Chat itself: a few chats, some become conversations
const kinds = await ev(async () => { const G = __game, out = []; for (const id of ['alix', 'coco', 'isla', 'jules', 'saskia', 'tatiana', 'grant', 'lola', 'charlie', 'harper']) { if (id === G.me().id) continue; const n = G.people[id]; const me = G.me(); n.scene = me.scene; n.x = me.x + 20; n.y = me.y; G.social.rel(id, me.id).f = 40; delete (G.state.converse?.last || {})[id + '|' + me.id];
  G.ui.converse(n, 'smile', ['…'], G.social.menu(n)); await new Promise(r => setTimeout(r, 150)); const b = [...document.querySelectorAll('.dlg [data-k]')].find(b => b.textContent === 'Chat'); if (!b) { out.push(id + ': no Chat'); continue; } b.click(); await new Promise(r => setTimeout(r, 150));
  const tones = document.querySelectorAll('.dlg .tone').length; out.push(`${id}: ${tones ? 'asks: ' : 'says: '}${document.querySelector('.dlg .txt p')?.textContent.slice(0, 90)}`); G.ui.close(); } return out; });
console.log('  Chat →\n    ' + kinds.join('\n    '));
// phone menus are left as they were
const phone = await ev(() => { const G = __game, n = G.people.celeste; G.ui.close(); G.state.callWith = n.id; G.ui.converse(n, 'smile', ['Hello?'], G.social.menu(n)); const t = [...document.querySelectorAll('.dlg [data-k]')].map(b => b.textContent); G.state.callWith = null; G.ui.close(); return t; });
console.log('  on the telephone: ' + phone.join(' | ')); if (phone.some(x => /^More…/.test(x))) bad('phone menu was shortened');
// a phone-sized look at the menu
await p.setViewportSize({ width: 390, height: 844 }); await talkTo('celeste', { hour: 16, f: 60, reset: 1 }); await mainMenu(); await click('More…'); await wait(250); await p.screenshot({ path: S + 'menu-phone.png' });
console.log(`\n${fails ? fails + ' FAILED' : 'all passed'}; ${errs.length ? 'ERRORS:\n' + errs.join('\n') : 'no errors'}\nshots: ${S}*.png`);
await b.close();
