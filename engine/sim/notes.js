// Notes, invitations and the telephone. You write a note (somebody always carries it: a waiter, a housekeeper, a boy on a
// bicycle), and replies come back in each person's own voice, after a while, the way notes do. With REACH (sim/reach.js) you
// carry a phone: calling works anywhere (`call` rings them on it), and the notes you get can be answered (reach.replies);
// without it, a call needs a telephone indoors.
import { pick, fill, clamp, chance } from '../core/util.js';

export function makeNotes(G) {
  const { world, state, clock } = G, L = world.lines.notes || {};
  state.notes ||= {}; state.outbox ||= []; state.noteId ||= 0;
  const S = () => G.social, me = () => G.me();
  const box = (id = me()?.id) => (state.notes[id] ||= []);
  const visible = () => box().filter(n => n.at <= clock.time);
  const unread = () => visible().filter(n => !n.read).length;
  const vars = npc => ({ name: me().short, me: npc.short, place: G.placeName() });
  const sign = (npc, text) => `${text}\n— ${npc.short}`;

  // TALK: one signature. A note that signs itself ("— G.H.", "Yours, Charlie") keeps its own, not a second one added after it
  const SIGNED = /(?:—\s*[A-Z][\w.' ]{0,20}|\b(?:Yours|Love|Always|Ever yours),?\s+[A-Z][\w.' ]{0,20})\s*$/;
  const oneSign = t => { if (typeof t !== 'string') return t; const m = /\n— [^\n]+$/.exec(t); if (!m) return t; const body = t.slice(0, m.index); return body.trim() && SIGNED.test(body) ? body : t; };
  function deliver(to, n) {
    if (n?.text) n = { ...n, text: oneSign(n.text) };
    const note = { id: ++state.noteId, read: false, at: clock.time, ...n };
    // MONEY: what a note says it encloses (`pay`) reaches the recipient's purse the moment it arrives, so the note and the balance always agree
    // (whoever you're playing, whatever's in the box, saved or not). Cheats only change what you SPEND, never what comes in.
    if (note.pay > 0 && !note.paid && note.at <= clock.time && G.people[to]) { G.people[to].money = (G.people[to].money || 0) + note.pay; note.paid = 1; if (to === me()?.id) G.ui.toast?.('Enclosed', G.price(note.pay)); }
    box(to).unshift(note); if (box(to).length > 40) box(to).pop();
    if (to === me()?.id) G.ui.noteArrived?.(note);
    return note;
  }
  const later = (mins, to, n) => state.outbox.push({ due: clock.time + Math.round(mins), to, n });
  // when someone will get round to answering: soon if they like you and are free, in the morning if asleep
  function replyDelay(npc) {
    const act = G.routineNow(npc).act, R = S().rel(npc.id, me().id);
    if (act === 'sleep') { const h = clock.hour(); return (h < 9 ? 9 - h : 24 - h + 9) * 60 + Math.random() * 60; }
    return clamp(70 - R.f * .5, 12, 120) * (.6 + Math.random() * .8) + (/work|train|shoot|study/.test(act) ? 60 : 0);
  }

  // ---- writing to someone ----
  // what you can write to this person right now, given how things stand between you
  function kinds(npc) {
    const R = S().rel(npc.id, me().id), Rm = S().rel(me().id, npc.id), out = [{ k: 'hello', t: 'Just to say hello' }];
    if (hereAsPlace()) out.push({ k: 'find', t: `Come and find me at ${G.places[hereAsPlace()].name}` });
    out.push({ k: 'invite', t: 'An invitation…' });
    if (R.r >= 20 || Rm.r >= 25 || R.dating) out.push({ k: 'love', t: 'I can\'t stop thinking about you' });
    if (state.rumours.some(r => r.knows.includes(me().id) && !r.knows.includes(npc.id) && !r.about.includes(npc.id))) out.push({ k: 'gossip', t: 'Pass on what you heard' });
    if (R.f < 0) out.push({ k: 'sorry', t: 'I\'m sorry' });
    out.push({ k: 'cold', t: 'A cold little note' });
    return out;
  }
  // the named place you're at, if any (so "come and find me" points somewhere real)
  function hereAsPlace() {
    const m = me(); if (!m?.scene) return null;
    let best = null, bd = 13;
    for (const pl of world.places) { if (pl.scene !== m.scene) continue; const s = pl.spots?.[0]; if (!Array.isArray(s)) { if (!G.scene(m.scene)?.outdoor) return pl.id; continue; } const d = Math.hypot(s[0] - m.x / 16, s[1] - m.y / 16); if (d < bd) { bd = d; best = pl.id; } }
    return best;
  }
  const TEXT = {
    hello: ['Just wanted to say hello. That\'s all. Hello.', 'Thinking of you. Write back.', 'What are you doing? Tell me everything.'],
    find: ['I\'m at {place}. Come and find me.', 'Come to {place}. Now, if you can. It\'s better with you.'],
    love: ['I keep thinking about you. I don\'t know what to do about it.', 'Is it ridiculous that I miss you already?', 'Last night. I can\'t stop.'],
    sorry: ['I\'m sorry. I mean it. Can we start again?', 'I was awful. Forgive me?'],
    cold: ['Don\'t bother replying.', 'I know what you did. Everyone does.', 'Stay away from me this summer.'],
  };
  function write(npc, k, extra) {
    const m = me(), v = vars(npc), R = S().rel(npc.id, m.id);
    const placeId = k === 'find' ? hereAsPlace() : null;
    const text = k === 'gossip' ? `Did you hear? ${extra.text}.` : fill(pick(TEXT[k] || TEXT.hello), { ...v, place: placeId ? G.places[placeId].name : '' });
    (state.sent ||= []).unshift({ to: npc.id, text, at: clock.time }); if (state.sent.length > 30) state.sent.pop();
    let reply = null, mood = 'warm';
    if (k === 'hello') { if ((npc.notedAt || -1e9) < clock.time - 180) { S().bump(npc.id, m.id, 2); npc.notedAt = clock.time; } reply = S().line(npc, 'chat', v) || pick(L.helloBack || ['Hello yourself.']); }
    if (k === 'love') { const yes = chance(clamp(.3 + R.r / 90 + R.f / 300, .05, .95)); S().bump(npc.id, m.id, yes ? 2 : -1, yes ? 6 : -2); reply = S().line(npc, yes ? 'flirt.yes' : 'flirt.no', v); mood = yes ? 'love' : 'cool'; }
    if (k === 'sorry') { const ok = chance(clamp(.45 + R.f / 120, .15, .9)); S().bump(npc.id, m.id, ok ? 9 : 2); reply = ok ? pick(L.forgive || ['All right. All right. Come here.']) : pick(L.notYet || ['Not yet. Give me time.']); mood = ok ? 'warm' : 'cool'; }
    if (k === 'cold') { S().bump(npc.id, m.id, -12); reply = S().line(npc, 'greet.cool', v) || pick(L.coldBack || ['Charming.']); mood = 'cool'; }
    if (k === 'gossip') { extra.knows.push(npc.id); S().bump(npc.id, m.id, 2); reply = pick(['No. NO. Who told you?', 'I knew it. I absolutely knew it.', 'Burn this note.', 'That explains everything.']); }
    if (k === 'find') {
      const busy = /work|train|lifeguard|shoot|study|sleep/.test(G.routineNow(npc).act), yes = !busy && chance(clamp(.3 + R.f / 100 + R.r / 140, .05, .92));
      reply = S().line(npc, yes ? 'invite.yes' : 'invite.no', v) || (yes ? 'On my way.' : 'Can\'t. Another time?'); mood = yes ? 'warm' : 'cool';
      if (yes) { const at = clock.time + 20; state.plans.push({ id: (state.plans.at(-1)?.id || 0) + 1, with: npc.id, by: m.id, what: placeId, place: placeId, act: 'sit', at, until: at + 120, comes: true }); }
    }
    if (k === 'invite') { const res = extra.res; reply = res.text; mood = res.ok ? 'warm' : 'cool'; }
    const delay = k === 'find' ? 6 + Math.random() * 10 : replyDelay(npc);
    if (reply) later(delay, m.id, { from: npc.id, kind: 'note', text: sign(npc, reply), mood });
    G.toast('Note sent', pick(L.carried || ['A waiter takes it, folded twice.']), { pri: 0 }); // EASE: routine
  }

  // ---- notes and calls that come to you ----
  function tick(minutes) {
    const now = clock.time, keep = [];
    for (const o of state.outbox) { if (o.due <= now) deliver(o.to, o.n); else keep.push(o); }
    state.outbox = keep;
    if ((state.noteClock = (state.noteClock || 0) + minutes) > 50) { state.noteClock = 0; if (!G.ui.blocking() && chance(G.calm ? G.calm.fewer(1) : 1)) unprompted(); } // CALM: fewer letters at the calm pace
  }
  // people write to you on their own: invitations, hellos, love notes, the morning after, a rival's warning
  function unprompted() {
    const m = me(); if (!m) return; const h = clock.hour(); if (h < 9 || h > 23) return;
    if (state.lastIn > clock.time - 150 || !chance(.45)) return;
    const others = Object.values(G.people).filter(p => p !== m && p.core && S().rel(p.id, m.id).met);
    const R = p => S().rel(p.id, m.id);
    const after = others.find(p => R(p).kissed && !R(p).wroteAfter);
    let who, kind, text, invite = null;
    if (after) { who = after; R(who).wroteAfter = 1; text = S().line(who, 'kiss', vars(who)) || 'About last night.'; kind = 'love'; }
    else {
      const fans = others.filter(p => R(p).f >= 28 || R(p).r >= 30), foes = others.filter(p => R(p).f <= -30);
      if (foes.length && chance(.15)) { who = pick(foes); text = S().line(who, 'greet.cool', vars(who)) || 'Stay out of my way.'; kind = 'cold'; }
      else if (fans.length) {
        who = pick(fans);
        if (chance(.55) && (invite = invitationFrom(who))) { text = invite.text; kind = 'invite'; }
        else if (R(who).r >= 35 && chance(.5)) { text = S().line(who, 'flirt.yes', vars(who)) || 'Come and find me tonight.'; kind = 'love'; }
        else { text = S().line(who, 'chat', vars(who)) || 'Thinking of you.'; kind = 'hello'; }
      }
    }
    if (!who || !text) return;
    state.lastIn = clock.time;
    // at home, near a telephone in the day, it might ring instead
    if ((G.atHome() || G.reach) && h < 22 && chance(G.reach && !G.atHome() ? .25 : .35) && (!G.calm || G.calm.ok('call'))) { G.ui.ring?.(who, kind, text, invite); return; } // REACH: your phone rings wherever you are // CALM: the telephone rings only if nothing else is going on; else it's a note
    deliver(m.id, { from: who.id, kind: kind === 'invite' ? 'invite' : 'note', text: sign(who, text), invite, mood: kind });
  }
  function invitationFrom(who) { // something from the world's plans that fits the next few hours: tonight's party, or lunch, a swim, a sail
    const m = me(), h = clock.hour(), kinds = (G.planKinds?.() || []).filter(k => k.place !== 'visit');
    const fits = kinds.map(k => ({ k, h: k.hours.find(x => x >= h + 1.5 && x <= h + 8) })).filter(x => x.h != null);
    const party = fits.find(x => x.k.place === 'party'), pickd = h >= 15 && party && chance(.5) ? party : fits.length ? pick(fits) : null;
    if (!pickd) return null;
    const k = pickd.k, at = clock.at(clock.day(), pickd.h), place = k.place === 'theirs' ? `visit:${who.id}` : k.place === 'party' ? G.partyPlace() : k.place;
    const where = k.place === 'theirs' ? 'my place' : G.places[place]?.name || '';
    const text = fill(pick(L.inviteNote || ['{what}, {when}{where}? Say yes.']), { what: k.n.charAt(0).toUpperCase() + k.n.slice(1), when: G.when(at), where: where ? ` at ${where}` : '' });
    return { text, place, at, what: k.id, act: k.act, state: 'open', tag: G.planTag?.(who, m, k) };
  }
  function answer(note, yes, opts = {}) { // EASE: opts.payer 'them' when you said yes on the understanding they pay
    const inv = note.invite, who = G.people[note.from], m = me(); if (!inv || inv.state !== 'open') return;
    inv.state = yes ? 'yes' : 'no';
    G.reach?.answered?.(note, yes); // REACH: they hear back, and say so
    if (yes) { state.plans.push({ id: (state.plans.at(-1)?.id || 0) + 1, with: who.id, by: m.id, what: inv.what, place: inv.place, act: inv.act, at: inv.at, until: inv.at + 180, comes: true, tag: inv.tag, ride: inv.ride || undefined, treat: who.id, payer: opts.payer || undefined }); /* EASE: they asked you, so they mean to pay */ S().bump(who.id, m.id, 3); G.toast('In your diary', `${G.places[inv.place]?.name}, ${G.when(inv.at)}, with ${who.short}`); }
    else { S().bump(who.id, m.id, -1); G.toast('Declined', 'A polite note goes back.'); }
  }

  // ---- the telephone: you need one (any house, shop, the club, the diner: anywhere indoors) ----
  const canCall = () => !!G.reach || !!G.scene(me()?.scene)?.inside; // REACH: the phone in your pocket
  function call(npc) {
    if (G.reach) return G.reach.call(npc);
    const m = me(), R = S().rel(npc.id, m.id), homeSc = npc.def.home?.scene, atHome = npc.scene === homeSc, h = clock.hour();
    if (npc.scene === m.scene) { G.inner?.(`${npc.short} is right here. Just talk to them.`); return; }
    state.time += 2;
    const asleep = G.routineNow(npc).act === 'sleep' && npc.scene === homeSc && (h >= 1 && h < 9);
    if (atHome && !asleep && R.f > -35 && chance(.94)) { state.callWith = npc.id; return S().talk(npc, true); }
    // somebody else picks up, or nobody does
    const other = Object.values(G.people).find(p => p !== npc && p !== m && p.scene === homeSc && homeSc);
    const where = npc.scene ? G.whereIs(npc) : null;
    const said = asleep ? pick(L.asleep || ['A long ring, then a sleepy voice: "They\'re asleep. Call in the morning."'])
      : other ? fill(pick(L.someoneElse || ['{other} answers. "{who}\'s out. {where}, I think. Shall I say you called?"']), { other: other.short, who: npc.short, where: where || 'Out' })
      : pick(L.noAnswer || ['It rings and rings. Nobody home.']);
    G.ui.choose('The telephone', said, [{ t: 'Leave a message', f: () => write(npc, 'hello') }, { t: 'Hang up', f: () => {} }]);
  }

  // HOOKS: 'noteKinds' adds kinds of note (ROMANCE: a love letter, something sent with a note); 'write' may take one over
  return { box, visible, unread, kinds: npc => (G.hooks ? G.hooks.filter('noteKinds', kinds(npc), npc) : kinds(npc)), write: (npc, k, extra) => (G.hooks?.claim('write', npc, k, extra) ? undefined : write(npc, k, extra)), answer, call, canCall, tick, deliver, hereAsPlace };
}
