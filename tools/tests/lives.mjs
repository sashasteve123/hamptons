// Their own lives: fast-forward a few days and log what the cast did without you (and walk in on some of it, with
// screenshots), then the Now card, moods you can see in a room, someone avoiding someone, and the kind-words conversation.
// node lives.mjs [days]
import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/')('playwright');
const S = '/tmp/claude-0/-home-user/6baf35b6-edd4-5081-b216-fd84a6495f4c/scratchpad/', DAYS = +(process.argv[2] || 3);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 760 } });
const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' '))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
await p.goto('http://127.0.0.1:8765/dist/hamptons/#debug'); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(3000); await p.evaluate(() => __game.endMoment?.());
const quiet = () => p.evaluate(() => { document.querySelectorAll('.toast').forEach(e => e.remove()); if (__game.ui.blocking()) __game.ui.close?.(); });
await p.evaluate(() => { const G = __game; G.setSeason('summer'); G.state.weather = 'clear'; window.__said = []; const say0 = G.say; G.say = (q, t) => { window.__said.push([Math.round(G.state.time), q.id, t]); return say0(q, t); };
  G.jumpTo(7.6); window.__t0 = G.state.time; const PAIRS = [['alix', 'celeste'], ['remy', 'saskia'], ['theo', 'jules'], ['grant', 'lola'], ['max', 'dev'], ['luke', 'alix'], ['coco', 'saskia'], ['celeste', 'theo'], ['isla', 'harper'], ['max', 'lola']];
  window.__rel0 = Object.fromEntries(PAIRS.map(([a, b]) => [a + '>' + b, [Math.round(G.social.rel(a, b).f), Math.round(G.social.rel(a, b).r), Math.round(G.social.rel(b, a).f), Math.round(G.social.rel(b, a).r)]])); });
await p.waitForTimeout(1200);
const T0 = Date.now(); let ticks = 0; const t0 = await p.evaluate(() => __game.state.time); const end = t0 + DAYS * 1440; const visited = new Set(); let shots = 0;
const fast = () => p.evaluate(() => { const G = __game; G.state.settings.dayMinutes = 1; G.place(G.me(), G.me().def.home.scene, ...(() => { const sc = G.scene(G.me().def.home.scene), b = sc.spots[G.me().def.home.bed]; return [b[0], b[1] + 2]; })()); });
await fast();
while (true) {
  const st = await p.evaluate(() => { const G = __game, L = G.outings.debug.list(); return { t: G.state.time, on: L.filter(o => o.state === 'on' && G.state.time - o.at > 18 && o.until - G.state.time > 25).map(o => ({ id: o.id, k: o.k, who: o.who, place: o.place })) }; });
  if (st.t >= end) break;
  const o = st.on.find(o => !visited.has(o.id));
  if (o && shots < 7 && !['sail'].includes(o.k)) { visited.add(o.id); shots++;
    const info = await p.evaluate(o => { const G = __game; G.state.settings.dayMinutes = 45; const a = G.people[o.who[0]], g = a.goal || {}; const pl = G.places[o.place], sc = G.scene(pl.scene);
      let x = g.x ?? 0, y = (g.y ?? 0) + 3; if (sc && !(sc.solid[y]?.[x] === false)) { for (let r = 1; r < 6; r++) { if (sc.solid[y + r]?.[x] === false) { y += r; break; } if (sc.solid[y - r]?.[x] === false) { y -= r; break; } } }
      G.place(G.me(), pl.scene, x, y); return [o.k, o.who.join('+'), pl.name]; }, o);
    await p.waitForTimeout(9000); await quiet();
    const seen = await p.evaluate(o => { const G = __game; return o.who.map(id => { const q = G.people[id]; return `${id}:${q.scene === G.here() ? 'here' : 'away'} ${q.pose}/${q.face}${q.moving ? ' walking' : ''} mood=${G.moods.of(q)?.k || '-'}`; }).join(', ') + ' | ' + G.clock?.clockStr?.(); }, o);
    const file = `${S}lives-walkin-${shots}-${o.k}.png`; await p.screenshot({ path: file });
    console.log(`WALK IN #${shots}: ${info[0]} ${info[1]} at ${info[2]} -> ${seen}\n  ${file}`);
    await p.waitForTimeout(6000); await p.screenshot({ path: file.replace('.png', 'b.png') }); await fast(); }
  await p.waitForTimeout(800); await p.evaluate(() => { const G = __game; if (G.ui.blocking()) { G.ui.close?.(); document.querySelector('.dlg .choices button:last-child')?.click(); } G.paused = false; });
  if (Date.now() - T0 > 560000) { console.log('(stopped early: real time)'); break; }
  if (++ticks % 40 === 0) console.log('... day ' + await p.evaluate(() => (Math.floor(__game.state.time / 1440) - Math.floor(window.__t0 / 1440) + 1) + ' ' + __game.clock?.clockStr?.()));
}
await p.evaluate(() => { __game.state.settings.dayMinutes = 45; });
const rep = await p.evaluate(() => { const G = __game, P = id => G.people[id]?.short || id, W = t => 'day ' + (Math.floor(t / 1440) - Math.floor(window.__t0 / 1440) + 1) + ' ' + String(Math.floor(t % 1440 / 60)).padStart(2, '0') + ':' + String(Math.round(t % 60)).padStart(2, '0');
  const log = G.outings.debug.log().map(e => `${W(e.t)}: ${e.k === 'outing' ? 'out' : e.k} · ${P(e.a)} & ${P(e.b)} · ${G.outings.kinds[e.o]?.what || e.o} at ${G.places[e.p]?.name}${e.over ? ' (over ' + e.over + ')' : ''}`);
  const plans = G.outings.debug.list().map(o => `${o.state} ${o.k} ${o.who.join('+')} ${G.places[o.place]?.name} ${W(o.at)}`);
  const rel = Object.entries(window.__rel0).map(([k, v]) => { const [a, b] = k.split('>'), now = [G.social.rel(a, b).f, G.social.rel(a, b).r, G.social.rel(b, a).f, G.social.rel(b, a).r].map(Math.round); return `${k}: f ${v[0]}→${now[0]} / ${v[2]}→${now[2]} (back), r ${v[1]}→${now[1]} / ${v[3]}→${now[3]}${G.social.rel(a, b).dating ? ' dating' : ''}${G.social.rel(a, b).kissed ? ' kissed' : ''}`; });
  const moods = Object.values(G.people).filter(q => q.core).map(q => `${q.short}:${G.moods.of(q)?.k || '-'}`).join(' ');
  const ev = (G.state.life?.ev || []).filter(e => e.o).map(e => `${e.k} ${P(e.a)}+${P(e.b)} @${e.p}`);
  const rum = (G.state.rumours || []).slice(-8).map(r => r.text);
  return { log, plans, rel, moods, ev, rum, said: window.__said.slice(-24).map(s => `${W(s[0])} ${P(s[1])}: ${s[2]}`), feuds: Object.keys(G.state.outings.feud || {}), hearts: G.state.outings.hearts, at: W(G.state.time) }; });
