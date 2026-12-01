// ARCS: their own summers, choices that matter, and how the town sees you. World-agnostic: every word, place and person
// is world data (world.arcs; see the world's SCHEMA.md, "arcs.js"). Joins the game only through hooks (core/hooks.js).
//  1. Their own summers. Each of the cast wants something this season, in stages that come over days from their own
//     days (a little each day), your help or your hindrance, and what happens around them. You see it only in the world:
//     what they say when you talk, what you notice seeing them (the inner voice), where they go (`G.wants.force`), things
//     that appear in their rooms and the town (`props`, drawn by ui/arcs.js), scenes you come upon (`G.drama.stage`), and the
//     rumours that reach the overheard talk. Close enough (the gate: friendship or romance, and trust) they tell you what it
//     is, and from then on the talk menu has a way to help or to get in the way. It ends one of a few ways; the town keeps
//     it (memory, their opinions of each other in world.lore, feelings, a flag `arc_<id>_<ending>`). An ending holds for the
//     season; an open one can start again as a new chapter when the season turns.
//  2. Choices that matter (`dilemmas`): a friend asks you to keep something, you see something you could tell, two friends
//     each want you on their side, someone asks you to cover for them, a chance to take the credit. Each is presented in the
//     world (they bring it up when you talk, or you come upon it), remembered (G.memory, and trust: state.arcs.tr), and comes
//     back days later (a note, an invitation, a word when you meet, someone who comes to sit with you or gets up and leaves
//     when you walk in, something told to you that wouldn't have been, an arc nudged one way).
//  3. A reputation (`rep`): a few dimensions that move slowly with what you do (the memory kinds, drink, rumours you start,
//     hearts broken, the choices above), per circle (who saw it counts more), told back in words: a greeting, an invitation,
//     what's said about you (a rumour the overheard talk can pick up), and a line in the People panel. Never a number.
// Saved: state.arcs = { a: { id: arc }, d: { dilemmaId: taken }, tr: { npc: { player: n } }, rep: { player: { c, w } },
//   q: [later], g: { npc: { player: line } }, av: { npc: { player: until } }, sit: {...}, k: {...}, op: {...}, home: {...} }.
// Old saves have none of it: everything is created when first needed.
import { TS, pick, clamp, strHash } from '../core/util.js';
import { dress, occasionFor } from './people.js';

