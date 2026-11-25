// PORT=8765 OUT=dir node tools/tests/firstweek.mjs : a brand-new game, and its first summer week day by day.
// Starts a fresh game (photographs the opening), then fast-forwards Monday to Sunday: the post as it comes (invitations,
// save-the-date cards, unsigned notes), the gossip of who's going with whom, and every set piece at its hour (you're put
// there and it has to happen: its arrival, NIGHTS's live night). Checks the Benefit, the regatta, polo, the club dance, the
// Fourth, the White Party and Labor Day all happen in week one, each with an invitation first, and how many of the cast's
// own summers have ended by Sunday night. Prints "no errors" or the errors.
import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/')('playwright');
const PORT = process.env.PORT || 8765, OUT = (process.env.OUT || '/tmp/claude-0/-home-user/6baf35b6-edd4-5081-b216-fd84a6495f4c/scratchpad') + '/fw-';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' '))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
const ev = (f, a) => p.evaluate(f, a), wait = ms => p.waitForTimeout(ms), bad = [], log = (...a) => console.log(...a);
await p.goto(`http://127.0.0.1:${PORT}/dist/hamptons/#debug`); await ev(() => localStorage.clear()); await p.reload(); await wait(1500);
log('title:', await ev(() => document.querySelector('[data-s]')?.textContent));
await ev(() => { const G = __game; window.__inner = []; G.on('innerShow', t => { if (t) window.__inner.push(`${G.clock.clockStr()}  ${t}`); }, { priority: -100 }); });
await p.click('[data-s]'); await wait(3600); await p.screenshot({ path: OUT + 'opening.png' });
const st = await ev(() => { const G = __game, c = G.clock, m = G.me(); return { day: c.weekdayName(), dos: c.dayOfSeason(), season: c.season(), at: c.clockStr(), born: G.state.born, who: m.id, where: G.whereIs?.(m) || m.scene, weather: G.state.weather }; });
log(`a new game: ${st.day} (day ${st.dos} of ${st.season}), ${st.at}, as ${st.who}, at ${st.where}, ${st.weather}; born ${st.born}`);
if (st.day !== 'Monday' || st.season !== 'summer') bad.push('a new game should start on the Monday of the summer week');
await wait(9000); await p.screenshot({ path: OUT + 'arrival.png' });
for (const l of await ev(() => window.__inner.splice(0))) log('   ·', l);

