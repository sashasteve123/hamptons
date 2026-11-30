// EASE: getting about with less friction. World-agnostic; the words are world.lines.ease (with plain fallbacks here).
// - Now: one small, quiet card under the needs with what's worth doing right now (the next plan, an invitation waiting,
//   tonight's party, someone you like, a gentle need), three lines at most, most useful first; one tap goes there.
// - Who's this: rest the mouse on someone (or hold a finger on them) for a small card: their name (or what they do, if
//   you haven't met), where you stand in words, what they're doing, and your plan together. A tap still walks and talks.
// - Money sense: who invited whom pays (G.ease.hostOf for the bill), and a gentle word before a plan you can't afford.
// - Getting about: one sheet for every "go there" (ui.goSheet: one clear Go, the other ways beside it, the map left open),
//   a soft dotted line on the ground along your route, and the places you go most (G.ease.usual) at the top of the map.
// Saved: state.ease = { ate: { [who]: time }, usual: { [key]: { n, at } }, way }; state.settings.nowFold.
import { esc, el, fill, pick, TS } from '../core/util.js';

export const EASE_CSS = `
.now{position:absolute;left:max(12px,env(safe-area-inset-left,0px));top:132px;width:min(268px,calc(100vw - 24px));background:rgba(252,246,236,.88);border:1px solid rgba(228,209,178,.9);border-radius:18px;box-shadow:var(--soft);padding:4px 7px 5px 12px;font:14px var(--f-body);color:var(--ink);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);transition:opacity .5s ease,transform .5s ease,top .45s ease}
.now.off{opacity:0;transform:translateY(-4px);pointer-events:none!important}
.prestart .now{opacity:0;pointer-events:none}
.now .nh{all:unset;box-sizing:border-box;display:flex;width:100%;align-items:center;justify-content:space-between;gap:8px;cursor:pointer;font:italic 600 11.5px var(--f-display);letter-spacing:.08em;text-transform:uppercase;color:var(--ink2);padding:3px 2px 3px 0}
.now .nh:focus-visible{color:var(--ink)}.now .nh em{font:inherit;font-style:normal;letter-spacing:0;text-transform:none;opacity:.8;transition:transform .3s}
.now.fold .nh em{transform:rotate(-90deg)}.now.fold .ls{display:none}.now.fold{width:auto;padding-right:10px}
.now .nl{display:flex;align-items:center;gap:9px;padding:5px 0 5px;border-top:1px solid rgba(228,209,178,.55);cursor:pointer;animation:nowin .6s ease}
.now .nl:hover b,.now .nl:focus-visible b{color:#6a4a46}.now .nl:focus-visible{outline:none}
.now .nl>i{width:6px;height:6px;border-radius:50%;background:var(--gold);box-shadow:0 0 0 3px rgba(201,160,90,.16);flex:0 0 auto}
.now .nl.love>i{background:var(--rose);box-shadow:0 0 0 3px rgba(196,110,128,.16)}.now .nl.need>i{background:var(--warm);box-shadow:0 0 0 3px rgba(212,137,94,.16)}
.now .nl span{flex:1;min-width:0;line-height:1.18}.now .nl b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;font:600 13.5px var(--f-display);overflow:hidden}
.now .nl small{display:block;color:var(--ink2);font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.now .nl button{font:600 12px var(--f-display);letter-spacing:.02em;border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:999px;padding:3px 11px;cursor:pointer;flex:0 0 auto;transition:background .2s,border-color .2s}
.now .nl button:hover,.now .nl button:focus-visible{border-color:var(--gold);outline:none}.now .nl:first-child button{background:#5a3f3c;color:var(--paper);border-color:#5a3f3c}
.now .nl.gone{animation:nowout .4s ease forwards}
@keyframes nowin{from{opacity:0;transform:translateY(-3px)}}@keyframes nowout{to{opacity:0;height:0;padding:0;margin:0}}
@media (max-width:520px){.now{width:min(236px,calc(100vw - 24px));font-size:13px}.now .nl b{font-size:13px}.now .nl small{font-size:12.5px}}
.pcard{position:absolute;left:0;top:0;width:236px;pointer-events:none!important;display:flex;gap:10px;align-items:flex-start;background:linear-gradient(180deg,#fffaf2,var(--paper));border:1px solid var(--line2);border-radius:16px;box-shadow:var(--shadow);padding:9px 12px 9px 9px;font:14px/1.25 var(--f-body);color:var(--ink);transition:opacity .25s ease;z-index:1}
.pcard.off{opacity:0}.pcard canvas{width:44px;height:44px;border-radius:50%;border:1px solid var(--gold);flex:0 0 auto;background:#f2e6d8}
.pcard b{display:block;font:600 15px var(--f-display)}.pcard .rl{display:inline-block;margin:2px 0 3px;font:600 11px var(--f-display);letter-spacing:.03em;color:#fff;background:var(--k,#9a8a7a);border-radius:999px;padding:1px 8px}
.pcard .rl.soft{background:transparent;color:var(--ink2);border:1px solid var(--line);font-weight:500}.pcard .tie{color:var(--ink2);font-style:italic;font-size:13px}
.pcard i{display:block;color:var(--ink2);font-size:13.5px}.pcard .pl{display:block;color:var(--rose);font-size:13.5px;margin-top:2px}
.gosheet{position:sticky;bottom:-22px;margin:14px -24px -22px;padding:12px 20px 14px;background:linear-gradient(180deg,#fffbf4,#faf2e6);border-top:1px solid var(--line);box-shadow:0 -10px 26px rgba(70,38,28,.1);border-radius:0 0 var(--r) var(--r);animation:tin .4s ease;z-index:4}
.gosheet .gh{display:flex;align-items:flex-start;gap:10px;justify-content:space-between}.gosheet .gh b{font:600 19px var(--f-display);display:block}.gosheet .gh small{color:var(--ink2);font-size:15px;display:block;line-height:1.3}
.gosheet .gx{all:unset;cursor:pointer;font:18px var(--f-display);color:var(--ink2);padding:0 6px;border-radius:8px}.gosheet .gx:focus-visible{background:rgba(201,160,90,.13)}
.gosheet .ways{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:10px}
.gosheet .ways .btn.primary{display:flex;flex-direction:column;align-items:flex-start;line-height:1.1;padding:7px 20px 8px}.gosheet .ways .btn.primary small{font:italic 13.5px var(--f-body);opacity:.85;letter-spacing:0}
.gosheet .ways .chip{font-size:13.5px;padding:6px 12px}
.map .route{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}.map .pin.on{background:var(--gold);border-color:#fff;transform:translate(-50%,-50%) scale(1.35);z-index:3}.map .pin.on span{opacity:1}
.maplist .usual{grid-column:1/-1}.maplist .usual .rows{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:7px 18px}
@media (max-width:520px){.gosheet{margin:12px -14px -16px;padding:10px 14px 12px;bottom:-16px}}
`;

