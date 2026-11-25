import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/')('playwright');
const S = '/tmp/claude-0/-home-user/6baf35b6-edd4-5081-b216-fd84a6495f4c/scratchpad/dt-';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1])); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('http://127.0.0.1:8765/dist/hamptons/#debug'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(1500); await p.click('[data-s]');
await p.waitForTimeout(4500); await p.screenshot({ path: S + 'opening.png' });
await p.waitForTimeout(24000); console.log('notes after opening (a new game: the Monday of the summer week; the rest of the post comes one at a time):', await p.evaluate(() => __game.clock.weekdayName() + ' ' + __game.clock.clockStr() + ' · ' + __game.notes.box().map(n => (n.from || 'unsigned') + (n.invite ? ' [' + n.invite.what + ' ' + __game.when(n.invite.at) + ']' : '') + ': ' + n.text.slice(0, 60)).join(' | ')));
// switching to someone else must not throw
await p.evaluate(() => __game.switchTo?.('celeste')); await p.waitForTimeout(1500); await p.evaluate(() => __game.switchTo?.('alix')); await p.waitForTimeout(1500);
// a vignette: the first indoor one whose hours fit, staged with Alix in the room
const v = await p.evaluate(() => { const G = __game, D = G.world.drama, v = D.vignettes.find(v => !v.after && !v.season && v.at && G.world.places.find(p => p.id === v.at)?.scene !== 'east_end' && !(v.days)); if (!v) return null;
  const pl = G.world.places.find(p => p.id === v.at); G.setSeason('summer'); G.jumpTo((v.hours ? v.hours[0] : 14) + .3); G.state.drama.lastT = -1e9;
  const sc = G.scene(pl.scene), sp = pl.spots.map(s => Array.isArray(s) ? s : sc.spots?.[s]).filter(Boolean)[0]; G.place(G.me(), pl.scene, sp[0] + 3, sp[1] + 1); return v.id + ' @ ' + v.at + ' ' + JSON.stringify(v.hours); });
console.log('vignette', v);
for (let i = 0; i < 40; i++) { await p.waitForTimeout(1500); const st = await p.evaluate(() => { const L = __game.drama.live(); return L ? (L.stage ? 'staging' : 'beat ' + L.i) : 'none'; }); if (i % 3 === 0 || st.startsWith('beat 1')) console.log(i, st); if (st === 'beat 1') await p.screenshot({ path: S + 'scene.png' }); if (st === 'none' && i > 3) break; }
console.log('watched flags:', await p.evaluate(() => Object.keys(__game.state.flags).filter(k => k.startsWith('saw_')).join(',')));
console.log(errs.length ? 'ERRORS ' + [...new Set(errs)].slice(0, 6).join('\n') : 'no errors'); await b.close();
