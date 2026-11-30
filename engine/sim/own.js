// A private life, when you play someone. World-agnostic: every word is world.own (see the world's SCHEMA.md, "own.js").
//  - Their diary (Journal → "{name}'s diary"): a few lines a day in their own voice, written from what actually happened to
//    them while you played them: who they saw (and how they stand with them), where the day went, what happened (a dinner
//    with the family, a letter, a kiss, a row, a shift kept or missed, something told), and how they felt. Today's page is
//    written as the day goes; at midnight it's kept. Only what they would write down: never anything they couldn't know.
//  - Their own secrets, theirs to keep or tell: with someone close, the talk menu has a way to confide ("Tell Harper about
//    Simon"), and some people ask outright (a mother at lunch). Telling moves trust and feelings, is remembered, and may
//    travel, by the confidant's nature, as an ordinary rumour. Keeping quiet costs a little with whoever asked. Nothing is
//    ever listed: the diary says it in their words, once.
//  - Money and worries: an allowance that arrives with a note, a wage, a debt that shrinks shift by shift, an envelope sent
//    home, rent at the motel; and what's on their mind (the Journal page says it plainly, in their voice).
//  - Their day, and what's expected: duties with an hour and a place (class at seven, a lifeguard shift, the column on
//    Friday, the family office at two); a word in the inner voice beforehand, a line on the Now card (Go; Stay to the end),
//    paid when kept, noticed when missed (a note from whoever expected them, a little of the town's trust).
// Joins through hooks only: tick, talk (46, never claims), talkMenu (6), remembered, now, journal (a tab of its own).
// Saved in state.own = { d, diary, told, duty, warn, debt, paid, asked, q, since, said }, all created when first needed.
import { TS, pick, fill, clamp, strHash, rng, esc, lineText, lineHourOk, signOff } from '../core/util.js';

