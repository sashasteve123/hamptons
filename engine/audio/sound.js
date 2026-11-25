// Sound for any world: procedural music and ambience (Web Audio, no files), chosen by the world's own rules
// (world.sound: see worlds/hamptons/data/sound.js for the shape). World-agnostic: it knows scenes, places,
// hours, seasons, weather and doors, never a particular town.
//
//   const sound = makeSound(world, { doors: () => outdoorScene.doors })
//   sound.start()                      from a user gesture (browsers keep audio locked until one)
//   sound.update(state)                a few times a second: { sceneId, outdoor, place, tile:[x,y], hour, darkness, season,
//                                      weekday, weather, nearWater 0..1, party (tonight's party place id), home, crowd,
//                                      paused, panel, money, who, title }
//   sound.fx('splash'|'whistle'|'static'|'door'|'engine'|'horn'|'anchor'|'bump'|'cheer')   (FEEL; state.feel: the radio and vehicle beds)
//   sound.ui('click'|'open'|'note'|'buy'|'ring'), sound.setLevels({ master, music, ambience }), sound.mute(bool), sound.muted()
import { makeEngine } from './engine.js';
import { WX } from '../render/weather.js';

const norm = h => ((h % 24) + 24) % 24;
const inHours = (h, [a, b]) => { a = norm(a); b = norm(b); return a <= b ? h >= a && h < b : h >= a || h < b; };
const is = (v, want) => (Array.isArray(want) ? want.includes(v) : v === want);
const clamp01 = v => Math.max(0, Math.min(1, v));

// which rooms have a fireplace burning this season (from the homes' furniture: any world's)
function fireRooms(homes) {
  const out = {};
  for (const h of homes || []) for (const f of h.furniture || []) {
    if (f.t !== 'fireplace' || f.lit === false) continue;
    const r = (h.rooms || []).find(r => r.rect && f.x >= r.rect[0] && f.x < r.rect[0] + r.rect[2] && f.y >= r.rect[1] - 1 && f.y < r.rect[1] + r.rect[3]);
    out[`${h.id}|${r ? r.name : h.name}`] = f.lit === true ? 'always' : 'cold';
  }
  return out;
}