console.log('\n== WHAT THE CAST DID (log, up to ' + rep.at + ') ==\n' + rep.log.join('\n'));
console.log('\n== PLANS (last) ==\n' + rep.plans.join('\n'));
console.log('\n== FEELINGS, before → after ==\n' + rep.rel.join('\n'));
console.log('\n== MOODS NOW == ' + rep.moods + '\n== FEUDS == ' + rep.feuds.join(', ') + '\n== HEARTS == ' + JSON.stringify(rep.hearts));
console.log('\n== FOR THE TOWN TO OVERHEAR (state.life.ev) ==\n' + rep.ev.join('\n'));
console.log('\n== RUMOURS (last 8) ==\n' + rep.rum.join('\n'));
console.log('\n== WHAT YOU HEARD THEM SAY (last 24) ==\n' + rep.said.join('\n'));

// ---- an outing that someone you like is on: the Now card ----
await p.evaluate(() => { const G = __game, m = G.me(); Object.assign(m, { food: 90, energy: 90, fresh: 90, mood: 70 }); G.jumpTo(12.4); G.outings.debug.force('lunch', ['celeste', 'theo'], 0); G.social.rel('alix', 'celeste').f = Math.max(60, G.social.rel('alix', 'celeste').f); G.place(m, 'east_end', 60, 20); });
await p.waitForTimeout(6000); await quiet(); await p.waitForTimeout(1500);
console.log('\n== NOW CARD == ' + await p.evaluate(() => [...document.querySelectorAll('.nl')].map(e => e.innerText.replace(/\n/g, ' · ')).join(' | ')));
await p.screenshot({ path: S + 'lives-now.png' }); console.log('  ' + S + 'lives-now.png');

