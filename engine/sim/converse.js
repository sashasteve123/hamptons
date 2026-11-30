// Talk: a shorter talk menu, and conversations with some back-and-forth. World-agnostic: every word is in world.converse
// (see the world's SCHEMA.md, "converse.js"). It joins the game through a hook and one call:
//  - ui.converse calls `shape(npc, choices)` after the 'talkMenu' hook has run (so every feature's items are there, and a
//    test's own hook sees the whole list): a main talk menu (it has Chat and Goodbye) shows the few choices that fit this
//    person, their mood and the moment first (a plan happening now, a talk that mends a sulk, "You seem far away", their
//    summer's question, a lore chapter that is due, a flirt if you're seeing each other, a drink at a bar, a dance), then
//    "More…", which opens the rest in groups (Talk, Together, Romance, Friends, Trouble). What is on top is kept for the
//    conversation (`state.converse.top`), so nothing reshuffles while you look; something urgent may still join it.
//  - 'talkMenu' (priority 9, after LORE wraps Chat and before SKILLS' charm): Chat sometimes becomes a conversation that
//    branches. They ask you something (their own question, or one on a topic: the season, your family, who you came with,
//    what you think of someone in the room, what you want, the sea), you answer in a tone (warm, teasing, honest, cool),
//    and how it lands (their nature, how you stand, what they think of whoever you talked about) shapes their reply and
//    their feelings. It may turn: a flirt, a chapter of their story (LORE), their summer (ARCS), your inside joke
//    (FRIENDS), or a second question. Answers are remembered (`state.converse.ans`) and come back days later ("You said…").
// Saved in state.converse = { ans: { 'npc|me': { qid: { k: tone, t, g, cb } } }, last: { 'npc|me': time }, top: { npcId: {
// keys, t, sc } } }. Old saves have none of it.
import { pick, fill, chance, clamp, strHash } from '../core/util.js';