// the post and the gossip as they come; then each day, hour by hour, and each set piece at its hour with you there
const seen = new Set(), post = [];
const poll = async () => { const L = await ev(() => { const G = __game, out = []; for (const n of G.notes.box().slice().reverse()) out.push({ id: n.id, at: n.at, from: n.from || 'unsigned', kind: n.kind, ev: n.event || null, inv: n.invite ? `${n.invite.what} ${G.when(n.invite.at)}` : null, t: n.text.split('\n').find(x => x.trim() && !/^\S+\.$/.test(x.trim())) || n.text });
    const W = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']; return out.map(n => ({ ...n, when: `${W[Math.floor(n.at / 1440) % 7]} ${String(Math.floor(n.at % 1440 / 60)).padStart(2, '0')}:${String(Math.floor(n.at % 60)).padStart(2, '0')}` })); });
  for (const n of L) if (!seen.has(n.id)) { seen.add(n.id); post.push(n); log(`   ✉ ${n.when}  ${n.kind === 'invite' ? 'INVITATION' : 'note'} from ${n.from}${n.ev ? ' [' + n.ev + ']' : ''}${n.inv ? ' (plan: ' + n.inv + ')' : ''}: ${n.t.slice(0, 110)}`); } };
const rumSeen = new Set(); const rumours = async () => { const R = await ev(() => (__game.state.rumours || []).map(r => r.text)); for (const r of R) if (!rumSeen.has(r)) { rumSeen.add(r); if (/Benefit|regatta|polo|club dance|White Party|Fourth|fireworks|Labor Day/i.test(r)) log('   ~ gossip:', r.slice(0, 100)); } };
const SET = await ev(() => { const G = __game, C = G.world.drama.calendar.filter(e => e.season === 'summer'); const F = G.world.hobbies?.festival;
  return [...C.map(e => ({ id: e.id, name: e.name, day: e.day, from: e.from, to: e.to, place: e.place, invite: !!e.invite })), ...(F ? [{ id: 'fair', name: F.name, day: F.day, from: F.from, to: F.to, place: [].concat(F.place).find(id => G.places[id]), invite: true, fair: true }] : [])]; });
const happened = {};
async function attend(e, d) {
  const r = await ev(([e, d]) => { const G = __game, m = G.me(), pl = G.places[e.place], sc = G.scene(pl.scene); G.ui.close(); G.endMoment?.();
    G.state.time = d * 1440 + Math.round((e.from + .25) * 60); G.skip(0);
    const ne = G.world.nights?.[e.id]?.near, sp = ne ? [ne[0], ne[1]] : (pl.spots || []).map(s => Array.isArray(s) ? s : sc.spots?.[s]).filter(Boolean)[0] || [10, 10];
    const free = (x, y) => sc.solid?.[y]?.[x] === false; let [x, y] = [Math.round(sp[0]), Math.round(sp[1]) + 1];
    for (let k = 0; k < 40 && !free(x, y); k++) { x = Math.round(sp[0]) + ((k % 7) - 3); y = Math.round(sp[1]) + 1 + Math.floor(k / 7) - 2; }
    G.place(m, pl.scene, x, y); return { weather: G.state.weather, at: G.clock.clockStr() }; }, [e, d]);
  await wait(3200); await poll();
  const s = await ev(e => { const G = __game; return { flag: !!G.state.flags['event_' + e.id], live: G.nights?.live?.()?.id || null, fair: e.fair ? !!G.hobbies?.fair?.live?.() : null, here: G.peopleHere().filter(q => !q.extra && !q.playing).length, shelter: !!G.drama?.shelter?.() }; }, e);
  const ok = e.fair ? s.fair : s.flag; happened[e.id] = ok;
  log(`   ★ ${r.at}  ${e.name}: ${ok ? 'happened, and you were there' : 'DID NOT HAPPEN'}${s.live ? ' (live night: ' + s.live + ')' : ''}, ${s.here} of the cast and friends here, ${r.weather}${s.shelter ? ', sheltering from a storm' : ''}`);
  if (['auction', 'regatta', 'polo', 'club_dance', 'fourth', 'white_party', 'labor_day'].includes(e.id)) await p.screenshot({ path: OUT + 'd' + (d + 1) + '-' + e.id + '.png' });
}
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
for (let d = 0; d < 7; d++) {
  log(`== ${DAYS[d]} (day ${d + 1} of summer)`);
  const pieces = SET.filter(e => e.day === d + 1).sort((a, b) => a.from - b.from);
  const hours = d === 0 ? Array.from({ length: 26 }, (_, i) => 17.75 + i * .25) : Array.from({ length: 16 }, (_, i) => 8 + i);
  for (const h of hours) {
    const due = pieces.find(e => !(e.id in happened) && h >= e.from + .25); if (due) await attend(due, d);
    const now = await ev(() => __game.state.time); const t = d * 1440 + Math.round(h * 60); if (t <= now) continue;
    await ev(t => { const G = __game; G.ui.close(); G.state.time = t; G.skip(0); }, t); await wait(d === 0 ? 1300 : 900); await poll(); await rumours();
  }
  for (const e of pieces) if (!(e.id in happened)) await attend(e, d);
}
// the end of the week: what came first, and what happened
log('== the week, set piece by set piece');
for (const e of SET) { const inv = post.find(n => n.ev === e.id) || (e.id === 'fair' ? post.find(n => /Summer Fair/.test(n.t)) : null), card = post.find(n => n.kind !== 'invite' && n.ev == null && new RegExp(({ auction: 'Benefit', regatta: 'Regatta', polo: 'Polo', white_party: 'White Party' })[e.id] || '^$').test(n.t));
  log(`  ${DAYS[e.day - 1].padEnd(9)} ${String(e.from).padStart(5)}  ${e.id.padEnd(12)} ${happened[e.id] ? 'happened' : 'MISSED  '}  invitation: ${inv ? inv.when + ' from ' + inv.from : e.invite ? 'NONE' : '(none in the data)'}${card ? '  ·  card: ' + card.when + ' from ' + card.from : ''}`);
  if (['auction', 'regatta', 'polo', 'club_dance', 'fourth', 'white_party', 'labor_day'].includes(e.id)) { if (!happened[e.id]) bad.push(e.id + ' did not happen in week one'); if (!inv) bad.push(e.id + ': no invitation'); else if (inv.at >= (e.day - 1) * 1440 + e.from * 60) bad.push(e.id + ': the invitation came too late'); } }
const benefit = post.find(n => n.ev === 'auction'); if (!benefit || !/^Monday/.test(benefit.when)) bad.push('the Benefit\'s invitation should come on the Monday');
const open = post[0]; if (!open || open.from !== 'celeste' || !open.inv) bad.push('the first note should be Celeste\'s invitation, a real plan'); else log('the opening note:', open.inv);
const arcs = await ev(() => Object.entries(__game.state.arcs?.a || {}).filter(([, a]) => a.end).map(([id, a]) => id + ':' + a.end));
log(`their own summers ended by Sunday night, untouched: ${arcs.length} (${arcs.join(', ')})`);
if (bad.length) log('PROBLEMS:\n  ' + bad.join('\n  '));
log(errs.length ? 'ERRORS ' + [...new Set(errs)].slice(0, 8).join('\n') : 'no errors'); await b.close();