export function makeOwn(G) {
  const { world, clock } = G, D = world.own; if (!D) return null;
  const S = () => { const s = (G.state.own ||= {}); for (const k of ['d', 'diary', 'told', 'duty', 'warn', 'debt', 'paid', 'asked', 'since', 'said']) s[k] ||= {}; s.q ||= []; return s; };
  const me = () => G.me(), P = id => G.people[id], rel = (a, b) => G.social.rel(a, b);
  const day = () => clock.dayIndex(), IN = (h, a, b) => (a <= b ? h >= a && h < b : h >= a || h < b);
  const lifeOf = (id = me()?.id) => D.people?.[id] || D.roles?.[P(id)?.def.role] || null;
  const W = D.words || {}, GD = D.diary || {};
  const he = p => (p?.def?.look?.sex === 'm' ? { she: 'he', her: 'his', hers: 'his', Her: 'His' } : { she: 'she', her: 'her', hers: 'hers', Her: 'Her' });
  const hh = h => `${((Math.floor(h) + 11) % 12) + 1}${h % 1 ? ':' + String(Math.round(h % 1 * 60)).padStart(2, '0') : ''}${h % 24 < 12 ? 'am' : 'pm'}`;
  const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  // ================================================================ what happened today (the diary's notes to itself)
  const rec = (pid, d = day()) => { const all = (S().d[pid] ||= {}); const r = (all[d] ||= { saw: {}, pl: {}, ev: [], m: [0, 0], dr: 0, wet: 0 });
    const ks = Object.keys(all); if (ks.length > 9) delete all[Math.min(...ks.map(Number))]; return r; };
  function note(k, data = {}) { const m = me(); if (!m) return; const r = rec(m.id); r.ev.push({ k, t: Math.round(clock.time), ...data }); if (r.ev.length > 30) r.ev.shift(); }
  G.on('talk', npc => { try { const m = me(); if (m && npc && !npc.extra && npc !== m) { const r = rec(m.id); r.saw[npc.id] = (r.saw[npc.id] || 0) + 1; } } catch (e) { console.warn('own', e); } return false; }, { priority: 46, name: 'own:saw' });
  const REM = new Set(['kiss', 'date', 'date_flat', 'gift', 'quarrel', 'insulted', 'drink_thrown', 'evening', 'stood_up', 'stood_you_up', 'treated', 'helped', 'played', 'comforted', 'sided_with', 'sided_against', 'kind_word', 'apologised', 'advice_good', 'advice_bad', 'came']);
  G.on('remembered', (id, kind, data) => { try { if (REM.has(kind) && !data?.arcs) note(kind, { who: id, place: data?.place || null }); } catch (e) { console.warn('own', e); } }, { name: 'own' });
  function sample() { const m = me(); if (!m?.scene) return; const r = rec(m.id); r.m[0] += m.mood ?? 60; r.m[1]++; r.dr = Math.max(r.dr, m.drunk || 0); if (m.wet) r.wet = 1;
    const pl = G.atHome() ? 'home' : (G.notes?.hereAsPlace?.() || (G.scene(m.scene)?.home ? 'scene:' + m.scene : null)); if (pl) r.pl[pl] = (r.pl[pl] || 0) + 1;
    const party = G.partyPlace?.(); if (party && pl === party && clock.hour() >= 21) r.party = 1; }

  // ================================================================ the diary, in their voice
  const stanceOf = (pid, id) => { const R = rel(pid, id), Q = rel(id, pid); if (G.kin?.kinOf?.(pid, id)) return 'family'; if (R.dating || R.lovers || R.r >= 35 || Q.r >= 45) return 'love'; if (R.f <= -20) return 'rival'; if (R.f >= 30) return 'friend'; return 'met'; };
  const placeWord = k => { if (!k) return ''; if (k === 'home') return W.home || 'home'; if (k.startsWith('scene:')) { const sc = G.scene(k.slice(6)); return G.household?.(k.slice(6)) ? `${W.at || 'at'} ${G.household(k.slice(6))}`.replace(/^at /, '') : sc?.name || ''; } return G.places[k]?.name || ''; };
  function compose(pid, d) {
    const r = S().d[pid]?.[d]; if (!r) return ''; const L = lifeOf(pid) || {}, V = L.diary || {}, p = P(pid);
    const R = rng(strHash(pid + ':' + d) || 1), pk = a => { a = [].concat(a || []).filter(Boolean); return a.length ? a[Math.floor(R() * a.length)] : ''; };
    const name = id => P(id)?.short || '', vars = { name: p?.short || '', ...he(p) };
    const out = [], said = new Set();
    const wd = DAYS[((d % 7) + 7) % 7];
    out.push(fill(pk(V.day?.[wd.slice(0, 3).toLowerCase()]) || pk(V.open) || pk(GD.open), { ...vars, day: wd }).replace(new RegExp('^' + wd + '[.,]\\s*'), '')); // the page is headed with the day already
    // what happened, the strongest first, three things at most
    const ORDER = D.order || ['dinner_missed', 'dinner_side', 'dinner_peace', 'dinner_quiet', 'dinner_tell', 'dinner_keep', 'dinner', 'told', 'kept', 'kiss', 'date', 'quarrel', 'insulted', 'drink_thrown', 'duty_missed', 'visit', 'met_family', 'memorial', 'almost', 'silence', 'sent_home', 'kept_back', 'letter', 'wrote_home', 'call', 'duty_done', 'allowance', 'rent', 'rent_owed', 'gift', 'date_flat', 'stood_up', 'stood_you_up', 'evening', 'helped', 'comforted', 'treated', 'played', 'came'];
    let n = 0, dined = false;
    for (const k of ORDER) { if (n >= (D.events ?? 4)) break; if (k === 'dinner' && dined) continue; const e = r.ev.filter(x => x.k === k).at(-1); if (!e) continue; if (k.startsWith('dinner')) dined = true;
      const t0 = (e.t0 || V.did?.[k] || GD.did?.[k]); const t = e.diary ? e.diary : pk(t0); if (!t) continue;
      const who = e.who ? name(e.who) : ''; if (/\{who\}/.test(t) && !who) continue;
      out.push(fill(t, { ...vars, who, place: e.place || placeWord(e.where) || '', what: e.what || '', money: e.money ? (G.price?.(e.money) ?? e.money) : '', duty: e.duty || '' })); n++; if (e.who) said.add(e.who); }
    // people they saw: the one who mattered most, in their own words if they have some
    const saw = Object.entries(r.saw).filter(([id]) => !said.has(id) && P(id)).sort((a, b) => b[1] - a[1] || (rel(pid, b[0]).f + rel(pid, b[0]).r) - (rel(pid, a[0]).f + rel(pid, a[0]).r)).slice(0, n >= 2 ? 1 : 2);
    for (const [id] of saw) { const own = V.about?.[id]; const t = own ? pk(own) : pk(GD.saw?.[stanceOf(pid, id)]); if (t) out.push(fill(t, { ...vars, who: name(id) })); }
    if (n === 0 && !saw.length) { const top = Object.entries(r.pl).sort((a, b) => b[1] - a[1])[0]; const t = top && top[0] !== 'home' ? pk(V.place || GD.place) : pk(V.home || GD.home); if (t) out.push(fill(t, { ...vars, place: placeWord(top?.[0]) })); }
    if (r.wet && !r.ev.some(e => e.k === 'swim')) { const t = pk(V.swim || GD.swim); if (t && R() < .6) out.push(fill(t, vars)); }
    if (r.party) { const t = pk(V.party || GD.party); if (t && R() < .7) out.push(fill(t, vars)); }
    // how they felt
    const avg = r.m[1] ? r.m[0] / r.m[1] : 60;
    const mood = r.dr > 72 ? pk(V.drunk || GD.drunk) : avg < 38 ? pk(V.low || GD.low) : avg > 72 ? pk(V.high || GD.high) : pk(V.close || GD.close);
    if (mood) out.push(fill(mood, vars));
    return out.filter(Boolean).map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(' ');
  }
  // midnight: yesterday's page is kept (for whoever you played that day)
  let lastDay = null;
  function keepPages() { const d = day(); if (d === lastDay) return; lastDay = d;
    for (const k of ['duty', 'paid']) for (const key of Object.keys(S()[k])) { const n = key.split(':').find(x => /^\d+$/.test(x)); if (n != null && +n < d - 10) delete S()[k][key]; } // a day's bookkeeping, let go after ten
    for (const [pid, days] of Object.entries(S().d)) { const pages = (S().diary[pid] ||= []); // every day before today with notes and no page yet (a save from yesterday too)
      for (const was of Object.keys(days).map(Number).filter(x => x < d).sort((a, b) => a - b)) { if (pages.some(x => x.d === was)) continue;
        const text = compose(pid, was); if (text) { pages.unshift({ d: was, text }); pages.sort((a, b) => b.d - a.d); if (pages.length > 14) pages.pop(); } } } }

  // ================================================================ secrets: theirs to keep or tell
  const told = (pid, sid) => (S().told[pid + ':' + sid] ||= []);
  const natureOf = p => new Set(p?.def?.personality || []);
  function riskOf(s, npc) { const n = natureOf(npc); let r = s.risk ?? .1; if (n.has('gossip')) r += .3; if (n.has('social_butterfly')) r += .12; if (n.has('party_animal')) r += .05; if (n.has('kind')) r -= .08; if (n.has('loner')) r -= .05; return clamp(r, 0, .7); }
  const confidable = (s, npc, m) => !(s.never || []).includes(npc.id) && !told(m.id, s.id).includes(npc.id) && npc.id !== m.id && (rel(npc.id, m.id).f >= (s.need ?? 45) || rel(npc.id, m.id).r >= (s.needR ?? 45) || (s.trust || []).includes(npc.id) && rel(npc.id, m.id).f >= 15);
  function reactOf(s, npc) { const own = s.react?.[npc.id]; if (own) return own; const n = natureOf(npc), kind = n.has('kind') || n.has('romantic') || n.has('loner'), sharp = n.has('gossip') || n.has('jealous') || n.has('snob');
    return pick([].concat((sharp && !kind ? s.react?.sharp || D.react?.sharp : s.react?.kind || D.react?.kind) || ['I won\'t say a word.'])); }
  function confide(npc, s) {
    const m = me(), vars = { who: npc.short, name: m.short, ...he(npc) };
    told(m.id, s.id).push(npc.id); G.state.flags[`own_told_${m.id}_${s.id}`] = 1;
    G.social.bump(npc.id, m.id, s.f ?? 4, s.r ?? 0); G.arcs?.addTrust?.(npc.id, s.trustUp ?? 6); G.memory?.note(npc.id, 'confided', { place: G.placeName?.() || '' });
    G.emote?.(npc, 'heart', 2200); m.mood = clamp((m.mood ?? 60) + (s.mood ?? 4), 0, 100);
    note('told', { who: npc.id, s: s.id, diary: s.diary?.told ? fill(pick([].concat(s.diary.told)), { who: npc.short }) : '' });
    if (s.rumour && Math.random() < riskOf(s, npc)) S().q.push({ at: clock.time + 240 + Math.random() * 600, k: 'leak', pid: m.id, sid: s.id, by: npc.id });
    G.ui.converse(npc, 'sad', [[1, fill(pick([].concat(s.say)), vars)], fill(reactOf(s, npc), vars)], G.social.menu(npc));
  }
  function confideMenu(npc, list) { const m = me(), back = () => G.ui.converse(npc, G.social.moodOf(npc, m), [`${npc.name} · ${G.social.header(npc, m)}`], G.social.menu(npc));
    G.ui.converse(npc, 'smile', [[1, fill(W.confideAsk || '{who}, can I tell you something?', { who: npc.short })], fill(W.confideYes || 'Of course.', {})], [...list.map(s => ({ t: fill(s.tell, { who: npc.short }), f: () => confide(npc, s) })), { t: W.never || 'Never mind', f: back }]); }
  // asked outright: keep quiet, or tell
  function asked(npc, s, keep) {
    const m = me(), A = s.asked, vars = { who: npc.short, name: m.short, ...he(npc) };
    S().asked[m.id + ':' + s.id + ':' + npc.id] = day();
    if (keep) { for (const [id, n] of Object.entries(A.keepF || { [npc.id]: -1 })) if (P(id)) G.social.bump(id, m.id, n); note('kept', { who: npc.id, diary: A.diaryKeep ? fill(pick([].concat(A.diaryKeep)), vars) : '' });
      G.ui.converse(npc, 'neutral', [[1, fill(pick([].concat(A.keepSay)), vars)], fill(pick([].concat(A.afterKeep || ['All right.'])), vars)], G.social.menu(npc)); }
    else confide(npc, { ...s, say: A.tellSay || s.say, react: A.react ? { [npc.id]: A.react } : s.react, f: A.tellF ?? s.f });
  }
  G.on('talkMenu', c => { try {
    const m = me(), npc = c.npc, L = lifeOf(); if (!m || !npc || npc.playing || npc.extra || !L?.secrets?.length || G.state.callWith === npc.id) return;
    if (G.converse && !G.converse.isMain?.(c.choices)) return;
    const ch = c.choices || [];
    // someone who asks
    for (const s of L.secrets) { const A = s.asked; if (!A || !(A.by || []).includes(npc.id) || told(m.id, s.id).includes(npc.id)) continue;
      const k = m.id + ':' + s.id + ':' + npc.id; if (S().asked[k] != null && day() - S().asked[k] < (A.every ?? 4)) continue; if (A.hours && !IN(clock.hour(), A.hours[0], A.hours[1])) continue;
      const vars = { who: npc.short, name: m.short, ...he(npc) };
      if (G.voice?.room && !G.voice.room(c, { must: true })) return; // SPEECH: asked at a hello with room for it, never tacked onto a reply
      c.lines = [...(c.lines || []), fill(pick([].concat(A.q)), vars)];
      c.choices = [{ t: fill(A.keep || W.keep || 'Keep it to yourself', vars), _g: 'talk', _k: 'mood', f: () => asked(npc, s, true) }, { t: fill(A.tell || W.tell || 'Tell {them}', { ...vars, them: npc.def.look?.sex === 'm' ? 'him' : 'her' }), _g: 'talk', _k: 'arc', f: () => asked(npc, s, false) }, ...ch];
      return; }
    // confiding, with someone close
    const ok = L.secrets.filter(s => confidable(s, npc, m)); if (!ok.length) return;
    const item = ok.length === 1 ? { t: fill(ok[0].tell, { who: npc.short }), _g: 'talk', _k: 'confide', f: () => confide(npc, ok[0]) } : { t: fill(W.confide || 'Tell {who} something…', { who: npc.short }), _g: 'talk', _k: 'confide', f: () => confideMenu(npc, ok) };
    const late = clock.hour() >= 22 || clock.hour() < 4, alone = !G.peopleHere().some(p => p !== m && p !== npc && !p.extra && Math.hypot(p.x - m.x, p.y - m.y) < 6 * TS);
    if (late && alone && rel(npc.id, m.id).f >= 55) item._k = 'arc'; // a quiet late moment with a close friend: it comes up among the first
    c.choices = [...ch.slice(0, -1), item, ...ch.slice(-1)];
  } catch (e) { console.warn('own talk', e); } }, { priority: 6, name: 'own' });

  // ================================================================ money: an allowance, a wage, a debt, an envelope home, rent
  const paidKey = (k) => `${me().id}:${k}:${day()}`;
  function moneyTick() {
    const m = me(), L = lifeOf(); if (!m || !L?.money) return; const M = L.money, h = clock.hour(), wd = clock.weekday();
    if (S().debt[m.id] == null && M.debt) S().debt[m.id] = M.debt.amt;
    const A = M.allowance; if (A && (A.days || [A.day]).includes(wd) && h >= (A.hour ?? 10) && !S().paid[paidKey('allow')] && !firstHour()) { S().paid[paidKey('allow')] = 1;
      const who = A.from && !A.from.startsWith('away:') ? P(A.from) : null, away = A.from?.startsWith('away:') ? A.from.slice(5) : null;
      if (A.need != null && who && rel(who.id, m.id).f < A.need) return; // only while they're fond enough of you (pin money)
      m.money += A.amt; // income always lands (the note says so); cheats only waive what you spend
      if (!who && !away && A.toast) G.ui.toast(fill(A.toast, {}), fill(A.sub || '{money}', { money: G.price?.(A.amt) ?? A.amt }), { pri: 0 });
      if (who || away) { const sig = who ? who.short : world.kin?.away?.[away]?.sign || world.kin?.away?.[away]?.short || ''; G.notes.deliver(m.id, { from: who?.id || null, away: away || undefined, kind: 'note', mood: 'warm', text: signOff(fill(pick([].concat(A.text)), { name: m.short, money: G.price?.(A.amt) ?? A.amt }), sig) }); }
      note('allowance', { who: who?.id || null, money: A.amt }); }
    const E = M.send; if (E && (E.days || [E.day]).includes(wd) && h >= (E.hour ?? 10) && h < (E.until ?? 20) && !S().paid[paidKey('send')] && !G.ui.blocking() && (G.calm?.ok?.('knock', 6000) ?? true)) { S().paid[paidKey('send')] = 1;
      const opts = (E.options || []).map(o => ({ t: fill(o.t, { money: G.price?.(o.amt) ?? o.amt }), f: () => { if (o.amt && !G.state.cheats?.money && m.money < o.amt) { G.ui.toast(W.short || 'Not enough', `You have ${G.money?.(m)}.`, { pri: 1 }); return; } if (o.amt && !G.state.cheats?.money) m.money -= o.amt; if (o.mood) m.mood = clamp((m.mood ?? 60) + o.mood, 0, 100); note(o.amt ? 'sent_home' : 'kept_back', { money: o.amt || 0, diary: o.diary || '' }); if (o.say) setTimeout(() => G.ui.inner(o.say), 600); } }));
      G.ui.choose(fill(E.title, { name: m.short }), fill(E.text, { name: m.short, money: G.money?.(m) }), opts); }
    const Rn = M.rent; if (Rn && (Rn.days || [Rn.day]).includes(wd) && h >= (Rn.hour ?? 9) && !S().paid[paidKey('rent')]) { S().paid[paidKey('rent')] = 1;
      if (G.state.cheats?.money || m.money >= Rn.amt) { if (!G.state.cheats?.money) m.money -= Rn.amt; note('rent', { money: Rn.amt }); G.ui.toast(fill(Rn.paid || 'Rent paid', {}), fill(Rn.sub || '{money} to {to}.', { money: G.price?.(Rn.amt) ?? Rn.amt, to: Rn.to || '' }), { pri: 1 }); }
      else { S().debt[m.id] = (S().debt[m.id] || 0) + Rn.amt; note('rent_owed', { money: Rn.amt }); G.ui.toast(fill(Rn.owed || 'The rent is owed', {}), fill(Rn.owedSub || 'You\'re short this week.', {}), { pri: 1 }); } }
  }
  const firstHour = () => G.state.born != null && clock.time - G.state.born < 45;
  // what's on their mind: the worries in their voice, and money in plain words
  function worries(pid = me()?.id) { const L = lifeOf(pid), m = P(pid); if (!L || !m) return []; const out = [], vars = { name: m.short, ...he(m), money: G.money?.(m) ?? m.money };
    const debt = S().debt[pid] ?? L.money?.debt?.amt; if (debt > 0 && L.money?.debt) out.push(fill(L.money.debt.worry || W.debt || '{owed} still owed.', { ...vars, owed: G.price?.(debt) ?? debt, to: L.money.debt.to || '' }));
    else if (debt <= 0 && L.money?.debt?.clear) out.push(fill(L.money.debt.clear, vars));
    if (L.money?.low && (m.money ?? 0) < L.money.low.below && !G.state.cheats?.money) out.push(fill(L.money.low.text, vars));
    const R = rng(strHash(pid + ':' + day()) || 1), list = [].concat(L.worry || []); for (let i = 0; i < Math.min(2, list.length); i++) { const j = Math.floor(R() * list.length); const t = list.splice(j, 1)[0]; if (t) out.push(fill(t, vars)); }
    return out; }

  // ================================================================ their day: duties and what's expected
  const placeOf = id => (id === 'party' ? G.places[G.partyPlace?.()] : G.places[id]) || null; // DUTIES: 'party' is tonight's party
  function realPlace(pl) { return pl === 'party' ? G.partyPlace?.() : pl; }
  const dutyPlaces = d => [d.place, ...(d.places || [])]; // DUTIES: a duty kept in more than one room (the atelier and its fitting room)
  const nearDuty = (m, d) => dutyPlaces(d).some(pl => near(m, pl));
  const atDuty = (p, d) => nearDuty(p, d) && (!p.goal || /^(kin|visit)$/.test(p.goal.place) || dutyPlaces(d).map(realPlace).includes(p.goal.place)) && p.mind?.why?.kind !== 'sick' && !(d.must && !p.playing && G.wants?.sick?.(p) && !dutyPlaces(d).map(realPlace).includes(p.goal?.place));
  function near(m, pl) { if (!m?.scene) return false; if (pl === 'home') return G.atHome(m); const P0 = placeOf(pl); if (!P0 || P0.scene !== m.scene) return false; const sc = G.scene(m.scene); if (!sc?.outdoor) return true;
    for (const s of P0.spots || []) { const t = Array.isArray(s) ? s : sc.spots?.[s]; if (t && Math.hypot(t[0] - m.x / TS, t[1] - m.y / TS) < 12) return true; } return false; }
  const offNight = d => !!(d.notOnNights && G.nights?.clash?.(d.at, d.until)); // DUTIES: a day the calendar's set piece takes those hours (no committee on the polo afternoon)
  const dutiesToday = (pid = me()?.id) => (lifeOf(pid)?.duties || []).filter(d => (!d.days || d.days.includes(clock.weekday())) && d.me !== false && !offNight(d));
  const dKey = (pid, d) => `${pid}:${d.id}:${day()}`;
  function dutyTick(dt) {
    const m = me(); if (!m) return; const h = clock.hour(), since = S().since[m.id] ?? clock.time;
    for (const d of dutiesToday()) { const k = dKey(m.id, d), st = (S().duty[k] ||= { min: 0 });
      if (st.end) continue;
      // a word beforehand, in their voice (once, and only if nothing else is going on)
      if (!st.nudged && d.nudge && clock.time - (S().said['nudge:' + m.id] ?? -1e9) > (D.pace?.nudgeGap ?? 180) && h >= d.at - (d.lead ?? .75) && h < d.at + .25 && !nearDuty(m, d) && clock.time - since > 2 && (G.calm?.free?.('chatter') ?? true) && !G.ui.blocking()) { st.nudged = 1; S().said['nudge:' + m.id] = clock.time; G.calm?.did?.('chatter', 5000); G.ui.inner(fill(pick([].concat(d.nudge)), { name: m.short })); }
      if (h >= d.at && h < d.until && nearDuty(m, d)) st.min += dt;
      if (h >= d.until || (d.until > 24 && h < d.until - 24 && h > 6)) { st.end = 1;
        const need = (d.until - d.at) * 60 * (d.need ?? .5), began = since <= clock.at(clock.day(), d.at) + 10;
        if (d.payRange && st.min >= need && !G.state.cheats?.money) { const [lo, hi] = d.payRange, p0 = Math.round((lo + Math.random() * (hi - lo)) / 10) * 10; m.money = Math.max(0, m.money + p0); st.paid = p0; G.ui.toast(fill(d.toast || W.done || '{what}: done', { what: d.t }), p0 >= 0 ? fill(W.paid || '{money} earned.', { money: G.price?.(p0) ?? p0 }) : fill(W.lost || '{money} lost.', { money: G.price?.(-p0) ?? -p0 }), { pri: 0 }); }
        if (st.min >= need) { if (d.pay && !G.state.cheats?.money) { let pay = d.pay; const L = lifeOf(); if (L?.money?.debt && S().debt[m.id] > 0 && L.money.debt.from === d.id) { const share = Math.min(S().debt[m.id], Math.round(pay * (L.money.debt.share ?? .5))); S().debt[m.id] -= share; pay -= share; st.share = share; } m.money += pay; st.paid = pay; }
          if (d.pay || d.toast) G.ui.toast(fill(d.toast || W.done || '{what}: done', { what: d.t }), d.pay ? fill(W.paid || '{money} earned.', { money: G.price?.(st.paid ?? d.pay) ?? d.pay }) + (st.share ? ' ' + fill(W.toDebt || '{share} of it toward what you owe.', { share: G.price?.(st.share) ?? st.share }) : '') : '', { pri: 0 });
          if (d.with && P(d.with)) G.social.bump(d.with, m.id, d.f ?? 1); if (d.must) G.arcs?.repAdd?.({ reliable: .5 }, { unseen: true });
          note('duty_done', { duty: d.t, diary: d.done ? fill(pick([].concat(d.done)), { name: m.short }) : '' }); }
        else if (began && d.must) { const w = (S().warn[m.id + ':' + d.id] = (S().warn[m.id + ':' + d.id] || 0) + 1), Mi = d.miss || {};
          if (Mi.from?.startsWith?.('away:')) { const k = Mi.from.slice(5), A = world.kin?.away?.[k], texts = [].concat(Mi.text || []); if (A) setTimeout(() => G.notes.deliver(m.id, { from: null, away: k, kind: 'note', mood: 'cool', text: signOff(fill(texts[Math.min(w - 1, texts.length - 1)] || '', { name: m.short }), A.sign || A.short || A.name) }), 1200); } /* signed once: "J.E." is his signature */ // DUTIES: a boss who isn't a person here (a name on a note)
          else if (Mi.from && P(Mi.from) && P(Mi.from) !== m) { const texts = [].concat(Mi.text || []); G.social.bump(Mi.from, m.id, Mi.f ?? -4); setTimeout(() => G.notes.deliver(m.id, { from: Mi.from, kind: 'note', mood: 'cool', text: signOff(fill(texts[Math.min(w - 1, texts.length - 1)] || '', { name: m.short }), P(Mi.from).short) }), 1200); }
          if (Mi.money && !G.state.cheats?.money) m.money = Math.max(0, m.money - Mi.money);
          G.arcs?.repAdd?.({ reliable: -2 }, { unseen: true }); note('duty_missed', { duty: d.t, who: Mi.from || null, diary: d.missed ? fill(pick([].concat(d.missed)), { name: m.short }) : '' }); } } }
  }
  G.on('now', x => { try { const m = me(); if (!m) return; const h = clock.hour();
    for (const d of dutiesToday()) { const st = S().duty[dKey(m.id, d)]; if (st?.end || h < d.at - (d.show ?? 1.25) || h >= d.until) continue; const pl = placeOf(d.place), here = nearDuty(m, d);
      if (here && h < d.at) x.add(34, { k: 'duty' + d.id, t: d.t, s: `${hh(d.at)} · ${W.here || 'you\'re here'}` }); // DUTIES: already where it will be
      else if (!here) x.add(h >= d.at - .5 ? (d.must ? 74 : 50) : 38, { k: 'duty' + d.id, cls: d.must ? 'need' : '', t: d.t, s: `${d.place === 'home' ? (W.home || 'home') : pl?.name || ''} · ${hh(d.at)}${h >= d.at ? ' · ' + (W.late || 'you\'re late') : ''}`, a: W.go || 'Go', f: () => (d.place === 'home' ? G.goTo(m.def.home?.scene) : pl && G.goTo(pl.scene, pl.id)) });
      else if (h >= d.at) x.add(30, { k: 'duty' + d.id, t: d.t, s: fill(W.until || 'until {time}', { time: hh(d.until) }), a: W.stay || 'Stay to the end', f: () => G.calmScreen?.start?.({ k: 'duty', t: d.t, to: clock.at(clock.day(), d.until % 24) + (d.until >= 24 ? 1440 : 0) }) }); } } catch (e) { console.warn('own now', e); } }, { name: 'own' });

  // ================================================================ DUTIES: everyone's day, not only the one you play
  // The same duties (people[id].duties) shape the days of the people you don't play. Their routine (data) takes them there;
  // here a duty may be skipped now and then (`skip`: the chance a day, `instead`: [place, act] instead), begun late (`late`:
  // { odds, mins, do: [place, act] }: still at home dressing), is described while they're at it (`doing`: "At the law office",
  // read as "At the law office until 6pm" on the Now card, the People panel and Who's this; `skipped`, `lateText` when they
  // aren't), drawn (`look`, set on their goal: engine/sim/people.js draws it), talked about (`say`: before, during, after,
  // missed, forYou, arrive; {time} {until} {place} {name}) and, missed (a plan with you, a big night, a skipped morning), noticed
  // a little by whoever expects them (`miss.from` cools by `npcF`, default 1). Plans and the calendar's nights take them first
  // (the decide claims); the miss is the consequence. `npc: false`: a duty only for when you play them; `me: false`: only theirs.
  const WD = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
  const DUTY = {}; for (const [id, L] of Object.entries(D.people || {})) { const ds = (L.duties || []).filter(d => d.npc !== false); if (ds.length) DUTY[id] = ds; }
  const endOf = d => d.ends ?? d.until;
  const roll = (pid, d, k, dd = day()) => (strHash(pid + ':' + d.id + ':' + k + ':' + dd) % 1000) / 1000;
  const skips = (pid, d, dd) => !!(d.skip && d.instead) && roll(pid, d, 's', dd) < d.skip;
  const runsLate = (pid, d, dd) => !!d.late && roll(pid, d, 'l', dd) < (d.late.odds ?? .5);
  // the duty someone is in the middle of (today's, or last night's that runs on past midnight: `ends` > 24)
  function activeDuty(pid, h = clock.hour()) { const L = DUTY[pid]; if (!L) return null; const wd = clock.weekday(), yd = WD[(WD.indexOf(wd) + 6) % 7];
    for (const d of L) { const e = endOf(d); if (offNight(d)) continue; if ((!d.days || d.days.includes(wd)) && h >= d.at && h < Math.min(e, 24)) return { d, dd: day() }; if (e > 24 && (!d.days || d.days.includes(yd)) && h < e - 24) return { d, dd: day() - 1 }; }
    return null; }
  // the habit of the hour, as the duty shapes it: a skipped morning, a late start (G.routineNow, through the 'routine' filter)
  G.on('routine', (r, p) => { try {
    if (!p || p.playing || p.extra || !DUTY[p.id] || !r) return; const h = clock.hour(), a = activeDuty(p.id, h); if (!a) return; const d = a.d;
    if (!dutyPlaces(d).includes(r.place)) return; // the routine isn't taking them there: nothing to skip
    if (skips(p.id, d, a.dd)) return { place: d.instead[0], act: d.instead[1] || 'sit' };
    if (runsLate(p.id, d, a.dd) && h < d.at + (d.late.mins ?? 45) / 60) return { place: d.late.do?.[0] || 'home', act: d.late.do?.[1] || 'dress' };
  } catch (e) { console.warn('own routine', e); } }, { name: 'own:duties' });
  const mustNow = p => { const a = p && !p.playing && activeDuty(p.id); return !!(a && a.d.must && !skips(p.id, a.d, a.dd)); }; // needs.js: a duty someone expects of them pulls harder than a swim
  const dv = (d, p) => ({ time: hh(d.at), until: hh(endOf(d) % 24), place: placeOf(d.place)?.name || '', name: p?.short || '' });
  // what they're doing, in the duty's words (the Now card, People, Who's this: G.wants.wants asks first)
  function doingOf(p) {
    if (!p || p.playing || p.extra || !DUTY[p.id] || p.mind?.why?.kind === 'sick') return null; const a = activeDuty(p.id); if (!a) return null; const d = a.d, v = dv(d, p);
    if (d.must && G.wants?.sick?.(p) && !atDuty(p, d)) return fill(W.sick || 'Off sick: {what} will keep.', { ...v, what: d.t });
    if (atDuty(p, d)) { const D0 = d.doing && typeof d.doing === 'object' && !Array.isArray(d.doing) ? (d.doing[dutyPlaces(d).includes(p.goal?.place) ? p.goal.place : dutyPlaces(d).find(pl => near(p, pl))] || d.doing._) : d.doing, L = [].concat(D0 || d.t), t = L[(Math.floor(clock.hour() * 2) + strHash(p.id)) % L.length]; return fill(W.doing || '{what} until {until}', { ...v, what: fill(t, v) }); }
    if (skips(p.id, d, a.dd) && d.skipped) return fill(pick([].concat(d.skipped), rng(strHash(p.id + d.id + a.dd) || 1)), v);
    if (runsLate(p.id, d, a.dd) && d.lateText && clock.hour() < d.at + (d.late.mins ?? 45) / 60 + .5) return fill([].concat(d.lateText)[0], v);
    if (!p.scene && p.goal && dutyPlaces(d).map(realPlace).includes(p.goal.place)) return fill(W.onWay || 'On the way: {place}', v);
    return null; }
  // how the day went, for each of them: kept (there for half of it) or missed (and why)
  const NS = () => (S().npc ||= {});
  function credit(p, d, t0, t1) { const st = G.state, save = st.time, d0 = Math.floor(t1 / 1440); let n = 0, plan = null; // a skip: where their day would have had them, in quarter hours (today's duty only)
    try { for (let t = Math.max(t0, d0 * 1440) + 7.5; t < t1; t += 15) { st.time = t; const h = clock.hour(); if (h < d.at || h >= d.until) continue; const r = G.routineNow(p), pl = G.planFor?.(p.id); if (pl) plan = pl.by === p.id ? pl.with : pl.by; else if (dutyPlaces(d).includes(r.place)) n += 15; } } finally { st.time = save; }
    return { n, plan }; }
  let lastN = null;
  function npcTick() {
    const now = clock.time, mins = clamp(now - (lastN ?? now), 0, 900); lastN = now; const h = clock.hour(), wd = clock.weekday(), dd = day(), N = NS(), m = me();
    for (const id in DUTY) { const p = P(id); if (!p || p.playing) continue;
      for (const d of DUTY[id]) { if ((d.days && !d.days.includes(wd)) || h < d.at || offNight(d)) continue; const k = `${id}:${d.id}:${dd}`; let st = N[k];
        if (!st) { const t0 = now - mins, h0 = Math.floor(t0 / 1440) < Math.floor(now / 1440) ? 0 : (t0 % 1440) / 60; if (h >= d.until && (mins <= 25 || h0 >= d.until)) continue; // over before anyone was looking
          st = N[k] = { min: 0, from: Math.round(Math.max(d.at, mins > 25 ? h0 : h) * 100) / 100 }; } // began before anyone was looking (a new game) counts from here; a skip, from where it began
        if (st.end) continue;
        if (mins > 25) { const c = credit(p, d, now - mins, now); st.min += c.n; if (c.plan) st.plan = c.plan; } else if (h < d.until && atDuty(p, d)) st.min += mins;
        if (h < d.until) {
          const pl = G.planFor?.(id); if (pl) st.plan = pl.by === id ? pl.with : pl.by;
          const ins = G.invite?.live?.(id); if (ins?.insist === 'duty' && !G.state.cheats?.comeAlways) { st.plan = ins.by; st.insisted = 1; } // REACH: you made them leave it: missed for you if (/^night:/.test(p.goalKey || '')) st.night = 1;
          // arriving at it, where you can hear: a word, once
          if (!st.hi && d.say?.arrive && m && p.scene === G.here() && atDuty(p, d) && Math.hypot(p.x - m.x, p.y - m.y) < 12 * TS && !G.ui.blocking() && !G.drama.live?.() && (G.calm?.free?.('overheard') ?? true)) { const t = fitLine(d.say.arrive, p); if (t) { st.hi = 1; G.calm?.did?.('overheard', 6000); G.say(p, fill(t, { ...dv(d, p), name: m.short })); } }
          continue; }
        st.end = 1; const need = (d.until - Math.max(d.at, st.from)) * 60 * (d.need ?? .5);
        st.kept = st.min >= need; if (st.kept || !d.must || st.from > d.at + .5) continue;
        st.miss = st.plan ? 'plan' : st.night ? 'night' : skips(id, d, dd) ? 'skip' : G.wants?.sick?.(p) ? 'sick' : 'away';
        const from = d.miss?.from; if (from && P(from) && from !== id) G.social.bump(from, id, -(d.npcF ?? 1));
        if (st.insisted && m && st.plan === m.id && (d.say?.forYou || d.say?.missed) && G.notes) { st.told = 1; G.notes.deliver(m.id, { from: id, kind: G.reach ? 'text' : 'note', phone: G.reach ? true : undefined, mood: 'cool', text: `${fill(pick([].concat(d.say.forYou || d.say.missed)), { ...dv(d, p), name: m.short })}\n— ${p.short}` }); } } } // REACH: and they tell you so
    if (dd !== npcTick.pruned) { npcTick.pruned = dd; for (const k of Object.keys(N)) if (+k.split(':').at(-1) < dd - 8) delete N[k]; } }
  // TALK: someone at a duty with something to say about it says that first (a dilemma or a favour waits for the next talk)
  const dutyFirst = p => { if (!p || p.playing || p.extra || !DUTY[p.id] || G.state.callWith === p.id) return false; const m = me(); if (!m || clock.time - (S().said['dt:' + p.id] ?? -1e9) < (D.pace?.dutyTalk ?? 150)) return false;
    const a = activeDuty(p.id); return !!(a?.d.say?.during && !offNight(a.d) && atDuty(p, a.d) && !skips(p.id, a.d, a.dd)); };
  // LINES: one of a duty's lines that fits the hour (tagged { t, h }, core/util.js) and makes sense here (social.sensible); null if none
  const fitLine = (list, p) => { const a = [].concat(list || []).filter(l => lineHourOk(l, clock.hour()) && (!G.social?.sensible || G.social.sensible(lineText(l), p, { places: false }))); return a.length ? lineText(pick(a)) : null; };
  // what they say about it, when you talk: missed (and for you, if it was your plan), at it, soon, done
  function dutyLine(p, m) {
    const h = clock.hour(), dd = day(), wd = clock.weekday(), N = NS(), fv = (t, d) => { const x = fitLine(t, p); return x ? fill(x, { ...dv(d, p), name: m.short }) : null; };
    const L = (DUTY[p.id] || []).filter(d => (!d.days || d.days.includes(wd)) && d.say && !offNight(d));
    for (const d of L) { const st = N[`${p.id}:${d.id}:${dd}`]; if (st?.miss && !st.told) { const t = st.miss === 'plan' && st.plan === m.id ? d.say.forYou || d.say.missed : d.say.missed; if (t) { st.told = 1; return fv(t, d); } } }
    const a = activeDuty(p.id); if (a?.d.say) { if (atDuty(p, a.d) && a.d.say.during) return fv(a.d.say.during, a.d); if (skips(p.id, a.d, a.dd) && a.d.say.skip) return fv(a.d.say.skip, a.d); }
    for (const d of L) if (h < d.at && d.at - h <= (d.say.lead ?? 3) && d.say.before) return fv(d.say.before, d);
    for (const d of L) { const st = N[`${p.id}:${d.id}:${dd}`]; if (st?.kept && h >= d.until && h - d.until < 3 && d.say.after) return fv(d.say.after, d); }
    return null; }
  G.on('talkMenu', c => { try {
    const m = me(), npc = c.npc; if (!m || !npc || npc.playing || npc.extra || !DUTY[npc.id] || G.state.callWith === npc.id) return;
    if (G.converse && !G.converse.isMain?.(c.choices)) return;
    const k = 'dt:' + npc.id; if (clock.time - (S().said[k] ?? -1e9) < (D.pace?.dutyTalk ?? 150)) return;
    const t = dutyLine(npc, m); if (!t) return; S().said[k] = clock.time; if (G.chill?.tell) G.chill.tell(c, t); else c.lines = [...(c.lines || []), t]; // CHILL: the duty's news always comes through
  } catch (e) { console.warn('own duty talk', e); } }, { priority: 5, name: 'own:duty' });
  // the Now card's line about someone you like says what they're doing ("Harper: Ellery & Pratt" · "At the law office until 6pm")
  G.on('now', x => { try { for (const o of x.out || []) { const r = /^(near|far)(.+)$/.exec(o.k || ''); const t = r && doingOf(P(r[2])); if (t) o.s = t; } } catch (e) { console.warn('own now', e); } }, { name: 'own:doing', priority: -5 });
  // dressed and drawn for it: the duty's look on their goal (decks, a camera's flash, the barre, a desk, the chair)
  G.on('decided', p => { try { if (!p?.goal || p.playing || !DUTY[p.id]) return; const a = activeDuty(p.id, clock.hour() + .5) || activeDuty(p.id);
    if (a?.d.look && dutyPlaces(a.d).map(realPlace).includes(p.goal.place)) p.goal.look = a.d.look; } catch (e) { console.warn('own look', e); } }, { name: 'own:look' });

  // ================================================================ a morning word: what's expected of them today
  function morningTick() { const m = me(), L = lifeOf(); if (!m || !L?.ahead) return; const h = clock.hour(); const k = m.id + ':' + day();
    if (S().said[k] || h < 6 || h > (L.aheadUntil ?? 10) || m.pose === 'sleep' || G.ui.blocking() || clock.time - (S().since[m.id] ?? clock.time) < 3) return;
    if (!(G.calm?.free?.('chatter') ?? true)) return; S().said[k] = 1; G.calm?.did?.('chatter', 5000);
    const wd = clock.weekday(), t = pick([].concat(L.ahead[wd] || L.ahead.any || [])); if (t) G.ui.inner(fill(t, { name: m.short }));
    for (const x of Object.keys(S().said)) if (+x.split(':')[1] < day() - 3) delete S().said[x]; }

  // ================================================================ things that come back later (a secret travelling)
  function queueTick() { const now = clock.time, keep = [];
    for (const q of S().q) { if (q.at > now) { keep.push(q); continue; }
      if (q.k === 'leak') { const s = (lifeOf(q.pid)?.secrets || []).find(x => x.id === q.sid), by = P(q.by), who = P(q.pid); if (s && by && who) { G.social.rumour(fill(pick([].concat(s.rumour)), { name: who.short }), [q.pid], [q.by]); G.social.bump(q.pid, q.by, -6); } } }
    S().q = keep.slice(-12); }

  // ================================================================ the Journal: a tab of their own
  function draw(pane) {
    const m = me(); if (!m) return; const L = lifeOf(), v = he(m);
    const W2 = worries(m.id), todayDuties = dutiesToday(), kinToday = G.kin?.todays?.() || [];
    let html = `<div class="own-diary" style="font-family:var(--body, Georgia, serif)">`;
    if (W2.length) html += `<h3>${esc(fill(W.mind || 'On {her} mind', v))}</h3><p class="sub" style="font-style:italic;line-height:1.55;margin:0 0 10px">${W2.map(esc).join('<br>')}</p>`;
    html += `<p class="sub" style="margin:0 0 10px"><small>${esc(G.money?.(m) ?? '')} ${esc(W.inPurse || 'to spend')}</small></p>`;
    const rows = [...todayDuties.map(d => ({ h: d.at, t: d.t, s: d.place === 'home' ? (W.home || 'home') : placeOf(d.place)?.name || '', st: S().duty[dKey(m.id, d)] })), ...kinToday.map(e => ({ h: e.h, t: e.t, s: e.s }))].sort((a, b) => a.h - b.h);
    if (rows.length || L?.expect?.length) { html += `<h3>${esc(W.expected || 'What\'s expected')}</h3><div class="list">${rows.map(e => `<div class="row"><span><b>${esc(e.t)}</b><br><small>${esc(e.s)}${e.st?.end ? ' · ' + esc(e.st.min >= 1 ? (W.kept || 'kept') : (W.missed || 'missed')) : ''}</small></span><small>${esc(hh(e.h))}</small></div>`).join('')}</div>`;
      if (L?.expect?.length) html += `<p class="sub" style="font-style:italic;margin:6px 0 10px">${esc(fill(pick(L.expect, rng(strHash(m.id + day()) || 1)), { name: m.short }))}</p>`; }
    const today = compose(m.id, day()), pages = (S().diary[m.id] || []).filter(x => x.d !== day()).slice(0, 7);
    const page = (d, text) => `<div class="page" style="margin:8px 0 12px;padding:10px 12px;border-left:2px solid rgba(160,120,70,.35);background:rgba(255,250,240,.35)"><b>${esc(DAYS[((d % 7) + 7) % 7])}</b> <small>${esc(d === day() ? (W.sofar || 'so far') : '')}</small><p style="margin:6px 0 0;font-style:italic;line-height:1.6">${esc(text)}</p></div>`;
    html += `<h3>${esc(W.pages || 'The diary')}</h3>`;
    html += today ? page(day(), today) : `<p class="sub">${esc(fill(W.empty || 'Nothing written yet today.', v))}</p>`;
    for (const x of pages) html += page(x.d, x.text);
    html += '</div>'; pane.innerHTML = html;
  }
  G.on('journal', tabs => [...(tabs || []), { k: 'own', t: fill(W.tab || '{name}\'s diary', { name: me()?.short || '' }), sub: fill(W.sub || 'Only for {name}. A few lines a day.', { name: me()?.short || '' }), draw }], { name: 'own' });

  // memory lines for confiding (merged, never replacing the world's own)
  if (D.memory && world.lines) { world.lines.memory ||= {}; for (const [k, v] of Object.entries(D.memory)) world.lines.memory[k] ||= v; }

  let acc = 0, acc2 = 0, was = null, lastT = null;
  G.on('tick', dt => { const m = me(); if (!m) return;
    if (was !== m.id) { was = m.id; S().since[m.id] = clock.time; lastT = clock.time; }
    acc += dt; acc2 += dt; if (acc < 2) return; acc = 0;
    const mins = clamp(clock.time - (lastT ?? clock.time), 0, 240); lastT = clock.time; // game minutes since the last look
    try { sample(); keepPages(); dutyTick(mins); npcTick(); } catch (e) { console.warn('own', e); }
    if (acc2 < 4) return; acc2 = 0; try { moneyTick(); morningTick(); queueTick(); } catch (e) { console.warn('own', e); } }, { name: 'own' });

  return { note, compose, worries, dutiesToday, lifeOf, draw, doingOf, activeDuty, dutyLine, dutyFirst, mustNow, onDuty: p => { const a = p && !p.playing && activeDuty(p.id); return !!(a && !skips(p.id, a.d, a.dd)); }, duties: id => DUTY[id] || [],
    debug: { npc: () => NS(), npcTick: () => npcTick(), skips: (pid, did, dd = day()) => { const d = (DUTY[pid] || []).find(x => x.id === did); return d ? skips(pid, d, dd) : null; }, late: (pid, did, dd = day()) => { const d = (DUTY[pid] || []).find(x => x.id === did); return d ? runsLate(pid, d, dd) : null; }, rec: (pid = me()?.id) => rec(pid), page: (pid = me()?.id, d = day()) => compose(pid, d), keep: () => { lastDay = day() - 1; keepPages(); }, told: () => S().told, duty: () => S().duty, debt: () => S().debt,
      confide: (npcId, sid) => { const s = (lifeOf()?.secrets || []).find(x => !sid || x.id === sid); if (s && P(npcId)) confide(P(npcId), s); return !!s; },
      ask: (npcId, sid, keep) => { const s = (lifeOf()?.secrets || []).find(x => !sid || x.id === sid); if (s && P(npcId)) asked(P(npcId), s, keep); return !!s; },
      money: () => { for (const k of Object.keys(S().paid)) if (k.startsWith(me().id + ':')) delete S().paid[k]; moneyTick(); }, leak: () => { for (const q of S().q) q.at = 0; queueTick(); } } };
}