export function makeConverse(G) {
  const { world, clock } = G, D = world.converse;
  if (!D) return null;
  const M = D.menu || {}, P = D.pace || {}, TONES = ['warm', 'tease', 'honest', 'cool'];
  const S = () => { const s = (G.state.converse ||= {}); s.ans ||= {}; s.last ||= {}; s.top ||= {}; return s; };
  const me = () => G.me(), rel = (a, b) => G.social.rel(a, b), pk = (a, b) => a + '|' + b;
  const adult = p => (p?.def?.age || 30) >= 18;
  const cap = s => (s ? String(s).charAt(0).toUpperCase() + String(s).slice(1) : s);
  const pron = p => { const s = p?.def?.look?.sex || p?.sex; return s === 'f' ? { they: 'she', them: 'her', their: 'her' } : s === 'm' ? { they: 'he', them: 'him', their: 'his' } : { they: p?.short || 'they', them: p?.short || 'them', their: (p?.short || 'their') + '\'s' }; };
  const fillV = (t, v) => String(t ?? '').replace(/\{(\w+)\}/g, (s, k) => { if (v[k] != null) return v[k]; const l = k.charAt(0).toLowerCase() + k.slice(1); return v[l] != null ? cap(String(v[l])) : s; });
  // SPEECH: with a speaker, the line that fits their moment and isn't the one they just said (G.voice.speak); else any
  const one = (x, v, p) => { const a = [].concat(x || []).filter(Boolean); if (!a.length) return ''; if (p && G.voice?.speak) { const t = G.voice.speak(p, a.map(y => fillV(typeof y === 'string' ? y : y.t, v)), {}); if (t) return t; } return fillV(pick(a), v); };
  const fit = (x, v, p) => { const a = [].concat(x || []).filter(Boolean).map(y => fillV(typeof y === 'string' ? y : y.t, v)); return !a.length ? '' : G.voice?.speak ? G.voice.speak(p, a, {}) || '' : pick(a); }; // SPEECH: only if it fits
  const sense = (t, p) => !t || !G.social?.sensible || G.social.sensible(t, p);
  // a line that names whoever you are, as if you weren't there ("Grant's shirts" said by Grant), isn't said
  const third = (t, v) => { const n = me()?.short; return !!n && new RegExp('\\b' + n + '\\b').test(fillV(t, v || {})) && !/\{name\}/.test(t); };

  // =================================================================================================== the menu
  // which group a choice belongs to, and how well it fits this moment (0: it waits under More…)
  const GROUPS = M.groups || { talk: 'Talk', together: 'Together', romance: 'Romance', friends: 'Friends', trouble: 'Trouble', you: '' };
  const RX = (M.match || []).map(([re, g, key]) => [new RegExp(re), g, key]);
  function kind(c) {
    if (c._g) return [c._g, c._k || c.t];
    if (c._mood) return ['talk', 'mood']; if (c._arc) return ['talk', 'arc'];
    for (const [re, g, key] of RX) if (re.test(c.t)) return [g, key || c.t.replace(/ · .*$/, '')];
    return ['talk', c.t.replace(/ · .*$/, '')];
  }
  function score(npc, c, key) {
    const m = me(), R = rel(npc.id, m.id), h = clock.hour(), Sc = M.score || {};
    switch (key) {
      case 'plan': return 100; case 'mend': return 96; case 'mood': return 92; case 'arc': return 82;
      case 'chat': return 60;
      case 'life': return G.lore?.due?.(npc) ? 64 : !R.met || R.f < 10 ? 34 : 12;
      case 'flirt': return R.dating || R.lovers ? 74 : R.r >= 45 ? 58 : 0;
      case 'romance': return R.r >= 20 ? 28 : 6;
      case 'drink': return (h >= 17 || h < 3) ? 68 : 22;
      case 'dance': return 66;
      case 'night': return 54;
      case 'follow': return npc.follow === m.id ? 52 : R.f >= 30 || R.r >= 30 ? 26 : 14;
      case 'compliment': return R.f < 15 ? 36 : 14;
      case 'gossip': return R.f >= 30 ? 38 : 18;
      case 'plan_make': return R.f >= 30 || R.r >= 25 ? 44 : 20;
      case 'friends': return G.friends?.hurtOf?.(npc) ? 70 : (G.friends?.stage?.(npc, m) || 0) >= 3 ? 40 : 24;
      case 'gift': return R.f >= 20 ? 24 : 16;
      case 'quarrel': return R.f <= -20 ? 48 : 0;
      case 'recipe': return 20;
      case 'sloane': case 'play': return 0;
    }
    return Sc[key] ?? 16;
  }
  function shape(npc, choices) {
    if (!npc || !Array.isArray(choices) || npc.playing) return choices;
    const chat = D.words?.chat || 'Chat', bye = D.words?.goodbye || 'Goodbye';
    if (!choices.some(c => c.t === chat) || !choices.some(c => c.t === bye) || choices.some(c => c._more || c._toggle) || G.state.callWith === npc.id) return choices;
    const m = me(), R = rel(npc.id, m.id), list = choices.filter(c => c.t !== bye), goodbye = choices.find(c => c.t === bye);
    // a flirt, one tap away, when you're seeing each other (Romance… still has it all)
    if (G.romance?.flirtMenu && adult(npc) && adult(m) && (R.dating || R.lovers || R.r >= 45) && !list.some(c => c._k === 'flirt')) {
      const back = () => G.ui.converse(npc, 'flirt', [`${npc.name} · ${G.social.header(npc, m)}`], G.social.menu(npc));
      const i = list.findIndex(c => /^Romance/.test(c.t)); const it = { t: M.flirt || 'Flirt…', _g: 'romance', _k: 'flirt', f: () => G.romance.flirtMenu(npc, back) };
      list.splice(i >= 0 ? i : list.length, 0, it); }
    const info = list.map((c, i) => { const [g, key] = kind(c); return { c, i, g, key, s: score(npc, c, key) }; });
    // what was on top a moment ago stays there (same person, same room, within the hour); something urgent may join it
    const s = S(), was = s.top[npc.id], fresh = !was || was.sc !== npc.scene || clock.time - was.t > (P.keepTop ?? 45);
    const N = P.top ?? 4; let keys;
    const ranked = info.filter(x => x.s >= (P.topMin ?? 20)).sort((a, b) => b.s - a.s || a.i - b.i);
    if (fresh) keys = ranked.slice(0, N).map(x => x.key);
    else { keys = was.keys.filter(k => info.some(x => x.key === k)); for (const x of ranked) if (x.s >= 80 && !keys.includes(x.key)) keys.unshift(x.key); // a plan comes due, a mood shows
      if (keys.length < 2) for (const x of ranked) if (keys.length < N && !keys.includes(x.key)) keys.push(x.key); }
    if (!keys.includes('chat')) keys.splice(Math.min(keys.length, N - 1), keys.length >= N ? 1 : 0, 'chat');
    s.top[npc.id] = { keys, t: Math.round(clock.time), sc: npc.scene };
    for (const id in s.top) if (clock.time - s.top[id].t > 1440) delete s.top[id];
    const top = keys.map(k => info.find(x => x.key === k)).filter(Boolean), rest = info.filter(x => !top.includes(x));
    if (!rest.length) return [...top.map(x => x.c), goodbye].filter(Boolean);
    const order = Object.keys(GROUPS);
    rest.sort((a, b) => (order.indexOf(a.g) + 99) % 99 - (order.indexOf(b.g) + 99) % 99 || a.i - b.i);
    return [...top.map(x => x.c), { t: M.more || 'More…', _toggle: 1, f: () => {} }, goodbye, ...rest.map(x => ({ ...x.c, _more: GROUPS[x.g] ?? x.g }))].filter(Boolean);
  }

  // =================================================================================================== conversations
  const own = npc => D.people?.[npc.id] || null;
  const roleVoice = npc => { const r = npc.def.role; for (const [k, v] of Object.entries(D.roles || {})) if ((v.roles || []).includes(r)) return v; return D.roles?._ || null; };
  const skip = npc => npc.extra || npc.playing || (world.lore?.bg?.skip || []).includes(npc.id) || (D.skip || []).includes(npc.id);
  const asked = (npc, m) => (S().ans[pk(npc.id, m.id)] ||= {});
  const kin = (a, b) => { const t = G.social.tie?.(a.id, b.id) || ''; if (D.kinTie && new RegExp(D.kinTie, 'i').test(t)) return true; return a.name.includes(' ') && b.name.includes(' ') && a.name.split(' ').pop() === b.name.split(' ').pop(); };
  const here = (npc, m) => G.peopleHere().filter(p => p !== m && p !== npc && !p.extra && p.pose !== 'sleep');
  const metBoth = (npc, m, x) => (rel(m.id, x.id).met || rel(x.id, m.id).met) && (rel(npc.id, x.id).met || rel(x.id, npc.id).met);
  function companion(npc, m) {
    const f = Object.values(G.people).find(p => p.follow === m.id && p !== npc && p.scene === m.scene); if (f) return f;
    const pid = G.social.partnerOf?.(m.id), p = pid && G.people[pid]; return p && p !== npc && p.scene === m.scene ? p : null; }
  // who they might ask your view of: someone here you both know (the cast first), else someone they have a view of
  function subject(npc, m) {
    const done = asked(npc, m), ok = x => x && x !== npc && x !== m && !x.playing && !done['think:' + x.id] && metBoth(npc, m, x) && !(D.skip || []).includes(x.id);
    const near = here(npc, m).filter(ok).sort((a, b) => (b.def.core ? 1 : 0) - (a.def.core ? 1 : 0)); if (near.length) return near[0];
    const O = world.lore?.people?.[npc.id]?.opinions || {}; const ids = Object.keys(O).map(id => G.people[id]).filter(ok); return ids.length ? pick(ids) : null; }
  function varsFor(npc, m, x) { const v = { name: m.short, me: npc.short, season: clock.season(), place: G.placeName?.() || '' }; if (x) { const o = pron(x); Object.assign(v, { x: x.short, ...o }); } return v; }

  // the question they ask: their own first (once), else a topic that fits who you are to each other, here and now
  function question(npc, m, want) {
    const done = asked(npc, m), R = rel(npc.id, m.id), O = own(npc), T = D.topics || {};
    for (const q of O?.own || []) if ((!want || want === q.id) && !done[q.id] && R.f >= (q.f ?? -5) && (!q.r || R.r >= q.r)) { const v = varsFor(npc, m); const t = fillV(q.q, v); if (sense(t, npc)) return { id: q.id, text: t, q, v }; }
    const atHome = G.atHome(npc) || G.atHome(m), opts = [];
    for (const [k, d] of Object.entries(T)) {
      if (want && want !== k) continue; if (done[k] && k !== 'think') continue; if (d.f != null && R.f < d.f) continue; if (d.adult && !(adult(npc) && adult(m))) continue;
      if (d.notKin && kin(npc, m)) continue; if (d.away && atHome) continue; if (d.seasons && !d.seasons.includes(clock.season())) continue;
      let x = null, form = null; if (k === 'think') { x = subject(npc, m); if (!x) continue; }
      if (k === 'came') { x = companion(npc, m); form = x ? 'with' : 'alone'; }
      const v = varsFor(npc, m, x), qs = O?.q?.[k] ? [O.q[k]] : [...[].concat(roleVoice(npc)?.q?.[k] || []), ...[].concat(d.q || [])], text = fit(qs, v, npc) || fillV(pick(qs) || '', v); // SPEECH: their words, or their role's and anyone's, whichever wasn't just asked
      if (!text || !sense(text, npc)) continue;
      opts.push({ id: k === 'think' ? 'think:' + x.id : k, topic: k, text, d, x, form, v, w: d.w ?? 1 }); }
    if (!opts.length) return null;
    const tot = opts.reduce((a, o) => a + o.w, 0); let r = Math.random() * tot; for (const o of opts) if ((r -= o.w) <= 0) return o; return opts[0];
  }
  // your answers, one per tone
  function answers(q) {
    const set = q.q ? q.q.a : q.form ? q.d.a?.[q.form] : q.d.a;
    return TONES.map(k => { const a = [].concat(set?.[k] || []).filter(x => x && !third(typeof x === 'string' ? x : x.t, q.v)); if (!a.length) return null; const x = a[strHash(q.id + k + clock.dayIndex()) % a.length]; const o = typeof x === 'string' ? { t: x } : x; return { k, t: fillV(o.t, q.v), g: o.g ? fillV(o.g, q.v) : '' }; }).filter(Boolean);
  }
  // how a tone lands: their nature, how you stand, their mood, drink; for "what do you think of…", what they think of them
  function land(npc, m, tone, q) {
    let s = 0; const L = D.likes || {}, St = D.stance || {}, R = rel(npc.id, m.id);
    for (const t of npc.def.personality || []) s += L[t]?.[tone] || 0;
    if (!(npc.def.personality || []).length) s += roleVoice(npc)?.likes?.[tone] || 0;
    s += (R.f <= -20 ? St.rival : R.f < 10 ? St.stranger : R.f >= 50 ? St.close : St.friend)?.[tone] || 0;
    if ((npc.drunk || 0) > 40) s += St.drunk?.[tone] || 0;
    if ((npc.mood ?? 60) < 30) s += St.low?.[tone] || 0;
    s += q?.q?.likes?.[tone] || q?.d?.likes?.[tone] || 0;
    if (q?.topic === 'think' && q.x) { const fond = rel(npc.id, q.x.id).f, lean = { warm: 1, tease: 0, honest: 0, cool: -1 }[tone];
      if (fond >= 40) s += lean > 0 ? 2 : lean < 0 ? -3 : 0; else if (fond <= -20) s += lean < 0 ? 2 : lean > 0 ? -2 : 1; }
    return s >= (P.good ?? 1.5) ? 'good' : s <= (P.bad ?? -1.5) ? 'bad' : 'ok';
  }
  function reaction(npc, m, tone, verdict, q) {
    const v = q?.v || varsFor(npc, m), O = own(npc), RV = roleVoice(npc);
    if (q?.topic === 'think' && q.x) { const fond = rel(npc.id, q.x.id).f, T = D.think || {}; const lean = { warm: 1, cool: -1 }[tone] || 0;
      let t = fond >= 40 && lean < 0 ? one(T.defend, v, npc) : fond <= -20 && lean > 0 ? one(T.doubt, v, npc) : fond <= -20 && lean < 0 ? one(T.agree, v, npc) : '';
      const op = verdict !== 'bad' && rel(npc.id, m.id).f >= (world.lore?.pace?.opinionF ?? 5) && world.lore?.people?.[npc.id]?.opinions?.[q.x.id];
      if (op && chance(.6)) t = (t ? t + ' ' : '') + fillV(op, { ...v, name: m.short });
      if (t) return t; }
    const qr = q?.q?.react?.[tone]; if (qr && verdict !== 'bad' && !third(qr, v)) return one(qr, v, npc);
    if (verdict === 'ok' && chance(.5)) return one(D.react?.ok?.[tone], v, npc) || one(O?.react?.[tone]?.[0], v, npc);
    const i = verdict === 'bad' ? 1 : 0, mine = [O?.react?.[tone]?.[i], RV?.react?.[tone]?.[i]].find(t => t && !third(t, v));
    return (mine && fillV(mine, v)) || one(D.react?.[tone]?.[verdict === 'bad' ? 'bad' : 'good'], v, npc) || '…';
  }
  const faceFor = verdict => (verdict === 'bad' ? 'neutral' : 'smile');
  function effect(npc, m, tone, verdict) {
    const R = rel(npc.id, m.id), E = D.effects || {}, e = E[verdict] || {};
    const df = (e.f ?? (verdict === 'good' ? 3 : verdict === 'bad' ? -2 : 1)) + (verdict === 'good' && tone === 'honest' ? (E.honestBonus ?? 1) : 0);
    const dr = verdict === 'good' && tone === 'tease' && R.r >= 15 && adult(npc) && adult(m) ? (E.teaseR ?? 2) : verdict === 'good' && tone === 'warm' && R.r >= 30 ? 1 : 0;
    G.social.bump(npc.id, m.id, df, dr); npc.mood = clamp((npc.mood ?? 60) + (verdict === 'good' ? 4 : verdict === 'bad' ? -3 : 1), 0, 100);
    G.emote?.(npc, verdict === 'bad' ? (tone === 'cool' ? 'dots' : 'cross') : dr > 0 ? 'heart' : verdict === 'good' ? (tone === 'tease' ? 'laugh' : 'smile') : 'smile', 2000); // CHILL: a laugh, not a music note
    if (verdict !== 'bad') G.skills?.practise?.('charm', verdict === 'good' ? 1.2 : .5, m);
    if (verdict === 'good' && tone === 'honest') G.arcs?.addTrust?.(npc.id, E.honestTrust ?? 1);
  }
  const toMenu = (npc, mood, lines) => G.ui.converse(npc, mood, lines, G.social.menu(npc));
  const W = D.words || {};
  function ask(npc, q, beat = 1, pre = []) {
    const m = me(), as = answers(q); if (as.length < 2) return false;
    const CH = G.chill?.on(); // CHILL: their question in their words (the moment they really say something), your answer a tone, not words
    const choices = as.map(a => ({ t: CH ? G.chill.toneWord(a.k, npc) : a.t, tone: CH ? undefined : a.k, f: () => answer(npc, q, a, beat) }));
    choices.push({ t: W.never || 'Never mind', f: () => (CH ? G.chill.show(npc, 'never', {}) : toMenu(npc, G.social.moodOf(npc, m), [one(D.react?.never, varsFor(npc, m), npc) || '…'])) });
    G.ui.converse(npc, G.social.moodOf(npc, m), CH ? [G.chill.beat(npc, 'ask', { quote: q.text, rate: 1, force: true, words: 40, emote: pre.length ? null : undefined, shown: pre.find(l => l?.shown)?.shown })] : [...pre, q.text], choices); return true;
  }
  function answer(npc, q, a, beat) {
    const m = me(), verdict = land(npc, m, a.k, q), done = asked(npc, m);
    effect(npc, m, a.k, verdict);
    done[q.id] = { k: a.k, t: Math.round(clock.time), g: a.g || '', top: q.topic || 'own' }; prune(npc, m);
    if (q.topic === 'think' && q.x && a.k === 'cool' && verdict === 'good') { const R = rel(npc.id, q.x.id); R.f = clamp(R.f - 2, -100, 100); }
    let lines = [[1, a.t], reaction(npc, m, a.k, verdict, q)];
    const tn = verdict === 'bad' ? null : turn(npc, m, a.k, verdict, beat);
    if (G.chill?.on()) { const b = G.chill.beat(npc, 'answer', { k: verdict, quote: tn ? tn.line : lines[1], rate: tn ? 1 : .45, force: !!tn, words: tn ? 40 : 16 }); lines = [b]; if (tn) return G.ui.converse(npc, tn.mood || faceFor(verdict, a.k), lines, tn.choices); } // CHILL: how it landed, shown; where it turns, their words
    if (tn) { lines.push(tn.line); return G.ui.converse(npc, tn.mood || faceFor(verdict, a.k), lines, tn.choices); }
    if (verdict === 'good' && beat < (P.beats ?? 2) && chance(P.again ?? .4)) { const q2 = question(npc, m); if (q2 && q2.topic !== q.topic) { const pre = [lines[0], lines[1], one(D.then, varsFor(npc, m), npc)].filter(Boolean); /* their reply, then (a bridge, if D.then has one) the next question */ return ask(npc, q2, beat + 1, pre) || toMenu(npc, faceFor(verdict, a.k), lines); } }
    toMenu(npc, faceFor(verdict, a.k), lines);
  }
  // where a good answer can lead: a flirt, a chapter of their story, their summer, your joke
  function turn(npc, m, tone, verdict, beat) {
    const R = rel(npc.id, m.id), O = own(npc), v = varsFor(npc, m), Tn = D.turn || {}, back = () => toMenu(npc, 'smile', [one(Tn.later, v, npc) || '…']);
    const opts = [];
    if (verdict === 'good' && (tone === 'warm' || tone === 'tease') && adult(npc) && adult(m) && (R.dating || R.lovers || R.r >= (Tn.flirtR ?? 30)) && [null, undefined, m.id].includes(G.social.partnerOf?.(npc.id)))
      opts.push(['flirt', Tn.flirtOdds ?? .6, () => { const line = (O?.flirt && fit(O.flirt, v, npc)) || G.social.line?.(npc, 'flirt.yes', v) || one(Tn.flirt, v, npc);
        return { line, mood: 'flirt', choices: [{ t: Tn.flirtBack || 'Flirt back…', f: () => (G.romance?.flirtMenu ? G.romance.flirtMenu(npc, back) : back()) }, { t: Tn.smile || 'Just smile', f: () => { G.social.bump(npc.id, m.id, 1, 1); G.emote?.(npc, 'heart', 1800); toMenu(npc, 'flirt', [one(Tn.smiled, v, npc) || '…']); } }] }; }]);
    if ((tone === 'warm' || tone === 'honest') && G.lore?.due?.(npc))
      opts.push(['lore', Tn.loreOdds ?? .7, () => ({ line: (O?.lore && fit(O.lore, v, npc)) || one(Tn.lore, v, npc), choices: [{ t: Tn.goOn || 'Go on…', f: () => { if (!G.lore.tellNow(npc)) back(); } }, { t: Tn.another || 'Another time', f: back }] })]);
    if (G.arcs?.aboutReady?.(npc))
      opts.push(['arc', Tn.arcOdds ?? .45, () => ({ line: (O?.arc && fit(O.arc, v, npc)) || one(Tn.arc, v, npc), choices: [{ t: Tn.tellMe || 'Tell me', f: () => G.arcs.about(npc) }, { t: Tn.another || 'Another time', f: back }] })]);
    const A = G.friends?.arc?.(npc, m), j = A?.jokes?.length && G.friends.jokeOf?.(A.jokes.at(-1).id);
    if (j && (tone === 'tease' || tone === 'warm') && (G.friends.stage?.(npc, m) || 0) >= 2)
      opts.push(['joke', Tn.jokeOdds ?? .5, () => ({ line: pick([].concat(j.line)), mood: 'smile', choices: [{ t: Tn.laugh || 'Laugh', f: () => { G.social.bump(npc.id, m.id, 2, 0); G.emote?.(npc, 'laugh', 2000); toMenu(npc, 'smile', [one(Tn.laughed, v, npc) || '…']); } }] })]);
    for (const [, p, f] of opts) if (chance(p)) return f();
    return null;
  }
  // an answer you gave days ago, brought back in their words
  function callback(npc, m) {
    const done = asked(npc, m), min = (P.backAfter ?? 720), out = [];
    for (const [id, a] of Object.entries(done)) if (a.g && !a.cb && clock.time - a.t >= min && clock.time - a.t < 1440 * (P.backDays ?? 21)) out.push([id, a]);
    return out.length ? out.sort((x, y) => x[1].t - y[1].t)[0] : null;
  }
  function recall(npc, cb) {
    const m = me(), [id, a] = cb, O = own(npc), v = { ...varsFor(npc, m), said: a.g }; a.cb = 1;
    const text = fillV((O?.back && pick([].concat(O.back))) || roleVoice(npc)?.back || pick([].concat(D.back?.[a.top] || D.back?._ || ['You said {said}.'])), v);
    if (!sense(text, npc)) return false;
    const q = { id: 'back:' + id, topic: 'back', v, d: { a: D.backReply || {} } }, as = answers(q); if (as.length < 2) return false;
    G.emote?.(npc, 'note', 2000);
    const CH = G.chill?.on(); // CHILL: they remember, in their words; you answer with a tone
    G.ui.converse(npc, 'smile', CH ? [G.chill.beat(npc, 'recall', { quote: text, rate: 1, force: true, words: 40, emote: null })] : [text], [...as.map(x => ({ t: CH ? G.chill.toneWord(x.k, npc) : x.t, tone: CH ? undefined : x.k, f: () => answer(npc, q, x, P.beats ?? 2) }))]); return true;
  }
  function prune(npc, m) { const d = asked(npc, m), ks = Object.keys(d); if (ks.length > (P.keep ?? 14)) { ks.sort((a, b) => d[a].t - d[b].t); for (const k of ks.slice(0, ks.length - (P.keep ?? 14))) if (d[k].cb || !d[k].g) delete d[k]; } }
  // Chat: a conversation, when there is one to have (not every time: their own line and small talk still come)
  function branch(npc) {
    const m = me(); if (!m || skip(npc) || G.state.callWith === npc.id) return false;
    const s = S(), k = pk(npc.id, m.id); if (clock.time - (s.last[k] ?? -1e9) < (P.gap ?? 90)) return false;
    const cb = callback(npc, m); if (cb && chance(P.backChance ?? .55)) { if (recall(npc, cb)) { s.last[k] = Math.round(clock.time); return true; } }
    if (!chance(npc.def.core ? (P.chance ?? .7) : (P.bgChance ?? .5))) return false;
    const q = question(npc, m); if (!q) return false;
    if (!ask(npc, q)) return false; s.last[k] = Math.round(clock.time);
    for (const x in s.last) if (clock.time - s.last[x] > 1440 * 3) delete s.last[x];
    return true;
  }
  G.on('talkMenu', c => { const { npc } = c; if (!npc || npc.playing || npc.extra || !Array.isArray(c.choices)) return; const chat = W.chat || 'Chat';
    const i = c.choices.findIndex(x => x.t === chat); if (i < 0 || !c.choices.some(x => x.t === (W.goodbye || 'Goodbye')) || G.state.callWith === npc.id) return;
    const o = c.choices[i], out = c.choices.slice(); out[i] = { ...o, f: () => { let did = false; try { did = (!G.chill?.on() || chance(world.chill?.pace?.questions ?? .25)) && branch(npc); } /* CHILL: when talk is shown, their questions come more rarely */ catch (e) { console.warn('converse', e); } if (!did) o.f(); } }; c.choices = out; }, { priority: 9, name: 'converse' });

  const isMain = ch => Array.isArray(ch) && ch.some(c => c.t === (W.chat || 'Chat')) && ch.some(c => c.t === (W.goodbye || 'Goodbye')) && !ch.some(c => c.t === 'Hang up');
  return { shape, isMain, debug: {
    ask: (id, topic) => { const p = G.people[id], m = me(); if (!p) return false; S().last[pk(id, m.id)] = Math.round(clock.time); const q = question(p, m, topic); return q ? ask(p, q) : false; },
    back: id => { const p = G.people[id], m = me(), d = asked(p, m); for (const a of Object.values(d)) a.t -= 1440; const cb = callback(p, m); return cb ? recall(p, cb) : false; },
    land: (id, tone) => land(G.people[id], me(), tone, null), answers: id => S().ans, reset: () => { G.state.converse = {}; },
    top: id => S().top[id] || null,
  } };
}
