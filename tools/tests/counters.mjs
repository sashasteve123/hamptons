// node tools/tests/counters.mjs [port] [days] [venueRegex] [startDay]
// STAFF: is whoever is on shift at their post, as any camera arriving at any moment would see it? For every venue (menus.js) and
// shop (shop.js stores), every 30 game minutes of its open hours over `days` days (default 2, from the next Monday): the clock
// is skipped to that time with the camera elsewhere, then the camera walks in fresh and waits a random 2-20 seconds (the moment
// you'd look), and each person on shift there is sampled: at their post (standing within a tile of their work spot behind the
// counter, not walking) or away (serving, walking, elsewhere in the room). Prints % at post per venue and overall (target 85%+),
// the worst moments, and "no errors". Exit 1 if a venue is under the target.
import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/')('playwright');
const port = process.argv[2] || '8765', DAYS = +(process.argv[3] || 2), RX = new RegExp(process.argv[4] || '.'), TARGET = 85;
const b = await chromium.launch(); let p; const errs = [];
const ev = (f, a) => p.evaluate(f, a);
const fresh = async () => { if (p) await p.close(); p = await b.newPage({ viewport: { width: 1000, height: 620 } }); p.on('pageerror', e => errs.push(e.message)); // a new game for each place (the clock only goes forward)
  await p.goto(`http://127.0.0.1:${port}/dist/hamptons/#debug`); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(3000);
  return ev(() => { const G = __game; G.endMoment?.(); G.setSeason('summer'); G.state.weather = 'clear'; G.switchTo('henrietta'); return Math.ceil((G.clock.dayIndex() + 1) / 7) * 7; }); };
let day0 = await fresh(); if (process.argv[5]) day0 = +process.argv[5];
const defs = await ev(() => __game.venues.defs.map(d => ({ id: d.id, type: d.type, scene: d.scene, open: __game.venues.hoursOf(d) })));
let first = true;
const goTo = t => ev(t => { const G = __game; G.place(G.me(), 'hardware', 4, 6); const top = () => { for (const q of Object.values(G.people)) if (!q.playing) for (const k of ['food', 'energy', 'fresh', 'social', 'comfort']) q[k] = Math.max(q[k] ?? 70, 72); };
  while (G.state.time < t) { G.state.weather = 'clear'; top(); G.skip(Math.min(30, t - G.state.time)); } top(); G.calm.reset(); }, t);
const rnd = (i => () => ((i = (i * 16807) % 2147483647) / 2147483647))(7);
const all = { at: 0, n: 0 }, rows = [];
for (const d of defs) { if (!RX.test(d.id)) continue; if (!first) await fresh(); first = false; const o = d.open || [0, 24]; let at = 0, n = 0, none = 0; const bad = [];
  for (let k = 0; k < DAYS; k++) for (let h = Math.ceil(o[0] * 2) / 2; h < o[1]; h += .5) {
    const t = (day0 + k) * 1440 + Math.round(h * 60); if (t <= await ev(() => __game.state.time)) continue; await goTo(t);
    const ok = await ev(([id, type]) => { const G = __game, V = G.venues, d = V.defs.find(x => x.id === id && x.type === type); if (!V.openAt(d)) return false; const sc = G.scene(d.scene), pl = d.place || G.places[id];
      const ws = (pl?.spots || []).map(s => typeof s === 'string' ? sc.spots[s] : s).filter(Boolean), w = ws.find(s => s[2] === 'work') || ws[0]; if (!w) return false;
      let x = Math.round(w[0]), y = Math.round(w[1]) + 3; for (let r = 0; r < 6 && sc.solid[y]?.[x] !== false; r++) y++;
      const me = G.me(), oc = G.clock.hour() >= 19.5 || G.clock.hour() < 4 ? 'night' : 'day', of = (G.wardrobe(me) || []).find(z => (z.for || []).includes(oc) && z.season !== 'winter'); if (of) { me.outfit = of.id; me.dressedByPlayer = true; }
      G.place(me, d.scene, x, y); return true; }, [d.id, d.type]);
    if (!ok) continue; await p.waitForTimeout(2000 + Math.round(rnd() * 18000));
    await ev(() => { for (let i = 0; i < 3; i++) { if (!__game.ui.blocking()) break; __game.ui.close?.(); } });
    const s = await ev(([id, type]) => { const G = __game, V = G.venues, d = V.defs.find(x => x.id === id && x.type === type); const who = d.type === 'store' ? [V.keeperOf(d)].filter(Boolean) : V.staffOf(d);
      return { clock: G.clock.weekdayName().slice(0, 3) + ' ' + G.clock.clockStr(), staff: who.map(q => { const g = q.goal || {}, dx = q.x / 16 - (g.x + .5), dy = (q.y - 4) / 16 - (g.y + .5), dist = Math.hypot(dx, dy);
        return { id: q.id, post: /work|cook|play/.test(g.act || '') && dist <= 1.05 && !q.moving, dist: +dist.toFixed(1), moving: !!q.moving, serving: !!q._vserving, pose: q.pose, at: [+(q.x / 16).toFixed(1), +((q.y - 4) / 16).toFixed(1)], goal: [g.x, g.y, g.act] }; }) }; }, [d.id, d.type]);
    if (!s.staff.length) { none++; continue; }
    for (const q of s.staff) { n++; if (q.post) at++; else bad.push(`${s.clock} ${q.id} at ${q.at} (goal ${q.goal}) ${q.moving ? 'walking' : q.pose}${q.serving ? ', serving' : ''}`); } }
  all.at += at; all.n += n; const pc = n ? Math.round(at / n * 100) : null; rows.push({ id: d.id, pc, n, none });
  console.log(`${(pc == null ? '  -' : String(pc).padStart(3)) + '%'} ${(d.type === 'store' ? 'shop:' : '') + d.id.padEnd(16)} ${at}/${n} samples at their post${none ? `, ${none} with nobody on` : ''}${pc != null && pc < TARGET ? '  UNDER ' + TARGET + '%' : ''}`);
  for (const x of bad.slice(0, 4)) console.log('       away: ' + x); }
console.log(`overall ${all.n ? Math.round(all.at / all.n * 100) : 0}% (${all.at}/${all.n})`);
console.log(errs.length ? 'ERRORS ' + [...new Set(errs)].slice(0, 5).join('\n') : 'no errors'); await b.close(); process.exit(rows.some(r => r.pc != null && r.pc < TARGET) ? 1 : 0);
