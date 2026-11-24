// People who remember the evening, and people who notice you (MINDS). World-agnostic: the words are world.minds.regard,
// and anyone's own words for it are world.romance voices (`regard.*`, `memory.*`; merged from world.minds.voices).
//  - The evening: when a plan with you happens (social.js tickPlans and doPlan, a date in sim/romance.js, a dinner at a
//    venue), it's kept (state.regard.eve): who, what, where, how it went (the date's verdict, who paid). Afterwards: the
//    other one remembers it (G.memory 'evening' for plans as friends; a date is already 'date'), the first hello after it
//    is warmer and in their voice ("Last night was lovely"), and the morning after, if they're fond of you, a note.
//    The people in the same room saw you together: a friend of you both is pleased (a heart, a word later), the partner
//    of the one you were out with minds (a frown, cooler to you, a strain between the two of them), someone sweet on you
//    is left to sim/romance.js's jealousy. A partner who wasn't there may hear of it later.
//  - Stood up: the one you stood up stays cool for a day or three by who they are (a cool hello, a frown), then lets it
//    go (a word, a little warmth back); a good evening or an apology mends it sooner. Stood up yourself: they're sorry,
//    the next time you talk.
//  - Noticing you: walking into a room (or up to a spot outdoors), the people you know react, by how they feel and who they
//    are: a turn toward you, a smile, a small wave, a heart, now and then someone fond of you and free getting up to say
//    hello, someone at a table with room at it waving you over, a rival's cool look away. A few at most, staggered, each
//    person at most once an hour or so; words rarely. Nobody's routine is held up (only the one who comes over walks).
// Saved: state.regard = { eve: [...] (newest 16), cool: { id: { by, k, t, until } }, sorry: { id: { by, t } }, seen: { id: time }, talk: { id: time }, pend: [...] }.
import { pick, fill, clamp, chance } from '../core/util.js';
import { tileOf } from '../world/path.js';