export function makeSound(world, opts = {}) {
  const data = world.sound || {}, fires = fireRooms(world.homes);
  let ctx = null, E = null, ticking = false, working = false, last = null, lastHour = null, lastMoney = null, lastWho = null;
  let levels = { master: 1, music: 0.7, ambience: 0.8 }, isMuted = false;
  const cost = { tick: 0, apply: 0, synth: 0, since: typeof performance !== 'undefined' ? performance.now() : 0 }; // main-thread ms, for debug()
  const clock = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

  function matches(w, s) {
    if (!w) return true;
    for (const k in w) {
      const v = w[k];
      if (k === 'hours') { if (!inHours(s.hour, v)) return false; }
      else if (k === 'scene') { if (!is(s.sceneId, v)) return false; }
      else if (k === 'not') { if (matches(v, s)) return false; }
      else if (k === 'dark') { if ((s.darkness > 0.3) !== v) return false; }
      else if (typeof v === 'boolean') { if (!!s[k] !== v) return false; }
      else if (!is(s[k], v)) return false;
    }
    return true;
  }
  const doorAt = id => { const d = (opts.doors?.() || []).find(d => d.to === id); return d ? [d.x + 0.5, d.y] : null; };
  function bedValue(v, s) {
    if (typeof v === 'number') return { level: v };
    let level = v.level ?? 1;
    if (v.near != null || v.base != null) level *= Math.max(v.base ?? 0, (v.near ?? 0) * (s.nearWater || 0));
    let density = v.density ?? 1;
    if (v.crowd) { const k = (s.crowd || 0) / v.crowd; level *= Math.max(0.12, Math.min(1.2, k)); density = Math.max(0.2, Math.min(1.6, k)) * density; }
    const bright = Array.isArray(v.bright) ? v.bright[0] + (v.bright[1] - v.bright[0]) * (s.nearWater || 0) : v.bright;
    return { level, bright, density };
  }
  function resolve(s) {
    const S = { ...s, fire: fireLit(s) };
    let music = null;
    for (const r of data.music || []) if (matches(r.when, S)) { music = r.style ? { style: r.style, level: r.level ?? 1, tone: r.tone } : null; break; }
    if (s.outdoor && s.tile) { // music heard from somewhere nearby: through a club's walls, across a lawn
      let best = null;
      for (const r of data.heard || []) {
        if (!matches(r.when, S)) continue;
        const at = r.from.at || doorAt(r.from.door); if (!at) continue;
        const c = 1 - Math.hypot(s.tile[0] - at[0], s.tile[1] - at[1]) / r.radius; if (c <= 0) continue;
        const level = (r.level ?? 1) * Math.pow(c, 1.4), tone = r.wall ? 160 + 700 * c * c : c > 0.85 ? 'open' : 300 * Math.pow(2, c * 6);
        if (!best || level > best.level) best = { style: r.style, level, tone };
      }
      if (best && best.level > 0.08 && (!music || best.level > music.level * 0.5)) music = best;
    }
    const beds = {}, scales = [];
    for (const r of data.beds || []) {
      if (!matches(r.when, S)) continue;
      for (const k in r.beds || {}) { const b = bedValue(r.beds[k], s), cur = beds[k]; if (!cur || b.level > cur.level) beds[k] = { ...b, bright: b.bright ?? cur?.bright }; }
      if (r.scale) scales.push(r.scale);
    }
    for (const sc of scales) for (const k in sc) if (beds[k]) beds[k].level *= sc[k];
    if (s.outdoor && !s.title) { const w = WX.now; // the weather as it is this minute: a shower building, the wind getting up
      if (beds.rain) beds.rain.level *= 0.35 + 0.65 * Math.min(1, w.rain * 1.4); if (beds.storm) beds.storm.level *= 0.4 + 0.6 * w.rain; if (beds.gusts) beds.gusts.level *= clamp01((w.wind - 0.45) * 2.2);
      if (beds.wind) beds.wind.level *= 0.7 + w.wind * 0.8; }
    if (s.feel && !s.title) { const F = s.feel; // FEEL: in the car (the radio), on a boat, a hurricane: { music (undefined: leave it; null: silence), beds, scale (everything else), musicScale }
      if (F.scale != null) for (const k in beds) if (!F.beds?.[k]) beds[k].level *= F.scale;
      for (const k in F.beds || {}) { const b = bedValue(F.beds[k], s); if (!beds[k] || b.level > beds[k].level || F.force) beds[k] = { ...b, bright: b.bright ?? beds[k]?.bright }; }
      if (F.music !== undefined) music = F.music; else if (music && F.musicScale != null) music = { ...music, level: (music.level ?? 1) * F.musicScale }; }
    if (s.home && !s.outdoor && !s.title && inHours(s.hour, [19, 7])) { // COZY: at home in the evening everything is a little softer and warmer (the fire a little nearer)
      if (music) music = { ...music, level: (music.level ?? 1) * 0.85, tone: music.tone == null || music.tone === 'open' ? 4200 : music.tone };
      for (const k in beds) beds[k].level *= k === 'fire' ? 1.12 : k === 'rainwindow' || k === 'clock' ? 1 : 0.85; }
    const duck = s.paused ? { music: 0.45, amb: 0.55 } : s.panel ? { music: 0.75, amb: 0.8 } : { music: 1, amb: 1 };
    return { music, beds, duck, hour: s.hour };
  }
  function fireLit(s) {
    if (s.outdoor) return false;
    const f = fires[`${s.sceneId}|${s.place}`]; if (!f) return false;
    return f === 'always' || s.season === 'winter' || s.season === 'autumn';
  }

  // ---- clocks: the look-ahead scheduler, and sample synthesis in idle moments ----
  function tick() {
    if (!E) { ticking = false; return; }
    const t0 = clock(); if (ctx.state === 'running') E.advance(ctx.currentTime); cost.tick += clock() - t0;
    setTimeout(tick, 80);
  }
  const idle = typeof requestIdleCallback === 'function' ? f => requestIdleCallback(f, { timeout: 120 }) : f => setTimeout(f, 16);
  function work(d) { if (!E || !E.banks.pending()) { working = false; return; } const t0 = clock(); E.banks.work(d?.timeRemaining && !d.didTimeout ? Math.max(1, Math.min(8, d.timeRemaining() - 1)) : 4); cost.synth += clock() - t0; idle(work); } // SMOOTH: within the idle time there is
  const kick = () => { if (E && !working && E.banks.pending()) { working = true; idle(work); } };

  function apply(s) {
    const t0 = clock(); E.setMood(resolve(s)); cost.apply += clock() - t0;
    const H = Math.floor(s.hour);
    if (lastHour != null && H !== lastHour && !s.paused) for (const b of data.bells || []) if (b.hours.includes(H) && matches(b.when, { ...s, fire: false })) { E.bells(H % 12 || 12, b); break; }
    lastHour = H;
    if (s.who != null && s.money != null) { if (s.who === lastWho && lastMoney != null && s.money < lastMoney - 0.5) api.ui('buy'); lastWho = s.who; lastMoney = s.money; } // money spent: the till
    kick();
  }

  const api = {
    start() {
      if (ctx) { if (!isMuted && ctx.state !== 'running') ctx.resume().catch(() => {}); return; }
      const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext); if (!AC) return;
      try { ctx = new AC({ latencyHint: 'playback' }); } catch (e) { try { ctx = new AC(); } catch (e2) { return; } }
      E = makeEngine(ctx);
      E.preload(['ui', 'noise', 'piano']); E.levels(levels); E.master(isMuted ? 0 : levels.master, ctx.currentTime, 0.01);
      if (isMuted) ctx.suspend().catch(() => {}); else ctx.resume().catch(() => {});
      document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend().catch(() => {}); else if (!isMuted) ctx.resume().catch(() => {}); });
      if (!ticking) { ticking = true; tick(); }
      if (last) apply(last); kick();
    },
    update(s) { last = s; if (E) apply(s); },
    // SMOOTH: synthesise what the new place's sound still needs now, for up to `ms` (arriving, behind the fade), rather than
    // in idle moments over the next seconds (a long instrument can take longer than a frame)
    prepare(ms) { if (!E || !E.banks.pending()) return; const t0 = clock(); E.banks.work(ms); cost.synth += clock() - t0; },
    thunder(delay, near) { if (E && !isMuted && last && !last.title) { E.banks.get('noise'); E.thunder(delay, near, { indoors: !last.outdoor }); } }, // after a flash: far off, a long roll; close, a crack and then the roll
    animal(kind, near = 0.6) { if (E && !isMuted && last?.outdoor) { const k = kind === 'goose' ? 'geese' : kind; E.animal(k, near); } },
    ui(name) { if (E && !isMuted) E.ui(name); },
    fx(name, o) { if (E && !isMuted && !last?.title) { E.banks.get('noise'); E.fx(name, o); } }, // FEEL: splash, whistle, static, door, engine, horn, anchor, bump, cheer
    setLevels(o = {}) { for (const k of ['master', 'music', 'ambience']) if (typeof o[k] === 'number') levels[k] = clamp01(o[k]); if (E) { E.levels(levels); if (!isMuted) E.master(levels.master); } },
    mute(on) {
      isMuted = !!on; if (!E) return;
      if (isMuted) { E.master(0, ctx.currentTime, 0.08); setTimeout(() => { if (isMuted) ctx.suspend().catch(() => {}); }, 500); }
      else { ctx.resume().catch(() => {}); E.master(levels.master, ctx.currentTime, 0.2); }
    },
    muted: () => isMuted,
    // GAMES: the beat of what's playing, on the page's clock: { style, beat (s), meter, t0 (performance.now() ms of a downbeat) } or null
    pulse() { if (!E || !ctx || ctx.state !== 'running' || isMuted) return null; const P = E.pulse(); if (!P) return null;
      const lat = (ctx.outputLatency || ctx.baseLatency || 0), now = clock(); return { style: P.style, beat: P.beat, meter: P.meter, t0: now - (ctx.currentTime - P.at - lat) * 1000 }; },
    style: () => (last ? resolve(last).music?.style || null : null), // GAMES: the style the place calls for now
    levels: () => ({ ...levels }),
    started: () => !!E,
    debug: () => (E ? { state: ctx.state, ...E.status(), mood: last && resolve(last), nearWater: last?.nearWater, mainThreadMsPerSec: Object.fromEntries(['tick', 'apply', 'synth'].map(k => [k, +(cost[k] / ((clock() - cost.since) / 1000)).toFixed(2)])) } : null),
  };
  return api;
}
