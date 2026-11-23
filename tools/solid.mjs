// node tools/solid.mjs <homeId>: the home's tiles with furniture-blocked ones marked x (dev tool)
import { build } from 'esbuild'; import { writeFileSync, unlinkSync } from 'fs'; import { execFileSync } from 'child_process';
const r = await build({ stdin: { contents: `import homes from './worlds/hamptons/data/homes.js'; import { buildInterior } from './engine/world/scene.js';
const h = homes.find(x => x.id === process.argv[2]), sc = buildInterior(h, {});
for (let y = 0; y < sc.h; y++) { let r = ''; for (let x = 0; x < sc.w; x++) { const c = h.layout[y][x] || ' '; r += '#W '.includes(c) ? c : sc.solid[y][x] ? 'x' : c; } console.log(String(y).padStart(2), r); }`, resolveDir: process.cwd() }, bundle: true, write: false, platform: 'node', format: 'esm', loader: { '.json': 'json' }, logLevel: 'error' });
const f = `dist/solid-${process.pid}.mjs`; writeFileSync(f, r.outputFiles[0].text); try { process.stdout.write(execFileSync('node', [f, process.argv[2]], { encoding: 'utf8' })); } finally { unlinkSync(f); }