// ---- moods in a room: hungover with sunglasses, heartbroken head down, angry arms folded and turned away, in love ----
await p.evaluate(() => { const G = __game; G.jumpTo(15); G.state.settings.names = 'off'; const sc = 'bookshop'; for (const q of Object.values(G.people)) if (q.scene === sc && !q.playing) q.scene = null;
  const put = (id, x, y, face) => { const q = G.people[id]; Object.assign(q, { scene: sc, x: x * 16 + 8, y: y * 16 + 12, face, pose: 'stand', moving: false, hold: 'test', path: null, route: null, goal: { scene: sc, x, y, pose: 'stand', act: 'wait' } }); };
  G.outings.debug.row('coco', 'saskia'); G.moods.feel('theo', 'hungover', 3); G.moods.feel('isla', 'heartbroken', 10, 'harper'); G.moods.feel('remy', 'love', 10, 'charlie'); G.moods.feel('celeste', 'happy', 4);
  put('theo', 15, 7, 'down'); put('coco', 17, 7, 'down'); put('saskia', 19, 7, 'left'); put('isla', 15, 9, 'down'); put('remy', 17, 9, 'down'); put('celeste', 19, 9, 'down');
  G.place(G.me(), sc, 17, 4); G.state.settings.zoom = 1.15; for (const id of ['theo', 'isla', 'remy', 'coco', 'saskia', 'celeste']) G.people[id]._moodT = 0; });
await p.waitForTimeout(5000); await quiet();
console.log('\n== MOODS IN THE ROOM ==\n  ' + await p.evaluate(() => ['theo', 'isla', 'remy', 'coco', 'saskia', 'celeste'].map(id => { const q = __game.people[id], m = __game.moods.of(q); return `${id}: ${m?.k || '-'}${m?.w ? ' (' + m.w + ')' : ''} look=${JSON.stringify(q._ml)} pace=${q._pace} face=${q.face}`; }).join('\n  ')));
await p.screenshot({ path: S + 'lives-moods-room.png' }); console.log('  ' + S + 'lives-moods-room.png');
for (const id of ['coco', 'isla', 'theo', 'remy', 'celeste', 'saskia']) await p.evaluate(id => { __game.people[id].hold = null; }, id);
// avoiding: Max and Dev have just had words at the library bar; Dev walks in: Max leaves the room
await p.evaluate(() => { const G = __game; G.jumpTo(21.2); G.state.settings.names = 'near'; G.outings.debug.row('max', 'dev'); const m = G.people.max, d = G.people.dev;
  Object.assign(m, { scene: 'dune_club', x: 9 * 16 + 8, y: 19 * 16 + 12, face: 'down', pose: 'stand', moving: false, path: null, route: null, hold: null, mind: null, goal: { scene: 'dune_club', x: 9, y: 19, pose: 'stand', place: 'dune_club_bar', act: 'drink' }, goalKey: 'test' });
  Object.assign(d, { scene: 'dune_club', x: 6 * 16 + 8, y: 20 * 16 + 12, face: 'right', pose: 'stand', moving: false, hold: 'test' }); G.place(G.me(), 'dune_club', 8, 21); G.state.moods.left = {}; m._moodT = 0; });
await p.waitForTimeout(6000);
console.log('\n== AVOIDING == max: ' + await p.evaluate(() => { const q = __game.people.max, m = __game.moods.of(q); return `${m?.k} (${m?.w}) now ${q.scene} ${q.moving ? 'walking out' : ''} going to ${q.goal?.place} (${q.mind?.why?.kind}, from ${q.mind?.why?.who})`; }));
await p.screenshot({ path: S + 'lives-avoid.png' }); console.log('  ' + S + 'lives-avoid.png');
await p.evaluate(() => { __game.people.dev.hold = null; });

// a kiss you happen to see: Remy and Saskia (the bible: she falls for Remy), at the ice cream stand after dark; then they go
await p.evaluate(() => { const G = __game; G.jumpTo(21); const s = G.state.outings; s.hearts['remy|saskia'] = { n: 2 }; G.social.rel('remy', 'saskia').r = 70; G.social.rel('saskia', 'remy').r = 50; G.social.rel('remy', 'saskia').f = 50; G.social.rel('saskia', 'remy').f = 50;
  const o = G.outings.debug.force('icecream', ['remy', 'saskia'], 0); window.__ko = o.id; G.place(G.me(), 'east_end', 56, 5); G.calm.reset?.(); });
await p.waitForTimeout(26000); await quiet();
await p.evaluate(() => { const G = __game, o = G.outings.debug.list().find(o => o.id === window.__ko); if (o) o.until = G.state.time + 1; G.calm.reset?.(); if (G.state.drama) G.state.drama.lastT = -1e9; });
await p.waitForTimeout(2500); await p.screenshot({ path: S + 'lives-kiss.png' });
console.log('\n== A KISS == ' + await p.evaluate(() => { const G = __game, o = G.outings.debug.list().find(o => o.id === window.__ko), r = G.social.rel('remy', 'saskia'); return `outcome ${o?.out}, dating ${!!r.dating}, kissed ${!!r.kissed}, remy ${G.people.remy.scene === G.here() ? 'here' : 'away'} pair=${G.people.remy.pair?.kind || '-'}`; }) + '\n  ' + S + 'lives-kiss.png');

