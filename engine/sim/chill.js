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
  // one short quote from a stack of their words: the first that is short enough, else the first one's opening sentences
  function short(qs) { const W = P.storyWords ?? 24; if (!qs.length) return null; const ok = qs.find(x => x.split(/\s+/).length <= W); if (ok) return ok;
    let out = ''; for (const s of qs[0].match(/[^.!?]+[.!?]*/g) || [qs[0]]) { const t = (out + ' ' + s).trim(); if (out && t.split(/\s+/).length > W) break; out = t; } return out; }
  const snap = npc => { const R = rel(npc.id, me().id); return { f: R.f, r: R.r }; };
  function chips(npc, before) { if (!before) return []; const R = rel(npc.id, me().id), C = D.chips || {}, out = [];
    if (R.r - before.r >= 1) out.push(['spark', C.spark]); else if (R.r - before.r <= -2) out.push(['cold', C.cold]);
    if (R.f - before.f >= 1) out.push(['up', C.up]); else if (R.f - before.f <= -1) out.push(['down', C.down]);
    return out.filter(x => x[1]); }
  function beat(npc, act, o = {}) { const a = A[act] || {}, st = stance(npc), v = vars(npc, o);
    v.topic = topic(npc, v); v.life = life(npc, v);
    const low = (npc.mood ?? 60) < 30 || /^(sad|heartbroken|angry|avoid)$/.test(G.moods?.of?.(npc)?.k || '');
    const drunk = (npc.drunk || 0) > 55, tired = !drunk && (npc.hangover || 0) > 30;
    const key = o.k || (act === 'hello' ? (o.again ? 'again' : low && a.low && st !== 'rival' ? 'low' : drunk && a.drunk ? 'drunk' : tired && a.tired ? 'tired' : st) : o.ok === false ? 'no' : 'yes'); // someone sad greets you quietly; drunk or the morning after, as they are
    const list = a[key] || (act === 'hello' ? a.known : a.yes);
    let shown = o.shown || one(list, v, npc, st); if (o.after) shown = (shown + ' ' + String(o.after).trim()).trim();
    const em = o.emote !== undefined ? o.emote : act === 'hello' && low ? null /* no heart from someone sad, hurt or cross */ : a.emote?.[key]; if (em) G.emote?.(npc, em, 2600);
    // a quote fits its line: someone sad, hurt or cross says nothing light (their cheerful hello, a chat line) — only a mood's own words
    const light = /^(hello|chat|life|compliment|joke|drink|dance|follow|part|gift|invite|flirt|opinion)$/.test(act) && !(act === 'hello' && (drunk || tired));
    const quote = o.quote && !((low || (st === 'rival' && act !== 'hello')) && light) /* a rival's cheerful chat line after a stiff word: no */ ? quoteOk(npc, o.quote, o.rate ?? (act === 'hello' ? P.hello ?? .35 : P.quote ?? .3), o) : null;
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
      if (n.length && !b.shown) b.shown = n.slice(-1)[0]; if (!b.shown && ch.filter(x => !/^(Back|Never mind|Not now|Leave it|Go on)/.test(x.t)).length >= 2) b.shown = one(A.aside?.yes, vars(npc), npc, stance(npc)); // a feature's question: what happens, then
      b.quote = short([b.quote, ...s].filter(Boolean)); } // one short quote
    if (!b) return; if (!b.chips) b.chips = chips(npc, b.before || base); c.lines = [b]; }, { priority: -30, name: 'chill' });
  // small talk between other people: mostly icons, the words now and then
  G.on?.('bubble', b => { if (!b || !on() || b._chill || b.keep) return b; const small = (b.pair || b.chat) && b.small; if (!small && !b.said) return b;
    if (chance(small ? P.overheard ?? .25 : P.said ?? .35)) { b._chill = 1; return b; } // a feature's word (staff, a place, a pastime): now and then in words, else an icon
    const [x, y] = b.pair || [b.p], ks = D.bubbles || ['dots', 'smile', 'note']; G.emote?.(b.p, pick(ks), 2400); const o = b.p === x ? y : x;
    if (o && (b.next || []).length) setTimeout(() => G.emote?.(o, pick(ks), 2200), 1600); return null; }, { priority: -50, name: 'chill:bubbles' }); // last: whatever else shapes a bubble has had its turn
  // their question's answers as tones you choose, not words you say (TALK)
  const toneWord = (k, npc) => fillV(D.tones?.[k] || k, vars(npc));
  // a choice's short action label (`act`), filled for them: what the box shows in place of your words
  const label = (npc, t) => (t ? fillV(t, vars(npc)) : undefined);
  // ---- your words as an action, by one shared rule (any feature's choice): a choice that is your speech (in quotes, or a
  // sentence with I/me/my/you in it, or a question that isn't an action) becomes reported speech ("I'd have danced with you." →
  // "Say you'd have danced with her"), a question becomes "Ask why" / "Ask who…", and a long one a word for what it does.
  // An action already ("Pay for it yourself", "Sit with her a minute", "Go to the regatta together?") is left as it is.
  const CW = D.choiceWords || {}, VERB = new RegExp('^(' + (CW.verbs || 'Ask|Tell|Pay|Say|Give|Buy|Make|Go|Come|Take|Warn|Stay|Mention|Let|Help|Sit|Fetch|Just|Speak|Suggest|Walk|Leave|Play|Flirt|Hold|Kiss|Call|Throw|Argue|Insult|Apologise|Back|Never|Not|Again|Answer|Tease|Be|Promise|Groan|Brush|Laugh|Dance|Look|Keep|Read|Open|Put|Pick|Order|Invite|Accept|Decline|Wait|Follow|Join|Show|Smile|Nod|Shrug|Hug|Thank|Agree|Refuse|Our|About|Friends|Romance|Quarrel|Gossip|Chat|Compliment|Goodbye|Hang|Pick up|Let it|Talk|What do you think') + ')\\b');
  const isSpeech = t => { t = String(t || '').trim(); if (/^["“].*["”]$/.test(t)) return true; if (t.length < 3 || /…$|·/.test(t)) return false;
    const personal = /\b(I|I'm|I'd|I'll|I've|me|my|mine|we|we're|us|our|you|you're|you've|you'd|your|yours)\b/i.test(t);
    if (VERB.test(t) && !/[.!]$/.test(t)) return false; // a menu's own action ("Tell Celeste anyway, later")
    return personal || /[?.!]$/.test(t) && t.split(/\s+/).length >= 2; };
  const SWAP = { "i'd": "you'd", "i'm": "you're", "i'll": "you'll", "i've": "you've", i: 'you', me: 'you', my: 'your', mine: 'yours', myself: 'yourself', we: 'you both', "we're": "you're both", us: 'you both', our: 'your' };
  const NOTSUBJ = /^(and|or|but|to|for|with|at|in|on|of|from|about|too|again|back|now|then|here|there|all|both|already|anyway|either|who|what|that|a|an|the|this|so|very|more|than|as|like|if|when|before|after|because|first|one|once|forever|today|tonight|tomorrow|later|sometimes|someday|yet|much|properly|enough|instead|though|well|ever|anything|everything|nothing|something|it|them|him|her|me|us|go|out|up|down|off|home|in)$/;
  const KEEP = /^(ought|used|won|was|made|got|said|went|came|knew|thought|took|saw|could|should|would|might|will|can|must|may|shall|did|had|is|has|does|wasn't|isn't|doesn't|didn't|couldn't|wouldn't|shouldn't|won't|can't|still|just|never|always|really|only|already|also|ever|even|so|too|not|lost|left|kept|told|felt|found|meant|built|bought|brought|caught|taught|fought|sold|held|stood|understood|forgot|chose|wore|swam|ran|sat|sang|wrote|drove|rode|gave|ate|fell|broke|spoke|woke|stole|froze|grew|threw|flew|drew|blew|knew|became|began|drank|rang|sank|shrank|stank|sprang|got|let|put|set|cut|hit|hurt|shut|cost|quit|read)$/;
  const third = w => (/(s|sh|ch|x|z|o)$/.test(w) ? w + 'es' : /[^aeiou]y$/.test(w) ? w.slice(0, -1) + 'ies' : w + 's');
  const IMP = /^(drive|hand|wear|write|build|send|start|pour|lose|go|take|read|tell|talk|invite|call|let|say|come|bring|show|teach|sing|play|dance|stay|keep|try|ask|give|make|put|look|swim|paint|wait|forget|leave|sit|open|name|frame|run|sign|eat|dream|kiss|meet|find|buy|pick|choose|promise|remember|think|use|do|don't|marry|stop|hold|walk|follow|help|believe|trust|listen|sleep|rest|breathe|smile|laugh|cry|dive|sail|fish|cook|bake|plant|grow|fix|mend|ring|phone|visit|wake|tell)$/i;
  let NAMES = null; const names = () => NAMES ||= new Set([...Object.values(G.people || {}).flatMap(p => [p.short, p.name]), ...(world.places || []).map(p => p.name)].filter(Boolean).flatMap(n => String(n).split(' ')));
  // the sentence that carries it: one with I/me/you in it (the last such), else the longest
  function core(raw) { let ss = raw.match(/[^.!?]+[.!?]*/g)?.map(x => x.trim()).filter(Boolean) || [raw]; const st = ss.filter(x => !/\?$/.test(x)); if (st.length) ss = st; // a statement over a question
    if (IMP.test((ss[0].match(/^[A-Za-z']+/) || [''])[0])) return ss[0].replace(/[.!]+$/, ''); // a request first ("Pour two. I'll have the other.")
    const per = ss.filter(x => /\b(I|I'm|I'd|I'll|I've|me|my|you|you're|you've|you'd|your)\b/i.test(x)); return (per.length ? per[per.length - 1] : ss.reduce((a, b) => (b.split(' ').length >= a.split(' ').length ? b : a))).replace(/[.!]+$/, '').replace(/^(and|but|so|then|oh|well),?\s+/i, ''); }
  function swap(npc, s) { const v = vars(npc), they = v.they, them = v.them, their = v.their, theirs = v.theirs, sexed = /^(she|he)$/.test(they);
    const a = s.split(/(\s+)/), words = i => a.slice(i + 1).find(x => /\w/.test(x)) || '';
    let out = a.map((w, i) => { const m = w.match(/^([A-Za-z']+)(.*)$/); if (!m) return w; const k = m[1].toLowerCase(), tail = m[2];
      if (SWAP[k]) return SWAP[k] + tail;
      if (k === 'you') { const nx = words(i).toLowerCase().replace(/[^a-z']/g, ''), pv = (a.slice(0, i).reverse().find(x => /\w/.test(x)) || '').toLowerCase().replace(/[^a-z']/g, '');
        const obj = /^(help|let|make|see|watch|hear|want|ask|tell|need|love|miss|like|owe|thank|show|teach|take|bring|give|call|find|meet|believe|trust|know|forgive|with|for|to|at|of|about|than|like|from|by|behind|beside)$/.test(pv); return (nx && !tail && !obj && !NOTSUBJ.test(nx) ? they : them) + tail; }
      if (k === "you're") return (sexed ? they + "'s" : they + ' is') + tail; if (k === "you've") return (sexed ? they + "'s" : they + ' has') + tail; if (k === "you'd") return they + "'d" + tail; if (k === "you'll") return they + "'ll" + tail;
      if (k === 'your') return their + tail; if (k === 'yours') return theirs + tail; if (k === 'yourself') return (them === 'her' ? 'herself' : them === 'him' ? 'himself' : them) + tail;
      return w; }).join('');
    // the verb after she/he agrees ("she don't" → "she doesn't", "she still paint" → "she still paints")
    out = out.replace(/\b(she|he) ((?:still|just|never|always|really|only|also) )?([a-z']+)\b/g, (x, p, adv = '', vb) => { const m = { "don't": "doesn't", have: 'has', are: 'is', were: 'was', do: 'does' }[vb]; return p + ' ' + adv + (m || (KEEP.test(vb) || /ed$|s$/.test(vb) ? vb : third(vb))); });
    return out; }
  function lower(s) { const w = s.split(/\s+/)[0].replace(/[^A-Za-z']/g, ''); return w === 'I' || names().has(w) ? s : s.charAt(0).toLowerCase() + s.slice(1); }
  function labelFor(npc, t) { t = String(t || '').trim(); if (!on() || !npc || !isSpeech(t)) return t; /* a quiet choice (ui.choose) has nobody to speak of */ const raw = t.replace(/^["“]|["”]$/g, '').trim(), v = vars(npc), L = CW.ask || {};
    const qs = raw.match(/[^.!?]*\?/g); if (qs && /\?\s*$/.test(raw)) { const q = qs[qs.length - 1].trim(), w = (q.match(/^(?:(?:and|so|but|then),?\s+)?(why|who|where|when|how)\b/i) || [])[1]?.toLowerCase(); return cap(fillV(w ? L[w] || 'Ask ' + w : L.yes || 'Ask {them} about it', v)); }
    for (const [re, l] of (CW.kinds || []).filter(k => k[2])) if (new RegExp(re, 'i').test(raw)) return cap(fillV(l, v)); // thanks and sorry: what it does, first
    let c = core(raw).replace(new RegExp('^' + esc(npc?.short || '§') + ',\\s*|,\\s*' + esc(npc?.short || '§') + '$', 'i'), '').trim();
    const first = (c.match(/^[A-Za-z']+/) || [''])[0];
    if (IMP.test(first) && !/^(I|you)\b/i.test(c)) { const neg = /^don't\s+/i.test(c); const rest = swap(npc, lower(c.replace(/^don't\s+/i, ''))); return cap(fillV(neg ? CW.askNot || 'Ask {them} not to {it}' : CW.askTo || 'Ask {them} to {it}', { ...v, it: rest })); }
    const r = swap(npc, lower(c)), n = r.split(/\s+/).length;
    if (n >= 3 && n <= (CW.maxWords || 8)) return cap(fillV(CW.say || 'Say {it}', { ...v, it: r }));
    for (const [re, l] of CW.kinds || []) if (new RegExp(re, 'i').test(raw)) return cap(fillV(l, v));
    return n < 3 ? cap(fillV(CW.say || 'Say {it}', { ...v, it: r })) : cap(fillV(CW.other || 'Answer {them}', v)); }
  // a whole menu: labels for your speech, and if two would read the same, the second keeps its own words
  function labels(npc, choices) { if (!on()) return null; const seen = new Set(); return choices.map(c => { if (c.act) { seen.add(c.act); return c.act; } let l = labelFor(npc, c.t); if (l === c.t) return null;
    if (seen.has(l)) l = (CW.alt || []).map(x => cap(fillV(x, vars(npc)))).find(x => !seen.has(x)) || null; if (!l) return null; seen.add(l); return l; }); } // a second that would read the same: another word for it
  // news in their words (where they are and until when: a duty, a plan): it always comes through, as the box's quote, cut short
  // (not left to chance like a hello's extras), so what they tell you is never lost to the shown form
  function tell(c, t) { const npc = c.npc, b = on() && npc && (c.lines || []).find(l => l?.shown != null), s = b && speech(npc, t); if (!s) { c.lines = [...(c.lines || []), t]; return; } b.quote = short([s]); S().q[npc.id + '|' + me().id] = clock.time; }
  return { on, stance, beat, snap, show, speech, tell, toneWord, label, labelFor, labels, words: D.words || {}, choices: D.choices || {} };
}
