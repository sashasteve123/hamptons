// The weather that does things. Each day has a shape (world.weather: kinds of day, by season, and the spells in
// them): showers that come and go, a thunderstorm after a hot morning, fog rolling in off the sea at dusk, snow
// that settles over hours, a heat wave, a windy day. A day's weather is worked out from its own date, so the
// diary can forecast tomorrow and nothing big has to be saved; the cheats (or anyone setting G.state.weather)
// override what's left of the day. Out of it come:
//   G.weatherNow = { kind, intensity, rain, wind, wet, snow, fog, cloud, heat, frost, washed }  (all 0..1)
//   G.state.weather = 'clear' | 'rain' | 'storm' | 'fog' | 'snow' | 'heat' | 'wind'  (one plain word, for everyone)
//   G.forecast(day?) = "Thunderstorms this afternoon, clearing by evening."
// The wet ground (puddles), the snow lying and the washed light after a storm build up and wear off with the hours
// (state.wx). Lightning is timed in real seconds (WX.frame, called by the view); thunder follows each flash.
import { clamp, hash } from '../core/util.js';
import { SUN } from '../core/time.js';

// the live weather, read by the view, ambient life and the wildlife (no game object needed down there)
export const WX = {
  now: { kind: 'clear', intensity: 0, rain: 0, wind: .2, wet: 0, snow: 0, snowing: 0, fog: 0, cloud: 0, heat: 0, frost: 0, washed: 0, storm: 0, front: 1, near: 0, away: 0, far: 0, stormIn: 1, stormOut: 0 },
  flashAt: -1e9, flashNear: 0, nextFlash: 0, live: false,
  hooks: { thunder: null, animal: null }, // set by the game: sound
  // 0..1 brightness of a lightning flash at time t (ms): a stroke, a dimmer return, sometimes a third
  flash(t) { if (this.hold) return this.hold; const a = (t - this.flashAt) / 1000; if (a < 0 || a > .9) return 0; const p = k => Math.max(0, 1 - Math.abs(a - k) / .045);
    return Math.min(1, p(.02) + p(.13) * .7 + (this.flashNear > .5 ? p(.3) * .55 : 0) + Math.max(0, 1 - a / .9) * .12) * (.55 + this.flashNear * .45); },
  // ==== SKY ==== lightning far out over the water: a storm still coming (or going), or heat lightning on a summer night.
  // Sheet flashes inside the clouds on the horizon, flickering two or three times; a long, low roll a good while after.
  farAt: -1e9, farK: 0, nextFar: 0,
  farFlash(t) { if (this.farHold != null) return this.farHold; const a = (t - this.farAt) / 1000; if (a < 0 || a > 1.4) return 0; const p = (k, w) => Math.max(0, 1 - Math.abs(a - k) / w);
    return Math.min(1, p(.05, .08) + p(.3, .1) * .6 + p(.62, .07) * .8 * (this.farK > .6 ? 1 : 0) + Math.max(0, 1 - a / 1.4) * .1) * this.farK; },
  farFrame(t) { const w = this.now, k = Math.max(w.near || 0, (w.away || 0) * .8, w.far || 0) * (w.storm > .45 ? 0 : 1);
    if (!this.live || k < .05) { this.nextFar = 0; return; } if (!this.nextFar) this.nextFar = t + 1500 + Math.random() * 5000; if (t < this.nextFar) return;
    this.farAt = t; this.farK = (.45 + Math.random() * .55) * Math.min(1, k * 1.2); this.nextFar = t + (3500 + Math.random() * 9000) / Math.max(.4, k);
    this.hooks.thunder?.(3.5 + Math.random() * 4, .04 + k * .14); }, // far off: the sound a long while later, low and soft
  // ==== /SKY ====
  frame(t) { // lightning while a storm is overhead (and the clock is running)
    this.farFrame(t); // SKY
    const s = this.now.storm; if (!this.live || s < .45) { this.nextFlash = 0; return; }
    if (!this.nextFlash) this.nextFlash = t + 2500 + Math.random() * 6000;
    if (t < this.nextFlash) return;
    this.flashAt = t; this.flashNear = Math.random() ** .7 * Math.min(1, s * 1.1); this.nextFlash = t + (5000 + Math.random() * 14000) / Math.max(.5, s);
    const delay = .35 + (1 - this.flashNear) * 4.2 + Math.random() * .5; // light first, the sound a beat later: further off, longer
    this.hooks.thunder?.(delay, this.flashNear);
  },
};

