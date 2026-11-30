// Chill: conversations shown, not spoken (CHILL). World-agnostic: every word is in world.chill (see the world's SCHEMA.md).
// The Sims' way: a social action plays out as one short line of what happens, an icon over their head, a quiet chip when how
// you stand changed, and only now and then a few of their own words (a quote: the line the old talk would have said, short
// lines only, not again too soon with the same person). Your own words are never written out. Story moments (a chapter of their
// life, a dilemma, a scene that comes to you) keep their words, in one page: what happens, then their words as one quote.
// Setting: state.settings.talk = 'shown' (the default when world.chill exists) or 'spoken' (the old way, every word).
//   G.chill.on()                       shown mode is on
//   G.chill.beat(npc, act, o)          a beat for ui.converse ({ shown, quote }): o = { ok, k (which list), quote (a candidate
//                                      line of theirs), rate, force (no gap), words (longest quote), shown (the line itself),
//                                      after (a sentence added to it), emote (null: none; undefined: the act's own), x, what }
//   G.chill.show(npc, act, o, mood)    the beat in the talk box, with the main menu under it (or o.menu)
//   G.chill.speech(npc, t)             only the spoken part of a line (narration and lines naming the speaker left out), or ''
// The talkMenu hook (priority -30: after every feature has added to the box, before SPEECH remembers it) puts every talk box in
// shown form: the chip from how you stood when the last box with them opened; on the main menu, words a feature tacked onto
// the hello become the quote if short, or wait; anywhere else, narration joins the shown line and their words become one quote
// on one page (all of them, unless pace.story says fewer: a secret or a choice is never cut short), and your words are left out. The bubble hook turns most small talk between other people
// into icons (dots, a smile, a laugh), the words only now and then.
import { pick, chance } from '../core/util.js';

