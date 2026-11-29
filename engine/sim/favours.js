// PURPOSE: people ask favours. World-agnostic: every request, place, item and word is world.favours (see the world's SCHEMA.md).
//  - Friends and family come to you with small requests during the day: in person (they walk over: "Have you got a minute?"),
//    by note (with "I'll do it" / "I can't" in the note), or on the telephone when you're somewhere that has one. One or two a
//    day at most, never in the night, never during a scene, a dialog or a skip, and only from people who know you well enough.
//  - Each is a real errand in the world: pick something up and take it somewhere (`fetch`: from a place; `deliver`: from them,
//    or from their house), find something lost (`find`: a glint on the ground somewhere), carry something with them (`carry`:
//    they come along and you take one end), take them somewhere (`escort`), mind a place for a while (`cover`), or tell someone
//    something (`tell`). Things go into your bag as errands (handed over from the talk menu, or by giving them).
//  - A deadline that makes sense (by an hour, or within some hours); "I can't" is fine; saying yes and not doing it stings a
//    little (a note, a little coolness, remembered). Done: their thanks in their own voice, warmth, a memory, a line in your
//    diary, and sometimes, a day or two later, a gift or a favour back (an invitation, their treat).
// Hooks: tick, talk (claim, 4: they ask when you talk), talkMenu (8: hand it over, tell them), give (claim: an errand handed
//   over as a gift), noteActs (claim: the note's own answers), now, diary, draw (a lost thing's glint), act 7 / hint 7 (pick it up).
// Saved in state.fav = { [you]: { off, cur, done, n, last, q } }, bounded; created when first needed.
import { TS, pick, fill, clamp, strHash, hash } from '../core/util.js';

