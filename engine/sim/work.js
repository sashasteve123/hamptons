// Work. Ask for a job where it's done (world.jobs): Dot's, Ondine, the lifeguard chair, Anton's studio, the gallery,
// the bookshop, Saint, the law office, the Dunns' farm. Shifts are set days and hours (they're in the diary). Turn up and
// a shift is a short game: serve tables (take the order, fetch it from the pass, carry it over), carry things where they
// go, watch the water, pose for the camera; or "work the rest of the shift" and the hours pass. Pay is by the shift and
// how well it went, plus tips. Good shifts add up to a step up (a better title, better pay); missed shifts earn a
// warning, then another, then you're let go. Saved as state.work[personId] = { jobs: { id: { rank, good, shifts,
// strikes, since, checked } } }; nothing grows without bound.
import { TS, clamp, pick, strHash, fill } from '../core/util.js';
import { tileOf, centre } from '../world/path.js';
import { dress } from './people.js';

const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

export function makeWork(G) {
  const { world, clock } = G, JOBS = world.venues?.jobs || {}, V = G.venues;
  const W = (p = G.me()) => ((G.state.work ||= {})[p.id] ||= { jobs: {} });
  const mine = () => W().jobs;
  const job = id => JOBS[id];
  const boss = j => G.people[j.boss] || null, bossName = j => boss(j)?.short || j.bossName || 'The boss';
  const place = j => G.places[j.place];
  const hh = V.hh;
  // where a job is done: in the venue's room, or near the place's spots
  function atWork(j, p = G.me()) { if (!p) return false; const d = V.byId[j.venue || j.place]; if (d && d.type === 'menu') return V.inside(d, p); const pl = place(j); if (!pl || p.scene !== pl.scene) return false;
    if (d) return V.inside(d, p); return pl.spots.some(s => { const t = typeof s === 'string' ? G.scene(pl.scene)?.spots[s] : s; return t && Math.hypot(p.x / TS - t[0], p.y / TS - t[1]) < (G.scene(pl.scene).outdoor ? 12 : 9); }); }
  // a shift: today's (or last night's, for the hours past midnight) if it's on
  function shiftOn(j, t = clock.time) { const day = Math.floor(t / 1440), h = (t % 1440) / 60;
    for (const dd of [day, day - 1]) { if (!j.days.includes(DAYS[((dd % 7) + 7) % 7])) continue; const a = dd * 1440 + j.hours[0] * 60, b = dd * 1440 + j.hours[1] * 60; if (t >= a - 30 && t < b) return { day: dd, a, b }; }
    return null; }
  function nextShift(j, t = clock.time) { for (let k = 0; k < 8; k++) { const dd = Math.floor(t / 1440) + k; if (!j.days.includes(DAYS[((dd % 7) + 7) % 7])) continue; const a = dd * 1440 + j.hours[0] * 60; if (a + 60 > t) return { day: dd, a, b: dd * 1440 + j.hours[1] * 60 }; } return null; }
  const rankOf = (id) => { const J = mine()[id], j = job(id); return j.ranks[Math.min(J?.rank || 0, j.ranks.length - 1)]; };
  const say = (j, k, vars = {}) => fill(pick(j.words?.[k] || ['…']), { name: G.me().short, rank: vars.rank || '' });
  const note = (j, text) => { const b = boss(j); G.notes.deliver(G.me().id, { from: b?.id || null, kind: 'note', text: b ? `${text}\n— ${b.short}` : `${text}\n— ${j.bossName || ''}` }); };

  // ---- asking for work ----
  const jobsAt = placeId => Object.entries(JOBS).filter(([, j]) => j.place === placeId || j.venue === placeId).map(([id]) => id);
  const offerHere = placeId => jobsAt(placeId).find(id => !mine()[id]) || null;
  function ask(id) { const j = job(id), me = G.me(), b = boss(j), Js = mine(); if (Js[id]) return G.toast('You already work here', rankOf(id)[0]);
    const R = b ? G.social.rel(b.id, me.id) : { f: 0 }, refused = (G.state.flags['jobno_' + id] || -1) === clock.dayIndex();
    const no = !refused && (me.drunk > 45 || R.f < -25); // drunk, or they can't stand you: come back tomorrow (and then they'll say yes)
    const show = (text, choices) => b ? G.ui.converse(b, no ? 'neutral' : 'smile', [text], choices) : G.ui.choose(j.bossName || j.name, text, choices);
    if (no) { G.state.flags['jobno_' + id] = clock.dayIndex(); return show(say(j, 'no'), [{ t: 'Another time, then', f: () => G.ui.close() }]); }
    const n = nextShift(j), when = `${j.days.map(d => d[0].toUpperCase() + d.slice(1)).join(', ')}, ${hh(j.hours[0])} to ${hh(j.hours[1])}`;
    show(`${say(j, 'hire')} (${j.ranks[0][0]}: ${G.price(j.ranks[0][1])} a shift${j.tips ? ', plus tips' : ''}. ${when}.)`, [
      { t: 'Take the job', f: () => { G.ui.close(); hire(id); } }, { t: 'Let me think about it', f: () => G.ui.close() }]); }
  function hire(id) { const j = job(id), me = G.me(); mine()[id] = { rank: 0, good: 0, shifts: 0, strikes: 0, since: clock.dayIndex(), checked: clock.time };
    G.state.flags['job_' + id] = 1; if (j.uniform) V.addOutfit(me, { ...j.uniform, id: 'uniform_' + id });
    const n = nextShift(j); G.toast(`${j.ranks[0][0]}: ${j.name.replace(/^[^ ]+ (at|for) /i, '')}`, n ? `First shift ${G.when(n.a)}. It's in your diary.` : '');
    const amb = j.ambition?.[me.id]; if (amb) setTimeout(() => { G.toast(G.ambition?.()?.dream || 'A step closer', amb); G.sound?.ui?.('chime'); me.mood = clamp(me.mood + 6, 0, 100); }, 1600);
    if (b0(j)) G.social.bump(j.boss, me.id, 4); }
  const b0 = j => !!boss(j);
  function quit(id) { const j = job(id); delete mine()[id]; G.toast('You hand in your notice', j.name); if (boss(j)) G.social.bump(j.boss, G.me().id, -4); }

  // ---- the shift ----
  let S = null; // { id, j, day, a, b, score, done, goal, tips, started, ... loop state }
  const servingAt = venueId => !!S && S.j.loop === 'serve' && (S.j.venue === venueId) && S.started;
  function start(id) { const j = job(id), on = shiftOn(j), me = G.me(); if (!on) return G.toast('Not now', 'Your next shift: ' + (nextShift(j) ? G.when(nextShift(j).a) : 'soon'));
    const J = mine()[id]; if (!J) return ask(id); if (J.last === on.day) return G.toast('Done for today', 'You\'ve already worked this shift.');
    S = { id, j, ...on, score: 0, done: 0, goal: j.carry?.n || (j.loop === 'serve' ? 5 : j.loop === 'watch' ? 4 : 6), tips: 0, started: true, startedAt: clock.time, lateBy: Math.max(0, clock.time - on.a), steps: [], t0: performance.now() };
    if (j.uniform && me.outfit !== 'uniform_' + id) { me.outfit = 'uniform_' + id; me.dressedByPlayer = true; G.pcacheClear?.(); }
    me.sitting = false; G.dining?.session?.() && G.dining.leave(true);
    const b = boss(j); if (b && b.scene === me.scene) G.say(b, say(j, 'start')); else G.inner(say(j, 'start'));
    G.sound?.ui?.('open'); LOOPS[j.loop]?.start?.(S); }
  function finish(rest) { if (!S) return; const s = S, j = s.j, me = G.me(), J = mine()[s.id]; S = null; if (J) J.last = s.day; // worked (whatever happens next, it isn't a missed shift) LOOPS[j.loop]?.stop?.(s);
    const worked = clamp((Math.min(clock.time, s.b) - s.startedAt) / Math.max(1, s.b - s.a), 0, 1);
    const perf = clamp(s.done / s.goal, 0, 1) * .8 + .2 - (s.lateBy > 20 ? .15 : 0) - (s.misses || 0) * .08;
    const doFinish = () => { const full = rest || clock.time >= s.b - 5, frac = full ? 1 : clamp(worked + .15, .2, 1), [title, base] = rankOf(s.id), sk = G.skills?.level?.(me, skillOf(j)) || 0;
      const score = clamp(full ? Math.max(perf, rest === true ? .55 + sk * .02 : perf) : perf * frac, 0, 1), pay = Math.round(base * (.75 + .5 * score) * frac + s.tips);
      if (me.outfit === 'uniform_' + s.id) { dress(me, 'day', clock.season()); me.dressedByPlayer = false; G.pcacheClear?.(); } // out of the uniform, into your own clothes
      me.money += pay; me.energy = clamp(me.energy - 12 * frac, 0, 100); J.shifts++; if (score >= .55 && full) { J.good++; if (J.good % 5 === 0) J.strikes = Math.max(0, J.strikes - 1); }
      G.skills?.practise?.(skillOf(j), 2 + Math.round(score * 3), me); if (j.loop === 'watch') G.skills?.practise?.('fitness', 1, me); if (j.loop === 'serve') G.skills?.practise?.('charm', 1, me);
      G.toast(full ? 'A shift done' : 'You leave early', `${G.price(pay)} earned${s.tips ? ` (${G.price(s.tips)} in tips)` : ''}.`); G.sound?.ui?.('chime');
      const b = boss(j); setTimeout(() => { if (b && b.scene === me.scene) G.say(b, say(j, 'done')); else if (full) G.inner(say(j, 'done')); }, 800);
      if (b) G.social.bump(b.id, me.id, full ? Math.round(score * 4) : -2);
      const need = (j.up || 4) * (J.rank + 1); if (full && J.good >= need && J.rank < j.ranks.length - 1) { J.rank++; const r = j.ranks[J.rank]; setTimeout(() => { note(j, say(j, 'promote', { rank: r[0] })); G.toast(`Promoted: ${r[0]}`, `${G.price(r[1])} a shift from now on.`); G.sound?.ui?.('chime'); me.mood = clamp(me.mood + 12, 0, 100); }, 2400); } };
    if (rest) G.ui.fade(() => { G.skip(Math.max(0, s.b - clock.time)); }, doFinish); else doFinish(); } // rest: true (work the rest), 'shoot' (the shoot was the shift)
  const SKILL = { serve: 'charm', carry: 'fitness', watch: 'swimming', pose: 'modelling' }, skillOf = j => j.skill || (j.loop === 'serve' && G.venues.byId[j.venue]?.kind === 'bar' ? 'mixology' : SKILL[j.loop] || 'charm');
  // missed shifts (only for the one you're playing: the others turn up on their own)
  function checkMissed() { const me = G.me(); for (const [id, J] of Object.entries(mine())) { const j = job(id); if (!j) { delete mine()[id]; continue; }
    let t = Math.max(J.checked || clock.time, clock.time - 1440 * 14); const end = clock.time;
    for (let dd = Math.floor(t / 1440) - 1; dd <= Math.floor(end / 1440); dd++) { if (!j.days.includes(DAYS[((dd % 7) + 7) % 7]) || dd < J.since) continue; const b = dd * 1440 + j.hours[1] * 60; if (b <= t || b > end) continue;
      if (J.last === dd || (S && S.id === id && S.day === dd)) continue; J.strikes++; if (J.strikes >= 3) { note(j, say(j, 'fire')); G.toast('Let go', j.name); delete mine()[id]; if (boss(j)) G.social.bump(j.boss, me.id, -8); break; } note(j, say(j, 'warn')); G.toast(J.strikes === 1 ? 'A missed shift' : 'Another missed shift', `${bossName(j)} noticed.`); }
    if (mine()[id]) J.checked = end; } }

  // ---- the little games ----
  const LOOPS = {};
  const near = (p, x, y, r = 18) => Math.hypot(p.x - x, p.y - y) < r;
  const ping = (text) => { G.sound?.ui?.('click'); if (text) G.toast(text, ''); };
  // serve: tables wait for you; take the order, fetch it from the pass when it's up, carry it to the table
  LOOPS.serve = {
    start(s) { const d = V.byId[s.j.venue]; s.d = d; s.bringT = 0; V.bring(d, 2); },
    tick(s, dt) { const d = s.d, me = G.me(), live = Object.values(V.live()).filter(T => T.venue === d && T.npc); if ((s.bringT -= dt) <= 0) { s.bringT = 7; if (live.filter(T => T.phase === 'waiting' || T.phase === 'ordered').length < 2) V.bring(d, 1); }
      const pass = V.passTile(d), pp = pass ? [centre(pass[0]), centre(pass[1]) + 4] : null;
      for (const T of live) { if (T.phase === 'waiting' && !T.awaitPlayer) T.awaitPlayer = true; // already sitting when you came on
        if (T.awaitPlayer && T.phase === 'waiting' && near(me, T.seat.px, T.seat.py, 22)) { T.items = V.choose(d, T.who).map(it => ({ it })); T.phase = 'ordered'; T.readyAt = performance.now() + 4500; G.say(T.who, `${T.items.map(x => x.it.n).join(', and ')}, please.`); ping(); }
        if (T.phase === 'ordered' && !s.carry && pp && performance.now() > T.readyAt && near(me, pp[0], pp[1], 22)) { s.carry = T; ping(); }
        if (s.carry === T && near(me, T.seat.px, T.seat.py, 22)) { T.phase = 'served'; T.servedAt = clock.time; T.until = clock.time + 25 + strHash(T.who.id) % 20; T.awaitPlayer = false; s.carry = null; s.done++; const tip = Math.round((s.j.tips?.[0] || 0) + Math.random() * ((s.j.tips?.[1] || 0) - (s.j.tips?.[0] || 0)) * (1 + (G.skills?.level?.(me, 'charm') || 0) / 10)); s.tips += tip; G.toast(tip ? `+${G.price(tip)} tip` : 'Served', `${s.done} of ${s.goal}`); G.sound?.ui?.('chime'); G.social.bump(T.who.id, me.id, 1); } }
      if (s.done >= s.goal && !s.offered) { s.offered = 1; G.ui.choose(s.j.name, 'The rush is over. The rest of the shift is coffee refills and wiping down.', [{ t: 'Work the rest of the shift', f: () => finish(true) }, { t: 'Keep going a while', f: () => { s.goal += 3; s.offered = 0; } }]); } },
    draw(s, sc, list) { const d = s.d, me = G.me(), pass = V.passTile(d); for (const T of Object.values(V.live())) { if (T.venue !== d) continue;
      if (T.awaitPlayer && T.phase === 'waiting') marker(list, T.seat.px, T.seat.py - 30, '!'); if (s.carry === T) marker(list, T.seat.px, T.seat.py - 30, '↓');
      if (T.phase === 'ordered' && !s.carry && pass && performance.now() > T.readyAt) marker(list, centre(pass[0]), centre(pass[1]) - 18, '●'); }
      if (s.carry) list.push({ x: me.x, y: me.y, z: me.y + .4, drawPerson: ctx => V.tray(ctx, me.x + (me.face === 'left' ? -4 : 4), me.y - 15, true) }); },
    label: (s) => `${s.done} of ${s.goal} tables served`,
  };
  // carry: from where things come to where they go (shelves, walls, the stand)
  const targetOf = (s, w) => { const sc = G.scene(s.scene); if (Array.isArray(w)) return { x: centre(w[0]), y: centre(w[1]) + 4, name: '' }; const o = sc?.objects.find(o => o.kind === 'furniture' && (o.f.name === w || o.f.id === w)); if (!o) return null; return { x: o.x + (o.f.w || 1) * TS / 2, y: o.y + 8, name: o.f.name, obj: o }; };
  LOOPS.carry = {
    start(s) { const pl = place(s.j); s.scene = pl.scene; s.from = s.j.carry.from.map(w => targetOf(s, w)).filter(Boolean); s.to = s.j.carry.to.map(w => targetOf(s, w)).filter(Boolean); s.leg = 'get'; s.at = pick(s.from); },
    tick(s) { const me = G.me(); if (!s.at || me.scene !== s.scene) return; if (near(me, s.at.x, s.at.y, 24)) { if (s.leg === 'get') { s.what = pick(s.j.carry.what); s.leg = 'put'; s.at = pick(s.to.filter(t => t !== s.last) .length ? s.to.filter(t => t !== s.last) : s.to); G.inner(`You pick up ${s.what}.`); ping(); }
      else { s.done++; s.last = s.at; s.leg = 'get'; s.at = pick(s.from); G.toast(s.j.carry.verb || 'Done', `${s.done} of ${s.goal}`); G.sound?.ui?.('chime'); s.what = null; } }
      if (s.done >= s.goal && !s.offered) { s.offered = 1; G.ui.choose(s.j.name, 'That\'s the worst of it done.', [{ t: 'Work the rest of the shift', f: () => finish(true) }, { t: 'Keep going a while', f: () => { s.goal += 3; s.offered = 0; } }]); } },
    draw(s, sc, list) { const me = G.me(); if (s.at && sc.id === s.scene) marker(list, s.at.x, s.at.y - 34, s.leg === 'get' ? '●' : '↓');
      if (s.what) list.push({ x: me.x, y: me.y, z: me.y + .4, drawPerson: ctx => { const x = me.x + (me.face === 'left' ? -3 : 3), y = me.y - 17; ctx.fillStyle = 'rgba(40,30,30,.2)'; ctx.fillRect(x - 3.2, y + 4.2, 6.4, .8); ctx.fillStyle = '#c8a070'; ctx.fillRect(x - 3, y, 6, 4.4); ctx.fillStyle = '#e0c090'; ctx.fillRect(x - 3, y, 6, 1); ctx.fillStyle = 'rgba(120,80,40,.6)'; ctx.fillRect(x - .3, y, .6, 4.4); } }); },
    label: s => `${s.done} of ${s.goal}`,
  };
  // watch: someone gets into trouble in the water; get to them
  LOOPS.watch = {
    start(s) { s.next = 6; s.trouble = null; s.misses = 0; },
    tick(s, dt) { const me = G.me(); if (me.scene !== place(s.j).scene) return;
      if (!s.trouble && (s.next -= dt) <= 0 && s.done + s.misses < s.goal) { const sx = Math.round(me.x / TS) + Math.round((Math.random() - .5) * 24), sc = G.scene(me.scene); let ty = 0; for (let y = 100; y < 112; y++) if (sc.ground[y]?.[sx] && /ocean|sea|surf/.test(sc.ground[y][sx]) && !ty) ty = y + 2; if (!ty) ty = 105;
        s.trouble = { x: centre(sx), y: centre(ty), t: 26 }; G.inner(pick(['A shout from the water. An arm, then nothing, then an arm.', 'Somebody out past the break is in trouble.', 'A child\'s float drifting, and a head going under.'])); G.sound?.ui?.('note'); }
      if (s.trouble) { s.trouble.t -= dt; if (near(me, s.trouble.x, s.trouble.y, 18)) { s.done++; s.trouble = null; s.next = 10 + Math.random() * 10; G.toast('Rescued', `${s.done} of ${s.goal}. The towels applaud.`); G.sound?.ui?.('chime'); me.wet = true; G.pcacheClear?.(); }
        else if (s.trouble.t <= 0) { s.misses++; s.trouble = null; s.next = 10; G.inner('A surfer gets there before you do. Lucky. This time.'); } }
      if (s.done + s.misses >= s.goal && !s.trouble && !s.offered) { s.offered = 1; G.ui.choose(s.j.name, 'The tide turns, the wind drops, and the sea goes glassy. Nothing more to do but watch.', [{ t: 'Watch out the rest of the shift', f: () => finish(true) }, { t: 'Keep watch a while', f: () => { s.goal += 2; s.offered = 0; } }]); } },
    draw(s, sc, list) { const T = s.trouble; if (!T || sc.id !== place(s.j).scene) return; list.push({ x: T.x, y: T.y, z: T.y, drawPerson: ctx => { const t = performance.now() / 1000;
      ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = .6; for (let k = 0; k < 3; k++) { const r = ((t * 6 + k * 3) % 9) + 2; ctx.globalAlpha = 1 - r / 11; ctx.beginPath(); ctx.ellipse(T.x, T.y, r, r * .4, 0, 0, 7); ctx.stroke(); } ctx.globalAlpha = 1;
      ctx.fillStyle = '#e0b090'; ctx.beginPath(); ctx.arc(T.x, T.y - 3 + Math.sin(t * 5) * 1.2, 2.4, 0, 7); ctx.fill(); ctx.fillStyle = '#5a3a2a'; ctx.beginPath(); ctx.arc(T.x, T.y - 4 + Math.sin(t * 5) * 1.2, 2.3, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = '#e0b090'; ctx.lineWidth = 1.3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(T.x + 2, T.y - 3); ctx.lineTo(T.x + 4 + Math.sin(t * 9) * 2, T.y - 9); ctx.stroke(); } }); marker(list, T.x, T.y - 22, '!'); },
    label: s => `${s.done} rescued`,
  };
  // pose: the camera; a call, three poses, pick the right one in time
  LOOPS.pose = { start(s) { setTimeout(() => G.venueUI?.shoot?.(s, r => { s.done = r.done; s.goal = r.of; finish('shoot'); s.over = true; }), 600); }, tick() {}, draw() {}, label: s => 'On set' };
  function marker(list, x, y, ch) { list.push({ x, y: y + 40, z: y + 1e5, drawPerson: ctx => { const b = Math.sin(performance.now() / 260) * 1.4; ctx.save(); ctx.fillStyle = 'rgba(201,154,74,.95)'; ctx.strokeStyle = 'rgba(255,250,240,.95)'; ctx.lineWidth = .7;
    ctx.beginPath(); ctx.arc(x, y + b, 4.4, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.font = `600 5.6px ${world.fonts.display}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(ch, x, y + b + .3); ctx.restore(); } }); }
  V.drawers.push((sc, list) => { if (S && S.started) LOOPS[S.j.loop]?.draw?.(S, sc, list); });

  let tickT = 0;
  function tick(dt) { if (!G.me()) return; if (S) { const me = G.me(); LOOPS[S.j.loop]?.tick?.(S, dt);
      if (!atWork(S.j, me) && S.j.loop !== 'pose' && !(S.j.loop === 'watch' && me.scene === place(S.j).scene)) { S.away = (S.away || 0) + dt; if (S.away > 4) { G.toast('You walked off the job', ''); finish(false); } } else S.away = 0;
      if (S && clock.time >= S.b) finish(false); }
    if ((tickT += dt) > 2) { tickT = 0; checkMissed(); } }

  // ---- the chip: ask, start, or how it's going ----
  G.venueUI?.providers.push(d => { const me = G.me(); if (S) { const j = S.j; return { title: j.name, sub: `${LOOPS[j.loop].label(S)} · until ${hh(j.hours[1])}`, replace: true, bar: clamp(S.done / S.goal, 0, 1), acts: [{ t: 'Work the rest of the shift', p: 1, f: () => finish(true) }, { t: 'Leave early', f: () => finish(false) }] }; }
    const acts = []; let title = '', sub = '';
    for (const [id, j] of Object.entries(JOBS)) { if (!atWork(j, me)) continue; const J = mine()[id];
      if (!J) { const several = Object.entries(JOBS).filter(([i, jj]) => !mine()[i] && atWork(jj, me)).length > 1; /* VENUES: one line each, named, where a place has two jobs (Ondine's floor and its kitchen) */ acts.push({ t: several ? `Ask about work: ${j.name}` : 'Ask about work', f: () => ask(id) }); if (!d) { title = place(j)?.name || j.name; sub = j.name; } continue; }
      const on = shiftOn(j); if (on && J.last !== on.day) { acts.unshift({ t: 'Start your shift', p: 1, f: () => start(id) }); title = title || place(j)?.name; sub = `Your shift: ${hh(j.hours[0])} to ${hh(j.hours[1])}`; }
      else if (!d) { title = place(j)?.name; const n = nextShift(j); sub = `${rankOf(id)[0]} · next shift ${n ? G.when(n.a) : ''}`; } }
    return acts.length || title ? { title, sub, acts } : null; });

  // ---- the diary: your shifts by the hour, and your jobs ----
  function diaryRows(day) { const out = []; for (const [id, J] of Object.entries(mine())) { const j = job(id); if (!j || !j.days.includes(DAYS[((day % 7) + 7) % 7])) continue; out.push({ h: j.hours[0], t: `${rankOf(id)[0]}: your shift`, s: `${place(j)?.name || ''} · until ${hh(j.hours[1])}`, id, done: J.last === day }); } return out; }
  return { jobs: JOBS, mine, ask, hire, quit, start, finish, shiftOn, nextShift, rankOf, atWork, servingAt, offerHere, jobsAt, tick, diaryRows, current: () => S, LOOPS };
}