export function makeRegard(G) {
  const { world, clock, state } = G, D = world.minds?.regard || {}, now = () => performance.now();
  const S = () => { const s = (state.regard ||= {}); s.eve ||= []; s.cool ||= {}; s.sorry ||= {}; s.seen ||= {}; s.talk ||= {}; s.pend ||= []; return s; };
  const me = () => G.me(), P = id => G.people[id], rel = (a, b) => G.social.rel(a, b), bump = (a, b, f, r) => G.social.bump(a, b, f, r);
  const nature = p => new Set([...(p.def.personality || []), ...(p.def.traits || [])]);
  const roomOf = p => { const sc = G.scene(p.scene); return sc?.roomOf?.(tileOf(p.x), tileOf(p.y - 4))?.name || ''; };
  const together = (a, b) => a.scene === b.scene && (G.scene(a.scene)?.outdoor ? Math.hypot(a.x - b.x, a.y - b.y) < 12 * 16 : roomOf(a) === roomOf(b));
  const awake = p => p.scene && p.pose !== 'sleep' && !p.extra;
  // anyone's own lines first (romance voices, then their nature), then the world's
  for (const [id, v] of Object.entries(world.minds?.voices || {})) { const R = (world.romance ||= {}); const V0 = ((R.voices ||= {})[id] ||= {}); for (const k in v) V0[k] = V0[k] ? { ...v[k], ...V0[k] } : v[k]; }
  if (world.minds?.memory) { const M = (world.lines.memory ||= {}); for (const k in world.minds.memory) M[k] ||= world.minds.memory[k]; }
  const dig = (o, path) => path.split('.').reduce((v, k) => v?.[k], o);
  function line(p, path, vars = {}) { const m = me(); vars = { name: m?.short || '', me: p.short, ...vars }; for (const k of ['then', 'when']) if (vars[k]) vars[cap(k)] = cap(vars[k]);
    const own = G.romance?.V?.(p, 'regard.' + path, vars); if (own) return own; const l = [].concat(dig(D, path) || []); return l.length ? fill(pick(l), vars) : ''; }
  const then = t => G.memory?.then?.(t) || 'the other night', when = t => G.memory?.when?.(t) || 'the other night';

  // ---- the evening ----
  function watchPlans() { const m = me(); if (!m) return; const s0 = S(); if (!s0.v) { s0.v = 1; for (const pl of state.plans || []) if (pl.done || pl.happened) pl._m = 1; } // an older save: what's past is past
    for (const pl of state.plans || []) { if (pl._m) continue; const mine = pl.by === m.id || pl.with === m.id; if (!mine) { if (pl.done) pl._m = 1; continue; }
      const o = P(pl.by === m.id ? pl.with : pl.by); if (!o) { if (pl.done) pl._m = 1; continue; }
      if (pl.happened) { pl._m = 1; begin(o, pl); continue; }
      if (!pl.done) continue; pl._m = 1;
      if (pl.comes === false && pl.told) stoodUpBy(o, pl); // you came and they didn't
      else if (pl.comes !== false) stood(o, pl); } } // they came and you didn't (social.js has already minded, and written)
  function begin(o, pl) { const m = me(), kind = G.planKind?.(pl.what) || {}, place = G.places?.[pl.place]?.name || G.placeName(m);
    const e = { id: pl.id, who: o.id, by: m.id, what: pl.what, n: kind.n || G.label?.(pl.what) || pl.what, place, t: clock.time, date: pl.tag === 'date' || (pl.tag === 'maybe' && rel(o.id, m.id).r >= 25), v: null, paid: pl.payer || null, fin: 0 };
    S().eve.unshift(e); if (S().eve.length > 16) S().eve.length = 16; }
  function finishDue(e) { if (e.fin) return false; const L = G.romance?.live?.(); if (L && L.pl?.id === e.id) return false; if (G.ui.blocking?.() && clock.time - e.t < 240) return false; return clock.time - e.t >= 1; }
  function finish(e) { e.fin = 1; const m = me(), o = P(e.who); if (!m || !o || m.id !== e.by) return;
    e.v ||= 'good'; if (!e.date) G.memory?.note(o.id, e.v === 'flat' ? 'date_flat' : 'evening', { place: e.place }); // a date is already remembered by sim/romance.js
    delete S().cool[o.id]; // a good evening mends a standing-up
    G.voice?.event(e.date ? 'date' : 'evening', { who: o.id, v: e.v === 'flat' ? 'flat' : e.date ? 'good' : 'good' });
    if (e.paid === 'them' || e.paid === 'they') G.voice?.event('treated', { who: o.id });
    // the morning after: a note, if they're fond of you (more likely the more romantic they are)
    const R = rel(o.id, m.id), N = nature(o), fond = R.f >= 20 || R.r >= 25, p = e.v === 'flat' ? .12 : (e.date ? .55 : .3) + (N.has('romantic') ? .2 : 0) + (N.has('kind') ? .1 : 0) - (N.has('guarded') || N.has('cold') ? .15 : 0);
    if (fond && chance(G.calm ? G.calm.fewer(p) : p)) { const d0 = Math.floor(clock.time / 1440) + (clock.hour() >= 5 ? 1 : 0); e.note = d0 * 1440 + Math.round((9 + Math.random() * 3) * 60); }
    witnesses(e, o); }
  // ---- who saw you together ----
  function witnesses(e, o) { const m = me(), partner = G.social.partnerOf(o.id), mine = G.social.partnerOf(m.id); let said = 0;
    for (const w of G.peopleHere()) { if (w === m || w === o || !awake(w) || w.playing || !together(w, m)) continue;
      const Wm = rel(w.id, m.id), Wo = rel(w.id, o.id);
      if (w.id === partner && partner !== m.id && e.date) { // the partner of the one you were out with: they mind
        bump(w.id, m.id, -6, -2); bump(w.id, o.id, -4, -4); G.memory?.note(w.id, 'saw_with', { other: o.id, place: e.place }); G.emote(w, 'cross', 2600); face(w, m, true, 3200);
        if (!said++ && chance(.5)) setTimeout(() => G.say(w, line(w, 'saw.partner', { other: o.short })), 1400);
        if (['hothead', 'jealous', 'dramatic'].some(t => nature(w).has(t)) && chance(.45)) setTimeout(() => G.lives?.happen?.('quarrel', w.id, o.id), 60000);
        continue; }
      if (w.id === mine) continue; // your own partner: sim/romance.js's jealousy has seen to it
      if (Wm.f >= 40 && Wo.f >= 25 && Wm.r < 35) { // a friend of you both: pleased for you
        bump(w.id, m.id, 1, 0); G.memory?.note(w.id, 'saw_together', { other: o.id, place: e.place }); G.emote(w, e.date ? 'heart' : 'note', 2400);
        if (!said++ && chance(.25)) setTimeout(() => G.say(w, line(w, 'saw.together', { other: o.short })), 1800); }
      else if (Wm.f <= -25 && chance(.5)) G.emote(w, 'dots', 2000); }
    // the partner who wasn't there may hear of it (a rumour reaches them in a few hours)
    if (partner && partner !== m.id && e.date && !G.peopleHere().some(w => w.id === partner && together(w, m)) && chance(.5)) { S().pend.push({ w: partner, o: o.id, by: m.id, at: clock.time + 120 + Math.random() * 480, place: e.place }); if (S().pend.length > 12) S().pend.shift(); } }
  function pending() { const s = S(), m = me(); s.pend = s.pend.filter(x => { if (clock.time < x.at) return true; const w = P(x.w), o = P(x.o); if (!w || !o || x.by !== m.id) return false;
    if (G.social.partnerOf(o.id) !== w.id) return false; bump(w.id, m.id, -4, -1); bump(w.id, o.id, -3, -3); G.memory?.note(w.id, 'saw_with', { other: o.id, place: x.place }); return false; }); }
  // ---- standing up, and being stood up ----
  function stood(o, pl) { const N = nature(o), days = clamp((D.coolDays ?? 1.5) + (N.has('proud') ? 1 : 0) + (N.has('jealous') ? .8 : 0) + (N.has('hothead') ? .5 : 0) - (N.has('kind') ? .7 : 0) - (N.has('easygoing') || N.has('careless') ? .5 : 0) + (pl.tag === 'date' ? .7 : 0), .5, 4);
    S().cool[o.id] = { by: me().id, k: 'stood_up', t: clock.time, until: clock.time + days * 1440, place: G.places?.[pl.place]?.name || '' }; }
  function stoodUpBy(o, pl) { const m = me(); S().sorry[o.id] = { by: m.id, t: clock.time, place: G.places?.[pl.place]?.name || '' }; bump(m.id, o.id, -4, -2);
    G.memory?.note(o.id, 'stood_you_up', { place: G.places?.[pl.place]?.name || '' }); G.voice?.event('stoodUp', { who: o.id }); }
  // the morning-after notes
  function notes() { const m = me(); if (!m) return; const s = S();
    for (const e of s.eve) { if (!e.note || e.noted || e.by !== m.id || clock.time < e.note) continue; e.noted = 1; const o = P(e.who); if (!o || (s.talk[o.id] || 0) > e.t + 30 || clock.time - e.note > 600) continue; // you've seen them since, or the morning's gone
      const text = line(o, 'note.' + (e.v === 'flat' ? 'flat' : e.date ? 'date' : 'friends'), { then: then(e.t), place: e.place, what: e.n }); if (!text) continue;
      G.notes?.deliver(m.id, { from: o.id, kind: 'note', mood: e.date ? 'love' : 'warm', text: /—\s*\S+\s*$/.test(text) ? text : `${text}\n— ${o.short}` }); } }

  // ---- talking: the first hello after ----
  G.on('talk', npc => { S().talk[npc.id] = clock.time; }, { priority: 50, name: 'minds' }); // only notes when; never claims it
  G.on('greet', (greet, npc, o) => { const m = me(), s = S(); if (!m || o?.phone) return greet;
    const hush = k => { for (const mm of G.memory?.of(npc.id) || []) if (mm.by === m.id && mm.k === k) mm.said = 2; }; // said now: not again in the same breath
    const c = s.cool[npc.id]; if (c && c.by === m.id) { hush(c.k); if (clock.time < c.until) { G.emote(npc, 'cross', 1800); return line(npc, 'cool.' + c.k, { place: c.place, then: then(c.t), when: when(c.t) }) || greet; }
      delete s.cool[npc.id]; bump(npc.id, m.id, 3, 0); G.emote(npc, 'dots', 1600); return line(npc, 'mended.' + c.k, { place: c.place, then: then(c.t) }) || greet; }
    const so = s.sorry[npc.id]; if (so && so.by === m.id) { delete s.sorry[npc.id]; hush('stood_you_up'); if (clock.time - so.t < 1440 * 3) { G.emote(npc, 'tear', 1800); bump(npc.id, m.id, 2, 0); return line(npc, 'sorry', { place: so.place, then: then(so.t), when: when(so.t) }) || greet; } }
    const e = s.eve.find(x => x.who === npc.id && x.by === m.id && x.fin && !x.greeted && clock.time - x.t < 1440 * 1.5 && clock.time - x.t > 40);
    if (e) { e.greeted = 1; if (e.v !== 'flat' && chance(.75)) { G.emote(npc, e.date ? 'heart' : 'note', 2200);
      for (const mm of G.memory?.of(npc.id) || []) if (mm.by === m.id && mm.t >= e.t - 5 && ['evening', 'date', 'dined', 'treated', 'they_paid', 'went_dutch'].includes(mm.k)) mm.said = 2; // said now, not again in a minute
      return line(npc, 'after.' + (e.date ? 'date' : 'friends'), { then: then(e.t), Then: cap(then(e.t)), place: e.place, what: e.n }) || greet; } }
    return greet; }, { name: 'minds' });
  G.on('remembered', (id, k) => { const m = me(); if (!m) return; // the date's verdict and who paid, onto the evening it belongs to
    const e = S().eve.find(x => x.who === id && x.by === m.id && clock.time - x.t < 400 && !x.fin);
    if (e) { if (k === 'date') e.v = 'good'; else if (k === 'date_flat') e.v = 'flat'; else if (k === 'they_paid') e.paid = 'them'; else if (k === 'treated') e.paid = 'me'; else if (k === 'went_dutch') e.paid = 'split'; }
    if (k === 'apologised') delete S().cool[id];
    if (k === 'kiss') G.voice?.event('kiss', { who: id }); else if (k === 'quarrel' || k === 'insulted' || k === 'drink_thrown') G.voice?.event('fight', { who: id });
    else if (k === 'kept' || k === 'told' || k === 'sided_with' || k === 'sided_against' || k === 'comforted' || k === 'calmed') G.voice?.event('scene', { who: id });
    else if (k === 'they_paid' && !e) G.voice?.event('treated', { who: id }); }, { name: 'minds' });
  const cap = s => (s ? s[0].toUpperCase() + s.slice(1) : s);

  // ---- noticing you ----
  // a turn of the head (standing people turn toward you, or away), held a moment against the room's own turning (game.js turnToTalk)
  function face(p, m, away, ms = 2600) { if (p.moving || (p.pose && p.pose !== 'stand')) return; p.glance = { x: m.x, y: m.y, away: !!away, until: now() + ms };
    const s = away ? -1 : 1, dx = (m.x - p.x) * s, dy = (m.y - p.y) * s; p.face = Math.abs(dx) > Math.abs(dy) * 1.2 ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'); }
  let key = null, noticeAt = 0, enteredAt = 0, comeAt = 0, comer = null;
  function notice() { const m = me(), s = S(), lively = G.calm?.pace?.() === 'lively', max = lively ? 3 : 2, gap = lively ? 40 : 90;
    if (G.ui.blocking() || G.momentView?.() || G.romance?.live?.() || G.journey?.()) return false; const scene = G.drama?.live?.(), cast = new Set(scene?.cast || []); if (scene && [...cast].some(p => p.scene === m.scene && together(p, m))) return false; // not now: tried again in a moment
    const known = p => p.def.core || rel(m.id, p.id).met || rel(p.id, m.id).met;
    const c = G.peopleHere().filter(p => p !== m && !cast.has(p) && awake(p) && !p.playing && (!p.hold || p.hold === 'venue') && !p.follow && known(p) && together(p, m) && Math.hypot(p.x - m.x, p.y - m.y) > 18 && clock.time - (s.seen[p.id] ?? -1e9) > gap)
      .map(p => { const R = rel(p.id, m.id); return { p, R, w: Math.abs(R.f) + R.r * 1.2 + (p.def.core ? 10 : 0) + Math.random() * 12 }; }).sort((a, b) => b.w - a.w).slice(0, max);
    let words = 0, k = 0;
    for (const { p, R } of c) { s.seen[p.id] = clock.time; const delay = 250 + k++ * (550 + Math.random() * 700);
      setTimeout(() => { if (p.scene !== m.scene || (p.hold && p.hold !== 'venue')) return; react(p, R, () => words++ < 1 && chance(lively ? .2 : .12)); }, delay); }
    const ks = Object.keys(s.seen); if (ks.length > 80) for (const x of ks.sort((a, b) => s.seen[a] - s.seen[b]).slice(0, 30)) delete s.seen[x]; }
  function react(p, R, mayTalk) { const m = me(), s = S(), N = nature(p), sulk = G.romance?.sulk?.(p), cool = s.cool[p.id]?.by === m.id && clock.time < s.cool[p.id].until;
    const st = G.romance?.stage?.(p, m) || 0, seated = p.pose === 'sit' || p.pose === 'lie', busy = /work|cook|shoot|lifeguard|train|study/.test(p.goal?.act || '');
    const lastEve = s.eve.find(e => e.who === p.id && e.by === m.id && clock.time - e.t < 1440 && e.v !== 'flat');
    const sawWith = (G.memory?.of(p.id) || []).find(x => x.by === m.id && x.k === 'saw_with' && clock.time - x.t < 1440 * 2);
    const vars = { name: m.short };
    if (R.f <= -25 || sulk || cool || sawWith) { // a cool look away, or a flicker of a frown
      face(p, m, true, 3000); if (seated || R.f <= -45 || chance(.4)) G.emote(p, R.f <= -45 ? 'cross' : 'dots', 1800); return; }
    if (R.f < 8 && R.r < 15) { if (!seated && chance(.6)) face(p, m, false, 1800); return; } // someone you've met: a glance
    face(p, m, false, 2800);
    if (st >= 3 || R.r >= 45 || lastEve?.date) { G.emote(p, 'heart', 2600); if (mayTalk()) setTimeout(() => G.say(p, line(p, 'notice.love', vars) || G.romance?.V?.(p, 'ambient', vars)), 900); }
    else if (R.f >= 45 || lastEve) { G.emote(p, 'wave', 2200); const table = seated && G.venues?.dining?.(p); if (mayTalk()) setTimeout(() => G.say(p, line(p, table ? 'notice.room' : 'notice.friend', vars)), 900); }
    else if (R.f >= 15) G.emote(p, N.has('shy') ? 'dots' : 'smile', 1800);
    // fond of you, free, and not in the middle of a meal: now and then they come over to say hello
    if (!comer && !busy && (R.f >= 55 || R.r >= 50) && !G.venues?.dining?.(p) && !G.planFor?.(p.id) && (p.pose === 'stand' || !p.pose || p.pose === 'sit') && chance(G.calm ? G.calm.fewer(.4) : .4)) { comer = p; comeAt = now() + 2600 + Math.random() * 2000; } }
  // over to you, once you're clear of the door (the same walk-over game.js's comeOver uses: `approach`, then a hello)
  function comeOver() { const p = comer, m = me(); comer = null; if (!p || p.scene !== m.scene || p.hold || p.follow || m.moving || G.ui.blocking() || (G.calm && !G.calm.free('glance'))) return;
    const sc = G.scene(m.scene), tx = tileOf(m.x), ty = tileOf(m.y - 4), door = (sc.doors || []).concat(Object.values(sc.exits || {}).flat()).some(d => { const x = d.x ?? d[0], y = d.y ?? d[1]; return Math.abs(x - tx) + Math.abs(y - ty) <= 2; });
    if (door) return; const side = p.x < m.x ? -1 : 1, free = (x, y) => sc.solid?.[y]?.[x] === false, gx = free(tx + side, ty) ? tx + side : free(tx - side, ty) ? tx - side : null; if (gx == null) return;
    G.calm?.did('glance', 3000); p.goal = { scene: m.scene, x: gx, y: ty, pose: 'stand', act: 'chat', face: gx < tx ? 'right' : 'left', place: p.goal?.place }; p.goalKey = 'hello'; p.path = null; p.greeted = false; p.approach = now() + 25000; }

  // ---- the clock ----
  let t0 = 0, kT = 0, hr = Math.floor(clock.time / 60);
  function tick(dt) { const m = me(); if (!m?.scene) return;
    if ((kT += dt) > .25 || m.scene !== key?.split('#')[0]) { kT = 0; const k = m.scene + '#' + (G.scene(m.scene)?.outdoor ? G.placeName(m) : roomOf(m)); if (k !== key) { key = k; noticeAt = now() + 900; enteredAt = now(); } }
    if (noticeAt && now() > noticeAt) { noticeAt = notice() === false && now() - enteredAt < 20000 ? now() + 800 : 0; }
    if (comer && now() > comeAt) comeOver();
    if ((t0 += dt) < 1) return; t0 = 0; watchPlans(); for (const e of S().eve) if (!e.fin && finishDue(e)) finish(e);
    const h = Math.floor(clock.time / 60); if (h !== hr) { hr = h; pending(); notes(); const s = S(); for (const id in s.cool) if (clock.time - s.cool[id].until > 1440 * 4) delete s.cool[id]; for (const id in s.sorry) if (clock.time - s.sorry[id].t > 1440 * 4) delete s.sorry[id]; } }
  G.on('tick', dt => tick(dt), { name: 'minds:regard' });
  return { notice, react, line, evenings: () => S().eve, cool: id => S().cool[id] || null };
}
