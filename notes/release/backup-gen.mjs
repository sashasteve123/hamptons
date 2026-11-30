// Builds the backup page and two file maps (the Artifact tool takes at most 255 files per publish).
import fs from 'fs'; import path from 'path'; import { execSync } from 'child_process';
const ROOT = '/home/user/three-cities', OUT = process.env.OUT || '/tmp/three-cities-backup'; fs.mkdirSync(OUT, { recursive: true });
const files = execSync('git ls-files', { cwd: ROOT }).toString().trim().split('\n').filter(f => f && f !== 'package-lock.json' && !f.startsWith('tools/moors-src/'));
const commit = execSync('git log -1 --format=%h', { cwd: ROOT }).toString().trim();
const CT = { '.mjs': 'text/javascript', '.js': 'text/javascript', '.py': 'text/plain', '.md': 'text/plain', '.sh': 'text/plain', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '': 'text/plain' };
const map = {}; let total = 0;
for (const f of files) { const ext = path.extname(f), abs = path.join(ROOT, f), sz = fs.statSync(abs).size; total += sz;
  map[f] = CT[ext] && !['.png', '.webp', '.json', '.js'].includes(ext) ? { path: f, contentType: CT[ext] } : { path: f }; }
const keys = Object.keys(map), A = {}, B = {}; keys.forEach((k, i) => ((i < 250 ? A : B)[k] = map[k]));
fs.writeFileSync(OUT + '/files-a.json', JSON.stringify(Object.values(A))); fs.writeFileSync(OUT + '/files-b.json', JSON.stringify(Object.values(B)));
const groups = {}; for (const f of files) { const top = f.includes('/') ? f.split('/').slice(0, f.startsWith('worlds/hamptons/') ? 3 : 2).join('/') : '(root)'; (groups[top] ||= []).push([f, fs.statSync(path.join(ROOT, f)).size]); }
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const kb = n => n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
const html = `<title>Three Cities Source</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600&family=Inter:wght@400;500&family=JetBrains+Mono:wght@400&display=swap">
<style>
/* a quiet archive card: one column, folders as sections, file rows as monospace */
:root { --bg: #f6f3ee; --paper: #fffdf9; --ink: #2b2523; --ink2: #6f6461; --line: #e3dbd2; --accent: #8a5a44;
  --display: 'Fraunces', Georgia, serif; --body: 'Inter', system-ui, sans-serif; --mono: 'JetBrains Mono', ui-monospace, monospace; }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { --bg: #1d1a19; --paper: #252120; --ink: #ede6e0; --ink2: #ab9f99; --line: #3a3331; --accent: #d49a7e; color-scheme: dark } }
:root[data-theme="dark"] { --bg: #1d1a19; --paper: #252120; --ink: #ede6e0; --ink2: #ab9f99; --line: #3a3331; --accent: #d49a7e; color-scheme: dark }
body { background: var(--bg); color: var(--ink); font: 15px/1.6 var(--body); }
main { max-width: 860px; margin: 0 auto; padding-block: 40px 64px; padding-left: max(16px, env(safe-area-inset-left, 0px)); padding-right: max(16px, env(safe-area-inset-right, 0px)); display: grid; gap: 28px; }
h1 { font: 600 clamp(28px, 5vw, 40px)/1.1 var(--display); margin: 0; text-wrap: balance; }
.lede { color: var(--ink2); max-width: 65ch; margin: 8px 0 0; }
.facts { display: flex; flex-wrap: wrap; gap: 8px 24px; font: 13px var(--mono); color: var(--ink2); }
.facts b { color: var(--ink); font-weight: 400; }
section { background: var(--paper); border: 1px solid var(--line); border-radius: 10px; padding: 16px 18px; min-width: 0; }
h2 { font: 500 18px var(--display); margin: 0 0 10px; color: var(--accent); }
ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 2px; }
li { display: flex; justify-content: space-between; gap: 16px; font: 13px/1.5 var(--mono); min-width: 0; }
li a { color: var(--ink); text-decoration: none; overflow-wrap: anywhere; min-width: 0; }
li a:hover, li a:focus-visible { color: var(--accent); text-decoration: underline; outline: none; }
li span { color: var(--ink2); white-space: nowrap; font-variant-numeric: tabular-nums; }
.restore { font-size: 14px; color: var(--ink2); max-width: 65ch; }
.restore code { font: 13px var(--mono); color: var(--ink); }
</style>
<main>
  <header><h1>Three Cities Source</h1>
    <p class="lede">A private backup of the game's source: the engine, the Hamptons world, the painted people art, the build tools and the play-tests. The published game is built from exactly these files.</p></header>
  <div class="facts"><span>Snapshot <b>${commit}</b></span><span>Matches game <b>version ${process.env.VERSION || "?"}</b></span><span><b>${files.length}</b> files</span><span><b>${kb(total)}</b></span></div>
  <p class="restore">To rebuild: download the files keeping their folders exactly as listed, run <code>npm install</code>, then <code>node tools/build.mjs hamptons --min</code>. The game appears in <code>dist/hamptons/</code>.</p>
  ${Object.entries(groups).map(([g, L]) => `<section><h2>${esc(g)}</h2><ul>${L.map(([f, s]) => `<li><a href="${esc(f)}" target="_blank" rel="noopener">${esc(f.slice(g === '(root)' ? 0 : g.length + 1))}</a><span>${kb(s)}</span></li>`).join('')}</ul></section>`).join('\n  ')}
</main>`;
fs.writeFileSync(OUT + '/index.html', html);
console.log(files.length, 'files', kb(total), 'A', Object.keys(A).length, 'B', Object.keys(B).length);
