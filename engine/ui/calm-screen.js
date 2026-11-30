// CALM SCREEN: a quieter screen, quieter crowds, doing things from where you are, quick skips of time, and a phone in one hand.
// World-agnostic; joins the game through hooks (tick, overlay, back, blocking, leanIn, bubble, now) and a few marked lines in
// game.js (G.thingAt, G.actionsFor, G.goUse), ui.js (one text at the top at a time, the chip's routine news fading),
// sim/drama.js (the camera only for scenes that touch you) and core/input.js (the thumb stick, one tap for a double tap).
// - Breathing: while you walk, the needs card and the Now card fade to a whisper (a card that matters stays clearer) and come
//   back when you stop; the place's banner and the inner voice share one place at the top and take turns.
// - Crowded nights: a scene between other people only takes the camera when it touches you or the people closest to you
//   (a partner, someone you're sweet on, a close or best friend, tonight's date, someone whose summer you know); otherwise it
//   plays in place, with a soft "…" over them. Bubbles take turns when the room is full, and the longest are shortened.
// - From where you are: a soft glow on what the mouse is over; right-click (or hold a finger) on anything for what it offers;
//   a tap on a seat sits you in it, a tap on someone walks you over and talks (game.js).
// - Quick skips (the clock, or T): an hour, until tonight, until the party, until a plan, until morning (from your bed). Time
//   runs fast under a soft veil, needs tick as they would, and it stops early for a note, someone you like walking in, a
//   plan coming due, the telephone or a knock, or a scene that touches you.
// - A phone: 44px targets, panels as bottom sheets, swipe down or right to close a panel or the talk box, a thumb stick that
//   appears where you touch and drag (two fingers look around), one action for a double tap.
import { esc, el, fill, clamp, TS } from '../core/util.js';
import { drawMark, personDepth } from '../render/hover.js'; // HOVER

