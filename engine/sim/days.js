// DAYS: days as full as the nights (world.days). Four things, all joined through hooks:
//  - Things to do outdoors and to be pampered by: each a small staged experience. You (and whoever is with you) are dressed
//    for it (your own clothes if they'll do, else something lent or hired), put where it happens and seen doing it (a board
//    on the water, a horse at the walk and trot, a bicycle down the lanes, a kayak on the pond, the first tee, a net, a
//    blanket in the dunes, loungers at the spa, the salon's chairs, the boutique's fitting room, a table in the sun); a card
//    with what happens, a little game for doing it properly (ui/play/days.js) or the easy way, a moment with your companion
//    (in their voice), then the time it took, what it did to your needs, skills, money and the people with you, a memory and
//    a line in your diary. Weather, the hour, the season, money and membership decide what you may do.
//  - Day trips beyond the map (Montauk, Shelter Island, the North Fork, the flea market): ask people along (they answer as
//    they feel), set off, a few illustrated moments with choices there, and home in the golden hour together.
//  - A daytime calendar (the market, yoga at sunrise, the tennis, an opening, a charity luncheon, sandcastles, a horse
//    show): in the Journal and on the Now card, invitations by note, the cast and the town coming dressed for it at their own
//    hours, the things to do there; the night's polo is listed with them.
//  - Everyone else does these too: people surfing, riding, golfing, kayaking, cycling, playing at the net and picnicking by
//    day, at their hours, by nature (a `decide` claim, and their rigs drawn the same way as yours).
// Hooks: decide 6, tick, draw 6, act 9, hint 8, move, blocking, back, now, diary, journal, talkMenu 3; the venue chip.
// Saved in state.days = { sent, did, nails, trip, ev: { key: {...} }, won, pend } (bounded; created when first needed).
import { TS, clamp, pick, fill, hash, strHash, chance, dist } from '../core/util.js';
import { centre, tileOf } from '../world/path.js';
import { dress, outfitFor, currentOutfit } from './people.js';
import { GROUND } from '../render/ground.js';
import * as R from '../render/days.js';
import { makeDaysUI } from '../ui/days.js';

