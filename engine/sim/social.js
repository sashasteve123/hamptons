// Feelings between people, and talking: chat, flirt, kiss, a night together, gossip, invitations,
// gifts, and the one subject nobody raises before midnight. Nothing is locked in: history and crushes
// set where people start; what happens is up to whoever you are playing.
import { pick, fill, clamp, strHash, chance, lineHourOk } from '../core/util.js';
import { currentOutfit } from './people.js';

export function makeSocial(G) {
  const { world, state, clock } = G, P = () => G.people;
  // ---- relationships: rel[a][b] = { f: friendship -100..100, r: romance 0..100, met, kissed, dating, nights } ----
  state.rel ||= {};
  function rel(a, b) { const A = (state.rel[a] ||= {}); return (A[b] ||= { f: 0, r: 0, met: 0 }); }
  if (!state.relSeeded) {
    for (const g of world.relations.groups || []) for (const a of g.members) for (const b of g.members) if (a !== b) { const R = rel(a, b); R.f = Math.max(R.f, g.f); R.met = 1; }
    for (const p of world.relations.pairs || []) { const R = rel(p.a, p.b); R.f = p.f ?? R.f; R.r = p.r ?? R.r; R.met = 1; if (!p.oneWay) { const S = rel(p.b, p.a); S.f = p.f ?? S.f; S.met = 1; if (p.r && p.r >= 50 && !p.oneWay) S.r = Math.max(S.r, p.r * .6); } }
    state.relSeeded = 1;
  }
  // couples the world starts with (pairs' `with`: dating | lovers | engaged), both ways, kissed: set once per pair, old saves too,
  // and never again after (a breakup stays a breakup)
  state.relWith ||= {};
  // people who have known each other for years (relations `acquainted`): met, and at least a little warm; never overrides a
  // pair that is already set (a rivalry stays a rivalry). Once per list, old saves too.
  state.relAcq ||= {};
  // a pair written in `pairs` is left as written (a rivalry stays a rivalry); every other pair in a list has met, is at least
  // as warm as the list says (`f`), and, with `years`, has known the other for years (People says "known for years" or
  // "old friends", never "acquaintances"). `and`: the members with each of these (not with each other). Once per list id.
  const AUTH = new Set(); for (const p of world.relations.pairs || []) { AUTH.add(p.a + '|' + p.b); if (!p.oneWay) AUTH.add(p.b + '|' + p.a); }
  for (const g of world.relations.acquainted || []) if (!state.relAcq[g.id]) { state.relAcq[g.id] = 1; const A = g.members, B = g.and || g.members;
    for (const x of A) for (const y of B) if (x !== y) for (const [a, b] of [[x, y], [y, x]]) { const Q = rel(a, b); Q.met = 1; if (g.years) Q.years = 1; if (!AUTH.has(a + '|' + b)) Q.f = Math.max(Q.f, g.f || 0); } }
  for (const p of world.relations.pairs || []) if (p.with && !state.relWith[p.a + '|' + p.b]) { state.relWith[p.a + '|' + p.b] = 1; for (const [x, y] of [[p.a, p.b], [p.b, p.a]]) { const Q = rel(x, y); Q[p.with] = 1; Q.kissed = 1; Q.met = 1; } }
  const bump = (a, b, df, dr = 0) => { const R = rel(a, b), S = rel(b, a); if (dr > 0 && (R.fz || S.fz) && clock.dayIndex() - Math.max(R.fz || 0, S.fz || 0) < (L.justFriends?.days || 30)) dr = 0; /* FRIENDS ONLY: "just friends" holds */ R.f = clamp(R.f + df, -100, 100); S.f = clamp(S.f + df * .8, -100, 100); R.r = clamp(R.r + dr, 0, 100); S.r = clamp(S.r + dr * .9, 0, 100); R.met = S.met = 1; };
  const voice = p => p.def.voice || {}, L = world.lines;
  // their own words for the moment, only ones that make sense here and now (sensible, below); a chat now and then
  // comes from their nature (lines.nature.chat by trait), and a chat with nothing that fits falls back to small talk
  // SPEECH (sim/voice.js): with world.minds.speech, a pool's line is also one that fits what they're doing and who you are to each
  // other, never names you as if you weren't there, and isn't the one they said to you a moment ago (G.voice.speak); a line may be
  // tagged ({ t, ... }, see minds.js)
  const tx = x => (typeof x === 'string' ? x : x?.t || '');
  const choose = (p, list, vars, sense = true) => { const a = [].concat(list || []).filter(Boolean); if (!a.length) return null;
    if (G.voice?.speak) return G.voice.speak(p, a, vars, { sense: sense ? t => sensible(t, p) : null });
    const ok = sense ? a.filter(x => lineHourOk(x, clock.hour()) && sensible(fill(tx(x), vars), p)) : a; return ok.length ? fill(tx(pick(ok)), vars) : null; };
  const line = (p, path, vars) => { let v = voice(p); for (const k of path.split('.')) v = v?.[k];
    if (path === 'chat' && chance(.3)) { const tl = choose(p, (p.def.personality || []).flatMap(t => L.nature?.chat?.[t] || []), vars); if (tl) return tl; }
    const all = Array.isArray(v) ? v : [], s = choose(p, all, vars, !path.startsWith('invite')); if (s) return s;
    if (path === 'chat' && all.length) return choose(p, L.bgChat, vars);
    return null; };
  const moodOf = (p, me) => { const R = rel(p.id, me.id); return p.drunk > 55 ? 'drunk' : p.mood < 30 ? 'sad' : R.r > 45 ? 'flirt' : R.f > 15 ? 'smile' : 'neutral'; };
  const late = p => { const h = clock.hour(); return p.drunk > 45 || h >= 23 || h < 4 || p.mood < 35; };

  // ---- rumours travel from person to person ----
  state.rumours ||= [];
  function rumour(text, about = [], seenBy = []) { const r = { id: state.rumours.length + 1, text, about, knows: [...new Set(seenBy)], t: clock.time }; state.rumours.push(r); if (state.rumours.length > 80) state.rumours.shift(); return r; }
  function spreadAmong(ids) { if (ids.length < 2 || !chance(.15)) return; const a = pick(ids), b = pick(ids); if (a === b) return; for (const r of state.rumours) if (r.knows.includes(a) && !r.knows.includes(b) && (!r.about.includes(b) || r.hurts === b)) { r.knows.push(b); if (r.hurts === b && r.by) bump(b, r.by, -8); break; } }
  function seedRumours() {
    if (state.rumours.length) return; const core = world.characters.map(c => c.id);
    for (let i = 0; i < 6; i++) { const a = core[(strHash('r' + i) % core.length)], b = core[(strHash('s' + i) % core.length)]; if (a === b) continue;
      rumour(fill(pick(L.rumours), { a: P()[a].short, b: P()[b].short }), [a, b], core.filter((c, k) => (k + i) % 3 === 0 && c !== a && c !== b)); }
  }
  seedRumours();

  // ---- who you are to each other: a status in words, and the tie that binds you (from the relations data) ----
  const TIES = {};
  for (const g of world.relations.groups || []) if (g.tie) for (const a of g.members) for (const b of g.members) if (a !== b) TIES[a + '|' + b] ||= g.tie;
  for (const p of world.relations.pairs || []) if (p.tie) { const t = p.tie; /* only the public tie, never the designer's note */ TIES[p.a + '|' + p.b] = t; if (!p.oneWay) TIES[p.b + '|' + p.a] = t; }
  const tie = (a, b) => TIES[a + '|' + b] || '';
  const partnerOf = id => { const A = state.rel[id] || {}; for (const k in A) if (A[k].engaged || A[k].lovers || A[k].dating) return k; return null; };
  const takenElsewhere = (a, b) => { const x = partnerOf(a); return x && x !== b ? x : null; };
  function status(a, b) { // how a stands with b
    const R = rel(a, b), S = L.status || {};
    if (R.engaged) return S.engaged || 'engaged ♥';
    const rs = G.romance && b === G.me()?.id && !takenElsewhere(a, b) && !takenElsewhere(b, a) ? G.romance.stage(G.people[a], G.people[b]) : 0; // ROMANCE: where you are on the arc
    if (rs >= 2) return `${G.romance.stageWord(G.people[a], G.people[b])} ♥`;
    if (R.lovers || R.dating) return takenElsewhere(a, b) || takenElsewhere(b, a) ? (S.affair || 'a secret affair ♥') : R.lovers ? (S.lovers || 'in love ♥') : (S.dating || 'together ♥');
    if (R.r >= 50) return rel(b, a).r >= 40 ? (S.sweethearts || 'sweethearts') : (S.crush || 'a crush'); if (R.r >= 20) { const fw = b === G.me()?.id && G.friends?.word?.(G.people[a], G.people[b]); return fw ? fw + ' · ' + (S.crush || 'a crush') : S.crush || 'a crush'; } // one-sided love is a crush, not sweethearts; a friend with a crush is still a friend
    if (R.f <= -50) return S.enemies || 'enemies'; if (R.f <= -20) return S.rivals || 'rivals';
    { const fw = b === G.me()?.id && G.friends?.word?.(G.people[a], G.people[b]); if (fw) return fw; } // FRIENDS: where you are as friends, in words
    if (R.f >= 70) return S.dearest || 'dearest friends'; if (R.f >= 35) return S.friends || 'friends';
    if (R.years || rel(b, a).years) return S.known || 'known for years'; // the same crowd for years: never just acquaintances
    return R.met || R.f >= 10 ? (S.acquaintances || 'acquaintances') : (S.strangers || 'strangers');
  }
  const header = (npc, me) => { const st = status(npc.id, me.id), t = tie(npc.id, me.id); return t && !st.includes(t) ? `${st} · ${t}` : st; };
  // everyone has a mood today, the same all day: it colours the greeting and how much a chat warms them
  const moodToday = p => { const M = L.moods || []; return M.length ? M[strHash(p.id + ':' + clock.dayIndex()) % M.length] : { k: 1 }; };
  const say = (v, vars) => { const a0 = [].concat(v || []); if (G.voice?.speak && speaking && !speaking.playing) { const t = choose(speaking, a0, vars || {}); if (t) return t; } // SPEECH: rotates, fits the moment
    const a = a0.filter(x => lineHourOk(x, clock.hour()) && sensible(fill(tx(x), vars || {}))); const b = a.length ? a : a0.filter(x => lineHourOk(x, clock.hour())); /* LINES: a line tagged for another hour is never the fallback */ return b.length ? fill(tx(pick(b)), vars) : ''; };
  // ---- does a line make sense here and now? A line naming a place isn't said at that place ("Have you been to X yet?"
  // isn't asked of someone who was there today); "good morning", "tonight", "lunch" only at their hours; weather and season
  // words only when true. The table is world data: lines.nature.sense { hours, weather, seasons, places, askedBeen } ----
  let speaking = null; // who's talking, for lines picked without a speaker (say)
  const RX = new Map(), rx = src => { let r = RX.get(src); if (!r) RX.set(src, r = new RegExp(src, 'i')); return r; };
  const IN = (h, a, b) => (a <= b ? h >= a && h < b : h >= a || h < b);
  function sensible(text, p = speaking, o) { // o.places === false: only the hour, the weather, the season and the day (TALK: a venue's own words)
    if (text && typeof text === 'object') { if (!lineHourOk(text, clock.hour())) return false; text = text.t; } // LINES: a line tagged with its time of day (core/util.js hourOk)
    const N = L.nature?.sense; if (!N || !text) return true;
    const t = String(text), h = clock.hour(), w = state.weather || 'clear', se = clock.season();
    for (const [re, a, b] of N.hours || []) if (rx(re).test(t) && !IN(h, a, b)) return false;
    for (const [re, ws] of N.weather || []) if (rx(re).test(t) && !ws.includes(w)) return false;
    for (const [re, ss] of N.seasons || []) if (rx(re).test(t) && !ss.includes(se)) return false;
    if (N.weekdays) { const wd = clock.weekdayName?.(); if (wd && rx('\\b(?:on|this|next) ' + wd + '\\b').test(t)) return false; } // TALK: not "on Saturday" on a Saturday
    const who = p || G.me(), scene = who?.scene, pid = who?.goal?.place;
    if (o?.places !== false) for (const pl of N.places || []) if (rx(pl.re).test(t)) { const at = (pl.scenes || []).includes(scene) || (pl.places || []).includes(pid);
      if (N.onlyAt && rx(N.onlyAt).test(t)) { if (!at) return false; continue; } // "welcome to the bookshop" is only said in it
      if (at) return false;
      if (N.askedBeen && rx(N.askedBeen).test(t) && G.wants?.beenToday?.(pl)) return false; }
    return true;
  }
  const V = (p, path, fallback, vars) => line(p, path, vars) || say(fallback, vars);

  // ---- talking ----
  function talk(npc, phone) {
    const me = G.me(), R = rel(npc.id, me.id), first = !R.met, vars = { name: me.short, me: npc.short, place: G.placeName() };
    state.callWith = phone ? npc.id : null; speaking = npc;
    // TALK: talking again within the half hour is a short hello, not the whole greeting again (and the day's mood is said once a day)
    const again = !first && !phone && npc._greetAt != null && clock.time - npc._greetAt < 30 && clock.time >= npc._greetAt; npc._greetAt = clock.time;
    const SV = G.voice?.hello; // SPEECH (sim/voice.js): the hello for who you are to each other, and at most one more beat that flows from it
    let greet = !again && npc.drunk > 55 && chance(.5) ? line(npc, 'drunk', vars) : !again && npc.hangover > 30 && chance(.5) ? line(npc, 'hungover', vars) : null;
    if (SV) greet ||= G.voice.hello(npc, { first, again, phone, vars, sense: t => sensible(t, npc) });
    else { greet ||= line(npc, first ? 'greet.first' : R.f >= 20 ? 'greet.warm' : R.f < -5 ? 'greet.cool' : 'greet.neutral', vars) || (first ? null : line(npc, R.f >= 5 || R.years ? 'greet.warm' : 'greet.cool', vars)); // a first-meeting hello only for someone you're really meeting
      if (again) greet = line(npc, 'greet.again', vars) || say(L.greetAgain, vars) || greet; }
    greet ||= R.r >= 50 ? say(L.greetLove, vars) : R.f >= 60 ? say(L.greetDear, vars) : R.f <= -20 ? say(L.greetCold, vars) : say(L.bgGreet, vars);
    R.met = 1; rel(me.id, npc.id).met = 1;
    const hurt = !phone && !again && G.romance?.greet?.(npc); if (hurt) { greet = hurt; G.emote?.(npc, 'cross', 1800); } // ROMANCE: they saw, or heard
    else if (!first && !again && G.hooks) greet = G.hooks.filter('greet', greet, npc, { phone }) || greet; // HOOKS: MINDS (still cool after being stood up; sorry for standing you up; last night)
    G.voice?.touch?.(npc, me);
    // CHILL: the hello shown (they look up, they wave you over), their own words only now and then; nothing tacked on
    if (G.chill?.on()) { const b = G.chill.beat(npc, 'hello', { again, quote: greet, rate: hurt ? 1 : first ? .6 : undefined, emote: hurt ? 'cross' : undefined, ...(phone && G.reach ? { shown: G.reach.pickedUp(npc), emote: null } : {}) }); /* REACH: on the phone, they pick up (no hand through your arm down a telephone line) */ const ls = [b]; ls.open = 1; G.ui.converse(npc, moodOf(npc, me), ls, menu(npc)); return; }
    // what else they might say, each a candidate { k, t, do }: with SPEECH at most one is said, after the hello, and only if it flows
    const cands = [];
    // what they remember about you, now and then, in their own words
    const mem = !first && !again && G.memory?.recall(npc); if (mem && chance(.6)) cands.push({ k: 'memory', t: mem });
    // their mood today, now and then
    const md = moodToday(npc); if (!again && md.line && npc._moodSaid !== clock.dayIndex() && chance(.35) && sensible(md.line, npc)) cands.push({ k: 'mood', t: fill(md.line, vars), do: () => { npc._moodSaid = clock.dayIndex(); } });
    // what they want right now, in their own words, now and then (sim/needs.js)
    const want = !phone && !again && chance(.3) && G.wants?.say(npc, vars); if (want && sensible(want, npc)) cands.push({ k: 'want', t: want });
    // what they've heard about you lately (SPEECH: "you" in it, not your name), or the gift they still have
    const heard = state.rumours.find(r => r.about.includes(me.id) && r.knows.includes(npc.id) && !(r.said || []).includes(npc.id) && clock.time - r.t < 1440 * 2);
    if (heard && chance(.6) && L.heard) cands.push({ k: 'heard', t: say(R.f >= 0 ? L.heard.warm : L.heard.cool, { rumour: SV ? aboutYou(heard.text, me) : heard.text }), do: () => { (heard.said ||= []).push(npc.id); } });
    else if (R.gift && clock.time - (R.giftAt || 0) < 1440 * 3 && chance(.4) && L.thanks) cands.push({ k: 'thanks', t: say(L.thanks, { gift: R.gift }) });
    // they notice what you're wearing, once per outfit
    const o = currentOutfit(me);
    if (o && !phone && npc.lastSawOutfit !== me.id + o.id && chance(.6)) { const like = me.polish + R.f / 2 + (npc.mood - 50) / 3 > 30; const ol = line(npc, like ? 'outfit.like' : 'outfit.dislike', { ...vars, outfit: o.name.replace(/^(her|his) /, 'that ') });
      if (ol && (like || !first || !SV)) cands.push({ k: 'outfit', t: ol, do: () => { npc.lastSawOutfit = me.id + o.id; bump(npc.id, me.id, like ? 1 : -1); } }); }
    for (const x of G.voice?.asides?.(npc) || []) cands.push(x); // HOOKS: a word on your reputation (ARCS), as its own beat
    let lines;
    if (SV) { lines = [greet].filter(Boolean); lines.open = 1; const x = G.voice.beat(npc, greet, cands, { first, again, phone }); if (x) lines.spare = x; }
    else { lines = [greet, ...cands.map(x => (x.do?.(), x.t))].filter(Boolean); }
    G.ui.converse(npc, moodOf(npc, me), lines, menu(npc));
  }
  // SPEECH: a rumour about you, said to you, has "you" in it, not your name ("Alix was flirting" becomes "you were flirting")
  const YOU = { was: 'were', is: 'are', has: 'have', does: 'do', owes: 'owe', says: 'say', keeps: 'keep', wants: 'want', likes: 'like', loves: 'love', "isn't": "aren't", "wasn't": "weren't", "hasn't": "haven't", "doesn't": "don't" };
  function aboutYou(text, me) { let t = String(text);
    for (const x of [me.name, me.short].filter(Boolean)) t = t.replace(new RegExp('\\b' + x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(\'s)?\\b', 'g'), (m, s) => (s ? 'your' : 'you'));
    return t.replace(/\byou (was|is|has|does|owes|says|keeps|wants|likes|loves|isn't|wasn't|hasn't|doesn't)\b/g, (m, v) => 'you ' + YOU[v]).replace(/^(Everyone|Everybody|Someone|Somebody|Nobody|The|A|An|Half|All|Apparently)\b/, w => w.toLowerCase()); }
  const back = npc => ({ t: 'Back', f: () => again(npc, moodOf(npc, G.me()), null) });
  const adult = p => (p.def.age || 30) >= 18;
  function menu(npc) {
    const me = G.me(), R = rel(npc.id, me.id), h = clock.hour();
    if (state.callWith === npc.id) { // on the telephone: nothing you need to be in the room for
      const t = [{ t: 'Chat', f: () => doChat(npc) }, { t: 'Ask about their life', f: () => doLife(npc) }, { t: 'Gossip…', f: () => gossipMenu(npc) }, { t: 'Flirt', f: () => doFlirt(npc) }, { t: 'Make a plan…', f: () => G.ui.planWith(npc) }];
      if ((R.r >= 55 || R.lovers) && !R.lovers && !R.engaged) t.push({ t: 'Say "I love you"', f: () => doLove(npc) });
      if (voice(npc).sloane && (h >= 21 || h < 4 || me.drunk > 40)) t.push({ t: 'Mention Sloane', f: () => doSloane(npc) });
      if (G.reach) t.splice(0, 0, ...G.reach.callItems(npc)); // REACH: ask them to come to where you are, first
      t.push({ t: 'Hang up', f: () => { state.callWith = null; G.ui.close(); } });
      return t;
    }
    const items = [{ t: 'Chat', f: () => doChat(npc) }, { t: 'Ask about their life', f: () => doLife(npc) }, { t: 'Compliment them', f: () => doCompliment(npc) }, { t: 'Gossip…', f: () => gossipMenu(npc) }];
    if (G.chill?.on()) items.splice(3, 0, { t: G.chill.words.joke || 'Tell a joke', f: () => doJoke(npc) }); // CHILL
    const pl = activePlan(npc, me); if (pl) items.unshift({ t: `Our ${G.label(pl.what)}`, f: () => doPlan(npc, pl) });
    const tj = G.romance?.talkItem?.(npc); if (tj) items.unshift(tj); // ROMANCE: the talk that mends it or ends it
    if (G.bag().length) items.push({ t: 'Give a gift…', f: () => G.ui.giftTo(npc) });
    const v = G.venueHere?.(), onDuty = /work|serve|bartend|shift/.test(G.routineNow?.(npc)?.act || ''); if (v && (v.offers || []).length && adult(npc) && adult(me) && !onDuty /* SENSE: not a drink for someone working the room */) items.push({ t: `Buy them a drink · ${G.price(L.drinkPrice || 24)}`, f: () => doBuyDrink(npc) }); // EASE: the price on the choice
    if (G.danceHere?.() && adult(npc)) items.push({ t: 'Ask them to dance', f: () => doDance(npc) });
    items.push({ t: 'Make a plan…', f: () => G.ui.planWith(npc) });
    items.push(npc.follow === me.id ? { t: 'Part ways for now', f: () => doPart(npc) } : { t: 'Come along with me', f: () => doFollow(npc) });
    if (adult(npc) && adult(me)) items.push({ t: 'Romance…', f: () => romanceMenu(npc) });
    items.push({ t: 'Quarrel…', f: () => quarrelMenu(npc) });
    if (voice(npc).sloane) items.push({ t: 'Mention Sloane', f: () => doSloane(npc) });
    if (npc.def.core && G.switchTo) items.push({ t: `Play as ${npc.short}`, f: () => { G.ui.close(); G.switchTo(npc.id); } });
    items.push({ t: 'Goodbye', f: () => G.ui.close() });
    return items;
  }
  function romanceMenu(npc) {
    const me = G.me(), R = rel(npc.id, me.id), Rm = rel(me.id, npc.id), h = clock.hour(), night = h >= 21 || h < 4, together = R.dating || R.lovers || R.engaged, Ro = G.romance, st = Ro?.stage?.(npc, me) || 0;
    const o = [{ t: Ro ? 'Flirt…' : 'Flirt', f: () => (Ro ? Ro.flirtMenu(npc, () => romanceMenu(npc)) : doFlirt(npc)) }];
    if (R.r >= 15) o.push({ t: 'Take a walk together', f: () => doWalk(npc) });
    if (R.r >= 25) o.push({ t: 'Hold hands', f: () => doHands(npc) });
    if ((R.r >= 35 && Rm.r >= 20) || (npc.drunk > 40 && me.drunk > 40 && R.r >= 18) || together) o.push({ t: 'Kiss', f: () => doKiss(npc) });
    if (Ro && (R.r >= 10 || Rm.r >= 20 || st >= 1 || together)) o.push({ t: together ? 'Plan a date…' : 'Ask them on a date…', f: () => G.romanceUI.picker(npc) });
    if (!together && (st >= 3 || (st >= 2 && R.r >= 50))) o.push({ t: 'Ask: are we…?', f: () => Ro.areWe(npc) });
    else if (!Ro && R.r >= 45 && !together) o.push({ t: 'Ask them out', f: () => doDate(npc) });
    if (R.r >= 55 && !R.lovers && !R.engaged) o.push({ t: 'Say "I love you"', f: () => doLove(npc) });
    if (together && (takenElsewhere(me.id, npc.id) || takenElsewhere(npc.id, me.id))) o.push({ t: 'Arrange a secret meeting', f: () => doSecret(npc) });
    if (R.kissed && R.r >= 55 && night) o.push({ t: 'Stay the night', f: () => doNight(npc) });
    if (together) o.push({ t: 'End it…', f: () => G.ui.converse(npc, 'neutral', [say(L.endAsk, { me: npc.short }) || '…'], [{ t: 'Stay friends: end it kindly', f: () => doJustFriends(npc, true) }, { t: 'End it, just end it', f: () => doBreak(npc) }, { t: 'Never mind', f: () => romanceMenu(npc) }]) });
    else if (R.r >= 15 || Rm.r >= 15 || st >= 1) o.push({ t: 'Let\'s just be friends', f: () => doJustFriends(npc, false) });
    o.push(back(npc));
    G.ui.converse(npc, R.r >= 30 ? 'flirt' : moodOf(npc, me), [say(L.romanceAsk, { me: npc.short }) || '…'], o);
  }
  function quarrelMenu(npc) {
    const me = G.me(), R = rel(npc.id, me.id), venue = G.venueHere?.();
    const o = [{ t: 'Argue with them', f: () => doArgue(npc) }, { t: 'Insult them', f: () => doInsult(npc) }];
    if (R.f < 0) o.push({ t: 'Apologise', f: () => doApologise(npc) });
    if (R.f <= -10 || R.wasRival || rel(me.id, npc.id).f <= -10) o.push({ t: 'Call a truce', f: () => doTruce(npc) });
    if ((R.f <= -40 || rel(me.id, npc.id).f <= -40) && (venue || me.drunk > 30) && adult(me)) o.push({ t: 'Throw your drink at them', f: () => doThrow(npc) });
    o.push(back(npc));
    G.ui.converse(npc, 'neutral', [say(L.quarrelAsk, { me: npc.short }) || '…'], o);
  }
  function gossipMenu(npc) {
    const me = G.me(), o = [{ t: 'Ask for the latest', f: () => doGossip(npc) }];
    const subjects = Object.values(P()).filter(p => p.def.core && p.id !== me.id && p.id !== npc.id).slice(0, 18);
    o.push({ t: 'Talk about someone…', f: () => G.ui.converse(npc, 'smile', [say(L.gossipWho) || 'Who?'], [...subjects.map(x => ({ t: x.name, f: () => doGossipAbout(npc, x) })), back(npc)]) });
    o.push(back(npc));
    G.ui.converse(npc, 'smile', [say(L.gossipAsk, { me: npc.short }) || '…'], o);
  }
  const again = (npc, mood, lines) => (speaking = npc, lines) ? G.ui.converse(npc, mood, lines, menu(npc)) : G.ui.converse(npc, mood, [`${npc.name} · ${header(npc, G.me())}`], menu(npc));
  // CHILL: an action shown (what happens, an icon, a chip, their words now and then: sim/chill.js) when talk is shown; else their
  // words, exactly as before. `old` is what the old talk would have said: their line in it is the candidate quote.
  const theirLine = ls => (ls || []).map(l => (Array.isArray(l) ? (l[0] === 1 ? null : l[1]) : l)).filter(Boolean)[0];
  function tell(npc, act, o, mood, old) { if (G.chill?.on()) { speaking = npc; G.chill.show(npc, act, { quote: theirLine(old), ...o }, mood); return; } again(npc, mood, old); }
  const warm = (npc, me, base) => Math.round(base * (moodToday(npc).k || 1) * (1 + (G.lives?.compat(npc, me) || 0) * .4)); // kindred natures warm faster
  // a chat: their own words, or a back-and-forth about where you are, the hour and how you stand
  function doChat(npc) {
    const me = G.me(), vars = { name: me.short, me: npc.short, place: G.placeName() }, before = G.chill?.snap(npc);
    if ((npc.chattedAt || -999) < clock.time - 60) { bump(npc.id, me.id, warm(npc, me, 3 + (npc.mood > 60 ? 1 : 0))); npc.chattedAt = clock.time; npc.mood = clamp(npc.mood + 2, 0, 100); }
    if (G.chill?.on()) { const R = rel(npc.id, me.id); G.chill.show(npc, 'chat', { ok: R.f > -15 && npc.mood > 25, quote: line(npc, 'chat', vars), before }); return; } // CHILL
    const ex = exchange(npc, me, true);
    again(npc, moodOf(npc, me), ex.length ? ex : [line(npc, 'chat', vars) || say(L.bgChat, vars)]);
  }
  function doLife(npc) {
    const me = G.me(), vars = { name: me.short, me: npc.short }, before = G.chill?.snap(npc);
    if ((npc.askedLifeAt || -999) < clock.time - 240) { bump(npc.id, me.id, 2); npc.askedLifeAt = clock.time; }
    const own = line(npc, 'life', vars) || (npc.def.core ? choose(npc, voice(npc).chat, vars) /* SPEECH: their own words about their life, not a passing remark */ : (npc.def.lines?.length ? choose(npc, npc.def.lines, vars) : null));
    if (G.chill?.on()) { G.chill.show(npc, 'life', { ok: rel(npc.id, me.id).f > -15 && npc.mood > 20, quote: own, before }); return; } // CHILL
    again(npc, moodOf(npc, me), [own || say(L.life, vars)]);
  }
  function doCompliment(npc) {
    const me = G.me(), R = rel(npc.id, me.id), vars = { name: me.short, me: npc.short }, ok = R.f > -20 && npc.mood > 20, before = G.chill?.snap(npc);
    if ((npc.complimentAt || -999) < clock.time - 120) { bump(npc.id, me.id, ok ? warm(npc, me, 4) : -2, ok && adult(npc) && adult(me) && R.r >= 10 ? 2 : 0); npc.complimentAt = clock.time; }
    if (G.chill?.on()) { G.chill.show(npc, 'compliment', { ok, quote: V(npc, ok ? 'compliment.yes' : 'compliment.no', ok ? L.compliment?.yes : L.compliment?.no, vars), before }, ok ? 'smile' : 'neutral'); return; } // CHILL
    again(npc, ok ? 'smile' : 'neutral', [[1, say(L.compliment?.say, vars) || 'You look wonderful.'], V(npc, ok ? 'compliment.yes' : 'compliment.no', ok ? L.compliment?.yes : L.compliment?.no, vars) || '…']);
  }
  // CHILL: a joke (shown only): their natures decide if it lands
  const JOKE = { party_animal: .2, flirt: .15, night_owl: .1, lazy: .1, social_butterfly: .15, musical: .05, snob: -.2, workaholic: -.1, loner: -.1, hothead: -.1 };
  function doJoke(npc) { const me = G.me(), R = rel(npc.id, me.id), before = G.chill.snap(npc);
    const p = .55 + R.f / 300 + (npc.mood - 50) / 250 + (npc.def.personality || []).reduce((s, t) => s + (JOKE[t] || 0), 0), ok = R.f > -20 && chance(clamp(p, .1, .92));
    if ((npc.jokeAt || -999) < clock.time - 90) { bump(npc.id, me.id, ok ? warm(npc, me, 3) : -1); npc.jokeAt = clock.time; if (ok) npc.mood = clamp(npc.mood + 3, 0, 100); }
    G.chill.show(npc, 'joke', { ok, before }, ok ? 'smile' : 'neutral'); }
  function doFlirt(npc) {
    const me = G.me(), R = rel(npc.id, me.id), vars = { name: me.short, me: npc.short };
    const taken = !!takenElsewhere(npc.id, me.id);
    const p = .22 + R.r / 110 + R.f / 400 + (me.polish - 30) / 180 + Math.min(npc.drunk, 60) / 200 + (npc.mood - 50) / 300 - (taken ? .18 : 0);
    if (R.f < -10) { bump(npc.id, me.id, -3); again(npc, 'neutral', [say(L.flirtCold, vars) || 'No. Absolutely not.']); return; }
    if (chance(clamp(p, .05, .92))) { bump(npc.id, me.id, 1, 7); again(npc, 'flirt', [line(npc, 'flirt.yes', vars) || `${npc.short} laughs, and holds your eyes a beat too long.`]); G.inner?.(pick(['Oh. That landed.', 'They\'re looking at your mouth.', 'Careful.'])); scandal(npc, 'flirting', true); }
    else { bump(npc.id, me.id, -1, -1); again(npc, 'neutral', [line(npc, 'flirt.no', vars) || `${npc.short} smiles politely and looks past you.`]); }
  }
  function doWalk(npc) {
    const me = G.me(), vars = { name: me.short, me: npc.short };
    G.ui.fade(() => { state.time += 40; bump(npc.id, me.id, 3, 5); me.mood = clamp(me.mood + 6, 0, 100); }, () => { const w = say(L.romance?.walk, vars), sc = scandal(npc, 'walking arm in arm'); tell(npc, 'walk', { after: sc, quote: null }, 'flirt', [w + sc]); /* CHILL: the walk shown for where you are (the sea only on the beach) */ });
  }
  function doHands(npc) { const me = G.me(), vars = { name: me.short, me: npc.short }; bump(npc.id, me.id, 2, 5); const sc = scandal(npc, 'holding hands'); tell(npc, 'hands', { after: sc }, 'flirt', [[1, say(L.romance?.hands, vars) + sc]]); }
  function doLove(npc) {
    const me = G.me(), R = rel(npc.id, me.id), Rm = rel(me.id, npc.id), vars = { name: me.short, me: npc.short };
    if (R.r + R.f / 2 > 70 || chance(.5)) { R.lovers = Rm.lovers = 1; bump(npc.id, me.id, 8, 10); if (!takenElsewhere(me.id, npc.id) && !takenElsewhere(npc.id, me.id)) rumour(fill(pick(L.romance?.inLove || ['{a} and {b} are in love, everyone says so']), { a: me.short, b: npc.short }), [me.id, npc.id], [npc.id]); tell(npc, 'love', { ok: true, rate: .8 }, 'flirt', [[1, 'I love you.'], V(npc, 'love.yes', L.romance?.loveYes, vars)]); }
    else { bump(npc.id, me.id, -2, -10); tell(npc, 'love', { ok: false, rate: .6 }, 'sad', [[1, 'I love you.'], V(npc, 'love.no', L.romance?.loveNo, vars)]); }
  }
  function doSecret(npc) {
    const me = G.me(), vars = { name: me.short, me: npc.short };
    G.ui.fade(() => { state.time += 120; bump(npc.id, me.id, 6, 8); me.mood = clamp(me.mood + 15, 0, 100); if (chance(.3)) { const w = pick(Object.values(P()).filter(p => !p.def.core && p.id !== npc.id)); if (w) rumour(fill(pick(L.romance?.secretRumour || ['{w} swears they saw {a} and {b} slipping out of the same door at midnight']), { w: w.short, a: me.short, b: npc.short }), [me.id, npc.id], [w.id]); } },
      () => { const s = say(L.romance?.secret, vars); tell(npc, 'secret', { shown: s, quote: null }, 'flirt', [s]); });
  }
  // being seen: an affair noticed by whoever is in the room, and the partner who hears about it
  const ACT = { flirting: 'flirt', 'walking arm in arm': 'walk', 'holding hands': 'hands', 'dancing close': 'dance', kissing: 'kiss' };
  function scandal(npc, act, quiet) {
    const me = G.me(), seen = G.romance ? G.romance.seen(npc, ACT[act] || act) : ''; // ROMANCE: your sweethearts see, or hear, and mind
    const a = G.romance ? null : takenElsewhere(me.id, npc.id), b = takenElsewhere(npc.id, me.id); if (!a && !b) return quiet ? '' : seen;
    const w = G.peopleHere().filter(p => p !== me && p !== npc && dist2(p, me) < 110 * 110);
    if (!w.length) return quiet ? '' : ' ' + say(L.scandal?.nobody || 'Nobody saw. This time.');
    rumour(fill(pick(L.scandal?.rumour || ['{w} saw {a} {act} with {b}']), { w: w[0].short, a: me.short, b: npc.short, act }), [me.id, npc.id], w.map(p => p.id));
    for (const sp of [a, b].filter(Boolean)) bump(sp, sp === a ? me.id : npc.id, -20, -15);
    const there = w.find(p => p.id === a || p.id === b);
    return quiet ? '' : ' ' + fill(there ? say(L.scandal?.there || '{p} is right there. Their face goes white.') : say(L.scandal?.seen || '{w} saw everything.'), { p: there?.short || '', w: w[0].short });
  }
  const dist2 = (p, q) => (p.x - q.x) ** 2 + (p.y - q.y) ** 2;
  function doArgue(npc) { const me = G.me(), vars = { name: me.short, me: npc.short }; bump(npc.id, me.id, -12); G.memory?.note(npc.id, 'quarrel'); /* MINDS */ tell(npc, 'argue', {}, 'neutral', [V(npc, 'quarrel.argue', L.quarrel?.argue, vars)]); }
  function doInsult(npc) {
    const me = G.me(), vars = { name: me.short, me: npc.short }; bump(npc.id, me.id, -30); npc.mood = clamp(npc.mood - 15, 0, 100); G.memory?.note(npc.id, 'insulted'); // MINDS
    const w = G.peopleHere().filter(p => p !== me && p !== npc); if (w.length) rumour(fill(pick(L.quarrel?.insultRumour || ['{a} insulted {b} in front of everyone']), { a: me.short, b: npc.short }), [me.id, npc.id], w.map(p => p.id));
    tell(npc, 'insult', {}, 'sad', [V(npc, 'quarrel.insult', L.quarrel?.insult, vars)]);
  }
  function doApologise(npc) { const me = G.me(), R = rel(npc.id, me.id), vars = { name: me.short, me: npc.short }, was = R.f; bump(npc.id, me.id, 15); G.memory?.note(npc.id, 'apologised'); /* MINDS */ tell(npc, 'apologise', { ok: was > -40 }, was > -40 ? 'smile' : 'neutral', [[1, say(L.quarrel?.sorry, vars) || 'I\'m sorry.'], V(npc, was > -40 ? 'quarrel.forgive' : 'quarrel.maybe', was > -40 ? L.quarrel?.forgive : L.quarrel?.maybe, vars)]); }
  function doThrow(npc) {
    const me = G.me(), vars = { name: me.short, me: npc.short }; bump(npc.id, me.id, -10); npc.wet = true; G.pcacheClear?.(); G.memory?.note(npc.id, 'drink_thrown'); // MINDS
    rumour(fill(pick(L.quarrel?.drinkRumour || ['{a} threw a drink at {b}. In public.']), { a: me.short, b: npc.short }), [me.id, npc.id], G.peopleHere().map(p => p.id));
    if (G.chill?.on()) { G.chill.show(npc, 'throw', { menu: [{ t: 'Walk away', f: () => G.ui.close() }] }, 'sad'); return; } // CHILL
    G.ui.say(me, say(L.quarrel?.drink, vars) || 'Splash.', () => {});
  }
  function doBuyDrink(npc) {
    const me = G.me(), vars = { name: me.short, me: npc.short }, price = L.drinkPrice || 24;
    if (!state.cheats.money && me.money < price) { G.toast('Not enough money', `A drink is ${G.price(price)}.`); return; }
    if (!state.cheats.money) me.money -= price;
    if ((npc.boughtAt || -999) < clock.time - 45) { bump(npc.id, me.id, warm(npc, me, 5), R0(npc, me) >= 15 ? 1 : 0); npc.boughtAt = clock.time; }
    npc.drunk = clamp(npc.drunk + 14, 0, 100); npc.peak = Math.max(npc.peak || 0, npc.drunk);
    tell(npc, 'drink', {}, 'smile', [V(npc, 'drink', L.drinkBuy, vars)]);
  }
  const R0 = (npc, me) => rel(npc.id, me.id).r;
  function doDance(npc) {
    const me = G.me(), R = rel(npc.id, me.id), vars = { name: me.short, me: npc.short }, ok = R.f > -10 && npc.mood > 25;
    if (!ok) { tell(npc, 'dance', { ok: false }, 'neutral', [say(L.danceNo, vars) || 'Not now.']); return; }
    // a yes: you dance together, there and then, where everyone can see (no fade, no game; the game is 'Dance in time with…')
    bump(npc.id, me.id, 3, adult(npc) ? 4 : 0); me.mood = clamp(me.mood + 6, 0, 100); G.danceNow?.(); me.pose = 'dance'; me.sitting = false;
    if (!npc.playing) { npc.pose = 'dance'; npc.sitting = false; G.pair?.(me, npc, 'dance', 8000); G.romance?.seen?.(npc, 'dance'); }
    { const d = say(L.dance, vars), sc = scandal(npc, 'dancing close'); tell(npc, 'dance', { ok: true, shown: d, after: sc, quote: null }, 'flirt', [d + sc]); }
  }
  function doFollow(npc) {
    const me = G.me(), R = rel(npc.id, me.id), vars = { name: me.short, me: npc.short };
    const busy = /work|lifeguard|shoot|study|train/.test(G.routineNow(npc).act || ''), n = Object.values(P()).filter(p => p.follow === me.id).length;
    if (n >= 3) { tell(npc, 'follow', { k: 'full' }, 'neutral', [say(L.follow?.full, vars) || 'Three is a party. Four is a parade.']); return; }
    if (busy) { tell(npc, 'follow', { k: 'busy' }, 'neutral', [say(L.follow?.busy, vars)]); return; }
    if (R.f >= 15 || R.r >= 20 || (npc.drunk > 40 && R.f > -10)) { npc.follow = me.id; npc.goalKey = null; G.toast(`${npc.short} comes along`, 'They\'ll follow you until you part ways.'); tell(npc, 'follow', { ok: true }, 'smile', [say(L.follow?.yes, vars)]); }
    else { bump(npc.id, me.id, 1); tell(npc, 'follow', { ok: false }, 'neutral', [say(L.follow?.no, vars)]); }
  }
  function doPart(npc) { const me = G.me(), vars = { name: me.short, me: npc.short }; npc.follow = null; npc.goalKey = null; G.toast(`${npc.short} heads off`, ''); const bye = [{ t: 'Goodbye', f: () => G.ui.close() }]; if (G.chill?.on()) { G.chill.show(npc, 'part', { quote: say(L.follow?.part, vars), menu: bye }, 'smile'); return; } G.ui.converse(npc, 'smile', [say(L.follow?.part, vars) || 'See you later.'], bye); }
  // a little back-and-forth: [[0, their line], [1, your line] ...]; a = the one speaking first
  const recentTopics = {};
  function exchange(a, b, withPlayer) {
    const vars = { name: b.short, me: a.short };
    if (a.def.voice?.chat?.length && chance(withPlayer ? .55 : .35)) { const l1 = line(a, 'chat', vars); const l2 = !withPlayer && b.def.voice?.chat?.length && chance(.6) ? line(b, 'chat', { name: a.short, me: b.short }) : null; if (l1) return l2 ? [[0, l1], [1, l2]] : [[0, l1]]; }
    const tags = tagsFor(a, b), used = recentTopics[a.id] ||= [];
    let pool = (L.topics || []).filter(t => (t.when || []).every(w => tags.has(w)) && !(t.not || []).some(w => tags.has(w))); // SPEECH: `not`, tags it's never for (family: no small talk for strangers)
    const fresh = pool.filter(t => !used.includes(t)); if (fresh.length) pool = fresh;
    if (!pool.length) return [];
    const best = Math.max(...pool.map(t => (t.when || []).length)), top = pool.filter(t => (t.when || []).length >= best - 1);
    const fits = v => v.every(([w, s]) => { const t = fill(s, { a: a.short, b: b.short }), who = w ? b : a; return sensible(t, who) && (!G.voice?.cueOk || who.playing || G.voice.cueOk(t, who)); }); // every line of it has to make sense here (SPEECH: and fit what they're doing)
    const ok = top.filter(t => t.lines.some(fits)), t = pick(ok); if (!t) return []; used.push(t); if (used.length > 5) used.shift();
    const can = t.lines.filter(fits), fr = withPlayer && G.voice?.fresh ? can.filter(v => v.every(([w, s]) => w || G.voice.fresh(a, fill(s, { a: a.short, b: b.short })))) : []; // SPEECH: not the exchange they just had with you
    return pick(fr.length ? fr : can).map(([w, s]) => [w, fill(s, { a: a.short, b: b.short })]);
  }
  // SENSE: two people know each other if they've met, live under one roof, or work in the same place
  const workPlaces = p => new Set(Object.values(p.def.routine || {}).flat().filter(e => /work|cook/.test(e?.[2] || '')).map(e => e[1]));
  function knows(a, b, R) { if (R.met || rel(b.id, a.id).met) return true; const ha = a.def.home?.scene, hb = b.def.home?.scene; if (ha && ha === hb) return true;
    const wa = workPlaces(a); for (const w of workPlaces(b)) if (wa.has(w)) return true; return false; }
  function tagsFor(a, b) {
    const T = new Set(), R = rel(a.id, b.id), h = clock.hour(), sc = G.scene(a.scene), pl = G.places?.[a.goal?.place];
    T.add(clock.season()); T.add(h >= 5 && h < 11 ? 'morning' : h < 17 ? 'afternoon' : h < 22 ? 'evening' : 'late');
    const phone = state.callWith && (state.callWith === a.id || state.callWith === b.id); if (phone) T.add('phone'); // SPEECH: on the telephone, not about the room either of you is in
    if (phone) {} else if (sc?.outdoor) T.add('out'); else T.add('in');
    const pid = phone ? '' : a.goal?.place || '';
    if (/beach|swim|bleu/.test(pid)) T.add('beach'); if (pid === 'home') T.add('home');
    if (!phone && pl?.offers?.length) T.add('bar'); if (!phone && (pid === G.partyPlace?.() || pl?.party)) T.add('party');
    if (R.engaged || R.lovers || R.dating) T.add('lovers'); else if (R.r >= 20) T.add('crush');
    const kin = G.kin?.kinOf?.(a.id, b.id) || G.kin?.kinOf?.(b.id, a.id); if (kin) T.add('kin'); if (R.years || rel(b.id, a.id).years) T.add('years'); // SPEECH: family, and the crowd who've known each other for years
    if (R.f <= -20) T.add('rivals'); else if (R.f >= 50) T.add('close'); else if (R.f >= 10 || kin || R.years) T.add('friends'); else if (!knows(a, b, R)) T.add('strangers'); // SENSE: "Have we met?" is never asked by two bellhops who work the same lobby
    if (a.drunk > 45 || b.drunk > 45) T.add('drunk'); if (a.hangover > 30 || b.hangover > 30) T.add('hungover');
    if (state.weather) T.add(state.weather);
    return T;
  }
  function doKiss(npc) {
    const me = G.me(), R = rel(npc.id, me.id), vars = { name: me.short, me: npc.short };
    if (R.r < 25 && npc.drunk < 50) { bump(npc.id, me.id, -4, -3); tell(npc, 'kiss', { ok: false }, 'neutral', ['Whoa. Not here. Not like this.']); return; }
    const before = R.kissed || R.dating || R.lovers || R.engaged; // SENSE: no "I wasn't expecting that" from someone you're already kissing
    bump(npc.id, me.id, 2, 10); R.kissed = rel(me.id, npc.id).kissed = 1;
    const seen = G.peopleHere().filter(p => p.id !== npc.id && p.id !== me.id).map(p => p.id);
    const sc = scandal(npc, 'kissing'); if (!sc && seen.length) rumour(`${me.short} and ${npc.short} were kissing at ${G.placeName()}`, [me.id, npc.id], seen);
    G.moment?.((me.x + npc.x) / 2, (me.y + npc.y) / 2 - 24, 5200, 2.1); // the camera leans in
    G.romance?.kissed?.(npc, true); // ROMANCE: after "are we...?", the kiss makes you together
    G.pair?.(me, npc, 'kiss', 4200); G.emote?.(npc, 'heart', 3000); G.memory?.note(npc.id, 'kiss');
    G.ui.kiss(npc, () => tell(npc, 'kiss', { ok: true, after: sc, emote: null, rate: .6 }, 'flirt', [((before ? choose(npc, (voice(npc).kiss || []).filter(t => !/expect|first time|finally|never thought|did that just|where did that come from|about time|at last/i.test(tx(t))), vars) || '...' : line(npc, 'kiss', vars)) || '...') + (sc && sc.trim() ? '' : ''), ...(sc.trim() ? [[1, sc.trim()]] : [])])); // CHILL: the kiss, then (as ever) the fade
  }
  function doNight(npc) {
    const me = G.me(); bump(npc.id, me.id, 4, 8); const R = rel(npc.id, me.id); R.nights = (R.nights || 0) + 1;
    G.ui.close(); G.nightTogether(npc);
  }
  function doDate(npc) {
    const me = G.me(), R = rel(npc.id, me.id), p = .35 + (R.r - 45) / 60 + (R.f / 300);
    if (chance(clamp(p, .1, .95))) { R.dating = rel(me.id, npc.id).dating = 1; bump(npc.id, me.id, 5, 8); rumour(`${me.short} and ${npc.short} are together now`, [me.id, npc.id], [npc.id]); tell(npc, 'date', { ok: true, rate: .6 }, 'smile', ['Yes. God, yes. Obviously.']); }
    else tell(npc, 'date', { ok: false, rate: .6 }, 'neutral', ['Let\'s not put a name on it. Not yet.']);
  }
  // FRIENDS ONLY: end the romance and keep the friendship. Both ways the romance falls away and stays away for a while; how they
  // take it depends on how much they cared (relieved, gracious, a little hurt), and the friendship is never left in pieces.
  function doJustFriends(npc, wasTogether) { const me = G.me(), R = rel(npc.id, me.id), M = rel(me.id, npc.id), cared = R.r, day = clock.dayIndex(), J = L.justFriends || {};
    if (wasTogether) G.romance?.ended?.(npc);
    for (const X of [R, M]) { X.dating = X.lovers = X.engaged = 0; X.r = Math.min(X.r, 8); X.fz = day; X.friendsOnly = 1; X.lcr = 0; }
    const A = state.romance?.arc?.[npc.id < me.id ? npc.id + '|' + me.id : me.id + '|' + npc.id]; if (A) { A.st = 0; A.g = 0; A.d = 0; }
    const sting = wasTogether ? 6 : cared >= 50 ? 3 : 0; for (const X of [R, M]) X.f = Math.max(Math.min(X.f, X.f - sting), Math.min(X.f, 15));
    if (wasTogether) rumour(fill(pick(J.rumour || ['{a} and {b} have called it a day, and are still friends about it']), { a: me.short, b: npc.short }), [me.id, npc.id], [npc.id]);
    G.memory?.note?.(npc.id, 'justfriends');
    const k = wasTogether ? 'together' : cared >= 50 ? 'hurt' : cared >= 20 ? 'gracious' : 'relieved', own = voice(npc).justFriends?.[k];
    tell(npc, 'friends', { k, rate: .6 }, k === 'hurt' || k === 'together' ? 'sad' : 'smile', [fill(pick(own?.length ? own : J[k] || ['All right. Friends.']), { name: me.short, me: npc.short })]); }
  // a truce: the rivalry ends, without anyone having to say sorry; a bitter enough rival needs time first
  function doTruce(npc) { const me = G.me(), R = rel(npc.id, me.id), M = rel(me.id, npc.id), T = L.truce || {}, ok = R.f > -70 && chance(clamp(.75 + R.f / 200, .25, .95));
    if (!ok) { bump(npc.id, me.id, 2); tell(npc, 'truce', { ok: false }, 'cool', [pick(T.no || ['Not yet. Ask me again in a week.'])]); return; }
    for (const X of [R, M]) { X.f = Math.max(X.f, 8); X.wasRival = 0; X.lx = 0; }
    const fl = state.flags || {}; for (const k of Object.keys(fl)) if (k.includes('fallout') && k.includes(npc.id) && k.includes(me.id)) delete fl[k];
    G.memory?.note?.(npc.id, 'truce');
    tell(npc, 'truce', { ok: true }, 'smile', [fill(pick(T.yes || ['Fine. Truce. Don\'t make it weird.']), { name: me.short, me: npc.short })]); }
  function doBreak(npc) { const me = G.me(), R = rel(npc.id, me.id); G.romance?.ended?.(npc); R.dating = rel(me.id, npc.id).dating = 0; R.lovers = rel(me.id, npc.id).lovers = 0; R.engaged = rel(me.id, npc.id).engaged = 0; bump(npc.id, me.id, -15, -20); rumour(`${me.short} ended it with ${npc.short}`, [me.id, npc.id], [npc.id]); tell(npc, 'end', { rate: .6 }, 'sad', ['Fine. Fine. I\'ll see you around, I guess.']); }
  function doGossip(npc) {
    const me = G.me(), vars = { name: me.short, me: npc.short };
    const r = state.rumours.find(x => x.knows.includes(npc.id) && !x.knows.includes(me.id) && !x.about.includes(me.id) && !x.about.includes(npc.id)); // SPEECH: never about themselves
    const xOf = r => (r.about || []).map(id => P()[id]?.short).filter(Boolean)[0] || 'someone';
    if (r) { r.knows.push(me.id); bump(npc.id, me.id, 2); tell(npc, 'gossip', { k: 'heard', x: xOf(r), rate: .6, words: 26 }, 'smile', [fill(line(npc, 'gossip', { ...vars, rumour: r.text }) || pick(L.gossip), { rumour: r.text })]); return; }
    const mine = state.rumours.find(x => x.knows.includes(me.id) && !x.knows.includes(npc.id) && !x.about.includes(npc.id) && !x.about.includes(me.id)); // SPEECH: not to them about them
    if (mine) { mine.knows.push(npc.id); bump(npc.id, me.id, 2); tell(npc, 'gossip', { k: 'told', x: xOf(mine) }, 'smile', [[1, say(L.gossipTell || ['Have you heard? {rumour}.'], { rumour: mine.text })], say(L.gossipTold || ['No. NO.', 'I knew it. I absolutely knew it.', 'Stop. Who else knows?', 'That explains everything.'], vars)]); return; } // SPEECH: you tell it, in your words; they answer in theirs
    tell(npc, 'gossip', { k: 'none' }, 'neutral', [line(npc, 'gossipNone', vars) || say(L.gossipNone || ['Nothing new. It\'s been a dull week, which is suspicious.', 'I don\'t know anything. Which means something\'s coming.'], vars)]);
  }
  function doGossipAbout(npc, x) {
    const me = G.me(), vars = { name: me.short, me: npc.short, x: x.short }, fond = rel(npc.id, x.id).f, love = rel(npc.id, x.id).r;
    if (fond >= 45 || love >= 40 || npc.follow === x.id) { bump(npc.id, me.id, -3); tell(npc, 'about', { ok: false, x: x.short }, 'neutral', [[1, say(L.gossipAbout?.say, vars)], say(L.gossipAbout?.defend, vars)]); return; }
    rel(npc.id, x.id).f = clamp(rel(npc.id, x.id).f - 6, -100, 100); bump(npc.id, me.id, 3);
    const r = rumour(fill(pick(L.gossipAbout?.rumour || ['{a} has been saying things about {x}']), { a: me.short, x: x.short }), [me.id, x.id], [npc.id]); r.hurts = x.id; r.by = me.id;
    tell(npc, 'about', { ok: true, x: x.short }, 'smile', [[1, say(L.gossipAbout?.say, vars)], say(L.gossipAbout?.reply, vars)]);
  }
  function doSloane(npc) {
    const me = G.me(), R = rel(npc.id, me.id), vars = { name: me.short, me: npc.short };
    const open = late(npc) && R.f >= 15;
    const t = open ? line(npc, 'sloane.late', vars) : line(npc, 'sloane.guarded', vars);
    if (open) { bump(npc.id, me.id, 3); npc.mood = clamp(npc.mood - 6, 0, 100); }
    tell(npc, 'sloane', { k: open ? 'open' : 'guarded', rate: 1, force: true, words: 60 }, open ? 'sad' : 'neutral', [t || '...']); // CHILL: a story moment: their words, always
  }
  function giveGift(npc, item) {
    const me = G.me(), likes = npc.def.likes || [], love = likes.includes(item.id) || likes.includes(item.kind) || (item.tags || []).some(t => likes.includes(t)), /* NATURE: what you made or put up, by its tags */ vars = { name: me.short, me: npc.short };
    bump(npc.id, me.id, love ? 8 : 3, item.romantic ? 4 : 0); G.emote?.(npc, love ? 'heart' : 'note', 2400); G.memory?.note(npc.id, 'gift'); const Rg = rel(npc.id, me.id); Rg.gift = (item.name || '').replace(/^(a|an|the) /i, ''); Rg.giftAt = clock.time;
    tell(npc, 'gift', { k: love ? 'love' : 'fine', what: (item.name || 'it').replace(/^(a|an|the) /i, 'the '), emote: null }, 'smile', [line(npc, love ? 'gift.love' : 'gift.fine', vars) || (love ? 'Oh! How did you know?' : 'For me? That\'s sweet.')]);
  }

  // ---- plans: invitations that people remember (and keep, or don't) ----
  state.plans ||= [];
  function propose(npc, what, placeId, at, act, opts = {}) {
    const me = G.me(), R = rel(npc.id, me.id), kind = G.planKind?.(what), tag = G.planTag ? G.planTag(npc, me, kind) : 'friends';
    const busy = /work|train|lifeguard|shoot|study/.test(routineAt(npc, at)), clash = state.plans.some(pl => !pl.done && pl.comes !== false && (pl.with === npc.id || pl.by === npc.id) && Math.abs(pl.at - at) < 120);
    const p = .35 + R.f / 120 + R.r / 150 + (npc.mood - 50) / 200 - (busy ? .35 : 0) - (clash ? .5 : 0) - (tag === 'date' && R.r < 30 ? .25 : 0);
    const vars = { name: me.short, me: npc.short };
    if (!chance(clamp(p, .08, .96))) { const no = (clash ? say(L.planBusy, vars) : null) || line(npc, 'invite.no', vars) || 'I can\'t, sorry. Another time?'; if (opts.quiet) return { ok: false, text: no }; tell(npc, 'invite', { k: clash ? 'busy' : 'no', what: L.invite?.what?.[what] || G.label(what) }, 'neutral', [no]); return false; }
    const plan = { id: (state.plans.at(-1)?.id || 0) + 1, with: npc.id, by: me.id, what, place: placeId, act: act || kind?.act || 'sit', at, until: at + 150, tag,
      comes: chance(.9 - ((npc.def.traits || []).includes('late') || (npc.def.traits || []).includes('careless') ? .18 : 0) + R.f / 500) };
    state.plans.push(plan); bump(npc.id, me.id, 2);
    const yes = line(npc, 'invite.yes', vars) || 'Yes. I\'ll be there.', tagT = (L.planTags || {})[tag] || '';
    if (opts.quiet) return { ok: true, text: yes };
    tell(npc, 'invite', { k: 'yes', what: L.invite?.what?.[what] || G.label(what) }, 'smile', [yes]); G.toast(`In your diary${tagT ? ' · ' + tagT : ''}`, `${G.label(what)} with ${npc.short}, ${G.when(at)}`);
    return true;
  }
  // the plan you have with this person right now, if you're both here for it
  const activePlan = (npc, me) => state.plans.find(pl => !pl.done && !pl.happened && ((pl.with === npc.id && pl.by === me.id) || (pl.by === npc.id && pl.with === me.id)) && clock.time >= pl.at - 30 && clock.time <= pl.until);
  function doPlan(npc, pl) {
    const me = G.me(), kind = G.planKind?.(pl.what) || {}, vars = { who: npc.short, name: me.short }, price = kind.price || 0, date = pl.tag === 'date' || (pl.tag === 'maybe' && rel(npc.id, me.id).r >= 25);
    // ROMANCE: a date is a little staged scene; a dinner is the restaurant's own table and bill (so no plan price)
    if (date && G.romance?.takes?.(pl) && G.romance.dining(pl)) { pl.happened = 1; pl.done = 1; if (G.romance.date(npc, pl, {})) return; }
    // who pays: whoever asked usually does; you can always offer, split it, or (if they're fond of you and can) be treated
    if (price && !pl.payer) { const theyAsked = pl.by === npc.id || (pl.treat === npc.id && (npc.money || 0) >= price), can /* EASE: an invitation they sent you is their treat */ = n => state.cheats.money || (me.money || 0) >= n, half = Math.ceil(price / 2), R = rel(npc.id, me.id), opts = [];
      const go = who => n => () => { if (n && !can(n)) { G.toast('Not enough money', `You'd need ${G.price(n)}.`); return; } pl.payer = who; doPlan(npc, pl); };
      if (theyAsked) opts.push({ t: `${npc.short} pays: it was their invitation`, f: go('them')(0) });
      opts.push({ t: `I'll pay · ${G.price(price)}`, f: go('me')(price) }, { t: `Split it · ${G.price(half)} each`, f: go('split')(half) });
      if (!theyAsked && (npc.money || 0) >= price && (R.f >= 30 || R.r >= 30)) opts.push({ t: `Let ${npc.short} treat you`, f: go('them')(0) });
      opts.push({ t: 'Not now', f: () => {} });
      G.ui.choose(G.label(pl.what), theyAsked ? `${npc.short}: ${fill(pick(L.ease?.treat || ['"My invitation, my treat."']), vars)} The bill will be about ${G.price(price)}.` : `The bill will be about ${G.price(price)}.`, opts); return; } // EASE: their line says they will pay
    pl.happened = 1; pl.done = 1;
    const pay = () => { if (!price || state.cheats.money && pl.payer !== 'them') return; const half = Math.ceil(price / 2);
      if (pl.payer === 'me') { me.money -= price; bump(npc.id, me.id, pl.by === npc.id ? 4 : 2, 0); G.memory?.note(npc.id, 'gift'); }
      else if (pl.payer === 'split') { me.money -= half; npc.money = Math.max(0, (npc.money || 0) - half); }
      else { npc.money = Math.max(0, (npc.money || 0) - price); } };
    if (date && G.romance?.takes?.(pl) && G.romance.date(npc, pl, { pay })) return; // ROMANCE
    G.ui.fade(() => { state.time += kind.mins || 90; pay(); bump(npc.id, me.id, 8, date ? 6 : pl.tag === 'maybe' ? 3 : 0); me.mood = clamp(me.mood + 12, 0, 100); npc.mood = clamp(npc.mood + 8, 0, 100);
      if (kind.drink) { me.drunk = clamp(me.drunk + kind.drink, 0, 100); me.peak = Math.max(me.peak || 0, me.drunk); npc.drunk = clamp(npc.drunk + kind.drink, 0, 100); }
      if (date) rumour(fill(pick(L.planRumour || ['{a} and {b} were seen together: {what}']), { a: me.short, b: npc.short, what: G.label(pl.what) }), [me.id, npc.id], G.peopleHere().filter(p => p !== me && p !== npc).map(p => p.id).concat(npc.id)); },
      () => tell(npc, 'outing', { k: date ? 'date' : 'friends', what: L.invite?.what?.[pl.what] || G.label(pl.what), rate: .5 }, date ? 'flirt' : 'smile', [[1, fill(pick(kind[date ? 'date' : 'friends'] || kind.friends || ['It was lovely.']), vars)], say(date ? L.planAfter?.date : L.planAfter?.friends, vars) || 'Let\'s do this again.']), 700);
  }
  function routineAt(p, t) { const save = state.time; state.time = t; const r = G.routineNow(p); state.time = save; return r.act; }
  function planFor(id) { const now = clock.time; return state.plans.find(pl => (pl.with === id || (pl.by === id && !G.people[id]?.playing)) && pl.comes !== false && now >= pl.at - 25 && now <= pl.until) || null; }
  // (notes, invitations and the telephone live in notes.js)
  function tickPlans() {
    const now = clock.time, me = G.me(); if (!me) return;
    for (const pl of state.plans) {
      if (pl.done) continue;
      const mine = pl.by === me.id || pl.with === me.id, other = G.people[pl.by === me.id ? pl.with : pl.by], dest = G.planDest?.(pl), here = dest && G.here() === dest.scene;
      // an hour before: a reminder
      if (mine && pl.comes !== false && !pl.reminded && now >= pl.at - 60 && now < pl.at - 5) { pl.reminded = 1; if (!here) G.toast(`In an hour: ${G.label(pl.what)}`, `With ${other?.short || ''}${dest?.place ? ', ' + dest.place.name : ''}. It's in your diary.`, { key: 'plan' + pl.id, stale: () => pl.done || pl.happened || (!!dest?.scene && G.here() === dest.scene) }); } // EASE: never a reminder for a plan you're already at
      // their car comes for you (a note promised it): a quarter of an hour before, if you aren't there already
      if (mine && pl.ride && !pl.rode && pl.comes !== false && dest?.scene && !here && other && now >= pl.at - 15 && now < pl.at + 30 && !G.ui?.blocking?.() && (!G.calm || G.calm.ok('call'))) { pl.rode = 1;
        G.ui.choose(`${other.short}'s car`, fill(pick(world.lines.carCame || ['A car at the door, the engine running. The driver holds it open: {place}.']), { who: other.short, place: dest.place?.name || G.scene(dest.scene)?.name || '' }),
          [{ t: 'Get in', f: () => G.goTo(dest.scene, dest.place?.id, { mode: 'taxi', label: 'The car', mins: 12, fare: 0 }) }, { t: 'Not yet', f: () => {} }]); }
      // you're there and so are they (told as soon as you arrive), or they never came
      const there = here && other && other.scene === G.here();
      if (here && !pl.hereAt) pl.hereAt = now; else if (!here) delete pl.hereAt; // told a few minutes after you arrive, not under the arrival card
      if (mine && !pl.told && here && now >= pl.hereAt + 3 && (there ? now >= pl.at - 30 : now >= pl.at + 20)) { pl.told = 1; G.toast(there ? fill(pick(world.lines.planArrive), { who: other.short }) : fill(pick(world.lines.planNoShow), { who: other?.short || '' }), there ? `Look for the ♥ over ${other.short}'s name, then talk to ${other.def.look?.sex === 'f' ? 'her' : other.def.look?.sex === 'm' ? 'him' : other.short}.` : '', { pri: 2, key: 'plan' + pl.id }); // EASE: this matters more than the taxi
        if (!there && pl.by === me.id) bump(pl.with, me.id, -6); }
      if (now > pl.until) { pl.done = 1;
        // they waited and you never came: a note, and they mind
        if (mine && !pl.happened && pl.comes !== false && other && !pl.told) { bump(other.id, me.id, -6); G.memory?.note(other.id, 'stood_up', { place: G.places?.[pl.place]?.name || '' }); G.notes?.deliver(me.id, { from: other.id, kind: 'note', mood: 'cool', text: `${fill(pick(L.planWaited || ['I waited for you at {place} for an hour. Is everything all right?']), { place: dest?.place?.name || 'our place' })}\n— ${other.short}` }); } }
    }
    if (state.plans.length > 60) state.plans = state.plans.filter(p => !p.done).concat(state.plans.filter(p => p.done).slice(-20));
  }
  // HOOKS: 'talk' — someone with something to tell you brings it up first (TOWN); 'hush' — the room's small talk waits (TOWN)
  return { sensible, rel, bump, talk: (npc, phone) => (G.hooks?.claim('talk', npc, phone) ? undefined : talk(npc, phone)), menu, giveGift, propose, planFor, tickPlans, spreadAmong, rumour, line, moodOf, status, tie, header, exchange: (a, b, withPlayer) => (G.hooks?.claim('hush', a, b, withPlayer) ? [] : exchange(a, b, withPlayer)), partnerOf, activePlan };
}
