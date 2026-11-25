// node tools/tests/minds.mjs [port] (ROOMS=1: only the rooms; STOP=1: stop after dinner; DBG=1: the dinner's state each second) : the inner voice, the evening remembered, being noticed, the crowds.
// Plays Lola: Grant's "Dinner at eight" note, the car, dinner at Ondine (driven through to the bill and goodnight), the morning
// after (his note, his hello), a stood-up plan (the cool hello), then walks into Ondine at 8:30 pm, tonight's party, Café Lila
// at 10 am and Dot's at 1 am and photographs them. Prints every inner line with the hour and place, and anything wrong.
import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/')('playwright');
const port = process.argv[2] || '8765';
const S = '/tmp/claude-0/-home-user/6baf35b6-edd4-5081-b216-fd84a6495f4c/scratchpad/minds/shots/m-';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1])); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto(`http://127.0.0.1:${port}/dist/hamptons/#debug`); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(3500);
const ev = (f, a) => p.evaluate(f, a), wait = ms => p.waitForTimeout(ms), shot = n => p.screenshot({ path: S + n + '.png' });
await ev(() => { const G = __game; G.endMoment?.(); window.__inner = []; G.on('innerShow', (t, it) => { if (t) window.__inner.push(`${G.clock.clockStr()} ${G.here()}${it.mood ? ' [' + it.mood + ']' : ''}: ${t}`); }, { priority: -100 }); });
const innerLog = async tag => { const L = await ev(() => window.__inner.splice(0)); console.log(`  inner (${tag}):`, L.length ? '\n    ' + L.join('\n    ') : '—'); };
const dlg = () => ev(() => { const d = document.querySelector('.dlg:not(.off)'); return d ? d.querySelector('.txt p')?.textContent || '' : ''; });
async function clickText(re) { for (const x of await p.$$('.dlg .choices button')) if (re.test(await x.textContent())) { await x.click(); return true; } return false; }
// play through whatever the evening puts on the screen: dialogs (Go on, the first choice), the menu card, the bill (Grant pays)
async function playThrough(until, max = 90) { for (let i = 0; i < max; i++) { if (await ev(until)) return true;
  const did = await ev(() => { const ra = document.querySelector('.rm-acts'); if (ra) { const bt = [...ra.querySelectorAll('button')].find(b => /kiss them goodnight|goodnight/i.test(b.textContent)) || ra.querySelector('button.primary') || ra.querySelector('button'); if (bt) { const t = 'after card: ' + bt.textContent; bt.click(); return t; } } const card = document.querySelector('.vn-card'); if (card) { const them = card.querySelector('[data-g="who"] [data-v="them"]'); if (them && !them.classList.contains('on')) { them.click(); return 'them'; }
      const pay = card.querySelector('[data-pay]'); if (pay) { pay.click(); return 'pay'; } const it = card.querySelector('.vn-item:not(.off):not(.on)'); if (it && !card.querySelector('.vn-item.on')) { it.click(); return 'item'; } const ok = card.querySelector('.btn.primary'); if (ok && !ok.disabled) { ok.click(); return 'order'; } }
    const bs = [...document.querySelectorAll('.dlg:not(.off) .choices button')]; const pref = (bs.some(b => /stay a little longer/i.test(b.textContent)) && bs.find(b => !/stay a little longer/i.test(b.textContent))) || bs.find(b => /kiss them goodnight|goodnight hug|^go on|eat|drink it|the bill|pay/i.test(b.textContent)) || bs.find(b => !/another date|not now|leave|back/i.test(b.textContent)) || bs[0];
    if (pref) { const t = pref.textContent; pref.click(); return t; } const more = document.querySelector('.dlg:not(.off) .more'); if (more) { more.click(); return 'more'; } return ''; });
  if (did) console.log('    ·', did.slice(0, 60)); else if (process.env.DBG) console.log('    ..', await ev(() => { const G = __game, L = G.romance.live(), s = G.dining?.session?.(); return JSON.stringify({ L: L && { how: L.how, sat: L.sat, talked: L.talked, over: L.over }, s: s && s.phase, me: G.me().pose, sit: G.me().sitting, path: G.me().path?.length, mv: G.me().moving, block: G.ui.blocking(), here: G.here() }); })); await wait(did ? 700 : 1200); } return false; }

