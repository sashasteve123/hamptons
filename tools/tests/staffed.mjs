// node tools/tests/staffed.mjs [port] : every venue (menus.js) and shop (shop.js stores) is staffed for every open half hour, all seven days.
// Staffed = a real person on shift in its scene (G.venues.staffOf for a venue, keeperOf for a shop), not asleep, not held away.
// Prints each gap (venue, day, time, who was meant to be there) and "0 gaps" or exits 1.
import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/')('playwright');
const port = process.argv[2] || '8765', SEASON = process.argv[3] || 'summer', WEEK = +(process.argv[4] || 1), NOCOVER = process.argv[5] === 'nocover'; // [port] [season] [week 1..] [nocover: the roster alone, no cover]
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto(`http://127.0.0.1:${port}/dist/hamptons/#debug`); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(3500);
await p.evaluate(([SEASON, NOCOVER]) => { const G = __game; G.endMoment?.(); G.setSeason(SEASON); G.state.weather = 'clear'; G.switchTo('henrietta'); G.place(G.me(), 'hardware', 4, 6); G.state.noCover = !!NOCOVER; }, [SEASON, NOCOVER]);
const gaps = await p.evaluate(([day0]) => {
  const G = __game, V = G.venues, out = [], seen = {}, cov = {};
  const top = () => { for (const q of Object.values(G.people)) if (!q.playing) for (const k of ['food', 'energy', 'fresh', 'social', 'comfort']) q[k] = Math.max(q[k] ?? 70, 72); };
  const hh = h => `${Math.floor(h % 24)}:${h % 1 ? '30' : '00'}`;
  for (let d = day0; d < day0 + 7; d++) for (let h = 0; h < 30; h += .5) {
    const t = d * 1440 + Math.round(h * 60); while (G.state.time < t) { G.state.weather = 'clear'; top(); G.skip(Math.min(30, t - G.state.time)); } top(); G.calm.reset();
    for (const k in V.cover()) { const c = V.cover()[k]; (cov[k] ||= {})[c.pid] = (cov[k][c.pid] || 0) + 1; }
    for (const def of V.defs) { const o = V.hoursOf(def); if (!o || !(h >= o[0] && h < o[1])) continue;
      const who = def.type === 'store' ? V.keeperOf(def) : V.staffOf(def)[0]; if (who) continue;
      (seen[def.type + def.id] ||= []).push(`${G.clock.weekdayName().slice(0, 3)} ${hh(h)}`); } }
  for (const k in seen) out.push(k + ': ' + seen[k].length + ' half-hours, e.g. ' + seen[k].slice(0, 6).join(', ')); for (const k in cov) out.push('cover ' + k + ': ' + Object.entries(cov[k]).map(([a, n]) => a + ' ' + n / 2 + 'h').join(', ')); return out; }, [7 * WEEK]);
for (const g of gaps) console.log(g.startsWith('cover') ? '  ' + g : 'GAP ' + g);
const nGap = gaps.filter(g => !g.startsWith('cover')).length; console.log(nGap ? `${nGap} venues with gaps` : '0 gaps'); if (errs.length) console.log('errors', errs.slice(0, 3));
await b.close(); process.exit(nGap ? 1 : 0);