export function makeDays(G) {
  const { world, state, clock } = G, D = world.days || {}, W = D.words || {}, OUT = world.map.id, ui = G.ui, pnow = () => performance.now();
  const S = () => { const s = (state.days ||= {}); s.sent ||= {}; s.did ||= {}; s.nails ||= {}; s.ev ||= {}; s.won ||= {}; return s; };
  const me = () => G.me(), P = id => G.people[id], rel = (a, b) => G.social.rel(a, b), today = () => clock.dayIndex(), hr = () => clock.hour();
  const ACTS = D.acts || {}, TRIPS = D.trips || {}, EVENTS = D.events || [];
  const nature = p => new Set([...(p?.def?.personality || []), ...(p?.def?.traits || [])]);
  const fem = p => (p?.def?.look?.sex || p?.sex) === 'f';
  const pron = p => fem(p) ? { they: 'she', them: 'her', their: 'her', They: 'She' } : { they: 'he', them: 'him', their: 'his', They: 'He' };
  const V = (p, x = {}) => ({ name: me()?.short || '', who: p?.short || '', ...(p ? pron(p) : {}), ...x });
  const hh = h => { h = ((h % 24) + 24) % 24; const H = Math.floor(h), m = Math.round((h - H) * 60); return `${((H + 11) % 12) + 1}${m ? ':' + String(m).padStart(2, '0') : ''}${H < 12 ? 'am' : 'pm'}`; };
  const wd = () => clock.weekday(), wdOf = d => ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'][((d % 7) + 7) % 7];
  const money = () => !!state.cheats?.money;
  const pay = (n, m = me()) => { if (!n || money()) return true; if ((m.money || 0) < n) return false; m.money -= n; return true; };
  const bump = (p, k, v) => { if (!p || !v) return; if (k === 'comfort' && p.comfort == null) { p.mood = clamp((p.mood ?? 60) + v * .4, 0, 100); return; } p[k] = clamp((p[k] ?? 60) + v, 0, 100); };
  const sc = id => G.scene(id), outScene = () => G.outdoor;
  const at = (x, y) => ({ x: centre(x), y: centre(y) + 4 });
  // merge what the world says into the shared lists: plan kinds, memory lines, diary words
  for (const k of D.plans || []) if (!(world.plans ||= []).some(x => x.id === k.id)) world.plans.push(k);
  { const M = (world.lines.memory ||= {}); for (const k in D.memory || {}) M[k] ||= D.memory[k]; const N = ((world.lines.nature ||= {}).mind ||= {}); for (const k in W.mind || {}) N[k] ||= W.mind[k]; } // what they're doing, on their card

  // =====================================================================================================================
  // WHO MAY: the hour, the season, the weather, the day, money, membership
  // =====================================================================================================================
  const isMember = p => !!p && ((D.members?.ids || []).includes(p.id) || (D.members?.roles || []).includes(p.def?.role));
  const wxWord = () => state.weather || 'clear';
  function weatherWhy(w = {}) { const x = wxWord(); if ((w.not || []).includes(x)) return W.nope?.[x] || W.nope?.storm || 'Not in this weather.'; if (w.rain === false && x === 'rain') return W.nope?.rain; return ''; }
  function why(id, o = {}) {
    const a = ACTS[id]; if (!a) return 'No.'; const h = hr(), m = me();
    if (a.seasons && !a.seasons.includes(clock.season())) return W.nope?.season || 'Not in this season.';
    if (a.weekdays && !a.weekdays.includes(wd())) return fill(W.nope?.weekdays || '{n}: {when}.', { n: a.n, when: a.weekdays.map(d => ({ mon: 'Mondays', tue: 'Tuesdays', wed: 'Wednesdays', thu: 'Thursdays', fri: 'Fridays', sat: 'Saturdays', sun: 'Sundays' })[d] || d).join(' and ') });
    if (a.days?.closed?.includes(wd())) return W.nope?.closed || 'Closed today.';
    if (a.hours && (h < a.hours[0] || h > a.hours[1] - Math.min(1, (a.mins || 60) / 120))) return fill(W.nope?.hour || '', { n: a.n, from: hh(a.hours[0]), to: hh(a.hours[1]) });
    if (!a.indoor && !a.venues && clock.darkness() > .3) return W.nope?.dark || 'It is dark.';
    const ww = weatherWhy(a.weather); if (ww && !a.indoor) return ww;
    if ((m.energy ?? 60) < 8 && (a.needs?.energy || 0) < 0) return W.nope?.tired || 'Too tired.';
    if (a.member && !isMember(m) && !(o.crew || crewOf(m)).some(isMember)) return W.nope?.member || 'Members only.';
    const cost = priceOf(a, m, o.crew || crewOf(m)); if (cost && !money() && (m.money || 0) < cost) return fill(W.nope?.money || '', { price: G.price(cost), have: G.money(m) });
    if (RUN || TRIP) return W.nope?.busy || 'Busy.';
    return ''; }
  function priceOf(a, m = me(), crew = []) { if (!a.price && !a.memberPrice) return 0; if (a.member) { const mem = isMember(m); return (mem ? a.memberPrice || 0 : a.price) + (mem ? crew.filter(c => !isMember(c)).length * (a.price - (a.memberPrice || 0)) : 0); } return a.price || 0; }
  const crewOf = (m = me()) => Object.values(G.people).filter(p => p !== m && !p.playing && p.follow === m.id && p.scene === m.scene && !p.extra).slice(0, 3);

  // =====================================================================================================================
  // WHAT TO WEAR: their own if it'll do, else something lent or hired (worn for the day, then back into what they had on)
  // =====================================================================================================================
  function kitOutfit(p, kid) { const K = D.kits?.[kid]; if (!K) return null; const sex = fem(p) ? 'f' : 'm', id = `day_kit_${kid}_${sex}`, w = (p.def.wardrobe ||= []);
    let o = w.find(x => x.id === id); const cold = ['spring', 'autumn', 'winter'].includes(clock.season()) && K.cold;
    const layers = [...(K[sex] || K.f || [])].map(l => ({ ...l })); if (cold) layers.push({ ...K.cold });
    if (!o) { o = { id, name: K.name, desc: K.desc || '', for: ['kit'], season: 'all', layers, kit: kid }; w.push(o); } else o.layers = layers; return o; }
  // swimwear (and nothing over it) is for the water, the sand, the pool and the spa: not for a pond's grassy shore or a lane
  const SWIMK = ['swimsuit'], SWIMT = ['bikini', 'bandeau', 'swim_shorts'];
  const swimOnly = o => { const L = o?.layers || []; return L.some(l => SWIMK.includes(l.k) || ((l.k === 'top' || l.k === 'bottom') && SWIMT.includes(l.type))) && !L.some(l => l.k === 'dress' || l.k === 'outer' || ((l.k === 'top' || l.k === 'bottom') && !SWIMT.includes(l.type))); };
  const wetAct = a => !!(a.wet || a.beachy || a.rig === 'spa' || /beach|pool|swim/.test(a.place || '') || /ocean|sea|bay|pool/.test(a.site?.on || ''));
  const fits = (o, a) => { if (!o) return false; const f = o.for || [];
    if (swimOnly(o) && !wetAct(a)) return false;
    if (f.includes('sleep') && !f.includes('day')) return false;
    if (a.wearActs?.length && (o.acts || []).some(x => a.wearActs.includes(x))) return true;
    if (a.wear?.length) return f.some(t => a.wear.includes(t));
    return !f.includes('sleep') && !(f.includes('formal') && !f.includes('day')) && !(f.includes('swim') && !f.includes('beach') && !f.includes('day') && !a.beachy) && f.length > 0; };
  function dressFor(p, a, run) { const cur = currentOutfit(p), se = clock.season(), cold = a.coldKit && (a.coldSeasons || []).includes(se);
    run.prev[p.id] = { outfit: p.outfit, by: p.dressedByPlayer, occ: p.occasion };
    if (!cold && !a.alwaysKit && fits(cur, a)) return null;
    let o = null; if (!cold && !a.alwaysKit && a.wear?.length) { const own = outfitFor(p, a.wear[0], se, { weather: state.weather }); if (fits(own, a)) o = own; }
    if (!o && !cold && !a.alwaysKit && a.wearActs?.length) o = (p.def.wardrobe || []).find(x => (x.acts || []).some(t => a.wearActs.includes(t)) && (x.season === 'all' || !x.season || (se === 'winter') === (x.season === 'winter')));
    if (!o) o = kitOutfit(p, cold ? a.coldKit : a.kit) || (a.wear?.length ? null : outfitFor(p, 'day', se));
    if (!o) return null; p.outfit = o.id; if (p.playing) p.dressedByPlayer = true; G.pcacheClear?.(); return o; }
  function undress(p, run) { const pv = run.prev[p.id]; if (!pv) return; const o = currentOutfit(p); if (o?.kit || run.a.alwaysKit) { p.outfit = pv.outfit; p.dressedByPlayer = pv.by; G.pcacheClear?.(); return o?.name; } }

  // =====================================================================================================================
  // WHERE IT HAPPENS: sites found on the ground near the data's anchor (water deep enough, open land), cached per scene
  // =====================================================================================================================
  const shoreCache = new Map();
  function waterDist(scn) { if (shoreCache.has(scn.id)) return shoreCache.get(scn.id); const w = scn.w, h = scn.h, d = new Float32Array(w * h).fill(99), q = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!GROUND[scn.ground[y][x]]?.water) { d[y * w + x] = 0; q.push(y * w + x); }
    for (let i = 0; i < q.length; i++) { const k = q[i], x = k % w, y = (k / w) | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + a, ny = y + b; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue; const n = ny * w + nx; if (d[n] > d[k] + 1) { d[n] = d[k] + 1; q.push(n); } } }
    shoreCache.set(scn.id, d); return d; }
  const groundIs = (scn, tx, ty, on) => { const g = scn.ground[ty]?.[tx]; if (!g) return false; if (on === 'land') return !!GROUND[g]?.walk && !scn.solid?.[ty]?.[tx]; if (on === 'water') return !!GROUND[g]?.water; return g === on; };
  // n places on the site, spread apart, nearest the anchor first (tiles, fractional)
  function siteSpots(a, n = 4) { const s = a.site || {}; if (s.spots && Array.isArray(s.spots) && Array.isArray(s.spots[0])) return s.spots.slice(0, Math.max(n, s.spots.length)).map(([x, y, f]) => ({ x, y, face: f }));
    const scn = outScene(), [ax, ay] = s.near || [0, 0], dd = /water|ocean|bay|pond/.test(s.on) ? waterDist(scn) : null, out = [], sp = s.spread || 2;
    const cands = []; for (let r = 0; r <= 9; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const tx = Math.round(ax) + dx, ty = Math.round(ay) + dy;
      if (!groundIs(scn, tx, ty, s.on || 'land')) continue; if (dd) { const dep = dd[ty * scn.w + tx]; if (dep < (s.depth?.[0] ?? 1) || dep > (s.depth?.[1] ?? 9)) continue; } cands.push([tx, ty]); }
    for (const c of cands) { if (out.every(o => Math.hypot(o.x - c[0], o.y - c[1]) >= sp * .7)) out.push({ x: c[0], y: c[1] }); if (out.length >= n) break; }
    return out.length ? out : [{ x: ax, y: ay }]; }
  // a route in world units, kept to the water or the land it's for (points that aren't are nudged to the nearest that is)
  function routeOf(a) { const s = a.site || {}; if (!s.route) return null; if (a._route) return a._route; const scn = outScene(), on = s.on || 'land';
    const pts = s.route.map(([x, y]) => { let tx = Math.round(x), ty = Math.round(y); if (on !== 'land' && !groundIs(scn, tx, ty, on)) { let best = null, bd = 1e9; for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) if (groundIs(scn, tx + dx, ty + dy, on) && dx * dx + dy * dy < bd) { bd = dx * dx + dy * dy; best = [tx + dx, ty + dy]; } if (best) { x = best[0]; y = best[1]; } } return { x: centre(x), y: centre(y) + 4 }; });
    if (s.road) for (let i = 0; i < pts.length; i++) { const p0 = pts[Math.max(0, i - 1)], p1 = pts[Math.min(pts.length - 1, i + 1)], dx = p1.x - p0.x, dy = p1.y - p0.y, L = Math.hypot(dx, dy) || 1; pts[i] = { x: pts[i].x - dy / L * 7, y: pts[i].y + dx / L * 7 }; } // keep to the right
    let len = 0; for (let i = 1; i < pts.length; i++) { pts[i].d = (len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y)); } pts[0].d = 0; pts.len = len; return (a._route = pts); }
  function along(rt, dd) { if (!rt) return null; const L = rt.len || 1, u = ((dd % L) + L) % L; for (let i = 1; i < rt.length; i++) if (rt[i].d >= u) { const a = rt[i - 1], b = rt[i], k = (u - a.d) / Math.max(1e-3, b.d - a.d); return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, dx: b.x - a.x, dy: b.y - a.y }; } return { ...rt[rt.length - 1], dx: 1, dy: 0 }; }

  // =====================================================================================================================
  // THE RIGS: p._day = { k, ... } on anyone doing something by day; tick animates, draw draws (see the draw hook)
  // =====================================================================================================================
  const H_ = p => (p.sex === 'm' || p.def?.look?.sex === 'm' ? 40 : 37.5) * ({ petite: .93, slight: .96, tall: 1.02, broad: 1.01 }[p.def?.look?.build] || 1);
  const horseLook = (a, p) => { const hs = a?.horses || ACTS.ride?.horses || [{}]; return hs[strHash(p.id) % hs.length]; };
  function rig(p, k, o = {}) { p._day = { k, t: 0, ph: hash(strHash(p.id), 3) * 6, f: 1, mode: 'still', ...o }; p.moving = false; p.path = null; p.route = null; return p._day; }
  function unrig(p) { if (!p) return; p._day = null; if (String(p.hold || '').startsWith('days')) p.hold = null; }
  function put(p, scene, x, y, pose = 'stand', face) { if (p.scene !== scene) p.scene = scene; p.x = x; p.y = y; p.pose = pose; if (face) p.face = face; p.path = null; p.route = null; p.moving = false; p.goal = null; }

  function tickRig(p, dt, t) { const d = p._day; if (!d) return; d.t += dt; const a = ACTS[d.act];
    if (d.k === 'horse' || d.k === 'bike' || d.k === 'sup' || d.k === 'kayak') { const rt = d.route; if (!rt) return;
      const sp = d.k === 'horse' ? ({ stand: 0, walk: 22, trot: 46, canter: 78 }[d.gait] ?? 22) : d.k === 'bike' ? (d.stop ? 0 : 52) : d.k === 'sup' ? 15 : 20;
      if (!d.stop) d.dist += sp * dt; const q = along(rt, d.dist - (d.lag || 0)); if (!q) return; p.x = q.x; p.y = q.y; if (Math.abs(q.dx) > .5) d.f = q.dx > 0 ? 1 : -1; p.face = d.f > 0 ? 'right' : 'left';
      d.ph += dt * (d.k === 'horse' ? ({ walk: 4.2, trot: 9, canter: 8, stand: 0 }[d.gait] || 4) : d.k === 'bike' ? (d.stop ? 0 : 6) : d.k === 'sup' ? 2.4 : 3.2); return; }
    if (d.k === 'board') { d.ph += dt * 1.6;
      if (d.mode === 'ride' || d.mode === 'paddle' || d.mode === 'wipe') { const u = clamp(d.t / d.dur, 0, 1), e = d.mode === 'ride' ? u * u * (3 - 2 * u) : u; p.x = d.from.x + (d.to.x - d.from.x) * e; p.y = d.from.y + (d.to.y - d.from.y) * e; if (d.mode === 'wipe' && u > .3) d.under = u < .7;
        if (u >= 1) { if (d.mode === 'ride') { d.mode = d.fall ? 'wipe' : 'paddle'; d.t = 0; d.from = { x: p.x, y: p.y }; d.to = d.fall ? { x: p.x + d.f * 10, y: p.y + 6 } : { ...d.home }; d.dur = d.fall ? 1.6 : 5.2; d.fall = false; } else if (d.mode === 'wipe') { d.mode = 'paddle'; d.t = 0; d.under = false; d.from = { x: p.x, y: p.y }; d.to = { ...d.home }; d.dur = 5; } else { d.mode = 'sit'; d.t = 0; p.x = d.home.x; p.y = d.home.y; } } }
      p.face = d.f > 0 ? 'right' : 'left'; return; }
    if (d.k === 'golf') { if (d.swing != null) { d.swing += dt * (d.swing < .45 ? .55 : 1.8); if (d.swing >= 1.4) { d.swing = null; d.ball = { t: 0, x0: p.x + d.f * 3, y0: p.y, dx: d.f * (60 + hash(d.n || 1, 3) * 40), dy: -20 - hash(d.n || 1, 4) * 26 }; } }
      if (d.ball) { d.ball.t += dt; if (d.ball.t > 2.6) d.ball = null; } p.face = d.f > 0 ? 'right' : 'left'; return; }
    if (d.k === 'volley') { d.ph += dt; return; }
    if (d.k === 'yoga') { d.ph += dt * .5; return; }
  }

  // =====================================================================================================================
  // DOING IT: the run (one at a time, yours)
  // =====================================================================================================================
  let RUN = null, TRIP = null;
  const U = makeDaysUI(G, { D, hh, me, V, ACTS, TRIPS, EVENTS });

  function start(id, o = {}) {
    const a = ACTS[id], m = me(); if (!a || !m) return false; const crew = (o.crew || crewOf(m)).filter(p => p && p !== m && !p.playing).slice(0, 3);
    const no = why(id, { crew }); if (no) { G.toast(a.n, no, { pri: 1 }); return false; }
    if (a.glam === 'salon') return salonWith(a, crew);
    if (a.rig === 'table') return table(id, a, crew, o);
    const cost = priceOf(a, m, crew);
    const run = RUN = { id, a, crew, all: [m, ...crew], prev: {}, n: 0, beats: [...(a.beats || [])], score: [], spent: cost, t0: clock.time, mins: 0, lines: [], kitName: '', bonus: 0, landed: 0, tried: 0, plan: o.plan || null };
    ui.close(); G.endMoment?.();
    ui.fade(() => { if (!pay(cost)) { RUN = null; return; } for (const p of run.all) { const k = dressFor(p, a, run); if (p === m && k) run.kitName = k.name; } for (const p of crew) { p.hold = 'days'; p.follow = null; } stage(run); },
      () => { if (RUN !== run) return; const t0 = fill(pick(crew.length ? a.openWith || a.open : a.open) || '', V(crew[0], { horse: run.horse?.n || '', horse2: run.horse2?.n || '' }));
        if (run.kitName && D.kits) ui.inner(fill(W.kit?.change || '', { kit: run.kitName }));
        intro(t0); }, 650);
    return true; }

  // put everyone where it happens, each on their rig
  function stage(run) { const a = run.a, m = me(), all = run.all, k = a.rig;
    if (a.indoor || k === 'shop' || k === 'salon') { const scn = a.site?.scene || G.places[a.place]?.scene; const pl = G.places[a.place]; const spots = (pl?.spots || []).filter(Array.isArray);
      if (scn && m.scene !== scn) G.place(m, scn, ...(spots[0] || [4, 6]).slice(0, 2)); all.forEach((p, i) => { const s = spots[i % Math.max(1, spots.length)] || [4 + i, 6]; put(p, scn, centre(s[0]) + (i >= spots.length ? 10 : 0), centre(s[1]) + 4, s[2] === 'sit' ? 'sit' : 'stand', i ? 'left' : 'right'); if (p !== m) p.hold = 'days'; });
      G.moment?.(m.x, m.y - 6, 9e5, 1.7); return; }
    if (m.scene !== OUT) G.place(m, OUT, Math.round(a.site?.shore?.[0] || a.site?.near?.[0] || 0), Math.round(a.site?.shore?.[1] || a.site?.near?.[1] || 0));
    for (const p of all) { if (p !== m) p.scene = OUT; p.wet = a.wet ? p.wet : p.wet; }
    const sp = siteSpots(a, all.length + 2);
    if (k === 'board') all.forEach((p, i) => { const s = sp[i % sp.length], w = at(s.x, s.y); put(p, OUT, w.x + (i >= sp.length ? 14 : 0), w.y, 'stand', 'right'); rig(p, 'board', { act: run.id, mode: 'sit', home: { x: p.x, y: p.y }, f: 1, len: 30, c: ['#f2d040', '#f4f0e6', '#2f7fb6', '#e8506a'][i % 4] }); p.wet = true; });
    if (k === 'sup' || k === 'kayak' || k === 'bike' || k === 'horse') { const rt = routeOf(a); run.horse = k === 'horse' ? horseLook(a, m) : null;
      const others = (a.horses || []).filter(h => h !== run.horse); run.horse2 = others[0] || run.horse;
      all.forEach((p, i) => { const d = rig(p, k, { act: run.id, route: rt, dist: 0, lag: i * (k === 'horse' ? 44 : k === 'bike' ? 30 : 34), gait: 'walk', look: k === 'horse' ? (i ? others[(i - 1) % Math.max(1, others.length)] || run.horse : run.horse) : null, c: ['#7fb6c8', '#f2c6d2', '#f2e8d0', '#c8283a'][i % 4], kc: ['#e8743a', '#f2c84a', '#3d8fae', '#7ac0c8'][i % 4] }); d.stop = true; const q = along(rt, -d.lag); put(p, OUT, q.x, q.y, 'stand', 'right'); });
      run.follow = true; if (k === 'sup' || k === 'kayak') G.moment?.(m.x, m.y - 10, 9e5, 1.55); return; }
    if (k === 'golf') { all.forEach((p, i) => { const s = sp[i % sp.length], w = at(s.x, s.y); put(p, OUT, w.x, w.y, 'stand', s.face || 'right'); rig(p, 'golf', { act: run.id, f: (s.face || 'right') === 'left' ? -1 : 1, swing: null, n: i }); }); const c0 = at(...a.site.near); G.moment?.(c0.x + 6, c0.y - 8, 9e5, 1.7); return; }
    if (k === 'volley') { const net = a.site?.net || [a.site.near[0] - 2.5, a.site.near[1], 5]; run.net = { x: centre(net[0]) - 8, y: centre(net[1]) + 4, w: net[2] * TS };
      const need = Math.max(0, (a.needPlayers || 4) - all.length), fill2 = strangers(need, ['beach', 'beach_swim', 'le_bleu'], run); run.extra = fill2; const players = [...all, ...fill2];
      players.forEach((p, i) => { const s = sp[i % sp.length], w = at(s.x, s.y); put(p, OUT, w.x, w.y, 'stand', s.face || 'down'); rig(p, 'volley', { act: run.id, side: i < 2 ? 0 : 1, i }); if (p !== m) p.hold = 'days'; });
      run.ball = { t: 0, from: players[0], to: players[2] || players[1], h: 0 }; run.players = players; G.moment?.(run.net.x + run.net.w / 2, run.net.y - 6, 9e5, 1.75); return; }
    if (k === 'picnic') { const b = a.site?.blanket || a.site.near; run.blanket = at(b[0], b[1]); all.forEach((p, i) => { const s = sp[i % sp.length], w = at(s.x, s.y); put(p, OUT, w.x + (i >= 2 ? (i - 1.5) * 14 : 0), w.y + (i >= 2 ? 10 : 0), 'sit', s.face || (i % 2 ? 'left' : 'right')); rig(p, 'picnic', { act: run.id }); }); G.moment?.(run.blanket.x, run.blanket.y - 8, 9e5, 1.85); return; }
    if (k === 'spa') { const pl = G.places[a.site?.spots?.[0] || a.place]; const ls = (pl?.spots || []).filter(s => Array.isArray(s) && s[2] === 'lie'); all.forEach((p, i) => { const s = ls[i % Math.max(1, ls.length)] || [a.site.near[0] + i * 2, a.site.near[1], 'lie']; const w = at(s[0], s[1]); put(p, OUT, w.x, w.y, 'lie', 'down'); rig(p, 'spa', { act: run.id }); }); G.moment?.(m.x + (all.length > 1 ? 16 : 0), m.y - 6, 9e5, 1.85); return; }
    const w = at(...a.site.near); for (const p of all) put(p, OUT, w.x, w.y, 'stand'); G.moment?.(w.x, w.y, 9e5, 1.7); }
  // two people from the beach to make up a game (any free background people; never the cast, never anyone at work)
  function strangers(n, places, run) { if (n <= 0) return []; const m = me(), out = [];
    const ok = p => !p.playing && !p.core && !p.hold && !p.follow && !p.extra && !/work|sleep|lifeguard|shoot/.test(G.routineNow(p).act) && !run.all.includes(p) && (p.def.age || 30) >= 16;
    const near = Object.values(G.people).filter(p => ok(p) && p.scene === m.scene && dist(p.x, p.y, m.x, m.y) < 40 * TS).sort((a, b) => dist(a.x, a.y, m.x, m.y) - dist(b.x, b.y, m.x, m.y));
    const rest = Object.values(G.people).filter(p => ok(p) && !near.includes(p) && /sporty|outdoorsy|party_animal/.test((p.def.personality || []).join(' ')));
    for (const p of [...near, ...rest]) { if (out.length >= n) break; out.push(p); p.hold = 'days'; const pv = { outfit: p.outfit, by: p.dressedByPlayer }; run.prev[p.id] = pv; const o = outfitFor(p, 'beach', clock.season()); if (o) p.outfit = o.id; }
    return out; }

  function intro(text) { const run = RUN; if (!run) return; const a = run.a, opts = [];
    if (a.menu) return spaMenu(text);
    if (a.rig === 'shop') return U.fitting(run, text, res => finish(res));
    if (a.colours) return U.nails(run, text, c => { S().nails[me().id] = c[1]; run.colour = c[0]; run.lines.push(c[0]); step(fill(pick(a.steps?.ride || [W.quick]) || '', V(run.crew[0])), () => afterStep()); });
    if (a.game) opts.push({ t: a.gameT || W.properly, p: 1, f: () => play() });
    opts.push({ t: a.quickT || W.quick, p: !a.game, f: () => quick() });
    opts.push({ t: W.stop || 'Call it a day', f: () => finish() });
    U.card(run, { text, opts }); }
  // the easy way: watch it happen (a few seconds of it), how it went by your skill and a little luck
  function quick() { const run = RUN; if (!run) return; const a = run.a, lv = G.skills?.level?.(a.skill) ?? 3, ok = chance(clamp(.42 + lv * .055 + run.n * .05, .3, .92));
    run.score.push(ok ? .55 + lv * .02 : .3); act(run, ok); const L = ok ? a.steps?.ride : a.steps?.wipe || a.steps?.ride;
    step(fill(pick(L || ['…']), V(run.crew[0], { horse: run.horse?.n || '' })), () => afterStep()); }
  function play() { const run = RUN; if (!run) return; const a = run.a, m = me(), cmp = run.crew[0];
    U.game(a.game, { act: a, who: cmp, level: G.skills?.level?.(a.skill) ?? 3, horse: run.horse }, res => { if (!RUN) return null; if (res.skipped) { setTimeout(quick, 200); return null; }
      const s = clamp(res.score ?? 0, 0, 1); run.score.push(s); run.bonus += s; const b = s >= .72 ? 'lovely' : s >= .45 ? 'good' : 'gentle';
      const grew = []; if (a.skill && G.skills) { G.skills.practise(a.skill, 2 + s * 3); grew.push(fill(W.end?.grew || '{skill}', { skill: G.skills.by?.[a.skill]?.n || a.skill })); }
      bump(m, 'mood', 2 + s * 5);
      const say = cmp ? lineFor(cmp, run.id, b) : ''; if (say && cmp) setTimeout(() => { G.say(cmp, say); G.emote(cmp, b === 'lovely' ? 'heart' : 'note', 2400); }, 900);
      return { band: b, title: { lovely: 'Lovely', good: 'Good', gentle: 'Gentle' }[b], line: fill(pick((s >= .45 ? a.steps?.ride : a.steps?.wipe) || a.steps?.ride || ['']) || '', V(cmp, { horse: run.horse?.n || '' })), who: cmp || null, say, grew, done: 'Go on' }; },
      () => { if (!RUN) return; act(RUN, (RUN.score.at(-1) || 0) >= .45); setTimeout(() => afterStep(), 1200); }); }
  // what it looks like in the world: a wave caught, a lap at the trot, the next stretch of the lanes, a swing, a rally
  function act(run, ok) { const a = run.a, m = me(), k = a.rig;
    if (k === 'board') run.all.forEach((p, i) => { const d = p._day; if (!d || d.mode !== 'sit') return; setTimeout(() => { if (!p._day) return; d.mode = 'ride'; d.t = 0; d.from = { x: p.x, y: p.y }; const sh = a.site?.route ? at(...a.site.route[1]) : { x: p.x, y: p.y + 60 }; d.to = { x: p.x + d.f * (40 + i * 6), y: Math.min(sh.y, p.y + 40) }; d.dur = 4.2; d.fall = p === m ? !ok : chance(.3); }, i * 900); });
    if (k === 'horse') { const g = run.n === 0 ? 'trot' : run.n === 1 ? 'canter' : 'walk'; for (const p of run.all) { const d = p._day; if (d) { d.stop = false; d.gait = g; } } setTimeout(() => { for (const p of run.all) if (p._day) p._day.gait = 'walk'; }, 5200); }
    if (k === 'bike' || k === 'sup' || k === 'kayak') for (const p of run.all) { const d = p._day; if (d) d.stop = false; }
    if (k === 'golf') run.all.forEach((p, i) => setTimeout(() => { const d = p._day; if (d) { d.swing = 0; d.n = (d.n || 0) + 1; } }, i * 1800));
    if (k === 'volley') run.rally = 6 + (ok ? 6 : 0); }
  // the step's line on the card, the world moving under it, then on
  function step(text, next) { const run = RUN; if (!run) return; run.n++; U.card(run, { text, opts: [], busy: true }); setTimeout(() => { if (RUN === run) next(); }, run.a.rig === 'bike' ? 5200 : 4600); }
  function afterStep() { const run = RUN; if (!run) return; const a = run.a;
    if (a.rig === 'bike') { const stop = (a.stops || [])[run.n - 1]; if (stop) { for (const p of run.all) if (p._day) p._day.stop = true; if (stop.price) pay(stop.price) && (run.spent += stop.price); if (stop.food) G.feed?.(me(), stop.food); if (stop.mood) bump(me(), 'mood', stop.mood); return beatOr(fill(stop.text, V(run.crew[0]))); } }
    if (['sup', 'kayak', 'horse'].includes(a.rig)) for (const p of run.all) if (p._day && a.rig !== 'horse') p._day.stop = true;
    beatOr(''); }
  function beatOr(lead) { const run = RUN; if (!run) return; const a = run.a, cmp = run.crew[0];
    if (cmp && run.beats.length && (run.n === 1 || run.n === 3)) { const B = run.beats.shift(); return U.card(run, { text: (lead ? lead + ' ' : '') + fill(pick(B.text), V(cmp)), opts: B.choices.map(c => ({ t: fill(c.t, V(cmp)), f: () => react(c) })) }); }
    if (!cmp && run.n === 1 && a.alone?.length) ui.inner(pick(a.alone));
    const more = run.n < (a.rig === 'bike' ? (a.stops?.length || 0) + 1 : 3), opts = [];
    if (more) { if (a.game && a.rig !== 'bike') opts.push({ t: a.gameT || W.properly, f: () => play() }); opts.push({ t: run.n ? (a.rig === 'bike' ? 'Ride on' : W.more || 'One more') : (a.quickT || W.quick), p: 1, f: () => quick() }); }
    opts.push({ t: more ? W.stop || 'Call it a day' : 'Head back', p: !more, f: () => finish() });
    U.card(run, { text: lead || fill(pick(cmp ? a.openWith || a.open : a.open) || '', V(cmp, { horse: run.horse?.n || '' })).split('.')[0] + '…', opts, soft: !lead }); }
  // a moment between you: how it lands depends on who they are, how they feel about you, and their mood
  function pref(p, s) { const St = D.styles?.[s]; if (!St) return 0; const N = nature(p); let k = 0; for (const t of St.likes || []) if (N.has(t)) k++; for (const t of St.dislikes || []) if (N.has(t)) k--; return clamp(k, -2, 2); }
  function react(c) { const run = RUN; if (!run) return; const cmp = run.crew[0], m = me(), R0 = rel(cmp.id, m.id), pf = pref(cmp, c.s), land = chance(clamp(.45 + R0.f / 220 + pf * .15 + ((cmp.mood ?? 60) - 50) / 300, .1, .95));
    run.tried++; if (land) run.landed++;
    const said = fill(c.t, V(cmp)); ui.inner(/^["“]/.test(said) ? 'You say it: ' + said : 'You ' + said.charAt(0).toLowerCase() + said.slice(1).replace(/[.!]?$/, '.'));
    const own = D.voices?.[cmp.id]?.react?.[c.s], gen = D.generic?.react?.[c.s]?.[land ? 'land' : 'miss'], line = fill(pick(land && own?.length && chance(.6) ? own : gen || own || ['…']), V(cmp));
    setTimeout(() => { G.say(cmp, line); G.emote(cmp, land ? (c.s === 'sweet' || c.s === 'deep' ? 'heart' : 'note') : 'dots', 2200); if (land && c.s === 'sweet' && (R0.r >= 25 || R0.dating)) G.pair(m, cmp, 'hug', 2400); }, 300);
    G.social.bump(cmp.id, m.id, land ? 3 : -.5, land && (c.s === 'sweet' || c.s === 'deep') && (R0.r >= 15 || R0.dating) ? 2 : 0);
    U.card(run, { text: line ? `${cmp.short}: “${line.replace(/^["“]|["”]$/g, '')}”` : '…', opts: [{ t: 'Go on', p: 1, f: () => (run.a.menu ? spaMenu(pick(run.a.alone || ['…'])) : beatOr('')) }], who: cmp }); }
  // the spa: what you'd like, one after another (each costs and takes its time), a moment between, then out
  function spaMenu(text) { const run = RUN; if (!run) return; const a = run.a, done = run.done ||= new Set();
    const opts = a.menu.filter(t => !done.has(t.id)).map(t => ({ t: t.t + (t.price ? ` · ${G.price(t.price)}` : ''), f: () => { if (!pay(t.price)) return G.toast('Not enough money', `That's ${G.price(t.price)}.`); run.spent += t.price || 0; done.add(t.id); run.mins += t.mins || 30; const m = me(); for (const k of ['energy', 'comfort', 'mood', 'polish', 'fresh']) bump(m, k, t[k] || 0); run.n++;
      run.lines.push(t.t.toLowerCase()); const cmp = run.crew[0];
      if (cmp && run.beats.length && done.size === 1) { const B = run.beats.shift(); return U.card(run, { text: t.say + ' ' + fill(pick(B.text), V(cmp)), opts: B.choices.map(c => ({ t: fill(c.t, V(cmp)), f: () => { react(c); } })) }); }
      spaMenu(t.say); } }));
    opts.push({ t: done.size ? 'Dress and go' : W.stop, p: done.size >= 2, f: () => finish() }); U.card(run, { text, opts }); }
  // the salon: the glam salon itself, with a friend in the next chair and their verdict after
  function salonWith(a, crew) { const cmp = crew[0], m = me(); if (!G.glam?.salon) return false;
    if (cmp) { const pl = G.places[a.place]; const s = (pl?.spots || []).find(Array.isArray); if (s && cmp.scene === m.scene) { put(cmp, cmp.scene, m.x + 14, m.y, 'stand', 'left'); cmp.hold = 'days'; } setTimeout(() => { G.say(cmp, fill(pick(a.openWith), V(cmp))); }, 300); }
    G.glam.salon(); const watch = setInterval(() => { if (ui.blocking()) return; clearInterval(watch); if (!cmp) return; const B = (a.beats || [])[0]; if (cmp.hold === 'days') cmp.hold = null;
      G.say(cmp, fill(pick(a.afterWith), V(cmp))); G.emote(cmp, 'heart', 2400); G.social.bump(cmp.id, m.id, 3, 0); G.memory?.note(cmp.id, 'day', { place: a.memory }); G.friends?.shared?.(cmp, 'salon', true); G.own?.note('played', { diary: fill(pick(a.diaryWith), V(cmp)), who: cmp.id }); if (B && chance(.5)) setTimeout(() => G.say(cmp, pick(D.generic?.good || ['Lovely.'])), 3200); }, 800);
    return true; }

  // ---- brunch and long lunches: a real table at the place, plates, a moment or two, the bill ----
  function table(id, a, crew, o) { const m = me(), cmp = crew[0];
    // the place you're at if it does it, else the first that's open with a table free for all of you
    const here = G.venues?.here?.()?.id, order = [...new Set([o.venue, here && (a.venues || []).includes(here) ? here : null, ...(a.venues || [])].filter(Boolean))];
    let d = null, seats = null, open = 0; for (const v of order) { const dv = G.venues?.byId?.[v]; if (!dv || dv.type !== 'menu' || !G.venues.openAt?.(dv, hr())) continue; open++; const ss = G.venues.pickSeats(dv, 1 + crew.length); if (ss && ss.length >= 1 + crew.length && !ss.some(s => s.standing)) { d = dv; seats = ss; break; } }
    if (!d) { G.toast(a.n, open ? 'Every table is taken. Try again in a little while.' : 'Nowhere open just now.'); return false; }
    const pid = d.id;
    const cost = (a.price || 0) * (1 + crew.length); const run = RUN = { id, a, crew, all: [m, ...crew], prev: {}, n: 0, beats: [...(a.beats || [])], score: [], spent: 0, cost, t0: clock.time, mins: 0, lines: [], venue: d, plan: o.plan || null, landed: 0, tried: 0, bonus: 0 };
    ui.close(); G.endMoment?.();
    ui.fade(() => { if (m.scene !== d.scene) { const pl = G.places[pid]; const s0 = (pl?.spots || []).find(Array.isArray); G.place(m, d.scene, ...(s0 ? s0.slice(0, 2) : [Math.round(seats[0].px / TS), Math.round(seats[0].py / TS)])); }
      run.tables = run.all.map((p, i) => { const s = seats[i]; put(p, d.scene, s.px, s.py, s.pose || 'sit', s.face); if (p !== m) p.hold = 'days'; const items = (G.venues.items?.(d) || []).filter(x => x.food); const T = G.venues.sitDown(p, d, s, { items: items.length ? [pick(items), pick(items)] : [] }); T.phase = 'served'; T.until = 1e12; T.minutes = 999; T.servedAt = clock.time; return T; });
      const c0 = run.all.reduce((s, p) => ({ x: s.x + p.x / run.all.length, y: s.y + p.y / run.all.length }), { x: 0, y: 0 }); G.moment?.(c0.x, c0.y - 14, 9e5, sc(d.scene)?.outdoor ? 1.9 : 1.75); },
      () => { if (RUN !== run) return; ui.close(); const t0 = fill(pick(cmp ? a.openWith || a.open : a.open) || '', V(cmp)); run.n = 1; beatOr(t0); }, 650);
    return true; }

  // ---- the end: time passes, needs, skills, money, the people with you, a memory and the diary; everyone back on land ----
  function finish(extra = {}) { const run = RUN; if (!run || run.over) return; run.over = true; const a = run.a, m = me(), crew = run.crew, cmp = crew[0];
    const s = run.score.length ? run.score.reduce((x, y) => x + y, 0) / run.score.length : .55, spark = run.tried ? run.landed / run.tried : .6, band = s >= .68 && spark >= .5 ? 'lovely' : s >= .42 ? 'good' : 'gentle';
    const k = Math.max(.5, Math.min(1.2, (run.n || 1) / (a.rig === 'bike' ? (a.stops?.length || 0) + 1 : 2.5))), mins = Math.round(run.mins + (a.mins || 60) * (a.menu ? .35 : k)) + (extra.mins || 0);
    const grew = [], N = a.needs || {};
    G.endMoment?.(); U.closeCard();
    ui.fade(() => {
      state.time += mins;
      for (const [kk, v] of Object.entries(N)) bump(m, kk, v * (kk === 'mood' ? (band === 'lovely' ? 1.25 : band === 'gentle' ? .7 : 1) : k));
      if (a.drink) { m.drunk = clamp((m.drunk || 0) + a.drink * k, 0, 100); m.peak = Math.max(m.peak || 0, m.drunk); }
      if (a.wet) { m.wet = true; G.freshen?.(m, 0); }
      if (run.cost) { const each = Math.round(run.cost / run.all.length), mine = run.cost - (cmp && G.social.rel(cmp.id, m.id).f > 30 && chance(.5) ? each * crew.length : 0); if (pay(mine)) run.spent += mine; }
      if (a.skill && G.skills) { const L0 = G.skills.level(a.skill); G.skills.practise(a.skill, 2 + s * 3 + run.n); grew.push(fill(W.end?.grew || '{skill}', { skill: G.skills.by?.[a.skill]?.n || a.skill }) + (G.skills.level(a.skill) > L0 ? ' ✦' : '')); }
      for (const [kk, n] of Object.entries(a.also || {})) G.skills?.practise(kk, n * (.6 + s), m, true);
      for (const p of crew) { const R0 = rel(p.id, m.id), romantic = R0.r >= 15 || R0.dating; G.social.bump(p.id, m.id, 3 + s * 4 + (band === 'lovely' ? 2 : 0) + run.landed, romantic ? 1 + s * 2 : 0); bump(p, 'mood', 6 + s * 6);
        for (const [kk, v] of Object.entries(N)) if (kk !== 'mood') bump(p, kk, v * .8);
        grew.push(fill(romantic && s > .5 ? W.end?.closer || '{who}' : W.end?.warmer || '{who}', { who: p.short }));
        G.memory?.note(p.id, 'day', { place: a.memory || a.n.toLowerCase() }); G.friends?.shared?.(p, 'day_' + run.id, band !== 'lovely'); }
      if (band !== 'gentle') grew.push(W.end?.mood || 'Your mood · lifted'); if (run.spent) grew.push(fill(W.end?.paid || 'Spent {money}', { money: G.price(run.spent) }));
      const dl = fill(pick(fem(m) || !a.diaryM ? (cmp ? a.diaryWith || a.diary : a.diary) : (cmp ? a.diaryWith || a.diaryM : a.diaryM)) || '', V(cmp, { horse: run.horse?.n || '', colour: run.colour || 'A new colour' }));
      if (dl) G.own?.note('played', { diary: dl, who: cmp?.id });
      const did = (S().did[m.id] ||= {}); did[run.id] = (did[run.id] || 0) + 1; S().last = { id: run.id, t: clock.time };
      if (band === 'lovely' && G.arcs?.repAdd && D.rep?.act) G.arcs.repAdd(D.rep.act, { who: crew.map(p => p.id) });
      if (run.plan) { run.plan.happened = 1; run.plan.done = 1; }
      release(run);
    }, () => { const say = cmp ? lineFor(cmp, run.id, band) : ''; if (cmp && say) { G.say(cmp, say); G.emote(cmp, band === 'lovely' ? 'heart' : 'note', 2600); }
      const after = fill(pick(extra.after || (cmp ? a.afterWith || a.after : a.after) || ['']) || '', V(cmp, { horse: run.horse?.n || '' }));
      U.summary({ a, band, line: after, who: cmp, say, grew, mins }); RUN = null; }, 700); }
  function release(run) { const m = me(), a = run.a, back = undress(m, run);
    if (back) setTimeout(() => ui.inner(fill(W.kit?.back || '', { outfit: currentOutfit(m)?.name || '' })), 2400);
    const shore = a.site?.shore ? at(...a.site.shore) : null;
    run.all.concat(run.extra || []).forEach((p, i) => { unrig(p); if (p !== m) undress(p, run);
      if (shore && p.scene === OUT) { p.x = shore.x + i * 14 - (run.all.length - 1) * 7; p.y = shore.y; } if (p.pose === 'lie' || (p.pose === 'sit' && !run.tables)) p.pose = 'stand';
      if (p !== m) { p.hold = null; p.goalKey = null; if (crewIds(run).includes(p.id) && p.scene === m.scene) p.follow = m.id; else G.life?.decide?.(p, true); } });
    if (run.tables) for (const T of run.tables) { T.phase = 'eaten'; T.items.forEach(x => (x.eaten = true)); if (G.venues.live()[T.seat.key] === T) G.venues.clearTable(T); }
    if (m.sitting && !run.tables) { m.sitting = false; } G.unstick?.(m, true); G.pcacheClear?.(); }
  const crewIds = run => run.crew.map(p => p.id);
  function lineFor(p, id, band) { const VV = D.voices?.[p.id] || {}, own = VV[id]?.[band] || VV.any?.[band]; if (own?.length && chance(.7)) return fill(pick(own), V(p));
    for (const t of p.def?.personality || []) { const L = D.natures?.[t]?.[band]; if (L?.length && chance(.4)) return fill(pick(L), V(p)); } return fill(pick(D.generic?.[band] || ['Lovely.']), V(p)); }

  // =====================================================================================================================
  // THEIR OWN DAYS: people surfing, riding, golfing, kayaking, cycling, at the net, picnicking (a decide claim, then a rig)
  // =====================================================================================================================
  let roster = null, rosterDay = -1;
  // what their own routine has them doing at hour h of day d (the last entry that has begun): a night manager asleep through the afternoon is not free for a picnic
  const busyAt = (p, d, h) => { const R = p.def.routine || {}, wk = wdOf(d), list = R[wk] || (wk === 'sat' || wk === 'sun' ? R.weekend : R.weekday) || R.weekday; if (!list?.length) return false; let cur = null; for (const e of list) if (e[0] <= h) cur = e; return !!cur && /sleep|work|shoot|lifeguard|study|cook/.test(cur[2] || ''); };
  function rosterFor(d) { if (rosterDay === d && roster) return roster; rosterDay = d; roster = new Map(); const se = clock.seasonOn ? clock.seasonOn(d) : clock.season();
    for (const [id, a] of Object.entries(ACTS)) { const Np = a.npc; if (!Np || (a.seasons && !a.seasons.includes(se)) || (a.weekdays && !a.weekdays.includes(wdOf(d)))) continue;
      const pool = Object.values(G.people).filter(p => !p.extra && (p.def.age || 30) >= 16 && ((Np.ids || []).includes(p.id) || (Np.roles || []).includes(p.def.role) || (p.def.personality || []).some(t => (Np.traits || []).includes(t))) && !(Np.not || []).includes(p.def.role) && (!Np.member || isMember(p)) && !roster.has(p.id));
      pool.sort((x, y) => hash(strHash(x.id), d, strHash(id)) - hash(strHash(y.id), d, strHash(id)) - ((Np.ids || []).includes(x.id) ? .25 : 0) + ((Np.ids || []).includes(y.id) ? .25 : 0));
      const n = Math.max(1, Math.round((Np.n || 2) * (1 + hash(d, strHash(id), 9) * .6))); let lead = null;
      let took = 0; for (const p of pool) { if (took >= n) break; const u = hash(strHash(p.id), d, 11), dur = (Np.mins?.[0] || 60) + u * ((Np.mins?.[1] || 90) - (Np.mins?.[0] || 60)), from = (Np.hours?.[0] || 9) + hash(strHash(p.id), d, 12) * Math.max(0, (Np.hours?.[1] || 17) - (Np.hours?.[0] || 9) - dur / 60);
        const slot = { act: id, from: Np.pair && lead ? lead.from : from, to: (Np.pair && lead ? lead.from : from) + dur / 60, with: Np.pair && lead ? lead.id : null };
        if ([slot.from, (slot.from + slot.to) / 2, slot.to].some(t => busyAt(p, d, t))) continue; // DUTIES/work first: nobody is given a day out over their sleep or their shift
        took++; roster.set(p.id, slot); if (Np.pair) { if (!lead) lead = { id: p.id, from }; else lead = null; } } }
    return roster; }
  // whatever they put on for a day out is only for the day out: when it's over (or a duty, a plan or a shift gets them first) they're dressed afresh for where they go next
  function npcSteer(p, force) { const r = npcSteer0(p, force); if (!r && p._dayKit) { p._dayKit = false; p._dayDress = null; p.occasion = null; p.dressKey = null; if (!p.dressedByPlayer) G.pcacheClear?.(); } return r; }
  function npcSteer0(p, force) { if (p.playing || p.hold || p.follow || (p.approach && p.approach > pnow()) || G.planFor?.(p.id) || G.outings?.live?.(p.id)) return false;
    const slot = rosterFor(today()).get(p.id), h = hr(); if (!slot || h < slot.from || h >= slot.to) { if (p.goalKey?.startsWith('day:')) { p.goalKey = null; if (p._day && !RUN?.all.includes(p)) unrig(p); } return false; }
    const a = ACTS[slot.act]; if (!a || weatherWhy(a.weather) || (!a.indoor && clock.darkness() > .3) || (a.days?.closed || []).includes(wd())) return false;
    const r = G.routineNow(p); if (/work|sleep|shoot|lifeguard|study/.test(r.act)) return false;
    if (G.own?.onDuty?.(p) || G.own?.mustNow?.(p) || G.own?.activeDuty?.(p.id, h + .5)?.d?.must) return false; // DUTIES: a duty of the day (the salon, church, the farm) before a day out
    if (RUN?.all.includes(p) || RUN?.extra?.includes(p)) return false;
    let goal = null; if (a.indoor || a.rig === 'table') { const pl = G.places[a.place || a.venues?.[0]]; goal = pl && G.life.spotFor(p, pl.id, a.rig === 'table' ? 'eat' : 'stand'); if (goal) goal.act = 'day_' + slot.act; }
    else { const sp = siteSpots(a, 8), i = strHash(p.id) % sp.length, s = a.site?.on && a.site.on !== 'land' ? (a.site.shore || a.site.near) : [sp[i].x, sp[i].y]; goal = { scene: OUT, x: Math.round(s[0]), y: Math.round(s[1]), pose: 'stand', face: 'down', act: 'day_' + slot.act, place: a.place || null }; }
    if (!goal) return false; const key = `day:${slot.act}:${goal.x},${goal.y}`;
    if (!force && p.goalKey === key && p.goal) return true;
    if (!p.dressedByPlayer) { p._dayDress = slot.act; p._dayKit = true; } // changed into it where it happens (npcDressUp), not at home or in the shop
    p.goalKey = key; p.goal = goal; p.mind = { r: { place: goal.place || a.place || 'beach', act: goal.act }, why: { kind: 'day', place: goal.place || a.place || 'beach', what: a.n }, key, hk: '', wx: wxWord(), at: clock.time, until: clock.time + 60, s: 99 };
    if (p.scene !== goal.scene) { if (p.scene && p.scene === G.here()) { const route = G.routeTo?.(p.scene, goal.scene); if (route?.length) { p.route = route; p.path = null; p.pose = 'stand'; return true; } } p.scene = null; p.transitUntil = clock.time + 5 + (strHash(p.id) % 12); }
    else p.path = null;
    return true; }
  function npcDressUp() { const ros = rosterFor(today()); for (const [id] of ros) { const p = P(id); if (!p?._dayDress || p.dressedByPlayer || p.moving || !p.goal || p.scene !== p.goal.scene) continue; if (p.scene === G.here() && Math.hypot(p.x - centre(p.goal.x), p.y - centre(p.goal.y) - 4) > 24) continue;
    const a = ACTS[p._dayDress]; p._dayDress = null; if (!a || (!a.alwaysKit && fits(currentOutfit(p), a))) continue; const o = (!a.alwaysKit && a.wear?.length && outfitFor(p, a.wear[0], clock.season(), { weather: state.weather })) || null;
    if (o && fits(o, a)) p.outfit = o.id; else { const k = a.kit && kitOutfit(p, a.coldKit && (a.coldSeasons || []).includes(clock.season()) ? a.coldKit : a.kit); const dy = !k && outfitFor(p, 'day', clock.season(), { weather: state.weather }); if (k || dy) p.outfit = (k || dy).id; } G.pcacheClear?.(); } }
  G.on('decide', (p, force) => { try { return npcSteer(p, force); } catch (e) { console.warn('days decide', e); return false; } }, { priority: 6, name: 'days:npc' });
  // arrived at the water's edge, the yard, the tee, the net: on with the rig (only where you can see it); done: off again
  function npcRigs() { const m = me(); if (!m || m.scene !== OUT) return; const ros = rosterFor(today()), h = hr();
    for (const p of G.peopleHere()) { if (p.playing || RUN?.all.includes(p) || RUN?.extra?.includes(p) || EV_HOLD.has(p)) continue; const slot = ros.get(p.id), on = p.goalKey?.startsWith('day:') && slot && h >= slot.from && h < slot.to;
      if (p._day && !on) { unrig(p); p.goalKey = null; const sh = ACTS[p._day?.act]?.site?.shore; if (sh) { const w = at(...sh); p.x = w.x; p.y = w.y; } p.pose = 'stand'; G.life?.decide?.(p, true); continue; }
      if (!on || p._day || p.moving || !p.goal || Math.hypot(p.x - centre(p.goal.x), p.y - centre(p.goal.y) - 4) > 20) continue;
      const a = ACTS[slot.act]; if (!a || a.indoor || a.rig === 'table') continue; startNpc(p, slot.act, a); } }
  function startNpc(p, id, a) { const k = a.rig, i = strHash(p.id) % 7; p.hold = 'days:npc';
    if (k === 'board') { const sp = siteSpots(a, 8), s = sp[i % sp.length], w = at(s.x, s.y); put(p, OUT, w.x, w.y, 'stand', 'right'); rig(p, 'board', { act: id, mode: 'sit', home: { x: w.x, y: w.y }, f: hash(strHash(p.id), 2) > .5 ? 1 : -1, len: 30, c: ['#f2d040', '#f4f0e6', '#2f7fb6', '#e8506a', '#7ac0c8'][i % 5], npc: true, next: 4 + hash(strHash(p.id), 7) * 10 }); p.wet = true; return; }
    if (k === 'sup' || k === 'kayak' || k === 'bike' || k === 'horse') { const rt = routeOf(a); if (!rt) return; const d = rig(p, k, { act: id, route: rt, dist: hash(strHash(p.id), today()) * rt.len, lag: 0, gait: 'walk', look: k === 'horse' ? horseLook(a, p) : null, c: ['#7fb6c8', '#f2c6d2', '#c8283a', '#2f5a3a'][i % 4], kc: ['#e8743a', '#f2c84a', '#3d8fae'][i % 3], npc: true }); const q = along(rt, d.dist); put(p, OUT, q.x, q.y, 'stand'); return; }
    if (k === 'golf') { const sp = siteSpots(a, 4), s = sp[i % sp.length], w = at(s.x, s.y); put(p, OUT, w.x, w.y, 'stand', s.face || 'right'); rig(p, 'golf', { act: id, f: s.face === 'left' ? -1 : 1, swing: null, npc: true, next: 3 + i }); return; }
    if (k === 'volley') { const sp = siteSpots(a, 4), taken = G.peopleHere().filter(q => q._day?.k === 'volley').length, s = sp[taken % sp.length], w = at(s.x, s.y); put(p, OUT, w.x, w.y, 'stand', s.face || 'down'); rig(p, 'volley', { act: id, i: taken, npc: true }); return; }
    if (k === 'picnic') { const sp = siteSpots(a, 4), taken = G.peopleHere().filter(q => q._day?.k === 'picnic').length, s = sp[taken % sp.length], w = at(s.x, s.y); put(p, OUT, w.x, w.y, 'sit', s.face || 'right'); rig(p, 'picnic', { act: id, npc: true }); return; }
    if (k === 'spa') { const pl = G.places[a.site?.spots?.[0] || a.place], ls = (pl?.spots || []).filter(s => Array.isArray(s) && s[2] === 'lie'), s = ls[(i + 1) % Math.max(1, ls.length)]; if (s) { const w = at(s[0], s[1]); put(p, OUT, w.x, w.y, 'lie', 'down'); } rig(p, 'spa', { act: id, npc: true }); return; }
    p.hold = null; }
  // NPC surfers wait for their wave and take it; NPC golfers swing every so often; an NPC volleyball game keeps its ball up
  function npcLife(dt) { for (const p of G.peopleHere()) { const d = p._day; if (!d?.npc) continue; if (d.next != null && (d.next -= dt) <= 0) { d.next = 8 + Math.random() * 12;
      if (d.k === 'board' && d.mode === 'sit') { d.mode = 'ride'; d.t = 0; d.from = { x: p.x, y: p.y }; d.to = { x: p.x + d.f * 50, y: p.y + 34 }; d.dur = 4.6; d.fall = chance(.25); }
      if (d.k === 'golf' && d.swing == null) { d.swing = 0; d.n = (d.n || 0) + 1; } } } }

  // =====================================================================================================================
  // BY DAY: the daytime calendar
  // =====================================================================================================================
  const EV_HOLD = new Set();
  const evOn = (e, d = today()) => (e.days || []).includes(wdOf(d)) && (!e.seasons || e.seasons.includes(clock.seasonOn ? clock.seasonOn(d) : clock.season()));
  const evKey = (e, d = today()) => `${e.id}:${d}`;
  const evState = e => (S().ev[evKey(e)] ||= {});
  const placeOf = e => G.places[e.place];
  function evOff(e) { const w = wxWord(); return (e.weather?.off || []).includes(w); }
  function liveEvents(h = hr()) { return EVENTS.filter(e => evOn(e) && h >= e.from - .25 && h < e.to && !evOff(e)); }
  function nearEv(e, m = me()) { const pl = placeOf(e); if (!pl || !m) return false; if (pl.scene !== OUT) return m.scene === pl.scene; if (m.scene !== OUT) return false; const [x, y, r] = e.near || [...(pl.spots.find(Array.isArray) || [0, 0]), 8]; return Math.hypot(m.x / TS - x, (m.y - 4) / TS - y) < r; }
  const evHere = () => liveEvents().find(e => nearEv(e)) || null;
  // the cast and the town at their hours, dressed for it, where they'd stand
  function evSlot(e, zone, p, i) { const Z = e.zones?.[zone]; if (!Z?.length) return null; const used = new Set(Object.values(G.people).filter(q => q !== p && q.goalKey?.startsWith('ev:' + e.id + ':')).map(q => q.goalKey.split(':').slice(-1)[0]));
    for (let k = 0; k < Z.length; k++) { const s = Z[(i + k) % Z.length]; if (!used.has(`${s[0]},${s[1]}`)) return s; } return Z[i % Z.length]; }
  function evSteer(p, force) { if (p.playing || p.hold || p.follow || (p.approach && p.approach > pnow()) || G.planFor?.(p.id)) return false;
    const h = hr(); for (const e of liveEvents(h)) { let g = (e.guests || []).find(x => x.id === p.id), crowd = false;
      if (!g && e.crowd && (e.crowd.roles || []).includes(p.def.role) && !p.core) { const u = hash(strHash(p.id), today(), strHash(e.id)); if (u < (e.crowd.share || .3)) { const ar = e.from + hash(strHash(p.id), today(), 3) * Math.max(.2, e.to - e.from - 1); g = { id: p.id, at: ar, leave: Math.min(e.to, ar + 1 + u * 3), zone: e.crowd.zone || e.guestZone }; crowd = true; } }
      if (!g || h < g.at || h >= g.leave) continue;
      const r = G.routineNow(p); if (crowd && /work|sleep|lifeguard|shoot/.test(r.act)) continue; if (crowd ? G.own?.onDuty?.(p) : G.own?.mustNow?.(p)) continue; /* DUTIES: the crowd keeps its duties; a named guest only the ones somebody expects */ if (!crowd && /sleep/.test(r.act) && h > 2 && h < 6) continue;
      const pl = placeOf(e); if (!pl) continue; let goal = null; const zone = g.zone || e.guestZone;
      if (zone && e.zones?.[zone]) { const s = evSlot(e, zone, p, strHash(p.id) % 31); if (s) goal = { scene: pl.scene, x: s[0], y: s[1], pose: s[2] || 'stand', face: s[3] || 'down', act: g.role === 'player' ? 'play' : g.role === 'stall' ? 'work' : 'chat', place: pl.id, key: `${s[0]},${s[1]}` }; }
      if (!goal) { const sp = G.life.spotFor(p, pl.id, e.seated ? 'eat' : 'chat'); if (sp) goal = { ...sp, act: e.seated ? 'eat' : 'chat', place: pl.id, key: `${sp.x},${sp.y}` }; }
      if (!goal) continue; const key = `ev:${e.id}:${goal.key}`;
      if (!p.dressedByPlayer && p.evDress !== evKey(e) && e.dress) { p.evDress = evKey(e); const want = e.dress; const o = outfitFor(p, want, clock.season(), { weather: state.weather }); if (o) { p.outfit = o.id; p.occasion = want; } }
      if (!force && p.goalKey === key && p.goal) return true;
      p.goalKey = key; p.goal = goal; p.mind = { r: { place: pl.id, act: goal.act }, why: { kind: 'event', place: pl.id, what: e.n }, key, hk: '', wx: wxWord(), at: clock.time, until: clock.time + 60, s: 99 };
      if (p.scene !== goal.scene) { if (p.scene && p.scene === G.here()) { const route = G.routeTo?.(p.scene, goal.scene); if (route?.length) { p.route = route; p.path = null; p.pose = 'stand'; return true; } } p.scene = null; p.transitUntil = clock.time + 3 + (strHash(p.id) % 14); }
      else p.path = null;
      return true; }
    if (p.goalKey?.startsWith('ev:')) { p.goalKey = null; if (p._day?.ev) unrig(p); } return false; }
  G.on('decide', (p, force) => { try { return evSteer(p, force); } catch (e) { console.warn('days ev', e); return false; } }, { priority: 14, name: 'days:events' });
  // the things they do there: mats and the class's poses, riders round the jumps, castles growing on the sand
  function evLife() { const m = me(); if (!m) return; for (const e of liveEvents()) { if (!nearEv(e) && !(placeOf(e)?.scene === m.scene && m.scene === OUT)) continue;
      for (const p of G.peopleHere()) { if (p.playing || !p.goalKey?.startsWith('ev:' + e.id + ':') || p.moving) continue;
        if (e.kind === 'yoga' && !p._day && hr() >= e.from) rig(p, 'yoga', { ev: e.id, mat: ['#7a9a8a', '#c8a0a8', '#a8b8d0', '#d8c098'][strHash(p.id) % 4] });
        if (e.kind === 'show' && !p._day && (e.guests || []).find(g => g.id === p.id)?.role === 'rider') { const rt = showRoute(e); const d = rig(p, 'horse', { ev: e.id, act: 'ride', route: rt, dist: hash(strHash(p.id), 4) * rt.len, gait: 'canter', look: horseLook(ACTS.ride, p) }); p.hold = 'days:ev'; EV_HOLD.add(p); d.npc = true; }
        if (e.kind === 'sand' && !p._day && (e.guests || []).find(g => g.id === p.id)?.role === 'entrant') rig(p, 'castle', { ev: e.id }); } }
    for (const p of [...EV_HOLD]) { const e = EVENTS.find(x => x.id === p._day?.ev); if (!e || !liveEvents().includes(e) || hr() >= ((e.guests || []).find(g => g.id === p.id)?.leave ?? e.to)) { unrig(p); EV_HOLD.delete(p); p.goalKey = null; G.life?.decide?.(p, true); } } }
  function showRoute(e) { if (e._rt) return e._rt; const J = e.jumps || [], pts = J.concat(J.slice(0, 1)).map(([x, y]) => [x, y + 1]); return (e._rt = routeOf({ site: { route: pts, on: 'land' } })); }
  // invitations by note (the morning of, or the day before), the night's card for a daytime set piece
  function evPost() { const m = me(); if (!m?.playing || G.drama?.postWaits?.()) return; const h = hr(), d = today();
    for (const e of EVENTS) { const I = e.invite; if (!I) continue; const day = I.dayBefore ? d + 1 : d; if (!evOn(e, day) || h < (I.hour || 9) || (I.dayBefore === false && h >= e.from)) continue;
      const key = 'inv:' + evKey(e, day); if (S().sent[key]) continue; S().sent[key] = 1; if (I.from === m.id || hash(strHash(m.id), day, strHash(e.id)) > (I.odds ?? .5)) continue; if (e.member && !isMember(m) && !(I.from && P(I.from))) continue;
      const show = e.show?.[clock.season()] || ''; G.notes.deliver(m.id, { from: I.from || null, kind: 'invite', text: fill(I.text, { name: m.short, show }), anon: !I.from, event: e.id, dayEvent: e.id }); }
    const ks = Object.keys(S().sent); if (ks.length > 80) for (const k of ks.slice(0, ks.length - 60)) delete S().sent[k];
    const ev = Object.keys(S().ev); if (ev.length > 30) for (const k of ev.slice(0, ev.length - 20)) delete S().ev[k]; }
  // a beat at its hour while you're there (a line from whoever it is)
  function evBeats() { const e = evHere(); if (!e) return; const st = evState(e), h = hr();
    if (!st.arrived) { st.arrived = 1; if (e.arrive?.length) setTimeout(() => ui.inner(pick(e.arrive)), 1200); G.memory && (e.guests || []).slice(0, 2).forEach(g => { if (g.role === 'host' && P(g.id)) G.memory.note(g.id, 'came', { place: e.n }); }); }
    for (const [i, b] of (e.beats || []).entries()) { if (st['b' + i] || h < b.at || h > b.at + .5) continue; const p = P(b.who); if (!p || p.scene !== me().scene) continue; st['b' + i] = 1; G.say(p, b.text); }
    if (e.kind === 'sand' && h >= (e.judgeAt || e.to - .5) && !st.judged) judgeSand(e); }

  // ---- the things to do at an event ----
  function evMenu(e = evHere()) { if (!e) return false; const m = me(), st = evState(e), opts = [];
    for (const x of e.acts || []) { if (x.once !== false && st['did:' + x.id] && ['enter', 'build', 'hack', 'class', 'pledge', 'buy'].includes(x.id)) continue; if (x.kind === 'tennis' && e.member && !isMember(m) && !crewOf(m).some(isMember)) continue;
      opts.push({ t: x.t + (x.price ? ` · ${G.price(x.price)}` : ''), f: () => evDo(e, x) }); }
    opts.push({ t: 'Never mind', f: () => {} }); U.menu(e, opts, st); return true; }
  function evDo(e, x) { const m = me(), st = evState(e), cmp = crewOf(m)[0], v = V(cmp); ui.close();
    const said = () => fill(pick(cmp && x.sayWith ? x.sayWith : x.say || ['']) || '', v);
    const gain = (o = x) => { for (const k of ['mood', 'energy', 'food', 'fresh', 'comfort', 'polish']) if (o[k]) (k === 'food' ? G.feed?.(m, o[k]) : bump(m, k, o[k])); if (o.drink) { m.drunk = clamp((m.drunk || 0) + o.drink, 0, 100); m.peak = Math.max(m.peak || 0, m.drunk); } if (o.mins) state.time += o.mins; if (o.skill) G.skills?.practise(o.skill[0], o.skill[1]); if (o.rep && G.arcs?.repAdd) G.arcs.repAdd(o.rep, { who: G.peopleHere().filter(q => !q.extra && q !== m).slice(0, 4).map(q => q.id) }); if (cmp) { G.social.bump(cmp.id, m.id, 2, 0); G.friends?.shared?.(cmp, 'ev_' + e.id, true); } };
    const costOk = () => { if (!x.price) return true; if (!pay(x.price)) { G.toast('Not enough money', `That's ${G.price(x.price)}.`); return false; } return true; };
    st['did:' + x.id] = 1; const noted = () => { if (!st.noted) { st.noted = 1; G.own?.note('played', { diary: pick(e.diary || ['']), who: cmp?.id }); if (cmp) G.memory?.note(cmp.id, 'day', { place: e.memory || e.short }); } };
    if (x.kind === 'buy') { if (!costOk()) return; give(x.gives); gain(); ui.inner(said()); noted(); return; }
    if (x.kind === 'eat' || x.kind === 'drink' || x.kind === 'do') { if (!costOk()) return; ui.fade(() => gain(), () => { ui.inner(said()); noted(); }); return; }
    if (x.kind === 'sell') return sellMenu(e);
    if (x.kind === 'look') { const line = pick(x.lines || ['']); return U.card(null, { title: e.short || e.n, text: line, opts: (x.choices || []).filter(c => cmp || !/\{who\}/.test(c.t)).map(c => ({ t: fill(c.t, v), f: () => { U.closeCard(); gain(); if (cmp) { RUN = null; const R0 = rel(cmp.id, m.id), land = chance(clamp(.5 + pref(cmp, c.s) * .15 + R0.f / 250, .15, .9)); G.say(cmp, fill(pick(D.generic?.react?.[c.s]?.[land ? 'land' : 'miss'] || ['Hm.']), v)); G.social.bump(cmp.id, m.id, land ? 3 : 0); } else ui.inner(pick(['You stand there a long time. Nobody hurries you.', 'You walk on, and come back to it.'])); noted(); } })).concat([{ t: 'Walk on', f: () => U.closeCard() }]) }); }
    if (x.kind === 'art') return U.choose(x.t, 'The little red dot means sold.', (x.pieces || []).map(pc => ({ t: `${pc.n} · ${G.price(pc.price)}`, f: () => { if (!pay(pc.price)) return G.toast('Not enough money', `That's ${G.price(pc.price)}.`); give({ stash: pc.piece }); gain(); ui.inner(pick(x.say)); noted(); } })));
    if (x.kind === 'talk') { const a2 = P(e[x.who] || e.artist); if (a2) { if (a2.scene === m.scene) { G.social.talk(a2); } else G.toast(e.n, `${a2.short} isn't here yet.`); } return; }
    if (x.kind === 'sit') { const pl = placeOf(e); const sp = G.life.spotFor(m, pl.id, 'eat'); if (sp) { G.goUse?.(sp) || (() => { m.x = centre(sp.x); m.y = centre(sp.y) + 4; m.pose = sp.pose || 'sit'; m.face = sp.face || m.face; })(); } ui.inner(pick(e.arrive || ['You find your place card.'])); noted(); return; }
    if (x.kind === 'pledge') return U.choose(x.t, `For ${e.cause || 'the cause'}. Folded under your plate; nobody looks. Everybody looks.`, (x.amounts || [100]).map(n => ({ t: G.price(n), f: () => { if (!pay(n)) return G.toast('Not enough money', `That's ${G.price(n)}.`); const big = n >= (x.amounts?.at(-2) || 1e9); gain({ rep: Object.fromEntries(Object.entries(x.rep || {}).map(([k, v2]) => [k, v2 * (big ? 2 : n >= (x.amounts?.[1] || 1e9) ? 1 : .4)])) }); ui.inner(pick(big && x.big ? x.big : x.say)); const host = P(e.host); if (host) G.social.bump(host.id, m.id, big ? 6 : 2, 0); noted(); } })).concat([{ t: 'Not this time', f: () => {} }]));
    if (x.kind === 'game') { if (!costOk()) return; return U.game(x.game, { act: { n: e.n, rig: x.game === 'post' ? 'horse' : 'yoga', paint: x.game === 'post' ? 'ride' : 'yoga' }, who: cmp, level: G.skills?.level?.(x.skill?.[0] || 'fitness') ?? 3, horse: horseLook(ACTS.ride, m) }, res => { if (res.skipped) { gain(); ui.inner(said()); noted(); return null; }
        const s = clamp(res.score ?? 0, 0, 1), b = s >= .72 ? 'lovely' : s >= .45 ? 'good' : 'gentle'; gain(); noted(); const grew = []; if (x.skill) grew.push(fill(W.end?.grew || '{skill}', { skill: G.skills?.by?.[x.skill[0]]?.n || x.skill[0] }));
        let line = said(); if (x.prize && s >= .72) { give({ bag: { id: 'rosette', name: `A rosette from ${e.short || e.n}`, kind: 'gift', rosette: '#2a4ab0', place: e.n } }); line += ' A blue rosette, pinned on by the judge.'; grew.push('A rosette'); }
        const say = cmp ? lineFor(cmp, x.game === 'post' ? 'ride' : 'any', b) : ''; return { band: b, title: { lovely: 'Lovely', good: 'Good', gentle: 'Gentle' }[b], line, who: cmp || null, say, grew, done: 'Lovely' }; }); }
    if (x.kind === 'tennis') return tennisDraw(e, x);
    if (x.kind === 'build') return buildCastle(e, x);
  }
  function give(g) { if (!g) return; const m = me();
    if (g.bag) G.bag().push({ ...g.bag });
    if (g.basket && G.hobbies?.me) { const B = (G.hobbies.me().basket ||= {}); for (const k of [].concat(g.basket)) B[k] = (B[k] || 0) + 1; }
    else if (g.basket) G.bag().push({ id: 'produce', name: 'Produce from the market', kind: 'gift' });
    if (g.stash) { const sc0 = G.scene(m.def.home?.scene); const k = sc0?.home?.building || sc0?.home?.id; if (k) { ((state.stash ||= {})[k] ||= []).push({ ...g.stash }); G.toast('Delivered home', `${g.stash.name}: in Storage, when you redecorate.`, { pri: 1 }); } else G.bag().push({ id: 'find', name: g.stash.name, kind: 'gift' }); }
    if (g.outfit) { const o = g.outfit, sex = fem(m) ? 'f' : 'm', out = { id: 'day_' + strHash(o.name + m.id).toString(36) + '_' + Math.floor(clock.time), name: o.name, desc: o.desc, for: o.for || ['day'], season: o.season || 'all', layers: (o[sex] || o.f).map(l => ({ ...l })) }; if (G.venues?.addOutfit) G.venues.addOutfit(m, out); else (m.def.wardrobe ||= []).push(out); G.toast('In your closet', o.name, { pri: 1 }); } }
  // selling at the market: your own basket, flowers from your garden, and whatever other features offer (G.days.sellers)
  const sellers = [];
  function sellables(e) { const m = me(), out = [];
    if (G.nature?.sell?.at && e.kind === 'market') out.push({ t: W.sellNature || 'Your stall: what you gathered, caught, put up and made…', f: () => G.nature.sell.at('market') }); // NATURE's own selling, at its prices
    for (const s of e.sell || []) { if (s.from === 'basket') { const B = G.hobbies?.me?.()?.basket || {}; const n = Object.values(B).reduce((x, y) => x + (y || 0), 0); if (n) out.push({ t: `${s.t} (${n})`, f: () => { for (const k of Object.keys(B)) delete B[k]; const got = n * (s.each || 5); m.money = (m.money || 0) + got; G.toast('Sold at the market', `${n} things from your basket · ${G.price(got)}`, { pri: 1 }); } }); }
      if (s.from === 'bag') { const items = G.bag().filter(it => it[s.match] || it.id === s.match); if (items.length) out.push({ t: `${s.t} (${items.length})`, f: () => { for (const it of items) G.takeFromBag?.(it) ?? G.bag().splice(G.bag().indexOf(it), 1); const got = items.length * (s.each || 8); m.money = (m.money || 0) + got; G.toast('Sold at the market', `${items.length} · ${G.price(got)}`, { pri: 1 }); } }); } }
    for (const s of sellers) { try { if (!s.can || s.can(m, e)) out.push({ t: s.t, f: () => s.sell(m, e) }); } catch (er) { console.warn('days seller', er); } }
    return out; }
  function sellMenu(e) { const L = sellables(e); if (!L.length) return G.toast(e.short || e.n, 'You have nothing to sell yet. Grow something, catch something, make something.'); U.choose('A corner of the Dunns’ stall', 'Walt Dunn moves the corn over to make room. “Don’t undercut me,” he says.', L.concat([{ t: 'Not today', f: () => {} }])); }
  // the tennis: rounds against the draw, each a real rally (G.games), the cup if you win them all
  function tennisDraw(e, x) { const m = me(); if (!pay(x.price || 0)) return G.toast('Not enough money', `That's ${G.price(x.price)}.`); const st = evState(e), opp = (x.opponents || []).filter(id => id !== m.id && P(id)), rounds = x.rounds || 1;
    ui.inner(pick(x.say || [''])); let r = 0; const names = ['first round', 'semi-final', 'final'].slice(-rounds);
    const next = () => { const o = P(opp[(strHash(m.id) + r) % opp.length]); if (!o) return; G.toast(e.short || e.n, `The ${names[r]}: against ${o.short}`, { pri: 2 });
      if (!G.games?.play) { const ok = chance(.5); return done(ok); }
      setTimeout(() => G.games.play('tennis', { partner: o, again: false, after: s => setTimeout(() => done(s >= .55 + r * .06, o), 900) }), 800); };
    const done = (won, o) => { if (won) { r++; if (r >= rounds) { st.won = 1; S().won[e.id] = (S().won[e.id] || 0) + 1; give(x.prize); if (x.rep && G.arcs?.repAdd) G.arcs.repAdd(x.rep, { who: G.peopleHere().filter(q => !q.extra && q !== m).slice(0, 5).map(q => q.id) }); ui.inner(pick(x.winSay || ['You win.'])); G.own?.note('played', { diary: pick(x.winSay || ['']) }); G.social?.rumour?.(`${m.short} won ${e.short || e.n}.`, [m.id], G.peopleHere().filter(q => !q.extra).map(q => q.id)); return; } return next(); }
      ui.inner(fill(pick(x.loseSay || ['You lose.']), { round: names[r] })); if (o) G.say(o, pick(['Good match.', 'Well played. Really.', 'You made me work for that.'])); };
    next(); }
  // the sandcastle: the fair's own builder if there is one, judged at its hour
  function buildCastle(e, x) { const st = evState(e), m = me(); const B = G.hobbies?.ui?.sandBuilder;
    const done = pieces => { st.castle = pieces || []; st.built = clock.time; state.time += x.mins || 60; bump(m, 'energy', x.energy || -6); bump(m, 'mood', x.mood || 6); ui.inner(pick(x.say || [''])); };
    if (B) B(st.castle || [], done); else done([]); }
  function judgeSand(e) { const st = evState(e); st.judged = 1; const m = me(), here = nearEv(e); const pieces = st.castle || [], kinds = new Set(pieces.map(p => p.k)), q = pieces.length ? clamp(.25 + pieces.length / 40 + kinds.size * .06, 0, 1) : -1;
    const ents = (e.guests || []).filter(g => g.role === 'entrant' && P(g.id)).map(g => ({ id: g.id, q: hash(strHash(g.id), today(), 5) * .8 + .1 })); if (q >= 0) ents.push({ id: m.id, q, me: true }); ents.sort((a, b) => b.q - a.q);
    const win = ents[0], j = P(e.judge); if (!win) return; const wp = P(win.id);
    if (here && j) G.say(j, `First prize: ${win.me ? 'you, ' + m.short : wp?.short || 'number three'}!`);
    if (win.me) { give({ bag: { id: 'rosette', name: `A rosette from ${e.short || e.n}`, kind: 'gift', rosette: '#c8283a', place: e.n } }); G.toast(e.n, 'First prize. A red rosette and a bucket painted gold.', { pri: 2 }); G.own?.note('played', { diary: 'Won the sandcastle contest on Main Beach. A gold bucket. Best day of my life, possibly.' }); }
    else if (q >= 0) { const pl = ents.findIndex(x => x.me) + 1; G.toast(e.n, pl <= 3 ? `You came ${['', 'first', 'second', 'third'][pl]}. A rosette, and the tide coming in.` : 'Highly commended. The tide will have it by four.', { pri: 1 }); } }

  // =====================================================================================================================
  // DAY TRIPS
  // =====================================================================================================================
  function tripWhy(id, when = clock.time) { const t = TRIPS[id], d = Math.floor(when / 1440), h = (when % 1440) / 60; if (!t) return 'No.';
    if (t.seasons && !t.seasons.includes(clock.seasonOn ? clock.seasonOn(d) : clock.season())) return W.nope?.season;
    if (t.days && !t.days.includes(wdOf(d))) return `${t.short || t.n}: weekends only.`;
    if (h < t.leave[0] || h > t.leave[1]) return `Set off between ${hh(t.leave[0])} and ${hh(t.leave[1])}.`;
    if (d === today()) { const ww = weatherWhy(t.weather); if (ww) return ww; }
    if (t.price && !money() && (me().money || 0) < t.price) return fill(W.nope?.money || '', { price: G.price(t.price), have: G.money(me()) });
    if (RUN || TRIP) return W.nope?.busy; return ''; }
  // whether they'd come: how they feel about you, their mood, what they're doing then, their nature
  function wouldCome(p, when, kind) { const m = me(), R0 = rel(p.id, m.id), M = rel(m.id, p.id), N = nature(p), partner = R0.dating || M.dating || R0.lovers;
    const busyAt = (() => { const s = state.time; state.time = when; try { return G.routineNow(p).act; } finally { state.time = s; } })();
    if (R0.f <= -25 && !partner) return { p: .02, word: 'no chance' }; if (/work|shoot|lifeguard/.test(busyAt)) return { p: .08, word: 'working then' };
    let pr = .22 + R0.f / 95 + R0.r / 160 + ((p.mood ?? 60) - 50) / 250 + (partner ? .4 : 0); if (N.has('outdoorsy') || N.has('romantic') || N.has('social_butterfly')) pr += .1; if (N.has('homebody') || N.has('workaholic')) pr -= .12; if (kind === 'vineyard' && N.has('foodie')) pr += .1;
    pr = clamp(pr, .03, .96); return { p: pr, word: pr >= .7 ? 'probably yes' : pr >= .45 ? 'maybe' : pr >= .22 ? 'probably not' : 'unlikely' }; }
  function planTrip(id, pre = []) { const t = TRIPS[id]; if (!t) return; const m = me(), h = hr(), now = h >= t.leave[0] && h <= t.leave[1] && !tripWhy(id);
    const tomorrow = clock.at(clock.day() + 1, t.leave[0] + .5 + (t.leave[1] - t.leave[0]) * .15); let when = now ? clock.time + 10 : tomorrow;
    if (t.days) for (let k = 0; k < 7 && !t.days.includes(wdOf(Math.floor(when / 1440))); k++) when += 1440;
    const cands = Object.values(G.people).filter(p => p !== m && !p.extra && !p.playing && (p.def.age || 30) >= 16 && (rel(p.id, m.id).met || rel(m.id, p.id).met)).map(p => ({ p, a: wouldCome(p, when, id) })).sort((x, y) => y.a.p - x.a.p + (y.p.core ? .05 : 0) - (x.p.core ? .05 : 0)).slice(0, 24);
    U.who(t, cands, { now, when, pre }, ids => { const yes = [], no = [];
      for (const pid of ids) { const p = P(pid), c = cands.find(x => x.p.id === pid); if (!p || !c) continue; (chance(c.a.p) ? yes : no).push(p); }
      const say = (p, ok) => { const L = world.invite?.voices?.[p.id]?.[ok ? 'yes' : 'no'] || world.invite?.lines?.[ok ? 'yes' : 'no'] || (ok ? W.joinYes : W.joinNo); return fill(pick(L) || '', { name: m.short, place: t.short, who: p.short, ...pron(p) }); };
      if (ids.length) G.toast(yes.length ? `${yes.map(p => p.short).join(' and ')} ${yes.length > 1 ? 'are' : 'is'} coming` : 'Nobody can come', [...yes.map(p => `${p.short}: “${say(p, true)}”`), ...no.map(p => `${p.short} can’t.`)].join(' ').slice(0, 220), { pri: 2, key: 'days-trip' });
      S().trip = { id, with: yes.map(p => p.id), at: when, made: clock.time };
      if (now) setTimeout(() => goTrip(), ids.length ? 1800 : 200); }); }
  function goTrip() { const T0 = S().trip; if (!T0 || TRIP) return; const t = TRIPS[T0.id], no = tripWhy(T0.id); if (no) { G.toast(t.n, no); return; }
    const m = me(), crew = T0.with.map(P).filter(Boolean).filter(p => !p.playing); if (t.price) { const cost = t.price * (1 + crew.length * 0); if (!pay(cost)) return G.toast('Not enough money', `That's ${G.price(cost)}.`); }
    TRIP = { id: T0.id, t, crew, t0: clock.time, spent: t.price || 0, picks: [], landed: 0 }; S().trip = null; ui.close(); G.endMoment?.();
    for (const p of crew) { p.follow = null; p.hold = null; p.scene = null; p.transitUntil = clock.time + 600; p.goalKey = 'day:trip'; }
    ui.fade(() => { state.time += t.mins || 30; }, () => U.trip(TRIP, { pick: tripPick, done: tripHome }), 700); }
  function tripPick(c) { const T = TRIP, m = me(), cmp = T.crew[0]; if (!T) return null; if (c.price && !pay(c.price)) { G.toast('Not enough money', `That's ${G.price(c.price)}.`); return false; }
    T.spent += c.price || 0; state.time += c.mins || 30; for (const k of ['mood', 'energy', 'fresh']) bump(m, k, c[k] || 0); if (c.food) G.feed?.(m, c.food); if (c.drink) { m.drunk = clamp((m.drunk || 0) + c.drink, 0, 100); m.peak = Math.max(m.peak || 0, m.drunk); } if (c.wet) m.wet = true;
    if (c.also) for (const [k, n] of Object.entries(c.also)) G.skills?.practise(k, n); give(c.gives); T.picks.push(c.t);
    let reply = ''; if (cmp) { const R0 = rel(cmp.id, m.id), land = chance(clamp(.5 + pref(cmp, c.s) * .15 + R0.f / 250, .15, .92)); if (land) T.landed++; reply = fill(pick((land && D.voices?.[cmp.id]?.react?.[c.s]) || D.generic?.react?.[c.s]?.[land ? 'land' : 'miss'] || ['']), V(cmp)); for (const p of T.crew) G.social.bump(p.id, m.id, land ? 3 : 1, land && (R0.r >= 15 || R0.dating) && /sweet|deep|quiet/.test(c.s) ? 2 : 0); }
    return { text: fill(cmp ? c.sayWith || c.say : c.say, V(cmp)), reply, who: cmp }; }
  function tripHome() { const T = TRIP; if (!T) return; const m = me(), t = T.t, [, set] = clock.sun(), gold = clock.at(clock.day(), set - 1.05);
    ui.fade(() => { state.time += t.mins || 30; if (clock.time < gold) state.time = gold;
      const home = m.def.home?.scene, door = G.outdoor.doors.find(d => d.to === home) || G.outdoor.doors.find(d => { const a = G.scene(d.to)?.home, b = G.scene(home)?.home; return a && b && a.building && a.building === b.building; }) || G.outdoor.doors.find(d => d.to === G.places[t.from]?.scene);
      const tile = t.from && G.places[t.from] ? G.places[t.from].spots.find(Array.isArray) : door ? [door.x, door.y + 1] : world.map.spots?.spawn || [45, 22];
      G.place(m, OUT, Math.round(tile[0]), Math.round(tile[1]) + (door && !t.from ? 0 : 0)); m.face = 'down';
      T.crew.forEach((p, i) => { p.transitUntil = 0; put(p, OUT, m.x + (i % 2 ? 1 : -1) * (14 + Math.floor(i / 2) * 12), m.y + 2, 'stand', i % 2 ? 'left' : 'right'); p.goalKey = null; p.goal = null; p.hold = 'days'; });
      const band = T.landed >= T.picks.length * .6 ? 'lovely' : 'good';
      for (const p of T.crew) { const R0 = rel(p.id, m.id); G.social.bump(p.id, m.id, 6 + T.picks.length * 1.5, R0.r >= 15 || R0.dating ? 3 : 0); bump(p, 'mood', 12); G.memory?.note(p.id, 'day', { place: t.memory || t.short }); G.friends?.shared?.(p, 'trip_' + T.id, false); }
      bump(m, 'mood', 10); bump(m, 'energy', -10); G.own?.note('played', { diary: fill(pick(T.crew.length ? t.diaryWith || t.diary : t.diary) || '', V(T.crew[0])), who: T.crew[0]?.id }); if (G.skills) G.skills.practise('charm', T.crew.length ? 2 : .5);
      const did = (S().did[m.id] ||= {}); did['trip_' + T.id] = (did['trip_' + T.id] || 0) + 1; T.band = band; },
    () => { const cmp = T.crew[0]; U.summary({ a: { n: t.n, paint: 'golden' }, band: T.band, line: fill(pick(cmp ? t.home?.textWith || t.home?.text : t.home?.text) || '', V(cmp)), who: cmp, say: cmp ? lineFor(cmp, 'trip', T.band) : '', grew: [...T.crew.map(p => fill(W.end?.closer || '{who}', { who: p.short })), ...(T.spent ? [fill(W.end?.paid || '', { money: G.price(T.spent) })] : [])], mins: Math.round(clock.time - T.t0) });
      for (const p of T.crew) { setTimeout(() => { const m2 = me(); p.face = m2 && p.x < m2.x ? 'right' : 'left'; G.say(p, pick(['What a day.', 'Thank you. Really.', 'Same time next week?', 'I’m going to sleep for a year.'])); }, 1200); setTimeout(() => { if (p.hold === 'days') p.hold = null; G.life?.decide?.(p, true); }, 9000); } // a word on the doorstep, then on with their evening
      TRIP = null; }, 800); }

  // =====================================================================================================================
  // WHERE IT'S OFFERED: E by the thing (the rack, the net, the tee, the yard), the place card, the Now card, the Journal,
  // the talk menu ("Come surfing with me?"), and "Our …" when a plan comes due
  // =====================================================================================================================
  const tgt = () => G.targetNow?.() || null;
  function actsHere(m = me()) { if (!m) return []; const t = tgt(), out = [], ptype = t?.kind === 'prop' ? t.t || t.obj?.t : null, kind = t?.obj?.kind || t?.p?.kind || t?.kind2;
    for (const [id, a] of Object.entries(ACTS)) { const E = a.entry || {}; let hit = false;
      if (ptype && (E.props || []).includes(ptype)) hit = true; if (ptype === 'kiosk' && E.kiosk && (t.obj?.p?.kind || t.p?.kind || t.obj?.kind) === E.kiosk) hit = true;
      if (!hit && E.places?.length) { const pid = placeHere(m); if (pid && E.places.includes(pid)) hit = true; }
      if (!hit && E.near && m.scene === OUT) for (const [x, y, r] of E.near) if (Math.hypot(m.x / TS - x, (m.y - 4) / TS - y) < r) hit = true;
      if (!hit && a.venues && G.venues?.here?.()?.id && a.venues.includes(G.venues.here().id) && (!a.weekdays || a.weekdays.includes(wd())) && hr() >= a.hours[0] && hr() < a.hours[1]) hit = true;
      if (hit) out.push(id); }
    return out; }
  function placeHere(m = me()) { const sc0 = G.scene(m.scene); if (!sc0) return null; if (!sc0.outdoor) { const pl = Object.values(G.places).find(p => p.scene === m.scene); return pl?.id || null; }
    let best = null, bd = 6; for (const pl of Object.values(G.places)) { if (pl.scene !== OUT) continue; for (const s of pl.spots || []) { if (!Array.isArray(s)) continue; const d = Math.hypot(m.x / TS - s[0], (m.y - 4) / TS - s[1]); if (d < bd) { bd = d; best = pl.id; } } } return best; }
  const label = id => { const a = ACTS[id]; return fill(W.menuHere || '{n}…', { n: a.verb || a.n }); };
  function menuHere() { const ids = actsHere(); if (!ids.length) return false; if (ids.length === 1) { start(ids[0]); return true; }
    U.choose(W.thingsHere || 'Things to do here…', '', ids.map(id => { const no = why(id); return { t: label(id) + (no ? ' · ' + 'not now' : ''), f: () => start(id) }; }).concat([{ t: 'Not now', f: () => {} }])); return true; }
  G.on('act', () => { if (RUN || TRIP || ui.blocking()) return false; const m = me(); if (!m || m.moving) return false;
    const t = tgt(); const ptype = t?.kind === 'prop' ? t.t || t.obj?.t : null; const ids = actsHere();
    if (ptype && ids.some(id => (ACTS[id].entry?.props || []).includes(ptype) || ACTS[id].entry?.kiosk)) return menuHere();
    if (!t && evHere()) return evMenu();
    if (!t && ids.length) return menuHere();
    return false; }, { priority: 9, name: 'days' });
  G.on('hint', (text, o) => { if (RUN || TRIP) return text; const t = tgt(); const ptype = t?.kind === 'prop' ? t.t || t.obj?.t : null; if (!ptype) return text; const ids = actsHere().filter(id => (ACTS[id].entry?.props || []).includes(ptype));
    return ids.length ? (ids.length === 1 ? label(ids[0]) : W.thingsHere || text) : text; }, { priority: 8, name: 'days' });
  G.venueUI?.providers.push(d => { if (RUN || TRIP) return null; const m = me(); if (!m) return null; const e = evHere();
    if (e) return { title: d ? '' : e.n, sub: `${e.short || e.n} · until ${hh(e.to)}`, replace: !!d, acts: [{ t: 'What’s on…', p: 1, f: () => evMenu(e) }] };
    const ids = actsHere().filter(id => !why(id)); if (!ids.length) return null; const pid = placeHere(m), pl = G.places[pid];
    return { title: d ? '' : pl?.name || ACTS[ids[0]].where, sub: '', acts: ids.slice(0, 2).map(id => ({ t: label(id), f: () => start(id) })) }; });

  // ---- the talk menu: ask them to come and do something now; "Our …" for a plan made earlier ----
  G.on('talkMenu', c => { const { npc } = c, ch = c.choices || [], m = me(); if (!npc || npc.playing || npc.extra || !m) return; const main = ch.some(x => x.t === 'Goodbye') && ch.some(x => x.t === 'Chat') && !ch.some(x => x.t === 'Hang up'); if (!main) return;
    c.choices = ch.map(x => { const k = /^Our (.*)$/.exec(x.t)?.[1], pl = k && (world.plans || []).find(p => p.n === k && p.days); if (!pl) return x; return { ...x, t: x.t, f: () => { const plan = state.plans.find(q => !q.done && !q.happened && q.what === pl.id && (q.with === npc.id || q.by === npc.id)); ui.close(); npc.follow = m.id; if (!start(pl.days, { crew: [npc], plan })) { npc.follow = null; } } }; });
    if ((npc.def.age || 30) < 16 || RUN || TRIP) return; const R0 = rel(npc.id, m.id); if (R0.f < 5 && R0.r < 10) return;
    c.choices.push({ t: 'Let’s do something…', _g: 'together', _k: 'days', f: () => askMenu(npc) }); }, { priority: 3, name: 'days:talk' });
  function askMenu(npc) { const m = me(), ids = Object.keys(ACTS).filter(id => !why(id, { crew: [npc] }) || why(id, { crew: [npc] }) === W.nope?.busy).slice(0, 7);
    const opts = ids.map(id => ({ t: fill(W.joinMe || 'Come {n} with me?', { n: (ACTS[id].verb || ACTS[id].n).replace(/^Go |^Have |^Spend /, '').toLowerCase() }), f: () => ask(npc, id) }));
    for (const [id, t] of Object.entries(TRIPS)) opts.push({ t: `A day out: ${t.short || t.n}…`, f: () => { ui.close(); planTrip(id, [npc.id]); } });
    opts.push({ t: 'Never mind', f: () => G.social.talk(npc) });
    ui.converse(npc, 'smile', [[1, pick(['What shall we do?', 'Come and do something with me.', 'I don’t want to waste the day.'])]], opts); }
  function ask(npc, id) { const m = me(), a = ACTS[id], { p } = wouldCome(npc, clock.time, id), yes = chance(p);
    const line = fill(pick(yes ? W.joinYes : W.joinNo) || '', V(npc)); ui.converse(npc, yes ? 'smile' : 'neutral', [line], yes ? [{ t: 'Come on, then', f: () => { ui.close(); npc.follow = m.id; npc.goalKey = null; goDo(id, [npc]); } }] : [{ t: 'Another time', f: () => ui.close() }]);
    G.social.bump(npc.id, m.id, yes ? 1 : 0); }
  // go there, and when you're there, start it (with whoever is following you)
  function goDo(id, crew) { const a = ACTS[id], m = me(); const here = actsHere().includes(id); if (here) return start(id, { crew }); S().pend = { id, t: clock.time };
    const pid = a.place || a.venues?.[0], pl = G.places[pid]; if (pl) G.goTo(pl.scene, pl.id); else if (a.site?.shore) { const [x, y] = a.site.shore; G.travelTo({ name: a.where, x, y, tile: [Math.round(x), Math.round(y)] }); } }
  function pendTick() { const pd = S().pend; if (!pd) return; if (clock.time - pd.t > 120) { S().pend = null; return; } const m = me(); if (m.moving || G.journey?.() || ui.blocking() || RUN) return;
    const a = ACTS[pd.id]; const near = actsHere().includes(pd.id) || (a.site?.shore && m.scene === OUT && Math.hypot(m.x / TS - a.site.shore[0], (m.y - 4) / TS - a.site.shore[1]) < 6); if (near) { S().pend = null; start(pd.id); } }

  // ---- the Now card ----
  G.on('now', x => { try { const m = x.me, h = hr(); if (RUN || TRIP) return;
    const T0 = S().trip; if (T0) { const t = TRIPS[T0.id], mins = T0.at - clock.time; if (mins < 90 && mins > -120) x.add(mins < 20 ? 72 : 46, { k: 'days-trip', cls: 'urgent', t: fill(T0.with.length ? W.now?.trip : W.now?.tripAlone, { n: t.short || t.n, who: T0.with.map(id => P(id)?.short).filter(Boolean).join(' and ') }), s: mins > 0 ? `${hh((T0.at % 1440) / 60)}` : 'now', a: W.now?.leave || 'Set off', f: () => goTrip() }); else if (mins <= -120) S().trip = null; }
    for (const e of EVENTS) { if (!evOn(e) || evOff(e) || nearEv(e) || h > e.to - .4 || h < e.from - 1.5) continue; const pl = placeOf(e); if (!pl) continue; x.add(h >= e.from ? 42 : 34, { k: 'days-ev-' + e.id, t: h >= e.from ? fill(W.now?.event || '{n}', { n: e.n, until: hh(e.to) }) : fill(W.now?.soon || '{n}', { n: e.n, time: hh(e.from) }), s: pl.name, a: 'Go', f: () => G.goTo(pl.scene, pl.id) }); }
    const e = evHere(); if (e && h < e.to) x.add(40, { k: 'days-here', t: e.n, s: `until ${hh(e.to)}`, a: 'What’s on', f: () => evMenu(e) });
    if (!x.out.some(l => l.score >= 30) && m.scene === OUT) { const ids = actsHere(m).filter(id => !why(id)); if (ids.length) x.add(18, { k: 'days-act', t: label(ids[0]).replace(/…$/, ''), s: fill(W.now?.weather || '', {}), a: 'Go', f: () => start(ids[0]) }); }
  } catch (e) { console.warn('days now', e); } }, { name: 'days' });

  // ---- the diary (today's daytime calendar beside the parties) and a Journal tab of its own ----
  function evList(d) { const out = EVENTS.filter(e => evOn(e, d)).map(e => ({ h: e.from, to: e.to, t: e.n, s: placeOf(e)?.name || '', e }));
    for (const id of D.alsoCalendar || []) { const ce = (world.drama?.calendar || []).find(c => c.id === id); if (ce && (!ce.season || ce.season === (clock.seasonOn ? clock.seasonOn(d) : clock.season())) && ((d % (clock.seasonLength || 7)) + 1) === ce.day) out.push({ h: ce.from, to: ce.to, t: ce.name, s: G.places[ce.place]?.name || '', ce }); }
    return out.sort((a, b) => a.h - b.h); }
  G.on('diary', pane => { try { const d = today(), L = evList(d); const wk = pane.querySelectorAll('.wk');
    if (L.length) { const sec = document.createElement('div'); sec.innerHTML = `<h3>${W.today || 'By day'}</h3><div class="list">${L.map((e, i) => `<div class="row"><span><b>${e.t}</b><br><small>${e.s}</small></span><span style="display:flex;gap:8px;align-items:center"><small>${hh(e.h)}–${hh(e.to)}</small>${hr() < e.to && e.e ? `<button class="btn" type="button" data-dayev="${i}">Go</button>` : ''}</span></div>`).join('')}</div>`;
      sec.querySelectorAll('[data-dayev]').forEach(b => b.addEventListener('click', () => { const e = L[+b.dataset.dayev].e, pl = placeOf(e); ui.close(); document.querySelector('.layer .panel .x')?.click(); if (pl) G.goTo(pl.scene, pl.id); }));
      const h3 = [...pane.querySelectorAll('h3')].find(x => /week ahead/i.test(x.textContent)); if (h3) pane.insertBefore(sec, h3); else pane.appendChild(sec); }
    wk.forEach((el, i) => { const L2 = evList(d + 1 + i).filter(x => x.e); for (const e of L2) { const div = document.createElement('div'); div.innerHTML = `<small>${hh(e.h)}</small> ${e.t} <small>· ${e.s}</small>`; el.appendChild(div); } el.querySelectorAll('div small').forEach(s => { if (s.textContent === 'A quiet day.' && L2.length) s.parentElement.remove(); }); });
  } catch (e) { console.warn('days diary', e); } }, { name: 'days' });
  G.on('journal', tabs => [...(tabs || []), { k: 'days', t: W.tab || 'Days out', sub: W.tabSub || '', draw: pane => U.journal(pane, api) }], { name: 'days' });

  // ---- while it happens: you don't walk off (the rig moves you), the screen is the card's, Escape ends it ----
  G.on('move', () => !!(RUN && me()?._day) || !!TRIP, { name: 'days' });
  G.on('blocking', () => U.isOpen() || !!TRIP, { name: 'days' });
  G.on('back', () => { if (U.gameOpen()) return false; if (RUN && U.isOpen()) { finish(); return true; } return false; }, { priority: 13, name: 'days' });

  // =====================================================================================================================
  // THE TICK and THE DRAW
  // =====================================================================================================================
  let acc = 0, slow = 0;
  G.on('tick', dt => { const m = me(); if (!m) return; const t = pnow() / 1000;
    for (const p of G.peopleHere()) if (p._day) tickRig(p, dt, t);
    if (RUN?.follow && RUN.all.includes(m) && m._day) { const mo = G.momentView?.(); if (mo) { mo.x += (m.x - mo.x) * .08; mo.y += (m.y - 10 - mo.y) * .08; } }
    if (RUN?.a.rig === 'volley' && RUN.players) volleyStep(RUN, dt);
    npcLife(dt);
    if ((acc += dt) < .5) return; acc = 0; npcDressUp(); npcRigs(); evLife(); pendTick();
    if ((slow += .5) < 2) return; slow = 0; evPost(); evBeats();
    if (RUN && m.scene !== RUN.all[0]?.scene && !RUN.a.indoor && RUN.a.rig !== 'table') finish(); // switched to someone else, or somewhere else
  }, { name: 'days' });
  function volleyStep(run, dt) { const B = run.ball, ps = run.players; if (!B || ps.length < 2) return; B.t += dt * .8; if (B.t >= 1) { B.t = 0; const side = ps.indexOf(B.to) < 2 ? 1 : 0, opp = ps.filter((_, i) => (i < 2 ? 0 : 1) === side); B.from = B.to; B.to = pick(opp.length ? opp : ps); if (run.rally > 0) run.rally--; }
    const a = B.from, b = B.to; B.x = a.x + (b.x - a.x) * B.t; B.y = a.y + (b.y - a.y) * B.t; B.h = 18 + Math.sin(B.t * Math.PI) * 34; for (const p of ps) { const d = p._day; if (!d) continue; d.jump = (p === B.to && B.t > .82) || (p === B.from && B.t < .12) ? 3 : 0; p.face = Math.abs(b.x - a.x) > Math.abs(b.y - a.y) ? (B.to.x > p.x ? 'right' : 'left') : p.face; } }

  const inView = (x, y, sc0) => { const v = G.view; if (!v?.cam) return true; return Math.abs(x - v.cam.x) < 600 && Math.abs(y - v.cam.y) < 420; };
  // the figure drawn from the hips up (on a horse, a bicycle, in a kayak, sitting on a board): hips put at (hx, hy)
  // (nobody holds anything while they ride or paddle: the drawer's idle hand is kept down)
  const fig = (g, p, t) => { const sd = p._seed; if (sd != null) p._seed = Math.floor(sd) + .3; try { G._drawFigure(g, p, t); } finally { p._seed = sd; } };
  // sink: the hips that much below (hx, hy), the figure cut off at hy (in a kayak's cockpit, waist-deep beside a board)
  function torso(g, p, t, hx, hy, cut = .5, sink = 0) { const H = H_(p), fx = p.x, fy = p.y; g.save(); g.translate(hx - fx, hy + sink - (fy - H * cut)); g.beginPath(); g.rect(fx - 30, fy - H - 30, 60, H * (1 - cut) + 30.5 - sink); g.clip(); const pose = p.pose, mv = p.moving; p.pose = 'stand'; p.moving = false; fig(g, p, t); p.pose = pose; p.moving = mv; g.restore(); }
  function whole(g, p, t, dx = 0, dy = 0, lean = 0) { g.save(); g.translate(dx, dy); if (lean) { g.translate(p.x, p.y); g.rotate(lean); g.scale(1, .95); g.translate(-p.x, -p.y); } fig(g, p, t); g.restore(); }
  const legC = p => { const L = currentOutfit(p)?.layers || []; const b = L.find(l => l.k === 'bottom') || L.find(l => l.k === 'dress') || L.find(l => l.k === 'swimsuit'); return b?.c || p.def?.look?.skin || '#e8c4a8'; };
  const bootC = p => (currentOutfit(p)?.layers || []).find(l => l.k === 'shoes')?.c || '#3a2a22';
  G.on('draw', (list, sc0) => { if (!sc0) return list; const t = pnow() / 1000, add = o => list.push(o), ppl = G.peopleHere().filter(p => p._day && p.scene === sc0.id); if (!ppl.length && !(sc0.outdoor && (evHere() || liveEvents().length))) return list;
    if (ppl.length) { const drop = new Set(ppl); const keep = list.filter(o => !(o.drawPerson && [...drop].some(p => o.x === p.x && o.y === p.y))); list.length = 0; list.push(...keep); }
    for (const p of ppl) { const d = p._day; if (!inView(p.x, p.y)) continue; const f = d.f || (p.face === 'left' ? -1 : 1), H = H_(p);
      if (d.k === 'horse') add({ z: p.y, x: p.x, y: p.y, drawPerson: (g, time) => { const r = R.drawHorse(g, p.x, p.y, f, d.ph, d.stop ? 'stand' : d.gait, d.look || {}, { rider: true, head: d.head }); torso(g, p, time, r.x, r.y - 1 + (d.gait === 'trot' ? -Math.abs(Math.sin(d.ph)) * 1.2 : 0)); R.drawRiderLeg(g, r.x, r.y - 1, f, legC(p), bootC(p), d.gait === 'trot' ? Math.abs(Math.sin(d.ph)) : 0); } });
      else if (d.k === 'bike') add({ z: p.y, x: p.x, y: p.y, drawPerson: (g, time) => { const r = R.drawBike(g, p.x, p.y, f, d.ph, d.c, { load: d.load }); R.drawCyclistLeg(g, r.saddle.x, r.saddle.y - 1, r.far.x, r.far.y, f, legC(p), bootC(p), true); torso(g, p, time, r.saddle.x + f * 1.4, r.saddle.y - 1, .5); R.drawCyclistLeg(g, r.saddle.x, r.saddle.y - 1, r.near.x, r.near.y, f, legC(p), bootC(p)); } });
      else if (d.k === 'board') add({ z: p.y - 2, x: p.x, y: p.y, drawPerson: (g, time) => { const ride = d.mode === 'ride', u = ride ? clamp(d.t / d.dur, 0, 1) : 0;
        if (ride) R.drawCrest(g, p.x - f * 6, p.y - 7, 70, .9 - u * .5, t);
        if (d.under) { R.drawSpray(g, p.x, p.y, 1 - Math.abs(d.t / d.dur - .5) * 2, f, t); return; }
        R.drawBoard(g, p.x, p.y + (ride ? 0 : Math.sin(d.ph) * .6), f, d.len || 30, d.c, { wake: ride ? 1 : d.mode === 'paddle' ? .5 : 0, ripple: d.mode === 'sit' ? (Math.sin(d.ph) + 1) / 2 : 0, tilt: ride ? -.06 : 0 });
        if (ride) { whole(g, p, time, 0, -1.5, -f * .07); R.drawSpray(g, p.x - f * 12, p.y - 2, .6 + Math.sin(t * 7) * .2, -f, t); }
        else torso(g, p, time, p.x, p.y + .6 + Math.sin(d.ph) * .6, .5, H * .2);
        if (d.mode === 'wipe') R.drawSpray(g, p.x, p.y, 1 - d.t / d.dur, f, t); } });
      else if (d.k === 'sup') add({ z: p.y - 2, x: p.x, y: p.y, drawPerson: (g, time) => { R.drawBoard(g, p.x, p.y, f, 46, d.c, { wake: d.stop ? 0 : .6, ripple: d.stop ? .6 : 0 }); whole(g, p, time, 0, -1.2); R.drawSupPaddle(g, p.x + f * 2.6, p.y - H * .5, d.ph, f, p.y + 1); } });
      else if (d.k === 'kayak') add({ z: p.y - 2, x: p.x, y: p.y, drawPerson: (g, time) => { R.drawKayak(g, p.x, p.y, f, d.kc || '#e8743a', { wake: d.stop ? 0 : .7 }); torso(g, p, time, p.x, p.y - .6, .5, H * .17); R.drawPaddle(g, p.x + f * 1.5, p.y - H * .2, d.ph, f); } });
      else if (d.k === 'golf') add({ z: p.y, x: p.x, y: p.y, drawPerson: (g, time) => { const k = d.swing ?? 0; R.drawGolfBall(g, p.x + f * 5, p.y + 1, 0, d.swing != null && d.swing < .62); whole(g, p, time); R.drawClub(g, p.x + f * 2.2, p.y - H * .5, f, Math.min(1, k)); if (d.ball) { const b = d.ball, u = clamp(b.t / 2.2, 0, 1); R.drawGolfBall(g, b.x0 + b.dx * u, b.y0 - 2 + b.dy * u * .3, Math.sin(u * Math.PI) * 30); } } });
      else if (d.k === 'volley') add({ z: p.y, x: p.x, y: p.y, drawPerson: (g, time) => whole(g, p, time, 0, -(d.jump || 0)) });
      else if (d.k === 'yoga') { const e = EVENTS.find(x => x.id === d.ev), u = e ? (hr() - e.from) / Math.max(.2, e.to - e.from) : .3, pose = u > .82 ? 'lie' : u > .55 ? 'sit' : 'stand'; // the class: salutes standing, then seated, then lying still at the end
        add({ z: p.y - 14, x: p.x, y: p.y, drawPerson: g => R.drawMat(g, p.x, p.y + 12, d.mat) }); add({ z: p.y + (pose === 'lie' ? 6 : 0), x: p.x, y: p.y, drawPerson: (g, time) => { const p0 = p.pose, f0 = p.face; p.pose = pose; if (pose !== 'stand') p.face = 'down'; const sway = pose === 'stand' ? Math.sin(d.ph + strHash(p.id)) * .05 : 0; g.save(); g.translate(p.x, p.y); g.rotate(sway); g.translate(-p.x, -p.y); whole(g, p, time, 0, pose === 'stand' ? Math.max(0, Math.sin(d.ph * 2)) * -1.2 : 0); g.restore(); p.pose = p0; p.face = f0; } }); }
      else if (d.k === 'castle') { const e = EVENTS.find(x => x.id === d.ev), k = e ? clamp((hr() - e.from) / Math.max(.5, (e.judgeAt || e.to) - e.from), .1, 1) : .5, done = e && hr() >= (e.judgeAt || e.to); add({ z: p.y + 10, x: p.x, y: p.y + 10, drawPerson: g => R.drawCastle(g, p.x, p.y + 12, k, strHash(p.id) % 4) }); add({ z: p.y, x: p.x, y: p.y, drawPerson: (g, time) => { const p0 = p.pose, f0 = p.face; if (!done) { p.pose = 'sit'; p.face = 'down'; } whole(g, p, time); p.pose = p0; p.face = f0; } }); }
      else add({ z: p.y + (p.pose === 'lie' ? (d.k === 'spa' ? 26 : 6) : 0), x: p.x, y: p.y, drawPerson: (g, time) => whole(g, p, time) }); } // on a lounger: over it
    // the things that aren't anyone: the picnic, the ball in the air, the yoga class's empty mats, the show jumps, the castles
    if (RUN?.blanket && sc0.id === OUT) { const b = RUN.blanket; add({ z: b.y - 6, x: b.x, y: b.y, drawPerson: g => R.drawPicnic(g, b.x, b.y, '#c8505a', t, clamp((clock.time - RUN.t0) / 90 + RUN.n * .3, 0, 1)) }); }
    for (const p of ppl) if (p._day?.k === 'picnic' && p._day.npc && !RUN?.blanket) { const a = ACTS[p._day.act]; const bl = a?.site?.blanket; if (bl) { const w = at(...bl); add({ z: w.y - 6, x: w.x, y: w.y, drawPerson: g => R.drawPicnic(g, w.x, w.y, '#3d8fae', t, .4) }); break; } }
    { const vs = ppl.filter(p => p._day?.k === 'volley' && p._day.npc); if (vs.length >= 2 && !RUN?.ball) { const u = t / 1.3, i = Math.floor(u) % vs.length, a = vs[i], b2 = vs[(i + 1) % vs.length], k = u % 1, x = a.x + (b2.x - a.x) * k, y = a.y + (b2.y - a.y) * k; a._day.jump = k < .1 ? 2.5 : 0; b2._day.jump = k > .88 ? 2.5 : 0; add({ z: y + 1, x, y, drawPerson: g => R.drawVolleyball(g, x, y, 16 + Math.sin(k * Math.PI) * 30) }); } } // a game at the net among themselves
    if (RUN?.ball && RUN.players && sc0.id === OUT) { const B = RUN.ball; if (B.x != null) add({ z: B.y + 1, x: B.x, y: B.y, drawPerson: g => R.drawVolleyball(g, B.x, B.y, B.h) }); }
    if (sc0.outdoor) for (const e of liveEvents()) { const pl = placeOf(e); if (pl?.scene !== sc0.id) continue;
      if (e.kind === 'show') (e.jumps || []).forEach(([x, y], i) => { const w = at(x, y); add({ z: w.y, x: w.x, y: w.y, drawPerson: g => R.drawJump(g, w.x, w.y, ['#c8283a', '#2a4ab0', '#3a8a5a', '#f2c040'][i % 4]) }); });
      if (e.kind === 'sand') { const st = S().ev[evKey(e)]; if (st?.castle?.length) { const w = at(...(e.zones?.plots?.[0] || [110, 103])); add({ z: w.y + 12, x: w.x, y: w.y, drawPerson: g => R.drawCastle(g, w.x + 20, w.y + 12, 1, 2, '#c8283a') }); } (e.zones?.plots || []).forEach(([x, y], i) => { const w = at(x, y); add({ z: w.y + 14, x: w.x, y: w.y, drawPerson: g => R.drawStake(g, w.x + 10, w.y + 16, String(i + 1)) }); }); }
      if (e.kind === 'yoga' && hr() >= e.from - .2) (e.zones?.mats || []).forEach(([x, y], i) => { const w = at(x, y); if (G.peopleHere().some(p => p._day?.k === 'yoga' && Math.abs(p.x - w.x) < 6 && Math.abs(p.y - w.y) < 6)) return; add({ z: w.y - 14, x: w.x, y: w.y, drawPerson: g => R.drawMat(g, w.x, w.y + 12, ['#7a9a8a', '#c8a0a8', '#a8b8d0', '#d8c098'][i % 4]) }); }); }
    return list; }, { priority: 6, name: 'days' });

  const api = { start, why, actsHere, menuHere, evMenu, evHere, liveEvents, evList, planTrip, goTrip, tripWhy, isMember, sellers, ACTS, TRIPS, EVENTS, label, crewOf, run: () => RUN, trip: () => TRIP, finish, hh, ask, goDo,
    debug: { roster: () => rosterFor(today()), steer: npcSteer, site: siteSpots, route: routeOf, judge: e => judgeSand(EVENTS.find(x => x.id === e)), ev: id => S().ev[evKey(EVENTS.find(x => x.id === id))], quick, react, beatOr, evDo: (id, xid) => { const e = EVENTS.find(x => x.id === id); evDo(e, (e.acts || []).find(a => a.id === xid)); }, post: evPost, state: S, U } };
  return api;
}
