// Checks a world pack's lines for slips a careful reader would catch (TALK). Usage: node tools/check-lines.mjs [hamptons] [--all]
//  - the same line said by different people (a line of one person's own said by another, or a shared pool that two people
//    could say in one scene), long lines only;
//  - time words where they can't be true: a venue's greetings for every hour it is open (some line must fit each hour, by
//    the world's own lines.nature.sense hours), and pools keyed by a part of the day (morning, evening, wake...) whose lines
//    name another;
//  - placeholders: one used only once or twice in the whole pack (a typo?), braces that don't close, a name placeholder
//    beside a hard-coded he/she (pronouns come from data: {they} {them} {their}, {he} {him} {his});
//  - words that don't fit everyone: a role's or a shared pool's line that calls the one spoken to "man", "girl", "ladies";
//  - notes that sign themselves twice ("— G.H. — G.H.", "Yours, Charlie" and then "— Charlie").
// Exit code 1 when an error is found; warnings are listed (with --all, every one).
import { build } from 'esbuild';
import { writeFileSync, mkdirSync, unlinkSync } from 'fs';
const name = process.argv.slice(2).find(a => !a.startsWith('--')) || 'hamptons', ALL = process.argv.includes('--all');
const r = await build({ stdin: { contents: `export { default } from './worlds/${name}/world.js';`, resolveDir: '.', loader: 'js' }, bundle: true, write: false, platform: 'node', format: 'esm', loader: { '.json': 'json' }, logLevel: 'silent' });
mkdirSync('dist', { recursive: true }); const file = `dist/check-lines-${process.pid}.mjs`; writeFileSync(file, r.outputFiles[0].text);
const world = (await import('../' + file)).default; try { unlinkSync(file); } catch (e) { }

const errors = [], warns = [], err = m => errors.push(m), warn = m => warns.push(m);
// ---- every line, with where it lives and who could say it ----
const SKIP_TOP = new Set(['map', 'homes', 'palette', 'cast', 'ambient', 'sound', 'catalogue', 'cooking', 'shop', 'places', 'where', 'wildlife', 'weather', 'calendar', 'money', 'fonts', 'routineVariety', 'roleNames', 'eveningOut', 'dayOff', 'events', 'plans', 'start', 'relations']);
const SKIP_KEY = new Set(['id', 'name', 'short', 'role', 'title', 'group', 'color', 'look', 'wardrobe', 'routine', 'hairStyles', 'makeup', 'traits', 'personality', 'likes', 'home', 'objects', 'props', 'prop', 'spots', 'match', 'sense', 'kinTie', 're', 'scene', 'scenes', 'place', 'places', 'at', 'layers', 'style', 'kind', 'k', 'c', 'c2', 'icon', 'label', 'when', 'tags', 'who', 'with', 'from', 'to', 'flag', 'sets', 'if', 'need', 'skip', 'roles', 'people', 'members', 'mood', 'plan', 'what', 'n', 'd', 'desc', 'menu', 'staff', 'room', 'acts', 'furniture', 'decor', 'onlyAt', 'askedBeen']);
const lines = [];
const PER_PERSON = ['voices', 'people', 'arcs'];
function walk(v, path, who) {
  if (typeof v === 'string') { if (v.length > 2 && /[a-z]/.test(v) && /\s/.test(v)) lines.push({ t: v, path: path.join('.'), who }); return; }
  if (Array.isArray(v)) { v.forEach((x, i) => walk(x, [...path, i], who)); return; }
  if (!v || typeof v !== 'object') return;
  if (typeof v.t === 'string' && Object.keys(v).length <= 12) { walk(v.t, [...path, 't'], who); for (const k of ['say', 'reply', 'react', 'line', 'lines', 'a', 'g']) if (v[k]) walk(v[k], [...path, k], who); return; }
  for (const [k, x] of Object.entries(v)) {
    if (SKIP_KEY.has(k) && !((k === 'people' || k === 'roles') && x && typeof x === 'object' && !Array.isArray(x))) continue;
    let w = who; if (PER_PERSON.includes(path.at(-1)) && /^[a-z_]+$/.test(k) && people.has(k)) w = k; if (path.at(-1) === 'roles' && (path.includes('converse') || path.includes('lore'))) w = 'role:' + k;
    walk(x, [...path, k], w); }
}
const people = new Set([...(world.characters || []).map(c => c.id), ...(world.background || []).map(c => c.id)]);
for (const [k, v] of Object.entries(world)) { if (SKIP_TOP.has(k)) continue;
  if (k === 'characters' || k === 'background') { for (const p of v) { walk(p.voice || {}, [k, p.id, 'voice'], p.id); walk(p.lines || [], [k, p.id, 'lines'], p.id); } continue; }
  if (k === 'roles') { for (const [rid, rr] of Object.entries(v.roles || v)) walk(rr?.lines || rr?.chat || [], ['roles', rid], 'role:' + rid); continue; }
  walk(v, [k], null); }