export function makeFavours(G) {
  const { world, clock } = G, D = world.favours; if (!D) return null;
  const W = D.words || {}, PACE = D.pace || {}, LIST = D.list || [];
  const me = () => G.me(), P = id => G.people[id], rel = (a, b) => G.social.rel(a, b), day = () => clock.dayIndex(), hr = () => clock.hour();
  const S = (id = me()?.id) => { const r = ((G.state.fav ||= {})[id] ||= {}); r.off ||= []; r.cur ||= []; r.done ||= {}; r.n ||= {}; r.q ||= []; return r; };
  const pnow = () => performance.now();
  const hh = h => { h = ((h % 24) + 24) % 24; const H = Math.floor(h), m = Math.round((h - H) * 60); return `${((H + 11) % 12) + 1}${m ? ':' + String(m).padStart(2, '0') : ''}${H < 12 ? 'am' : 'pm'}`; };
  const fem = p => (p?.def?.look?.sex || p?.sex) === 'f';
  const pron = p => (fem(p) ? { they: 'she', them: 'her', their: 'her', They: 'She', Their: 'Her' } : { they: 'he', them: 'him', their: 'his', They: 'He', Their: 'His' });
  const cap = t => (t ? t.charAt(0).toUpperCase() + t.slice(1) : t);
  const pl = id => G.places[id] || null;
  const tpl = id => LIST.find(t => t.id === id), OWNERS = new Set(LIST.filter(t => t.from && t.from !== 'any').map(t => t.from));
  const lower = t => String(t || '').replace(/^(A|An|The) /, m => m.toLowerCase());
  // merge the memory lines (never replacing the world's own)
  if (D.memory) { const M = (world.lines.memory ||= {}); for (const k in D.memory) M[k] ||= D.memory[k]; }
  if (world.own) (world.own.more ||= []).push('favour_done', 'favour_broken', 'favour_yes');
  if (world.converse?.menu) (world.converse.menu.score ||= {}).favour ??= 97; // TALK: handing it over comes first

  // ================================================================ who, where, what
  const kin = (a, b) => !!G.kin?.kinOf?.(a, b);
  const knows = (p, m) => !!(rel(m.id, p.id).met || rel(p.id, m.id).met);
  const askerOf = (t, m) => { if (t.from && t.from !== 'any') return P(t.from); return null; };
  // anyone who may ask you: a person in the cast or the town who knows you well enough (or is family)
  function fondEnough(p, m, t) { if (!p || p === m || p.extra || p.playing) return false; if (kin(p.id, m.id)) return true; if (!knows(p, m)) return false;
    const R = rel(p.id, m.id); return R.f >= (t.need ?? PACE.need ?? 18) && R.f > -10; }
  const awake = p => p.pose !== 'sleep' && !/sleep|nap/.test(p.goal?.act || '') && p.occasion !== 'sleep';
  const busy = p => /work|shoot|lifeguard|train|study|play/.test(p.goal?.act || '') || p.hold || p.follow || (p.approach > pnow());
  // the person or place a request ends at: { p } or { place }; the asker, or someone else; never you
  function endOf(t, from, m) { const to = t.to ?? 'them';
    if (to === 'them') return { p: from.id }; if (typeof to === 'string') { const q = P(to); if (!q || q === m) return null; return { p: q.id }; }
    if (to.place) return pl(to.place) ? { place: to.place } : null; if (to.home) { const q = P(to.home); return q ? { home: q.id } : null; } return null; }
  function vars(f, extra = {}) { const m = me(), a = P(f.from), e = f.end || {}, toP = e.p ? P(e.p) : e.home ? P(e.home) : null, t = tpl(f.id) || {};
    return { name: m?.short || '', who: a?.short || '', ...pron(a), to: toP?.short || '', place: (t.at && pl(t.at)?.name) || (e.place && pl(e.place)?.name) || (t.get && pl(t.get)?.name) || '', from: (t.get && pl(t.get)?.name) || '',
      item: f.item?.name ? lower(f.item.name) : '', Item: f.item?.name || '', time: f.due != null ? hh((f.due % 1440) / 60) : '', home: G.household?.(a?.def?.home?.scene) || '', ...extra }; }
  const say = (lines, f, extra) => fill(pick([].concat(lines || []).filter(Boolean)) || '', vars(f, extra));
  // is a template possible now, for you, from them?
  function possible(t, m, from) {
    if (!from || !fondEnough(from, m, t) || !awake(from)) return false;
    if (t.not && [].concat(t.not).includes(m.id)) return false; // they wouldn't ask this of you
    if (t.only && ![].concat(t.only).includes(m.id)) return false;
    if (t.seasons && !t.seasons.includes(clock.season())) return false;
    if (t.days && !t.days.includes(clock.weekday())) return false;
    const h = hr(), H = t.hours || PACE.hours || [9, 18]; if (h < H[0] || h >= H[1]) return false;
    if (t.weather && !t.weather.includes(G.state.weather || 'clear')) return false;
    if ((S().done[t.id] ?? -99) > day() - (t.every ?? PACE.every ?? 5)) return false;
    if (t.get && !pl(t.get)) return false; if (t.at && !pl(t.at)) return false;
    if (t.kind === 'find' && !t.zone) return false;
    const e = endOf(t, from, m); if (!e) return false; if (e.p && (e.p === m.id || (P(e.p) && P(e.p).playing))) return false;
    if (t.if && !t.if.every(f => G.state.flags?.[f])) return false; if (t.unless && t.unless.some(f => G.state.flags?.[f])) return false;
    return true; }
  // the people who might ask: the template's own asker, or for `from: 'any'`, a friend (or family) who fits its roles
  function candidates(m) { const out = [];
    for (const t of LIST) { if (t.from && t.from !== 'any') { const p = P(t.from); if (possible(t, m, p)) out.push([t, p]); continue; }
      const ppl = Object.values(G.people).filter(p => !p.extra && (!t.roles || t.roles.includes(p.def.role)) && (t.anyone || !OWNERS.has(p.id))); // the cast ask their own favours
      for (const p of ppl) if (possible(t, m, p)) out.push([t, p]); }
    return out; }

  // ================================================================ offering one
  const open = () => S().cur.filter(f => !f.end0);
  const dayCount = () => S().n[day()] || 0;
  function canOffer() { const m = me(); if (!m?.scene || G.ui.blocking() || G.drama?.live?.() || G.momentView?.() || G.calmScreen?.running?.() || G.journey?.() || G.feel?.driving?.() || G.feel?.sailing?.()) return false;
    if (G.days?.run?.() || G.days?.trip?.()) return false;
    if (dayCount() >= (PACE.perDay ?? 2) || open().length >= (PACE.open ?? 2) || S().off.length) return false;
    if (clock.time - (S().last ?? -1e9) < (G.calm?.scale?.(PACE.gap ?? 150) ?? PACE.gap ?? 150)) return false;
    if (clock.time - (S().since ?? clock.time) < (PACE.settle ?? 40)) return false; // not the moment you arrive in someone's life
    if (m.pose === 'sleep' || (m.drunk || 0) > 55) return false; if (G.calm && !G.calm.free('glance')) return false; return true; }
  function offer(force) {
    const m = me(); if (!force && !canOffer()) return null;
    const list = force?.id ? [[tpl(force.id), P(force.from || tpl(force.id)?.from)]].filter(([t, p]) => t && p && p !== m && endOf(t, p, m)) : candidates(m); if (!list.length) return null;
    // the people here first (in person), then the fondest, then a little luck
    const here = list.filter(([, p]) => p.scene === m.scene), sc = ([t, p]) => (rel(p.id, m.id).f + (kin(p.id, m.id) ? 25 : 0)) * (.6 + Math.random() * .8) + (p.scene === m.scene ? 60 : 0) + (t.w || 0);
    const [t, p] = (force?.id ? list[0] : null) || [...(here.length && Math.random() < .8 ? here : list)].sort((a, b) => sc(b) - sc(a))[0] || [];
    if (!t) return null;
    const how = force?.how || channel(t, p, m); if (!how) return null;
    const f = { k: `${t.id}:${p.id}:${day()}`, id: t.id, from: p.id, how, t0: clock.time, end: endOf(t, p, m), kind: t.kind, item: t.item ? { ...t.item } : null };
    S().last = clock.time; S().off.push(f); S().n[day()] = dayCount() + 1; for (const k of Object.keys(S().n)) if (+k < day() - 7) delete S().n[k];
    if (how === 'person') comeOver(p, f); else if (how === 'phone') ring(p, f); else noteFor(p, f);
    return f; }
  function channel(t, p, m) { const ways = t.how || ['person', 'note', 'phone'];
    if (ways.includes('person') && p.scene === m.scene && !busy(p) && Math.hypot(p.x - m.x, p.y - m.y) < 14 * TS && (G.calm?.free?.('glance') ?? true)) return 'person';
    if (ways.includes('phone') && G.notes?.canCall?.() && p.scene !== m.scene && (G.calm?.ok?.('call') ?? true)) return 'phone';
    if (ways.includes('note')) return 'note'; return null; }
  // in person: they come over and say they've got a favour to ask; talking to them asks it (the talk claim)
  function comeOver(p, f) { const m = me(), sc = G.scene(m.scene), tx = Math.round(m.x / TS - .5), ty = Math.round((m.y - 4) / TS - .5), side = p.x < m.x ? -1 : 1;
    const free = (x, y) => sc?.solid?.[y]?.[x] === false, gx = free(tx + side, ty) ? tx + side : free(tx - side, ty) ? tx - side : null;
    if (gx != null) { p.goal = { scene: m.scene, x: gx, y: ty, pose: 'stand', act: 'chat', face: gx < tx ? 'right' : 'left' }; p.path = null; p.mind = null; }
    p.greeted = true; p.approach = pnow() + 45000; f.seek = pnow() + 45000;
    setTimeout(() => { if (p.scene === m.scene && !G.ui.blocking()) { G.say(p, say(tpl(f.id).hello || W.hello || ['{name}, have you got a minute?'], f)); G.emote(p, 'dots', 1600); } }, 1800); }
  // by note: the request, with its answers in the note itself
  function noteFor(p, f) { const t = tpl(f.id); f.how = 'note'; f.note = G.notes.deliver(me().id, { from: p.id, kind: 'note', mood: 'hello', favour: f.k, text: `${say(t.note || t.ask, f)}\n— ${p.short}` })?.id; }
  function ring(p, f) { const t = tpl(f.id); G.sound?.ui?.('ring'); G.calm?.did?.('call');
    G.ui.choose(W.ringTitle || 'The telephone rings', fill(W.ringText || 'It\'s {who}.', vars(f)), [
      { t: W.pickUp || 'Pick up', f: () => ask(p, f, true) },
      { t: W.letRing || 'Let it ring', f: () => { G.notes.deliver(me().id, { from: p.id, kind: 'note', phone: true, favour: f.k, mood: 'hello', text: fill(W.message || '{who} telephoned. "{ask}"', vars(f, { ask: say(t.ask, f) })) }); } }]); }
  // the asking itself: their words, then yes or no
  function ask(p, f, phone) { const t = tpl(f.id); f.seen = 1; p.approach = pnow() + 30000;
    const by = deadline(t, f), extra = { time: hh((by % 1440) / 60) };
    const words = [say(t.ask, f, extra)].concat(t.when !== false ? [fill(W.byWhen?.[by - clock.time > 600 ? 'later' : 'today'] || '', { ...vars(f), ...extra })] : []).filter(Boolean);
    G.ui.converse(p, 'smile', [words.join(' ')], [
      { t: say(t.yesMe || W.yesMe || ['Of course. Leave it with me.'], f, extra), f: () => { G.ui.close(); accept(f, phone); } },
      { t: say(t.noMe || W.noMe || ['I\'m sorry, I can\'t today.'], f, extra), f: () => { G.ui.close(); decline(f); } }]); }
  function deadline(t, f) { const now = clock.time; if (t.by != null) { let at = clock.at(clock.day(), t.by); if (at < now + 60) at += 1440; return at; } return now + Math.round((t.within ?? 4) * 60); }

  // ================================================================ yes, no
  function accept(f, phone) { const t = tpl(f.id), p = P(f.from), m = me(); if (!t || !p) return;
    S().off = S().off.filter(x => x !== f); f.due = deadline(t, f); f.at = clock.time; f.stage = firstStage(t, f); S().cur.push(f); S().cur = S().cur.slice(-6);
    const inPerson = f.how === 'person' && p.scene === m.scene && !phone;
    if (inPerson && t.kind === 'deliver' && (t.get ?? 'them') === 'them') { putInBag(f); f.stage = 'give'; }
    if (inPerson && (t.kind === 'carry' || t.kind === 'escort')) { startWith(f, p); }
    const reply = say(t.yes || W.yes || ['Thank you. Truly.'], f);
    if (f.how === 'person' || phone) G.say(p, reply); else G.ui.toast(fill(W.saidYes || 'You said yes to {who}', vars(f)), what(f), { pri: 1 });
    G.emote(p, 'heart', 1600); G.sound?.ui?.('note'); G.own?.note?.('favour_yes', { who: p.id, diary: fill(pick([].concat(W.diaryYes || [])), vars(f)) || '' });
    if (t.kind === 'find') placeLost(f); }
  function decline(f) { const t = tpl(f.id), p = P(f.from); S().off = S().off.filter(x => x !== f); S().done[f.id] = day(); if (!p) return;
    const line = say(t.no || W.no || ['Of course. Another time.'], f); if (f.how === 'person' && p.scene === me().scene) G.say(p, line); else if (f.how === 'note' || f.how === 'phone') G.notes.deliver(me().id, { from: p.id, kind: 'note', mood: 'hello', text: `${line}\n— ${p.short}` }).read = true;
    p.approach = 0; }
  const firstStage = (t, f) => ({ fetch: 'get', deliver: (t.get ?? 'them') === 'them' ? 'collect' : 'get', find: 'find', carry: 'meet', escort: 'meet', cover: 'go', tell: 'tell' })[t.kind] || 'tell';

  // ================================================================ doing it
  function putInBag(f) { const it = { id: 'fav:' + f.k, name: f.item?.name || 'Something', desc: f.item?.desc || '', kind: 'errand', fav: f.k }; if (!G.bag().some(x => x.fav === f.k)) G.bag().push(it); G.ui.toast(W.inBag || 'In your bag', it.name, { pri: 0 }); return it; }
  const bagItem = f => G.bag().find(x => x.fav === f.k);
  const takeItem = f => { const it = bagItem(f); if (it) { G.takeFromBag(it); if (me().held?.item === it) me().held = null; } };
  const atPlace = (m, id) => atPlaceOf(G, m, id);
  const atHomeOf = (m, pid) => { const q = P(pid), hs = q?.def?.home?.scene; if (!hs || !m.scene) return false; const a = G.scene(m.scene)?.home, b = G.scene(hs)?.home; return !!a && !!b && (a === b || (!!a.building && a.building === b.building)); };
  // whoever keeps the place hands it over (the shopkeeper, the jeweller), in a word, or the inner voice
  function keeperAt(m, id) { const P0 = pl(id); return G.peopleHere().find(q => q !== m && !q.extra && !q.playing && q.goal?.place === id && /work|serve|shop/.test(q.goal?.act || '')) || G.peopleHere().find(q => q !== m && !q.extra && !q.playing && P0 && q.def?.home?.scene === P0.scene) || null; }
  function startWith(f, p) { const t = tpl(f.id), m = me(); p.follow = m.id; p.hold = null; p.approach = 0; p.goalKey = null; f.stage = 'go'; f.withT = clock.time;
    if (t.kind === 'carry') { const it = putInBag(f); G.inventory?.hold?.('gift', it.name, it); }
    G.ui.inner(say(t.off || W.off || ['Off you go, then, the two of you.'], f)); }
  function done(f, how = 'in person') { const t = tpl(f.id), p = P(f.from), m = me(); if (!t || f.end0) return; f.end0 = 'done'; f.when = clock.time; takeItem(f); S().done[f.id] = day();
    const late = clock.time > f.due, k = late ? .5 : 1, V = vars(f);
    if (p) { G.social.bump(p.id, m.id, (t.f ?? 6) * k, 0); G.memory?.note?.(p.id, late ? 'favour_late' : 'favour', { place: G.placeName() }); G.arcs?.repAdd?.({ reliable: late ? .2 : .8, kind: .5 }, { unseen: true }); }
    const thanks = say(late ? t.lateThanks || W.lateThanks || t.thanks : t.thanks || W.thanks, f);
    if (p && p.scene === m.scene && how !== 'away') { G.say(p, thanks); G.emote(p, 'heart', 2200); if (p.follow === m.id && t.kind !== 'escort' && t.kind !== 'carry') { /* they stay with you only if they were with you */ } }
    else if (p) setTimeout(() => G.notes.deliver(m.id, { from: p.id, kind: 'note', mood: 'hello', text: `${thanks}\n— ${p.short}` }), 1200 + Math.random() * 3000);
    if (p && (t.kind === 'carry' || t.kind === 'escort')) { p.follow = null; p.goalKey = null; setTimeout(() => { if (!p.playing) G.life?.decide?.(p, true); }, 9000); }
    m.mood = clamp((m.mood ?? 60) + (late ? 2 : 5), 0, 100); G.sound?.ui?.('chime');
    G.ui.toast(fill(W.doneToast || 'A favour for {who}', V), fill(late ? W.doneLate || 'Late, but done.' : W.doneSub || 'Done.', V), { pri: 1 });
    G.own?.note?.('favour_done', { who: p?.id, diary: fill(pick([].concat(t.diary || W.diary || [])), V) || '' });
    G.hooks?.emit('favourDone', f, t);
    // and sometimes, later, something back
    const back = t.back || D.back; if (back && !late && Math.random() < (back.p ?? .4) && p) S().q.push({ at: clock.time + Math.round((back.after ?? 20) * 60 * (.7 + Math.random() * .6)), k: f.k, id: f.id, from: p.id });
    S().cur = S().cur.filter(x => !x.end0 || clock.time - (x.when || 0) < 1440); }
  function broken(f) { const t = tpl(f.id), p = P(f.from), m = me(); f.end0 = 'broken'; f.when = clock.time; takeItem(f); S().done[f.id] = day();
    if (f.find) f.find = null; if (p) { G.social.bump(p.id, m.id, -(t.sting ?? 4), 0); G.memory?.note?.(p.id, 'let_down', { place: G.placeName() }); G.arcs?.repAdd?.({ reliable: -1 }, { unseen: true });
      if (p.follow === m.id) p.follow = null;
      G.notes.deliver(m.id, { from: p.id, kind: 'note', mood: 'cool', text: `${say(t.late || W.late || ['I waited. Never mind.'], f)}\n— ${p.short}` }); }
    G.own?.note?.('favour_broken', { who: p?.id, diary: fill(pick([].concat(W.diaryBroken || [])), vars(f)) || '' }); }
  // a lost thing: a tile in its zone (outdoors, walkable), with a glint you can see when you're near
  function placeLost(f) { const t = tpl(f.id), sc = G.outdoor, [x0, y0, r] = t.zone; let best = null;
    for (let k = 0; k < 80; k++) { const a = hash(strHash(f.k), k, 7) * 6.283, d = Math.sqrt(hash(strHash(f.k), k, 9)) * r, x = Math.round(x0 + Math.cos(a) * d), y = Math.round(y0 + Math.sin(a) * d);
      if (x < 1 || y < 1 || x >= sc.w - 1 || y >= sc.h - 1 || sc.solid?.[y]?.[x]) continue; best = [x, y]; break; }
    f.find = best || [x0, y0]; }
  const lostHere = () => { const m = me(); if (!m || m.scene !== G.outdoor.id) return null; return open().find(f => f.stage === 'find' && f.find && Math.hypot(f.find[0] + .5 - m.x / TS, f.find[1] + .5 - (m.y - 4) / TS) < 1.6) || null; };
  function pickUp(f) { const t = tpl(f.id); f.find = null; f.stage = 'give'; putInBag(f); G.sound?.ui?.('chime'); G.ui.inner(say(t.found || W.found || ['There it is.'], f)); }

  // the world moving it along: arriving where it's picked up, where it's left, where you mind the place, where you take them
  let acc = 0, lastT = null;
  function tick(dt) { acc += dt; if (acc < 1) return; acc = 0; const m = me(); if (!m) return;
    const mins = clamp(clock.time - (lastT ?? clock.time), 0, 240); lastT = clock.time;
    if (S().since == null || S().who !== m.id) { S().since = clock.time; S().who = m.id; }
    // offers that weren't taken up: in person they give up after a while (and write instead); notes keep for the day
    for (const f of [...S().off]) { const p = P(f.from); if (f.how === 'person' && !f.seen && f.seek && pnow() > f.seek) { f.seek = 0; if (p) p.approach = 0; if (p && p.scene === m.scene) G.say(p, say(W.later || ['Never mind, I\'ll write.'], f)); noteFor(p, f); }
      if (clock.time - f.t0 > (PACE.offerKeep ?? 600)) S().off = S().off.filter(x => x !== f); }
    for (const f of open()) { const t = tpl(f.id); if (!t) { f.end0 = 'gone'; continue; } const p = P(f.from);
      if (clock.time > f.due + (t.grace ?? 90) && f.stage !== 'give' || clock.time > f.due + 24 * 60) { broken(f); continue; }
      if (clock.time > f.due && !f.lateSaid && f.stage !== 'done') { f.lateSaid = 1; }
      if (f.stage === 'get' && (t.get === 'home' ? atHomeOf(m, f.from) : atPlace(m, t.get))) { const k = t.get !== 'home' ? keeperAt(m, t.get) : null; putInBag(f); f.stage = 'give';
        if (k) { G.say(k, say(t.got || W.got || ['For {who}? Here you are.'], f)); k.face = k.x < m.x ? 'right' : 'left'; } else G.ui.inner(say(t.gotInner || W.gotInner || ['There it is, waiting for you.'], f)); }
      if (f.stage === 'collect' && p && p.scene === m.scene && Math.hypot(p.x - m.x, p.y - m.y) < 3 * TS) { /* handed over in the talk menu */ }
      if (f.stage === 'give' && f.end.place && atPlace(m, f.end.place)) { G.ui.inner(say(t.left || W.left || ['You leave it where it belongs.'], f)); done(f, 'away'); continue; }
      if (f.stage === 'give' && f.end.home && atHomeOf(m, f.end.home)) { G.ui.inner(say(t.left || W.left || ['You leave it on the hall table.'], f)); done(f, 'away'); continue; }
      if (f.stage === 'go' && (t.kind === 'carry' || t.kind === 'escort')) { if (p && p.follow !== m.id && p.scene !== m.scene) { p.follow = m.id; } if (atPlace(m, t.at) && p && (p.scene === m.scene)) { G.ui.inner(say(t.there || W.there || ['Here we are.'], f)); done(f); continue; } }
      if ((f.stage === 'go' || f.stage === 'cover') && t.kind === 'cover') { if (atPlace(m, t.at)) { if (f.stage === 'go') { f.stage = 'cover'; f.min = 0; f.lt = clock.time; G.ui.inner(say(t.there || W.minding || ['You take over.'], f)); } f.min += clamp(clock.time - (f.lt ?? clock.time), 0, 120); f.lt = clock.time; if (f.min >= (t.mins ?? 60)) { done(f, 'away'); continue; } } else f.lt = clock.time; } }
    // what comes back later
    const keep = []; for (const q of S().q) { if (q.at > clock.time) { keep.push(q); continue; } backNow(q); } S().q = keep.slice(-6);
    if (!G.paused && Math.random() < (PACE.tryK ?? .06)) offer(); }
  function backNow(q) { const t = tpl(q.id), p = P(q.from), m = me(); if (!p || !t) return; const B = t.back || D.back || {}, V = vars({ id: q.id, from: q.from, end: {} });
    if (B.gift || t.gift) { const g = t.gift || pick(B.gift); const it = { id: 'thanks', name: g.name, desc: g.desc || '', kind: g.kind || 'gift', romantic: false }; G.bag().push(it);
      G.notes.deliver(m.id, { from: p.id, kind: 'note', mood: 'hello', text: `${fill(pick([].concat(g.note || B.note || ['A little thank-you.'])), { ...V, item: lower(g.name) })}\n— ${p.short}` }); return; }
    if (B.plan) { const k = G.planKind?.(B.plan); if (!k) return; const at = clock.at(clock.day() + 1, (k.hours || [13])[0]); const place = G.planPlace?.(k, m) || k.place;
      G.notes.deliver(m.id, { from: p.id, kind: 'invite', mood: 'hello', text: `${fill(pick([].concat(B.text || ['I owe you one. Let me take you to lunch.'])), V)}\n— ${p.short}`, invite: { text: `${cap(k.n)}, ${G.when(at)}`, place, at, what: k.id, act: k.act, state: 'open', tag: 'friends', treat: p.id } }); } }

  // ================================================================ the talk: they ask, you hand it over, you tell them
  G.on('talk', npc => { try { const f = S().off.find(x => x.from === npc?.id && x.how === 'person' && !x.seen); if (!f || G.state.callWith === npc.id) return false; ask(npc, f, false); return true; } catch (e) { console.warn('favours talk', e); return false; } }, { priority: 4, name: 'favours:ask' });
  G.on('talkMenu', c => { try { const npc = c.npc, m = me(); if (!npc || npc.playing || !m) return; const ch = c.choices || []; if (!ch.some(x => x.t === 'Goodbye')) return; const add = [];
    for (const f of open()) { const t = tpl(f.id); if (!t) continue;
      if (f.stage === 'give' && f.end.p === npc.id && bagItem(f)) add.push({ t: say(t.hand || W.hand || ['Here: {item}.'], f), _k: 'favour', _g: 'together', f: () => { G.ui.close(); done(f); } });
      if (f.stage === 'collect' && f.from === npc.id) add.push({ t: say(W.collect || ['I\'ve come for {item}.'], f), _k: 'favour', _g: 'together', f: () => { G.ui.close(); putInBag(f); f.stage = 'give'; G.say(npc, say(t.handOver || W.handOver || ['Here. Careful with it.'], f)); } });
      if (f.stage === 'tell' && f.end.p === npc.id) add.push({ t: say(t.tellMe || W.tellMe || ['{who} asked me to tell you something.'], f), _k: 'favour', _g: 'together', f: () => { G.ui.close(); G.say(npc, say(t.heard || W.heard || ['Did they. Thank you.'], f)); done(f, 'away'); } });
      if (f.stage === 'meet' && f.from === npc.id && npc.scene === m.scene) add.push({ t: say(t.ready || W.ready || ['Ready when you are.'], f), _k: 'favour', _g: 'together', f: () => { G.ui.close(); startWith(f, npc); } }); }
    if (add.length) c.choices = [...add, ...ch]; } catch (e) { console.warn('favours menu', e); } }, { priority: 8, name: 'favours' });
  // an errand handed over as a gift: to the right person, it's done; to anyone else, they hand it back
  G.on('give', (npc, item) => { if (!item?.fav) return false; const f = open().find(x => x.k === item.fav); if (!f) return false;
    if (f.end.p === npc.id) { G.bag().push(item); done(f); return true; }
    G.bag().push(item); G.say(npc, fill(pick(W.notMine || ['That isn\'t mine. Isn\'t it {to}\'s?']), vars(f))); return true; }, { name: 'favours' });
  // the note's own answers
  G.on('noteActs', (n, btn, back) => { if (!n?.favour) return false; const f = S().off.find(x => x.k === n.favour), cur = open().find(x => x.k === n.favour);
    if (f) { btn(W.noteYes || 'I\'ll do it', () => { accept(f); back(); }, true); btn(W.noteNo || 'I can\'t', () => { decline(f); back(); }); return false; }
    if (cur) btn(fill(W.noteGo || 'On it: {what}', { what: what(cur) }), () => go(cur)); return false; }, { name: 'favours' });

  // ================================================================ where it is now, in words, and one tap to go
  function what(f) { const t = tpl(f.id); if (!t) return ''; const V = vars(f);
    const st = { get: W.st?.get || 'Pick up {item} · {from}', collect: W.st?.collect || 'Get {item} from {who}', give: f.end.p ? W.st?.give || 'Take {item} to {to}' : W.st?.leave || 'Take {item} to {place}', find: W.st?.find || 'Look for {item} · {place}', meet: W.st?.meet || 'Find {who}', go: t.kind === 'cover' ? W.st?.cover || 'Mind {place} for {who}' : W.st?.go || 'To {place} with {who}', cover: W.st?.covering || 'Minding {place}', tell: W.st?.tell || 'Tell {to}' }[f.stage] || '';
    return fill(t.st?.[f.stage] || st, { ...V, place: V.place || (t.zone && W.zones?.[t.id]) || '' }); }
  function whereTo(f) { const t = tpl(f.id), p = P(f.from); if (!t) return null;
    if (f.stage === 'get') return t.get === 'home' ? { scene: p?.def?.home?.scene } : pl(t.get) ? { scene: pl(t.get).scene, place: t.get } : null;
    if (f.stage === 'collect' || f.stage === 'meet') return p ? { person: p } : null;
    if (f.stage === 'give') return f.end.p ? { person: P(f.end.p) } : f.end.place ? { scene: pl(f.end.place).scene, place: f.end.place } : f.end.home ? { scene: P(f.end.home)?.def?.home?.scene } : null;
    if (f.stage === 'tell') return { person: P(f.end.p) };
    if (f.stage === 'go' || f.stage === 'cover') return pl(t.at) ? { scene: pl(t.at).scene, place: t.at } : null;
    if (f.stage === 'find') return { tile: f.find }; return null; }
  function go(f) { const w = whereTo(f); if (!w) return; G.ui.close?.();
    if (w.person) return G.ease?.goToPerson?.(w.person); if (w.tile) return G.travelTo({ name: what(f), x: w.tile[0] + .5, y: w.tile[1], tile: w.tile }); if (w.scene) G.goTo(w.scene, w.place); }
  const left = f => { const m = Math.round(f.due - clock.time); return m < 0 ? (W.overdue || 'overdue') : m < 50 ? fill(W.mins || '{n} min left', { n: m }) : fill(W.by || 'by {time}', { time: hh((f.due % 1440) / 60) }); };
  const here = (f, w) => !!w && (w.person ? w.person.scene === me()?.scene : w.scene && w.scene === me()?.scene && (!w.place || atPlace(me(), w.place)));
  G.on('now', x => { try { const m = x.me; if (!m) return;
    for (const f of S().off) { const p = P(f.from); if (!p || f.how !== 'person' || f.seen) continue; if (p.scene === m.scene) x.add(78, { k: 'fav-ask' + f.k, cls: 'love', t: fill(W.nowAsk || '{who} wants a word', vars(f)), s: fill(W.nowAskSub || 'A favour, by the look of it', vars(f)), a: W.talk || 'Talk', f: () => G.ease?.tapOn?.(p) }); }
    for (const f of open()) { const w = whereTo(f), urgent = f.due - clock.time < 60; if (f.stage === 'cover' || (f.stage === 'go' && tpl(f.id)?.kind === 'cover' && here(f, w))) { const t = tpl(f.id); x.add(72, { k: 'fav' + f.k, t: what(f), s: fill(W.minding2 || '{n} of {of} min', { n: Math.round(f.min || 0), of: t.mins ?? 60 }), a: W.stay || 'Stay', f: () => G.calmScreen?.start?.({ k: 'favour', t: what(f), to: clock.time + Math.max(5, (t.mins ?? 60) - (f.min || 0)) + 1 }) }); continue; }
      x.add(urgent ? 76 : f.stage === 'give' ? 58 : 52, { k: 'fav' + f.k, cls: urgent ? 'need' : '', t: what(f), s: `${fill(W.forWho || 'For {who}', vars(f))} · ${left(f)}`, a: here(f, w) ? '' : W.go || 'Go', f: () => (here(f, w) ? (w.person ? G.ease?.tapOn?.(w.person) : null) : go(f)) }); } } catch (e) { console.warn('favours now', e); } }, { name: 'favours' });
  // the lost thing: a glint on the ground once you're close; E or a tap picks it up
  G.on('draw', (list, sc) => { if (sc?.id !== G.outdoor?.id) return list; const m = me(); for (const f of open()) { if (f.stage !== 'find' || !f.find) continue; const x = (f.find[0] + .5) * TS, y = (f.find[1] + .5) * TS + 4; if (Math.hypot(x - m.x, y - m.y) > 9 * TS) continue;
    list.push({ x, y, z: y - 6, drawPerson: g => glint(g, x, y, performance.now() / 1000, f.item?.c) }); } return list; }, { priority: 3, name: 'favours' });
  G.on('act', () => { const f = lostHere(); if (!f || G.ui.blocking()) return false; pickUp(f); return true; }, { priority: 21, name: 'favours' }); // before the sea: it's at your feet
  G.on('hint', text => { const f = lostHere(); return f ? fill(W.pickHint || 'Pick up {item}', vars(f)) : text; }, { priority: -20, name: 'favours' }); // last: over the sea's word
  G.input?.on?.('tap', pt => { const m = me(); if (!m || m.scene !== G.outdoor?.id) return; for (const f of open()) if (f.stage === 'find' && f.find && Math.hypot((f.find[0] + .5) * TS - pt.x, (f.find[1] + .5) * TS + 4 - pt.y) < 12 && Math.hypot(pt.x - m.x, pt.y - m.y) < 3 * TS) { pickUp(f); return; } });
  // the diary (Journal → Diary): what you said you'd do, and by when
  G.on('diary', pane => { try { const L = open(); if (!L.length) return; const sec = document.createElement('div'); sec.className = 'fav-diary';
    sec.innerHTML = `<h3>${W.diaryHead || 'Favours'}</h3><div class="list">${L.map((f, i) => `<div class="row"><span><b>${esc(what(f))}</b><br><small>${esc(fill(W.forWho || 'For {who}', vars(f)))} · ${esc(left(f))}</small></span><button class="btn" data-fav="${i}" type="button">${esc(W.go || 'Go')}</button></div>`).join('')}</div>`;
    sec.querySelectorAll('[data-fav]').forEach(b => b.addEventListener('click', () => go(L[+b.dataset.fav]))); const first = pane.querySelector('h3'); pane.insertBefore(sec, first || null); } catch (e) { console.warn('favours diary', e); } }, { name: 'favours' });
  G.on('tick', dt => { try { tick(dt); } catch (e) { console.warn('favours', e); } }, { name: 'favours' });

  return { offer, accept, decline, done, broken, open, offers: () => S().off, what, whereTo, go, left, vars, tpl, pickUp, lostHere, ask, list: LIST, data: D,
    debug: { why: () => { const m = me(); return { can: canOffer(), n: dayCount(), open: open().length, off: S().off.length, gap: clock.time - (S().last ?? -1e9), since: clock.time - (S().since ?? clock.time), cands: candidates(m).map(([t, p]) => t.id + ':' + p.id).slice(0, 12), block: G.ui.blocking(), live: !!G.drama?.live?.(), mv: !!G.momentView?.() }; }, offer: (id, from, how) => { S().last = -1e9; S().since = -1e9; delete S().n[day()]; S().done = {}; return offer({ id, from, how }); }, state: () => S(), due: () => { for (const f of open()) f.due = clock.time - 200; }, back: () => { for (const q of S().q) q.at = 0; }, reset: () => { delete G.state.fav?.[me().id]; } } };
}
// where a place is, for whoever is standing somewhere: outdoors near its spots; indoors the room, or (when the building holds
// several places: the club's bar, its jeweller and Ondine) near that place's own spots
export function atPlaceOf(G, m, id, r) { if (!m?.scene) return false; const P0 = G.places[id]; if (!P0 || P0.scene !== m.scene) return false; const sc = G.scene(m.scene); if (!sc) return false;
  const shared = !sc.outdoor && (sc._placesN ??= G.world.places.filter(q => q.scene === sc.id).length) > 1; if (!sc.outdoor && !shared) return true;
  for (const s of P0.spots || []) { const t = Array.isArray(s) ? s : sc.spots?.[s]; if (t && Math.hypot(t[0] + .5 - m.x / TS, t[1] + .5 - (m.y - 4) / TS) < (r ?? (sc.outdoor ? 10 : 7))) return true; } return false; }
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// a small thing catching the light on the ground: a soft gold point, a four-point sparkle that breathes
function glint(g, x, y, t, c = '#fff6d8') { const k = .55 + .45 * Math.sin(t * 3.1 + x), r = 3.2 + k * 2.6;
  g.save(); g.globalAlpha = .9; g.fillStyle = 'rgba(255,240,200,.35)'; g.beginPath(); g.ellipse(x, y, 4.6, 2.2, 0, 0, 7); g.fill();
  g.fillStyle = c; g.beginPath(); g.arc(x, y - .6, 1.3, 0, 7); g.fill();
  g.strokeStyle = `rgba(255,250,230,${.5 + k * .5})`; g.lineWidth = .7; g.beginPath(); g.moveTo(x - r, y - .6); g.lineTo(x + r, y - .6); g.moveTo(x, y - .6 - r); g.lineTo(x, y - .6 + r * .6); g.stroke(); g.restore(); }
