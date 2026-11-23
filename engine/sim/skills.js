// Skills, sandbox-style. Each person has their own (the cast start where their lives put them: world.skills). They
// grow by doing the thing (cooking, mixing, talking, dressing, dancing, a set of tennis, a swim, a sail, a canvas, the
// piano, a page, a pose, the barre, the ledger) along a gentle curve from 0 to 10, with a small toast when one rises.
// Higher skill makes things come out better and adds a few nicer options; nothing is ever locked behind one.
// Saved as state.skills[personId][skillId] = practice (only for people whose skills have moved).
import { clamp, pick, fill, chance, dist, TS } from '../core/util.js';

const T = L => 6 * L + 2.2 * L * L; // practice needed to reach level L (0..10): 8, 21, 38 ... 280

export function makeSkills(G) {
  const { world, state, clock } = G, D = world.skills || { list: [] };
  const LIST = D.list || [], BY = Object.fromEntries(LIST.map(s => [s.id, s]));
  const S = () => (state.skills ||= {});
  const me = () => G.me();
  const startOf = (p, id) => D.start?.[p.id]?.[id] ?? D.roles?.[p.def?.role]?.[id] ?? D.base?.[id] ?? 0;
  const xp = (p, id) => S()[p.id]?.[id] ?? T(startOf(p, id));
  const lvlOf = x => { let L = 0; while (L < 10 && x >= T(L + 1) - 1e-6) L++; return L; };
  const level = (p, id) => (p && BY[id] ? lvlOf(xp(p, id)) : 0);
  const progress = (p, id) => { const x = xp(p, id), L = lvlOf(x); return L >= 10 ? 1 : clamp((x - T(L)) / (T(L + 1) - T(L)), 0, 1); };
  const band = (p, id) => { const s = BY[id], L = level(p, id); return s?.bands?.[Math.min(4, Math.floor(L / 2.2))] || ''; };
  const set = (p, id, L) => { if (!BY[id]) return; (S()[p.id] ||= {})[id] = Math.round((T(clamp(L, 0, 10)) + .01) * 10) / 10; };

  // doing the thing: a little practice; a toast when a level comes
  const recent = {};
  function practise(id, amt = 2, p = me(), quiet) {
    if (!p || !BY[id] || !(amt > 0)) return 0;
    const k = p.id + ':' + id, now = clock.time; // the same thing over and over in a few minutes teaches less
    const fresh = recent[k] == null || now - recent[k] > 20 ? 1 : .45; recent[k] = now;
    const before = level(p, id), x = xp(p, id) + amt * fresh; (S()[p.id] ||= {})[id] = Math.round(x * 10) / 10;
    const after = lvlOf(x);
    if (after > before && p.playing && !quiet) {
      const sk = BY[id]; G.ui.toast(`+ ${sk.n}`, `${sk.n} ${after} · ${band(p, id)}`); G.sound?.ui?.('chime');
      p.mood = clamp((p.mood ?? 60) + 3, 0, 100);
      const L = D.up?.[id]; if (L && chance(.6)) setTimeout(() => G.ui.inner(fill(pick(L), { name: p.short })), 1400);
    }
    return after;
  }
  const lv = id => level(me(), id);

  // ---- helpers ----
  const rest = (mins, fx, line) => G.ui.fade(() => { state.time += mins; fx && fx(me()); }, () => line && G.ui.inner(line));
  const bump0 = (p, k, v) => { p[k] = clamp((p[k] ?? 75) + v, 0, 100); };
  const free = p => !p.playing && !p.extra && !p.hold && !p.follow && p.pose !== 'sleep' && !/work|sleep|lifeguard|shoot|study/.test(p.goal?.act || '');
  const nearby = (r = 150, room) => { const m = me(), sc = G.scene(m.scene), mr = room && sc?.roomOf?.(Math.floor(m.x / TS), Math.floor((m.y - 4) / TS));
    return G.peopleHere().filter(p => p !== m && free(p) && dist(p.x, p.y, m.x, m.y) < r && (!mr || sc.roomOf(Math.floor(p.x / TS), Math.floor((p.y - 4) / TS)) === mr)).sort((a, b) => dist(a.x, a.y, m.x, m.y) - dist(b.x, b.y, m.x, m.y)); };
  // people stop what they're doing and come to watch: round a point, facing it, for a while
  function gather(cx, cy, n, o = {}) {
    const m = me(), sc = G.scene(m.scene); if (!sc) return [];
    const who = nearby(o.r || 170, o.room).slice(0, n), taken = new Set(), tx0 = Math.floor(cx / TS), ty0 = Math.floor((cy - 4) / TS), out = [];
    for (const p of who) {
      let best = null;
      for (let r = 2; r <= 4 && !best; r++) for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283 + p.id.length, x = Math.round(tx0 + Math.cos(a) * r), y = Math.round(ty0 + Math.sin(a) * r * .7);
        if (sc.solid[y]?.[x] !== false || taken.has(x + ',' + y) || (Math.abs(x - Math.floor(m.x / TS)) < 1 && Math.abs(y - Math.floor((m.y - 4) / TS)) < 1)) continue; best = [x, y]; break; }
      if (!best) continue; taken.add(best.join(','));
      const face = Math.abs(best[0] - tx0) > Math.abs(best[1] - ty0) ? (best[0] > tx0 ? 'left' : 'right') : (best[1] > ty0 ? 'up' : 'down');
      p.goal = { scene: m.scene, x: best[0], y: best[1], pose: o.pose || 'stand', face, act: o.act || 'chat', place: p.goal?.place || 'visit' }; p.path = null; p.goalKey = 'watch';
      p.approach = performance.now() + (o.ms || 20000); p.greeted = true; out.push(p);
      setTimeout(() => { if (p.goalKey === 'watch' && !p.moving) p.face = face; }, 2500);
    }
    return out;
  }

  // ---- what doing a thing teaches, from the thing and the words on the choice ----
  const RULES = [
    [/pose|photograph me|backdrop|camera|your angles|strike a/i, 'modelling', 2], [/swim/i, 'swimming', 3], [/barre|plié|stretch/i, 'fitness', 2],
    [/dance|waltz/i, 'dancing', 2], [/martini|cocktail|shaker/i, 'mixology', 1.5], [/seam|singer|sew|needlepoint/i, 'style', 1.5], [/sketch|paint|canvas/i, 'painting', 2],
    [/sail/i, 'sailing', 1], [/racquet|serve|tennis/i, 'tennis', 1], [/accounts|ledger|figures|invoice|books\b/i, 'business', 2], [/poem|typewriter|thank-you note|a line from/i, 'writing', 1.5],
    [/piano|tune|scales/i, 'piano', 2], [/makeup|lipstick|perfume|blow-dry/i, 'style', 1], [/dress for|try on|borrow a dress|borrow something/i, 'style', 1],
  ];
  function teaches(o, t) {
    const u = o.use, k = o.t;
    if (k === 'piano') return /tune|play|scales/i.test(t) ? ['piano', /everyone/i.test(t) ? 3 : 2.5] : null;
    if (u === 'paint') return ['painting', /sketch/i.test(t) ? 1.5 : 3];
    if (u === 'write') return /write for|piece/i.test(t) ? ['writing', 3] : null;
    if (u === 'train') return ['fitness', 3];
    if (u === 'drink' && /martini/i.test(t)) return ['mixology', 2.5];
    if ((u === 'cook' || u === 'snack') && /egg|sandwich/i.test(t)) return ['cooking', 1];
    if (u === 'closet') return ['style', 1.5];
    if (u === 'vanity' && /makeup/i.test(t)) return ['style', 2];
    if (u === 'mirror' && /smile|angles/i.test(t)) return ['modelling', 1.5];
    if (u === 'music' && /dance/i.test(t)) return ['dancing', 2];
    for (const [re, id, n] of RULES) if (re.test(t)) return [id, n];
    return null;
  }

  // ---- the nicer options a skill brings (each one is something you could always try; skill makes it go better) ----
  function extras(o) {
    const m = me(), out = [], here = nearby(140, true), day = () => { const h = clock.hour(); return h >= 6 && h < 19.5; };
    if (o.t === 'piano') {
      out.push({ t: 'Practise scales for half an hour', f: () => rest(30, p => bump0(p, 'mood', 2), lv('piano') < 4 ? 'Up and down, up and down. Your left hand lags. It will catch up.' : 'Scales, then arpeggios, then something that is almost a piece.'), sk: ['piano', 4] });
      if (lv('piano') >= 4 && here.length) out.push({ t: 'Improvise something of your own', f: () => improvise(o), sk: ['piano', 4] });
    }
    if (o.use === 'paint') out.push({ t: 'Finish a canvas', f: () => canvas(o), sk: ['painting', 6] });
    if (o.use === 'write' || o.t === 'typewriter') {
      out.push({ t: 'Write a piece for the paper', f: () => piece(), sk: ['writing', 5] });
      if (o.t === 'desk') out.push({ t: 'Go over the figures', f: () => figures(), sk: ['business', 4] });
    }
    if (o.use === 'drink' && !G.venueHere?.()) {
      if (lv('mixology') >= 5) out.push({ t: `Mix your signature: ${sigName()}`, f: () => signature(), sk: ['mixology', 3] });
      if (here.length) out.push({ t: here.length === 1 ? `Mix something for ${here[0].short}` : 'Mix a round for everyone here', f: () => round(here), sk: ['mixology', 4] });
    }
    if (o.use === 'mirror' && lv('modelling') >= 4) out.push({ t: 'Practise your angles', f: () => { bump0(m, 'polish', 4 + lv('modelling') * .5); state.time += 10; G.ui.inner(pick(['Chin down, eyes up, the shoulder forward. There she is.', 'Three-quarter, the good side, a breath before the smile.'])); }, sk: ['modelling', 2] });
    if (o.t === 'tennis_court') {
      const partner = nearby(9 * TS).find(p => p.pose !== 'swim'); out.push({ t: 'Practise your serve', f: () => day() ? serve() : G.ui.inner('Too dark to see the ball.'), sk: ['tennis', 3] });
      if (partner) out.push({ t: `Play a set with ${partner.short}`, f: () => day() ? set6(partner) : G.ui.inner('Too dark to see the ball.'), sk: ['tennis', 6] });
    }
    if (o.t === 'yacht') {
      const crew = Object.values(G.people).find(p => p.follow === m.id) || nearby(8 * TS)[0];
      out.push({ t: 'Take her out on the bay', f: () => day() ? sail(null) : G.ui.inner('Not in the dark. Not without lights. Not tonight.'), sk: ['sailing', 7] });
      if (crew) out.push({ t: `Take ${crew.short} out sailing`, f: () => day() ? sail(crew) : G.ui.inner('Not in the dark. Not tonight.'), sk: ['sailing', 7] });
    }
    return out.map(x => ({ t: x.t, f: () => { x.f(); if (x.sk) practise(x.sk[0], x.sk[1]); } }));
  }
  const sigName = () => fill(D.signature?.n || 'The {short}', { short: me().short, name: me().name });

  // the piano: everyone comes to listen; the better you play, the more they stay
  function improvise(o) {
    const m = me(), L = lv('piano'), n = Math.min(6, 1 + Math.floor(L / 2)), who = gather(o.x, o.y + 18, n, { ms: 26000, room: true });
    m.pose = 'stand'; state.time += 25; bump0(m, 'mood', 10);
    G.moment(o.x, o.y, 6500, 1.6);
    G.ui.inner(L >= 8 ? 'Something nobody has heard before, because you made it up just now. The room goes completely still.' : L >= 6 ? 'You play something of your own. One by one the conversations stop.' : 'You find a melody and follow it. Somebody hums along.');
    setTimeout(() => { for (const p of who) { G.social.bump(p.id, m.id, 2 + L * .5); G.emote(p, chance(.5) ? 'note' : 'heart', 2600); p.mood = clamp((p.mood ?? 60) + 4 + L, 0, 100); } const a = who[0]; if (a) G.say(a, pick(L >= 7 ? ['Where did that come from?', 'Play it again. Please.', 'I didn\'t know you could do that.'] : ['That was lovely.', 'Again!']));
      if (L >= 7 && who.length >= 3) G.social.rumour(`${m.short} played the piano at ${G.placeName()} and the whole room stopped to listen`, [m.id], who.map(p => p.id)); G.host?.noteMoment?.('piano', L); }, 4200);
  }
  // a canvas: keep it, give it away, or send it to the gallery (a better painter sells more, and for more)
  function canvas(o) {
    const m = me(), L = lv('painting'), subj = pick(D.subjects || ['the harbour at dusk', 'the dunes in the wind', 'a girl on a lawn in white', 'the light on the bay', 'hydrangeas in a jug', 'the lighthouse in fog']);
    rest(120, p => { bump0(p, 'mood', 10); bump0(p, 'energy', -6); }, null);
    setTimeout(() => {
      const item = { id: 'painting', name: `A canvas of ${subj}`, kind: 'gift', desc: `Your own painting of ${subj}.`, romantic: true, q: L };
      G.ui.choose('A canvas', L >= 7 ? `${cap(subj)}. It is good. You know it is good, which almost never happens.` : L >= 4 ? `${cap(subj)}. Better than the last one. The light is right.` : `${cap(subj)}. The proportions are a little wrong. You love it anyway.`, [
        { t: 'Keep it (a gift for someone, one day)', f: () => { if (G.bag().filter(i => i.id === 'painting').length >= 3) return G.ui.inner('Three canvases already. Your bag is not a gallery.'); G.bag().push(item); G.ui.toast('In your bag', item.name); } },
        { t: 'Send it to the Vanderhalte Gallery', f: () => consign(item, L) }]);
    }, 1800);
  }
  function consign(item, L) {
    const from = G.people[D.sales?.painting?.from] ? D.sales.painting.from : null, price = Math.round(28 * Math.pow(Math.max(1, L), 1.5) / 10) * 10, sells = L >= 3 && chance(clamp(.4 + L * .06, 0, .95));
    const due = clock.time + 600 + Math.random() * 900, sign = from ? `\n— ${G.people[from].short}` : '\n— The Vanderhalte Gallery';
    const text = sells ? `We sold your canvas (${item.name.replace(/^A canvas of /, '')}) this afternoon. ${L >= 7 ? 'The buyer asked if there are more.' : 'A couple from the city.'} ${G.price(price)} is enclosed.${sign}` : `Thank you for the canvas. It isn't quite for us yet, but keep painting. We've sent it back to you.${sign}`;
    state.outbox ||= []; state.outbox.push({ due, to: me().id, n: { from, anon: !from, kind: 'note', mood: 'warm', text, pay: sells ? price : 0, back: sells ? null : item } });
    G.ui.toast('Sent to the gallery', 'A boy on a bicycle takes it, wrapped in brown paper.');
  }
  function piece() {
    const L = lv('writing'); rest(90, p => bump0(p, 'mood', 6), L >= 6 ? 'It comes out whole, the way it almost never does.' : 'Three pages. Two of them are good.');
    if (L >= 4 && chance(clamp(.25 + L * .06, 0, .9)) && (state.flags.piece_day || -1) !== clock.dayIndex()) { state.flags.piece_day = clock.dayIndex(); const fee = 30 * L;
      state.outbox ||= []; state.outbox.push({ due: clock.at(clock.day() + 1, 9.5), to: me().id, n: { from: null, anon: true, kind: 'note', mood: 'warm', text: `We're running your piece on Friday. ${L >= 8 ? 'The editor read it twice.' : 'A few cuts.'} A cheque for ${G.price(fee)} is enclosed.\n— The East Hampton Star`, pay: fee } }); }
  }
  function figures() {
    const L = lv('business'); rest(45, p => bump0(p, 'mood', -1), null);
    setTimeout(() => { if (L >= 5 && (state.flags.figures_day || -1) !== clock.dayIndex()) { state.flags.figures_day = clock.dayIndex(); const n = 40 * L; me().money += n; G.ui.inner(`A double charge on the account, three months running. You call; they apologise. ${G.price(n)} back.`); }
      else G.ui.inner(L >= 3 ? 'Columns, totals, a margin that could be better. You can see where.' : 'The numbers swim. You add the same column three times and get three answers.'); }, 1400);
  }
  function signature() {
    const m = me(), sig = sigName(); G.drinkThis?.({ name: sig, strength: 16 }); bump0(m, 'mood', 8);
    setTimeout(() => G.ui.inner(fill(pick(D.signature?.say || ['The {sig}.']), { sig })), 300);
  }
  function round(here) {
    const m = me(), L = lv('mixology'); state.time += 15;
    for (const p of here) { p.drunk = clamp((p.drunk || 0) + 12, 0, 100); p.peak = Math.max(p.peak || 0, p.drunk); G.social.bump(p.id, m.id, 1 + L * .4); G.emote(p, L >= 5 ? 'heart' : 'note', 2000); }
    G.drinkThis?.({ name: 'a drink of your own making', strength: 10 });
    const a = here[0]; setTimeout(() => a && G.say(a, pick(L >= 6 ? ['What IS this? I need another.', 'You should open a bar.', 'Dangerous. Delicious.'] : L >= 3 ? ['Mm. Strong.', 'Cheers, darling.'] : ['Is it meant to taste like that?', 'Strong. Very strong.'])), 900);
    G.host?.noteDrinks?.(L);
  }
  // tennis: a serve, a set (the better player usually wins; the set is closer the closer you are)
  function serve() { const L = lv('tennis'); rest(30, p => { bump0(p, 'energy', -6); bump0(p, 'mood', 4); }, L >= 6 ? 'Ace, ace, a let, ace. The ball boy, if there were one, would be impressed.' : L >= 3 ? 'Half of them in, and the half that go in have something on them.' : 'Mostly the net. Once, gloriously, the fence.'); practise('fitness', 1); }
  function set6(p) {
    const m = me(), L = lv('tennis'), pL = level(p, 'tennis'), win = chance(clamp(.5 + (L - pL) * .08, .08, .92)), close = Math.abs(L - pL) < 3;
    const score = win ? (close ? pick(['7–5', '6–4', '7–6']) : pick(['6–1', '6–2'])) : (close ? pick(['5–7', '4–6', '6–7']) : pick(['1–6', '2–6']));
    G.ui.fade(() => { state.time += 60; bump0(m, 'energy', -14); bump0(m, 'mood', win ? 10 : 5); G.social.bump(p.id, m.id, win ? 3 : 4); p.mood = clamp((p.mood ?? 60) + (win ? 0 : 6), 0, 100); practise('tennis', 2, p, true); practise('fitness', 1.5); },
      () => { G.say(p, win ? pick(['Again. Tomorrow. I want a rematch.', 'Where did that serve come from?', 'Fine. You win. Drinks are on me.']) : pick(['Better luck next time, darling.', 'You\'re getting better. Honestly.', 'Same time tomorrow?'])); G.ui.inner(win ? `You take it ${score}. ${L >= 7 ? 'You barely broke a sweat.' : 'Your arm will hurt tomorrow. Worth it.'}` : `${p.short} takes it ${score.split('–').reverse().join('–')}. ${close ? 'It was close. It was so close.' : 'You were never in it.'}`); });
  }
  function sail(crew) {
    const m = me(), L = lv('sailing');
    G.ui.fade(() => { state.time += 120; bump0(m, 'mood', 12); bump0(m, 'energy', -10); m.wet = L < 3 || chance(.3); G.freshen?.(m, -8); if (crew) { G.social.bump(crew.id, m.id, 6 + L * .4, crew.def && G.social.rel(crew.id, m.id).r >= 15 ? 3 : 0); practise('sailing', 2, crew, true); } practise('fitness', 1); },
      () => G.ui.inner(L >= 8 ? `Up the bay on one long reach, the rail in the water${crew ? `, ${crew.short} laughing at the spray` : ''}. You bring her back to the mooring without a bump.` : L >= 4 ? `A good two hours. You only miss the mooring once${crew ? `, and ${crew.short} pretends not to notice` : ''}.` : `Most of it spent untangling a rope you can't name${crew ? `, ${crew.short} helpfully pointing` : ''}. Still: the water, the light.`));
  }

  // ---- every menu of a thing: the choices that teach, and the nicer ones a skill brings ----
  function menu(o, items) {
    const out = (items || []).map(it => { const k = teaches(o, it.t || ''); return k ? { ...it, f: () => { it.f(); practise(k[0], k[1]); if (k[0] === 'style' && o.use === 'vanity') bump0(me(), 'polish', lv('style') * 1.5); } } : it; });
    return out.concat(extras(o));
  }

  // ---- talking: charm makes people warm to you faster; talking is how charm grows ----
  const TALK = { 'Chat': 1.2, 'Ask about their life': 1, 'Compliment them': 1.4, 'Flirt': 1.4, 'Buy them a drink': .8, 'Our ': 1.2, 'Ask them to dance': 0 };
  function talkChoice(npc, c) {
    const key = Object.keys(TALK).find(k => c.t === k || (k.endsWith(' ') && c.t.startsWith(k))); if (key == null || !npc || npc.playing) return c;
    return { ...c, f: () => {
      const m = me(), R = G.social.rel(npc.id, m.id), f0 = R.f, r0 = R.r; c.f();
      setTimeout(() => { const L = lv('charm'), df = R.f - f0, dr = R.r - r0;
        if (df > 0) R.f = clamp(R.f + df * L * .06, -100, 100); if (dr > 0) R.r = clamp(R.r + dr * L * .04, 0, 100); }, key === 'Ask them to dance' ? 2400 : 30);
      if (key === 'Ask them to dance') { practise('dancing', 2.5); practise('charm', .6); } else practise('charm', TALK[key] * ((npc._skTalk || -1e9) < clock.time - 30 ? 1 : .3));
      npc._skTalk = clock.time;
    } };
  }

  // ---- dancing on any dance floor: press E (there's nothing else to use) ----
  let danceT = 0;
  function dance() {
    const m = me(), L = lv('dancing'); if (!m || m.pose === 'dance') return;
    m.pose = 'dance'; m.sitting = false; danceT = performance.now() + 9000; G.ui.inner(L >= 8 ? pick(['The floor opens up around you.', 'You and the music, and nobody else.']) : L >= 4 ? pick(['You find the beat and stay on it.', 'Hips, hands, hair. Yes.']) : pick(['You dance like nobody is watching. Somebody is.', 'Mostly on the beat. Mostly.']));
    practise('dancing', 2.5); bump0(m, 'mood', 6); bump0(m, 'energy', -3);
    if (L >= 5 && !G.drama.live?.()) { const who = gather(m.x, m.y, Math.min(5, L - 3), { pose: 'dance', act: 'dance', ms: 16000, r: 190 }); // a little crowd
      setTimeout(() => { for (const p of who) { G.emote(p, chance(.5) ? 'heart' : 'note', 2200); G.social.bump(p.id, m.id, 1 + L * .2); } if (who[0]) G.say(who[0], pick(L >= 8 ? ['Look at {name} go.', 'Nobody dances like that. Nobody.', 'I\'m not even going to try.'] : ['Okay, {name}!', 'Where did you learn that?']).replace('{name}', m.short));
        if (L >= 8 && who.length >= 3) G.social.rumour(`${m.short} danced at ${G.placeName()} until the floor cleared to watch`, [m.id], who.map(p => p.id)); G.host?.noteMoment?.('dance', L); }, 2200); }
  }
  G.danceNow = dance;

  // ---- the passing hours: swimming and dancing teach as you do them; fitness spares your energy ----
  let last = state.time, payT = 0;
  function tick() {
    const m = me(), dm = state.time - last; last = state.time; if (!m || dm <= 0 || dm > 6) return;
    if (m.pose === 'swim' && m.moving) { practise('swimming', dm * .14, m, false); practise('fitness', dm * .04, m, true); }
    if (m.pose === 'dance') practise('dancing', dm * .12);
    if (danceT && performance.now() > danceT) { danceT = 0; if (m.pose === 'dance') m.pose = 'stand'; }
    if (!state.cheats.needs) m.energy = clamp(m.energy + 4.5 * dm / 60 * lv('fitness') * .03, 0, 100);
    if ((payT += dm) > 5) { payT = 0; for (const n of (state.notes?.[m.id] || []).slice(0, 6)) if (n.pay && !n.paid && n.at <= clock.time) { n.paid = 1; m.money += n.pay; G.ui.toast('Enclosed', G.price(n.pay)); } // what a note encloses
      for (const n of (state.notes?.[m.id] || []).slice(0, 6)) if (n.back && !n.backed && n.at <= clock.time) { n.backed = 1; if (G.bag().length < 24) G.bag().push(n.back); } }
  }

  return { list: LIST, by: BY, level, xp, progress, band, set, practise, menu, talkChoice, dance, tick, gather, startOf, T };
}
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