if (!process.env.ROOMS) {
// ---- 1. Lola, a Friday afternoon (a new game starts on a Monday: on to the Friday): the first thought ----
await ev(() => { const G = __game; G.setSeason('summer'); G.jumpTo(15); while (G.clock.weekday() !== 'fri') G.skip(1440); G.switchTo('lola'); }); await wait(4000); await innerLog('taking over Lola at 3 pm');
// ---- 2. Grant's note, accepted; the car at a quarter to eight ----
const got = await ev(() => { const G = __game, gr = G.people.grant; for (let i = 0; i < 60; i++) { const n = G.romance.loveNote(gr); if (n?.invite && n.invite.what === 'dinner') return n; } return null; });
await ev(n => { const G = __game; G.notes.deliver(G.me().id, { from: 'grant', kind: 'invite', mood: 'love', text: n.text + '\n— G.H.', invite: n.invite }); }, got);
await ev(() => __game.ui.openDiary()); await wait(600); await p.click('[data-yes]'); await wait(600); for (const x of await p.$$('.dlg .choices button')) if (/treat/.test(await x.textContent())) { await x.click(); break; } await wait(500); // EASE: she can't afford Ondine: Grant's treat await ev(() => __game.ui.close?.());
await ev(() => { const G = __game; G.calm.reset(); G.jumpTo(19.75); }); await wait(2500);
await clickText(/Get in/); await wait(800); await clickText(/as I am/i);
for (let i = 0; i < 30; i++) { await wait(1000); if (await ev(() => __game.here() === 'dune_club')) break; }
await wait(3000); await shot('1-arrive'); await innerLog('arriving at the Dune Club');
// ---- 3. dinner: talk to Grant, "Our Dinner", and play it through ----
const our = await ev(() => { const G = __game, gr = G.people.grant, me = G.me(); G.place(me, gr.scene, Math.floor(gr.x / 16) + 1, Math.floor((gr.y - 4) / 16)); G.ui.close(); G.social.talk(gr); return [...document.querySelectorAll('.dlg .choices button')].map(b => b.textContent).join(' | '); });
console.log('  talk menu:', our.slice(0, 200));
await clickText(/^Our /); await wait(1000);
await playThrough(() => { const G = __game; return !G.romance.live() && !document.querySelector('.dlg:not(.off)') && !document.querySelector('.vn-card'); }, 120);
await wait(1500); await shot('2-after-dinner');
console.log('  evening:', await ev(() => JSON.stringify(__game.regard?.evenings()[0])));
console.log('  grant remembers:', await ev(() => __game.memory.of('grant').slice(0, 4).map(m => m.k + '@' + m.place).join(', ')));
await innerLog('dinner');
// later that night, walking home: an after-thought may come
await ev(() => { const G = __game; G.calm.reset(); G.goQuietly?.(G.me().def.home.scene); }); await wait(9000); await innerLog('home after dinner');
if (process.env.STOP) { await wait(4000); console.log("STATE", await ev(() => { const G = __game, L = G.romance.live(); return JSON.stringify({ L: !!L, carded: L?.carded, over: L?.over, mo: !!G.momentView(), block: G.ui.blocking(), dlg: document.querySelector(".dlg:not(.off) .txt p")?.textContent, btns: [...document.querySelectorAll(".dlg:not(.off) .choices button")].map(b => b.textContent), eve: G.regard.evenings()[0] }); })); console.log(errs.join("\n")); await b.close(); process.exit(0); }
// ---- 4. the morning after: a note from Grant? his hello ----
await ev(() => { const G = __game; G.jumpTo(11.5); }); await wait(3000);
console.log('  notes:', await ev(() => __game.notes.box(__game.me().id).slice(0, 3).map(n => `${n.from}: ${n.text.replace(/\n/g, ' ')}`).join(' // ')));
const hello = await ev(() => { const G = __game, gr = G.people.grant, me = G.me(); G.ui.close(); G.place(gr, me.scene, Math.floor(me.x / 16) + 1, Math.floor((me.y - 4) / 16)); G.social.talk(gr); return [...document.querySelectorAll('.dlg .txt p')].map(x => x.textContent).join(' / '); });
console.log('  Grant, the next day:', hello); await shot('3-next-day'); await ev(() => __game.ui.close());
await innerLog('the morning after');
// ---- 5. standing someone up: Max waits at Le Bleu; then his hello, cool; then two days on, mended ----
await ev(() => { const G = __game, mx = G.people.max, me = G.me(); G.social.rel(mx.id, me.id).f = 40; G.social.rel(me.id, mx.id).met = 1; G.social.rel(mx.id, me.id).met = 1;
  G.state.plans.push({ id: 9001, with: 'max', by: me.id, what: 'drinks', place: 'dune_club_bar', act: 'drink', at: G.state.time + 30, until: G.state.time + 180, tag: 'friends', comes: true }); });
await ev(() => __game.skip(200)); await wait(2500);
const cool = await ev(() => { const G = __game, mx = G.people.max, me = G.me(); G.ui.close(); G.place(mx, me.scene, Math.floor(me.x / 16) + 1, Math.floor((me.y - 4) / 16)); G.social.talk(mx); return [...document.querySelectorAll('.dlg .txt p')].map(x => x.textContent).join(' / '); });
console.log('  Max, stood up:', cool, '| cool:', await ev(() => JSON.stringify(__game.regard.cool('max')))); await ev(() => __game.ui.close());
await ev(() => __game.skip(1440 * 3)); await wait(1500);
const mended = await ev(() => { const G = __game, mx = G.people.max, me = G.me(); G.ui.close(); G.place(mx, me.scene, Math.floor(me.x / 16) + 1, Math.floor((me.y - 4) / 16)); G.social.talk(mx); return [...document.querySelectorAll('.dlg .txt p')].map(x => x.textContent).join(' / '); });
console.log('  Max, three days on:', mended); await ev(() => __game.ui.close());
}
// ---- 6. walking into rooms: who notices you ----
const reacts = async () => ev(() => { const G = __game, me = G.me(), t = performance.now(); return (G.drama.live() ? '[scene] ' : '') + G.peopleHere().filter(q => q !== me && ((q.emote && q.emote.until > t) || (q.glance && q.glance.until > t) || (q.approach && q.approach > t))).map(q => `${q.short}${q.emote?.until > t ? ' ' + q.emote.k : ''}${q.glance?.until > t ? (q.glance.away ? ' turns away' : ' turns') : ''}${q.approach > t ? ' comes over' : ''}`).join(', ') || '—'; });
const room = async (tag, h, sc, at, stay = 0) => { await ev(([h, sc, at]) => { const G = __game, me = G.me(); G.ui.close(); G.jumpTo(h); G.calm.did("knock", 1); let s = sc, x, y;
    if (s === 'party') { const pl = G.places[G.partyPlace()]; s = pl.scene; const q = pl.spots.find(Array.isArray) || [10, 10]; x = q[0]; y = q[1] + 2; }
    else if (at) [x, y] = at; else { const e = G.entranceTo(s); x = e[0]; y = e[1] - 1; }
    for (const q of Object.values(G.people)) if (q.scene === s && q !== me && !q.extra && Math.random() < .5) { const R = G.social.rel(q.id, me.id); R.met = G.social.rel(me.id, q.id).met = 1; R.f = Math.max(R.f, [20, 50, 65, -40][Math.floor(Math.random() * 4)]); }
    G.place(me, s, x, y); }, [h, sc, at]);
  const seenR = new Set(); for (let i = 0; i < 24; i++) { await wait(220); (await reacts()).split(', ').forEach(x => x !== '—' && seenR.add(x)); if (i === 12) await shot(tag + '-0'); if (i > 6) await clickText(/just looking/i); } console.log(`  ${tag}: on walking in:`, [...seenR].join('; ') || '—');
  if (tag === 'cafe' || tag === 'ondine') await wait(1500), console.log('  brought', await ev(t => __game.venues.bring(__game.venues.byId[t === 'cafe' ? 'cafe_lila' : 'ondine'], 3), tag)), await wait(3500);
  await wait(2200); await shot(tag + '-a'); console.log(`  ${tag}: reactions`, await reacts()); await wait(4500 + stay); await shot(tag + '-b'); console.log(`  ${tag}: later`, await reacts());
  if (tag === 'cafe') console.log('  cafe people:', await ev(() => __game.peopleHere().filter(q => !q.playing).map(q => q.short + '@' + (q.x / 16).toFixed(1) + ',' + (q.y / 16).toFixed(1) + ' ' + q.pose + (q.moving ? '~' : '') + (q.hold ? '(' + q.hold + ')' : '')).join(' | ')));
  console.log(`  ${tag}: here`, await ev(() => { const G = __game, me = G.me(); return G.peopleHere().filter(q => q !== me).length + ' named, ' + (G._crowdCount || 0) + ' passers-by'; })); await innerLog(tag); };
await room('ondine', 20.5, 'dune_club', [32, 22]);
await room('party', 22.5, 'party');
await room('cafe', 9.2, 'bookshop', [17, 8], 24000);
await room('dots', 25, 'dots_diner');
await room('beach', 12, 'east_end', [70, 100]);
await room('frontst', 10.5, 'east_end', [44, 18]);
console.log(errs.length ? 'ERRORS ' + [...new Set(errs)].slice(0, 6).join('\n') : 'no errors'); await b.close();
