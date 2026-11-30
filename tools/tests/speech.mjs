// Speech play-test: plays as several people (Alix, Lola, Harper, Max, Luke by default), talks to many others in many moments
// (the street at noon, Café Lila in the morning, Saint at midnight, the beach in the afternoon, someone's living room, a family
// table, the telephone, a second hello a few minutes later), clicks through the talk menu (Chat, Ask about their life,
// Compliment them, Gossip… → Ask for the latest, Romance… → Flirt…, answering their questions in turn), and writes every line
// shown to a transcript. Slips are flagged in it and counted at the end:
//   PLACEHOLDER an unfilled {placeholder}, undefined, [object …]
//   GLUE        a box that is two lines of the data run together (a greeting with a remark tacked on)
//   PILE        an opening that is more than two of their lines before you can answer
//   QSKIP       they ask you something, then carry on talking before you can answer
//   FIRST       a first-meeting hello to someone they have met
//   AGAIN       "again" in a hello when you haven't just spoken
//   CONTEXT     a line that doesn't fit what they're doing or where they are: sit (standing outdoors), paint (not painting),
//               an hour word at the wrong hour (morning, tonight, last night, lunch, dinner)
//   KIN         family asking after "your mother" (or the like) of their own child, sister, brother
//   THIRD       the one they are talking to named as if they weren't there ("Alix is…" said to Alix)
//   ADDRESS     "man", "girl", "ladies" said to someone they don't fit
//   REPEAT      the same words from the same speaker to the same listener within a short while, or from two people close together
// PORT=8811 OUT=dir node tools/tests/speech.mjs [alix,lola,...] [tag]   (transcript: OUT/speech-<tag>.txt)
import { createRequire } from 'module'; import { writeFileSync, mkdirSync } from 'fs';
const { chromium } = createRequire('/home/user/three-cities/tools/')('playwright');
const PORT = process.env.PORT || 8765, OUT = process.env.OUT || '/tmp/claude-0/-home-user/6baf35b6-edd4-5081-b216-fd84a6495f4c/scratchpad/speech';
const PLAYERS = (process.argv[2] || 'alix,lola,harper,max,luke').split(','), TAG = process.argv[3] || 'now';
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto(`http://127.0.0.1:${PORT}/dist/hamptons/#debug`); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(3000);
const MODE = process.env.TALK || 'shown'; // CHILL: TALK=spoken for every word
await p.evaluate(m => { const G = __game; G.state.settings.talk = m; }, MODE);
await p.evaluate(() => { const G = __game; G.endMoment?.(); G.ui.close(); G.setSeason?.('summer'); Math.random = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })(); });
const ev = (f, a) => p.evaluate(f, a), wait = ms => p.waitForTimeout(ms);

// ---- every line in the data, as patterns: a box that is one of them is fine; a box that holds one of them and more is glued ----
const POOL = await ev(() => { const G = __game, W = G.world, out = new Set(); const skip = new Set(['map', 'homes', 'palette', 'cast', 'ambient', 'sound', 'catalogue', 'places', 'where', 'wildlife', 'weather', 'shop', 'menus', 'recipes', 'hobbies', 'games', 'tidy', 'glam', 'bloom', 'feel', 'skills', 'hosting', 'business', 'jobs', 'cozy', 'drama', 'nights', 'undercurrent', 'own', 'town']);
  const walk = v => { if (typeof v === 'string') { const w = v.split(/\s+/).length; if (w >= 5 && w <= 45 && /[a-z]/.test(v)) out.add(v); return; } if (Array.isArray(v)) return v.forEach(walk); if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (!['inner', 'note', 'desc', 'acts', 'sense', 'match', 'wardrobe', 'routine', 'look'].includes(k)) walk(x); };
  for (const [k, v] of Object.entries(W)) if (!skip.has(k)) walk(v); return [...out]; });
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const norm = s => s.replace(/[“”]/g, '"').replace(/[‘’]/g, '\'').replace(/^"([^"]*)"$/, '$1').trim();
const PATS = POOL.map(l => { const n = norm(l), src = esc(n).replace(/\\\{\w+\\\}/g, '[^]{1,240}?'); try { return { l: n, full: new RegExp('^' + src + '$', 'i'), part: new RegExp(src, 'i'), len: n.replace(/\{\w+\}/g, '').length }; } catch (e) { return null; } }).filter(x => x && x.len >= 22);
function glued(text) { const t = norm(text); if (PATS.some(x => x.full.test(t))) return null; const parts = PATS.filter(x => x.part.test(t)).sort((a, b) => b.len - a.len); if (!parts.length) return null; const m = t.match(parts[0].part)[0]; return t.length - m.length > 14 ? parts[0].l : null; }