export function makeEase(G, ui, root) {
  { const st = document.createElement('style'); st.textContent = EASE_CSS; document.head.appendChild(st); }
  const W = G.world, L = () => W.lines?.ease || {}, S = () => { const s = (G.state.ease ||= {}); s.ate ||= {}; s.usual ||= {}; return s; };
  const me = () => G.me(), clock = G.clock, cap = t => (t ? t.charAt(0).toUpperCase() + t.slice(1) : t);
  const rel = (a, b) => G.social.rel(a, b), met = p => rel(me().id, p.id).met || rel(p.id, me().id).met;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const hh = h => { h = ((h % 24) + 24) % 24; const H = Math.floor(h), m = Math.round((h - H) * 60); return `${((H + 11) % 12) + 1}${m ? ':' + String(m).padStart(2, '0') : ''}${H < 12 ? 'am' : 'pm'}`; };
  const soon = at => { const m = Math.round(at - clock.time); return m <= 0 ? 'now' : m < 58 ? `in ${m} min` : m < 75 ? 'in an hour' : `in ${Math.round(m / 30) / 2} hours`; };

  // ---- walking over to someone and talking, exactly as a tap on them does ----
  const tapOn = p => { if (!p || p.scene !== G.here()) return false; ui.close?.(); G.input?.emit('tap', { x: p.x, y: p.y - 12 }); return true; };
  // where a person is, as something you can travel to (the open air: where they stand; indoors: their building's door)
  const placeOf = p => { if (!p.scene) return null; const sc = G.scene(p.scene);
    if (sc?.outdoor) return { name: p.short, x: p.x / TS, y: p.y / TS + .6, tile: [Math.floor(p.x / TS), Math.floor(p.y / TS) + 1] };
    const d = G.outdoor.doors.find(d => d.to === p.scene) || G.outdoor.doors.find(d => G.scene(d.to)?.home?.links && Object.values(G.scene(d.to).home.links).some(l => l.to === p.scene));
    return d ? { name: G.whereIs(p), x: d.x, y: d.y, door: [d.x, d.y] } : null; };
  const goToPerson = p => { if (!p?.scene) return; if (p.scene === G.here()) return tapOn(p); const pl = placeOf(p); if (pl) G.travelTo(pl); else G.goTo(p.scene); };
  const placeDoor = pl => { if (!pl) return null; const s = pl.spots?.find(s => Array.isArray(s)); if (pl.scene === G.outdoor.id && s) return { x: s[0] + .5, y: s[1] }; const d = G.outdoor.doors.find(d => d.to === pl.scene) || G.outdoor.doors.find(d => G.scene(d.to)?.home?.links && Object.values(G.scene(d.to).home.links).some(l => l.to === pl.scene)); return d ? { x: d.x, y: d.y } : null; };
  const walkMins = pt => (pt ? G.tripsTo({ x: pt.x, y: pt.y })[0].mins : null);

  // ======================= money sense =======================
  const price = kind => kind?.price || 0;
  const canPay = n => !!G.state.cheats?.money || (me().money || 0) >= n;
  const shortOf = kind => { const n = price(kind); return !n || canPay(n) ? '' : fill(pick(L().short || ['{what} is about {price}, and you have {have}.']), { what: cap(kind.n), price: G.price(n), have: G.money(me()) }); };
  // before a plan you can't afford: go anyway, ask them to treat you, or something else (go(treat))
  function afford(kind, npc, go, back) {
    const n = price(kind); if (!n || canPay(n)) return go(false);
    const v = { what: cap(kind.n), price: G.price(n), have: G.money(me()), who: npc?.short || 'them' };
    ui.choose(cap(kind.n), fill(pick(L().short || ['{what} is about {price}, and you have {have}.']), v), [
      { t: 'Ask anyway', f: () => go(false) },
      { t: npc ? `Ask if ${npc.short} would treat you` : 'Ask them to treat you', f: () => go(true) },
      { t: 'Something else', f: () => (back ? back() : null) }]);
  }
  // an invitation: say yes, and if it costs more than you have, a gentle word first (they asked, so they mean to pay)
  function acceptInvite(note, done = () => {}) {
    const inv = note.invite, who = G.people[note.from], kind = G.planKind?.(inv?.what), n = price(kind);
    if (!inv || inv.state !== 'open') return done();
    if (!n || canPay(n) || !who) { G.notes.answer(note, true); return done(); }
    const v = { what: G.label(inv.what), What: cap(G.label(inv.what)), price: G.price(n), have: G.money(me()), who: who.short };
    ui.choose(cap(G.label(inv.what)), fill(pick(L().invited || ['{What} will be about {price}, and you have {have}. {who} asked you, and means to pay.']), v), [
      { t: `Yes: ${who.short}'s treat`, f: () => { G.notes.answer(note, true, { payer: 'them' }); done(); } },
      { t: 'Yes, and I\'ll manage', f: () => { G.notes.answer(note, true); done(); } },
      { t: 'Not this time', f: () => { G.notes.answer(note, false); done(); } }]);
  }
  // the bill: whoever asked you (an invitation you accepted, a plan they made, a treat agreed) offers to pay, if they can
  function hostOf(party, need) { const m = me(), t = clock.time;
    for (const x of party || []) { const pl = G.state.plans.find(pl => ((pl.with === x.id && pl.by === m.id) || (pl.by === x.id && pl.with === m.id)) && t >= pl.at - 90 && t <= pl.until + 120 && (pl.treat === x.id || pl.by === x.id || pl.payer === 'them'));
      if (pl && (x.money || 0) >= need) return x; }
    return null; }
  const treatLine = host => fill(pick(L().treatBill || ['"Put that away. I asked you."']), { name: me().short, who: host.short });

  // ======================= getting about =======================
  // the ways to go somewhere, with the one you'd most likely choose first (the last kind you chose, unless it's a long walk)
  function ways(pl, extras = []) {
    const trips = G.tripsTo(pl), out = [];
    // t and sub: the words in the quiet box; c: the short words on the sheet
    for (const t of trips) { if (t.mode === 'walk') { out.push({ k: 'watch', t: 'Walk there and watch', sub: `about ${t.mins} min on foot`, c: `Walk and watch · ${t.mins} min`, mins: t.mins, f: () => G.journeyTo(pl, 'walk') }); out.push({ k: 'walk', t: 'Walk, skip ahead', sub: `arrive in ${t.mins} min`, c: `Walk, skip ahead · ${t.mins} min`, mins: t.mins, f: () => G.travelTo(pl, false, t) }); }
      else out.push({ k: t.mode === 'taxi' ? 'taxi' : 'ride', t: `${t.label}, skip ahead`, sub: `arrive in ${t.mins} min${t.fare ? ` · ${G.price(t.fare)}` : ''}`, c: `${t.mode === 'taxi' ? 'Taxi' : t.mode === 'car' ? 'By car' : 'Cycle'} · ${t.mins} min${t.fare ? ` · ${G.price(t.fare)}` : ''}`, mins: t.mins, fare: t.fare, f: () => G.travelTo(pl, false, t) }); }
    const all = [...extras, ...out], walk = out[0], last = S().way;
    let best = extras.find(x => x.primary) || all.find(x => x.k === last && !(x.k === 'watch' && x.mins > 15) && !(x.fare && !canPay(x.fare)));
    if (!best) best = walk.mins <= 9 ? walk : all.find(x => x.k === 'ride') || all.find(x => x.k === 'drive') || (all.find(x => x.k === 'taxi' && canPay(x.fare)) || out[1]);
    return { all, best };
  }
  // the sheet: a place (or a person) and one clear Go, the other ways beside it; inside the open panel (the map stays),
  // or as the quiet box when no panel is open
  function goSheet(pl, extras = [], o = {}) {
    if (!o.title && !o.only && G.inviteUI?.meetWay) { const mw = G.inviteUI.meetWay(pl); if (mw) extras = [...extras, mw]; } // INVITE: ask someone to meet you there
    const { all, best } = o.only ? { all: extras, best: extras[0] } : ways(pl, extras), panel = root.querySelector('.layer .panel');
    const choose = w => { if (!w.keep) S().way = w.k; ui.close(); w.f(); };
    const title = o.title || pl.label || pl.name, text = o.text ?? [pl.label ? pl.name + (pl.sub ? ` (${pl.sub})` : '') : '', (G.placeCats?.(pl) || []).map(k => (W.where?.cats?.find(c => c[0] === k) || [])[1]).filter(Boolean).join(' · ')].filter(Boolean).join('. ');
    if (!panel) return ui.choose(title, text || 'How would you like to go?', [...(best ? [best, ...all.filter(w => w !== best)] : []).map(w => ({ t: `${w.t} · ${w.sub}`, f: () => { if (!w.keep) S().way = w.k; w.f(); } })), { t: o.backText || 'Not now', f: () => o.back?.() }]);
    panel.querySelector('.gosheet')?.remove();
    const sh = el('div', 'gosheet', `<div class="gh"><span><b>${esc(title)}</b>${text ? `<small>${esc(text)}</small>` : ''}</span><button class="gx" type="button" aria-label="Close">×</button></div><div class="ways"></div>`);
    const row = sh.querySelector('.ways');
    const go = best ? el('button', 'btn primary', `Go<small>${esc(best.c || `${best.t} · ${best.sub}`)}</small>`) : el('small', 'sub', 'On the way somewhere. Look again in a few minutes.'); if (best) { go.type = 'button'; go.dataset.way = best.k; go.addEventListener('click', () => choose(best)); } row.appendChild(go);
    for (const w of all) if (w !== best) { const b = el('button', 'chip', esc(w.c || `${w.t} · ${w.sub}`)); b.type = 'button'; b.dataset.way = w.k; b.addEventListener('click', () => choose(w)); row.appendChild(b); }
    sh.querySelector('.gx').addEventListener('click', () => { sh.remove(); o.onClose?.(); });
    panel.appendChild(sh); go.focus({ preventScroll: true }); o.onOpen?.(sh);
    return sh;
  }

  // the map: a soft dotted line from you to the place you chose (as the crow flies; the real way is drawn on the ground)
  function routeOnMap(wrap, pl) { wrap.querySelector('.route')?.remove(); const pos = G.outdoorPos(me()); if (!pos || !Number.isFinite(pl.x) || !Number.isFinite(pl.y)) return; const Wd = G.outdoor.w, Hd = G.outdoor.h;
    wrap.insertAdjacentHTML('beforeend', `<svg class="route" viewBox="0 0 ${Wd} ${Hd}" preserveAspectRatio="none" aria-hidden="true"><line x1="${pos[0]}" y1="${pos[1]}" x2="${pl.x}" y2="${pl.y}" stroke="rgba(90,63,60,.25)" stroke-width="5" stroke-linecap="round" vector-effect="non-scaling-stroke"/><line x1="${pos[0]}" y1="${pos[1]}" x2="${pl.x}" y2="${pl.y}" stroke="#fffaf2" stroke-width="2.4" stroke-dasharray="0.1 7" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`); }
  // ---- the places you go most: counted when you've stayed a little while (not when you pass by) ----
  let here = null, hereSince = 0;
  function noteWhere() { const m = me(); if (!m?.scene) return; const sc = G.scene(m.scene); let key = null;
    if (sc?.outdoor) { const id = G.notes?.hereAsPlace?.(); if (id && (W.where?.outdoor || []).includes(id)) key = id; }
    else { const pos = G.outdoorPos(m); if (pos) key = `${Math.floor(pos[0])},${pos[1]}`; }
    if (key !== here) { here = key; hereSince = performance.now(); return; }
    if (key && hereSince && performance.now() - hereSince > 12000) { hereSince = 0; const u = S().usual, e = (u[key] ||= { n: 0, at: 0 }); e.n++; e.at = clock.time;
      const ks = Object.keys(u); if (ks.length > 40) { ks.sort((a, b) => u[a].n - u[b].n || u[a].at - u[b].at); delete u[ks[0]]; } } }
  const keyOf = pl => pl.id || (pl.door ? `${pl.door[0]},${pl.door[1]}` : null);
  function usual(places, n = 4) { const u = S().usual, homeKey = (() => { const d = G.outdoor.doors.find(d => d.to === me().def.home?.scene); return d ? `${d.x},${d.y}` : null; })();
    return places.map(pl => ({ pl, e: u[keyOf(pl)], home: keyOf(pl) === homeKey })).filter(x => x.e && x.e.n >= 2).sort((a, b) => b.e.n - a.e.n || b.e.at - a.e.at).slice(0, n); }

  // ---- the route: a soft dotted line on the ground to where you're walking (me.path, drawn as it is; no searching) ----
  G.on('overlay', (ctx, time, sc) => {
    const m = me(), P = m?.path; if (!P || P.length < 3 || m.scene !== sc.id || ui.blocking() || G.momentView?.()) return;
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const pts = [[m.x, m.y - 2], ...P.map(([x, y]) => [x * TS + 8, y * TS + 10])], end = pts[pts.length - 1];
    const trace = () => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); };
    ctx.setLineDash([.01, 6.5]); ctx.lineDashOffset = -(time / 140) % 6.5;
    const fade = ctx.createLinearGradient(pts[0][0], pts[0][1], end[0], end[1]), near = Math.min(.5, 22 / Math.max(1, Math.hypot(end[0] - pts[0][0], end[1] - pts[0][1]))); // clear of your feet
    ctx.globalAlpha = .85; ctx.lineWidth = 2.1; ctx.translate(0, .6); trace(); ctx.strokeStyle = 'rgba(60,38,30,.14)'; ctx.stroke(); ctx.translate(0, -.6);
    fade.addColorStop(0, 'rgba(255,250,240,0)'); fade.addColorStop(near, 'rgba(255,250,240,.85)'); fade.addColorStop(1, 'rgba(255,244,226,.95)');
    ctx.lineWidth = 1.6; trace(); ctx.strokeStyle = fade; ctx.stroke();
    ctx.setLineDash([]); ctx.globalAlpha = .55 + Math.sin(time / 420) * .15; ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,248,236,.95)'; ctx.beginPath(); ctx.ellipse(end[0], end[1] + 1, 4.5, 2.4, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }, { name: 'ease:route', priority: 5 });

  // ======================= who's this =======================
  const card = el('div', 'pcard off'); root.appendChild(card); card.setAttribute('aria-hidden', 'true');
  const canvas = G.view?.canvas;
  const toScreen = (x, y) => { const b = canvas.getBoundingClientRect(), v = G.view, k = Math.min(b.width / v.VW, b.height / v.VH), w = v.VW * k, h = v.VH * k, l = b.left + (b.width - w) / 2, t = b.top + (b.height - h) / 2, z = v.zoom || 1;
    return [l + (x - v.cam.x) * z / v.VW * w, t + (y - v.cam.y) * z / v.VH * h]; };
  const toWorld = (cx, cy) => { const b = canvas.getBoundingClientRect(), v = G.view, k = Math.min(b.width / v.VW, b.height / v.VH), w = v.VW * k, h = v.VH * k; return v.toWorld((cx - b.left - (b.width - w) / 2) / w, (cy - b.top - (b.height - h) / 2) / h); };
  const hit = pt => { if (!pt) return null; if (G.thingAt) { const o = G.thingAt(pt); return o?.isPerson && o.p.scene ? o.p : null; } /* HOVER: the same pick as the line round things (game.js), so a card never shows for someone behind the table you're over */ let best = null, bd = 1e9; const m = me(); for (const p of G.peopleHere()) { if (p === m || !p.scene) continue; if (Math.abs(pt.x - p.x) < 9 && pt.y > p.y - 40 && pt.y < p.y + 4) { const d = Math.abs(pt.x - p.x) + Math.abs(pt.y - (p.y - 18)) * .5; if (d < bd) { bd = d; best = p; } } } return best; };
  const KCOL = { love: '#c46e80', crush: '#d08aa0', friends: '#b8935a', family: '#8a9a7a', rivals: '#8a6a7a', ex: '#9a8a9a', none: '#9a8a7a' };
  function planWith(p) { const m = me(); return G.state.plans.filter(pl => !pl.done && ((pl.by === m.id && pl.with === p.id) || (pl.with === m.id && pl.by === p.id)) && pl.until > clock.time).sort((a, b) => a.at - b.at)[0] || null; }
  function who(p) { // what anyone could see or you'd know: no secrets, nothing a designer wrote down
    const m = me(), isKnown = known(p), name = isKnown ? p.name : cap(p.def.looks || W.roleNames?.[p.def.role] || p.def.title || 'someone you don\'t know');
    const [lab, k] = isKnown && G.relations?.standing ? G.relations.standing(p) : ['not met yet', 'none'], tie = isKnown ? G.social.tie?.(p.id, m.id) : '';
    const doing = p.pose === 'sleep' ? 'Asleep.' : (G.wants?.wants?.(p) || ''), pl = planWith(p), tagD = pl && pl.tag === 'date';
    return { name, lab: isKnown ? lab : 'not met yet', k, tie: tie && !lab.includes(tie) ? tie : '', doing: doing ? cap(doing.replace(/\.$/, '')) + '.' : '', plan: pl ? `${cap(G.label(pl.what))}, ${G.when(pl.at)}${tagD ? ' ♥' : ''}` : '' };
  }
  let shown = null, cardT = 0;
  function showCard(p) {
    if (ui.blocking() || G.momentView?.() || !p || p.scene !== G.here()) return hideCard();
    if (shown !== p) { shown = p; const w = who(p);
      card.innerHTML = `<canvas width="88" height="88"></canvas><span><b>${esc(w.name)}</b><span class="rl${w.k === 'none' ? ' soft' : ''}" style="--k:${KCOL[w.k] || KCOL.none}">${esc(w.lab)}</span>${w.tie ? ` <span class="tie">${esc(w.tie)}</span>` : ''}${w.doing ? `<i>${esc(w.doing)}</i>` : ''}${w.plan ? `<span class="pl">${esc('Your plan: ' + w.plan)}</span>` : ''}</span>`;
      const c = card.querySelector('canvas'), g = c.getContext('2d'); let pc = null; try { pc = p.core || met(p) ? G.portrait(p, 'smile', 1) : null; } catch (e) { pc = null; }
      if (pc) g.drawImage(pc, pc.width * .2, pc.height * .08, pc.width * .6, pc.width * .6, 0, 0, 88, 88); else { g.fillStyle = p.def.color || '#c9b49a'; g.fillRect(0, 0, 88, 88); g.fillStyle = '#fff'; g.font = '600 40px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText((known(p) ? p.short : '?')[0], 44, 47); } }
    place(); card.classList.remove('off'); if (!follow.on) { follow.on = 1; requestAnimationFrame(follow); } }
  function follow() { if (!shown) { follow.on = 0; return; } place(); requestAnimationFrame(follow); } // the card stays over their head as they move
  const known = p => met(p) || p.def.core;
  function place() { if (!shown) return; const [sx, sy] = toScreen(shown.x, shown.y - 50), w = card.offsetWidth || 236, h = card.offsetHeight || 80;
    const x = Math.max(12, Math.min(innerWidth - w - 12, sx - w / 2)), y = sy - h - 10 < 56 ? toScreen(shown.x, shown.y + 6)[1] + 8 : sy - h - 10;
    card.style.transform = `translate(${Math.round(x)}px,${Math.round(Math.min(innerHeight - h - 12, y))}px)`; }
  function hideCard() { if (!shown) return; shown = null; card.classList.add('off'); }
  if (canvas) {
    // the mouse: rest on someone for a moment
    let press = null;
    let hov = null, hovT = 0, raf = 0;
    canvas.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return; if (raf) return; raf = requestAnimationFrame(() => { raf = 0; const p = hit(toWorld(e.clientX, e.clientY)); if (p !== hov) { hov = p; clearTimeout(hovT); if (!p) { hovT = setTimeout(hideCard, 140); } else hovT = setTimeout(() => showCard(hov), shown ? 60 : 320); } }); });
    canvas.addEventListener('contextmenu', e => { if (press) e.preventDefault(); }); // a long press is not a right-click
    canvas.addEventListener('pointerleave', () => { hov = null; clearTimeout(hovT); hideCard(); });
    // a finger: hold on someone (a tap still walks over and talks); the tap that ends the hold is let go
    canvas.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch' || G.calmScreen) return; /* CALM SCREEN: its long press shows this card with what you can do */ clearTimeout(press?.t); hideCard(); const x0 = e.clientX, y0 = e.clientY, id = e.pointerId, pt = toWorld(x0, y0);
      press = { id, x0, y0, held: false, t: setTimeout(() => { const p = hit(pt); if (!p || !press || press.id !== id) return; press.held = true; showCard(p); cardT = performance.now(); }, 460) }; });
    canvas.addEventListener('pointermove', e => { if (press && e.pointerId === press.id && !press.held && Math.hypot(e.clientX - press.x0, e.clientY - press.y0) > 7) { clearTimeout(press.t); press = null; } });
    canvas.addEventListener('pointerup', e => { if (!press || e.pointerId !== press.id) return; clearTimeout(press.t); const held = press.held; press = null;
      if (held) { e.stopImmediatePropagation(); canvas.dispatchEvent(new PointerEvent('pointercancel', { pointerId: e.pointerId, pointerType: 'touch', bubbles: true })); setTimeout(hideCard, 2600); } }, true);
  }

  // ======================= now =======================
  const nowEl = el('div', 'now off', '<button class="nh" type="button" aria-expanded="true"><span>Now</span><em>▾</em></button><div class="ls"></div>');
  const toasts = root.querySelector('.toasts'); root.insertBefore(nowEl, toasts || null);
  const head = nowEl.querySelector('.nh'), ls = nowEl.querySelector('.ls');
  const setFold = f => { nowEl.classList.toggle('fold', f); head.setAttribute('aria-expanded', String(!f)); };
  head.addEventListener('click', () => { const s = G.state.settings; s.nowFold = !s.nowFold; setFold(s.nowFold); render(last, true); G.saveNow?.(); });
  setFold(!!G.state.settings?.nowFold);
  // what's worth doing now: [score, line] candidates; the three that matter most are shown, in that order
  function lines() {
    const m = me(); if (!m?.scene) return []; const t = clock.time, h = clock.hour(), out = [], Le = L();
    const add = (score, o) => out.push({ score, ...o });
    // your plans: the one happening now, the one coming, later today
    const plans = G.state.plans.filter(pl => !pl.done && (pl.by === m.id || pl.with === m.id) && pl.until > t && pl.at < t + 18 * 60).sort((a, b) => a.at - b.at);
    for (const pl of plans.slice(0, 2)) { const o = G.people[pl.by === m.id ? pl.with : pl.by]; if (!o) continue; const dest = G.planDest?.(pl), there = !!dest?.scene && G.here() === dest.scene, where = dest?.place?.name || G.scene(dest?.scene || '')?.name || '', date = pl.tag === 'date';
      const what = `${cap(G.label(pl.what))} with ${o.short}`, live = t >= pl.at - 30;
      if (there && o.scene === G.here()) add(live ? 100 : 70, { k: 'plan' + pl.id, cls: date ? 'love' : '', t: `${o.short} is here${date ? ' ♥' : ''}`, s: `${cap(G.label(pl.what))} · ${live ? 'now' : soon(pl.at)}`, a: dist(o, m) > 30 ? 'Talk' : '', f: () => tapOn(o) });
      else if (there) add(live ? 95 : 65, { k: 'plan' + pl.id, cls: date ? 'love' : '', t: what, s: `You're here · ${live ? `${o.short} isn't yet` : soon(pl.at)}`, a: '' });
      else add(live ? 100 : pl.at - t < 100 ? 90 : 50, { k: 'plan' + pl.id, cls: date ? 'love' : '', t: what, s: `${where ? where + ' · ' : ''}${live ? 'now' : pl.at - t < 180 ? `${hh((pl.at % 1440) / 60)}, ${soon(pl.at)}` : G.when(pl.at)}`, a: dest?.scene ? 'Go' : '', f: () => dest?.scene && G.goTo(dest.scene, dest.place?.id) }); }
    // an invitation waiting for an answer
    const inv = (G.notes?.visible() || []).filter(n => n.invite?.state === 'open' && n.invite.at > t).sort((a, b) => a.invite.at - b.invite.at)[0];
    if (inv) { const p = G.people[inv.from]; add(80, { k: 'inv' + inv.id, cls: inv.mood === 'love' ? 'love' : '', t: p ? `${p.short} asks you` : 'An invitation', s: `${cap(G.label(inv.invite.what))}, ${G.when(inv.invite.at)}`, a: 'Answer', f: () => ui.openNote?.(inv) }); }
    // tonight's party
    const pp = G.places[G.partyPlace?.()]; if (pp && h >= 17 && h < 24 && G.here() !== pp.scene) { const pt = placeDoor(pp), mins = walkMins(pt);
      add(h >= 21 ? 62 : 40, { k: 'party', t: /party/i.test(pp.name) ? `Tonight: ${pp.name}` : `Tonight: the party at ${pp.name}`, s: `${h >= 22 ? 'It\'s started' : 'From 10pm'}${mins ? ` · ${mins} min on foot` : ''}`, a: 'Go', f: () => G.goTo(pp.scene, pp.id) }); }
    // someone you like: here (say hello), or where they are
    const fond = Object.values(G.people).filter(p => p !== m && p.scene && !p.extra && p.pose !== 'sleep' && met(p) && !plans.some(pl => pl.with === p.id || pl.by === p.id)).map(p => { const R = rel(p.id, m.id), M = rel(m.id, p.id); return { p, w: Math.max(R.f, M.f) + Math.max(R.r, M.r) * 1.3 + (R.dating || R.lovers ? 80 : 0) }; }).filter(x => x.w >= 40).sort((a, b) => b.w - a.w);
    const near = fond.find(x => x.p.scene === G.here() && dist(x.p, m) < 400 && dist(x.p, m) > 34 && !x.p.hold);
    if (near) { const p = near.p, R = rel(p.id, m.id); add(55, { k: 'near' + p.id, cls: R.r >= 25 || R.dating ? 'love' : '', t: `${p.short} is here`, s: G.relations?.standing ? cap(G.relations.standing(p)[0]) : '', a: 'Say hello', f: () => tapOn(p) }); }
    else if (fond[0] && fond[0].p.scene !== G.here()) { const p = fond[0].p, R = rel(p.id, m.id); add(28, { k: 'far' + p.id, cls: R.r >= 25 || R.dating ? 'love' : '', t: `${p.short}: ${G.whereIs(p)}`, s: G.relations?.standing ? cap(G.relations.standing(p)[0]) : '', a: 'Go', f: () => goToPerson(p) }); }
    // a gentle need
    if (!G.state.cheats?.needs) { const home = m.def.home?.scene, atHome = G.atHome?.(m), hd = home ? placeDoor({ scene: home }) : null, hm = !atHome ? walkMins(hd) : null;
      const late = h >= 23.5 || h < 4, tired = m.energy < 22;
      if (late || tired) add(tired && m.energy < 12 || (h >= 1 && h < 4) ? 85 : 45, { k: 'sleep', cls: 'need', t: late ? fill(Le.late || 'It\'s late', {}) : fill(Le.tired || 'You\'re tired', {}), s: atHome ? fill(Le.bedHere || 'Your bed is just here', {}) : hm ? fill(Le.bed || 'Bed is {mins} minutes away', { mins: hm }) : '', a: !atHome && home ? 'Home' : '', f: () => home && G.goTo(home) });
      const food = m.food ?? 75; if (food < 32) { const ate = S().ate[m.id], since = ate == null ? '' : (() => { const d = Math.floor(clock.time / 1440) - Math.floor(ate / 1440), ah = (ate % 1440) / 60; return d >= 2 ? 'days' : d === 1 ? 'yesterday' : ah < 11 ? 'breakfast' : ah < 16 ? 'lunch' : ah < 18.5 ? 'this afternoon' : 'dinner'; })();
        const spot = atHome ? null : nearestFood(), inHere = spot && spot.pl.scene === G.here() && !G.scene(G.here())?.outdoor, sub = atHome ? fill(Le.eatHome || 'The kitchen, or cook something', {}) : inHere ? `${spot.pl.name}, ${Le.rightHere || 'right here'}` : spot ? `${spot.pl.name} · ${spot.mins} min on foot` : '';
        add(food < 15 ? 84 : 44, { k: 'food', cls: 'need', t: since ? fill((Le.since || {})[since] || `You haven't eaten since ${since}`, {}) : fill(Le.hungry || 'You\'re hungry', {}), s: sub, a: spot && !inHere ? 'Go' : '', f: () => spot && !inHere && G.goTo(spot.pl.scene, spot.pl.id) }); }
      if ((m.fresh ?? 75) < 18 && !late) add(30, { k: 'fresh', cls: 'need', t: fill(Le.fresh || 'A bath would be lovely', {}), s: atHome ? fill(Le.freshHome || 'The bathroom is upstairs', {}) : hm ? fill(Le.home || 'Home is {mins} min away', { mins: hm }) : '', a: !atHome && home ? 'Home' : '', f: () => home && G.goTo(home) }); }
    if (G.hooks) { const x = { add, out, me: m }; G.hooks.emit('now', x); out.splice(0, out.length, ...x.out); } // LIVES: others add lines (sim/outings.js: someone you like is out with someone)
    return out.sort((a, b) => b.score - a.score).slice(0, 3);
  }
  function nearestFood() { const ids = L().eatAt || []; let best = null; const hr = clock.hour();
    for (const id of ids) { const pl = G.places[id]; if (!pl) continue; if (pl.open && !(hr >= pl.open[0] && hr < pl.open[1] || (pl.open[1] > 24 && hr < pl.open[1] - 24))) continue; const pt = placeDoor(pl); if (!pt) continue; const mins = pl.scene === G.here() && !G.scene(pl.scene)?.outdoor ? 0 : walkMins(pt); if (!best || mins < best.mins) best = { pl, mins }; } // one in the building you're in comes first
    return best; }
  // drawn only when something changes; lines keep their element (no flicker), new ones fade in, old ones fade out
  let last = [], els = new Map();
  function render(L0, force) { last = L0; nowEl.classList.toggle("urgent", L0.some(l => l.score >= 80)); // CALM SCREEN: a card that matters stays clear while you walk
    const sig = L0.map(l => [l.k, l.t, l.s, l.a, l.cls].join('|')).join('¶') + (nowEl.classList.contains('fold') ? 'F' : '');
    if (!force && sig === render.sig) return; render.sig = sig;
    head.querySelector('span').textContent = nowEl.classList.contains('fold') && L0.length ? `Now · ${L0.length}` : 'Now';
    const keep = new Set(L0.map(l => l.k));
    for (const [k, e] of els) if (!keep.has(k)) { els.delete(k); e.classList.add('gone'); setTimeout(() => e.remove(), 420); }
    L0.forEach((l, i) => { let e = els.get(l.k); if (!e) { e = el('div', 'nl'); e.tabIndex = 0; e.setAttribute('role', 'button'); els.set(l.k, e); e.addEventListener('click', () => e._l.f?.()); e.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ev.stopPropagation(); e._l.f?.(); } }); }
      e._l = l; e.className = 'nl' + (l.cls ? ' ' + l.cls : ''); const html = `<i></i><span><b>${esc(l.t)}</b>${l.s ? `<small>${esc(l.s)}</small>` : ''}</span>${l.a ? `<button type="button">${esc(l.a)}</button>` : ''}`; if (e._h !== html) { e.innerHTML = html; e._h = html; }
      const at = ls.children[i]; if (at !== e) ls.insertBefore(e, at || null); });
  }
  function hidden() { return ui.blocking() || (!!G.drama?.live?.() && !G.drama.live().quiet) || /* CALM SCREEN: a quiet scene over there leaves the card be */ !!G.momentView?.() || !!G.build?.active?.() || !!G.feel?.driving?.() || !!G.feel?.sailing?.() || root.classList.contains('prestart') || !me()?.scene; }
  let nowT = 0, foodWas = null, foodWho = null, whereT = 0;
  G.on('tick', dt => {
    const m = me(); if (!m) return;
    // when you last ate: food going up by a meal's worth
    const f = m.food ?? 75; if (foodWas != null && foodWho === m.id && f > foodWas + 6) S().ate[m.id] = clock.time; foodWas = f; foodWho = m.id;
    if ((whereT += dt) > 2) { whereT = 0; noteWhere(); }
  }, { name: 'ease' });
  // the card follows the screen, not the clock: it hides at once for a conversation or a panel, and comes back after
  setInterval(() => {
    const off = hidden(); nowEl.classList.toggle('off', off || !last.length);
    if (shown && (ui.blocking() || shown.scene !== G.here())) hideCard(); else if (shown) place();
    const nd = root.querySelector('.needs'); if (nd) { const top = nd.offsetTop + nd.offsetHeight + 8; if (nowEl._top !== top) { nowEl._top = top; nowEl.style.top = top + 'px'; } }
    // on a phone the notices share the top-right with the open card: they go below it instead of over its edge
    if (toasts) { const narrow = innerWidth <= 640, open = narrow && !nowEl.classList.contains('off') && !nowEl.classList.contains('fold'), tt = open ? (nowEl.offsetTop + nowEl.offsetHeight + 10) + 'px' : ''; if (toasts.style.top !== tt) toasts.style.top = tt; }
    if (off) return; if ((nowT += 1) % 2 && last.length) return; // every second or so
    try { render(lines()); } catch (e) { console.error('[now]', e); }
    nowEl.classList.toggle('off', !last.length);
  }, 500);
  // a conversation or a panel opening hides both cards that very moment (not on the next check)
  { const away = () => { if (!ui.blocking()) return; nowEl.classList.add('off'); hideCard(); }, mo = new MutationObserver(away), dlg = root.querySelector('.dlg'), layer = root.querySelector('.layer');
    if (dlg) mo.observe(dlg, { attributes: true, attributeFilter: ['class'] }); if (layer) mo.observe(layer, { childList: true }); }

  return { hitAt: (cx, cy) => canvas && hit(toWorld(cx, cy)), afford, shortOf, acceptInvite, hostOf, treatLine, goSheet, routeOnMap, ways, usual, keyOf, tapOn, placeOf, goToPerson, lines, who, showCard, hideCard };
}
