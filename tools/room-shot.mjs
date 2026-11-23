// Photograph a whole interior: node tools/room-shot.mjs <homeId> <out.png> [hour] [tag]
// Needs the dev server: python3 -m http.server 8765 --bind 127.0.0.1 (from the repo root).
import { execFileSync } from 'child_process';
const [, , id, out, hour = 15, tag = 'x', at = ''] = process.argv; // at: '11,5;20,14' to photograph particular spots
execFileSync('node', ['tools/preview.mjs', 'room', tag], { stdio: 'ignore' });
process.stdout.write(execFileSync('node', ['tools/shot.mjs', `http://127.0.0.1:8765/dist/preview-room-${tag}.html?home=${id}&hour=${hour}${at ? '&at=' + at : ''}`, out, '1480', '900', '600'], { encoding: 'utf8' }));
