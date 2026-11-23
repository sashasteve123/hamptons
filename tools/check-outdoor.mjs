// node tools/check-outdoor.mjs [--dist]  (see tools/check/outdoor.js): the outdoor map, checked
import { build } from 'esbuild'; import { writeFileSync, unlinkSync } from 'fs'; import { execFileSync } from 'child_process';
const r = await build({ entryPoints: ['tools/check/outdoor.js'], bundle: true, write: false, platform: 'node', format: 'esm', loader: { '.json': 'json' }, logLevel: 'error' });
const f = `dist/outdoor-${process.pid}.mjs`; writeFileSync(f, r.outputFiles[0].text);
try { process.stdout.write(execFileSync('node', [f, ...process.argv.slice(2)], { encoding: 'utf8' })); } catch (e) { process.stdout.write((e.stdout || '') + (e.stderr || '')); process.exitCode = e.status || 1; } finally { unlinkSync(f); }
