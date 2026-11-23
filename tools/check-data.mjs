// Checks a world pack's data for things that don't add up (unknown places, missing beds, doors to
// nowhere). Usage: node tools/check-data.mjs hamptons
import { build } from 'esbuild';
import { writeFileSync, mkdirSync } from 'fs';
import { execFileSync } from 'child_process';
const r = await build({ entryPoints: ['tools/check/run.js'], bundle: true, write: false, platform: 'node', format: 'esm', loader: { '.json': 'json' } });
mkdirSync('dist', { recursive: true }); const file = `dist/check-${process.pid}.mjs`; writeFileSync(file, r.outputFiles[0].text);
try { process.stdout.write(execFileSync('node', [file], { encoding: 'utf8' })); } catch (e) { process.stdout.write(e.stdout || ''); process.exitCode = 1; }
try { (await import('fs')).unlinkSync(file); } catch (e) { }