const RAMP = { rain: .4, storm: .45, fog: 1.6, snow: .9, heat: 2, wind: 1.4 };
const smooth = x => x * x * (3 - 2 * x);
const WORD_AT = { rain: .2, storm: .3, fog: .35, snow: .2, heat: .4, wind: .45 };

export function makeWeather(G, world, clock, state) {
  const D = world.weather || {};
  const S = () => (state.wx ||= { wet: 0, snow: 0, washed: 0, ov: null });
  // ---- a day's spells, from the day itself: [{ k, a, b, i }] hours (b may pass 24: it carries into the next day) ----
  const seasonOf = d => (d === clock.dayIndex() ? clock.season() : clock.seasonOn(d));
  function ownSpells(d) {
    const se = seasonOf(d), kinds = D.days?.[se] || [['fair', 1]], R = n => hash(d, n, 4111 + (D.seed || 0));
    let tot = 0; for (const [, w] of kinds) tot += w; let r = R(1) * tot, kind = kinds[0][0]; for (const [k, w] of kinds) { if ((r -= w) < 0) { kind = k; break; } }
    const hp = hurPhase(d); if (hp) kind = 'hurricane'; // FEEL: a hurricane's days replace the day's own kind
    const T = hp ? HU.phases[hp.phase] || [] : D.shapes?.[kind] || [], out = [], [, set] = sunOf(se);
    for (const [j, s] of T.entries()) { if (s.p != null && R(10 + j) > s.p) continue; if (s.se && !s.se.includes(se)) continue; /* SKY: a spell for some seasons only */ const n = s.n ? s.n[0] + Math.floor(R(20 + j) * (s.n[1] - s.n[0] + 1)) : 1;
      for (let m = 0; m < n; m++) { const q = (x, y) => x + (y - x) * R(30 + j * 7 + m * 13 + (x * 7 | 0)); const base = s.at === 'dusk' ? set : 0;
        const a = base + q(s.from[0], s.from[1]), len = q(s.len[0], s.len[1]); out.push({ k: s.k, a, b: a + len, i: q(s.i[0], s.i[1]) }); } }
    return { kind, spells: out };
  }
  function sunOf(se) { return SUN[se] || [6, 19]; }
  // ==== FEEL ==== hurricane week (data: world.weather.hurricane). Which days, from the date itself (like everything else here),
  // unless one has been forced (state.wx.hur = the day of the watch). hurPhase(d) = { phase, d0, name, k } or null.
  const HU = D.hurricane, PH = ['watch', 'warning', 'landfall', 'after'], YEAR = (world.calendar?.seasonLength || 7) * 4;
  function naturalStart(y) { if (!HU || y < (HU.firstYear ?? 1) || hash(y, 7, 6007 + (D.seed || 0)) > (HU.chance ?? .3)) return null;
    let s0 = null; for (let d = y * YEAR; d < (y + 1) * YEAR; d++) if (clock.seasonOn(d) === (HU.season || 'summer')) { s0 = d; break; } if (s0 == null) return null;
    const a = HU.from ?? 3, b = HU.to ?? 5; return s0 + a + Math.floor(hash(y, 8, 6007) * (b - a + 1)); }
  function hurPhase(d) { if (!HU) return null; const forced = S().hur; let d0 = null;
    if (forced != null) { if (d >= forced && d < forced + 4) d0 = forced; }
    else for (const y of [Math.floor(d / YEAR), Math.floor((d - 3) / YEAR)]) { const s = naturalStart(y); if (s != null && d >= s && d < s + 4) { d0 = s; break; } }
    if (d0 == null) return null; const y = Math.floor(d0 / YEAR), N = HU.names || ['Alma'];
    return { phase: PH[d - d0], d0, k: d - d0, name: N[Math.floor(hash(y, 9, 6007) * N.length) % N.length] }; }
  // ==== /FEEL ====
  const cache = new Map();
  function spellsFor(d) {
    const ov = S().ov, key = d + '|' + seasonOf(d) + '|' + (ov ? ov.d + ov.k + ov.a + ov.i : '') + '|' + (S().hur ?? ''); // FEEL: a forced hurricane
    let v = cache.get(key); if (v) return v;
    const own = ownSpells(d), prev = ownSpells(d - 1).spells.filter(s => s.b > 24).map(s => ({ ...s, a: s.a - 24, b: s.b - 24 }));
    let list = [...prev, ...own.spells];
    if (ov && ov.d === d - 1 && ov.b > 24) list = list.filter(s => s.a >= ov.b - 24).concat(ov.k === 'clear' ? [] : [{ k: ov.k, a: ov.a - 24, b: ov.b - 24, i: ov.i }]);
    if (ov && ov.d === d) { list = list.map(s => (s.b > ov.a ? { ...s, b: Math.max(s.a, ov.a) } : s)).filter(s => s.b > s.a); if (ov.k !== 'clear') list.push({ k: ov.k, a: ov.a, b: ov.b, i: ov.i }); }
    v = { kind: own.kind, spells: list }; if (cache.size > 12) cache.clear(); cache.set(key, v); return v;
  }
  const effOf = (s, h) => { const r = s.instant ? .01 : RAMP[s.k] || .5; return h < s.a || h > s.b ? 0 : s.i * smooth(clamp(Math.min(h - s.a, s.b - h) / r, 0, 1)); };
  // ---- what's overhead at hour h of day d ----
  function at(d, h) {
    const L = spellsFor(d).spells, e = { rain: 0, storm: 0, fog: 0, snow: 0, heat: 0, wind: 0, far: 0 };
    for (const s of L) e[s.k] = Math.max(e[s.k] || 0, effOf(s, h));
    // a thunderstorm comes out of a hot, close day; the fog rolls in from the sea: how far it has come (1 = all the way)
    const fs = L.find(s => s.k === 'fog' && h >= s.a && h <= s.b), front = fs ? clamp((h - fs.a) / (RAMP.fog * 1.6), 0, 1) : 1;
    // SKY: a storm seen coming over the water (near: the two hours before it), its front sweeping over (stormIn 0..1), its back
    // edge passing (stormOut 0..1) and the storm going away (away: the hour and a half after), flickering on the horizon
    let near = 0, away = 0, stormIn = 1, stormOut = 0;
    for (const s of L) { if (s.k !== 'storm') continue; const r = RAMP.storm;
      if (h < s.a && h > s.a - 2.2) near = Math.max(near, s.i * smooth(1 - (s.a - h) / 2.2));
      if (h > s.b && h < s.b + 1.6) away = Math.max(away, s.i * smooth(1 - (h - s.b) / 1.6));
      if (h >= s.a && h <= s.b) { stormIn = Math.min(stormIn, clamp((h - s.a) / r, 0, 1)); stormOut = Math.max(stormOut, clamp(1 - (s.b - h) / r, 0, 1)); } }
    return { ...e, front, near, away, stormIn, stormOut };
  }
  function word(e) { let best = 'clear', bv = 0; for (const k in WORD_AT) if (e[k] >= WORD_AT[k] && e[k] / WORD_AT[k] > bv) { bv = e[k] / WORD_AT[k]; best = k; } return best; }
  const hourNow = () => (state.time % 1440) / 60;

  // ---- the hours passing: the ground wets and dries, snow settles and melts ----
  let lastWord = null;
  function step(hrs, d, h) {
    const e = at(d, h), w = S(), se = seasonOf(d), [rise, set] = sunOf(se), day = h > rise && h < set, rain = Math.max(e.rain, e.storm);
    if (rain > .05) { w.wet = Math.min(1, w.wet + hrs * rain * 2.6); w.washed = Math.max(w.washed, Math.min(1, rain * 1.2)); }
    else { const dry = e.heat > .3 ? 1.1 : day ? (se === 'summer' ? .45 : .28) : .1; w.wet = Math.max(0, w.wet - hrs * dry * (e.fog > .3 ? .3 : 1)); w.washed = Math.max(0, w.washed - hrs * .32); }
    if (e.snow > .05 && se === 'winter') w.snow = Math.min(1, w.snow + hrs * e.snow * .24);
    else { const melt = se !== 'winter' ? .6 : rain > .05 ? .3 : day ? .045 : .008; const m = Math.min(w.snow, hrs * melt); w.snow -= m; if (m > 0 && day) w.wet = Math.min(1, w.wet + m * .8); }
    if (w.ov && w.ov.d < clock.dayIndex() - 1) w.ov = null; // an old override, long over: let it go
    if (w.hur != null && w.hur < clock.dayIndex() - 6) w.hur = undefined; // FEEL: a forced hurricane, long gone
  }
  function now() {
    const d = clock.dayIndex(), h = hourNow(), e = at(d, h), w = S(), se = clock.season(), [rise] = sunOf(se);
    const rain = Math.max(e.rain, e.storm), cloud = clamp(Math.max(e.storm * 1.05, e.rain * .78, e.snow * .62, e.fog * .35), 0, 1);
    const breeze = .14 + hash(d, 3, 977) * .16 + (se === 'autumn' || se === 'winter' ? .08 : 0);
    const wind = clamp(Math.max(breeze, e.wind * .95, e.storm * .85, e.rain * .38, e.snow * .3) - e.heat * .1 - e.fog * .12, .04, 1);
    const frost = (se === 'winter' || (se === 'autumn' && hash(d, 5, 977) > .6)) && cloud < .3 ? clamp(1 - Math.abs(h - (rise + .5)) / 2.6, 0, 1) * (1 - w.snow) : 0;
    { const hp = hurPhase(d); WX.now.hur = hp; if (hp?.phase === 'after' && h > 4) w.washed = Math.max(w.washed, clamp(1.05 - (h - 5) * .045, 0, 1)); } // FEEL: the morning after a hurricane is washed bright all day
    const k = word(e), N = WX.now; Object.assign(N, { kind: k, intensity: k === 'clear' ? 0 : e[k], rain, storm: e.storm, wind, wet: w.wet, snow: w.snow, snowing: e.snow, fog: e.fog, front: e.front, cloud, heat: e.heat, frost, washed: w.washed * (1 - cloud),
      near: e.near, away: e.away, far: e.far, stormIn: e.stormIn, stormOut: e.stormOut }); // SKY
    return k;
  }
  const api = {
    tick(minutes) {
      if (minutes > 0) { const d = clock.dayIndex(), h = hourNow(), n = Math.min(Math.ceil(minutes / 10), 432), hrs = minutes / 60 / n; // a long skip: walk through it in ten-minute steps
        for (let i = n - 1; i >= 0; i--) { let hh = h - i * hrs, dd = d; while (hh < 0) { hh += 24; dd--; } step(hrs, dd, hh); } }
      if (lastWord != null && state.weather !== lastWord && typeof state.weather === 'string') api.set(state.weather); // someone (the cheats) set the weather
      const k = now(); state.weather = lastWord = k; G.weatherNow = WX.now; WX.live = !G.paused;
    },
    // set the weather from now: for the cheats and tests (intensity 0..1; 'clear' clears the rest of the day)
    set(k, i, at) { /* SKY: at, hours from now that it starts (a storm seen coming); by default it is already here */ const ok = ['clear', 'rain', 'storm', 'fog', 'snow', 'heat', 'wind', 'far']; /* SKY: 'far', lightning far out over the sea */ if (!ok.includes(k)) k = 'clear'; const h = hourNow();
      S().ov = { d: clock.dayIndex(), k, a: k === 'clear' ? h : at != null ? h + at : h - 2.5, b: k === 'clear' ? 99 : (at != null ? h + at + 2 : h) + (k === 'fog' ? 10 : at != null ? 0 : 6), i: i ?? (k === 'storm' ? 1 : k === 'fog' ? .9 : .8) };
      cache.clear(); lastWord = null; const kk = now(); state.weather = lastWord = kk; G.weatherNow = WX.now; },
    // PURPOSE: a sudden shower from now, for `hrs` hours (it builds and passes as any spell does); the rest of the day stays fair
    shower(hrs = .45, i = .6) { const h = hourNow(); S().ov = { d: clock.dayIndex(), k: 'rain', a: h - .05, b: h + hrs, i }; cache.clear(); lastWord = null; const kk = now(); state.weather = lastWord = kk; G.weatherNow = WX.now; },
    // settle the ground for tests: how wet, how much snow lying
    ground(o = {}) { const w = S(); if (o.wet != null) w.wet = o.wet; if (o.snow != null) w.snow = o.snow; if (o.washed != null) w.washed = o.washed; now(); },
    flash(near = 1, hold = 0) { WX.hold = hold; if (hold) return; WX.flashAt = performance.now(); WX.flashNear = near; WX.hooks.thunder?.(.35 + (1 - near) * 4, near); }, // a lightning stroke now (tests)
    farFlash(k = .8, hold = 0) { WX.farHold = hold ? hold : null; if (hold || !k) return; WX.farAt = performance.now(); WX.farK = k; }, // SKY: lightning far out over the water now (tests; hold: keep it lit)
    forecast(d = clock.dayIndex()) { return describe(d, d === clock.dayIndex() ? hourNow() : 0); },
    spells: d => spellsFor(d ?? clock.dayIndex()).spells,
    // FEEL: hurricane week. hurricane(d) = { phase, d0, k, name } | null; force(d0) makes one start (the watch) on that day (null: back to the calendar)
    hurricane: d => hurPhase(d ?? clock.dayIndex()),
    forceHurricane(d0) { S().hur = d0 == null ? undefined : d0; cache.clear(); lastWord = null; const kk = now(); state.weather = lastWord = kk; G.weatherNow = WX.now; },
    wild: () => WX.wild?.debug(), // the animals (debug)
  };
  // ---- the forecast, in words ----
  const part = h => (h < 5 ? 'in the small hours' : h < 11.5 ? 'this morning' : h < 17 ? 'this afternoon' : h < 21 ? 'this evening' : 'tonight');
  const partT = h => (h < 5 ? 'in the small hours' : h < 11.5 ? 'in the morning' : h < 17 ? 'in the afternoon' : h < 21 ? 'in the evening' : 'at night');
  function describe(d, from) {
    const L = (D.words || {}), today = d === clock.dayIndex(), P = today ? part : partT;
    { const hp = hurPhase(d); if (hp && HU.words?.[hp.phase]) return HU.words[hp.phase].replace(/\{name\}/g, hp.name); } // FEEL: a hurricane, by name
    const sp = spellsFor(d).spells.filter(s => s.b > from + .2 && s.a < 24).sort((a, b) => a.a - b.a), se = seasonOf(d);
    if (!sp.length) return (L.fair?.[se] || L.fair?.any || 'Fair and fine.');
    const first = sp[0], by = k => sp.filter(s => s.k === k), out = [];
    const storms = by('storm'), rains = by('rain'), fogs = by('fog'), snows = by('snow'), heats = by('heat'), winds = by('wind');
    if (storms.length) { const s = storms[0]; out.push(`${heats.length ? 'Hot and close, then thunderstorms' : 'Thunderstorms'} ${P(Math.max(from, s.a))}${s.b < 22 ? ', clearing by evening' : ''}`); }
    else if (heats.length) out.push(today && from > heats[0].a ? 'A heat wave: hot and still all day' : 'A heat wave: hot and still, the sea the only cool place');
    if (rains.length) { const long = rains.some(s => s.b - s.a > 4); out.push(long ? `Rain ${P(Math.max(from, rains[0].a))}, setting in` : rains.length > 1 ? `Showers on and off, from ${P(Math.max(from, rains[0].a)).replace(/^this |^in the |^at /, '')}` : `A shower ${P(Math.max(from, rains[0].a))}`); }
    if (snows.length) out.push(`Snow ${P(Math.max(from, snows[0].a))}${snows[0].b - snows[0].a > 3 ? ', settling' : ''}`);
    if (winds.length) out.push(se === 'winter' ? 'A hard wind off the water' : 'Windy, with whitecaps on the bay');
    // SKY: sea fog lying at dawn and burning off (then the day's own words), lightning far out over the water at night
    const dawnFog = fogs.length && fogs[0].a >= 2 && fogs[0].a < 7 && fogs[0].b < 12;
    if (fogs.length) out.push(fogs[0].a > 16 ? 'Fog rolling in from the sea at dusk' : dawnFog ? (L.fogdawn || 'Sea fog at dawn, burning off by mid-morning') : `Fog ${P(Math.max(from, fogs[0].a))}`);
    if (dawnFog && !storms.length && !heats.length && !rains.length && !snows.length) out.push((L.fair?.[se] || L.fair?.any || 'Fair and fine.').replace(/\.$/, ''));
    if (by('far').length && !storms.length) out.push(L.far || 'Lightning far out over the sea tonight');
    void first; const s = out.join('. ') + '.'; return s.charAt(0).toUpperCase() + s.slice(1);
  }
  WX.hooks.thunder = (delay, near) => G.sound?.thunder?.(delay, near);
  WX.hooks.animal = (name, near) => G.sound?.animal?.(name, near);
  api.tick(0);
  return api;
}