// ---- the box ----
const box = () => ev(() => { const d = document.querySelector('.dlg'); if (!d || d.classList.contains('off')) return null;
  const sh = d.querySelector('.txt p.shown'), q = d.querySelector('.txt p.quote'); // CHILL: a shown beat: what happens (a template, by design with a topic in it) and their quote
  return { who: d.querySelector('.who')?.textContent || '', text: sh || q ? (q?.textContent || '').replace(/^“|”$/g, '') : d.querySelector('.txt p')?.textContent || '', shown: sh?.textContent || '', more: !!d.querySelector('.more'),
    top: [...d.querySelectorAll('.choices [data-k]')].map(b => b.textContent), all: [...d.querySelectorAll('[data-k]')].map(b => b.textContent), tones: [...d.querySelectorAll('.choices [data-k]')].map(b => b.querySelector('.tone')?.className.replace('tone t-', '') || '') }; });
async function read() { const out = []; for (let k = 0; k < 12; k++) { const t = await box(); if (!t) break; out.push(t); if (!t.more) break; await ev(() => document.querySelector('.dlg .more').click()); await wait(60); } return out; }
const click = label => ev(l => { const b = [...document.querySelectorAll('.dlg [data-k]')].find(b => b.textContent === l || b.textContent.startsWith(l)); if (!b) return false; b.click(); return true; }, label);
const isMain = t => !!t && t.all.includes('Goodbye') && t.all.includes('Chat');

