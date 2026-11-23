// The clock, the calendar and the colour of the hour.
// Time is game minutes since the world began. One real second is one game minute by default.
// The colour-of-the-hour grading is carried over from Uptown Downtown '95 ("warm light").
import { clamp } from './util.js';

export const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
export const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
// sunrise and sunset (hours) by season
export const SUN = { winter: [7.2, 16.6], spring: [6.2, 19.4], summer: [5.4, 20.4], autumn: [6.8, 18.2] };
export const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export function makeClock(state, cal) {
  const len = cal.seasonLength || 7, startSeason = SEASONS.indexOf(cal.startSeason || 'summer');
  const c = {
    get time() { return state.time; },
    set time(v) { state.time = v; },
    minutes: () => Math.floor(state.time) % 1440,
    hour: () => (Math.floor(state.time) % 1440) / 60,
    dayIndex: () => Math.floor(state.time / 1440),      // 0-based days since start
    day: () => Math.floor(state.time / 1440) + 1,
    weekday: () => DAYS[Math.floor(state.time / 1440) % 7],
    weekdayName: () => DAY_NAMES[Math.floor(state.time / 1440) % 7],
    isWeekend: () => ['sat', 'sun'].includes(DAYS[Math.floor(state.time / 1440) % 7]),
    season: () => state.seasonOverride || SEASONS[(startSeason + Math.floor(Math.floor(state.time / 1440) / len)) % 4],
    dayOfSeason: () => (Math.floor(state.time / 1440) % len) + 1,
    seasonLength: len,
    seasonOn: day => SEASONS[(startSeason + Math.floor(day / len)) % 4], // the season on a given day index (for the diary)
    clockStr() { const m = c.minutes(), h = Math.floor(m / 60), mm = m % 60, h12 = ((h + 11) % 12) + 1; return `${h12}:${String(mm).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; },
    at(day, hour) { return (day - 1) * 1440 + Math.round(hour * 60); },
    // sunrise/sunset by season
    sun() { return SUN[c.season()]; },
    // 0 by day, ~.62 at deep night
    darkness() {
      const h = c.hour(), [rise, set] = c.sun(), D = 0.62;
      if (h >= set + 1.5 || h < rise - 1.2) return D;
      if (h >= set - .3) return clamp((h - (set - .3)) / 1.8, 0, 1) * D;
      if (h < rise + .8) return clamp(((rise + .8) - h) / 2, 0, 1) * D;
      return 0;
    },
    // how deep into the golden hour we are (0..1): the low sun an hour or so before it sets
    // it comes on slowly through the late afternoon and lingers a little after the sun is down (COZY: warmth that stays)
    golden() { const h = c.hour(), [, set] = c.sun(), d = h - (set - 1.1); return Math.max(0, 1 - (d < 0 ? -d / 2.4 : d / 1.5)); },
    // [compositeOp, [r,g,b], alpha] layers: rosy dawn, honey morning, a long amber golden hour, rose-lilac dusk, indigo night
    grade() {
      const h = c.hour(), [rise, set] = c.sun(), d = c.darkness(), near = (t, w) => Math.max(0, 1 - Math.abs(h - t) / w), L = [];
      const dawn = near(rise, 1.1), morning = near(rise + 2, 1.6), golden = c.golden(), dusk = near(set + .5, 1);
      if (dawn) { L.push(['multiply', [255, 210, 214], .18 * dawn]); L.push(['soft-light', [255, 168, 176], .32 * dawn]); }
      if (morning) L.push(['soft-light', [255, 232, 186], .22 * morning]);
      // the golden hour: a long honeyed build through the afternoon (gentle at first: the curve is eased), amber at its height
      if (golden) { const g = golden * golden * (3 - 2 * golden); L.push(['multiply', [255, 188, 128], .36 * g]); L.push(['soft-light', [255, 150, 72], .7 * g]); L.push(['screen', [255, 136, 104], .08 * g]); }
      if (dusk) L.push(['multiply', [194, 142, 196], .22 * dusk]); // a rose-lilac dusk rather than a cold violet
      if (d > .18) { const n = Math.min(1, (d - .18) / .44); L.push(['multiply', [56, 50, 128], .8 * n]); L.push(['soft-light', [30, 22, 70], .42 * n]); } // a deep indigo night: whites go dusky, the lamps carry it
      const se = c.season();
      if (se === 'winter') L.push(['soft-light', [200, 214, 236], .28]);
      if (se === 'autumn') L.push(['soft-light', [240, 190, 120], .22]);
      if (se === 'spring') L.push(['soft-light', [236, 244, 214], .14]);
      return L;
    },
  };
  return c;
}