export const CALM_CSS = `
/* breathing: the cards fade to a whisper while you walk */
.ui .needs{transition:opacity .7s ease,box-shadow .8s}
.ui.walking .needs:not(:hover):not(:focus-visible){opacity:.2}.ui.walking .needs:has(.nnote):not(:hover){opacity:.55}
.ui.walking .now:not(.off):not(:hover):not(:focus-within){opacity:.22}.ui.walking .now.urgent:not(.off):not(:hover){opacity:.55}
.ui.walking .newchip{opacity:.6;transition:opacity .7s}
.ui.skipping .now{opacity:0!important;pointer-events:none!important}
.ui:has(.cs-sheet) .banner,.ui:has(.cs-sheet) .inner,.ui.skipping .inner,.ui.skipping .hint,.ui.skipping .bld-go,.ui.skipping .vn-chip{opacity:0;pointer-events:none!important}
/* one text at the top: the banner sits where the inner voice speaks (they take turns) */
.banner{top:calc(58px + env(safe-area-inset-top,0px));font-size:24px;padding:4px 26px 6px;background:radial-gradient(ellipse at 50% 55%,rgba(40,20,14,.3),rgba(40,20,14,0) 72%)}
.banner small{font-size:16px}
@media (max-width:1100px){.banner{top:auto;bottom:calc(64px + env(safe-area-inset-bottom,0px));font-size:21px}.ui:has(.vn-chip:not(.off)) .banner{bottom:calc(112px + env(safe-area-inset-bottom,0px))}}
@media (max-width:640px){.banner{font-size:19px}.banner small{font-size:15px}.ui:has(.vn-chip:not(.off)) .banner{bottom:calc(200px + env(safe-area-inset-bottom,0px))}} /* SENSE: clear of the corner card, which sits higher on a phone */
/* the clock: tap it to let time pass */
.clock{cursor:pointer;transition:border-color .25s,box-shadow .25s}.clock:hover,.clock:focus-visible{border-color:var(--gold);outline:none;box-shadow:0 4px 18px rgba(201,160,90,.26)}
.clock::after{content:'';display:inline-block;width:11px;height:11px;margin-left:7px;vertical-align:-1px;opacity:.55;background:no-repeat center/contain url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12'%3E%3Cg fill='none' stroke='%234a3434' stroke-width='1.1' stroke-linecap='round'%3E%3Cpath d='M2.5 1.2h7M2.5 10.8h7M3.2 1.4c0 2.6 2.8 3 2.8 4.6S3.2 8 3.2 10.6M8.8 1.4C8.8 4 6 4.4 6 6s2.8 2 2.8 4.6'/%3E%3C/g%3E%3C/svg%3E")}
/* a sheet: what you can do here, and letting time pass */
.cs-sheet{position:absolute;z-index:6;width:min(300px,calc(100vw - 24px));background:linear-gradient(180deg,rgba(255,251,244,.98),rgba(250,242,230,.98));border:1px solid var(--line2);border-radius:18px;box-shadow:var(--shadow);padding:10px 8px 8px;font:15px var(--f-body);color:var(--ink);animation:cs-in .22s ease-out}
.cs-sheet h4{margin:0 6px 2px;font:600 16px var(--f-display);display:flex;align-items:center;gap:8px}.cs-sheet h4 canvas{width:30px;height:30px;border-radius:50%;border:1px solid var(--gold);flex:0 0 auto}
.cs-sheet .cs-sub{margin:0 6px 6px;color:var(--ink2);font-style:italic;font-size:14px;line-height:1.25}
.cs-sheet button.cs-it{all:unset;box-sizing:border-box;display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;padding:8px 10px 8px 22px;border-radius:11px;cursor:pointer;position:relative;font:500 16px/1.25 var(--f-body)}
.cs-sheet button.cs-it::before{content:'';position:absolute;left:9px;top:50%;width:5px;height:5px;margin-top:-2.5px;border-radius:50%;background:var(--gold);opacity:.45}
.cs-sheet button.cs-it:hover,.cs-sheet button.cs-it:focus-visible{background:rgba(201,160,90,.14)}.cs-sheet button.cs-it:hover::before,.cs-sheet button.cs-it:focus-visible::before{opacity:1}
.cs-sheet button.cs-it small{color:var(--ink2);font-style:italic;font-size:14px;white-space:nowrap}.cs-sheet button.cs-it[disabled]{opacity:.45;cursor:default}
.cs-sheet button.cs-it.first{font-weight:600}.cs-sheet .cs-x{all:unset;position:absolute;right:10px;top:8px;cursor:pointer;color:var(--ink2);font:18px var(--f-display);padding:2px 8px;border-radius:8px}
.cs-skip{left:50%;top:calc(46px + env(safe-area-inset-top,0px));transform:translateX(-50%);animation:cs-down .22s ease-out}
@keyframes cs-in{from{opacity:0;transform:scale(.97)}}@keyframes cs-down{from{opacity:0;margin-top:-6px}}@keyframes cs-up{from{transform:translateY(40px);opacity:.4}}
/* the veil while time runs fast */
.cs-veil{position:absolute;inset:0;z-index:0;display:flex;align-items:center;justify-content:center;background:radial-gradient(ellipse at 50% 45%,rgba(30,18,22,.42),rgba(16,9,12,.7));opacity:0;transition:opacity .7s ease;pointer-events:none}
.cs-veil.on{opacity:1;pointer-events:auto}
.cs-veil .cs-vc{text-align:center;color:#fbf2e4;text-shadow:0 2px 18px rgba(20,8,6,.6);display:flex;flex-direction:column;align-items:center;gap:6px}
.cs-veil b{font:italic 600 44px var(--f-display);letter-spacing:.01em}.cs-veil small{font:italic 18px var(--f-body);opacity:.9}
.cs-veil i{display:block;width:180px;height:2px;border-radius:1px;background:rgba(255,240,220,.22);overflow:hidden;margin:6px 0 10px}.cs-veil i u{display:block;height:100%;width:0;background:linear-gradient(90deg,#e8c98a,#fff3dc)}
.cs-veil button{font:600 14px var(--f-display);color:#fbf2e4;background:rgba(255,248,236,.12);border:1px solid rgba(255,236,206,.35);border-radius:999px;padding:8px 22px;cursor:pointer;min-height:40px}.cs-veil button:hover,.cs-veil button:focus-visible{background:rgba(255,248,236,.22);outline:none}
/* the thumb stick: only while a finger steers */
.cs-stick{position:absolute;left:0;top:0;width:104px;height:104px;margin:-52px 0 0 -52px;border-radius:50%;background:radial-gradient(circle,rgba(255,250,242,.16),rgba(255,250,242,.06) 70%);border:1.5px solid rgba(255,246,232,.5);box-shadow:0 4px 18px rgba(30,14,10,.18);pointer-events:none!important;opacity:0;transition:opacity .25s;z-index:1}
.cs-stick.on{opacity:1}.cs-stick u{position:absolute;left:50%;top:50%;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;background:radial-gradient(circle at 40% 35%,rgba(255,252,246,.95),rgba(240,226,204,.85));box-shadow:0 3px 10px rgba(30,14,10,.25)}
/* a phone: targets for a thumb, panels as sheets from the bottom */
@media (pointer:coarse) and (max-width:460px){.ui .btns .btn[data-a=full]{display:none}} /* REACH: room for the Phone; full screen stays in the Menu (and iPhones don't do it anyway) */
@media (pointer:coarse){
  .ui .btns .btn[data-a]{min-height:40px;min-width:40px}.ui .btns .btn::after{content:'';position:absolute;left:0;right:0;top:-4px;bottom:-4px}
  .ui .me{min-height:40px}.ui .clock{min-height:30px;display:flex;align-items:center}
  .ui .btn{min-height:44px}.ui .chip{min-height:40px;padding:8px 14px}.ui .row{min-height:46px}
  .dlg .choices button{min-height:44px;padding:10px 10px 10px 24px;display:flex;align-items:center}.dlg .choices button::before{left:9px}.dlg .more{padding:10px 14px}
  .dlg .txt{max-height:calc(100dvh - 150px - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px));overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none} /* a long list of choices scrolls inside the box, which never runs off the top */
  .now .nl{min-height:44px}.now .nl button{min-height:34px;padding:6px 14px}.now .nh{min-height:30px}
  .newchip{min-height:34px;padding:6px 14px 6px 11px}.hint{min-height:42px;padding:10px 20px}
  .cs-sheet button.cs-it{min-height:46px;padding:11px 12px 11px 24px}.gosheet .ways .chip{min-height:40px}
  .notes .msg,.notes .contact{min-height:48px}
}
@media (pointer:coarse) and (max-width:400px){.ui .me>span{display:none}.ui .me{padding-right:3px}}
@media (max-width:640px){
  .layer .panel{left:0;right:0;top:auto;bottom:0;transform:none;width:100%!important;max-height:calc(90vh - env(safe-area-inset-top,0px));border-radius:22px 22px 0 0;padding:14px 16px calc(18px + env(safe-area-inset-bottom,0px));animation:cs-up .3s cubic-bezier(.2,.8,.3,1);border-bottom:0}
  .layer .panel::before{content:'';display:block;width:40px;height:4px;border-radius:2px;background:rgba(74,52,52,.2);margin:-4px auto 10px}
  .cs-sheet{left:0!important;right:0;top:auto!important;bottom:0!important;width:100%;transform:none!important;border-radius:22px 22px 0 0;padding:10px 10px calc(12px + env(safe-area-inset-bottom,0px));animation:cs-up .28s cubic-bezier(.2,.8,.3,1);border-bottom:0}
  .cs-sheet::before{content:'';display:block;width:40px;height:4px;border-radius:2px;background:rgba(74,52,52,.2);margin:-2px auto 8px}
  .cs-veil b{font-size:36px}
}
.bld-go.off button,.ui:has(.dlg:not(.off)) .bld-go button{pointer-events:none!important}.ui:has(.dlg:not(.off)) .bld-go{opacity:0} /* an invisible button never catches a tap meant for the talk box */
.cs-swiping{transition:none!important}.cs-back{transition:translate .25s ease!important}
@media (prefers-reduced-motion:reduce){.cs-sheet,.layer .panel{animation:none}}
`;