export function makeArcs(G) {
  const { world, clock } = G, A = world.arcs; if (!A) return null;
  const PACE = { pass: 30, drift: .65, scenesPerDay: 2, sceneGap: 90, dilemmaGap: 180, dilemmasPerDay: 2, laterNoteGap: 120, inviteEvery: 1.6, repScale: 1, ...(A.pace || {}) };
  const W = { ask: 'You seem miles away lately.', about: 'About that…', back: 'Back', look: 'Look at {thing}', chat: 'Chat', menuAfter: 'Ask about their life', ...(A.words || {}) };
  const P = id => G.people[id], me = () => G.me(), now = () => performance.now();
  const S = () => { const s = (G.state.arcs ||= {}); for (const k of ['a', 'd', 'tr', 'rep', 'g', 'av', 'sit', 'k', 'op', 'home']) s[k] ||= {}; s.q ||= []; return s; };
  const day = () => clock.dayIndex(), seasonKey = () => Math.floor(day() / (clock.seasonLength || 7));
  const R = (a, b) => G.social.rel(a, b), bump = (a, b, f, r) => G.social.bump(a, b, f || 0, r || 0);
  const IN = (h, a, b) => (a <= b ? h >= a && h < b : h >= a || h < b);
  const hourIn = hs => { if (!hs) return true; let h = clock.hour(); if (hs[1] > 24 && h < hs[1] - 24) h += 24; return h >= hs[0] && h < hs[1]; };
  const pron = p => (p?.def?.look?.sex === 'm' || p?.sex === 'm' ? { he: 'he', him: 'him', his: 'his' } : { he: 'she', him: 'her', his: 'her' });
  const varsFor = (p, extra) => { const m = me(), o = pron(p); return { name: m?.short || '', who: p?.short || '', he: o.he, him: o.him, his: o.his, ...extra }; };
  const fillT = (t, v = {}) => String(t ?? '').replace(/\{(\w+)\}/g, (s, k) => { if (v[k] != null) return v[k]; const l = k.charAt(0).toLowerCase() + k.slice(1); return v[l] != null ? String(v[l]).charAt(0).toUpperCase() + String(v[l]).slice(1) : s; });
  const one = (v, vars) => fillT(pick([].concat(v || []).filter(Boolean)) || '', vars);
  const sensible = (t, p) => !G.social.sensible || G.social.sensible(t, p);
  const fit = (list, p, vars) => { const all = [].concat(list || []).map(t => fillT(t, vars)).filter(Boolean); const ok = all.filter(t => sensible(t, p) && (!G.drama?.fits || G.drama.fits(t))); return pick(ok.length ? ok : []) || ''; };
  const C = () => G.calm || { free: () => true, ok: () => true, did() {}, scale: n => n, fewer: p => p };
  const busyAct = /work|sleep|train|lifeguard|shoot|study/;
  const free = p => p && !p.playing && !p.extra && !p.follow && !p.hold && !(p.approach > now()) && p.pose !== 'sleep' && !G.planFor?.(p.id) && !G.atWork?.(p); // STAFF: a scene waits for their break
  const awake = p => p.pose !== 'sleep' && G.routineNow?.(p)?.act !== 'sleep';
  const memo = (id, kind, data = {}) => G.memory?.note(id, kind, { ...data, arcs: true });
  const say = (p, t) => { if (p && t && p.scene === G.here()) G.sayKeep(p, t); };

  // ================================================================ trust: what you did with what they told you
  const trust = (npc, who = me()?.id) => S().tr[npc]?.[who] || 0;
  const addTrust = (npc, n, who = me()?.id) => { if (!npc || !who || !n) return; const t = (S().tr[npc] ||= {}); t[who] = clamp((t[who] || 0) + n, -100, 100); };

  // ================================================================ 3. reputation (first: the arcs and the choices feed it)
  const RP = A.rep || {}, DIMS = Object.keys(RP.dims || {}), CIRC = A.circles || {};
  const circleOf = p => { if (!p) return null; for (const [c, d] of Object.entries(CIRC)) if ((d.people || []).includes(p.id)) return c; for (const [c, d] of Object.entries(CIRC)) if ((d.roles || []).includes(p.def?.role)) return c; return CIRC._default && CIRC[CIRC._default] ? CIRC._default : null; };
  const circles = () => Object.keys(CIRC).filter(c => c !== '_default' && typeof CIRC[c] === 'object');
  function repOf(pid = me()?.id) { const s = S().rep; if (!pid) return null; let r = s[pid];
    if (!r) { r = s[pid] = { c: {}, w: {} }; const st = RP.start?.[pid] || {}; for (const c of circles()) { r.c[c] = {}; for (const d of DIMS) r.c[c][d] = clamp((st[d] || 0) + (st[c]?.[d] || 0), -100, 100); } r.w = wordsKey(r); }
    for (const c of circles()) { r.c[c] ||= {}; for (const d of DIMS) r.c[c][d] ??= 0; } return r; }
  // something you did, seen by `who` (and whoever is in the room), heard about by everyone else in time
  function repAdd(dims, o = {}) {
    const m = me(); if (!m || !dims || G.state.cheats?.quiet) return; const r = repOf(m.id), here = new Set();
    for (const id of [].concat(o.who || [])) { const c = circleOf(P(id)); if (c) here.add(c); }
    if (!o.unseen) for (const p of G.peopleHere()) if (p !== m && !p.extra && p.pose !== 'sleep') { const c = circleOf(p); if (c) here.add(c); }
    for (const c of circles()) { const w = here.has(c) ? 1 : (o.heard ?? .35);
      for (const [d, n0] of Object.entries(dims)) { if (!(d in r.c[c])) continue; const v = r.c[c][d], n = n0 * w * PACE.repScale, k = n > 0 ? 1 - Math.max(0, v) / 110 : 1 + Math.min(0, v) / 110; r.c[c][d] = clamp(v + n * k, -100, 100); } }
    const was = r.w, w2 = wordsKey(r); r.w = w2; for (const k of Object.keys(w2)) if (w2[k] && (w2[k][0] !== was?.[k]?.[0] || +w2[k].slice(1) > +(was?.[k]?.slice(1) || 0))) talkOf(k, w2[k]); // only when it grows stronger (or turns)
  }
  // the town's words for you: the strongest one or two things, said plainly; per circle where it differs
  const band = v => { const a = Math.abs(v); return a >= 50 ? 3 : a >= 25 ? 2 : a >= 12 ? 1 : 0; };
  function wordsKey(r) { const out = {}; for (const d of DIMS) { const v = avg(r, d), b = band(v); out[d] = b ? (v > 0 ? '+' : '-') + b : ''; } return out; }
  const avg = (r, d) => { const cs = circles(); return cs.length ? cs.reduce((s, c) => s + (r.c[c]?.[d] || 0), 0) / cs.length : 0; };
  function wordFor(d, v, circle) { const D = RP.dims[d] || {}, b = band(v), sign = v > 0 ? 'pos' : 'neg'; if (!b) return '';
    const own = circle && CIRC[circle]?.words?.[d]?.[sign], base = own || D[sign]; if (!base) return '';
    const deg = RP.degree?.[b] ?? ['', 'a little ', '', 'very '][b]; return Array.isArray(base) ? base[Math.min(base.length - 1, b - 1)] : (D.noDegree || own ? base : deg + base); }
  function topWords(vals, circle, n = 2) { return DIMS.map(d => [d, vals(d)]).filter(([, v]) => band(v) > 0).sort((a, b) => Math.abs(b[1]) * (RP.dims[b[0]]?.weight ?? 1) - Math.abs(a[1]) * (RP.dims[a[0]]?.weight ?? 1)).slice(0, n).map(([d, v]) => wordFor(d, v, circle)).filter(Boolean); }
  const andList = ws => (ws.length <= 1 ? ws[0] || '' : ws.slice(0, -1).join(', ') + ' and ' + ws.at(-1));
  // { lead, circles: [[name, words]] } for the People panel (ui/arcs.js)
  function repWords(pid = me()?.id) { const r = repOf(pid); if (!r) return null; const L = RP.lines || {}, m = P(pid);
    const all = topWords(d => avg(r, d), null), lead = all.length ? fillT(L.lead || 'The town thinks you\'re {words}.', { words: andList(all), name: m?.short || '' }) : fillT(L.none || 'The town hasn\'t made up its mind about you yet.', { name: m?.short || '' });
    const cs = []; for (const c of circles()) { const ws = topWords(d => r.c[c][d], c); if (!ws.length || andList(ws) === andList(all)) continue; cs.push([CIRC[c].n || c, fillT(L.circle || '{words}', { words: andList(ws) })]); }
    return { lead, circles: cs.slice(0, 3) }; }
  // the town talks about you: a rumour the overheard talk can pick up, among people of the circle that saw it
  function talkOf(d, key) { const m = me(), lines = RP.talk?.[d + (key[0] === '+' ? '+' : '-')]; if (!m || !lines?.length) return;
    const knows = G.peopleHere().filter(p => p !== m && !p.extra).map(p => p.id); const others = Object.values(G.people).filter(p => !p.extra && !p.playing && p !== m && (R(p.id, m.id).met || R(m.id, p.id).met));
    for (let i = 0; i < 3 && others.length; i++) knows.push(others.splice(Math.floor(Math.random() * others.length), 1)[0].id);
    if (knows.length < 2) return; G.social.rumour(fillT(pick(lines), { name: m.short }), [m.id], knows); }
  // what you do, as the memory hears it: each kind nudges trust and the town's view (world.arcs.trust, rep.memory)
  G.on('remembered', (id, kind, data) => { if (data?.arcs) return; const t = A.trust?.[kind]; if (t) addTrust(id, t); const d = RP.memory?.[kind]; if (d) repAdd(d, { who: id }); }, { name: 'arcs' });

  // ================================================================ 1. their own summers
  const ARCS = A.people || {};
  const fresh = (id, ch = 1, last = null) => ({ st: 0, pts: 0, day: day(), t: Math.round(clock.time), help: 0, hurt: 0, by: {}, ch, last, said: {}, did: {}, told: {}, sc: {} });
  const arc = id => { const s = S().a; if (!ARCS[id]) return null; return (s[id] ||= fresh(id)); };
  const stageOf = id => { const a = arc(id), D = ARCS[id]; return a && D ? D.stages[Math.min(a.st, D.stages.length - 1)] : null; };
  const known = (id, pid = me()?.id) => !!arc(id)?.told?.[pid];
  const ended = id => S().a[id]?.end || null;
  const endingOf = id => { const e = ended(id); return e ? (ARCS[id].endings || []).find(x => x.id === e) : null; };
  const byMe = (a, pid = me()?.id) => (a.by[pid] ||= { h: 0, x: 0 });
  const gateMet = (id, npc) => { const g = ARCS[id].gate || {}, m = me(); if (!m) return false; const Rr = R(id, m.id);
    return trust(id) >= (g.trust ?? -15) && (Rr.f >= (g.f ?? 30) || (g.r != null && Rr.r >= g.r) || (g.lore != null && (G.lore?.debug?.heard?.(id) || 0) >= g.lore)); };
  // conditions shared by stages, endings and dilemmas
  function cond(c, ctx = {}) { if (!c) return true; const m = me(), s = S();
    if (c.flag && ![].concat(c.flag).every(f => G.state.flags[f])) return false;
    if (c.unless && [].concat(c.unless).some(f => G.state.flags[f])) return false;
    if (c.help != null && (ctx.a?.help || 0) < c.help) return false;
    if (c.hurt != null && (ctx.a?.hurt || 0) < c.hurt) return false;
    if (c.lessHurt != null && (ctx.a?.hurt || 0) >= c.lessHurt) return false;
    if (c.end) for (const [id, es] of Object.entries(c.end)) { const e = ended(id); if (!e || (es !== true && ![].concat(es).includes(e))) return false; }
    if (c.notEnd) for (const [id, es] of Object.entries(c.notEnd)) { const e = ended(id); if (e && (es === true || [].concat(es).includes(e))) return false; }
    if (c.arc) { const [id, lo, hi] = c.arc, a = arc(id); if (!a || a.end || a.st < (lo ?? 0) || (hi != null && a.st > hi)) return false; }
    if (c.rel) { const [a, b, n] = c.rel; if (R(a, b).f < n) return false; }
    if (c.f != null && ctx.npc && m && R(ctx.npc.id, m.id).f < c.f) return false;
    if (c.r != null && ctx.npc && m && R(ctx.npc.id, m.id).r < c.r) return false;
    if (c.trust != null && ctx.npc && trust(ctx.npc.id) < c.trust) return false;
    if (c.known && !known(c.known)) return false;
    if (c.took && ![].concat(c.took).every(d => s.d[d])) return false;
    if (c.notTook && [].concat(c.notTook).some(d => s.d[d])) return false;
    if (c.chose) { const [d, o] = c.chose; if (s.d[d]?.c !== o && ![].concat(o).includes(s.d[d]?.c)) return false; }
    if (c.hours && !hourIn(c.hours)) return false;
    if (Array.isArray(c.days) && !c.days.includes(clock.weekday())) return false;
    if (c.season && ![].concat(c.season).includes(clock.season())) return false;
    if (c.weather && ![].concat(c.weather).includes(G.state.weather || 'clear')) return false;
    if (c.not && m && [].concat(c.not).includes(m.id)) return false; // never for whoever you are playing
    if (c.calendar) { const e = (world.drama?.calendar || []).find(x => x.id === c.calendar); if (!e || (e.season && e.season !== clock.season()) || clock.dayOfSeason() < e.day || (clock.dayOfSeason() === e.day && clock.hour() < (e.from || 19) + 2)) return false; } // that night has happened this season
    if (c.chance != null && Math.random() > c.chance) return false;
    return true; }
  const knowers = p => { const ids = new Set(Object.values(G.people).filter(q => q.scene === p.scene && q !== p && !q.extra && !q.playing).map(q => q.id));
    const fr = Object.values(G.people).filter(q => q !== p && !q.extra && !q.playing && R(p.id, q.id).f >= 30).sort(() => Math.random() - .5).slice(0, 2); for (const q of fr) ids.add(q.id); return [...ids]; };
  const rumour = (text, about, p) => { if (!text) return; const k = knowers(p); if (k.length) G.social.rumour(fillT(text, varsFor(p)), [].concat(about), k); };

  // a day goes by in their life: a little closer by themselves, and a stage when it's due
  function passive(id, a, D, d = day()) { const st = D.stages[a.st + 1]; if (!st) return; const k = 'p' + d; if (a.did[k]) return; a.did[k] = 1; for (const x of Object.keys(a.did)) if (/^p\d+$/.test(x) && +x.slice(1) < day() - 8) delete a.did[x];
    const dr = st.drift ?? D.drift ?? PACE.drift; a.pts += Math.floor(dr) + (Math.random() < dr % 1 ? 1 : 0); } // drift: points a day on their own (1.4: one, and sometimes two)
  function advance(id, force, d = day()) {
    const a = arc(id), D = ARCS[id]; if (!a || a.end) return false; const st = D.stages[a.st + 1]; if (!st) return false; const n = st.need || {};
    if (!force && (d - a.day < (typeof n.days === 'number' ? n.days : n.wait ?? 1) || a.pts < (n.pts ?? 2) || !cond(n, { a }))) return false;
    a.st++; a.pts = Math.max(0, a.pts - (n.pts ?? 2)); a.day = d; a.t = Math.round(clock.time); const p = P(id);
    if (st.rumour && p) rumour(st.rumour, [id], p);
    if (st.flag) G.state.flags[st.flag] = 1;
    if (st.note && p) noteFrom(p, st.note, a);
    if (st.end) finish(id); return true; }
  function noteFrom(p, n, a) { const m = me(); if (!m) return; const mine = byMe(a); if (n.to === 'helper' && !(mine.h > 0)) return; if (n.f != null && R(p.id, m.id).f < n.f) return; if (n.trust != null && trust(p.id) < n.trust) return;
    G.notes.deliver(m.id, { from: p.id, kind: 'note', mood: n.mood || 'hello', text: `${one(n.text, varsFor(p))}\n— ${p.short}` }); }
  // how it ends: the first ending whose conditions hold (the last is what happens if nothing else did)
  function finish(id, endId) {
    const a = arc(id), D = ARCS[id], p = P(id); if (!a || a.end) return; const E = D.endings || [];
    const e = (endId && E.find(x => x.id === endId)) || E.find(x => x.if && cond(x.if, { a })) || E.filter(x => !x.early).at(-1) || E.at(-1); if (!e) return;
    a.end = e.id; a.endT = Math.round(clock.time); a.se = seasonKey(); a.after = {}; G.state.flags[`arc_${id}_${e.id}`] = 1; G.state.flags[`arc_${id}_done`] = 1;
    if (p && e.rumour) rumour(e.rumour, [id], p);
    for (const [x, y, f, r] of e.rel || []) bump(x, y, f, r);
    for (const [who, ops] of Object.entries(e.opinions || {})) for (const [about, line] of Object.entries(ops)) { (S().op[who] ||= {})[about] = line; applyOpinion(who, about, line); }
    if (e.home && p) { S().home[id] = e.home; p.def.home = { ...e.home }; }
    for (const [x, eff] of Object.entries(e.arcs || {})) arcEffect(x, eff);
    for (const f of [].concat(e.flags || [])) G.state.flags[f] = 1;
    if (e.money && p) p.money = (p.money || 0) + e.money;
    const m = me(), mine = m && a.by[m.id]; // you were part of it: they remember, and so does the town
    if (m && mine && (mine.h || mine.x)) { if (mine.h >= mine.x) { if (e.rep) repAdd(e.rep, { who: id, heard: .5 }); memo(id, e.mem || 'helped', { place: e.memPlace }); addTrust(id, 6); } else { memo(id, e.memHurt || 'tempted'); addTrust(id, -6); } }
    if (e.note && p) noteFrom(p, e.note, a);
    if (e.give && m && mine?.h) G.bag().push({ ...e.give });
  }
  function arcEffect(id, eff) { const a = arc(id); if (!a || a.end) return; if (eff.pts) a.pts += eff.pts; if (eff.help) a.help += eff.help; if (eff.hurt) { a.hurt += eff.hurt; a.pts = Math.max(0, a.pts - eff.hurt); } if (eff.flag) G.state.flags[eff.flag] = 1; if (eff.end) finish(id, eff.end); if (eff.advance) advance(id, true); if (eff.hurt || eff.flag) early(id); }
  function early(id) { const a = arc(id), D = ARCS[id]; if (!a || a.end) return; const e = (D.endings || []).find(x => x.early && cond(x.if, { a })); if (e) finish(id, e.id); }
  const applyOpinion = (who, about, line) => { const L = world.lore?.people?.[who]; if (L) (L.opinions ||= {})[about] = line; };
  // a new season: an open ending can start again, a new chapter
  function chapters() { const s = S(); for (const [id, a] of Object.entries(s.a)) { if (!a.end || a.se === seasonKey() || !ARCS[id]) continue; const e = endingOf(id); if (!e?.open) continue; s.a[id] = fresh(id, (a.ch || 1) + 1, a.end); s.a[id].told = a.told; s.a[id].by = {}; s.a[id].st = e.open === true ? 0 : Math.min(+e.open || 0, ARCS[id].stages.length - 2); } } // `open: n` picks up again where it stands (a hull still on its trestles)

  // ---- in the talk: the line they say about it, and the way in (asking, then helping or hindering) ----
  function openingLine(npc) {
    const m = me(), s = S(), id = npc.id, g = s.g[id]?.[m.id]; if (g) { delete s.g[id][m.id]; return fillT(g, varsFor(npc)); } // something that came back to them (a choice you made)
    const a = S().a[id], D = ARCS[id]; if (!a || !D || npc.playing) return '';
    if (a.end) { const e = endingOf(id); if (!e?.after) return ''; const k = m.id; a.after ||= {}; const n = a.after[k] || 0; if (n >= (e.afterTimes ?? 2) || (n && Math.random() < .5)) return ''; a.after[k] = n + 1; return fit(e.after, npc, varsFor(npc)); }
    const st = stageOf(id); if (!st) return ''; const key = m.id + ':' + a.st, last = a.said[key]; if (last != null && clock.time - last < 1440) return ''; if (R(id, m.id).f < (st.sayF ?? 0)) return '';
    const lines = (known(id) && st.known) || (a.ch > 1 && a.st === 0 && D.again?.[a.last]) || (a.ch > 1 && a.st === 0 && D.again?._) || st.say; const t = fit(lines, npc, varsFor(npc)); if (!t) return '';
    a.said[key] = Math.round(clock.time); for (const k of Object.keys(a.said)) if (clock.time - a.said[k] > 1440 * 10) delete a.said[k]; return t; }
  const backTo = npc => ({ t: W.back, f: () => G.ui.converse(npc, G.social.moodOf(npc, me()), [`${npc.name} · ${G.social.header(npc, me())}`], G.social.menu(npc)) });
  function tellGoal(npc) { const id = npc.id, a = arc(id), D = ARCS[id], m = me(); a.told[m.id] = 1; bump(id, m.id, 2); G.emote?.(npc, 'note', 2200);
    const st = stageOf(id), lines = [...[].concat(D.tell || []).map(t => fillT(t, varsFor(npc))), st?.known ? fit(st.known, npc, varsFor(npc)) : ''].filter(Boolean);
    G.ui.converse(npc, D.mood || 'smile', lines, G.social.menu(npc)); }
  const optsFor = (id, st) => { const a = arc(id), m = me(), mine = []; for (const [kind, list] of [['help', st.help], ['hinder', st.hinder]]) for (const h of list || []) { const k = `${m.id}:${a.st}:${h.id}`; if (h.once !== false && a.did[k]) continue; if (h.need && !needOk(h.need, P(id))) continue; mine.push({ h, kind, k }); } return mine; };
  function needOk(n, npc) { const m = me(); if (n.money && !G.state.cheats?.money && (m.money || 0) < n.money) return false; if (n.here && ![].concat(n.here).includes(G.notes?.hereAsPlace?.()) && !(n.home && G.scene(npc.scene)?.home && npc.scene === m.scene)) return false;
    if (n.home && !(npc.scene === m.scene && G.scene(m.scene)?.home)) return false; if (n.met && !(R(m.id, n.met).met || R(n.met, m.id).met)) return false; if (n.friend && R(n.friend[0], m.id).f < n.friend[1]) return false; if (n.skill && (G.skills?.level?.(m, n.skill[0]) || 0) < n.skill[1]) return false; if (n.not && [].concat(n.not).includes(m.id)) return false; if (n.hours && !hourIn(n.hours)) return false; return cond(n.cond || null, { npc }); }
  function aboutMenu(npc) { const id = npc.id, st = stageOf(id), D = ARCS[id], v = varsFor(npc), opts = optsFor(id, st);
    const line = fit(st.ask || st.known || st.say, npc, v) || one(D.idle, v);
    G.ui.converse(npc, D.mood || 'smile', [line].filter(Boolean), [...opts.map(({ h, kind, k }) => ({ t: fillT(h.t, v) + (h.cost ? ` · ${G.price(h.cost)}` : ''), f: () => doHelp(npc, h, kind, k) })), backTo(npc)]); }
  function doHelp(npc, h, kind, k) {
    const id = npc.id, a = arc(id), m = me(), v = varsFor(npc); if (!a || a.end) return;
    if (h.cost && !G.state.cheats?.money) { if ((m.money || 0) < h.cost) { G.ui.converse(npc, 'neutral', [one(A.lines?.short || 'You haven\'t got it. Not today.', v)], G.social.menu(npc)); return; } m.money -= h.cost; } if (h.cost) npc.money = (npc.money || 0) + h.cost;
    a.did[k] = 1; const mine = byMe(a);
    if (kind === 'help') { a.pts += h.pts ?? 2; a.help += h.weight ?? 1; mine.h++; } else { const n = h.hurt ?? 2; a.hurt += n; a.pts = Math.max(0, a.pts - n); mine.x++; }
    bump(id, m.id, h.f ?? (kind === 'help' ? 4 : 1), h.r || 0); if (h.trust) addTrust(id, h.trust); if (h.rep) repAdd(h.rep, { who: id }); memo(id, h.mem || (kind === 'help' ? 'helped' : 'tempted'));
    if (h.drunk) { npc.drunk = clamp((npc.drunk || 0) + h.drunk, 0, 100); npc.peak = Math.max(npc.peak || 0, npc.drunk); }
    if (h.flag) G.state.flags[h.flag] = 1; for (const [x, eff] of Object.entries(h.arcs || {})) arcEffect(x, eff);
    if (h.give) G.bag().push({ ...h.give }); if (h.emote !== false) G.emote?.(npc, kind === 'help' ? 'heart' : 'dots', 2200);
    const reply = fit(h.say, npc, v), lines = [h.me ? [1, fillT(h.me, v)] : null, reply].filter(Boolean), go = () => G.ui.converse(npc, kind === 'help' ? 'smile' : 'neutral', lines.length ? lines : ['…'], G.social.menu(npc));
    if (h.time) { const t = h.time; G.ui.close(); G.ui.fade(() => { if (t > 40) G.skip(t); else G.state.time += t; if (h.mood) m.mood = clamp((m.mood ?? 60) + h.mood, 0, 100); }, () => { if (h.inner) G.ui.inner(fillT(pick([].concat(h.inner)), v)); go(); }); }
    else { if (h.mood) m.mood = clamp((m.mood ?? 60) + h.mood, 0, 100); go(); if (h.inner) setTimeout(() => G.ui.inner(fillT(pick([].concat(h.inner)), v)), 1200); }
    early(id); }

  // ---- in the world: where they go, what you notice, the scenes, what has appeared ----
  function goes(id, a, D) { const p = P(id); if (!p || p.playing) return; const list = a.end ? endingOf(id)?.goes : stageOf(id)?.goes; if (!list?.length || !G.wants?.force) return;
    list.forEach((g, i) => { const [from, to, place, act, mins, opt] = g, k = `g${a.end ? 'e' : a.st}:${i}:${day()}`; if (a.did[k] || !IN(clock.hour(), from, to)) return; if (opt?.days && !opt.days.includes(clock.weekday())) return;
      if (!free(p) || !awake(p) || (!opt?.force && busyAct.test(G.routineNow?.(p)?.act || '')) || G.state.weather === 'storm') return; a.did[k] = 1; for (const x of Object.keys(a.did)) if (/^g/.test(x) && +x.split(':')[2] < day() - 2) delete a.did[x];
      G.wants.force(p, place, act || 'sit', mins || 90, { kind: 'pastime' }); }); }
  function noticing(id, a, D) { const p = P(id), m = me(); if (!p || p.playing || p.scene !== m.scene || p.extra) return; if (Math.hypot(p.x - m.x, p.y - m.y) > 7 * TS) return;
    const st = a.end ? endingOf(id) : stageOf(id), key = `${m.id}:n:${a.end ? 'e' : a.st}`; if (!st || a.did[key]) return;
    const t = fit(st.inner, m, varsFor(p)), mu = fit(st.mutter, p, varsFor(p)); if (!t && !mu) { a.did[key] = 1; return; }
    if (!C().free('glance') || G.ui.blocking() || G.drama?.live?.()) return; a.did[key] = 1; C().did('glance', 4000);
    if (mu && p.pose !== 'sleep') say(p, mu); if (t) setTimeout(() => G.ui.inner(t), mu ? 2600 : 200); }
  // a place you're at, and a spot near you there (like the town's own scenes: a few tiles off, never on top of you)
  function spotAt(places) { const m = me(), sc = G.scene(m.scene), pid = G.notes?.hereAsPlace?.(); if (!sc || !pid || !places.includes(pid)) return null; if (sc.outdoor && G.drama.shelter?.()) return null;
    const pl = G.places[pid], mx = m.x / TS, my = m.y / TS, max = sc.outdoor ? 11 : 8;
    const cands = (pl?.spots || []).map(q => (Array.isArray(q) ? q : sc.spots?.[q])).filter(q => q && sc.solid?.[q[1]]?.[q[0]] === false).map(q => [q, Math.hypot(q[0] - mx, q[1] - my)]).filter(([, d]) => d > 2.4 && d < max).sort((x, y) => x[1] - y[1]);
    return cands.length ? { at: [cands[0][0][0], cands[0][0][1]], place: pid, face: cands[0][0][3] } : null; }
  const compile = (beats, roles, v) => (beats || []).map(b => { if (!Array.isArray(b)) return b; const [w, t, em] = b; if (w === 'do') { const [, what, who, k] = b, x = roles[who] || P(who);
      if (what === 'emote') return { do: () => G.emote(x, k, 2400), ms: 900 }; if (what === 'leave') return { do: () => { if (x && !x.playing) { x.hold = false; x.gone = true; G.wants?.force?.(x, 'home', 'sit', 120); } }, ms: 1400 };
      const y = roles[k] || P(k); return { do: () => { if (x && y) G.pair(x, y, what, 2600); }, ms: 2200 }; }
    return [w === 'inner' ? 'inner' : (roles[w] || P(w))?.id || w, fillT(t, v), em]; });
  let sceneDay = { d: -1, n: 0 }, lastScene = -1e9;
  function canScene() { if (sceneDay.d !== day()) sceneDay = { d: day(), n: 0 }; return !G.drama?.live?.() && !G.ui.blocking() && sceneDay.n < PACE.scenesPerDay && clock.time - lastScene >= C().scale(PACE.sceneGap) && C().free('scene') && !G.town?.guest?.(); }
  function stageScene(cast, sc, at, opts = {}) { if (opts.place) for (const q of cast) { if (!q || q.dressedByPlayer || q.scene === G.here()) continue; const occ = occasionFor('chat', G.places[opts.place], clock.hour()); if (occ !== q.occasion) { q.occasion = occ; dress(q, occ, clock.season()); } } // walking in from elsewhere: dressed for here, not for the beach they came from
    const v = { kind: opts.kind || 'tender', who: cast.map(p => p.id), beats: sc.beats, noChoice: true, poses: opts.poses, faces: opts.faces, onEnd: opts.onEnd, inner: opts.inner };
    if (!G.drama.stage(v, { at })) return false; sceneDay.n++; lastScene = clock.time; C().did('scene'); return true; }
  function arcScene(id, a, D) { const st = stageOf(id), sc = st?.scene; if (!sc || a.end || a.sc[a.st] || !canScene()) return false; const p = P(id); if (!p || !free(p) || !awake(p) || !hourIn(sc.hours)) return false;
    if (sc.need && !cond(sc.need, { a, npc: p })) return false; const cast = [p, ...(sc.with || []).map(P)]; if (cast.some(q => !q || (q !== p && (!free(q) || !awake(q))))) return false;
    const at = spotAt(sc.at || []); if (!at) return false; const roles = { a: cast[0], b: cast[1], c: cast[2] }, v = varsFor(p, { b: cast[1]?.short || '' });
    const beats = compile(sc.beats, roles, v); if (sc.choose) beats.push({ choose: L => (L.watched ? { title: fillT(sc.choose.title || p.short, v), text: fillT(sc.choose.text || '', v), options: sc.choose.options.map(h => ({ t: fillT(h.t, v), f: () => sceneChoice(p, h, v) })) } : null), auto: () => {} });
    if (!stageScene(cast, { beats }, at.at, { place: at.place, poses: sc.poses, faces: sc.poses ? [at.face || 'down'] : null, onEnd: ({ watched }) => { if (watched) { const m = me(); byMe(a); if (sc.seen) for (const [x, eff] of Object.entries(sc.seen)) arcEffect(x, eff); if (st.seenKnown && m) a.told[m.id] = 1; } } })) return false;
    a.sc[a.st] = 1; return true; }
  function sceneChoice(p, h, v) { const a = arc(p.id), m = me(); if (!a) return; const mine = byMe(a), kind = h.hurt ? 'hinder' : h.pts || h.help ? 'help' : 'none';
    if (kind === 'help') { a.pts += h.pts ?? 1; a.help += h.weight ?? 1; mine.h++; } if (kind === 'hinder') { a.hurt += h.hurt; mine.x++; }
    if (h.f || h.r) bump(p.id, m.id, h.f, h.r); if (h.trust) addTrust(p.id, h.trust); if (h.rep) repAdd(h.rep, { who: p.id }); if (h.mem) memo(p.id, h.mem); if (h.flag) G.state.flags[h.flag] = 1;
    for (const [x, eff] of Object.entries(h.arcs || {})) arcEffect(x, eff); if (h.say) setTimeout(() => say(p, fit(h.say, p, v)), 400); if (h.inner) setTimeout(() => G.ui.inner(fillT(pick([].concat(h.inner)), v)), 1600); early(p.id); }

  // ---- what has appeared in the world: things in their rooms and the town (drawn by ui/arcs.js) ----
  function props(sceneId) { const out = [];
    for (const [id, D] of Object.entries(ARCS)) { const a = S().a[id]; if (!a) continue; const list = [];
      D.stages.forEach((st, i) => { if (i > a.st || (a.end && st.gone)) return; for (const pr of [].concat(st.prop || [])) if (pr.until == null || a.st < pr.until) list.push(pr); });
      if (a.end) { const e = endingOf(id); for (const pr of [].concat(e?.prop || [])) list.push(pr); const drop = new Set([].concat(e?.drop || [])); for (let i = list.length - 1; i >= 0; i--) if (drop.has(list[i].id)) list.splice(i, 1); }
      for (const pr of list) if (pr.scene === sceneId) out.push({ ...pr, arc: id }); }
    return out; }

  // ================================================================ 2. choices that matter
  const DIL = A.dilemmas || [];
  let dilDay = { d: -1, n: 0 }, lastDil = -1e9;
  const canDil = () => { if (dilDay.d !== day()) dilDay = { d: day(), n: 0 }; return dilDay.n < PACE.dilemmasPerDay && clock.time - lastDil >= C().scale(PACE.dilemmaGap); };
  const dilReady = (d, npc) => !S().d[d.id] && (S().k['dm:' + d.id] || 0) < 3 && cond(d.when, { npc, a: d.when?.arc ? arc(d.when.arc[0]) : null }) && !(d.when?.not || []).includes(me()?.id) && !d.who.includes(me()?.id);
  // they bring it up when you talk to them
  function talkDilemma(npc, phone) { if (!canDil() || (!phone && G.own?.dutyFirst?.(npc))) return false; /* DUTIES: at work, they talk about the work first; the dilemma waits for the next talk */ const d = DIL.find(x => x.how === 'talk' && x.who[0] === npc.id && (!phone || x.phone) && dilReady(x, npc)); if (!d) return false;
    const v = dVars(d); dilDay.n++; lastDil = clock.time; S().d[d.id] = { c: null, t: Math.round(clock.time), by: me().id, open: 1 };
    G.ui.converse(npc, d.mood || 'neutral', [].concat(d.open || []).map(t => (Array.isArray(t) ? [t[0], fillT(t[1], v)] : fillT(t, v))), d.options.map(o => ({ t: fillT(o.t, v), act: o.act ? fillT(o.act, v) : undefined /* CHILL */, f: () => choose(d, o) })).concat(
      // TALK: "Not now" (twice at most): it waits for another day, and the talk goes on (their story, the rest of the menu)
      (S().k['dl:' + d.id] || 0) < 2 ? [{ t: W.notNow || 'Not now', f: () => { delete S().d[d.id]; S().k['dl:' + d.id] = (S().k['dl:' + d.id] || 0) + 1; G.ui.converse(npc, 'neutral', [one(A.lines?.notNow || 'Later, then.', v)], G.social.menu(npc)); } }] : []));
    return true; }
  const dVars = d => { const a = P(d.who[0]), b = P(d.who[1]); return { ...varsFor(a), a: a?.short || '', b: b?.short || '', c: P(d.who[2])?.short || '' }; };
  // you come upon it: staged where you are
  function sceneDilemma() { if (!canDil() || !canScene()) return false;
    for (const d of DIL) { if (d.how !== 'scene' || !dilReady(d)) continue; const cast = d.who.map(P); if (cast.some(p => !p || !free(p) || !awake(p))) continue; const at = spotAt(d.at || []); if (!at) continue;
      const roles = { a: cast[0], b: cast[1], c: cast[2] }, v = dVars(d), beats = compile(d.beats, roles, v);
      beats.push({ choose: L => (L.watched ? { title: fillT(d.title || `${v.a}${v.b ? ' and ' + v.b : ''}`, v), text: fillT(d.text || '', v), options: d.options.map(o => ({ t: fillT(o.t, v), act: o.act ? fillT(o.act, v) : undefined /* CHILL */, f: () => choose(d, o) })) } : null), auto: () => { S().k['dm:' + d.id] = (S().k['dm:' + d.id] || 0) + 1; } });
      if (stageScene(cast, { beats }, at.at, { place: at.place, kind: d.kind === 'sides' ? 'quarrel' : 'tender', poses: d.poses, faces: d.poses ? [at.face || 'down'] : null })) { dilDay.n++; lastDil = clock.time; return true; } }
    return false; }
  function choose(d, o) { // what you chose: felt now, remembered, and some of it comes back later
    const m = me(), s = S(), v = dVars(d), roles = { a: d.who[0], b: d.who[1], c: d.who[2], me: m.id }, who = x => roles[x] || x;
    s.d[d.id] = { c: o.id, t: Math.round(clock.time), by: m.id };
    for (const [x, n] of Object.entries(o.trust || {})) addTrust(who(x), n);
    for (const [x, n] of Object.entries(o.f || {})) bump(who(x), m.id, n, 0);
    for (const [x, y, f, r] of o.rel || []) bump(who(x), who(y), f, r);
    if (o.rep) repAdd(o.rep, { who: d.who }); for (const [x, k] of o.mem || []) memo(who(x), k, { other: o.memOther ? who(o.memOther) : null });
    for (const f of [].concat(o.flags || [])) G.state.flags[f] = 1; for (const [x, eff] of Object.entries(o.arcs || {})) arcEffect(who(x), eff); if (o.flags) for (const id of Object.keys(ARCS)) early(id);
    if (o.cost && !G.state.cheats?.money) m.money = (m.money || 0) - o.cost;
    if (o.rumour) G.social.rumour(fillT(o.rumour, v), (o.rumourAbout || ['a']).map(who), G.peopleHere().filter(p => p !== m && !p.extra).map(p => p.id));
    for (const L of o.later || []) { const [lo, hi] = [].concat(L.days ?? 1), due = clock.time + (lo + Math.random() * ((hi ?? lo) - lo)) * 1440; s.q.push({ ...L, who: who(L.who || 'a'), due: Math.round(due), by: m.id, d: d.id }); } if (s.q.length > 40) s.q.splice(0, s.q.length - 40);
    if (o.emote) for (const [x, k] of Object.entries(o.emote)) G.emote(P(who(x)), k, 2400);
    const sp = P(who(o.who || 'a')), lines = [].concat(o.say || []).map(t => (Array.isArray(t) ? [t[0] === 'me' ? 1 : 0, fillT(t[1], v)] : fillT(t, v))).filter(x => (Array.isArray(x) ? x[1] : x));
    if (lines.length && sp && (d.how === 'talk' || sp.scene === m.scene)) G.ui.converse(sp, o.mood || 'smile', lines, d.how === 'talk' ? G.social.menu(sp) : [{ t: 'Go on', f: () => G.ui.close() }]);
    else if (d.how === 'talk') G.ui.close();
    if (o.inner) setTimeout(() => G.ui.inner(fillT(pick([].concat(o.inner)), v)), lines.length ? 600 : 300);
  }
  // what comes back: days later, through people
  let lastNote = -1e9, lastHere = null;
  function later() { const s = S(), m = me(); if (!m) return;
    for (const L of [...s.q]) { if (L.due > clock.time || L.by !== m.id) { if (L.by !== m.id && clock.time - L.due > 1440 * 5) s.q.splice(s.q.indexOf(L), 1); continue; } const p = P(L.who); if (!p || p.playing) { s.q.splice(s.q.indexOf(L), 1); continue; }
      if (L.if && !cond(L.if, { npc: p })) { s.q.splice(s.q.indexOf(L), 1); continue; }
      const v = varsFor(p, { b: P(L.about)?.short || '' }), text = one(L.text, v);
      if (L.kind === 'note' || L.kind === 'invite') { const h = clock.hour(); if (h < 9 || h > 22.5 || clock.time - lastNote < PACE.laterNoteGap || G.ui.blocking()) continue; lastNote = clock.time; deliverLater(p, L, text); }
      else if (L.kind === 'greet' || L.kind === 'tell') (s.g[p.id] ||= {})[m.id] = text;
      else if (L.kind === 'avoid') (s.av[p.id] ||= {})[m.id] = clock.time + (L.for ?? 2) * 1440;
      else if (L.kind === 'sit') (s.sit[p.id] ||= {})[m.id] = { until: clock.time + (L.for ?? 3) * 1440, line: text };
      else if (L.kind === 'rumour') G.social.rumour(fillT(text, v), [m.id, p.id], knowers(p));
      if (L.rel) for (const [x, y, f, r] of L.rel) bump(x === 'me' ? m.id : x, y === 'me' ? m.id : y, f, r);
      if (L.arcs) for (const [x, eff] of Object.entries(L.arcs)) arcEffect(x, eff);
      if (L.kind === 'greet' && L.cool) bump(p.id, m.id, -Math.abs(L.cool), 0);
      s.q.splice(s.q.indexOf(L), 1); }
    for (const t of [s.g, s.av]) for (const id in t) for (const pid in t[id]) if (typeof t[id][pid] === 'number' && t[id][pid] < clock.time) delete t[id][pid];
    for (const id in s.sit) for (const pid in s.sit[id]) if (s.sit[id][pid].until < clock.time) delete s.sit[id][pid]; }
  function deliverLater(p, L, text) { const m = me(); if (L.kind === 'invite') { const inv = inviteFor(p, L.what, L.place, L.hour, text); if (inv) { G.notes.deliver(m.id, { from: p.id, kind: 'invite', text: `${inv.text}\n— ${p.short || p.def?.short || String(p.def?.name || "").split(" ")[0]}`, invite: inv, mood: 'hello' }); return; } }
    G.notes.deliver(m.id, { from: p.id, kind: 'note', mood: L.mood || 'hello', text: `${text}\n— ${p.short}` }); }
  // an invitation from someone: a plan kind (world.plans), a place, an hour (today if there's time, else tomorrow)
  function inviteFor(p, what, place, hour, text) { const m = me(), k = (G.planKinds?.() || []).find(x => x.id === what) || (G.planKinds?.() || []).find(x => x.place === place); if (!k) return null;
    const pl = place || (k.place === 'party' ? G.partyPlace?.() : k.place === 'theirs' ? `visit:${p.id}` : k.place); if (!pl || (!G.places[pl] && !String(pl).startsWith('visit:'))) return null;
    const h = hour ?? k.hours?.find(x => x >= clock.hour() + 1.5) ?? k.hours?.[0] ?? 19; const at = clock.at(clock.day(), h) > clock.time + 60 ? clock.at(clock.day(), h) : clock.at(clock.day() + 1, h);
    return { text: fillT(text || '', { when: G.when?.(at) || '', place: G.places[pl]?.name || '' }), place: pl, at, what: k.id, act: k.act, state: 'open', tag: G.planTag?.(p, m, k) }; }
  // walking in: someone who'd rather not see you gets up and goes; someone who wants to sit with you comes over
  function arriving() { const m = me(), here = m.scene; if (here === lastHere) return; lastHere = here; const s = S(); if (!here) return;
    setTimeout(() => { if (G.here() !== here) return; for (const p of G.peopleHere()) { if (p === m || p.extra || p.playing) continue;
      const av = s.av[p.id]?.[m.id], cold = trust(p.id) <= -45 && R(p.id, m.id).f < 0; if ((av && av > clock.time) || cold) { const k = 'left:' + p.id + ':' + day(); if (s.k[k] || !free(p) || busyAct.test(p.goal?.act || '')) continue; s.k[k] = 1; G.emote(p, 'cross', 2400); say(p, one(A.lines?.leave || ['I was just going.'], varsFor(p))); setTimeout(() => G.wants?.force?.(p, 'home', 'sit', 120), 1400); continue; }
      const st = s.sit[p.id]?.[m.id]; if (st && free(p) && !busyAct.test(p.goal?.act || '') && Math.random() < .7) { delete s.sit[p.id][m.id]; G.emote(p, 'wave', 2200); p.approach = 0; setTimeout(() => { if (G.here() !== here) return; p.goal = { scene: here, x: Math.round(m.x / TS - .5) + 1, y: Math.round((m.y - 4) / TS - .5), pose: 'stand', act: 'chat' }; p.path = null; p.approach = now() + 45000; p.greeted = true; setTimeout(() => say(p, st.line), 3500); }, 1800); } } }, 2600); }
    // and elsewhere: at a table, a friend who wants to sit with you comes to find you there
  function sitWith() { const m = me(), s = S(), pid = G.notes?.hereAsPlace?.(); if (!pid || !m.sitting || G.ui.blocking()) return; for (const id in s.sit) { const st = s.sit[id]?.[m.id], p = P(id); if (!st || !p || p.scene === m.scene || !free(p) || !awake(p) || busyAct.test(G.routineNow?.(p)?.act || '')) continue;
    delete s.sit[id][m.id]; G.wants?.force?.(p, pid, 'sit', 75); (s.g[id] ||= {})[m.id] = st.line; return; } }

  // ================================================================ reputation in the world: greetings and invitations
  G.on('greet', (greet, npc, o) => { const m = me(); if (!m || o?.phone || npc.extra || npc.playing) return greet; const s = S(), k = 'rg:' + npc.id + ':' + m.id; if ((s.k[k] || -1e9) > clock.time - 2 * 1440 || Math.random() > (RP.greetChance ?? .3)) return greet;
    const r = repOf(m.id), c = circleOf(npc); if (!r || R(npc.id, m.id).f >= (RP.greetUnder ?? 45)) return greet; const vals = d => (c ? r.c[c][d] : avg(r, d));
    const cand = DIMS.map(d => [d, vals(d)]).filter(([, v]) => band(v) >= 2).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
    for (const [d, v] of cand) { const key = d + (v > 0 ? '+' : '-'), L = (c && RP.greet?.[c]?.[key]) || RP.greet?._?.[key]; if (!L?.length) continue; s.k[k] = clock.time; const t = fillT(pick(L), varsFor(npc)); if (G.voice?.aside) { G.voice.aside(npc, t, 'rep'); return greet; } /* SPEECH: its own beat, if it flows */ return `${greet} ${t}`; }
    return greet; }, { priority: -5, name: 'arcs:rep' });
  let repT = 0;
  function repInvite() { const m = me(), r = repOf(m?.id), s = S(); if (!m || !r || !RP.invite) return; if (clock.time - (s.k.ri ?? -1e9) < C().scale(PACE.inviteEvery) * 1440 || G.ui.blocking()) return; const h = clock.hour(); if (h < 10 || h > 19) return;
    const cands = Object.values(G.people).filter(p => !p.extra && !p.playing && p !== m && (R(p.id, m.id).met) && R(p.id, m.id).f >= 0 && R(p.id, m.id).f < 40 && trust(p.id) > -10 && awake(p));
    const opts = []; for (const p of cands) { const c = circleOf(p); if (!c) continue; for (const [key, I] of Object.entries(RP.invite)) { const d = key.slice(0, -1), sign = key.at(-1) === '+' ? 1 : -1, v = r.c[c][d] * sign; if (v >= 25 && (!I.circles || I.circles.includes(c))) opts.push({ p, I, w: v }); } }
    s.k.ri = clock.time; if (!opts.length || Math.random() > .6) return; opts.sort((a, b) => b.w - a.w); const o = opts[Math.floor(Math.random() * Math.min(3, opts.length))];
    if (G.calm && !G.calm.free('note')) { s.k.ri -= 1440 * .8; return; } const inv = inviteFor(o.p, pick([].concat(o.I.what)), null, null, fillT(pick(o.I.text), varsFor(o.p)));
    if (inv) G.notes.deliver(m.id, { from: o.p.id, kind: 'invite', text: `${inv.text}\n— ${o.p.short || o.p.def?.short || String(o.p.def?.name || "").split(" ")[0]}`, invite: inv, mood: 'hello' }); }
  // what you do that nobody writes down: the drink, the sea at night, rumours you start, hearts you break
  let nightKey = '', partners = null;
  function watch() { const m = me(), s = S(); if (!m) return; const h = clock.hour(), nk = m.id + ':' + (day() - (h < 6 ? 1 : 0));
    if (nightKey !== nk) { nightKey = nk; s.k.wd = 0; s.k.ws = 0; }
    if ((m.drunk || 0) >= 70 && !G.atHome() && !s.k.wd) { s.k.wd = 1; repAdd(RP.drink || { wild: 3 }); }
    if ((m.drunk || 0) >= 95 && s.k.wd === 1) { s.k.wd = 2; repAdd(RP.blackout || { wild: 4, reliable: -2 }); }
    if (m.pose === 'swim' && (h >= 22 || h < 4) && !s.k.ws) { s.k.ws = 1; repAdd(RP.nightSwim || { wild: 2 }); }
    for (const x of (G.state.rumours || []).slice(-6)) if (x.by === m.id && !x._arcs) { x._arcs = 1; if (clock.time - x.t < 60) repAdd(RP.gossip || { gossip: 3 }, { who: x.knows }); } // talking about someone (Gossip…): social.js marks it as yours
    const now2 = Object.entries(G.state.rel?.[m.id] || {}).filter(([, x]) => x.dating || x.lovers).map(([k]) => k);
    if (partners && partners.owner === m.id) for (const id of partners.ids) if (!now2.includes(id)) repAdd(RP.breakup || { heart: 4 }, { who: id });
    partners = { owner: m.id, ids: now2 };
    for (const e of world.drama?.calendar || []) { const f = 'event_' + e.id, k = 'ev:' + e.id + ':' + seasonKey(); if (G.state.flags[f] && !s.k[k] && G.here() === G.places[e.place]?.scene) { s.k[k] = 1; repAdd(RP.setPiece || { glam: 1.5 }); } }
    for (const k of Object.keys(s.k)) if (/^ev:/.test(k) && +k.split(':')[2] < seasonKey() - 1) delete s.k[k]; }

  // ================================================================ joining the game
  if (A.memory) { const L = world.lines.memory ||= {}; for (const k in A.memory) L[k] ||= A.memory[k]; }
  { const s = S(); for (const [who, ops] of Object.entries(s.op)) for (const [about, line] of Object.entries(ops)) applyOpinion(who, about, line); for (const [id, h] of Object.entries(s.home)) if (P(id)) P(id).def.home = { ...h }; }
  let opening = null;
  G.on('talk', (npc, phone) => { if (!npc || npc.extra) return false; opening = { id: npc.id, t: now() }; try { return talkDilemma(npc, phone); } catch (e) { console.warn('arcs talk', e); return false; } }, { priority: 5, name: 'arcs' });
  G.on('talkMenu', c => { const { npc } = c; if (!npc || npc.extra || npc.playing) return; const ch = c.choices || [];
    const main = ch.some(x => x.t === W.chat), open = opening && opening.id === npc.id && now() - opening.t < 600 && main; if (open) { opening = null; const l = openingLine(npc); if (l && (!G.voice?.says || G.voice.says(npc, l)) && (!G.voice?.room || G.voice.room(c))) c.lines = [...(c.lines || []), l]; } // SPEECH: only if the hello has room for it
    if (!main || G.state.callWith === npc.id) return; const id = npc.id, D = ARCS[id], a = D && arc(id); if (!a || a.end) return;
    let add = null; if (!known(id)) { if (gateMet(id, npc)) add = { t: fillT(D.ask || W.ask, varsFor(npc)), act: G.chill?.label(npc, D.askAct || G.chill.choices.arcAsk) /* CHILL: an action, not your sentence */, f: () => tellGoal(npc) }; }
    else if (optsFor(id, stageOf(id)).length) add = { t: fillT(D.about || W.about, varsFor(npc)), f: () => aboutMenu(npc) };
    if (!add) return; add._arc = 1; /* TALK: their summer, near the top of the menu */ const out = ch.slice(), i = out.findIndex(x => x.t === W.menuAfter); out.splice(i >= 0 ? i + 1 : 1, 0, add); c.choices = out; }, { priority: 12, name: 'arcs' });
  let acc = 0, slowN = 0, lastPass = null;
  // every half hour of game time; after a skip (a night's sleep, waiting, the cheats) the days in between are lived one by one
  function pass() { const s = S(), m = me(); if (!m) return; chapters(); const today = day(), from = Math.max(today - 7, s.k.ld ?? today);
    for (let d = from + 1; d <= today; d++) for (const [id, D] of Object.entries(ARCS)) { const a = arc(id), p = P(id); if (!a || a.end || !p || p.playing) continue; passive(id, a, D, d); advance(id, false, d); }
    if (from === today) for (const [id, D] of Object.entries(ARCS)) { const a = arc(id), p = P(id); if (!a || a.end || !p || p.playing) continue; passive(id, a, D, today); advance(id, false, today); }
    s.k.ld = today; lastPass = clock.time; }
  function tick(dt) { if (!me()?.playing) return; if ((acc += dt) < .5) return; acc = 0; slowN++; const m = me();
    try { arriving(); if (slowN % 3) return; const s = S();
      if (lastPass == null || clock.time - lastPass >= PACE.pass) pass();
      const ids = Object.keys(ARCS); for (const id of ids) { const a = S().a[id]; if (!a || P(id)?.playing) continue; goes(id, a, ARCS[id]); noticing(id, a, ARCS[id]); }
      if (!G.drama?.live?.() && !G.ui.blocking()) { let did = false; for (const id of ids.sort(() => Math.random() - .5)) { const a = S().a[id]; if (a && !P(id)?.playing && arcScene(id, a, ARCS[id])) { did = true; break; } } if (!did) sceneDilemma(); }
      later(); sitWith(); watch(); if ((repT += 1) % 20 === 0) repInvite();
      if (Math.random() < .01) { for (const k of Object.keys(s.k)) if (/^left:/.test(k) && +k.split(':')[2] < day() - 2) delete s.k[k]; }
    } catch (e) { console.warn('arcs', e); } }
  G.on('tick', tick, { name: 'arcs' });

  // for tests and the curious (never shown in the game)
  const debug = {
    state: id => (id ? S().a[id] : S().a), stage: id => S().a[id]?.st, ending: ended, known,
    advance: (id, n = 1) => { for (let i = 0; i < n; i++) { const a = arc(id); a.day = -99; a.pts = 99; advance(id); } return arc(id); },
    help: (id, hid) => { const npc = P(id), st = stageOf(id), h = (st.help || []).find(x => x.id === hid) || (st.hinder || []).find(x => x.id === hid); if (!h) return false; doHelp(npc, h, (st.help || []).includes(h) ? 'help' : 'hinder', `${me().id}:${arc(id).st}:${h.id}`); return true; },
    finish: (id, e) => { finish(id, e); return ended(id); }, tell: id => { arc(id).told[me().id] = 1; },
    dilemma: id => { const d = DIL.find(x => x.id === id); if (!d) return false; delete S().d[id]; dilDay = { d: -1, n: 0 }; lastDil = -1e9; if (d.how === 'talk') { G.ui.close(); return talkDilemma(P(d.who[0])); } sceneDay = { d: -1, n: 0 }; lastScene = -1e9; G.calm?.reset?.(); return sceneDilemma(); },
    choose: (id, oid) => { const d = DIL.find(x => x.id === id), o = d?.options.find(x => x.id === oid); if (!o) return false; choose(d, o); return true; },
    later: () => { for (const L of S().q) L.due = Math.min(L.due, clock.time); lastNote = -1e9; later(); }, queue: () => S().q,
    trust, rep: () => repOf(), words: repWords, scene: id => { sceneDay = { d: -1, n: 0 }; lastScene = -1e9; G.calm?.reset?.(); const a = arc(id), st = stageOf(id), p = P(id); if (arcScene(id, a, ARCS[id])) return true; return { end: a.end, sc: a.sc, canScene: canScene(), free: [p, ...(st?.scene?.with || []).map(P)].map(q => q && free(q) && awake(q)), at: spotAt(st?.scene?.at || []), hours: hourIn(st?.scene?.hours) }; }, pass, invite: () => { S().k.ri = -1e9; repInvite(); },
    ready: () => DIL.filter(d => dilReady(d, P(d.who[0]))).map(d => d.id),
    why: id => { const d = DIL.find(x => x.id === id), cast = d.who.map(P); return { canDil: canDil(), canScene: canScene(), live: !!G.drama?.live?.(), block: G.ui.blocking(), calm: G.calm?.why?.('scene'), ready: dilReady(d), free: cast.map(p => p && free(p) && awake(p)), at: spotAt(d.at || []), here: G.notes?.hereAsPlace?.() }; },
  };
  return { tick, props, repWords, repOf, repAdd, trust, addTrust, known, ended, stageOf, circleOf, debug, arc: id => S().a[id] || null,
    // TALK (sim/converse.js): a conversation that turns to their summer, when you know it and there is something you could do
    aboutReady: npc => { const a = npc && S().a[npc.id], st = a && !a.end && ARCS[npc.id] && stageOf(npc.id); return !!(st && known(npc.id) && optsFor(npc.id, st).length); }, about: npc => aboutMenu(npc) };
}