export function makeChill(G) {
  const { world, clock } = G, D = world.chill;
  if (!D) return null;
  const P = D.pace || {}, A = D.acts || {};
  const S = () => (G.state.chill ||= { q: {} });
  const on = () => (G.state.settings?.talk || 'shown') !== 'spoken';
  const me = () => G.me(), rel = (a, b) => G.social.rel(a, b);
  const cap = s => (s ? String(s).charAt(0).toUpperCase() + String(s).slice(1) : s);
  const adult = p => (p?.def?.age || 30) >= 18;
  const pron = p => { const s = p?.def?.look?.sex; const n = p?.short || '';
    return s === 'f' ? { they: 'she', them: 'her', their: 'her', theirs: 'hers' } : s === 'm' ? { they: 'he', them: 'him', their: 'his', theirs: 'his' } : { they: n, them: n, their: n + '\'s', theirs: n + '\'s' }; };
  const fillV = (t, v) => String(t ?? '').replace(/\{(\w+)\}/g, (s, k) => { if (v[k] != null) return v[k]; const l = k.charAt(0).toLowerCase() + k.slice(1); return v[l] != null ? cap(String(v[l])) : s; });
  const vars = (npc, o = {}) => ({ who: npc.short, ...pron(npc), x: o.x || '', what: o.what || '', ...(o.vars || {}) });
  // how they stand with you, in the words the data uses
  function stance(npc) { const m = me(), R = rel(npc.id, m.id);
    if (!R.met) return 'stranger'; if (R.f <= -15) return 'rival'; if (R.r >= 45 || R.dating || R.lovers || R.engaged) return 'love';
    if (R.f >= 50) return 'close'; if (R.f >= 15 || R.years) return 'friend'; return 'known'; }
  // a line from a list: for this stance (`s`), pose (`pose`), grown-ups only (`adult`), then the place and the hour (voice tags)
  function one(list, v, npc, st) { const m = me(), sit = npc && (npc.sitting || /^(sit|eat)$/.test(npc.pose)), pose = sit ? 'sit' : ['lie', 'sleep'].includes(npc?.pose) ? 'lie' : npc?.pose === 'swim' ? 'swim' : 'stand'; // in the sea, no arm through yours
    const L = [].concat(list || []).filter(x => x && (typeof x === 'string' || ((!x.s || [].concat(x.s).includes(st)) && (!x.pose || [].concat(x.pose).includes(pose)) && (!x.adult || (adult(npc) && adult(m)))))); if (!L.length) return '';
    // a tagged line only where it fits (never by chance when nothing fits: then an untagged one)
    const t = G.voice?.choose ? G.voice.choose(L, {}, false, { again: P.rotate ?? 120 }) : null, plain = L.filter(x => typeof x === 'string');
    const out = t || (plain.length ? pick(plain) : (x => (typeof x === 'string' ? x : x.t))(pick(L))); G.voice?.said?.(out); // rotates: not the same line again for a while
    return fillV(out, v); }
  const traits = p => [...(p.def.personality || []), ...(p.def.traits || [])];
  function topic(npc, v) { const fromLikes = traits(npc).flatMap(t => D.likes?.[t] || []);
    return fillV(fromLikes.length && chance(.35) ? pick(fromLikes) : one(D.topics, v, npc, stance(npc)) || 'the summer', v); }
  function life(npc, v) { const fromLikes = traits(npc).flatMap(t => D.lifeLikes?.[t] || []);
    return fillV(fromLikes.length && chance(.5) ? pick(fromLikes) : pick(D.life || ['the summer']), v); }
  // narration: a line naming the speaker (SPEECH never has anyone name themselves), or one that begins like a stage direction
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const narration = (npc, t) => [npc?.short, npc?.name].filter(Boolean).some(x => new RegExp('\\b' + esc(x) + '\\b').test(t)) || /^(She|He|Both of you|Neither of you|Somewhere|A long|The room|The noise|For a moment)\b/.test(t);
  // the spoken part of a line: what is in quotes, if anything is; else the line, unless it is narration
  function speech(npc, t) { t = String(t || '').trim(); if (!t || /^(…|\.\.\.)$/.test(t)) return '';
    const q = [...t.matchAll(/[“"]([^”"]{2,})[”"]/g)].map(x => x[1].trim()); if (q.length) return q.join(' ');
    return narration(npc, t) ? '' : t; }
  // a quote: their own words, short, and not too often with the same person
  function quoteOk(npc, t, rate, o = {}) { t = speech(npc, t); if (!t) return null; if (t.split(/\s+/).length > (o.words || P.words || 16)) return null;
    const k = npc.id + '|' + me().id, last = S().q[k]; if (!o.force && last != null && clock.time - last < (P.gap ?? 40) && clock.time >= last) return null;
    if (!chance(rate)) return null; S().q[k] = clock.time; return t; }
  const snap = npc => { const R = rel(npc.id, me().id); return { f: R.f, r: R.r }; };
  function chips(npc, before) { if (!before) return []; const R = rel(npc.id, me().id), C = D.chips || {}, out = [];
    if (R.r - before.r >= 1) out.push(['spark', C.spark]); else if (R.r - before.r <= -2) out.push(['cold', C.cold]);
    if (R.f - before.f >= 1) out.push(['up', C.up]); else if (R.f - before.f <= -1) out.push(['down', C.down]);
    return out.filter(x => x[1]); }
  function beat(npc, act, o = {}) { const a = A[act] || {}, st = stance(npc), v = vars(npc, o);
    v.topic = topic(npc, v); v.life = life(npc, v);
    const key = o.k || (act === 'hello' ? (o.again ? 'again' : st) : o.ok === false ? 'no' : 'yes');
    const list = a[key] || (act === 'hello' ? a.known : a.yes);
    let shown = o.shown || one(list, v, npc, st); if (o.after) shown = (shown + ' ' + String(o.after).trim()).trim();
    const em = o.emote !== undefined ? o.emote : act === 'hello' && (npc.mood ?? 60) < 30 ? null /* no heart from someone sad */ : a.emote?.[key]; if (em) G.emote?.(npc, em, 2600);
    const quote = o.quote ? quoteOk(npc, o.quote, o.rate ?? (act === 'hello' ? P.hello ?? .35 : P.quote ?? .3), o) : null;
    return { shown, quote, before: o.before, who: npc.short }; } // the chips are worked out as the box opens (below)
  function show(npc, act, o = {}, mood) { const b = beat(npc, act, o);
    G.ui.converse(npc, mood || G.social.moodOf(npc, me()), [b], o.menu || G.social.menu(npc)); return b; }
  // every talk box, shown
  const seen = {}; // how you stood with them when the last box with them opened
  G.on?.('talkMenu', c => { const npc = c.npc; if (!npc || npc.playing || !Array.isArray(c.lines)) return; const base = seen[npc.id]; seen[npc.id] = snap(npc); if (!on()) return;
    const ch = c.choices || [], main = ch.some(x => x.t === 'Chat') && ch.some(x => x.t === 'Goodbye');
    let b = c.lines.find(l => l?.shown != null); const rest = c.lines.filter(l => l !== b);
    const theirs = rest.filter(l => !(Array.isArray(l) && l[0] === 1)).map(l => (Array.isArray(l) ? l[1] : l)).filter(x => typeof x === 'string' && x.trim() && !x.startsWith(npc.name + ' · ')); // not the menu's own header (Back)
    if (b && main) { if (!b.quote && c.open && theirs.length) b.quote = quoteOk(npc, theirs[theirs.length - 1], .5); } // a hello's extras: the quote, or they wait
    else if (theirs.length) { b ||= { shown: '', quote: null, who: npc.short }; const n = theirs.filter(t => narration(npc, t) && !/[“"]/.test(t)), s = theirs.map(t => speech(npc, t)).filter(Boolean);
      if (n.length && !b.shown) b.shown = n.slice(-1)[0]; b.quote = [b.quote, ...s].filter(Boolean).slice(-(P.story ?? 0)).join(' ') || null; }
    if (!b) return; if (!b.chips) b.chips = chips(npc, b.before || base); c.lines = [b]; }, { priority: -30, name: 'chill' });
  // small talk between other people: mostly icons, the words now and then
  G.on?.('bubble', b => { if (!b || !on() || !(b.pair || b.chat) || !b.small || b._chill) return b; if (chance(P.overheard ?? .25)) { b._chill = 1; return b; }
    const [x, y] = b.pair || [b.p], ks = D.bubbles || ['dots', 'smile', 'note']; G.emote?.(b.p, pick(ks), 2400); const o = b.p === x ? y : x;
    if (o && (b.next || []).length) setTimeout(() => G.emote?.(o, pick(ks), 2200), 1600); return null; }, { priority: -50, name: 'chill:bubbles' }); // last: whatever else shapes a bubble has had its turn
  // their question's answers as tones you choose, not words you say (TALK)
  const toneWord = (k, npc) => fillV(D.tones?.[k] || k, vars(npc));
  // a choice's short action label (`act`), filled for them: what the box shows in place of your words
  const label = (npc, t) => (t ? fillV(t, vars(npc)) : undefined);
  return { on, stance, beat, snap, show, speech, toneWord, label, words: D.words || {}, choices: D.choices || {} };
}
