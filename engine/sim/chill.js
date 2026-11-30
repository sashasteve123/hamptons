// Chill: conversations shown, not spoken (CHILL). World-agnostic: every word is in world.chill (see the world's SCHEMA.md).
// A social action (chat, ask about their life, compliment, a joke, a flirt, the hello itself) plays out the Sims' way: one short
// line of what happens, an icon over their head, a quiet chip if how you stand changed, and only now and then a few of their own
// words (a quote, from the line the old talk would have said, short lines only, not again too soon with the same person). The
// words are left to the player's imagination. Story moments (a question with its own answers, a chapter, a dilemma) keep their
// words. Setting: state.settings.talk = 'shown' (the default when world.chill exists) or 'spoken' (the old way, every word).
//   G.chill.on()                       shown mode is on
//   G.chill.beat(npc, act, o)          { shown, quote, chips } for ui.converse: o = { ok, quote (a candidate line), before }
//   G.chill.snap(npc)                  how you stand now (pass as o.before, so the chip shows the change)
//   G.chill.show(npc, act, o, mood)    the beat in the talk box, with the main menu under it
// The talkMenu hook (priority -30, after every feature has added to the box, before SPEECH remembers it) quiets a hello: words a
// feature tacked onto it become the quote if there isn't one, or wait; a box whose choices are a feature's own question is left as written.
import { pick, fill, chance } from '../core/util.js';

export function makeChill(G) {
  const { world, clock } = G, D = world.chill;
  if (!D) return null;
  const P = D.pace || {}, A = D.acts || {};
  const S = () => (G.state.chill ||= { q: {} });
  const on = () => (G.state.settings?.talk || 'shown') !== 'spoken';
  const me = () => G.me(), rel = (a, b) => G.social.rel(a, b);
  const cap = s => (s ? String(s).charAt(0).toUpperCase() + String(s).slice(1) : s);
  const pron = p => { const s = p?.def?.look?.sex; const n = p?.short || '';
    return s === 'f' ? { they: 'she', them: 'her', their: 'her', theirs: 'hers' } : s === 'm' ? { they: 'he', them: 'him', their: 'his', theirs: 'his' } : { they: n, them: n, their: n + '\'s', theirs: n + '\'s' }; };
  const fillV = (t, v) => String(t ?? '').replace(/\{(\w+)\}/g, (s, k) => { if (v[k] != null) return v[k]; const l = k.charAt(0).toLowerCase() + k.slice(1); return v[l] != null ? cap(String(v[l])) : s; });
  // how they stand with you, in the words the data uses
  function stance(npc) { const m = me(), R = rel(npc.id, m.id);
    if (!R.met) return 'stranger'; if (R.f <= -15) return 'rival'; if (R.r >= 45 || R.dating || R.lovers || R.engaged) return 'love';
    if (R.f >= 50) return 'close'; if (R.f >= 15) return 'friend'; return 'known'; }
  // a line from a list: by stance (`s`), then the place and hour (G.voice.pick honours the voice tags)
  function one(list, v, st) { const L = [].concat(list || []).filter(x => x && (typeof x === 'string' || !x.s || [].concat(x.s).includes(st))); if (!L.length) return '';
    const t = G.voice?.pick ? G.voice.pick(L.map(x => (typeof x === 'string' ? x : { ...x, t: x.t })), {}) : null;
    return fillV(t || (typeof L[0] === 'string' ? pick(L) : pick(L).t), v); }
  const traits = p => [...(p.def.personality || []), ...(p.def.traits || [])];
  function topic(npc, v) { const fromLikes = traits(npc).flatMap(t => D.likes?.[t] || []);
    return fillV(fromLikes.length && chance(.35) ? pick(fromLikes) : one(D.topics, v) || 'the summer', v); }
  function life(npc, v) { const fromLikes = traits(npc).flatMap(t => D.lifeLikes?.[t] || []);
    return fillV(fromLikes.length && chance(.5) ? pick(fromLikes) : pick(D.life || ['the summer']), v); }
  // a quote: their own words, short, and not too often with the same person
  const words = t => String(t || '').replace(/^["“]|["”]$/g, '').trim();
  function quoteOk(npc, t, rate) { t = words(t); if (!t || t === '…') return null; if (t.split(/\s+/).length > (P.words || 16)) return null;
    const k = npc.id + '|' + me().id, last = S().q[k]; if (last != null && clock.time - last < (P.gap ?? 40) && clock.time >= last) return null;
    if (!chance(rate)) return null; S().q[k] = clock.time; return t; }
  const snap = npc => { const R = rel(npc.id, me().id); return { f: R.f, r: R.r }; };
  function chips(npc, before) { if (!before) return []; const R = rel(npc.id, me().id), C = D.chips || {}, out = [];
    if (R.r - before.r >= 1) out.push(['spark', C.spark]); else if (R.r - before.r <= -2) out.push(['cold', C.cold]);
    if (R.f - before.f >= 1) out.push(['up', C.up]); else if (R.f - before.f <= -1) out.push(['down', C.down]);
    return out.filter(x => x[1]); }
  function beat(npc, act, o = {}) { const a = A[act] || {}, st = stance(npc), v = { who: npc.short, ...pron(npc) };
    v.topic = topic(npc, v); v.life = life(npc, v);
    const list = act === 'hello' ? (o.again ? a.again : a[st]) || a.known : a[o.ok === false ? 'no' : 'yes'];
    const shown = o.shown || one(list, v, st);
    const ek = act === 'hello' ? (o.again ? 'again' : st) : o.ok === false ? 'no' : 'yes', em = o.emote !== undefined ? o.emote : a.emote?.[ek];
    if (em) G.emote?.(npc, em, 2600);
    const quote = o.quote ? quoteOk(npc, o.quote, o.rate ?? (act === 'hello' ? P.hello ?? .35 : P.quote ?? .3)) : null;
    return { shown, quote, before: o.before, who: npc.short }; } // the chips are worked out as the box opens (below), after the action's own change
  function show(npc, act, o = {}, mood) { const b = beat(npc, act, o);
    G.ui.converse(npc, mood || G.social.moodOf(npc, me()), [b], o.menu || G.social.menu(npc)); return b; }
  // the hello, quieted: whatever a feature added to it (their duties, family, a plan) becomes the quote, if short, or waits
  G.on?.('talkMenu', c => { if (!on() || !Array.isArray(c.lines) || !c.lines[0]?.shown) return; const b = c.lines[0], ch = c.choices || []; if (b.before && c.npc && !b.chips) b.chips = chips(c.npc, b.before);
    if (!(ch.some(x => x.t === 'Chat') && ch.some(x => x.t === 'Goodbye'))) return; // a feature's own question: its words stay
    const rest = c.lines.slice(1).filter(l => !Array.isArray(l) || l[0] !== 1).map(l => (Array.isArray(l) ? l[1] : l)).filter(x => typeof x === 'string');
    if (!b.quote && c.open && rest.length && c.npc) b.quote = quoteOk(c.npc, rest[rest.length - 1], .5);
    c.lines = [b]; }, { priority: -30, name: 'chill' });
  return { on, stance, beat, snap, show, words: D.words || {} };
}
