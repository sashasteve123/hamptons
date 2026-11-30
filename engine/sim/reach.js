// REACH: the phone in your pocket, and answering the notes people leave you. World-agnostic; every word is world.reach
// (see the world's SCHEMA.md, "reach.js"). The CEO, 2026-11-30: "I can't reply to notes, if I ask someone to join me somewhere
// it sends a note I'd rather a better way to reach them so they can come right away".
// - Calling (`call(p, o)`): it rings, then they pick up or they don't, for a reason you can guess: asleep (a call in the small
//   hours may wake them, and that costs you), at work (a word between customers; on a shoot, in the water or on the stand the
//   phone is in a bag), a rival (lets it ring, or answers coldly), too many calls (they stop picking up), or simply missed.
//   Picked up: the telephone talk (sim/social.js menu, with "Ask them to come to …" when you're somewhere you can ask people),
//   or, called from the invite picker (o.dest), the ask at once: their answer shown, and a yes sets off now (sim/invite.js),
//   dressed for the place, arriving in a believable time. Busy: they say so, and may offer a later time. No answer: text them,
//   or leave a note (the fallback, carried by hand). A missed call from a friend gets a text back once they're free.
// - Texting (`text(p, k, o)`): a short text; they answer when they see it (quickly if free; after work; in the morning).
//   "Come to …" by text is an invitation (sim/invite.js, how 'text').
// - Notes (`replies(n)`, `reply(n, k)`): a note in the Journal can be answered with what fits it (thank them, write back
//   warmly, say you'll come by, something tender or light, apologise, something gracious or in kind, another time); the reply
//   goes by text and they take it as they would (feelings, a plan in the diary), answering in person if they're beside you.
//   An invitation accepted or declined (sim/notes.js answer) gets a word back too (`answered`).
// Everything is shown, not spoken (sim/chill.js): a line of what happens, now and then a few of their own words, never yours.
// Saved: state.reach = { rang: { id: [times] }, woke: { id: time }, back: { id: 1 }, said: { id: time } }.
import { pick, fill, clamp, chance, strHash } from '../core/util.js';

