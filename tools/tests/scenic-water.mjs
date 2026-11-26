// Water and sky, photographed: the harbour, a pool, the beach at noon, the golden hour, dusk, a moonlit night, dawn
// fog, a storm (and lightning far out over the sea), the lighthouse at night, indoors in the rain; desktop 1280x800,
// and a few hero shots at deviceScaleFactor 2. Run it on an old build for the "before" pictures (the new calls are
// optional). Prints "no errors" or the console errors.
//   [QUALITY=best|smooth] node tools/tests/scenic-water.mjs [port] [outDir] [tag] [only,names]
import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/')('playwright');
import { mkdirSync } from 'fs';
const PORT = process.argv[2] || 8765, OUT = process.argv[3] || '/tmp/claude-0/-home-user/6baf35b6-edd4-5081-b216-fd84a6495f4c/scratchpad/scenic', TAG = process.argv[4] || 'after';
const QUAL = process.env.QUALITY || 'best'; // best (level 0) or smooth (level 3, what Auto settles at on a slow machine)
const ONLY = process.argv[5] ? process.argv[5].split(',') : null;
mkdirSync(OUT, { recursive: true });
// [name, season, hour, weather [kind, intensity] | null, [scene, x, y] | 'home', extra js (G is __game) | null, hero (dsf 2)]
const SHOTS = [
  ['harbour', 'summer', 14, ['clear'], ['east_end', 42.6, 18.6], null, false],
  ['harbour-golden', 'summer', 19.6, ['clear'], ['east_end', 42.6, 18.6], null, true],
  ['harbour-night', 'summer', 22.5, ['clear'], ['east_end', 45, 18.4], null, false],
  ['pool', 'summer', 13, ['clear'], ['east_end', 14.2, 77], null, true],
  ['beach-noon', 'summer', 12, ['clear'], ['east_end', 48, 103.6], null, false],
  ['beach-golden', 'summer', 19.7, ['clear'], ['east_end', 90, 103.6], null, true],
  ['dusk', 'summer', 20.8, ['clear'], ['east_end', 90, 103.6], null, false],
  ['moon', 'summer', 23, ['clear'], ['east_end', 90, 103.6], 'G.sky?.moonTo?.(.5)', true],
  ['dawn-fog', 'summer', 5.9, ['fog', .8], ['east_end', 90, 103.6], null, false],
  ['storm', 'summer', 16, ['storm', 1], ['east_end', 90, 103.6], null, false],
  ['storm-coming', 'summer', 15, ['storm', 1, 1.1], ['east_end', 90, 103.6], 'G.sky?.farFlash?.(.9, .9)', false],
  ['heat-lightning', 'summer', 22.4, ['far', .9], ['east_end', 90, 103.6], 'G.sky?.farFlash?.(.9, .9)', true],
  ['lightning', 'summer', 16, ['storm', 1], ['east_end', 90, 103.6], 'G.wx.flash(.8, .7)', false],
  ['lighthouse', 'summer', 23.5, ['clear'], ['east_end', 81, 8], null, true],
  ['winter-sea', 'winter', 13, ['clear'], ['east_end', 90, 103.6], null, false],
  ['rain-indoors', 'summer', 15, ['rain', .9], ['hart_house', 26, 5], null, false],
  ['rain-indoors-night', 'summer', 21.8, ['rain', .8], ['hart_house', 26, 5], null, false],
];
const b = await chromium.launch(); const errs = [];
async function page(dsf) { const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: dsf });
  p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1])); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(`http://127.0.0.1:${PORT}/dist/hamptons/#debug`); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(3500); await p.evaluate(() => __game.endMoment?.()); return p; }
async function shoot(p, [name, se, h, w, at, extra], file) {
  await p.evaluate(([se, h, w, at, Q]) => { const G = __game; G.state.settings.quality = Q; G.setSeason(se); G.jumpTo(h); G.place(G.me(), ...at); G.setWeather(w[0], w[1], w[2]); G.endMoment?.(); }, [se, h, w, at, QUAL]);
  await p.waitForTimeout(2600); await p.evaluate(() => __game.endMoment?.()); if (extra) await p.evaluate(x => (0, eval)(x.replace(/\bG\b/g, '__game')), extra); await p.waitForTimeout(900);
  await p.screenshot({ path: file }); await p.evaluate(() => { __game.wx.flash(0, 0); __game.sky?.farFlash?.(0, 0); __game.sky?.moonTo?.(null); });
  const info = await p.evaluate(() => { const G = __game, w = G.weatherNow; return `${G.clock?.clockStr?.() || ''} ${G.state.weather} q${G.view.quality.level}${G.sky?.moon ? ' moon ' + G.sky.moon().phase.toFixed(2) : ''}${w?.near ? ' near ' + w.near.toFixed(2) : ''}`; });
  console.log(name.padEnd(20), info, '->', file);
}
const p1 = await page(1);
for (const s of SHOTS) { if (ONLY && !ONLY.includes(s[0])) continue; await shoot(p1, s, `${OUT}/${TAG}-${s[0]}.png`); }
await p1.close();
const p2 = await page(2);
for (const s of SHOTS) { if (!s[6] || (ONLY && !ONLY.includes(s[0]))) continue; await shoot(p2, s, `${OUT}/${TAG}-${s[0]}@2x.png`); }
await p2.close();
console.log(errs.length ? 'ERRORS ' + [...new Set(errs)].slice(0, 8).join('\n') : 'no errors'); await b.close();