const norm = t => t.toLowerCase().replace(/["“”'’]/g, '').replace(/[^a-z0-9{}? ]+/g, ' ').replace(/\s+/g, ' ').trim();

// ---- 1. the same line, different people ----
{ const by = new Map(); for (const l of lines) { const n = norm(l.t); if (n.length < 28) continue; if (!by.has(n)) by.set(n, []); by.get(n).push(l); }
  for (const [n, ls] of by) { const who = new Set(ls.map(l => l.who || 'shared:' + l.path.split('.').slice(0, 2).join('.'))); if (who.size < 2) continue;
    const named = [...who].filter(w => !w.startsWith('shared:')); const msg = `the same line for ${[...who].join(', ')}: "${ls[0].t.slice(0, 90)}"  (${ls.map(l => l.path).join(' ; ')})`;
    if (named.length >= 2) err(msg); else warn(msg); } }
// a shared pool that one speaker might say twice in a scene: a short pool with a near-twin inside it
{ const pools = new Map(); for (const l of lines) { const p = l.path.replace(/\.\d+(\.t)?$/, ''); if (!pools.has(p)) pools.set(p, []); pools.get(p).push(l); }
  for (const [p, ls] of pools) { const seen = new Map(); for (const l of ls) { const n = norm(l.t); if (seen.has(n)) err(`${p}: the same line twice: "${l.t.slice(0, 80)}"`); seen.set(n, 1); } } }

// ---- 2. time words where they can't be true ----
const SENSE = world.lines?.nature?.sense || {}, HOURS = [...(SENSE.hours || [])].map(([re, a, b]) => [new RegExp(re, 'i'), a, b]);
const IN = (h, a, b) => (a <= b ? h >= a && h < b : h >= a || h < b);
const fitsHour = (t, h) => HOURS.every(([re, a, b]) => !re.test(t) || IN(h, a, b));
const fill = t => t.replace(/\{\w+\}/g, 'X');
// a venue's greeting must fit every hour it is open; a line that fits none of them is a slip
for (const [pid, d] of Object.entries(world.venues?.menus || {})) {
  const pl = (world.places || []).find(p => p.id === pid), open = pl?.open || d.open || [0, 24], words = d.words || {};
  for (const k of ['greet', 'seat', 'serve', 'bill', 'order', 'best', 'inner']) { const ls = [].concat(words[k] || []).filter(x => typeof x === 'string'); if (!ls.length) continue;
    const hours = []; for (let h = open[0]; h < (open[1] > open[0] ? open[1] : open[1] + 24); h += .5) hours.push(h % 24);
    for (const t of ls) if (!hours.some(h => fitsHour(fill(t), h))) err(`venue ${pid} ${k}: "${t}" fits none of its hours (${open.join('–')})`);
    if (k === 'greet' || k === 'seat' || k === 'serve' || k === 'bill') { const bare = hours.filter(h => !ls.some(t => fitsHour(fill(t), h))); if (bare.length) err(`venue ${pid} ${k}: no line fits ${bare.slice(0, 4).map(h => h + 'h').join(', ')}${bare.length > 4 ? '…' : ''}`); } } }
// a plan's lines are said when it ends (the start hours it is offered at, plus its minutes): they must fit each of those hours
for (const k of world.plans || []) for (const side of ['friends', 'date']) for (const t of [].concat(k[side] || [])) { const ends = (k.hours || []).map(h => (h + (k.mins || 90) / 60) % 24);
  const bad = ends.filter(h => !fitsHour(fill(t), h)); if (bad.length) err(`plans ${k.id}.${side}: "${t.slice(0, 70)}" doesn't fit when it ends (${bad.map(h => h.toFixed(1) + 'h').join(', ')})`);
  if (/\bat (one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|noon|midnight)\b/i.test(t) && ends.length > 1) warn(`plans ${k.id}.${side}: names a clock hour, but it ends at ${ends.map(h => h.toFixed(1)).join(', ')}: "${t.slice(0, 70)}"`); }
// pools keyed by a part of the day
const PART = { morning: [5, 12], wake: [5, 13], dawn: [4, 9], breakfast: [5.5, 11.5], afternoon: [12, 17.5], lunch: [11, 15.5], evening: [17, 23], dinner: [17, 23.5], night: [20, 5], late: [22, 5], midnight: [23, 3] };
for (const l of lines) { const keys = l.path.split('.').filter(k => PART[k]); if (!keys.length) continue; const [a, b] = PART[keys.at(-1)], hs = []; for (let h = a; h !== b; h = (h + .5) % 24) { hs.push(h); if (hs.length > 48) break; }
  if (!hs.some(h => fitsHour(fill(l.t), h))) err(`${l.path}: a "${keys.at(-1)}" line names another hour: "${l.t.slice(0, 90)}"`); }
// a line that names a weekday, in a pool with no day of its own, can be said on the very day (or after it)
const DAYS = /\b(?:on|this|next|last) (Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b/;
for (const l of lines) if (DAYS.test(l.t) && !/drama|nights|arcs|invite|notes|plan|letters|ahead/.test(l.path)) warn(`${l.path}: names a weekday (the engine drops it on that day): "${l.t.slice(0, 80)}"`);

// ---- 3. placeholders ----
const lev = (a, b) => { const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; };
{ const count = new Map(); for (const l of lines) for (const m of l.t.matchAll(/\{(\w+)\}/g)) count.set(m[1], (count.get(m[1]) || 0) + 1);
  for (const l of lines) { if ((l.t.match(/\{/g) || []).length !== (l.t.match(/\}/g) || []).length) err(`${l.path}: unbalanced braces: "${l.t.slice(0, 80)}"`);
    for (const m of l.t.matchAll(/\{(\w+)\}/g)) { const k = m[1]; if (count.get(k) > 1) continue; const near = [...count].find(([o, c]) => c >= 5 && o !== k && lev(o.toLowerCase(), k.toLowerCase()) <= (k.length > 4 ? 2 : 1)); if (near && !/^[A-Z]/.test(k)) warn(`${l.path}: {${k}} is used once in the pack; a typo for {${near[0]}}? "${l.t.slice(0, 80)}"`); }
    // someone named by a placeholder, and a hard-coded he/she beside it in the same sentence
    for (const s of l.t.split(/(?<=[.!?])\s+/)) if (/\{(a|b|x|y|w|who|other|o)\}/.test(s) && /\b(he|she|his|hers|him|himself|herself)\b/i.test(s.replace(/\{\w+\}/g, ''))) warn(`${l.path}: a hard-coded pronoun beside a name placeholder (use {they}/{he}...): "${s.slice(0, 90)}"`); } }

// a placeholder that starts a sentence in lower case, where the pack has a capitalised one ({what}. → {What}.)
for (const l of lines) for (const m of l.t.matchAll(/(?:^|[.!?]\s+)\{([a-z]\w*)\}/g)) { const C = m[1][0].toUpperCase() + m[1].slice(1); if (lines.some(x => x.t.includes('{' + C + '}')) && !/^(name|me|who|a|b|x|y|w|p|o|other|n)$/.test(m[1])) warn(`${l.path}: {${m[1]}} starts a sentence; {${C}} reads right (unless the code capitalises it): "${l.t.slice(0, 80)}"`); }
// ---- 4. words that don't fit everyone spoken to ----
const VOC = /(?:^|[,.!?]\s*)(?:hey,? )?(man|girl|bro|dude|son|lady|ladies|gentlemen|boys|sir|ma'am|madam)\b[,.!?]|,\s*(man|girl|bro|dude|son|lady|sir|ma'am|madam)[.!?]?$/i;
for (const l of lines) if (VOC.test(l.t) && !/inner|coin|scene|beats|vignette|desc/.test(l.path)) warn(`${l.path}: calls the one spoken to "${(l.t.match(VOC)[1] || l.t.match(VOC)[2])}": "${l.t.slice(0, 80)}"`);

// ---- 5. notes signed twice ----
const SIGN = /(?:—\s*[A-Z][\w.' ]{0,20}|\b(?:Yours|Love|Always|Ever yours)\b[^\n]{0,24})\s*$/;
for (const l of lines) { if (/—\s*[A-Z][\w.]{0,12}\s*—\s*[A-Z][\w.]{0,12}\s*$/.test(l.t)) err(`${l.path}: signed twice: "${l.t.slice(-40)}"`);
  if (/(?:notes|note|letters|step|remember|text)(\.|$)/.test(l.path) && /\b(?:Yours|Love|Always),? [A-Z][a-z]+\.?\s*$/.test(l.t) && !/—/.test(l.t.slice(-30))) warn(`${l.path}: ends "Yours, X" (the engine keeps it as the signature): "${l.t.slice(-40)}"`); }

// ---- 6. CHILL: the shown lines (world.chill): what happens, never what is said; everyone's pronouns; every act's lists ----
if (world.chill) { const C = world.chill, OK = new Set(['who', 'Who', 'they', 'They', 'them', 'Them', 'their', 'Their', 'theirs', 'Theirs', 'topic', 'life', 'x', 'what', 'What']);
  const each = (v, path, f) => { if (typeof v === 'string') f(v, path); else if (Array.isArray(v)) v.forEach((x, i) => each(typeof x === 'object' && x?.t ? x.t : x, path, f)); };
  for (const [act, A] of Object.entries(C.acts || {})) { for (const [k, v] of Object.entries(A)) { if (k === 'emote') continue;
      each(v, `chill.acts.${act}.${k}`, (t, p) => { for (const m of t.matchAll(/\{(\w+)\}/g)) if (!OK.has(m[1])) err(`${p}: unknown placeholder {${m[1]}}: "${t}"`);
        if (/["“”]/.test(t) && act !== 'sloane') err(`${p}: a shown line has words in quotes (they belong in the quote): "${t}"`);
        if (/\b(he|she|his|her|hers|him)\b/i.test(t.replace(/\{\w+\}/g, ''))) err(`${p}: a hard-coded he/she (use {they} {them} {their}): "${t}"`);
        if (t.split(/\s+/).length > 22) warn(`${p}: a long shown line (${t.split(/\s+/).length} words): "${t}"`); }); }
    for (const k of Object.keys(A.emote || {})) if (!A[k]) err(`chill.acts.${act}: an emote for "${k}" but no lines`); }
  for (const t of ['warm', 'tease', 'honest', 'cool']) if (!C.tones?.[t]) err(`chill.tones: no words for the ${t} answer`);
  for (const st of ['stranger', 'known', 'friend', 'close', 'love', 'rival', 'again']) if (!C.acts?.hello?.[st]) err(`chill.acts.hello: no lines for "${st}"`); }

console.log(`check-lines ${name}: ${lines.length} lines read`);
for (const e of errors) console.log('ERROR ' + e);
const W = ALL ? warns : warns.slice(0, 40); for (const w of W) console.log('warn  ' + w); if (!ALL && warns.length > W.length) console.log(`… and ${warns.length - W.length} more warnings (--all)`);
console.log(`${errors.length} errors, ${warns.length} warnings`);
process.exitCode = errors.length ? 1 : 0;