export function makeReach(G) {
  const { world, state, clock } = G, D = world.reach; if (!D) return null;
  const SH = D.shown || {}, Q = D.quotes || {}, V = D.voices || {}, ACT = D.acts || {}, RP = D.reply || {};
  const S = () => { const s = (state.reach ||= {}); s.rang ||= {}; s.woke ||= {}; s.back ||= {}; s.said ||= {}; return s; };
  const me = () => G.me(), rel = (a, b) => G.social.rel(a, b), now = () => clock.time, I = () => G.invite;
  const cap = s => (s ? String(s).charAt(0).toUpperCase() + String(s).slice(1) : s);
  const pron = p => { const s = p?.def?.look?.sex; return s === 'm' ? { they: 'he', them: 'him', their: 'his' } : s === 'f' ? { they: 'she', them: 'her', their: 'her' } : { they: 'they', them: 'them', their: 'their' }; };
  const together = (a, b) => { const R = rel(a, b), M = rel(b, a); return !!(R.dating || R.lovers || R.engaged || M.dating || M.lovers || M.engaged); };
  const traitsOf = p => [...(p.def.traits || []), ...(p.def.personality || [])];
  const hh = t => { const h = ((t % 1440) + 1440) % 1440 / 60, H = Math.floor(h), mm = Math.round((h - H) * 60); return `${((H + 11) % 12) + 1}${mm ? ':' + String(mm).padStart(2, '0') : ''}${H < 12 ? 'am' : 'pm'}`; };
  // {x} and {X} (capitalised) from the vars
  const fillV = (t, v) => String(t ?? '').replace(/\{(\w+)\}/g, (s, k) => { if (v[k] != null) return v[k]; const l = k.charAt(0).toLowerCase() + k.slice(1); return v[l] != null ? cap(String(v[l])) : s; });
  const vars = (p, x = {}) => ({ who: p.short, name: me()?.short || '', ...pron(p), ...x });
  const shown = (k, p, x) => fillV(pick([].concat(k || [])) || '', vars(p, x));
  // their own words for a moment (voices), else anyone's (quotes); `react` keys live one level down
  function words(p, k, x, sub) { const own = sub ? V[p.id]?.react?.[k] : V[p.id]?.[k], all = sub ? Q.react?.[k] : Q[k]; const t = pick([].concat(own || [])) || pick([].concat(all || [])); return t ? fillV(t, vars(p, x)) : ''; }
  const quoteRate = r => (G.chill?.on?.() === false ? 1 : r); // spoken mode: every word
  const stance = p => G.chill?.stance?.(p) || (rel(p.id, me().id).f >= 50 ? 'close' : 'friend');
  const act = (k, p, x) => fillV(ACT[k] || k, vars(p, x));
  const hereName = d => !d ? 'here' : d.kind === 'home' ? (d.mine ? 'yours' : d.name) : d.name;
  const reachable = p => !!p && !p.extra && !p.playing && p !== me() && !p.def.vanished && !p.def.gone && p.id !== 'sloane'; // nobody can ring the girl who isn't there
  const box = (p, beat, choices, mood) => G.ui.converse(p, mood || 'neutral', [beat], choices);
  const beat = (p, s, q, rate = .5) => ({ shown: s, quote: q && chance(quoteRate(rate)) ? q : null, who: p.short });

  // ======================= why they would or wouldn't pick up =======================
  const small = () => { const h = clock.hour(), [a, b] = D.smallHours || [0, 7]; return h >= a && h < b; };
  function why(p) { // { k: free | asleep | locker | busy | rival | again, until, doing }
    const m = me(), R = rel(p.id, m.id), a = G.routineNow(p).act || '', ga = p.goal?.act || '';
    const asleep = p.pose === 'sleep' || (a === 'sleep' && (!p.scene || p.goal?.pose === 'sleep' || G.atHome?.(p)));
    const NP = D.noPhone || {}, lock = Object.keys(NP).find(k => a === k || ga === k || (k !== 'swim' && new RegExp('\\b' + k).test(a)));
    const busy = /work|train|lifeguard|shoot|study|cook|serve|shift/.test(a) || /work|shoot|lifeguard|serve/.test(ga);
    const u0 = (busy || lock || asleep) ? I()?.freeAt?.(p, asleep) : null, until = u0 ? Math.ceil(u0 / 15) * 15 : null, rang = (S().rang[p.id] || []).filter(t => now() - t < 60);
    if (asleep) return { k: 'asleep', until };
    if (R.f <= -25 && !together(p.id, m.id)) return { k: 'rival' };
    if (rang.length >= (D.tooMany || 3)) return { k: 'again' };
    if (lock && (busy || a === lock || ga === lock)) return { k: 'locker', until, doing: NP[lock] };
    if (busy) return { k: 'busy', until };
    return { k: 'free' };
  }
  // does it get picked up? and was somebody woken
  const always = () => !!G.state.cheats?.comeAlways; // the cheat: people always come when called
  function picks(p, w) { const m = me(), R = rel(p.id, m.id), close = R.f >= 50 || together(p.id, m.id); if (always()) return { up: true };
    if (w.k === 'asleep') { const up = chance(together(p.id, m.id) ? .55 : close ? .35 : .12); return { up, woke: up }; }
    if (w.k === 'locker') return { up: false };
    if (w.k === 'again') return { up: chance(.15) };
    if (w.k === 'rival') return { up: chance(.35) };
    if (w.k === 'busy') return { up: chance(.7) };
    return { up: chance(clamp(.86 + R.f / 300, .7, .98)) };
  }

  // ======================= calling =======================
  // o: { dest, kind ('here'|'meet'), at, then } (from the invite picker): ask at once when they pick up
  function call(p, o = {}) {
    const m = me(); if (!m || !reachable(p)) return;
    if (p.scene && p.scene === m.scene && Math.hypot(p.x - m.x, p.y - m.y) < 14 * 16) { G.inner?.(`${p.short} is right here.`); return o.then?.(); }
    const s = S(); (s.rang[p.id] ||= []).push(now()); s.rang[p.id] = s.rang[p.id].filter(t => now() - t < 120).slice(-6);
    G.sound?.ui('ring'); const tok = (callTok = {});
    box(p, { shown: shown(SH.ring, p), who: p.short }, [{ t: act('hangup', p), f: () => { callTok = null; G.ui.close(); o.then?.(); } }]);
    setTimeout(() => { if (callTok !== tok) return; callTok = null; ring(p, o); }, 1500);
  }
  let callTok = null;
  function ring(p, o) {
    const m = me(), R = rel(p.id, m.id), w = always() ? { k: 'free' } : why(p), pk = picks(p, w), end = () => { state.callWith = null; G.ui.close(); o.then?.(); };
    const dIns = o.dest || (() => { const d = I()?.canHere?.(); return d && !d.closed && (d.kind !== 'home' || d.mine) ? d : null; })(); // where you'd make them come
    if (!pk.up) return noAnswer(p, w, o);
    S().rang[p.id] = []; // they picked up: the count starts again
    state.callWith = p.id;
    if (pk.woke) { // woken: it costs you, more so in the small hours, least with the one you're with
      const late = small(), cost = together(p.id, m.id) ? -1 : late ? -6 : -3; G.social.bump(p.id, m.id, cost, late && !together(p.id, m.id) ? -1 : 0); p.mood = clamp((p.mood ?? 60) - (late ? 10 : 4), 0, 100); S().woke[p.id] = now();
      const ch = [];
      if (o.dest) ch.push({ t: act('askAnyway', p), f: () => ask(p, o, 'line') });
      if (dIns) ch.push({ t: act('insist', p), f: () => insist(p, { ...o, dest: dIns }, 'woken') });
      ch.push({ t: act('sorry', p), f: () => { G.social.bump(p.id, m.id, 1); end(); } });
      return box(p, beat(p, shown(SH.woke, p), words(p, 'woken'), .8), ch, 'neutral');
    }
    if (w.k === 'busy') { const until = w.until ? hh(w.until) : 'later', ch = [], soon = w.until && w.until - now() <= 240 && !small();
      if (o.dest && soon) ch.push({ t: act('askAfter', p, { until }), f: () => ask(p, o, 'after', w.until) });
      else if (!o.dest) { const d = I()?.canHere?.(); if (d && !d.closed && soon && (d.kind !== 'home' || d.mine)) ch.push({ t: act('askAfter', p, { until }), f: () => ask(p, { dest: d, kind: 'here' }, 'after', w.until) }); }
      if (dIns) ch.push({ t: act('insist', p), f: () => insist(p, { ...o, dest: dIns }, 'duty') });
      ch.push({ t: act('letGo', p), f: end });
      return box(p, beat(p, shown(SH.busy, p, { until, where: G.whereIs(p) }), words(p, 'busy', { until }), .7), ch);
    }
    if (w.k === 'rival') { const ch = []; if (o.dest) ch.push({ t: act('askAnyway', p), f: () => ask(p, o, 'line') }); ch.push({ t: act('hangup', p), f: end });
      return box(p, beat(p, shown(SH.pickup.rival, p), words(p, 'rival'), .7), ch, 'neutral'); }
    if (o.dest) return ask(p, o, 'pickup');
    G.social.talk(p, true); // the telephone talk: shown, with "Ask them to come to …" among its choices (callItems)
  }
  // the line when they pick up (social.talk's hello on the telephone uses this)
  const pickedUp = p => { const loud = /dance|drink|party/.test(p.goal?.act || ''); return shown(loud && SH.pickup?.loud ? SH.pickup.loud : SH.pickup?.[stance(p)] || SH.pickup?.known, p); };
  function noAnswer(p, w, o) {
    const m = me(), R = rel(p.id, m.id), s = S(), k = w.k === 'asleep' ? (small() ? 'smallHours' : 'asleep') : w.k === 'locker' ? 'locker' : w.k === 'rival' ? 'rival' : w.k === 'again' ? 'again' : 'missed';
    if (w.k === 'again') G.social.bump(p.id, m.id, -1);
    // a friend who missed it calls back by text, once they can (not a rival; not at three in the morning: then a word in the morning)
    if (!s.back[p.id] && R.f >= 10 && w.k !== 'rival' && w.k !== 'again') { s.back[p.id] = 1; const due = w.k === 'asleep' ? morning() : w.k === 'locker' || w.k === 'busy' ? (w.until || now() + 60) + 4 + Math.random() * 8 : now() + 6 + Math.random() * 14;
      const line = w.k === 'asleep' && small() && !together(p.id, m.id) ? (G.social.bump(p.id, m.id, -1), words(p, 'lateCall')) : words(p, 'callback');
      later(due, p, line, { back: 1 }); }
    const ch = [], d = o.dest, dIns = d || (() => { const x = I()?.canHere?.(); return x && !x.closed && (x.kind !== 'home' || x.mine) ? x : null; })();
    // the override, when the phone is only out of reach for now (asleep, a shoot, the water): ring until they answer, and make them come
    if (dIns && (w.k === 'asleep' || w.k === 'locker')) ch.push({ t: act('ringOn', p), f: () => { G.sound?.ui('ring'); insist(p, { ...o, dest: dIns }, w.k === 'asleep' ? 'woken' : 'duty', shown(SH.ringOn?.[w.k], p, { doing: w.doing || '' })); } });
    ch.push({ t: act('text', p), f: () => d ? (G.ui.close(), textCome(p, d, o)) : textMenu(p, o) });
    ch.push({ t: act('note', p), f: () => { G.ui.close(); if (d && I()) { I().send([p.id], d, o.kind || 'here', { how: 'note', at: o.at }); G.toast('A note goes by hand', `To ${p.short}.`, { pri: 1 }); } else G.notes.write(p, 'hello'); o.then?.(); } });
    ch.push({ t: act('hangup', p), f: () => { G.ui.close(); o.then?.(); } });
    box(p, { shown: shown(SH[k], p, { doing: w.doing || '' }), who: p.short }, ch);
  }
  const morning = () => { const h = clock.hour(); return now() + (h < 9 ? 9 - h : 24 - h + 9) * 60 + 10 + Math.random() * 50; };
  // a text from them, some minutes from now (through the notes' outbox: it lands in the Journal as a text)
  function later(due, p, text, x = {}) { if (!text) return; state.outbox ||= []; state.outbox.push({ due: Math.round(due), to: me().id, n: { from: p.id, kind: 'text', phone: true, mood: x.mood || 'warm', text: `${text}\n— ${p.short}`, ...x } }); }

  // ask them, on the line: the answer (sim/invite.js decides it, as for any invitation), shown; a yes sets off now
  function ask(p, o, how = 'pickup', until) {
    const m = me(), N = I(); if (!N || !o.dest) return;
    const dest = o.dest, kind = o.kind || 'here', end = () => { state.callWith = null; G.ui.close(); o.then?.(); };
    const decide = how === 'after' ? (a) => (a.rival ? null : chance(clamp(a.p + .25, .1, .95)) ? { ans: 'yes', pool: 'yesLater', leave: until } : { ans: 'no', pool: 'busy' }) : null;
    const g = N.send([p.id], dest, kind, { how: 'phone', live: true, at: o.at, decide })[0];
    if (!g) { G.toast(`Not ${p.short}`, 'Asked a moment ago.', { pri: 0 }); return end(); }
    const place = hereName(dest), lead = how === 'pickup' ? pickedUp(p) + ' ' : '';
    const asked = shown(kind === 'meet' ? SH.askedMeet : dest.kind === 'home' && dest.mine ? SH.askedHome : SH.asked, p, { place });
    if (g.stage === 'ask') { G.ui.close(); return N.askJealous(g, true); } // a jealous partner: who else is there?
    let res; const mins = g.arriveAt ? Math.max(5, Math.round((g.arriveAt - now()) / 5) * 5) : 0;
    if (g.stage === 'coming' || g.stage === 'party') res = shown(g.pool === 'yesLater' ? SH.comingLater : kind === 'meet' ? SH.comingMeet : SH.coming, p, { mins, until: g.leave ? hh(g.leave) : '' });
    else res = shown(SH.no?.[g.pool] || SH.no?.no, p, { place, Place: place, other: g.other || '', until: g.until0 ? hh(g.until0) : until ? hh(until) : 'later' });
    const yes = g.stage === 'coming' || g.stage === 'party';
    if (yes) G.emote?.(p, together(p.id, m.id) ? 'heart' : 'smile', 2400);
    const ins = !yes && !o.insisted ? [{ t: act('insist', p), f: () => insist(p, o, g.pool === 'rival' ? 'rival' : g.pool === 'busy' ? 'duty' : g.pool === 'asleep' ? 'woken' : 'no') }] : [];
    box(p, beat(p, `${lead}${asked} ${res}`.trim(), g.line, yes ? .5 : .7), [...(yes ? [{ t: act('keep', p), f: () => G.social.talk(p, true) }] : []), ...ins, { t: act('hangup', p), f: end }], yes ? 'smile' : 'neutral');
  }
  // you won't take no: they come now, and it shows (the CEO: "I can override tho and make them come regardless").
  // kind: 'duty' (they leave work: a missed duty is missed, sim/own.js), 'rival' (they come, and are cool with you), 'woken'
  // (groggy, in their night things), 'no' (they give in). Under the cheat there is no cost.
  function insist(p, o, kind, lead = '') {
    const m = me(), N = I(); if (!N || !o.dest) return; const end = () => { state.callWith = null; G.ui.close(); o.then?.(); };
    const old = N.live(p.id); if (old && old.stage !== 'coming') old.stage = 'off';
    const free = always(), cost = free ? 0 : kind === 'rival' ? -4 : kind === 'woken' ? -3 : kind === 'duty' ? -2 : -2;
    const g = N.send([p.id], o.dest, o.kind || 'here', { how: 'phone', live: true, at: o.at, insist: kind, wear: kind === 'woken' && !free ? 'sleep' : undefined, decide: () => ({ ans: 'yes', pool: 'yes', leave: null }) })[0];
    if (!g) return end();
    if (cost) G.social.bump(p.id, m.id, cost, kind === 'rival' ? -2 : 0);
    if (!free) { p.mood = clamp((p.mood ?? 60) - (kind === 'woken' ? 14 : kind === 'rival' ? 10 : 6), 0, 100); if (kind === 'woken') p.energy = clamp((p.energy ?? 60) - 15, 0, 100); }
    G.emote?.(p, free ? 'smile' : kind === 'woken' ? 'dots' : 'cross', 2400);
    const mins = g.arriveAt ? Math.max(5, Math.round((g.arriveAt - now()) / 5) * 5) : 10, where = G.whereIs(p);
    const line = (lead ? lead + ' ' : '') + shown(SH.insist?.[kind] || SH.insist?.no, p, { mins, where, place: hereName(o.dest) }) + ' ' + shown(SH.insistEta || SH.coming, p, { mins });
    box(p, beat(p, line, words(p, 'insist' + cap(kind)) || words(p, 'insistNo'), .8), [{ t: act('hangup', p), f: end }], 'neutral');
  }
  const arriveLine = (p, kind) => words(p, 'arrive' + cap(kind));
  // the telephone talk's extra choice: ask them to where you are
  function callItems(p) { const N = I(); if (!N) return []; const d = N.canHere?.(); if (!d || d.closed || (d.kind === 'home' && !d.mine) || N.live?.(p.id)) return [];
    return [{ t: act(d.kind === 'home' && d.mine ? 'askHome' : 'askHere', p, { place: hereName(d) }), f: () => ask(p, { dest: d, kind: 'here' }, 'line') }]; }

  // ======================= texting =======================
  // when they'll answer a text: soon if they're free and fond of you; after work; in the morning
  function textDelay(p, w = why(p)) { const R = rel(p.id, me().id);
    if (w.k === 'asleep') return morning() - now();
    if (w.k === 'locker') return ((w.until || now() + 60) - now()) + 3 + Math.random() * 8;
    if (w.k === 'busy') return 6 + Math.random() * 18;
    if (w.k === 'rival') return 25 + Math.random() * 50;
    return clamp((3 + Math.random() * 7) - R.f / 40, 1.5, 12); }
  function textCome(p, d, o = {}) { const N = I(); if (!N) return; const sent = N.send([p.id], d, o.kind || 'here', { how: 'text', at: o.at }); if (sent.length) G.toast(`A text to ${p.short}`, `${p.short} will answer when ${pron(p).they} sees it.`, { pri: 1, key: 'reach-text' }); o.then?.(); }
  function textMenu(p, o = {}) {
    const m = me(), R = rel(p.id, m.id), d = I()?.canHere?.(), ch = [];
    if (d && !d.closed && (d.kind !== 'home' || d.mine) && !I().live(p.id) && p.scene !== m.scene) ch.push({ t: act(d.kind === 'home' && d.mine ? 'textHome' : 'textCome', p, { place: hereName(d) }), f: () => { G.ui.close(); textCome(p, d, o); } });
    ch.push({ t: act('textHi', p), f: () => { G.ui.close(); text(p, 'hi'); o.then?.(); } });
    if (R.r >= 20 || rel(m.id, p.id).r >= 25 || together(p.id, m.id)) ch.push({ t: act('textMiss', p), f: () => { G.ui.close(); text(p, 'miss'); o.then?.(); } });
    ch.push({ t: act('textPlan', p), f: () => { G.ui.close(); text(p, 'plan'); o.then?.(); } });
    ch.push({ t: 'Never mind', f: () => { G.ui.close(); o.then?.(); } });
    G.ui.choose(`To ${p.short}`, `A text to ${p.short}.`, ch.map(c => ({ t: c.t, f: () => { c.f(); } })));
  }
  function text(p, k) {
    const m = me(), R = rel(p.id, m.id), w = why(p), s = S(), due = now() + textDelay(p, w);
    (state.sent ||= []).unshift({ to: p.id, text: k, at: now(), by: 'text' }); if (state.sent.length > 30) state.sent.pop();
    let line = '', mood = 'warm';
    if (k === 'hi') { if ((s.said[p.id] || -1e9) < now() - 180) { G.social.bump(p.id, m.id, w.k === 'rival' ? 0 : 1); s.said[p.id] = now(); } line = w.k === 'rival' ? '' : words(p, 'hiBack'); }
    if (k === 'miss') { const yes = chance(clamp(.3 + R.r / 90 + R.f / 300 + (together(p.id, m.id) ? .5 : 0), .05, .97)); G.social.bump(p.id, m.id, yes ? 1 : 0, yes ? 3 : -1); line = words(p, yes ? 'missBack' : 'missCool'); mood = yes ? 'love' : 'cool'; }
    if (k === 'plan') line = w.k === 'rival' ? '' : words(p, 'planBack');
    later(due, p, line, { mood });
    G.toast(`A text to ${p.short}`, w.k === 'asleep' ? `${p.short} will see it in the morning.` : `${p.short} will answer when ${pron(p).they} sees it.`, { pri: 0, key: 'reach-text' });
  }

  // ======================= answering notes =======================
  const fromPerson = n => { const p = G.people[n?.from]; return p && reachable(p) && !n.away && !n.anon ? p : null; };
  function replies(n) {
    const p = fromPerson(n); if (!p || n.replied || n.kind === 'text') return [];
    if (n.invite) return []; // an invitation: Accept / Decline (sim/notes.js answer), and they answer that (below)
    const m = me(), R = rel(p.id, m.id), out = [], mood = n.mood || n.kind || '';
    if (n.pay > 0 || n.gift) out.push('thanks');
    if (n.gone || n.ans === 'gone') out.push('sorry');
    else if (n.ans === 'no') out.push('later');
    else if (/love/.test(mood) || n.kind === 'love') out.push('love', 'light');
    else if (/cold|cool/.test(mood) && R.f < 0) out.push('gracious', 'cold', ...(R.f < -5 ? ['sorry'] : []));
    else if (/cool/.test(mood)) out.push('sorry', 'warm');
    else { if (!out.includes('thanks')) out.push('warm'); if (p.def.home?.scene && p.scene !== m.scene) out.push('come'); }
    return [...new Set(out)].map(k => ({ k, t: fillV(RP.labels?.[k] || k, vars(p)) }));
  }
  function reply(n, k) {
    const p = fromPerson(n), m = me(); if (!p || n.replied) return; n.replied = k;
    const R = rel(p.id, m.id), e = RP.effects?.[k] || {}, x = {};
    let key = k, lands = true;
    if (k === 'love') { lands = R.r >= 15 || together(p.id, m.id) || chance(.3); if (!lands) key = 'loveCool'; }
    if (k === 'sorry') { lands = chance(clamp(.5 + R.f / 100, .15, .95)); if (!lands) key = 'sorryNot'; }
    if (k === 'gracious') { lands = chance(clamp(.45 + R.f / 120, .1, .85)); if (!lands) key = 'graciousNot'; }
    G.social.bump(p.id, m.id, lands ? (e.f || 0) : Math.min(1, e.f || 0), lands ? (e.r || 0) : Math.min(0, e.r || 0));
    if (k === 'come') { const plan = comeBy(p); if (plan) { x.when = hh(plan.at); x.When = G.when ? G.when(plan.at) : hh(plan.at); } }
    respond(p, words(p, key, x, true), k === 'cold' ? 'cool' : lands ? 'warm' : 'cool');
    G.memory?.note?.(p.id, k === 'cold' ? 'snub' : 'note');
  }
  // you'll come by: an afternoon at theirs, at the next hour that suits, in the diary
  function comeBy(p) { const m = me(), kind = G.planKind?.('theirs'); if (!kind) return null;
    const t = (G.planTimes?.(kind) || []).find(x => x.at >= now() + 45); if (!t) return null;
    const pl = { id: (state.plans.at(-1)?.id || 0) + 1, with: p.id, by: m.id, what: kind.id, place: `visit:${p.id}`, act: kind.act || 'sit', at: t.at, until: t.at + (kind.mins || 120), comes: true, tag: G.planTag?.(p, m, kind) };
    state.plans.push(pl); G.toast('In your diary', `${cap(G.label(kind.id))}, ${G.when ? G.when(t.at) : hh(t.at)}, with ${p.short}`, { pri: 1 }); return pl; }
  // how they take it: in person if they're beside you, else a text back when they see yours
  function respond(p, line, mood) { const m = me(); if (!line) return;
    if (p.scene === m.scene && Math.hypot(p.x - m.x, p.y - m.y) < 10 * 16 && p.pose !== 'sleep') { G.emote?.(p, mood === 'cool' ? 'dots' : 'smile', 2400); setTimeout(() => G.say(p, line), 600); G.toast('Sent', `${p.short} reads it, and looks over.`, { pri: 0, key: 'reach-reply' }); return; }
    later(now() + textDelay(p), p, line, { mood }); G.toast('Sent', shown(SH.replied, p), { pri: 0, key: 'reach-reply' }); }
  // an invitation you accepted or declined: a word back
  function answered(note, yes) { const p = fromPerson(note); if (!p) return; const R = rel(p.id, me().id); respond(p, words(p, yes ? 'accepted' : R.f < 10 ? 'declinedCool' : 'declined', {}, true), yes || R.f >= 10 ? 'warm' : 'cool'); }

  return { insist, arriveLine, call, ring, why, picks, pickedUp, callItems, text, textMenu, textCome, textDelay, replies, reply, answered, reachable, act, hereName, data: D };
}