// ---- kind words: Celeste is sad; you notice ----
await p.evaluate(() => { const G = __game; G.state.settings.zoom = 1; G.state.settings.names = 'near'; G.state.moods.ep.celeste = []; const c = G.people.celeste; Object.assign(c, { scene: G.here(), x: G.me().x + 20, y: G.me().y, pose: 'stand', moving: false, hold: 'test' }); G.moods.feel('celeste', 'sad', 6); c._moodT = 0; window.__k0 = [G.social.rel('celeste', 'alix').f, Math.round(c.mood)]; G.social.talk(c); });
await p.waitForTimeout(1200);
const clickText = async (re) => { for (let i = 0; i < 6; i++) { const ok = await p.evaluate(src => { const re = new RegExp(src); const b = [...document.querySelectorAll('.dlg .choices button')].find(x => re.test(x.innerText)); if (b) { b.click(); return true; } const box = document.querySelector('.dlg .box'); if (document.querySelector('.dlg .more') && box) box.click(); return false; }, re.source); if (ok) return true; await p.waitForTimeout(400); } return false; };
const choices = async () => p.evaluate(() => [...document.querySelectorAll('.dlg .choices button')].map(x => x.innerText).join(' / '));
const said = async () => p.evaluate(() => (document.querySelector('.dlg')?.innerText || '').split('\n').filter(Boolean).slice(0, 3).join(' | '));
for (let i = 0; i < 3 && !(await choices()); i++) { await p.evaluate(() => document.querySelector('.dlg .box')?.click()); await p.waitForTimeout(400); }
await p.screenshot({ path: S + 'lives-kind-1.png' }); console.log('\n== KIND WORDS ==\n  menu: ' + await choices() + '\n  ' + S + 'lives-kind-1.png');
console.log('  you: ' + (await clickText(/far away|gone quiet/) ? 'noticed' : 'NOT FOUND')); await p.waitForTimeout(700);
for (let i = 0; i < 3 && !(await choices()).includes('Sit with'); i++) { await p.evaluate(() => document.querySelector('.dlg .box')?.click()); await p.waitForTimeout(500); }
console.log('  she: ' + await said() + '\n  options: ' + await choices()); await p.screenshot({ path: S + 'lives-kind-2.png' }); console.log('  ' + S + 'lives-kind-2.png');
console.log('  kind: ' + await clickText(/Sit with|don't have to be fine/)); await p.waitForTimeout(700);
for (let i = 0; i < 2; i++) { console.log('  > ' + await said()); await p.evaluate(() => document.querySelector('.dlg .box')?.click()); await p.waitForTimeout(500); }
await p.screenshot({ path: S + 'lives-kind-3.png' }); console.log('  ' + S + 'lives-kind-3.png');
console.log('  Celeste toward you (friendship, mood): ' + JSON.stringify(await p.evaluate(() => [window.__k0, [__game.social.rel('celeste', 'alix').f, Math.round(__game.people.celeste.mood)]])));
// the wrong words cost a little
await p.evaluate(() => { const G = __game; G.ui.close?.(); G.state.moods.ep.theo = []; G.moods.feel('theo', 'angry', 3, 'jules'); const c = G.people.theo; Object.assign(c, { scene: G.here(), x: G.me().x - 20, y: G.me().y, pose: 'stand', moving: false, hold: 'test' }); c._moodT = 0; window.__k1 = G.social.rel('theo', 'alix').f; G.social.talk(c); });
await p.waitForTimeout(1000); await clickText(/put you in this mood|What happened/); await p.waitForTimeout(600);
for (let i = 0; i < 3 && !(await choices()).includes('overreacting'); i++) { await p.evaluate(() => document.querySelector('.dlg .box')?.click()); await p.waitForTimeout(500); }
console.log('  Theo (angry) options: ' + await choices()); await clickText(/overreacting/); await p.waitForTimeout(600); await p.screenshot({ path: S + 'lives-kind-4.png' });
console.log('  > ' + await said() + '\n  Theo toward you: ' + await p.evaluate(() => [window.__k1, __game.social.rel('theo', 'alix').f].join(' → ')) + '\n  ' + S + 'lives-kind-4.png');
console.log(errs.length ? '\nERRORS\n' + [...new Set(errs)].slice(0, 12).join('\n') : '\nno errors'); await b.close();
