// Lore: the stories people tell you about their own lives as you grow closer, what they think of each other, and what
// comes back to someone when you are them. World-agnostic: every word is in world.lore (see the world's SCHEMA.md,
// "lore.js"); this module joins the game only through hooks (core/hooks.js):
//  - 'talkMenu' (ui.converse): "Ask about their life" tells the next chapter of their story when one is due (once, in
//    order, one a day, gated on how close you are; told best at a place or an hour, with a little lead-in and sometimes
//    a reply that nudges feelings), or, for someone in the background, a line of their own life; "Chat" now and then
//    turns to someone across the room; the gossip menu gains "What do you think of…" (no cost to anyone's regard).
//  - 'tick': while you play someone with lore, now and then (sparingly, when the hour and the place fit) a memory of
//    their own comes back in their inner voice.
// Saved in state.lore = { heard: {'teller|listener': n}, day: {'teller|listener': [day, n]}, asked: {...}, bg: {...},
// mem: { at, day, n, said } }. Old saves have none of it, so nothing has been heard.
import { pick, fill, chance, strHash, TS } from '../core/util.js';

export function makeLore(G) {
  const { world, clock } = G, D = world.lore;
  if (!D) return null;
  const W = D.words || {}, P = D.pace || {}, ASK = W.ask || 'Ask about their life', CHAT = W.chat || 'Chat';
  const S = () => { const s = (G.state.lore ||= {}); s.heard ||= {}; s.day ||= {}; s.asked ||= {}; s.bg ||= {}; s.mem ||= {}; return s; };
  const me = () => G.me(), today = () => clock.dayIndex(), key = (a, b) => a + '|' + b;
  const IN = (h, a, b) => (a <= b ? h >= a && h < b : h >= a || h < b);
  const say = (v, vars) => fill(pick([].concat(v || [])) || '', vars || {});
  const varsFor = (npc, m) => ({ name: m.short, me: npc.short });
  const rel = (a, b) => G.social.rel(a, b);
  const back = npc => ({ t: W.back || 'Back', f: () => { const m = me(); G.ui.converse(npc, G.social.moodOf(npc, m), [`${npc.name} · ${G.social.header(npc, m)}`], G.social.menu(npc)); } });

  // how two people stood when the story began (the relations data), to tell when they've since soured or warmed
  const BASE = {};
  for (const g of world.relations?.groups || []) for (const a of g.members) for (const b of g.members) if (a !== b) BASE[key(a, b)] = Math.max(BASE[key(a, b)] ?? -100, g.f || 0);
  for (const p of world.relations?.pairs || []) { if (p.f == null) continue; BASE[key(p.a, p.b)] = p.f; if (!p.oneWay) BASE[key(p.b, p.a)] = p.f; }

  // is someone at one of these places? (indoors: in its scene; outdoors: within a dozen tiles of one of its spots)
  function near(p, ids) {
    if (!p?.scene || !ids?.length) return false; const sc = G.scene(p.scene);
    for (const id of ids) { const pl = G.places?.[id] || (world.places || []).find(x => x.id === id); if (!pl || pl.scene !== p.scene) continue;
      if (!sc?.outdoor) return true;
      for (const s of pl.spots || []) { const t = Array.isArray(s) ? s : sc.spots?.[s]; if (t && Math.hypot(t[0] - p.x / TS, t[1] - p.y / TS) < 12) return true; } }
    return false;
  }
  const fits = (npc, w) => !!w && G.state.callWith !== npc.id && (!w.hours || IN(clock.hour(), w.hours[0], w.hours[1])) && (!w.home || G.atHome(npc)) && (!w.places || near(npc, w.places));

  // ---- the chapters of someone's story ----
  function next(npc) {
    const m = me(), L = D.people?.[npc.id]; if (!m || !L?.chapters?.length || npc.playing || npc === m) return null;
    if ((L.knownBy || []).includes(m.id)) return null; // family: they know it all already
    const k = key(npc.id, m.id), s = S(); let i = s.heard[k] || 0;
    while (i < L.chapters.length && (L.chapters[i].skipFor || []).includes(m.id)) i++; // you were there, or it's yours
    if (i >= L.chapters.length) return null;
    const dd = s.day[k]; if (dd && dd[0] === today() && dd[1] >= (P.perDay ?? 1)) return null;
    const c = L.chapters[i], R = rel(npc.id, m.id);
    if (!(R.f >= (c.f ?? 0) || (c.r != null && R.r >= c.r))) return null;
    return { c, i, k, L };
  }
  function tell(npc, d) {
    const m = me(), s = S(), { c, i, k, L } = d, vars = varsFor(npc, m), there = fits(npc, c.where);
    if (c.where && !there && !s.asked[k + '#' + c.id]) { s.asked[k + '#' + c.id] = 1; return { lines: [say(c.where.hint, vars)], mood: 'smile' }; } // told best elsewhere: they say where, once
    s.heard[k] = i + 1; const dd = s.day[k]; s.day[k] = dd && dd[0] === today() ? [dd[0], dd[1] + 1] : [today(), 1];
    G.social.bump(npc.id, m.id, there ? (P.there ?? 3) : 1); if (there) G.emote?.(npc, 'heart', 2400);
    const lines = [there ? say(c.where.there, vars) : (G.voice?.speak?.(npc, [].concat(c.lead || L.lead || []), vars) || say(c.lead || L.lead, vars)) /* SPEECH: a lead that fits where they are */, ...c.lines.map(l => fill(l, vars))].filter(Boolean);
    const choices = c.reply?.length ? c.reply.map(o => ({ t: fill(o.t, vars), f: () => answer(npc, o) })) : null;
    if (G.chill?.on()) { // CHILL: a chapter, shown: they tell you a story, and one line of it in their words (the chapter's `quote`; its last line when you can reply to it; else its shortest full line)
      const ls = c.lines.map(l => fill(l, vars)), best = c.quote ? fill(c.quote, vars) : choices ? ls[ls.length - 1] /* your replies answer its last line */ : ls.filter(l => l.split(/\s+/).length >= 5).sort((a, b) => a.length - b.length)[0] || ls[0];
      return { lines: [G.chill.beat(npc, 'story', { quote: best, rate: 1, force: true, words: 40, emote: null })], mood: c.mood || 'smile', choices }; }
    return { lines, mood: c.mood || 'smile', choices };
  }
  function answer(npc, o) {
    const m = me(), vars = varsFor(npc, m);
    if (o.f || o.r) G.social.bump(npc.id, m.id, o.f || 0, o.r || 0);
    if ((o.f || 0) + (o.r || 0) >= 4) G.emote?.(npc, (o.r || 0) > 0 ? 'heart' : 'note', 2200);
    G.ui.converse(npc, o.mood || 'smile', [[1, fill(o.t, vars)], fill(o.say, vars)], G.social.menu(npc));
  }

  // ---- everyone else: a line of their own life, each told you once ----
  function bgLine(npc) {
    const B = D.bg, m = me(); if (!B || !m || npc.def.core || D.people?.[npc.id] || (B.skip || []).includes(npc.id)) return null;
    const own = B.people?.[npc.id], pool = [...(own?.lines || []), ...(own?.only ? [] : B.roles?.[npc.def.role] || [])]; if (!pool.length) return null;
    const told = (S().bg[key(npc.id, m.id)] ||= []), t = pool.find(x => !told.includes(strHash(x) % 1e7) && (!G.voice?.says || G.voice.says(npc, x, varsFor(npc, m)))); /* SPEECH: one that fits where they are */ if (!t || !chance(P.bg ?? .65)) return null;
    told.push(strHash(t) % 1e7); if (told.length > 12) told.shift(); return fill(t, varsFor(npc, m));
  }

  // ---- what they think of someone ----
  const opinionsOf = npc => D.people?.[npc.id]?.opinions || null;
  function thinkMenu(npc) {
    const m = me(), O = opinionsOf(npc) || {};
    const who = Object.keys(O).map(id => G.people[id]).filter(p => p && p.id !== m.id && p.id !== npc.id);
    G.ui.converse(npc, 'smile', [say(W.whoAsk) || 'Who?'], [...who.map(x => ({ t: x.name, f: () => opinion(npc, x) })), back(npc)]);
  }
  function opinion(npc, x) {
    const m = me(), vars = { ...varsFor(npc, m), x: x.short }, ask = [1, say(W.askThink, vars)];
    if (rel(npc.id, m.id).f < (P.opinionF ?? 5)) return G.ui.converse(npc, 'neutral', [ask, say(W.guarded, vars)], [back(npc)]);
    const Rx = rel(npc.id, x.id), base = BASE[key(npc.id, x.id)] ?? 0;
    const pre = Rx.f <= base - 40 ? say(W.soured, vars) : Rx.f >= base + 40 && base < 30 ? say(W.warmer, vars) : '';
    if ((npc._loreThinkAt ?? -1e9) < clock.time - 60) { npc._loreThinkAt = clock.time; G.social.bump(npc.id, m.id, 1); }
    const mood = Rx.r >= 40 ? 'flirt' : Rx.f <= -20 ? 'neutral' : 'smile';
    G.ui.converse(npc, mood, [ask, (pre ? pre + ' ' : '') + fill(opinionsOf(npc)[x.id], vars)], [{ t: W.another || 'And someone else?', f: () => thinkMenu(npc) }, back(npc)]);
  }
  // a chat that turns, now and then, to someone across the room
  function aside(npc) {
    const m = me(), O = opinionsOf(npc); if (!O || G.state.callWith === npc.id || !chance(P.aside ?? .2)) return null;
    if ((npc._loreAsideAt ?? -1e9) > clock.time - (P.asideGap ?? 180) || rel(npc.id, m.id).f < (P.opinionF ?? 5)) return null;
    const here = G.peopleHere().filter(p => p !== m && p !== npc && O[p.id] && !p.extra && p.pose !== 'sleep'); if (!here.length) return null;
    npc._loreAsideAt = clock.time; return fill(O[pick(here).id], varsFor(npc, m));
  }

  // ---- joining the talk: a choice's own action runs first (feelings, the menu); what it says comes from here ----
  let pend = null;
  function run(npc, f, d) {
    if (!d) return f();
    pend = { npc, ...d }; f();
    if (pend && pend.npc === npc) { const p = pend; pend = null; if (p.lines) G.ui.converse(npc, p.mood || 'smile', p.lines, p.choices || G.social.menu(npc)); }
  }
  const hasLore = npc => !!(D.people?.[npc.id]?.chapters?.length || (!npc.def.core && D.bg && !(D.bg.skip || []).includes(npc.id) && (D.bg.people?.[npc.id] || D.bg.roles?.[npc.def.role])));
  G.on('talkMenu', c => { // HOOKS: before the recipes (LOOPS 10) and the charm (SKILLS) read the menu
    const { npc } = c; if (!npc || npc.extra) return;
    if (pend && pend.npc === npc) { const p = pend; pend = null;
      if (p.lines) c.lines = p.lines; if (p.append) c.lines = [...(c.lines || []), ...p.append]; if (p.mood) c.mood = p.mood; if (p.choices) c.choices = p.choices; return; }
    if (npc.playing) return;
    const ch = c.choices || []; let out = null; const put = (i, x) => { (out ||= ch.slice())[i] = x; };
    const i = ch.findIndex(x => x.t === ASK);
    if (i >= 0 && hasLore(npc)) { const o = ch[i]; put(i, { ...o, f: () => run(npc, o.f, (() => { const d = next(npc); if (d) return tell(npc, d); const t = !D.people?.[npc.id] && bgLine(npc); return t ? { lines: [G.chill?.on() ? G.chill.beat(npc, 'bgLife', { quote: t, rate: 1, force: true, words: 60 }) /* CHILL */ : t] } : null; })()) }); }
    const j = ch.findIndex(x => x.t === CHAT);
    if (j >= 0 && opinionsOf(npc)) { const o = ch[j]; put(j, { ...o, f: () => { const a = aside(npc); run(npc, o.f, a ? (G.chill?.on() ? { lines: [G.chill.beat(npc, 'opinion', { quote: a, rate: .6, before: G.chill.snap(npc) })] } /* CHILL: what they think of someone is a chat shown, and now and then their words */ : G.voice ? { lines: [a] } : { append: [a] }) : null); /* SPEECH: the chat turns to them, instead of a second subject after it */ if (pend?.npc === npc) pend = null; } }); }
    const g = ch.findIndex(x => x.t === (W.gossipMarker || 'Talk about someone…'));
    if (g >= 0 && opinionsOf(npc)) { out ||= ch.slice(); out.splice(g + 1, 0, { t: W.think || 'What do you think of…', f: () => thinkMenu(npc) }); }
    if (out) c.choices = out;
  }, { priority: 15, name: 'lore' });

  // ---- being them: a memory of their own, when the hour and the place fit ----
  let acc = 0, was = null;
  function recall(force) {
    const m = me(), R = D.people?.[m?.id]?.recall; if (!m) return;
    const s = S().mem, now = clock.time;
    if (was !== m.id) { was = m.id; s.at = Math.max(s.at ?? -1e9, now - (P.recallGap ?? 300) + 60); } // not on top of stepping in
    if (!R?.length || !m.scene || now - (s.at ?? -1e9) < (P.recallGap ?? 300)) return;
    if (s.day !== today()) { s.day = today(); s.n = 0; } if (s.n >= (P.recallPerDay ?? 2)) return;
    if (!force && (G.paused || G.ui?.blocking?.() || m.pose === 'sleep' || (G.calm && !G.calm.free('chatter')))) return;
    const h = clock.hour(), alone = !G.peopleHere().some(p => p !== m && !p.extra && p.pose !== 'sleep'), said = (s.said ||= {});
    const ok = R.map((r, i) => [r, i]).filter(([r, i]) => (!r.hours || IN(h, r.hours[0], r.hours[1])) && (!r.home || G.atHome(m)) && (!r.alone || alone) && (!r.places || near(m, r.places)) && !(said[m.id + ':' + i] > now - 1440 * 7));
    if (!ok.length || (!force && !chance(P.recallChance ?? .12))) return;
    const [r, i] = pick(ok); said[m.id + ':' + i] = now; s.at = now; s.n++; G.calm?.did?.('chatter', 5000);
    G.inner?.(fill(r.t, { name: m.short }));
  }
  G.on('tick', dt => { if ((acc += dt) < 3) return; acc = 0; try { recall(); } catch (e) { console.warn(e); } }, { name: 'lore' });

  return {
    // for tests and the curious: what comes next with someone, how far you've heard, and a fresh start
    debug: {
      next: id => { const p = G.people[id], d = p && next(p); return d ? { id: d.c.id, i: d.i, f: d.c.f, r: d.c.r, where: d.c.where || null } : null; },
      heard: id => S().heard[key(id, me()?.id)] || 0,
      reset: () => { G.state.lore = {}; },
      recall: () => { const s = S().mem; was = me()?.id; s.at = -1e9; s.n = 0; recall(true); }, // the moment's fit (hour, place, alone) still decides
    },
    opinion: (a, b) => D.people?.[a]?.opinions?.[b] || null,
    // TALK (sim/converse.js): is a chapter due with them, and tell it now (a conversation that turned to their story)
    due: npc => !!next(npc), tellNow: npc => { const d = next(npc); if (!d) return false; run(npc, () => {}, tell(npc, d)); return true; },
  };
}
