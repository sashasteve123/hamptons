// The sky, seen from above. A top-down view shows almost no sky, so the sky is shown where it lands: on the water and
// the wet sand (render/water.js lays these bands over them), in the haze at the edge of the frame, through the windows
// of a room, in the fog. This file works out, once a frame, what the sky is doing:
//   bands  the colour of the sky reflected on open water, far (the top of the frame) to near: a pale sheen by day, peach
//          and lilac at dawn, gold, coral and mauve in the golden hour, ember, magenta and violet at dusk, ink at night;
//          greyed by cloud, slate in a storm, milk in fog, ice-pale in winter
//   sun    where the low sun lies (west in the evening, east at dawn) and how strongly it lays a glittering path
//   moon   its phase (from the day of the season: world.weather.sky.moon), how bright, where it reflects
//   stars  how many show
//   far    lightning far out over the sea (weather.js WX.farFlash), on the side the open sea lies (sky.storms.from)
// and draws the parts that are not water: the storm front's shadow (cloudStyle, in view.js's light), the glow of
// distant lightning and of the moon in the haze (haze), dawn fog lit rose-gold and thicker far off and over the water
// (fog), and the sky through a room's windows, with rain running down the glass (windows).
// World-agnostic: everything comes from world.weather.sky and the calendar.
import { clamp, hash, smooth } from '../core/util.js';
import { SUN } from '../core/time.js';
import { WX } from './weather.js';