// ---- the transcript, and the slips ----
const T = [], flags = {}, recent = [];
const flag = (k, m) => { flags[k] = (flags[k] || 0) + 1; T.push(`      !! ${k}: ${m}`); };
let cur = null; // { id, name, short, sex, core, kin, met, firstLines, pose, act, inside, hour, me: { short, sex } }
const HOURW = [[/\b(good morning|this morning|breakfast)\b/i, 5, 13.9, 'morning'], [/\btonight\b/i, 11, 28, 'tonight'], [/\blast night\b/i, 5, 20, 'last night'], [/\bgood ?night\b/i, 20, 28, 'good night'], [/\blunch(ing)?\b/i, 9.5, 15.5, 'lunch'], [/\bdinner\b(?! jacket)/i, 15, 24.5, 'dinner'], [/\bgood afternoon\b/i, 12, 18, 'afternoon']];
const inH = (h, a, b) => (h >= a && h < b) || (h + 24 >= a && h + 24 < b);
function check(t, i, seq, opening) {
  const s = t.text, mine = t.who === cur.meName, speaker = mine ? cur.meName : t.who;
  if (/\{[A-Za-z]+\}|\bundefined\b|\bnull\b|NaN|\[object/.test(s)) flag('PLACEHOLDER', s);
  if (mine || /·/.test(s)) return;
  const g = glued(s); if (g) flag('GLUE', `"${s}"  ⊃ "${g}"`);
  if (opening && i === 0) { if (cur.met && (cur.firstLines.some(f => norm(f).replace(/\{\w+\}/g, '') && new RegExp('^' + esc(norm(f)).replace(/\\\{\w+\\\}/g, '[^]{1,40}?') + '$', 'i').test(norm(s))) || /new face|have we met|nice to meet|you must be|I don't think we've met|who are you\?|first time out here/i.test(s))) flag('FIRST', s);
    if (!cur.again && /\b(again|back again|you again)\b/i.test(s) && !/never again|once again/i.test(s)) flag('AGAIN', s); }
  if (/(?:^|[.!?\u2014]\s*)(?:come(?: and|,)? )?(?:do )?sit(?: down| here| with me| anyway| next to me|, sit)?[.,!?]|pull up a chair|take a seat/i.test(s) && cur.pose !== 'sit' && !cur.inside) flag('CONTEXT', `sit, said standing outdoors: ${s}`);
  if (/paint on my hands|my brushes|wet paint|I'm painting|paint everywhere/i.test(s) && !['paint', 'sketch'].includes(cur.act)) flag('CONTEXT', `paint, while ${cur.act || 'not painting'}: ${s}`);
  for (const [re, a, b, w] of HOURW) if (re.test(s) && !inH(cur.hour, a, b)) flag('CONTEXT', `"${w}" at ${cur.hour}: ${s}`);
  if (cur.kin && /\byour (mother|father|mum|mom|dad|parents|family|grandmother|grandfather|people)\b/i.test(s)) flag('KIN', s);
  if (new RegExp(`\\b${cur.meShort}('s| is| was| has| and | says| said| never| always| would| will| doesn't| can't| knows| thinks)`).test(s) && !new RegExp(`^${cur.meShort}[.,!]`).test(s)) flag('THIRD', s);
  if (cur.meSex === 'f' && /(,|^)\s*(man|young man|my boy|old boy|old man|sir|son|mate|bro|dude)[.!?,]/i.test(s)) flag('ADDRESS', s);
  if (cur.meSex === 'm' && /(,|^)\s*(girl|my girl|young lady|ladies|miss|sweet girl|darling girl)[.!?,]/i.test(s)) flag('ADDRESS', s);
  // repeats: the same speaker within the last 14 of their boxes to you, or anyone saying it within the last 30 boxes
  const key = norm(s); const mineR = recent.filter(r => r.who === speaker && r.to === cur.meName).slice(-14), any = recent.slice(-30);
  if (key.length > 12 && mineR.some(r => r.k === key)) flag('REPEAT', `${speaker} again: ${s}`);
  else if (key.length > 24 && any.some(r => r.k === key && r.who !== speaker)) flag('REPEAT', `${speaker} said what ${any.find(r => r.k === key).who} said: ${s}`);
  recent.push({ who: speaker, to: cur.meName, k: key }); if (recent.length > 400) recent.shift();
}
function log(boxes, label, opening) {
  if (label) T.push(`    > ${label}`);
  let npcN = 0; boxes.forEach((t, i) => { const mine = t.who === cur.meName; T.push(`      ${mine ? '(you)' : t.who.split(' ')[0]}: ${t.shown ? '<' + t.shown + '> ' : ''}${t.text}`); check(t, i, boxes, opening);
    if (!mine && !/·/.test(t.text)) npcN++;
    if (!mine && /\?["”]?$/.test(t.text.trim()) && i < boxes.length - 1 && boxes[i + 1].who !== cur.meName && !/·/.test(boxes[i + 1].text)) flag('QSKIP', `"${t.text}" → "${boxes[i + 1].text}"`); });
  if (opening && npcN > 2) flag('PILE', `${npcN} lines before you can answer`);
  const last = boxes.at(-1); if (last && !isMain(last)) T.push(`      [${last.all.join(' | ')}]`);
}

// ---- you beside someone ----
async function info(id) { return ev(id => { const G = __game, me = G.me(), n = G.people[id], R = G.social.rel(id, me.id), v = n.def.voice || {};
  const kin = !!G.kin?.kinOf?.(id, me.id) || !!G.kin?.kinOf?.(me.id, id);
  return { id, name: n.name, short: n.short, met: !!R.met, kin, firstLines: [].concat(v.greet?.first || []).map(x => typeof x === 'string' ? x : x?.t || ''), pose: n.pose, act: n.goal?.act || '', inside: !G.scene(n.scene)?.outdoor, hour: Math.round(G.clock.hour() * 100) / 100,
    meName: me.name, meShort: me.short, meSex: me.def.look?.sex, status: G.social.header(n, me), place: G.placeName(n), again: n._greetAt != null && G.clock.time - n._greetAt < 30 }; }, id); }
// someone already where you are stays as they are (you go to them); someone brought is put beside you, standing, at this place
async function beside(id, o = {}) { return ev(([id, o]) => { const G = __game, me = G.me(), n = G.people[id]; G.ui.close(); G.state.callWith = null; n.follow = null;
    if (o.bring || n.scene !== me.scene) { n.scene = me.scene; n.x = me.x + 20; n.y = me.y; n.pose = o.pose || 'stand'; n.path = null; n.moving = false; n.goal = { ...(n.goal || {}), place: me.goal?.place || o.place, act: o.act || 'stroll' }; if (o.sit) n.pose = 'sit'; }
    else { me.x = n.x - 18; me.y = n.y; }
    n.drunk = o.drunk ?? Math.min(n.drunk || 0, 30); }, [id, o]); }
async function at(place, hour, o = {}) { await ev(([place, hour, o]) => { const G = __game, me = G.me(); G.ui.close(); G.state.callWith = null; if (hour != null) G.jumpTo(hour);
    if (o.scene) { const sc = G.scene(o.scene), e = (G.edges[o.scene] || [])[0], s = Object.values(sc.spots || {}).find(s => Array.isArray(s) && s[2] === 'sit') || (e && [e.tile[0], e.tile[1] - 2]); G.place(me, o.scene, s[0], s[1] + 1); me.goal = { place: null, act: 'visit' }; }
    else { const pl = G.places[place], sc = G.scene(pl.scene), s0 = pl.spots?.[0], t = Array.isArray(s0) ? s0 : sc.spots?.[s0]; G.place(me, pl.scene, t[0], t[1] + 1); me.goal = { place, act: 'stroll' }; }
    G.ui.close(); G.endMoment?.(); }, [place, hour, o]); await wait(250); await ev(() => { __game.ui.close(); __game.endMoment?.(); }); }
// the people here: the cast first, then whoever else (not passers-by, not asleep), nearest first
const here = (n, r = 14) => ev(([n, r]) => { const G = __game, me = G.me(); return G.peopleHere().filter(x => x !== me && !x.extra && x.pose !== 'sleep' && !x.playing && (G.scene(me.scene)?.outdoor ? Math.hypot(x.x - me.x, x.y - me.y) < r * 16 : true))
  .sort((a, b) => (b.def.core ? 1 : 0) - (a.def.core ? 1 : 0) || Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y)).slice(0, n).map(x => x.id); }, [n, r]);

let tone = 0; const TONES = ['warm', 'tease', 'honest', 'cool'];
// a branch they started (a question, a turn): answer it, once or twice, then back to the menu
async function follow(boxes, depth = 0) {
  let last = boxes.at(-1); if (!last || isMain(last) || depth > 3) return;
  if (last.tones.some(Boolean)) { const k = TONES[tone++ % 4]; const i = last.tones.findIndex(x => x === k); const lab = last.top[i >= 0 ? i : 0];
    await ev(i => [...document.querySelectorAll('.dlg .choices [data-k]')][i]?.click(), i >= 0 ? i : 0); await wait(120); const r = await read(); log(r, `(${k}) ${lab.replace(/^(warm|tease|honest|cool)/, '')}`); return follow(r, depth + 1); }
  const c = last.all.find(x => !/^(Never mind|Goodbye|Back|Another time|Not now|Leave it|Hang up)/.test(x)); if (!c) return;
  await click(c); await wait(120); const r = await read(); log(r, c); return follow(r, depth + 1);
}
async function menu() { let t = await box(); if (isMain(t)) return true; await ev(id => { const G = __game, n = G.people[id]; G.ui.converse(n, G.social.moodOf(n, G.me()), [n.name + ' · ' + G.social.header(n, G.me())], G.social.menu(n)); }, cur.id); await wait(150); t = await box(); return isMain(t); }
const PICKS = ['Chat', 'Ask about their life', 'Chat', 'Compliment them', ['Gossip…', 'Ask for the latest'], 'Chat', ['Romance…', 'Flirt']];
async function conversation(id, o = {}) {
  cur = await info(id); const ctx = `${cur.place}, ${String(Math.floor(cur.hour)).padStart(2, '0')}:${String(Math.round((cur.hour % 1) * 60)).padStart(2, '0')}, ${cur.inside ? 'in' : 'out'}`;
  T.push('', `  ## ${cur.short} (${cur.status}${cur.kin ? ', family' : ''}) · ${ctx} · ${o.phone ? 'on the telephone' : `${cur.pose}${cur.act ? ', ' + cur.act : ''}`}${cur.met ? '' : ' · never met'}`);
  await ev(([id, ph]) => { const G = __game, n = G.people[id]; if (ph) G.state.callWith = id; G.social.talk(n, ph); }, [id, !!o.phone]); await wait(200);
  let r = await read(); log(r, '', true); await follow(r);
  for (const pk of (o.picks || PICKS)) { if (!(await menu())) break; const ps = [].concat(pk); let ok = true;
    for (const x of ps) { if (!(await click(x))) { ok = false; break; } await wait(100); }
    if (!ok) continue; r = await read(); log(r, ps.join(' → ')); await follow(r); }
  await ev(() => { __game.ui.close(); __game.state.callWith = null; });
}

// ---- the moments ----
const LIVING = { alix: { scene: 'grand_dune', who: ['harper', 'theo', 'bianca'] }, lola: { scene: 'halloway_house', who: ['grant'] } };
const FAMILY = { alix: { scene: 'hart_estate', who: ['richard'], hour: 19 }, harper: { scene: 'grand_dune', who: ['caroline', 'margaret', 'theo', 'bianca'], hour: 19.75, dinner: 'grand_dune' }, max: { scene: 'dune_club', who: ['delacroix'], hour: 19 }, luke: { scene: 'dunn_farm', who: ['walt', 'ellen', 'lacey', 'ada'], hour: 12.75, dinner: 'dunn' }, lola: { scene: 'halloway_house', who: ['grant'], hour: 20 } };
for (const pid of PLAYERS) {
  await ev(id => { const G = __game; G.ui.close(); G.switchTo(id); G.ui.close(); }, pid); await wait(900); await ev(() => __game.ui.close());
  const meName = await ev(() => __game.me().name); T.push('', '', `# As ${meName}`);
  const run = async (title, ids, o = {}) => { T.push('', `### ${title}`); for (const id of ids.filter(x => x !== pid)) { await beside(id, o); await conversation(id, o); } };
  // the street at noon: whoever is about, and some of the cast passing by
  await at('main_street', 12); const st = await here(2); await run('Main Street, noon', st);
  await run('Main Street, noon: the cast passing', ['coco', 'theo', 'celeste', 'isla'].filter(x => !st.includes(x)).slice(0, 3), { bring: 1, act: 'stroll' });
  // a second hello a few minutes later
  await ev(() => __game.skip(6)); await run('Main Street, a few minutes later', [st[0] || 'coco'], { bring: 1, picks: ['Chat'] });
  // Café Lila in the morning: whoever is there, and one of the cast at a table
  await at('cafe_lila', 9.25); const cf = await here(3); await run('Café Lila, morning', cf);
  await run('Café Lila, morning: at a table', ['isla', 'harper'].filter(x => !cf.includes(x)).slice(0, 1), { bring: 1, sit: 1, act: 'sketch' });
  // Saint at midnight
  await at('saint', 24.5); const sn = await here(3); await run('Saint, past midnight', sn, { drunk: 20 });
  await run('Saint: the cast', ['max', 'jules', 'coco'].filter(x => !sn.includes(x)).slice(0, 2), { bring: 1, act: 'dance' });
  // the beach in the afternoon
  await at('beach', 15.5); const bc = await here(3, 18); await run('The beach, afternoon', bc);
  await run('The beach: the cast', ['remy', 'alix', 'saskia'].filter(x => !bc.includes(x)).slice(0, 1), { bring: 1, act: 'lounge' });
  // someone's living room
  const lv = LIVING[pid] || { scene: 'hart_house', who: ['celeste', 'alix'] }; await at(null, 17.5, { scene: lv.scene }); await run(`A living room (${lv.scene}), early evening`, lv.who, { bring: 1, act: 'sit', sit: 1 });
  // the family
  const fm = FAMILY[pid]; if (fm) { await at(null, fm.hour, { scene: fm.scene }); if (fm.dinner) await ev(d => __game.kin?.debug?.dinner?.(d), fm.dinner); await wait(200); await ev(() => __game.ui.close());
    await run(`Family (${fm.scene})`, fm.who, { bring: 1, act: 'eat', sit: 1, picks: ['Chat', 'Ask about their life', 'Chat', 'Compliment them', 'Chat'] }); }
  // the telephone, in the evening, from home
  await at(null, 20.5, { scene: await ev(() => __game.me().def.home.scene) }); T.push('', '### On the telephone');
  for (const id of ['celeste', 'jules', 'remy'].filter(x => x !== pid).slice(0, 2)) await conversation(id, { phone: true, picks: ['Chat', 'Ask about their life', ['Gossip…', 'Ask for the latest'], 'Chat'] });
}
const sum = Object.entries(flags).map(([k, n]) => `${k} ${n}`).join(', ') || 'none';
T.unshift(`# Speech transcript (${TAG}): ${PLAYERS.join(', ')}`, `# slips: ${sum}`, `# page errors: ${errs.length ? errs.slice(0, 5).join(' | ') : 'none'}`);
writeFileSync(`${OUT}/speech-${TAG}.txt`, T.join('\n') + '\n');
console.log(`slips: ${sum}\n${errs.length ? 'ERRORS:\n' + errs.join('\n') : 'no errors'}\ntranscript: ${OUT}/speech-${TAG}.txt`);
await b.close();
