// node props.mjs [port]: photographs what their summers leave in the world (arcs props), each from where you'd stand
import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/play.mjs')('playwright');
const port = process.argv[2] || '8765', S = '/tmp/claude-0/-home-user/6baf35b6-edd4-5081-b216-fd84a6495f4c/scratchpad/arcs/shots/props-';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto(`http://127.0.0.1:${port}/dist/hamptons/#debug`); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(3500);
const ev = (f, a) => p.evaluate(f, a), wait = ms => p.waitForTimeout(ms);
await ev(() => { const G = __game, A = G.state.arcs.a; G.endMoment?.(); G.ui.close(); G.jumpTo(11);
  const set = (id, st, end) => { G.arcs.debug.state(id); A[id].st = st; if (end) G.arcs.debug.finish(id, end); };
  set('theo', 2); set('charlie', 1); set('coco', 1); set('luke', 1); set('tatiana', 1); set('remy', 1); set('saskia', 1); set('isla', 0); set('grant', 0); set('max', 2); set('jules', 0); set('dev', 2); set('harper', 0); set('celeste', 0);
  set('isla', 3, 'cafe_wall'); });
const at = async (name, scene, place) => { await ev(([s, pl]) => { const G = __game, me = G.me(); G.ui.close(); if (pl) { const pr = G.arcs.props(s).find(x => x.id === pl); const sc = G.scene(s); let x = 10, y = 10;
    if (pr?.door) { const d = sc.doors.find(q => q.to === pr.door); x = d.x + (pr.dx || 0); y = d.y + 2.5; } else if (pr?.near) { const o = sc.objects.find(q => q.f?.id === pr.near || q.f?.name === pr.near); x = Math.round(o.x / 16) + 1; y = Math.round(o.y / 16) + 2; } else if (pr?.tile) { x = Math.round(pr.tile[0]); y = Math.round(pr.tile[1]) + 3; }
    while (sc.solid?.[y]?.[x] && y < sc.h - 2) y++; G.place(me, s, x, y); } }, [scene, place]); await wait(2600); await p.screenshot({ path: S + name + '.png' });
  const near = await ev(() => __game.arcsUI.props().map(x => x.pr.id).join(',')); console.log(name.padEnd(12), 'props here:', near); };
await at('boathouse', 'east_end', 'theo_hull');
await at('carriage', 'east_end', 'charlie_pram');
await at('boutique', 'east_end', 'coco_card');
await at('cafe-wall', 'bookshop', 'isla_wall');
await at('luke-desk', 'luke_room', 'luke_ms');
await at('cake', 'ballet_cottage', 'tat_cake2');
await at('remy-jar', 'calloway_cottage', 'remy_jar');
await at('dev-table', 'glass_house', 'dev_table');
const menu = await ev(() => { const G = __game, sc = G.scene(G.here()), o = sc.objects.find(q => q.f?.name === 'A table for twelve'); return G.skillMenu(o, []).map(x => x.t).join(' | '); }); console.log('menu of the table for twelve:', menu);
console.log(errs.length ? 'ERRORS:\n' + errs.slice(0, 8).join('\n') : 'no errors'); await b.close();