// [far, middle, near] reflected on the water: [r, g, b, alpha]
const B = {
  day: [[210, 234, 250, .32], [170, 214, 240, .15], [130, 186, 228, .05]],
  morning: [[255, 230, 206, .28], [222, 218, 238, .13], [160, 196, 230, .05]],
  dawn: [[255, 198, 190, .52], [234, 180, 214, .38], [164, 152, 206, .2]],
  golden: [[255, 196, 108, .64], [255, 150, 116, .46], [214, 128, 162, .28]],
  dusk: [[255, 138, 84, .64], [222, 100, 152, .5], [110, 78, 162, .36]],
  night: [[86, 100, 158, .4], [44, 54, 106, .3], [18, 22, 58, .24]],
  cloud: [[184, 190, 200, .34], [156, 166, 178, .2], [124, 134, 148, .12]],
  storm: [[96, 110, 116, .48], [72, 86, 96, .36], [48, 58, 68, .28]],
  fog: [[230, 232, 236, .32], [218, 222, 228, .22], [204, 210, 218, .12]],
  ice: [[222, 234, 246, .4], [196, 214, 234, .24], [170, 196, 224, .12]],
};
const mix4 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k];
const mixB = (a, b, k) => (k <= 0 ? a : [mix4(a[0], b[0], k), mix4(a[1], b[1], k), mix4(a[2], b[2], k)]);
export const rgba = (c, a = c[3]) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${clamp(a, 0, 1).toFixed(3)})`;
const AXES = { south: [.5, 1, .5, 0], north: [.5, 0, .5, 1], east: [1, .5, 0, .5], west: [0, .5, 1, .5] };

export function makeSky(world) {
  const D = world.weather?.sky || {}, len = world.calendar?.seasonLength || 7, AX = AXES[D.storms?.from] || AXES.south;
  let moonOv = null, f = null, lastDay = 1;
  function moonOn(day) { // 0 new, .5 full; it follows the day of the season
    const cyc = D.moon?.cycle || len, full = D.moon?.full ?? Math.ceil(len / 2);
    const p = moonOv != null ? moonOv : ((((day - 1) - (full - 1)) / cyc + .5) % 1 + 1) % 1;
    return { phase: p, illum: (1 - Math.cos(2 * Math.PI * p)) / 2, waxing: p < .5 };
  }
  const sky = {
    // once a frame (outdoors, and indoors for the windows): what the sky is doing
    frame(state, wx, time) {
      const h = state.hour ?? 12, [rise, set] = SUN[state.season] || [6, 19.5], night = clamp((state.darkness || 0) / .55, 0, 1), gold = state.golden || 0;
      const near = (c, w) => Math.max(0, 1 - Math.abs(h - c) / w), cloud = wx.cloud || 0, fog = wx.fog || 0, storm = wx.storm || 0;
      let b = B.day; b = mixB(b, B.morning, near(rise + 1.8, 1.8)); b = mixB(b, B.dawn, near(rise, 1.3)); b = mixB(b, B.golden, smooth(gold)); b = mixB(b, B.dusk, near(set + .5, 1)); b = mixB(b, B.night, smooth(night));
      b = mixB(b, B.cloud, cloud * .85 * (1 - Math.min(1, storm * 2))); b = mixB(b, B.storm, Math.min(1, storm * 1.2)); b = mixB(b, B.fog, fog * .85);
      if (state.season === 'winter') b = mixB(b, B.ice, .38 * (1 - night * .6));
      const clear = (1 - cloud) * (1 - fog * .85);
      // the low sun: evening in the west (left), morning in the east (right)
      const eve = gold * clear * (1 - night * .85), morn = near(rise + .7, 1.5) * clear * (1 - night * .7), up = eve >= morn;
      const sun = Math.max(eve, morn) > .02 ? { k: Math.max(eve, morn), x: up ? -.14 : 1.14, y: .04, ex: up ? .64 : .36, ey: 1.15,
        c: up ? mix4([255, 222, 160, 1], [255, 150, 88, 1], gold * gold) : [255, 222, 196, 1] } : null;
      lastDay = state.day || 1; const m = moonOn(lastDay), prog = clamp(((h < 12 ? h + 24 : h) - set) / (24 - set + rise), 0, 1);
      const moon = { ...m, x: .8 - .6 * prog, k: night * (1 - cloud) * (1 - fog * .75) * (m.illum > .04 ? .3 + .7 * m.illum : 0) };
      const stars = Math.pow(night, 1.5) * (1 - cloud) * (1 - fog) * (1 - .45 * m.illum);
      const day = (1 - night) * clear * clamp(Math.min(h - rise - .5, set - .6 - h), 0, 1);
      const far = (state.player ? WX.farFlash(time) : 0) * (.3 + .7 * night), flash = state.player ? WX.flash(time) : 0; // far lightning hardly shows against a bright sky
      const warm = Math.max(smooth(gold), near(set + .5, 1), near(rise, 1.3)) * clear * (1 - night * .8); // the warm hours: the water glows with them
      f = { bands: b, sun, moon, stars, day, night, far, flash, warm, time, hour: h, rise, set, fog, dawn: near(rise + .4, 1.6), axis: AX, W: D.water || {} };
      return f;
    },
    get f() { return f; },
    moon: () => moonOn(lastDay), // tests and the debug panel: tonight's moon
    moonTo(p) { moonOv = p == null ? null : p; }, // tests: hold the moon at a phase (null: back to the calendar)
    farFlash(k = .8, hold = 0) { WX.farHold = hold ? hold : null; if (!hold && k) { WX.farAt = performance.now(); WX.farK = k; } }, // tests: lightning far out now (hold: keep it lit)
    // ---- the storm front's shadow (view.js light(): the cloud's multiply fill): the dark wall on the horizon as a storm comes
    // over the water, its front sweeping across, its back edge passing and the dark going away on the far side
    cloudStyle(g, wx, cx, cy, VW, VH, rgb, a) {
      const nr = wx.near || 0, aw = wx.away || 0, si = wx.stormIn ?? 1, so = wx.stormOut || 0, st = wx.storm || 0, flat = `rgba(${rgb},${a.toFixed(3)})`;
      const C = '84,92,118', A = .62, moving = st > .05 && (si < 1 || so > 0);
      if (!moving && nr < .02 && aw < .02) return flat;
      const G = g.createLinearGradient(cx + AX[0] * VW, cy + AX[1] * VH, cx + AX[2] * VW, cy + AX[3] * VH), c = (k, al) => G.addColorStop(clamp(k, 0, 1), `rgba(${C},${clamp(al, 0, 1).toFixed(3)})`);
      if (st <= .05 && nr >= aw) { const r = .22 + .5 * nr; c(0, A * 1.15 * nr); c(r * .45, A * .55 * nr); c(r, a); G.addColorStop(1, flat); } // coming: a dark wall on the sea's side of the sky
      else if (st <= .05) { const r = .45 + .4 * (1 - aw); G.addColorStop(0, flat); c(r, a); c(1, A * .7 * aw); } // going away over the land
      else if (si < 1) { c(0, A); c(si * .9, A * .92); c(si + .3, Math.max(a * .5, A * .25)); c(1, a * .4); } // the front coming over: dark behind it
      else { c(0, A * .25); c(so * .9, A * .5); c(so + .3, A); c(1, A); } // the back edge passing: the light coming back from the sea's side
      return G;
    },
    // ---- the haze (view.js haze(): a sixth-size picture laid on with 'screen'): distant lightning glowing in the clouds on the
    // horizon, the moon's silver light from its side of the sky, the dawn sun through the fog
    haze(hg, w, h, state) {
      if (!f) return; const ax = f.axis;
      if (f.far > .01) { const n = Math.floor(WX.farAt / 997) % 97, ex = ax[0] * w, ey = ax[1] * h;
        for (let i = 0; i < 3; i++) { const along = (hash(n, i, 31) - .5) * 1.3, x = ax[0] === .5 ? w * (.5 + along) : ex + (ax[0] ? -1 : 1) * w * .04, y = ax[1] === .5 ? h * (.5 + along) : ey + (ax[1] ? 1 : -1) * h * .05, r = w * (.28 + hash(n, i, 32) * .3);
          const G = hg.createRadialGradient(x, y, 0, x, y, r); G.addColorStop(0, `rgba(214,206,255,${(.55 * f.far * (i ? .6 : 1)).toFixed(3)})`); G.addColorStop(.5, `rgba(170,160,240,${(.18 * f.far).toFixed(3)})`); G.addColorStop(1, 'rgba(150,140,230,0)');
          hg.fillStyle = G; hg.fillRect(x - r, y - r, r * 2, r * 2); } }
      if (f.moon.k > .05) { const x = f.moon.x * w, y = -h * .12, r = w * .85, G = hg.createRadialGradient(x, y, 0, x, y, r); G.addColorStop(0, `rgba(196,212,255,${(.11 * f.moon.k).toFixed(3)})`); G.addColorStop(1, 'rgba(196,212,255,0)'); hg.fillStyle = G; hg.fillRect(0, 0, w, h); }
      if (f.fog > .08 && f.dawn > .05 && f.night < .9) { const k = f.fog * f.dawn * (1 - f.night), x = w * 1.02, y = h * .08, r = w * .9, G = hg.createRadialGradient(x, y, 0, x, y, r); G.addColorStop(0, `rgba(255,214,176,${(.34 * k).toFixed(3)})`); G.addColorStop(.5, `rgba(255,196,170,${(.1 * k).toFixed(3)})`); G.addColorStop(1, 'rgba(255,196,170,0)'); hg.fillStyle = G; hg.fillRect(0, 0, w, h); }
    },
    // ---- the fog (view.js fogBanks(): drawn small, in world units, then laid over the frame): thicker far off (the top of the
    // frame) and lying on the water, rose-gold while the sun comes up through it
    fog(fg, wx, cx, cy, VW, VH, water) {
      const k = wx.fog || 0; if (k < .02 || !f) return;
      const G = fg.createLinearGradient(0, cy, 0, cy + VH * .55); G.addColorStop(0, `rgba(228,232,238,${(.5 * k).toFixed(3)})`); G.addColorStop(1, 'rgba(228,232,238,0)'); fg.fillStyle = G; fg.fillRect(cx, cy, VW, VH * .55); // distance softens
      for (const [x0, x1] of [[cx, cx + VW * .2], [cx + VW, cx + VW * .8]]) { const S = fg.createLinearGradient(x0, 0, x1, 0); S.addColorStop(0, `rgba(228,232,238,${(.28 * k).toFixed(3)})`); S.addColorStop(1, 'rgba(228,232,238,0)'); fg.fillStyle = S; fg.fillRect(Math.min(x0, x1), cy, VW * .2, VH); }
      if (water) { fg.fillStyle = `rgba(232,236,240,${(.18 * k).toFixed(3)})`; fg.fill(water); } // sea fog lies on the water (lightly: the sea's own blue shows through)
      const dawn = f.dawn * (1 - f.night * .7); if (dawn > .05) { fg.globalCompositeOperation = 'source-atop'; fg.fillStyle = `rgba(255,198,176,${(.38 * dawn).toFixed(3)})`; fg.fillRect(cx, cy, VW, VH); fg.globalCompositeOperation = 'source-over'; } // lit rose-gold from within
    },
    // ---- a room's windows: the sky of the hour through the glass (gold in the golden hour, ink and a star at night, milk in
    // fog), rain beading and running down it, snow drifting past, the lightning; the glazing bars drawn back over it
    windows(g, sc, state, time, cx, cy, VW, VH) {
      if (!sc.lights?.length) return; const wx = WX.now, s = sky.frame(state, wx, time), t = time / 1000, night = s.night, rain = wx.rain || 0, fl = WX.flash(time);
      const top = s.bands[0], mid = s.bands[1], a = .3 + .25 * Math.max(gold(s), night), frame = Math.round(246 * (1 - .55 * night)), fr = `rgb(${frame},${Math.round(frame * .985)},${Math.round(frame * .95)})`;
      let i = 0;
      for (const L of sc.lights) { if (L.kind !== 'window' || !L.window) continue; const w = L.window; i++;
        if (w.X > cx + VW || w.X + w.W < cx || w.Y > cy + VH || w.Y + w.H < cy) continue;
        const X = w.X + 1.6, Y = w.Y, W = w.W - 3.2, H = w.H; g.save(); g.beginPath(); g.rect(X, Y, W, H); g.clip();
        const G = g.createLinearGradient(0, Y, 0, Y + H); G.addColorStop(0, rgba(night > .5 ? [24, 30, 64] : top, a)); G.addColorStop(1, rgba(night > .5 ? [14, 18, 44] : mid, a * .8)); g.fillStyle = G; g.fillRect(X, Y, W, H);
        if (s.stars > .2 && rain < .1) { g.fillStyle = `rgba(255,250,230,${(.8 * s.stars).toFixed(3)})`; for (let k = 0; k < 2; k++) if (hash(i, k, 71) > .4) { const tw = .6 + .4 * Math.sin(t * 2.1 + i + k * 3); g.globalAlpha = tw; g.fillRect(X + hash(i, k, 72) * W, Y + hash(i, k, 73) * H * .7, .55, .55); } g.globalAlpha = 1; }
        if (wx.fog > .05) { g.fillStyle = `rgba(232,234,238,${(.5 * wx.fog).toFixed(3)})`; g.fillRect(X, Y, W, H); }
        if (rain > .03) { g.fillStyle = `rgba(150,160,176,${(.28 * rain).toFixed(3)})`; g.fillRect(X, Y, W, H); // the grey of a wet day
          const n = Math.round(3 + rain * 7), bead = night > .5 ? '200,210,235' : '235,242,250';
          for (let k = 0; k < n; k++) { const sp = .05 + hash(i, k, 81) * .12, c = t * sp + hash(i, k, 82), ph = c - Math.floor(c), run = hash(i, k + Math.floor(c) * 7, 83) > .45; // a bead sits, then lets go and runs down
            const x = X + hash(i, k + Math.floor(c) * 13, 84) * W, y = Y + (run ? Math.max(0, ph - .35) / .65 : .1 + hash(i, k, 85) * .7) * H, r = .32 + hash(i, k, 86) * .32;
            if (run && ph > .35) { g.strokeStyle = `rgba(${bead},${(.35 * rain).toFixed(3)})`; g.lineWidth = .3; g.beginPath(); g.moveTo(x, Math.max(Y, y - 4 - hash(i, k, 87) * 4)); g.quadraticCurveTo(x + .3, y - 1.5, x, y); g.stroke(); }
            g.fillStyle = `rgba(${bead},${(.7 * rain).toFixed(3)})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = `rgba(255,255,255,${(.6 * rain).toFixed(3)})`; g.fillRect(x - r * .4, y - r * .5, r * .5, r * .4); } }
        if (wx.snowing > .05) { g.fillStyle = 'rgba(255,255,255,.85)'; for (let k = 0; k < 4; k++) { const y = Y + ((t * (3 + k) + hash(i, k, 91) * H) % H), x = X + ((hash(i, k, 92) * W + Math.sin(t + k) * 1.5) % W + W) % W; g.fillRect(x, y, .6, .6); } }
        if (fl > .01) { g.fillStyle = `rgba(236,240,255,${(.85 * fl).toFixed(3)})`; g.fillRect(X, Y, W, H); }
        g.restore(); g.fillStyle = fr; g.fillRect(w.X + w.W / 2 - .4, Y, .8, H); g.fillRect(X, Y + 8.5, W, .8); } // the glazing bars
    },
  };
  const gold = s => Math.min(1, (s.sun?.k || 0) * 1.2);
  return sky;
}
