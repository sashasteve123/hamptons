// Scenic play-test for interior light and the summer that blooms: photographs rooms at four hours (morning sun, noon,
// the golden hour, lamplight), firelight in the cold months, a rainy afternoon with the lamps on early; gardens at the
// start and the end of the summer week and in each season, a heat wave, a mown lawn; a hammock and laundry in a blow;
// the horizon (sails far out, the ferry); and the town dressed for each big night. Prints "no errors" or the errors.
//   PORT=8765 OUT=dir [DIST=dist] node tools/tests/scenic-bloom.mjs [only,ids] [hero]   (DIST: another build folder, e.g. an old one, to compare)
// (run it before and after a change into two folders to compare; `hero` adds a few at deviceScaleFactor 2)
import { createRequire } from 'module'; import { mkdirSync } from 'fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const PORT = process.env.PORT || 8765, OUT = process.env.OUT || '/tmp/scenic', only = process.argv[2] && process.argv[2] !== 'all' ? process.argv[2].split(',') : null, hero = process.argv.includes('hero');
mkdirSync(OUT, { recursive: true });
// [name, scene, where (a furniture spot id or [x, y] tiles), day index (0 = the summer Monday), hour, setup]
const H4 = [['morning', 8.5], ['noon', 12.5], ['golden', 19.3], ['night', 22.5]];
const ROOMS = [['hart', 'hart_house', 'hart_sofa'], ['hart-dining', 'hart_house', 'hart_table'], ['granddune', 'grand_dune', 'gd_sofa'], ['ondine', 'dune_club', 'ondine_window'],
  ['librarybar', 'dune_club', 'dune_bar'], ['dots', 'dots_diner', 'dots_booth_2'], ['saint', 'saint', 'saint_sofa'], ['cottage', 'ballet_cottage', 'isla_records']];
const SHOTS = [
  ...ROOMS.flatMap(([n, sc, at]) => H4.map(([hn, h]) => [`in-${n}-${hn}`, sc, at, 1, h])),
  ['in-granddune-fire-autumn', 'grand_dune', 'gd_sofa', 10, 21.5], ['in-hart-fire-winter', 'hart_house', 'hart_sofa', 17, 20.5], ['in-hart-curtains', 'hart_house', 'hart_sofa', 1, 15, "G.setWeather('wind', .8)"],
  ['in-hart-rain', 'hart_house', 'hart_sofa', 1, 15.5, "G.setWeather('storm', 1)"],
  ...[['garden', [150.6, 60.8]], ['farmstand', [59, 51.4]], ['lawn', [9, 52]], ['frontst', [45, 17.4]]].flatMap(([n, at]) => [
    [`out-${n}-summer-mon`, 'east_end', at, 0, 11], [`out-${n}-summer-sun`, 'east_end', at, 6, 11], [`out-${n}-spring`, 'east_end', at, 24, 11],
    [`out-${n}-autumn`, 'east_end', at, 10, 11], [`out-${n}-winter`, 'east_end', at, 17, 11]]),
  ['out-garden-heatwave', 'east_end', [150.6, 60.8], 4, 15, "G.setWeather('heat', 1)"], ['out-lawn-mown', 'east_end', [9, 52], 3, 11], ['out-lawn-arden-mown', 'east_end', [120, 59.6], 4, 12],
  ['out-hammock-wind', 'east_end', [141.4, 49.4], 2, 11, "G.setWeather('wind', 1)"], ['out-hammock-calm', 'east_end', [141.4, 49.4], 2, 11, "G.setWeather('clear', 0)"],
  ['out-laundry-wind', 'east_end', [68.6, 47.8], 0, 11, "G.setWeather('wind', 1)"], ['out-laundry-breeze', 'east_end', [68.6, 47.8], 0, 11, "G.setWeather('clear', 0)"], ['out-laundry-trailer', 'east_end', [140, 26.6], 0, 11],
  ['out-horizon-day', 'east_end', [90, 105], 1, 10.5], ['out-horizon-golden', 'east_end', [70, 105], 1, 19.3], ['out-bay-ferry', 'east_end', [138, 13], 1, 9.85],
  ['night-regatta-day', 'east_end', [57, 9], 2, 15.5], ['night-regatta-dark', 'east_end', [57, 9], 2, 22], ['night-polo', 'east_end', [56, 66], 3, 13.8],
  ['night-fourth-main', 'east_end', [40, 37.2], 4, 14], ['night-fourth-beach', 'east_end', [70, 101], 4, 21.2], ['night-white-day', 'east_end', [122, 87.5], 5, 17],
  ['night-white-dark', 'east_end', [122, 87.5], 5, 21.5], ['night-laborday', 'east_end', [50, 99], 6, 19.5],
];
const HERO = ['in-hart-golden', 'in-ondine-night', 'out-garden-summer-sun', 'night-white-dark'];
const b = await chromium.launch(); const errs = [];
async function page(dpr) {
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: dpr });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(`http://127.0.0.1:${PORT}/${process.env.DIST || "dist"}/hamptons/#debug`); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(3000);
  await p.evaluate(() => { const G = __game; G.endMoment?.(); G.state.settings.quality = 'best'; const s = document.createElement('style'); s.textContent = '.ui{visibility:hidden!important}'; document.head.append(s); });
  return p; }
async function shoot(p, [name, scene, at, day, h, setup], file) {
  await p.evaluate(([scene, at, day, h, setup]) => { const G = __game, me = G.me(); G.state.time = day * 1440 + Math.round(h * 60); G.skip(0); G.setWeather('clear', 0);
    const sc = G.scene(scene); let [x, y] = Array.isArray(at) ? at : sc.spots[at]; G.place(me, scene, x, y); me.path = null; me.pose = 'stand'; me.face = 'down'; G.endMoment?.(); G.ui.letterbox?.(false);
    if (setup) (0, eval)(setup.replace(/\bG\b/g, '__game')); }, [scene, at, day, h, setup || '']);
  await p.waitForTimeout(2600); await p.screenshot({ path: file }); }
let p = await page(1), n = 0;
for (const s of SHOTS) { if (only && !only.some(o => s[0].includes(o))) continue; await shoot(p, s, `${OUT}/${s[0]}.png`); n++; }
if (hero) { const q = await page(2); for (const s of SHOTS) if (HERO.includes(s[0]) && (!only || only.some(o => s[0].includes(o)))) { await shoot(q, s, `${OUT}/hero-${s[0]}.png`); n++; } }
console.log(n, 'shots in', OUT);
const bad = errs.filter(e => !/favicon|404/.test(e));
console.log(bad.length ? 'ERRORS:\n' + bad.slice(0, 12).join('\n') : 'no errors');
await b.close();
