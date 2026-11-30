// The town lives its own stories, and you see them. World-agnostic; everything said is world data (world.town).
//  - stories: what happens between other people (sim/lives.js: a crush, a first date, a row, a break-up, making up, a
//    feud and its truce) waits to be come across, and is played as a little scene where it would happen (a row on the
//    porch, someone alone on the dunes, a reconciliation at the bar) at a sensible hour, a few a day at most
//  - they come to you: people drop by your house (a knock; tea, a talk), ring you when you're indoors, and ask your
//    advice about their own stories; your answer changes what happens, and they tell you later how it went
//  - overheard: when people near you talk, it's about what has really happened this week (other people's lives, the
//    rumours going round, last night's party, tonight's): as speech, never a list, never a secret
//  - scenes at a party: rivals clash and someone storms out, a confession somewhere quieter, a toast that goes wrong;
//    you can step in where it fits
// Saved: state.town = { st: [stories], asks: { id: ask }, adv: [advice given], heard: { key: [n, t] }, vis: { id: t },
//   day: { d, n, a }, lastScene, ohT, visT, callT, pty: { k, n, t, arr, done } } (all bounded, pruned).
import { TS, pick, clamp, strHash } from '../core/util.js';

export function makeTown(G) {
  const { world, clock } = G, T = world.town || {}, P = id => G.people[id], me = () => G.me(), now = () => performance.now();
  const PACE = { scenesPerDay: 3, sceneGap: 75, storyDays: 2, overheard: [35, 75], overheardTimes: 2, dropEvery: 1.3, callEvery: .9, askF: 12, asksPerDay: 1, askDays: 3, adviceDue: [300, 840], partyScenes: 2, partyGap: 40, partyAfter: 20, ...(T.pace || {}) };
  const S = () => { const s = (G.state.town ||= {}); s.st ||= []; s.asks ||= {}; s.adv ||= []; s.heard ||= {}; s.vis ||= {}; s.day ||= {}; return s; };
  const R = (a, b) => G.social.rel(a, b), NEVER = new RegExp(T.never || '(?!)', 'i');
  const rand = ([a, b]) => a + Math.random() * (b - a), dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
  const traits = p => p.def.personality || [];
  const hourIn = ([a, b]) => { let h = clock.hour(); if (b > 24 && h < b - 24) h += 24; return h >= a && h <= b; };
  const pron = p => (p?.sex === 'm' ? { he: 'he', him: 'him', his: 'his' } : { he: 'she', him: 'her', his: 'her' });
  // {key} from vars; {Key} is the same, capitalised
  const fillT = (t, v = {}) => String(t || '').replace(/\{(\w+)\}/g, (s, k) => { if (v[k] != null) return v[k]; const l = k.charAt(0).toLowerCase() + k.slice(1); return v[l] != null ? String(v[l]).charAt(0).toUpperCase() + String(v[l]).slice(1) : s; });
  const pairVars = (a, b, extra) => { const A = pron(a), B = pron(b); return { name: me()?.short || '', a: a?.short, b: b?.short, aHe: A.he, aHim: A.him, aHis: A.his, bHe: B.he, bHim: B.him, bHis: B.his, ...extra }; };
  const aboutVars = (n, o, extra) => { const O = pron(o); return { name: me()?.short || '', n: n?.short, o: o?.short, he: O.he, him: O.him, his: O.his, ...extra }; };
  const mid = n => String(n || '').replace(/^The /, 'the '); // a name in the middle of a sentence
  const placeName = id => (id === 'home' ? 'home' : G.places[id]?.name || G.placeName());
  // their own words for a moment: the cast's voices, then their nature, then plain lines
  const voiceLine = (p, slot, v) => { const own = T.voices?.[p.id]?.[slot]; if (own?.length) return fillT(pick(own), v);
    const tr = traits(p).filter(t => T.byTrait?.[t]?.[slot]); if (tr.length && Math.random() < .7) return fillT(pick(T.byTrait[pick(tr)][slot]), v);
    const pl = T.plain?.[slot]; return pl?.length ? fillT(pick(pl), v) : ''; };
  const sensible = (t, p) => !G.social.sensible || G.social.sensible(t, p);
  // free for a scene: awake, not at work, not with you, not already in something
  const busy = /work|sleep|train|lifeguard|shoot|study/;
  const free = p => p && !p.playing && !p.extra && !p.follow && !p.hold && !(p.approach > now()) && p.pose !== 'sleep' && !busy.test(p.goal?.act || '') && p.id !== guest?.id;
  const awake = p => p.pose !== 'sleep' && G.routineNow?.(p)?.act !== 'sleep';
  // CALM: one interruption at a time (G.calm, sim/calm.js); at the calm pace the town's own gaps are longer and scenes fewer
  const C = G.calm || { free: () => true, why: () => '', did() {}, scale: n => n, fewer: p => p, pace: () => 'lively' }, calmPace = () => C.pace() === 'calm';

  // ---------------------------------------------------------------- scenes: compile a beat list into drama beats
  function leave(p) { if (!p || p.playing) return; p.gone = true; p.hold = false; p.approach = 0; p.pair = null; p.mind = null; p.goalKey = null;
    if (G.wants?.force) G.wants.force(p, 'home', 'sit', 150, { kind: 'scene' }); else G.life.decide(p, true); }
  function compile(tpl, roles, v) {
    return tpl.map(b => { if (b[0] !== 'do') return [b[0] === 'inner' ? 'inner' : roles[b[0]]?.id, fillT(b[1], v), b[2]];
      const [, what, who, k] = b, A = roles.a, B = roles.b;
      if (what === 'leave') return { do: () => leave(roles[who]), ms: 1600 };
      if (what === 'emote') return { do: () => G.emote(roles[who], k, 2600), ms: 900 };
      if (what === 'toast') return { do: () => { if (A && B) G.pair(A, B, 'toast', 2600); }, ms: 2200 };
      return { do: () => { if (A && B) G.pair(A, B, what, what === 'kiss' ? 3200 : what === 'slap' ? 1400 : 2800); }, ms: what === 'slap' ? 1300 : 2400 }; });
  }
  // a template, preferring one that suits the first speaker's nature
  function template(list, a, place) { const all = (list || []).filter(t => !t.where || t.where.includes(place)), fits = all.filter(t => t.if && traits(a).includes(t.if)), plain = all.filter(t => !t.if);
    const t = fits.length && Math.random() < .6 ? pick(fits) : pick(plain.length ? plain : all); return t?.beats || t || []; }
  const okLines = (tpl, roles, v) => tpl.every(b => b[0] === 'do' || sensible(fillT(b[1], v), b[0] === 'inner' ? me() : roles[b[0]]));
  // you saw it: you've heard it now, as if it had been whispered to you
  function witnessed(a, b) { const m = me(); for (let i = G.state.rumours.length - 1; i >= 0; i--) { const r = G.state.rumours[i]; if (r.about.includes(a.id) && (!b || r.about.includes(b.id))) { if (!r.knows.includes(m.id)) r.knows.push(m.id); return; } } }

  // ---------------------------------------------------------------- 1. stories: other people's ups and downs
  function onNews(kind, a, b, place) {
    if (!a || !b || a.playing || b.playing) return; const s = S();
    let x = a, y = b; // who's hurt by an ending: the romantic, the jealous, or whoever it is today
    if (kind === 'breakup') { const w = p => (traits(p).includes('romantic') ? 2 : 0) + (traits(p).includes('jealous') ? 1 : 0) + (strHash(p.id + clock.dayIndex()) % 2) * .5; if (w(a) > w(b)) { x = b; y = a; } } // x leaves, y is left
    for (const [id, d] of Object.entries(T.stories || {})) { if (!d.from.includes(kind)) continue;
      const pa = d.solo ? (kind === 'rejected' ? a : y) : x, pb = d.solo ? (kind === 'rejected' ? b : x) : y;
      s.st = s.st.filter(q => !(q.s === id && ((q.a === pa.id && q.b === pb.id) || (q.a === pb.id && q.b === pa.id)))); s.st.push({ s: id, a: pa.id, b: pb.id, t: Math.round(clock.time), pl: place || null }); }
    if (s.st.length > 10) s.st.splice(0, s.st.length - 10);
    maybeAsk(kind, a, b, place, kind === 'breakup' ? y : null);
  }
  function spotsOf(pid) { const pl = G.places[pid], sc = G.scene(pl?.scene); if (!sc) return [];
    return (pl.spots || []).map(q => (Array.isArray(q) ? q : sc.spots?.[q])).filter(q => q && sc.solid?.[q[1]]?.[q[0]] === false); }
  // where you are, could it happen here? A porch near one of their homes, or a named place you're at
  function whereFor(d, st, a, b) {
    const m = me(), sc = G.scene(m.scene); if (!sc || (sc.outdoor && G.drama.shelter?.())) return null; const mx = m.x / TS, my = m.y / TS; // in a storm, everyone's indoors
    if (d.porch && sc.outdoor && hourIn(d.porch)) for (const p of d.solo ? [a] : [a, b]) { const home = p.def.home?.scene, hb = G.scene(home)?.home?.building;
      const dr = (sc.doors || []).find(o => o.to === home || (hb && G.scene(o.to)?.home?.building === hb)); if (!dr) continue; const x = dr.x, y = dr.y + 1;
      if (sc.solid?.[y]?.[x] !== false) continue; const dd = Math.hypot(x - mx, y - my); if (dd < 14 && dd > 2.5) return { at: [x, y], porch: true, place: 'home', home: p }; }
    const pid = G.notes?.hereAsPlace?.(); if (!pid) return null;
    const pose = d.spots ? d.spots[pid] : null; if (d.spots ? !pose : !(d.places || []).includes(pid)) return null;
    if (sc.outdoor && d.outdoorWeather && !d.outdoorWeather.includes(G.state.weather || 'clear')) return null;
    const max = sc.outdoor ? 11 : 8, cands = spotsOf(pid).map(q => [q, Math.hypot(q[0] - mx, q[1] - my)]).filter(([, dd]) => dd > 2.4 && dd < max).sort((p, q) => p[1] - q[1]);
    if (!cands.length) return null; const q = cands[Math.min(cands.length - 1, strHash(st.a + st.s) % 2)][0];
    return { at: [q[0], q[1]], place: pid, pose: pose || null, face: q[3] };
  }
  function stories(why) {
    const s = S(), live = G.drama.live(), no = r => { if (why) why.push(r); }; if (live || G.ui.blocking() || guest) return no('busy');
    const day = clock.dayIndex(); if (s.day.d !== day) s.day = { d: day, n: 0, a: 0 };
    s.st = s.st.filter(q => clock.time - q.t < PACE.storyDays * 1440 && P(q.a) && P(q.b));
    if (s.day.n >= PACE.scenesPerDay - (calmPace() ? 1 : 0) || clock.time - (s.lastScene ?? -1e9) < C.scale(PACE.sceneGap) || !s.st.length) return no('pace');
    if (!C.free('scene')) return no('calm: ' + C.why('scene'));
    for (const st of [...s.st].reverse()) { const d = T.stories?.[st.s], a = P(st.a), b = P(st.b); if (!d || !hourIn(d.hours)) { no(st.s + ': hour'); continue; }
      if (!free(a) || (!d.solo && !free(b))) { no(st.s + ': not free'); continue; }
      if (!stillTrue(st, a, b)) { no(st.s + ': no longer true'); s.st = s.st.filter(q => q !== st); continue; }
      const at = whereFor(d, st, a, b); if (!at) { no(st.s + ': not here'); continue; } no(st.s + ': at ' + at.at);
      if (play(st, d, a, b, at)) { C.did('scene'); s.st = s.st.filter(q => q !== st); s.day.n++; s.lastScene = clock.time; return; } }
  }
  // the world moved on since: a couple who've made up don't have last week's row in front of you
  function stillTrue(st, a, b) { const X = R(a.id, b.id); if (st.s === 'row') return !!(X.dating && X.rough); if (st.s === 'making_up' || st.s === 'first_date') return !!X.dating;
    if (st.s === 'clash') return !!X.lx; if (st.s === 'truce') return !X.lx; if (st.s === 'ending') return !X.dating; if (st.s === 'alone') return !X.dating; if (st.s === 'glance') return !X.dating; return true; }
  function play(st, d, a, b, at) {
    const m = me(), solo = !!d.solo, roles = { a, b }, v0 = pairVars(a, b, { place: placeName(at.place) });
    let tpl = null; for (let k = 0; k < 4 && !tpl; k++) { const t = template(at.porch && d.porchBeats ? d.porchBeats : d.beats, a, at.place); if (t.length && okLines(t, roles, v0)) tpl = t; } if (!tpl) return false;
    const mine = !solo && [a, b].find(p => R(m.id, p.id).r >= 25);
    const v = { kind: d.kind, who: solo ? [a.id] : [a.id, b.id], beats: compile(tpl, roles, v0), poses: solo ? [at.pose || 'stand'] : null, faces: solo ? [at.face || (at.pose === 'sit' ? 'down' : 'down')] : null,
      emote: { row: 'cross', ending: 'tear', alone: 'tear', making_up: 'heart', glance: 'heart' }[d.kind], inner: d.inner ? d.inner.map(t => fillT(t, v0)) : null,
      noChoice: !(d.kind === 'quarrel' || (d.kind === 'tender' && mine)),
      onEnd: ({ watched, cast }) => { if (!watched) return; witnessed(a, solo ? null : b);
        const later = d.inner ? 4200 : 1800, stay = cast.find(p => !p.gone) || cast[cast.length - 1];
        if (d.kind === 'row') setTimeout(() => rowStep(a, b), later);
        if (d.kind === 'ending' || d.kind === 'alone') setTimeout(() => offerComfort(d.kind === 'alone' ? a : stay, d.kind === 'alone' ? b : cast.find(p => p !== stay)), later); } };
    return G.drama.stage(v, { at: at.at });
  }
  // stepping in on a couple's row
  function rowStep(a, b) {
    if (G.ui.blocking()) return; const m = me(), L = T.rowStep || {}, v = pairVars(a, b), place = G.placeName();
    const side = (w, x) => { G.social.bump(w.id, m.id, 7, 0); G.social.bump(x.id, m.id, -7, 0); G.social.bump(x.id, w.id, -3, 0); G.memory.note(w.id, 'sided_with', { place, other: x.id }); G.memory.note(x.id, 'sided_against', { place, other: w.id }); G.emote(w, 'heart', 2400); G.emote(x, 'cross', 2400); };
    G.ui.choose(fillT(L.title, v), fillT(L.text, v), [
      { t: fillT(L.calm, v), f: () => { for (const p of [a, b]) { G.social.bump(p.id, m.id, 3, 0); G.memory.note(p.id, 'calmed', { place }); } G.social.bump(a.id, b.id, 3, 0); const X = R(a.id, b.id), Y = R(b.id, a.id); if (X.rough) X.rough = Y.rough = clock.dayIndex(); // it'll mend sooner
        if (a.scene === m.scene) G.sayKeep(pick([a, b]), fillT(pick(L.calmSay || ['']), v)); setTimeout(() => G.ui.inner(fillT(pick(L.calmInner || ['']), v)), 1600); } },
      { t: fillT(L.sideA, v), f: () => side(a, b) }, { t: fillT(L.sideB, v), f: () => side(b, a) },
      { t: fillT(L.away, v), f: () => G.ui.inner(fillT(pick(L.awayInner || ['']), v)) }]);
  }
  // someone alone and upset: sit with them, or let them be
  function offerComfort(p, other) {
    if (!p || G.ui.blocking()) return; const L = T.comfort || {}, v = pairVars(p, other || p);
    G.ui.choose(fillT(L.title, v), fillT(L.text, v), [{ t: fillT(L.go, v), f: () => G.ui.fade(() => beside(p), () => comfort(p, other), 400) }, { t: fillT(L.leave, v), f: () => G.ui.inner(fillT(pick(L.leaveInner || ['']), v)) }]);
  }
  // you go and sit (or stand) beside them; they stay where they are while you talk
  function beside(p) {
    const m = me(), sc = G.scene(p.scene); if (!sc || p.scene !== m.scene) return; p.approach = now() + 60000; p.moving = false; p.path = null;
    const tx = Math.round(p.x / TS - .5), ty = Math.round((p.y - 4) / TS - .5), fr = (x, y) => sc.solid?.[y]?.[x] === false && !Object.values(G.people).some(q => q !== m && q.scene === sc.id && Math.round(q.x / TS - .5) === x && Math.round((q.y - 4) / TS - .5) === y);
    const t = [[1, 0], [-1, 0], [1, 1], [-1, 1], [0, 1]].map(([dx, dy]) => [tx + dx, ty + dy]).find(([x, y]) => fr(x, y)); if (!t) return;
    G.place(m, sc.id, t[0], t[1]); m.path = null; m.moving = false; if (p.pose === 'sit') { m.pose = 'sit'; m.sitting = true; } m.face = t[0] < tx ? 'right' : t[0] > tx ? 'left' : 'up'; p.face = t[0] < tx ? 'left' : t[0] > tx ? 'right' : p.face;
    G.state.time += 15;
  }
  function comfort(p, other) {
    const m = me(), L = T.comfort || {}, v = pairVars(p, other || p), s = S();
    s.st = s.st.filter(q => !(q.s === 'alone' && q.a === p.id)); // seen to: not crying on the dunes again tomorrow for you
    G.ui.converse(p, 'sad', [voiceLine(p, 'cry', v) || fillT(pick(L.open), v), fillT(pick(L.open), v)].filter((x, i, A) => x && A.indexOf(x) === i), (L.say || []).map((t, i) => ({ t: fillT(t, v), f: () => {
      G.social.bump(p.id, m.id, [6, 4, 5][i] || 4, 0); p.mood = clamp((p.mood ?? 50) + [10, 8, 14][i], 0, 100); G.memory.note(p.id, 'comforted', { other: other?.id }); G.emote(p, 'heart', 2200);
      const [inner, said] = L.after?.[i] || [], k = other ? (R(p.id, other.id).ex || R(p.id, other.id).lcr ? 'winback' : null) : null;
      if (k && other && !s.asks[p.id] && R(p.id, m.id).f >= 0) s.asks[p.id] = { k, o: other.id, t: Math.round(clock.time), pl: G.notes?.hereAsPlace?.() || null, to: m.id };
      if (inner) G.ui.inner(fillT(inner, v));
      G.ui.converse(p, 'smile', [fillT(said, v)], s.asks[p.id]?.to === m.id ? [{ t: 'Go on', f: () => askFlow(p) }] : G.social.menu(p)); } })));
  }

  // ---------------------------------------------------------------- 2. advice: asked, given, remembered
  function maybeAsk(kind, a, b, place, hurt) {
    const s = S(), m = me(); if (!m) return; const day = clock.dayIndex(); if (s.day.d !== day) s.day = { d: day, n: 0, a: 0 };
    const k = Object.keys(T.advice || {}).find(id => T.advice[id].from.includes(kind)); if (!k || Object.keys(s.asks).length >= 3 || (s.day.a || 0) >= PACE.asksPerDay) return;
    const cands = (kind === 'crush' || kind === 'rejected' ? [a] : kind === 'breakup' ? [hurt || a] : [a, b]).filter(p => p && !p.playing && !s.asks[p.id] && R(p.id, m.id).met && R(p.id, m.id).f >= PACE.askF);
    const p = cands.sort((x, y) => R(y.id, m.id).f - R(x.id, m.id).f)[0]; if (!p) return;
    s.asks[p.id] = { k, o: (p === a ? b : a).id, t: Math.round(clock.time), pl: place || null, to: m.id }; s.day.a = (s.day.a || 0) + 1;
  }
  const myAsk = p => { const A = S().asks[p.id]; return A && A.to === me()?.id && P(A.o) && T.advice?.[A.k] ? A : null; };
  function askFlow(p, phone) {
    const A = myAsk(p); if (!A) return false; const D = T.advice[A.k], o = P(A.o), v = aboutVars(p, o, { place: placeName(A.pl) });
    if (phone) G.state.callWith = p.id;
    const lines = [voiceLine(p, 'ask', v), fillT(pick(D.ask), v)].filter(Boolean);
    G.ui.converse(p, D.mood || 'neutral', lines, D.options.map(opt => ({ t: fillT(opt.t, v), f: () => {
      delete S().asks[p.id]; S().adv.push({ n: p.id, o: o.id, k: A.k, c: opt.id, t: Math.round(clock.time), due: Math.round(clock.time + rand(PACE.adviceDue)), pl: A.pl, to: me().id });
      if (S().adv.length > 14) S().adv.shift(); G.social.bump(p.id, me().id, 2, 0); G.emote(p, opt.pass ? 'dots' : 'note', 2000);
      G.ui.converse(p, opt.pass ? 'neutral' : 'smile', [fillT(pick(opt.reply), v)], G.social.menu(p)); } })));
    return true;
  }
  function resolve(a) {
    const D = T.advice?.[a.k], opt = D?.options.find(o => o.id === a.c), n = P(a.n), o = P(a.o); if (!opt || !n || !o) { a.out = 'none'; a.told = 1; return; }
    const base = opt.pass ? D.options[0] : opt; let odds = opt.pass ? .5 : base.odds;
    if (odds === 'love' || odds === 'love2') odds = G.lives.canRomance(n.id, o.id) ? clamp((R(o.id, n.id).r - 5) / 40 + .15, .1, .88) * (odds === 'love2' ? .55 : 1) : 0;
    const ok = Math.random() < odds, ev = ok ? base.yes : base.no; let did = ev ? G.lives.happen(ev, n.id, o.id, a.pl) : false;
    let out = ok ? 'good' : 'bad'; if (ev && !did && ['dating', 'reconcile'].includes(ev) && ok) { out = 'bad'; if (ev === 'dating') did = G.lives.happen('rejected', n.id, o.id, a.pl); }
    if (opt.cool && ok) { const X = R(n.id, o.id); X.r = Math.min(X.r, 8); }
    if (opt.cools && ok) { const X = R(n.id, o.id), Y = R(o.id, n.id); X.f = Math.max(X.f, -10); Y.f = Math.max(Y.f, -10); }
    if (opt.snub && !ok) R(o.id, n.id).f = Math.max(-100, R(o.id, n.id).f - 5);
    a.out = out; a.say = Math.round(clock.time + 420 + Math.random() * 600);
    const rt = D.rumour?.[a.c]; if (rt && did && ok) G.social.rumour(fillT(rt, { n: n.short, o: o.short, name: P(a.to)?.short || '' }), [n.id, o.id, a.to], [n.id]);
  }
  function afterOf(a) { const D = T.advice?.[a.k]; return D?.after?.[a.c]?.[a.out] || null; }
  function tellAfter(a, p) { const E = afterOf(a); a.told = 1; if (!E) return null; const o = P(a.o); G.social.bump(p.id, a.to, E.f || 0, 0);
    G.memory.note(p.id, (E.f || 0) >= 0 ? 'advice_good' : 'advice_bad', { other: a.o }); return fillT(pick(E.lines), aboutVars(p, o, { place: placeName(a.pl) })); }
  // they bring it up: the next time you talk (in person or on the telephone)
  function followUp(p) {
    const a = S().adv.find(x => x.n === p.id && x.out && x.out !== 'none' && !x.told && x.to === me()?.id); if (!a) return false; const E = afterOf(a); if (!E) { a.told = 1; return false; }
    const v = aboutVars(p, P(a.o)), open = (E.f || 0) >= 3 ? voiceLine(p, 'thanks', v) : (E.f || 0) < 0 ? voiceLine(p, 'blame', v) : '', line = tellAfter(a, p);
    G.emote(p, (E.f || 0) >= 0 ? 'heart' : 'cross', 2400);
    G.ui.converse(p, (E.f || 0) >= 0 ? 'smile' : 'sad', [open, line].filter(Boolean), G.social.menu(p)); return true;
  }
  function adviceTick() { const s = S(), m = me();
    for (const a of s.adv) { if (!a.out && clock.time >= a.due) resolve(a);
      else if (a.out && !a.told && clock.time >= a.say && a.to === m.id && !G.ui.blocking()) { const p = P(a.n); if (!p) { a.told = 1; continue; } const line = tellAfter(a, p); if (line) G.notes.deliver(m.id, { from: p.id, kind: 'note', text: `${line}\n— ${p.short}`, mood: 'warm' }); } }
    s.adv = s.adv.filter(a => !(a.told && clock.time - a.t > 10 * 1440)).slice(-14);
    for (const id in s.asks) if (clock.time - s.asks[id].t > PACE.askDays * 1440 || !P(id)) delete s.asks[id]; }

  // ---------------------------------------------------------------- 2. they come to you: a knock at the door
  let guest = null;
  function knock() { G.sound?.ui?.('click'); setTimeout(() => G.sound?.ui?.('click'), 190); setTimeout(() => G.sound?.ui?.('click'), 380); }
  function dropBy() {
    const s = S(), m = me(), h = clock.hour(); if (guest || !G.atHome() || h < 10 || h > 21.5 || m.pose === 'sleep' || G.ui.blocking() || G.drama.live()) return;
    if (clock.time - (s.visT ?? -1e9) < C.scale(PACE.dropEvery) * 1440 || clock.time - (G.state.drama?.lastT ?? -1e9) < 30 || Math.random() > .3 || !C.free('knock')) return; // not on top of a scene, nor of anything else
    const house = new Set((G.household(m.scene)?.people || []).map(p => p.id));
    const ok = p => free(p) && awake(p) && !house.has(p.id) && p.scene !== m.scene && R(p.id, m.id).met && clock.time - (s.vis[p.id] ?? -1e9) > 4 * 1440 && R(p.id, m.id).f >= 15;
    const asks = Object.keys(s.asks).map(P).filter(p => p && myAsk(p) && ok(p));
    const sad = (G.state.life?.ev || []).filter(e => clock.time - e.t < 2 * 1440 && ['breakup', 'rejected'].includes(e.k)).flatMap(e => [P(e.a), P(e.b)]).filter(p => p && ok(p) && R(p.id, m.id).f >= 22);
    const friends = Object.values(G.people).filter(p => p.core || R(p.id, m.id).f >= 28).filter(p => ok(p) && R(p.id, m.id).f >= 28);
    const who = pick(asks) || pick(sad) || (friends.length ? friends.sort((x, y) => R(y.id, m.id).f + Math.random() * 30 - R(x.id, m.id).f - Math.random() * 30)[0] : null); if (!who) return;
    s.visT = clock.time; s.vis[who.id] = clock.time; for (const k in s.vis) if (clock.time - s.vis[k] > 7 * 1440) delete s.vis[k];
    const L = T.door || {}, v = { ...aboutVars(who, who), who: who.short };
    C.did('knock'); knock(); G.ui.choose(L.title, fillT(asks.includes(who) ? L.textAsk : sad.includes(who) ? L.textSad : L.text, v), [
      { t: fillT(L.in, v), f: () => letIn(who, sad.includes(who) && !asks.includes(who) ? 'sad' : '') },
      { t: fillT(L.out, v), f: () => { G.social.bump(who.id, m.id, -1, 0); G.notes.deliver(m.id, { from: who.id, kind: 'note', text: `${fillT(pick(T.plain?.noteMissed || ['I came by.']), v)}\n— ${who.short}`, mood: 'hello' }); } }]);
  }
  function letIn(p, why) {
    const m = me(), sc = G.scene(m.scene), e = G.entranceTo(m.scene) || [Math.round(m.x / TS), Math.round(m.y / TS) + 2]; G.place(p, m.scene, e[0], e[1]); p.pose = 'stand';
    const tx = Math.round(m.x / TS - .5), ty = Math.round((m.y - 4) / TS - .5), fr = (x, y) => sc.solid?.[y]?.[x] === false;
    const spot = [[1, 0], [-1, 0], [0, 1], [1, 1], [-1, 1]].map(([dx, dy]) => [tx + dx, ty + dy]).find(([x, y]) => fr(x, y)) || e;
    p.goal = { scene: m.scene, x: spot[0], y: spot[1], pose: 'stand', act: 'chat', face: spot[0] < tx ? 'right' : 'left' }; p.path = null; p.greeted = true; p.approach = now() + 60000; p.mind = null;
    guest = { id: p.id, scene: m.scene, stage: 'coming', t0: now(), until: 0, why };
  }
  // a seat near you for a guest: a chair or a sofa nobody is in
  function seatNear(sc, m) { let best = null, bd = 10 * TS; const taken = new Set(Object.values(G.people).filter(q => q.goal?.scene === sc.id).map(q => q.goal.x + ',' + q.goal.y));
    for (const o of sc.objects) { if (o.kind !== 'furniture' || !o.f?.id) continue; const q = sc.spots?.[o.f.id]; if (!q || q[2] !== 'sit' || taken.has(q[0] + ',' + q[1])) continue;
      const d = Math.hypot((q[0] + .5) * TS - m.x, (q[1] + .5) * TS - m.y); if (d < bd && d > 10) { bd = d; best = q; } } return best; }
  function guestStep() {
    const p = guest && P(guest.id), m = me(); if (!guest) return; if (!p || p.playing) { guest = null; return; }
    if (guest.stage === 'coming') { if (G.ui.blocking()) return; if (p.scene === m.scene && dist(p, m) < 30 || now() - guest.t0 > 15000) {
      if (p.scene !== m.scene || dist(p, m) > 60) G.place(p, m.scene, p.goal.x, p.goal.y); stay(p, 30); p.moving = false; p.face = p.x < m.x ? 'right' : 'left';
      const L = T.door || {}, v = { ...aboutVars(p, p), who: p.short };
      G.ui.converse(p, guest.why === 'sad' ? 'sad' : 'smile', [voiceLine(p, guest.why === 'sad' ? 'cry' : 'drop', v)], [
        { t: L.tea, f: () => tea(p) },
        { t: L.talk, f: () => { stay(p, 40); G.social.talk(p); } },
        { t: L.leave, f: () => { G.ui.close(); G.sayKeep(p, pick(L.leaveSay || ['Another time.'])); bye(p, true); } }]); } return; }
    if (clock.time >= guest.until || m.scene !== guest.scene || p.scene !== guest.scene) bye(p);
  }
  function stay(p, mins) { guest.stage = 'stay'; guest.until = clock.time + mins; }
  function tea(p) {
    const m = me(), sc = G.scene(m.scene), A = world.cozy?.acts?.tea, L = T.door || {}, v = { who: p.short }; G.ui.close();
    G.ui.fade(() => { G.state.time += 10; m.mood = clamp((m.mood ?? 60) + 4, 0, 100); }, () => {
      G.inventory?.hold?.('tea', A?.cup || 'A cup of tea', null, A?.mins || 45); stay(p, 60 + Math.random() * 45);
      const q = seatNear(sc, m); if (q) { p.goal = { scene: sc.id, x: q[0], y: q[1], pose: 'sit', act: 'sit', face: q[3] || 'down' }; p.path = null; p.approach = now() + 1e9; }
      G.social.bump(p.id, m.id, 3, 0); p.mood = clamp((p.mood ?? 50) + 8, 0, 100); G.memory.note(p.id, 'visited'); G.ui.inner(fillT(pick(L.teaInner || ['Tea.']), v));
      setTimeout(() => { if (G.ui.blocking()) return; const ask = myAsk(p), fu = S().adv.find(x => x.n === p.id && x.out && x.out !== 'none' && !x.told && x.to === m.id);
        G.ui.converse(p, 'smile', [fillT(pick(T.plain?.tea || ['Tea.']), v)], ask || fu ? [{ t: 'Go on', f: () => (fu ? followUp(p) : askFlow(p)) }] : G.social.menu(p)); }, 2600); });
  }
  function bye(p, quick) { const m = me(); if (!quick && p.scene === m.scene && !G.ui.blocking()) G.sayKeep(p, pick(T.plain?.bye || ['Bye.'])); p.approach = 0; p.hold = false; p.mind = null; p.goalKey = null; guest = null; G.life.decide(p, true); }

  // ---------------------------------------------------------------- 2. they ring you
  function calls() {
    const s = S(), m = me(), h = clock.hour(); if (guest || !G.notes?.canCall?.() || h < 9.5 || h > 22.5 || m.pose === 'sleep' || G.ui.blocking() || G.drama.live()) return;
    if (clock.time - (s.callT ?? -1e9) < C.scale(PACE.callEvery) * 1440 || clock.time - (G.state.drama?.lastT ?? -1e9) < 30 || Math.random() > .3 || !C.free('call')) return;
    const can = p => p && !p.playing && !p.extra && p.scene && p.scene !== m.scene && G.scene(p.scene)?.inside && awake(p) && !busy.test(p.goal?.act || '') && R(p.id, m.id).met; // they need a telephone too
    let who = pick(Object.keys(s.asks).map(P).filter(p => p && myAsk(p) && can(p))), topic = who ? 'ask' : null, line = '';
    if (!who) { const fr = Object.values(G.people).filter(p => can(p) && R(p.id, m.id).f >= 30); who = pick(fr); if (!who) return;
      const ev = (G.state.life?.ev || []).filter(e => clock.time - e.t < 4 * 1440 && e.a !== who.id && e.b !== who.id && e.a !== m.id && e.b !== m.id && P(e.a) && P(e.b) && (R(m.id, e.a).met || R(m.id, e.b).met) && T.callNews?.[e.k]).sort((x, y) => y.t - x.t)[0];
      const pp = G.partyPlace?.(), pname = mid(G.places[pp]?.name);
      if (ev) { topic = 'news'; line = fillT(pick(T.callNews[ev.k]), { x: P(ev.a).short, y: P(ev.b).short }); }
      else if (h >= 12 && h < 20 && pname && Math.random() < .5) { topic = 'party'; line = fillT(pick(T.callNews.party), { party: pname }); }
      else if (R(who.id, m.id).f >= 45 && Math.random() < .4) { topic = 'hello'; line = pick(T.callNews.hello); }
      else return; }
    s.callT = clock.time; C.did('call'); ring(who, topic, line);
  }
  function ring(who, topic, line) {
    const L = T.phone || {}, home = G.atHome(), v = { who: who.short, name: me().short }; G.sound?.ui?.('ring');
    G.ui.choose(home ? L.title : L.titleOut, fillT(home ? L.text : L.textOut, v), [
      { t: L.pick, f: () => { G.state.callWith = who.id; if (topic === 'ask' && askFlow(who, true)) return; G.ui.converse(who, 'smile', [voiceLine(who, 'call', v), line].filter(Boolean), G.social.menu(who)); } },
      { t: L.leave, f: () => { if (topic === 'ask') G.notes.deliver(me().id, { from: who.id, kind: 'note', phone: true, text: `${who.short} ${pick(T.plain?.phoneMissed || ['telephoned.'])}`, mood: 'hello' }); } }]);
  }

  // ---------------------------------------------------------------- 3. overheard: what everyone's talking about this week
  let oh = null;
  function topics(m) {
    const s = S(), out = [], O = T.overheard || {}, day = clock.dayIndex(), h = clock.hour();
    for (const e of (G.state.life?.ev || [])) { if (clock.time - e.t > 7 * 1440 || !O.news?.[e.k] || !P(e.a) || !P(e.b) || P(e.a).playing || P(e.b).playing) continue;
      out.push({ key: `ev:${e.t}:${e.k}:${e.a}`, w: 3 - (clock.time - e.t) / 1440 * .3, tpl: O.news[e.k], subj: [e.a, e.b], vars: { x: P(e.a).short, y: P(e.b).short, ...Object.fromEntries(Object.entries(pron(P(e.b))).map(([k, x]) => ['y' + k[0].toUpperCase() + k.slice(1), x])), place: placeName(e.p) } }); }
    const evPairs = new Set((G.state.life?.ev || []).map(e => [e.a, e.b].sort().join('|'))); // news already told as news isn't told again as a rumour
    for (const r of G.state.rumours || []) { if (clock.time - r.t > 5 * 1440 || NEVER.test(r.text) || r.knows.length < 2 || r.about.some(id => P(id)?.playing && id !== m.id) || (r.about.length === 2 && evPairs.has([...r.about].sort().join('|')))) continue;
      const you = r.about.includes(m.id); if (you && !O.aboutYou) continue;
      out.push({ key: 'r:' + r.id + ':' + r.t, w: you ? 2.5 : 1.4, tpl: you ? O.aboutYou : O.rumour, subj: r.about, knows: r.knows, vars: { rumour: r.text.replace(/[.!]+$/, '') }, r }); }
    const pp = G.partyPlace?.(), pn = world.events?.partyNames?.[pp] ? mid(G.places[pp]?.name) : null;
    if (pn && O.tonight && h >= 11 && h < 21 && G.places[pp]?.scene !== m.scene) out.push({ key: 'tonight:' + day, w: 1.2, tpl: O.tonight, vars: { party: pn } });
    const cal = world.drama?.calendar || [], ds = clock.dayOfSeason();
    for (const e of cal) { if (e.season && e.season !== clock.season()) continue; const dd = e.day - ds;
      if (dd >= 1 && dd <= 2 && O.coming) out.push({ key: 'coming:' + e.id + ':' + day, w: 1.6, tpl: O.coming, vars: { party: mid(e.name) } });
      if (dd === -1 && h < 17 && O.lastNight) out.push({ key: 'last:' + e.id + ':' + day, w: 2, tpl: O.lastNight, vars: { party: mid(e.name) } }); }
    const past = G.host?.past?.()?.at(-1); if (past && clock.time - past.at < 1.6 * 1440 && past.came > 0 && O.hosted) out.push({ key: 'hosted:' + past.at, w: 2.2, tpl: O.hosted, vars: { host: m.short, party: past.n } });
    return out.filter(t => (s.heard[t.key]?.[0] || 0) < PACE.overheardTimes);
  }
  function overheard() {
    const s = S(), m = me(); if (oh || G.drama.live() || G.ui.blocking() || clock.time < (s.ohT ?? 0) || clock.time - (G.state.drama?.lastT ?? -1e9) < 25 || !C.free('overheard')) return; // not straight after a scene, nor over anything else
    const pid = G.notes?.hereAsPlace?.(), party = !!partyNow(); if (!(party || (T.overheard?.places || []).includes(pid))) return;
    const near = G.peopleHere().filter(p => p !== m && !p.playing && !p.extra && !p.moving && !p.hold && !p.follow && !(p.approach > now()) && !p.pair && ['stand', 'sit', 'lie', 'dance', undefined].includes(p.pose) && dist(p, m) < 7 * TS);
    const pairs = []; for (let i = 0; i < near.length && pairs.length < 8; i++) for (let j = i + 1; j < near.length; j++) if (dist(near[i], near[j]) < 56) pairs.push([near[i], near[j]]);
    if (!pairs.length) { s.ohT = clock.time + 8; return; }
    const ts = topics(m).sort((x, y) => y.w + Math.random() * 1.5 - x.w - Math.random() * 1.5);
    for (const t of ts) for (const [x, y] of pairs.sort(() => Math.random() - .5)) {
      const [a, b] = Math.random() < .5 ? [x, y] : [y, x]; if (t.subj?.includes(a.id) || t.subj?.includes(b.id)) continue;
      if (t.knows && !t.knows.includes(a.id)) continue; // you can only repeat what you've heard
      if (t.subj && !t.knows && !t.subj.some(id => R(a.id, id).met || R(b.id, id).met) && !traits(a).includes('gossip')) continue; // people talk about people they know
      const roles = { a, b }, v = { ...t.vars, a: a.short, b: b.short, name: m.short }, tpl = pick(t.tpl); if (!tpl || !okLines(tpl, roles, v)) continue;
      oh = { lines: tpl.map(q => [q[0] === 'inner' ? 'inner' : roles[q[0]], fillT(q[1], v)]), next: now() + 300, pair: [a, b], scene: m.scene };
      a.face = b.x > a.x ? 'right' : 'left'; b.face = a.x > b.x ? 'right' : 'left';
      s.heard[t.key] = [(s.heard[t.key]?.[0] || 0) + 1, Math.round(clock.time)]; if (t.r && !t.r.knows.includes(m.id)) t.r.knows.push(m.id); // overheard: now you know it too
      const ks = Object.keys(s.heard); if (ks.length > 60) ks.sort((p, q) => s.heard[p][1] - s.heard[q][1]).slice(0, ks.length - 60).forEach(k => delete s.heard[k]);
      s.ohT = clock.time + C.scale(rand(PACE.overheard)); C.did('overheard', 3000 + oh.lines.length * 2600); return; }
    s.ohT = clock.time + 15;
  }
  function ohStep() { if (!oh || now() < oh.next) return; const m = me(); if (m.scene !== oh.scene || G.drama.live()) { oh = null; return; }
    const l = oh.lines.shift(); if (!l) { oh = null; return; } const [who, text] = l;
    if (who === 'inner') G.ui.inner(text, { story: true }); else if (who.scene === oh.scene) G.sayKeep(who, text); else { oh = null; return; }
    oh.next = now() + Math.min(5200, 2100 + text.length * 45); }

  // ---------------------------------------------------------------- 4. scenes at a party
  function partyNow() {
    const m = me(), h = clock.hour(), ev = G.host?.live?.(); if (ev && G.host.atVenue(ev)) return { key: 'host:' + ev.at, place: null };
    if (!(h >= 21 || h < 3)) return null; const pp = G.partyPlace?.(), pl = G.places[pp], sc = G.scene(m.scene); if (!pl || pl.scene !== m.scene || (sc?.outdoor && G.drama.shelter?.())) return null;
    if (sc?.outdoor && !spotsOf(pp).some(q => Math.hypot(q[0] - m.x / TS, q[1] - m.y / TS) < 16)) return null;
    return { key: 'p:' + (clock.dayIndex() - (h < 6 ? 1 : 0)), place: pp };
  }
  function partyScenes(why) {
    const s = S(), m = me(), pty = partyNow(), no = r => { if (why) why.push(r); }; if (!pty) return no('no party'); if (s.pty?.k !== pty.key) s.pty = { k: pty.key, n: 0, t: -1e9, arr: clock.time, done: [] };
    const Y = s.pty; if (G.drama.live() || G.ui.blocking() || Y.n >= PACE.partyScenes || clock.time - Y.arr < PACE.partyAfter || clock.time - Y.t < C.scale(PACE.partyGap) || Math.random() > .35) return no('pace ' + [!!G.drama.live(), G.ui.blocking(), Y.n, clock.time - Y.arr, clock.time - Y.t]);
    const here = G.peopleHere().filter(p => free(p) && dist(p, m) < 12 * TS), D = T.party || {}, opts = [];
    for (let i = 0; i < here.length; i++) for (let j = 0; j < here.length; j++) { if (i === j) continue; const a = here[i], b = here[j], X = R(a.id, b.id), Y2 = R(b.id, a.id);
      if (i < j && (X.f <= -20 || Y2.f <= -20) && D.clash && !Y.done.includes('clash')) opts.push(['clash', a, b]);
      if (X.r >= 35 && !X.dating && D.confess && !Y.done.includes('confess') && !G.social.partnerOf(a.id) && G.lives.canRomance(a.id, b.id)) opts.push(['confess', a, b]);
      if (X.f <= -10 && D.toast && !Y.done.includes('toast') && (traits(a).some(t => ['party_animal', 'hothead', 'jealous'].includes(t)) || a.drunk > 30)) opts.push(['toast', a, b]); }
    if (why) no('here ' + here.map(p => p.id).join(',') + ' opts ' + opts.map(o => o[0] + ':' + o[1].id + '>' + o[2].id).join(','));
    if (!C.free('scene')) return no('calm: ' + C.why('scene'));
    const o = pick(opts); if (!o) return; const [k, a, b] = o, nook = D.nooks?.[pty.place] || D.nooks?._ || '', v0 = pairVars(a, b, { place: G.placeName(), nook });
    const at = [Math.round((a.x + b.x) / 2 / TS - .5), Math.round((a.y + b.y) / 2 / TS - .5)];
    const v = k === 'clash' ? clash(a, b, v0) : k === 'confess' ? confess(a, b, v0) : toast(a, b, v0); if (!v) return;
    if (G.drama.stage(v, { at: k === 'confess' ? nookAt(a) || at : at })) { C.did('scene'); Y.n++; Y.t = clock.time; Y.done.push(k); }
  }
  function nookAt(a) { const m = me(), sc = G.scene(m.scene); if (sc.outdoor) return null; const e = G.entranceTo(m.scene); if (!e) return null; const x = e[0], y = e[1] - 2;
    return sc.solid?.[y]?.[x] === false && Math.hypot(x - m.x / TS, y - m.y / TS) < 9 ? [x, y] : null; }
  function clash(a, b, v0) { const tpl = pick(T.party.clash), roles = { a, b }; if (!okLines(tpl, roles, v0)) return null;
    return { kind: 'quarrel', who: [a.id, b.id], beats: compile(tpl, roles, v0), rel: [[a.id, b.id, -4, 0], [b.id, a.id, -4, 0]], inner: world.drama?.generated?.inner?.quarrel?.length ? world.drama.generated.inner.quarrel.map(t => fillT(t, v0)) : null }; }
  function confess(a, b, v0) {
    const C = T.party.confess, roles = { a, b }, m = me(), mine = [a, b].some(p => R(m.id, p.id).r >= 25), Rb = R(b.id, a.id);
    const base = clamp((Rb.r - 8) / 40 + .1, .08, .85) * (G.social.partnerOf(b.id) && G.social.partnerOf(b.id) !== a.id ? .4 : 1); let result = null;
    const decide = (L, bonus) => { result = Math.random() < clamp(base + bonus, 0, .95) ? 'yes' : 'no'; L.v.beats.splice(L.i + 1, 0, ...compile(pick(C[result]), roles, v0)); };
    const beats = [...compile(pick(C.open), roles, v0), { choose: () => ({ title: C.step.title, text: fillT(C.step.text, v0), options: [
      { t: fillT(C.step.nod, v0), f: L => { decide(L, .25); G.memory.note(b.id, 'kept', { place: G.placeName() }); } },
      { t: fillT(C.step.stay, v0), f: L => decide(L, 0) },
      ...(mine ? [{ t: fillT(C.step.cut, v0), f: L => { result = 'cut'; L.v.beats.splice(L.i + 1, 0, ...compile(pick(C.cut), roles, v0)); for (const p of [a, b]) G.memory.note(p.id, 'cut_in', { place: G.placeName() }); G.social.bump(a.id, m.id, -8, 0); } }] : [])] }),
      auto: L => decide(L, 0) }];
    return { kind: 'flirt', who: [a.id, b.id], beats, noChoice: true, inner: C.inner?.map(t => fillT(t, v0)),
      onEnd: () => { if (result === 'yes') { if (!G.lives.happen('dating', a.id, b.id)) G.social.bump(a.id, b.id, 3, 8); } else if (result) G.lives.happen('rejected', a.id, b.id); } };
  }
  function toast(a, b, v0) {
    const C = T.party.toast, m = me(), roles = { a, b }, near = G.peopleHere().filter(p => p !== a && p !== b && p !== m && !p.extra && dist(p, a) < 60).sort((x, y) => dist(x, a) - dist(y, a))[0];
    const react = () => [[b.id, pick(C.react), 'bang'], { do: () => leave(b), ms: 1600 }];
    const ins = (L, beats) => L.v.beats.splice(L.i + 1, 0, ...beats), sayMe = t => ({ do: () => G.sayKeep(m, fillT(t, v0)), ms: 2600 });
    const beats = [[a.id, pick(C.raise)], { do: () => { if (near) G.pair(a, near, 'toast', 2400); }, ms: 2000 }, [a.id, fillT(pick(C.barb), v0)], ['inner', fillT(pick(C.inner), v0)], { do: () => G.emote(b, 'bang', 2400), ms: 700 },
      { choose: () => ({ title: C.step.title, text: fillT(C.step.text, v0), options: [
        { t: C.step.save, f: L => { const ok = Math.random() < .35 + (G.skills?.level?.(m, 'charm') || 0) * .05;
          if (ok) { ins(L, [sayMe(pick(C.saved)), { do: () => G.pair(b, m, 'toast', 2600), ms: 1800 }, ['inner', fillT(pick(C.savedInner), v0)]]); G.social.bump(b.id, m.id, 7, 0); G.social.bump(a.id, m.id, 2, 0); m.mood = clamp((m.mood ?? 60) + 6, 0, 100); G.memory.note(b.id, 'saved_toast'); G.host?.noteMoment?.('saved'); }
          else ins(L, [sayMe(pick(C.saved)), ['inner', fillT(pick(C.failInner), v0)], ...react()]); } },
        { t: C.step.laugh, f: L => { ins(L, [['inner', fillT(pick(C.laughInner), v0)], ...react()]); G.social.bump(b.id, m.id, -3, 0); } },
        { t: fillT(C.step.steer, v0), f: L => { ins(L, [['inner', fillT(pick(C.steerInner), v0)], { do: () => leave(a), ms: 1400 }]); G.social.bump(a.id, m.id, -3, 0); G.social.bump(b.id, m.id, 5, 0); G.memory.note(b.id, 'sided_with', { other: a.id }); } }] }),
        auto: L => ins(L, react()) }];
    return { kind: 'toast', who: [a.id, b.id], beats, noChoice: true, rel: [[a.id, b.id, -6, 0], [b.id, a.id, -8, 0]], rumour: null };
  }

  // ---------------------------------------------------------------- the clock
  // the talk menu: someone with something to tell you, or ask you, brings it up first
  G.on('talk', (npc, phone) => { try { if (!npc.extra && (followUp(npc) || askFlow(npc, phone))) return true; } catch (e) { console.warn(e); } return false; }, { name: 'town:news' });
  // while a scene plays out, or two people near you are talking about something, the room's small talk hushes (so the bubbles don't trip over each other)
  G.on('hush', (a, b, withPlayer) => { const L = G.drama.live(); return !!(!withPlayer && ((L && !L.stage) || oh)); }, { name: 'town' });
  // their memories of you, in words (lines.memory kinds)
  if (T.memory) { const L = world.lines.memory ||= {}; for (const k in T.memory) L[k] ||= T.memory[k]; }
  G.lives.on(onNews);
  // a town already in the middle of its stories: once per save, a couple or two who've been seeing each other a while and
  // a feud already going (never the cast, never anyone the story has spoken for), so there are ups and downs from the first days
  function seed() { const s = S(); if (s.seeded) return; s.seeded = 1; const Sd = T.lives?.seed || {}, d = clock.dayIndex(), used = new Set();
    const bg = Object.values(G.people).filter(p => !p.def.core && !p.playing && (p.def.age || 30) >= 20), pairs = [];
    for (let i = 0; i < bg.length; i++) for (let j = i + 1; j < bg.length; j++) { const a = bg[i], b = bg[j]; if (G.lives.kin(a.id, b.id) || G.lives.authored(a.id, b.id)) continue;
      pairs.push({ a, b, c: G.lives.compat(a, b) + (a.def.role === b.def.role ? .4 : 0) + Math.random() * .3, love: G.lives.canRomance(a.id, b.id) && !G.social.partnerOf(a.id) && !G.social.partnerOf(b.id) }); }
    const take = (list, n, f) => { for (const q of list) { if (n <= 0) break; if (used.has(q.a.id) || used.has(q.b.id)) continue; used.add(q.a.id); used.add(q.b.id); f(R(q.a.id, q.b.id), R(q.b.id, q.a.id)); n--; } };
    take(pairs.filter(q => q.love && q.c > 0).sort((x, y) => y.c - x.c), Sd.couples ?? 2, (X, Y) => { X.met = Y.met = 1; X.dating = Y.dating = 1; X.lc = Y.lc = 1; X.lcr = 1; X.since = Y.since = d - 9; X.r = Math.max(X.r, 60); Y.r = Math.max(Y.r, 54); X.f = Math.max(X.f, 24); Y.f = Math.max(Y.f, 20); });
    take(pairs.filter(q => q.c < -.1).sort((x, y) => x.c - y.c), Sd.feuds ?? 1, (X, Y) => { X.met = Y.met = 1; X.lx = Y.lx = 1; X.lxd = Y.lxd = d - 1; X.wasRival = Y.wasRival = 1; X.f = Math.min(X.f, -24); Y.f = Math.min(Y.f, -20); });
  }
  try { seed(); } catch (e) { console.warn('town seed', e); }
  let acc = 0, slow = 0, lastT = G.state.time;
  function tick(dt) {
    if (!me()?.playing) return; ohStep();
    if ((acc += dt) < .5) return; acc = 0; if (guest) { if (G.state.time - lastT > 30) bye(P(guest.id), true); else guestStep(); } lastT = G.state.time;
    if (++slow % 3) return; // every second and a half: one job at a time, by turn
    try { [stories, overheard, partyScenes, dropBy, calls, adviceTick][(slow / 3) % 6](); } catch (e) { console.warn('town', e); }
  }
  // for tests and the cheats
  const debug = { ask: (id, k, o) => { S().asks[id] = { k, o, t: Math.round(clock.time), pl: G.notes?.hereAsPlace?.() || null, to: me().id }; }, story: (s, a, b) => { C.reset?.(); S().st.push({ s, a, b, t: Math.round(clock.time), pl: null }); S().lastScene = -1e9; S().day.n = 0; },
    drop: () => { C.reset?.(); S().visT = -1e9; if (G.state.drama) G.state.drama.lastT = -1e9; S().vis = {}; const r = Math.random; Math.random = () => 0; try { dropBy(); } finally { Math.random = r; } },
    call: () => { C.reset?.(); S().callT = -1e9; if (G.state.drama) G.state.drama.lastT = -1e9; const r = Math.random; Math.random = () => 0; try { calls(); } finally { Math.random = r; } },
    overhear: () => { C.reset?.(); S().ohT = 0; overheard(); return !!oh; }, party: why => { C.reset?.(); const s = S(), k = partyNow()?.key; if (k && s.pty?.k !== k) s.pty = { k, n: 0, t: -1e9, arr: -1e9, done: [] }; if (s.pty) { s.pty.arr = -1e9; s.pty.t = -1e9; } const r = Math.random; Math.random = () => 0; try { partyScenes(why); } finally { Math.random = r; } },
    resolve: () => { for (const a of S().adv) a.due = Math.min(a.due, clock.time); adviceTick(); }, stories, onNews };
  return { tick, askFlow, followUp, partyNow, debug, guest: () => guest };
}