export function makeCalmScreen(G, ui, root) {
  { const st = document.createElement('style'); st.textContent = CALM_CSS; document.head.appendChild(st); }
  const me = () => G.me(), clock = G.clock, canvas = G.view?.canvas, input = G.input, W = G.world;
  const rel = (a, b) => G.social.rel(a, b), cap = t => (t ? t.charAt(0).toUpperCase() + t.slice(1) : t), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const narrow = () => innerWidth <= 640, coarse = () => matchMedia('(pointer:coarse)').matches;
  const hh = h => { h = ((h % 24) + 24) % 24; const H = Math.floor(h), m = Math.round((h - H) * 60); return `${((H + 11) % 12) + 1}${m ? ':' + String(m).padStart(2, '0') : ''}${H < 12 ? 'am' : 'pm'}`; };
  const at = t => hh((t % 1440) / 60);
  const toWorld = (cx, cy) => { const b = canvas.getBoundingClientRect(), v = G.view, k = Math.min(b.width / v.VW, b.height / v.VH), w = v.VW * k, h = v.VH * k; return v.toWorld((cx - b.left - (b.width - w) / 2) / w, (cy - b.top - (b.height - h) / 2) / h); };
  const fondness = p => { const m = me(), R = rel(p.id, m.id), M = rel(m.id, p.id); return (R.met || M.met || p.def.core) ? Math.max(R.f, M.f) + Math.max(R.r, M.r) * 1.3 + (R.dating || R.lovers ? 80 : 0) : 0; };

  // ======================= breathing =======================
  let walkT = 0, stillT = 0, walking = false, lastI = performance.now();
  setInterval(() => { const m = me(), t = performance.now(), dt = (t - lastI) / 1000; lastI = t;
    const mv = !!m && !G.paused && !run && (m.moving || !!m.path?.length) && !ui.blocking();
    if (mv) { walkT += dt; stillT = 0; } else { stillT += dt; walkT = 0; }
    const w = walking ? stillT < .9 : walkT > .45; if (w !== walking) { walking = w; root.classList.toggle('walking', w); }
    if (pend && (m?.sitting || ['sit', 'lie'].includes(m?.pose))) { const o = pend.opt; pend = null; setTimeout(() => start(o), 350); } else if (pend && t > pend.until) pend = null;
    if (run && (G.paused || !m)) stop('');
  }, 200);
  setInterval(() => ui.badge?.(), 4000); // the chip lets routine news go (ui.js)
  // where the top bar ends, in world units below the top of the view (bubbles stay under it: game.js `speech`)
  setInterval(() => { const bar = root.querySelector('.bar'), v = G.view; if (!bar || !canvas || !v?.cam) return; const b = bar.getBoundingClientRect(), c = canvas.getBoundingClientRect(); if (!c.height) return;
    const wy = toWorld(c.left + c.width / 2, Math.max(c.top, b.bottom + 6)).y; if (isFinite(wy)) G.hudTop = Math.max(0, wy - v.cam.y); }, 600);

  // ======================= crowded nights =======================
  // who is close enough that a scene with them is yours to watch
  function close(p) { const m = me(); if (!p || !m || p === m) return false; const R = rel(p.id, m.id), M = rel(m.id, p.id);
    if (R.dating || R.lovers || R.engaged || M.dating || M.lovers || Math.max(R.r, M.r) >= 40 || Math.max(R.f, M.f) >= 60) return true;
    if ((G.friends?.stage?.(p) || 0) >= 3) return true;
    if (G.state.plans?.some(pl => !pl.done && pl.tag === 'date' && ((pl.by === m.id && pl.with === p.id) || (pl.with === m.id && pl.by === p.id)) && Math.abs(pl.at - clock.time) < 12 * 60)) return true;
    const A = G.state.arcs?.a?.[p.id]; return !!(A?.told?.[m.id]); }
  G.on('leanIn', (v, live) => (live.cast || []).some(close) ? v : false, { name: 'calm:lean' });
  // a soft "…" over a scene playing out in place (or at the edge of the screen when it's out of view)
  G.on('overlay', (ctx, time, sc) => { const L = G.drama?.live?.(); if (!L?.quiet || ui.blocking() || G.momentView?.()) return; const m = me(); if (!m || !L.cast?.length || L.cast[0].scene !== sc.id) return;
    const live = L.cast.filter(p => !p.gone), x = live.reduce((s, p) => s + p.x, 0) / Math.max(1, live.length), y = Math.min(...live.map(p => p.y)) - 52; if (!isFinite(x) || Math.hypot(m.x - x, m.y - y) < 70) return;
    const v = G.view, z = v.zoom || 1, x0 = v.cam.x, y0 = v.cam.y, x1 = x0 + v.VW / z, y1 = y0 + v.VH / z, cx = clamp(x, x0 + 14, x1 - 14), cy = clamp(y, y0 + 22, y1 - 34), off = cx !== x || cy !== y;
    ctx.save(); ctx.globalAlpha = .55 + Math.sin(time / 520) * .18; ctx.fillStyle = 'rgba(251,245,236,.9)'; ctx.beginPath(); ctx.roundRect(cx - 9, cy - 4.5, 18, 9, 4.5); ctx.fill();
    ctx.fillStyle = '#6a4a46'; for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.arc(cx + i * 4, cy, .95 + (Math.floor(time / 380) % 3 === i + 1 ? .45 : 0), 0, 7); ctx.fill(); }
    if (off) { const a = Math.atan2(y - cy, x - cx); ctx.translate(cx + Math.cos(a) * 12, cy + Math.sin(a) * 12); ctx.rotate(a); ctx.fillStyle = 'rgba(251,245,236,.85)'; ctx.beginPath(); ctx.moveTo(3, 0); ctx.lineTo(-2, -2.6); ctx.lineTo(-2, 2.6); ctx.fill(); }
    ctx.restore(); }, { priority: 2, name: 'calm:cue' });
  // bubbles take turns: in a full room a new line waits for one to finish (small talk far off is let go); what matters (a
  // scene, someone talking to you) never waits behind small talk; the longest lines are shortened
  const shorten = (t, max) => { if (t.length <= max) return t; const cut = t.slice(0, max), s = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
    return s > max * .45 ? cut.slice(0, s + 1) : cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:—–-]$/, '') + '…'; };
  G.on('bubble', (b, list) => { const m = me(); if (!m || !b?.p) return; b.text = shorten(String(b.text), b.small ? 110 : 160);
    const now = performance.now(), dur = x => x.dur ?? Math.min(5.5, 2 + x.text.length * .045), end = x => x.t + dur(x) * 1000;
    const mine = list.filter(x => x.p === b.p && end(x) > now); if (mine.length) b.t = Math.max(b.t, Math.max(...mine.map(end)) + 120); // one person, one line at a time
    const crowd = G.peopleHere().length, room = narrow() ? (crowd > 8 ? 2 : 3) : (crowd > 10 ? 3 : 4);
    const on = list.filter(x => x.p.scene === m.scene && end(x) > b.t && x.t <= b.t + 50 && dist(x.p, m) < 320);
    if (on.length < room) return b;
    if (b.small) { if (dist(b.p, m) > 150) return false; b.t = Math.min(...on.map(end)) + 150; return b; }
    const sm = on.filter(x => x.small).sort((a, c) => a.t - c.t)[0]; if (sm) { sm.dur = Math.max(.01, (now - sm.t) / 1000 - .01); sm.next = null; return b; } // small talk makes way
    b.t = Math.max(b.t, Math.min(...on.map(end)) + 120); return b; }, { name: 'calm:bubbles' });

  // ======================= from where you are =======================
  let hov = null, hovRaf = 0; const fingers = new Map(); // (fingers on the glass: two of them look around, below)
  if (canvas) canvas.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || hovRaf) return; hovRaf = requestAnimationFrame(() => { hovRaf = 0;
    hov = ui.blocking() || run || G.momentView?.() || G.build?.active?.() ? null : G.thingAt?.(toWorld(e.clientX, e.clientY)) || null; }); });
  canvas?.addEventListener('pointerleave', () => { hov = null; });
  // HOVER: a thin warm line around the thing's own shape (render/hover.js); the thing a list is open for keeps it, so a
  // finger held on something (a phone has no hover) sees what the list is about. What stands in front of it is passed along,
  // so the line goes faint behind a nearer plant or person instead of drawing over them.
  let hovOn = null, hovT0 = 0;
  G.on('overlay', (ctx, time, sc) => { const pin = menu?.thing, o = pin || hov, m = me(); if (!o || !m || m.scene !== sc.id || (!pin && ui.blocking()) || G.momentView?.()) return; if (o.isPerson && o.p.scene !== sc.id) { hov = null; return; }
    const key = o.isPerson ? o.p : o.obj || o.door || o; if (key !== hovOn) { hovOn = key; hovT0 = time; } const a = Math.min(1, (time - hovT0) / 160) * (pin ? 1 : .86 + Math.sin(time / 700) * .08);
    ctx.save();
    if (o.isPerson) { const p = o.p, lie = p.pose === 'lie' || p.pose === 'sleep', rx = lie ? 11 : 8.5, ry = lie ? 4.6 : 3.1, cy = p.y + (lie ? 4 : .5); ctx.globalAlpha = a * .5; ctx.strokeStyle = 'rgba(46,24,16,.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(p.x, cy, rx, ry, 0, 0, 7); ctx.stroke(); ctx.globalAlpha = a; ctx.strokeStyle = 'rgba(255,236,196,.95)'; ctx.lineWidth = .8; ctx.stroke(); }
    else { const b = o.obj, z = b ? (o.decor ? -Infinity : b.z ?? b.y) : Infinity, front = [];
      if (b) { for (const q of sc.objects) if (q !== b && !q.hidden && !q.flat && q._sp && (q.z ?? q.y) > z) front.push({ sp: q._sp, x: q.x, y: q.y });
        for (const p of G.peopleHere()) if (personDepth(p) > z) front.push({ p }); }
      drawMark(ctx, o, a, front); }
    ctx.restore(); }, { priority: 3, name: 'calm:hover' });

  // the list of what something offers: right-click, or hold a finger on it
  let menu = null;
  function closeMenu() { if (!menu) return; menu.el.remove(); if (menu.card) G.ease?.hideCard?.(); menu = null; }
  function sheet(cls, title, sub, items, pos, o = {}) {
    const d = el('div', 'cs-sheet ' + cls, `<button class="cs-x" type="button" aria-label="Close">×</button><h4>${o.pic ? '<canvas width="60" height="60"></canvas>' : ''}<span>${esc(title)}</span></h4>${sub ? `<p class="cs-sub">${esc(sub)}</p>` : ''}<div class="cs-ls"></div>`);
    const ls = d.querySelector('.cs-ls'); items.forEach((it, i) => { const b = el('button', 'cs-it' + (i === 0 && !it.off ? ' first' : ''), `<span>${esc(it.t)}</span>${it.s ? `<small>${esc(it.s)}</small>` : ''}`); b.type = 'button'; if (it.off) b.disabled = true; b.addEventListener('click', () => { if (it.off) return; o.onPick?.(); it.f(); }); ls.appendChild(b); });
    d.querySelector('.cs-x').addEventListener('click', () => o.onClose?.());
    if (o.pic) { const pc = G.portrait?.(o.pic, 'smile', 1), c = d.querySelector('canvas'); if (pc && c) c.getContext('2d').drawImage(pc, pc.width * .2, pc.height * .08, pc.width * .6, pc.width * .6, 0, 0, 60, 60); else c?.remove(); }
    root.appendChild(d);
    if (pos && !narrow()) { const r = d.getBoundingClientRect(); d.style.left = Math.round(clamp(pos[0] + 10, 12, innerWidth - r.width - 12)) + 'px'; d.style.top = Math.round(clamp(pos[1] - 16, 56, innerHeight - r.height - 12)) + 'px'; }
    (d.querySelector('.cs-it:not([disabled])') || d.querySelector('.cs-x')).focus({ preventScroll: true }); return d; }
  function openMenu(cx, cy, touch) {
    if (!canvas || ui.blocking() || run || G.build?.active?.() || G.momentView?.() || !me()?.scene) return false; closeMenu(); closeSkip(); G.ease?.hideCard?.(); // (the list says who they are)
    const pt = toWorld(cx, cy), m = me(), o = G.thingAt?.(pt, touch); let title, sub = '', items = [], pic = null;
    if (o?.isPerson) { const p = o.p, w = G.ease?.who?.(p), known = !!(rel(m.id, p.id).met || rel(p.id, m.id).met); title = w?.name || p.name; sub = [w?.lab && w.lab !== 'not met yet' ? cap(w.lab) : '', w?.doing || ''].filter(Boolean).join(' · ');
      pic = p.core || known ? p : null;
      items.push({ t: known || p.def.core ? `Talk to ${p.short}` : 'Say hello', f: () => G.goUse(o) });
      if (known && G.relations?.open) items.push({ t: `${p.short}'s page`, f: () => G.relations.open('all', p.id) });
      if (known && ui.openContact) items.push({ t: `Write to ${p.short}`, f: () => ui.openContact(p) }); }
    else if (o) { const A = G.actionsFor?.(o); if (!A || !A.items.length) return false; title = A.title; sub = A.sub && A.sub.length < 120 ? A.sub : '';
      items = A.items.map(it => ({ t: it.t.replace(/…$/, ''), f: () => G.goUse(o, it.f) })); }
    else { const e = exitAt(pt); title = e ? e.name : 'Here';
      items = e ? [{ t: e.label, f: () => input.emit('tap', { x: e.x, y: e.y }) }] : [{ t: 'Walk here', f: () => input.emit('tap', pt) }, { t: 'Let time pass…', f: () => skips() }, ...(G.tidy?.here?.(pt) || []), ...(G.inviteUI?.floor?.() || [])]; } // TIDY: a messy room offers Tidy the room…, Make the bed
    const d = sheet('cs-menu', title, sub, items, [cx, cy], { pic, onPick: closeMenu, onClose: closeMenu });
    menu = { el: d, card: false, thing: o || null }; return true; }
  // a way out of a room (stairs, the front door) under the pointer: what it leads to
  function exitAt(pt) { const m = me(), E = G.edges?.[m.scene] || [], tx = Math.floor(pt.x / TS), ty = Math.floor(pt.y / TS);
    const e = E.find(e => Math.abs(e.tile[0] - tx) <= 0 && Math.abs(e.tile[1] - ty) <= 1); if (!e) return null; const to = G.scene(e.to);
    return { x: (e.tile[0] + .5) * TS, y: (e.tile[1] + .5) * TS, name: to?.name || 'Out', label: to?.outdoor ? 'Go out this way' : `Through to ${to?.name || 'the next room'}` }; }
  if (canvas) {
    canvas.addEventListener('contextmenu', e => { e.preventDefault(); if (e.pointerType === 'touch' || (e.sourceCapabilities?.firesTouchEvents)) return; openMenu(e.clientX, e.clientY, false); });
    // a finger held still: what it offers (and who it is), the tap that ends the hold let go
    let press = null;
    canvas.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') return; clearTimeout(press?.t); if (press) { press = null; return; } // a second finger: no hold
      const x0 = e.clientX, y0 = e.clientY, id = e.pointerId;
      press = { id, x0, y0, held: false, t: setTimeout(() => { if (!press || press.id !== id) return; if (!openMenu(x0, y0, true)) { press = null; return; } press.held = true;
        canvas.dispatchEvent(new PointerEvent('pointercancel', { pointerId: id, pointerType: 'touch', bubbles: true })); try { navigator.vibrate?.(8); } catch (err) { } }, 480) }; });
    canvas.addEventListener('pointermove', e => { if (press && e.pointerId === press.id && !press.held && Math.hypot(e.clientX - press.x0, e.clientY - press.y0) > 9) { clearTimeout(press.t); press = null; } });
    const lift = e => { if (!press || e.pointerId !== press.id) return; clearTimeout(press.t); const held = press.held; press = null; if (held && e.type === 'pointerup') { fingers.delete(e.pointerId); e.stopImmediatePropagation(); } };
    canvas.addEventListener('pointerup', lift, true); canvas.addEventListener('pointercancel', e => { if (e.isTrusted) lift(e); }, true);
  }
  // a press outside a sheet closes it (and does nothing else)
  document.addEventListener('pointerdown', e => { const open = menu?.el || skipEl; if (!open || open.contains(e.target)) return;
    if (skipEl && root.querySelector('.clock')?.contains(e.target)) return;
    closeMenu(); closeSkip(); if (e.target === canvas) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  input?.on('move', () => { closeMenu(); pend = null; if (run) stop(''); });
  G.on('back', () => { if (menu) { closeMenu(); return true; } if (skipEl) { closeSkip(); return true; } if (run) { stop(''); return true; } return false; }, { priority: 60, name: 'calm:sheets' });
  G.on('blocking', () => !!menu || !!skipEl, { name: 'calm:sheets' });

  // ======================= quick skips =======================
  let skipEl = null, run = null, pend = null;
  function closeSkip() { if (!skipEl) return; skipEl.remove(); skipEl = null; }
  const myPlans = () => { const m = me(); return (G.state.plans || []).filter(pl => !pl.done && !pl.happened && (pl.by === m.id || pl.with === m.id) && pl.until > clock.time); };
  function tripMins(scene, place) { if (!scene || scene === G.here()) return 0; const sc = G.scene(scene); let pt = null;
    if (sc?.outdoor) { const s = place?.spots?.find(s => Array.isArray(s)); if (s) pt = { x: s[0], y: s[1] }; }
    else { const d = G.outdoor.doors.find(d => d.to === scene) || G.outdoor.doors.find(d => G.scene(d.to)?.home?.links && Object.values(G.scene(d.to).home.links).some(l => l.to === scene)); if (d) pt = { x: d.x, y: d.y }; }
    return pt ? G.tripsTo(pt)[0].mins : 10; }
  function tonight() { const h = clock.hour();
    const L = G.nights?.upcoming?.(0)?.find(u => !u.n.day && h < (u.e.from ?? 19)); if (L) return { name: L.n.name, from: L.e.from ?? 19, place: L.e.place };
    const sp = (W.events?.special || []).find(s => s.dayOfSeason === clock.dayOfSeason() && (!s.season || s.season === clock.season())); if (sp && h < (sp.from || 19)) return { name: sp.name, from: sp.from || 19, place: sp.place };
    const pid = W.events?.parties?.[clock.weekday()], pl = pid && G.places[pid]; return pl && h < 22 ? { name: /party/i.test(pl.name) ? pl.name : `the party at ${pl.name}`, from: 22, place: pid } : null; }
  // where you are: somewhere you can wait (home, or seated), or not yet
  const seated = m => m.sitting || ['sit', 'lie'].includes(m.pose);
  const waitable = () => { const m = me(); return !!m && (G.atHome?.(m) || seated(m)); };
  function seatNear() { const m = me(), taken = o => G.peopleHere().some(p => p !== m && Math.hypot(p.x - o.x, p.y - o.y) < 12);
    return (G.thingsHere?.() || []).filter(o => !o.isPerson && !o.door && !o.secret && (o.use === 'sit' || o.use === 'lie') && o.t !== 'bed' && !taken(o)).map(o => ({ o, d: dist(o, m) })).filter(x => x.d < 22 * TS).sort((a, b) => a.d - b.d)[0]?.o || null; }
  function options() { const m = me(), t = clock.time, h = clock.hour(), day = clock.day(), out = [];
    out.push({ k: 'hour', t: 'An hour', s: at(t + 60), to: t + 60 });
    if (h < 18.75) { const to = clock.at(day, 19.5); out.push({ k: 'tonight', t: 'Until tonight', s: at(to), to }); }
    const n = tonight(); if (n) { const pl = G.places[n.place], to = clock.at(day, n.from) - tripMins(pl?.scene, pl) - 10; if (to - t > 25) out.push({ k: 'party', t: `Until ${n.name.replace(/^The /, 'the ')}`, s: at(to), to, why: `${cap(n.name)} is about to start.` }); }
    const pl = myPlans().filter(p => p.at - t > 55 && p.at - t < 16 * 60).sort((a, b) => a.at - b.at)[0];
    if (pl) { const o = G.people[pl.by === m.id ? pl.with : pl.by], dest = G.planDest?.(pl), to = pl.at - 25 - tripMins(dest?.scene, dest?.place); if (o && to - t > 25) out.push({ k: 'plan', t: `Until ${G.label(pl.what)} with ${o.short}`, s: at(to), to, why: `${cap(G.label(pl.what))} with ${o.short} soon.` }); }
    const late = h >= 20 || h < 5 || m.energy < 25;
    if (late && G.atHome?.(m)) out.push({ k: 'morning', t: 'Until morning', s: 'to bed', to: null });
    else if (late && m.def.home?.scene) out.push({ k: 'home', t: 'Home to bed', s: '', to: null });
    return out.sort((a, b) => (a.to ?? 1e12) - (b.to ?? 1e12)); }
  function skips() {
    if (skipEl) return closeSkip(); const m = me(); if (!m?.scene || ui.blocking() || run || G.journey?.() || G.feel?.driving?.() || G.feel?.sailing?.()) return; closeMenu();
    const can = waitable(), seat = can ? null : seatNear(), opts = options();
    const sub = can ? (G.atHome?.(m) ? 'At home.' : 'Settled where you are.') : seat ? 'You find a seat first.' : 'Nowhere to sit here. Somewhere you can settle: home, a seat.';
    const items = opts.map(o => ({ t: o.t, s: o.s, off: !can && !seat && !['home'].includes(o.k) && o.k !== 'morning', f: () => { closeSkip(); choose(o, seat); } }));
    skipEl = sheet('cs-skip', 'Let time pass', `${clock.weekdayName()} ${clock.clockStr()}. ${sub}`, items, null, { onClose: closeSkip });
  }
  function choose(o, seat) { const m = me();
    if (o.k === 'home') return G.goHomeAsk?.();
    if (o.k === 'morning') { const bed = (G.thingsHere?.() || []).filter(x => x.use === 'bed').sort((a, b) => dist(a, m) - dist(b, m))[0]; if (bed && dist(bed, m) < 30 * TS) return G.goUse(bed, () => G.sleepTillMorning()); return G.sleepTillMorning(); }
    if (waitable()) return start(o);
    if (seat) { pend = { opt: o, until: performance.now() + 25000 }; G.goUse({ ...seat, direct: true }); } }
  // the veil: time running fast, the clock, a thin line for how far, and Stop
  const veil = el('div', 'cs-veil', '<div class="cs-vc"><b></b><small></small><i><u></u></i><button type="button">Stop</button></div>'); root.prepend(veil);
  veil.querySelector('button').addEventListener('click', () => stop(''));
  const homeOf = p => { const h = G.scene(p?.def?.home?.scene)?.home; return h ? h.building || h : null; }; // (someone you live with coming home is no news, unless you love them)
  const fondHere = () => G.peopleHere().filter(p => p !== me() && !p.extra && p.pose !== 'sleep' && fondness(p) >= 40);
  const dueSoon = () => myPlans().filter(pl => pl.at - clock.time <= 40).map(pl => pl.id);
  function start(o) { const m = me(); if (!m || run || ui.blocking() || !o || o.to == null || o.to <= clock.time) return false;
    m.path = null; last = null; if (G.paused) ui.togglePause?.(false); G.ease?.hideCard?.();
    const n0 = ui.notices?.()[0] || null; run = { o, from: clock.time, to: o.to, unread: G.notes?.unread?.() || 0, top: n0, fond: new Set(fondHere().map(p => p.id)), due: new Set(dueSoon()), i: 0, shown: -1 };
    root.classList.add('skipping'); veil.classList.add('on'); veil.querySelector('small').textContent = `until ${at(o.to)} · ${clock.weekdayName()}`; paint(); veil.querySelector('button').focus({ preventScroll: true }); return true; }
  function paint() { if (!run) return; const mm = Math.floor(clock.time); if (mm === run.shown) return; run.shown = mm; veil.querySelector('b').textContent = clock.clockStr(); veil.querySelector('u').style.width = Math.round(clamp((clock.time - run.from) / Math.max(1, run.to - run.from), 0, 1) * 100) + '%'; }
  let last = null; // why the last skip stopped (tests)
  function stop(why) { if (!run) return; run = null; last ||= { k: 'stopped', s: why, at: clock.time, by: (new Error().stack || '').split('\n')[2]?.trim() }; root.classList.remove('skipping'); veil.classList.remove('on'); if (why) setTimeout(() => ui.inner(why), 500); }
  function finish() { const o = run.o; run = null; ui.fade(() => { G.skip(0); veil.classList.remove('on'); root.classList.remove('skipping'); }, () => ui.toast(clock.clockStr(), o.k === 'party' ? o.why : '', { pri: o.k === 'party' || o.k === 'plan' ? 1 : 0 }), 450); }
  // what stops it early: a dialog (the telephone, a knock, a scene asking you), a moment, a scene near you that touches you,
  // a note, news about people or plans, someone you like walking in, a plan coming due
  function why() { const m = me();
    if (ui.blocking()) return { s: '', k: 'dialog' }; if (G.momentView?.()) return { s: '', k: 'moment' }; const L = G.drama?.live?.(); if (L && !L.quiet && L.leaned) return { s: '', k: 'scene' };
    if ((G.notes?.unread?.() || 0) > run.unread) return { s: '', k: 'note' }; // the note's own notice says so
    const log = ui.notices?.() || []; for (const n of log) { if (n === run.top) break; if (n.pri >= 2) return { s: '', k: 'news: ' + n.t }; }
    const f = fondHere().find(p => !run.fond.has(p.id) && !(homeOf(p) && homeOf(p) === homeOf(m) && fondness(p) < 80)); if (f) return { s: `${f.short} is here.`, k: 'arrived' };
    const d = dueSoon().find(id => !run.due.has(id)); if (d != null) { const pl = myPlans().find(p => p.id === d), o = pl && G.people[pl.by === m.id ? pl.with : pl.by]; return { s: pl && o ? `${cap(G.label(pl.what))} with ${o.short}, soon.` : '', k: 'plan' }; }
    return null; }
  const all = () => Object.values(G.people);
  G.on('tick', dt => { if (!run) return; const m = me(); if (!m) return stop('');
    if ((run.i++ & 1) === 0) { const w = why(); if (w) { last = { k: w.k, s: w.s, at: clock.time }; return stop(w.s); } }
    const left = run.to - clock.time; if (left <= 0) return finish();
    const rate = Math.max(110, (run.to - run.from) / 3.4), step = Math.min(18, rate * dt, left); clock.time += step;
    if (seated(m) && !G.state.cheats?.needs) m.energy = clamp(m.energy + 3.6 * step / 60, 0, 100); // resting: sitting still, the day takes less out of you
    const ps = all(); for (let k = 0; k < 10; k++) G.life?.decide?.(ps[(run.i * 10 + k) % ps.length]); // the town keeps up with the clock
    paint(); }, { priority: -50, name: 'calm:skip' });
  // the clock pill (and T) opens it; the Now card offers it when you're settled and nothing else is pressing
  const clockEl = root.querySelector('.clock'); if (clockEl) { clockEl.tabIndex = 0; clockEl.setAttribute('role', 'button'); clockEl.title = 'Let time pass (T)'; clockEl.addEventListener('click', () => skips()); clockEl.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); skips(); } }); }
  G.on('now', x => { if (run || !waitable() || x.out.some(l => l.score >= 60)) return; const o = options().find(o => o.k !== 'hour' && o.to != null); if (!o) return;
    x.add(16, { k: 'wait', t: 'Let time pass', s: `${o.t} · ${o.s}`, a: 'Wait', f: () => skips() }); }, { name: 'calm:wait' });

  // ======================= a phone in one hand =======================
  // the thumb stick: appears where a finger lands and drags; let go and it's gone
  const stick = el('div', 'cs-stick', '<u></u>'); root.appendChild(stick); stick.setAttribute('aria-hidden', 'true'); let runWas = false;
  if (input) { input.stickOn = () => !ui.blocking() && !run && !G.build?.active?.() && !!me()?.scene;
    input.on('stickstart', (x, y) => { closeMenu(); stick.style.left = x + 'px'; stick.style.top = y + 'px'; stick.querySelector('u').style.transform = ''; stick.classList.add('on'); runWas = !!input.keys.run; input.emit('move'); if (G.look) { G.look.x = 0; G.look.y = 0; } });
    input.on('stick', (dx, dy) => { const r = Math.hypot(dx, dy), k = Math.min(1, 42 / Math.max(1, r)); stick.querySelector('u').style.transform = `translate(${dx * k}px,${dy * k}px)`;
      input.analog = r < 10 ? null : [dx / r, dy / r]; input.keys.run = runWas || r > 74; });
    input.on('stickend', () => { input.analog = null; input.keys.run = runWas; stick.classList.remove('on'); }); }
  // two fingers look around (one finger steers)
  if (canvas) { let mid = null;
    const midOf = () => { const v = [...fingers.values()]; return v.length === 2 ? [(v[0][0] + v[1][0]) / 2, (v[0][1] + v[1][1]) / 2] : null; };
    canvas.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') return; fingers.set(e.pointerId, [e.clientX, e.clientY]); mid = midOf(); });
    canvas.addEventListener('pointermove', e => { if (e.pointerType !== 'touch' || !fingers.has(e.pointerId)) return; fingers.set(e.pointerId, [e.clientX, e.clientY]); const m2 = midOf(); if (!m2 || !mid || !G.look || ui.blocking()) { mid = m2; return; }
      const r = canvas.getBoundingClientRect(), v = G.view, k = Math.min(r.width / v.VW, r.height / v.VH) * (v.zoom || 1); G.look.x -= (m2[0] - mid[0]) / k; G.look.y -= (m2[1] - mid[1]) / k; mid = m2; });
    const lift = e => { if (!fingers.delete(e.pointerId)) return; mid = midOf(); }; canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', e => { if (e.isTrusted) lift(e); }); }
  // swipe down (or right) to close a panel, the talk box or a sheet; the panel follows the finger a little
  { let sw = null; const pick = t => t.closest?.('.cs-sheet') || t.closest?.('.layer .panel') || t.closest?.('.dlg .box');
    root.addEventListener('touchstart', e => { if (e.touches.length !== 1) { sw = null; return; } const t = e.target, box = pick(t); if (!box || t.closest('input,textarea,select,[data-noswipe],canvas')) { sw = null; return; }
      const sc = box.classList.contains('panel') ? box : box.querySelector('.txt'); sw = { box, x: e.touches[0].clientX, y: e.touches[0].clientY, top: !sc || sc.scrollTop <= 0, dx: 0, dy: 0 }; }, { passive: true });
    root.addEventListener('touchmove', e => { if (!sw) return; const tt = e.touches[0]; sw.dx = tt.clientX - sw.x; sw.dy = tt.clientY - sw.y;
      if (sw.top && sw.dy > 6 && sw.dy > Math.abs(sw.dx)) { sw.box.classList.add('cs-swiping'); sw.box.style.translate = `0 ${Math.round(sw.dy * .55)}px`; }
      else if (sw.dx > 6 && sw.dx > Math.abs(sw.dy) * 1.3) { sw.box.classList.add('cs-swiping'); sw.box.style.translate = `${Math.round(sw.dx * .55)}px 0`; } }, { passive: true });
    root.addEventListener('touchend', () => { if (!sw) return; const { box, dx, dy, top } = sw; sw = null; box.classList.remove('cs-swiping');
      const go = (top && dy > 80 && dy > Math.abs(dx) * 1.3) || (dx > 90 && dx > Math.abs(dy) * 1.5);
      if (!go) { box.classList.add('cs-back'); box.style.translate = ''; setTimeout(() => box.classList.remove('cs-back'), 260); return; }
      if (box.classList.contains('cs-sheet')) { closeMenu(); closeSkip(); return; } box.style.translate = ''; ui.back(); }, { passive: true }); }
  // one action for a double tap on a button (the second tap of a pair on a touch screen is let go)
  { let last = null; root.addEventListener('click', e => { const b = e.target.closest?.('button,[role=button],.row,.chip'); if (!b) return; const touch = e.pointerType === 'touch' || e.sourceCapabilities?.firesTouchEvents;
    if (!touch) { last = null; return; } const t = performance.now(); if (last && t - last.t < 300 && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 22) { e.stopImmediatePropagation(); e.preventDefault(); return; } last = { t, x: e.clientX, y: e.clientY }; }, true); }

  return { skips, closeSkip, openMenu, closeMenu, options, start: o => start(o), stop, running: () => run, lastStop: () => last, close, waitable, hover: () => hov, tonight };
}
