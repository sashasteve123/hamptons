// The frame every little game plays in (GAMES): a paper card over the world, the cook's way, with a canvas stage that
// fits any screen (a portrait stage on a phone when the game has one), mouse, touch and keys, a soft clock, calls that
// float up and fade, a skip (the quick way, always) and the end card: how it went in words, whoever was with you in
// their own voice, and what it gave. Nothing here knows a world: the words come in with the game.
//
//   frame.open(game, ctx, onEnd)   game: { id, title, where, help, W, H, portrait: [W, H], secs, init(S), step(S, dt),
//                                  draw(g, S), down(S, x, y), move(S, x, y, pressed), up(S, x, y), key(S, code, down),
//                                  over(S), score(S) }; onEnd({ score, skipped, S }) returns the end card:
//                                  { band, line, who, say, grew: [text], again }; null closes it.
import { esc, el } from '../../core/util.js';

const CSS = `
.gm{position:absolute;left:50%;top:calc(46px + env(safe-area-inset-top,0px));transform:translateX(-50%);width:min(1040px,calc(100vw - 16px));max-height:calc(100% - 56px);overflow:auto;z-index:30;
  background:linear-gradient(#fcf7ef,#f5ecdf);border:1px solid var(--line);border-radius:20px;box-shadow:var(--shadow);padding:10px 14px 12px;color:var(--ink);font:16px var(--f-body);animation:gmIn .35s ease}
@keyframes gmIn{from{opacity:0;transform:translate(-50%,8px)}to{opacity:1;transform:translate(-50%,0)}}
.gm header{display:flex;align-items:center;gap:10px;margin-bottom:6px;flex-wrap:wrap}.gm header h3{font:italic 600 23px var(--f-display);margin:0;flex:1;min-width:150px;line-height:1.1}
.gm header h3 small{display:block;font:italic 14.5px var(--f-body);color:var(--ink2);font-weight:400}
.gm .clock2{width:54px;height:6px;border-radius:3px;background:rgba(74,52,52,.1);overflow:hidden}.gm .clock2 u{display:block;height:100%;width:100%;background:linear-gradient(90deg,#d6ad66,var(--gold));transition:width .3s linear}
.gm .stage{position:relative;display:flex;justify-content:center;background:rgba(74,52,52,.05);border-radius:14px;overflow:hidden;box-shadow:inset 0 0 0 1px rgba(0,0,0,.05),0 2px 10px rgba(70,38,28,.08);touch-action:none;user-select:none;-webkit-user-select:none}
.gm .stage canvas{display:block;max-width:100%;height:auto;cursor:pointer;touch-action:none}
.gm .help{font:italic 14.5px/1.3 var(--f-body);color:var(--ink2);margin:7px 2px 0;min-height:19px}
.gm .ctl{display:flex;flex-wrap:wrap;gap:6px;margin-top:7px;align-items:center}.gm .ctl .btn{min-height:34px;padding:6px 13px;font-size:13px}
.gm .end{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:radial-gradient(ellipse at 50% 45%,rgba(252,246,236,.9),rgba(245,235,220,.97));animation:gmEnd .5s ease;padding:12px}
@keyframes gmEnd{from{opacity:0}} /* PURPOSE: the end card fades in where it is (gmIn's translate(-50%) belongs to the card itself and slid this half off) */
.gm .end .in{max-width:520px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:7px}
.gm .end h4{font:italic 600 30px var(--f-display);margin:0;color:var(--ink)}.gm .end .stars{color:var(--gold);letter-spacing:4px;font-size:18px}
.gm .end p{margin:0;font:italic 17px/1.35 var(--f-body);color:var(--ink2)}
.gm .end .say{display:flex;gap:10px;align-items:center;text-align:left;background:#fffdf8;border:1px solid var(--line2);border-radius:16px;padding:8px 14px 8px 8px;box-shadow:var(--soft);max-width:440px}
.gm .end .say canvas{width:54px;height:54px;border-radius:50%;border:1px solid var(--gold);flex:0 0 auto}.gm .end .say b{font:600 13px var(--f-display);display:block;color:var(--rose)}.gm .end .say span{font:italic 16.5px/1.3 var(--f-body);color:var(--ink)}
.gm .end ul{list-style:none;margin:2px 0;padding:0;display:flex;flex-wrap:wrap;gap:5px;justify-content:center}.gm .end li{font:600 12.5px var(--f-display);color:#7a6a50;background:rgba(201,160,90,.13);border:1px solid rgba(201,160,90,.35);border-radius:999px;padding:3px 10px}
.gm .end .row{display:flex;gap:8px;justify-content:center;margin-top:4px}
@media (max-width:600px){.gm{padding:8px 8px 10px;border-radius:16px}.gm header h3{font-size:19px}.gm .end h4{font-size:24px}.gm .end p{font-size:15.5px}}
`;

export function makeFrame(G, ui, root) {
  if (!document.getElementById('gm-css')) { const st = document.createElement('style'); st.id = 'gm-css'; st.textContent = CSS; document.head.appendChild(st); }
  const W0 = G.world, FONT = W0.fonts || { display: 'Georgia, serif', body: 'Georgia, serif' };
  let cur = null;
  const now = () => performance.now();

  function open(game, ctx = {}, onEnd) {
    close(true);
    const portrait = game.portrait && innerWidth < innerHeight * .85, [W, H] = portrait ? game.portrait : [game.W || 960, game.H || 560];
    const S = { game, ctx, W, H, portrait, t: 0, left: game.secs || 0, pops: [], done: false, font: FONT, pressed: false, keys: {}, help: game.help || '', rnd: Math.random };
    const box = el('div', 'gm', `<header><h3>${esc(game.title || '')}<small>${esc(game.where || ctx.where || '')}</small></h3>${game.secs ? '<div class="clock2" aria-hidden="true"><u></u></div>' : ''}<button class="btn" data-skip type="button">${esc(ctx.skipText || 'Skip')}</button></header>
      <div class="stage"><canvas aria-label="${esc(game.title || 'A game')}"></canvas></div><p class="help">${esc(S.help)}</p><div class="ctl"></div>`);
    root.appendChild(box);
    const cv = box.querySelector('canvas'), g = cv.getContext('2d');
    const fit = () => { const st = box.querySelector('.stage'), top = st.getBoundingClientRect().top, avail = Math.max(200, innerHeight - Math.max(0, top) - 70), dw = Math.min(st.clientWidth, avail * W / H); cv.style.width = Math.round(dw) + 'px'; const k = Math.min(2.25, (devicePixelRatio || 1) * Math.max(.4, dw / W)); cv.width = Math.round(W * k); cv.height = Math.round(H * k); S.k = k; }; // as big as fits, under the header, above the help line
    cv.style.aspectRatio = `${W} / ${H}`; cv.width = W; cv.height = H; requestAnimationFrame(fit);
    const pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
    cv.addEventListener('pointerdown', e => { e.preventDefault(); if (S.done) return; try { cv.setPointerCapture(e.pointerId); } catch (er) { /* ok */ } S.pressed = true; const [x, y] = pt(e); S.px = x; S.py = y; game.down?.(S, x, y, e); });
    cv.addEventListener('pointermove', e => { const [x, y] = pt(e); S.px = x; S.py = y; if (!S.done) game.move?.(S, x, y, S.pressed); });
    const up = e => { if (!S.pressed) return; S.pressed = false; const [x, y] = pt(e); if (!S.done) game.up?.(S, x, y, e); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('contextmenu', e => e.preventDefault());
    box.querySelector('[data-skip]').addEventListener('click', () => finish(true));
    // keys: everything is the game's while it's open (the world doesn't walk under it); Escape is the quick way out
    const kd = e => { if (!cur || cur.box !== box) return; if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (S.done) close(); else finish(true); return; }
      if (/^F\d+$/.test(e.code) || e.metaKey || e.ctrlKey) return; e.preventDefault(); e.stopImmediatePropagation(); if (S.done) { if (e.code === 'Enter' || e.code === 'Space') close(); return; } if (e.repeat && !game.repeat) return; S.keys[e.code] = true; game.key?.(S, e.code, true); };
    const ku = e => { if (!cur || cur.box !== box) return; e.stopImmediatePropagation(); S.keys[e.code] = false; if (!S.done) game.key?.(S, e.code, false); };
    addEventListener('keydown', kd, true); addEventListener('keyup', ku, true);
    const onResize = () => fit(); addEventListener('resize', onResize);
    S.call = (text, x, y, kind) => { S.pops.push({ text, x: x ?? W / 2, y: y ?? H * .4, t: 0, kind: kind || 'good' }); if (S.pops.length > 6) S.pops.shift(); };
    S.say = t => { const h = box.querySelector('.help'); if (h) h.textContent = t; };
    S.ctl = (label, f, primary) => { const b = el('button', 'btn' + (primary ? ' primary' : ''), esc(label)); b.type = 'button'; b.addEventListener('click', e => { e.stopPropagation(); f(b); }); box.querySelector('.ctl').appendChild(b); return b; };
    S.sound = k => G.sound?.ui?.(k);
    S.end = () => finish(false);
    cur = { box, S, game, ctx, onEnd, raf: 0, last: now(), kd, ku, onResize };
    try { game.init?.(S); } catch (e) { console.error('[game]', e); }
    const loop = () => { if (!cur || cur.S !== S) return; const t = now(), dt = Math.min(.05, (t - cur.last) / 1000); cur.last = t;
      if (!S.done) { S.t += dt; if (game.secs) { S.left = Math.max(0, game.secs - S.t); const u = box.querySelector('.clock2 u'); if (u) u.style.width = (S.left / game.secs * 100).toFixed(1) + '%'; }
        try { game.step?.(S, dt); } catch (e) { console.error('[game]', e); } if (game.over?.(S) || (game.secs && S.left <= 0 && !game.ownClock)) finish(false); }
      try { g.setTransform(S.k || 1, 0, 0, S.k || 1, 0, 0); game.draw(g, S); pops(g, S, dt); } catch (e) { console.error('[game]', e); }
      cur.raf = requestAnimationFrame(loop); };
    cur.raf = requestAnimationFrame(loop);
    G.sound?.ui?.('open');
    return S;
  }
  // calls that float up and fade (Playfair italic, gold or rose)
  function pops(g, S, dt) { for (const p of S.pops) p.t += dt; S.pops = S.pops.filter(p => p.t < 1.4);
    for (const p of S.pops) { const a = Math.min(1, (1.4 - p.t) * 1.6) * Math.min(1, p.t * 8), y = p.y - p.t * 26, size = S.W < 600 ? 17 : 22;
      g.save(); g.globalAlpha = a; g.font = `italic 600 ${size}px ${S.font.display}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 4; g.strokeStyle = 'rgba(255,250,240,.85)'; g.strokeText(p.text, p.x, y);
      g.fillStyle = p.kind === 'miss' ? '#a8707a' : p.kind === 'great' ? '#b8862a' : '#8a6a3a'; g.fillText(p.text, p.x, y); g.restore(); } }

  function finish(skipped) {
    if (!cur || cur.S.done) return; const { S, game, onEnd, box } = cur; S.done = true; S.skipped = skipped;
    let score = 0; try { score = skipped ? null : Math.max(0, Math.min(1, game.score?.(S) ?? 0)); } catch (e) { console.error('[game]', e); }
    let card = null; try { card = onEnd?.({ score, skipped, S }); } catch (e) { console.error('[game]', e); }
    if (skipped || !card) { close(); return; }
    G.sound?.ui?.(card.band === 'lovely' ? 'chime' : 'note');
    const stars = { lovely: 3, good: 2, gentle: 1 }[card.band] || 1, end = el('div', 'end', `<div class="in"><span class="stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</span><h4>${esc(card.title || '')}</h4><p>${esc(card.line || '')}</p>
      ${card.who && card.say ? `<div class="say"><canvas width="108" height="108"></canvas><div><b>${esc(card.who.short || card.who.name)}</b><span>${esc(card.say)}</span></div></div>` : ''}
      ${card.grew?.length ? `<ul>${card.grew.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}<div class="row"></div></div>`);
    box.querySelector('.stage').appendChild(end);
    if (card.who && card.say) { const pc = G.portrait?.(card.who, card.band === 'gentle' ? 'smile' : 'happy', 1); const c = end.querySelector('canvas'); if (pc && c) c.getContext('2d').drawImage(pc, pc.width * .18, pc.height * .06, pc.width * .64, pc.width * .64, 0, 0, 108, 108); }
    const row = end.querySelector('.row'), b = (t, f, pr) => { const x = el('button', 'btn' + (pr ? ' primary' : ''), esc(t)); x.type = 'button'; x.addEventListener('click', f); row.appendChild(x); return x; };
    b(card.done || 'Lovely', () => close(), true).focus({ preventScroll: true });
    if (card.again) b(card.againText || 'Again', () => { close(); card.again(); });
    const sk = box.querySelector('[data-skip]'); if (sk) sk.hidden = true;
  }
  function close(quiet) {
    if (!cur) return; const c = cur; cur = null; cancelAnimationFrame(c.raf); removeEventListener('keydown', c.kd, true); removeEventListener('keyup', c.ku, true); removeEventListener('resize', c.onResize);
    try { c.game.close?.(c.S); } catch (e) { console.error('[game]', e); } c.box.remove(); if (!quiet) c.ctx.onClose?.();
  }
  return { open, close, finish, isOpen: () => !!cur, state: () => cur?.S || null };
}

// ---- drawing helpers shared by the games: soft light, the game's own palette ----
export const PAL = { ink: '#4a3434', ink2: '#8a7270', paper: '#fcf6ec', cream: '#f6efe2', gold: '#c9a05a', rose: '#c46e80', sea: '#3d8fae', grass: '#6aa25a', grass2: '#5e9a52', white: '#fffdf8' };
export const ell = (g, x, y, rx, ry, c, a = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), a, 0, 7); g.fill(); };
export function glow(g, x, y, r, c, a = .5) { const G2 = g.createRadialGradient(x, y, 0, x, y, r); G2.addColorStop(0, c.replace('A', a)); G2.addColorStop(1, c.replace('A', 0)); g.fillStyle = G2; g.fillRect(x - r, y - r, r * 2, r * 2); }
export function vignette(g, W, H, a = .22, c = '60,36,30') { const V = g.createRadialGradient(W / 2, H * .46, Math.min(W, H) * .3, W / 2, H / 2, Math.max(W, H) * .72); V.addColorStop(0, `rgba(${c},0)`); V.addColorStop(1, `rgba(${c},${a})`); g.fillStyle = V; g.fillRect(0, 0, W, H); }
export function sunWash(g, W, H, warm = .18) { const S = g.createLinearGradient(0, 0, W * .7, H); S.addColorStop(0, `rgba(255,226,170,${warm})`); S.addColorStop(.6, 'rgba(255,226,170,0)'); g.fillStyle = S; g.fillRect(0, 0, W, H); }
export function label(g, S, text, x, y, o = {}) { g.save(); g.font = `${o.italic === false ? '' : 'italic '}${o.weight || 600} ${o.size || 16}px ${o.body ? S.font.body : S.font.display}`; g.textAlign = o.align || 'center'; g.textBaseline = o.base || 'middle';
  if (o.halo) { g.lineWidth = o.halo; g.strokeStyle = o.haloC || 'rgba(255,250,240,.85)'; g.strokeText(text, x, y); } g.fillStyle = o.c || PAL.ink; g.fillText(text, x, y); g.restore(); }
// a figure seen from above and a little behind: whites, a sun hat or hair, an arm with whatever they hold (people at play)
export function figure(g, x, y, s, o = {}) {
  g.save(); g.translate(x, y); g.scale(s, s);
  ell(g, 0, 2, 9, 3.6, 'rgba(40,30,20,.18)');
  const body = o.body || '#fbf8f0', skin = o.skin || '#f0d2b8', hair = o.hair || '#6a4a30', sw = o.swing || 0;
  g.fillStyle = shade(body, .92); g.beginPath(); g.moveTo(-5, 0); g.lineTo(-3.4, -10); g.lineTo(3.4, -10); g.lineTo(5, 0); g.closePath(); g.fill(); // skirt or shorts
  g.strokeStyle = skin; g.lineWidth = 2.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(-2, 0); g.lineTo(-2.2 + Math.sin(o.step || 0) * 1.2, 6); g.moveTo(2, 0); g.lineTo(2.2 - Math.sin(o.step || 0) * 1.2, 6); g.stroke();
  g.fillStyle = body; g.beginPath(); g.ellipse(0, -15, 5.2, 6.4, 0, 0, 7); g.fill();
  g.strokeStyle = skin; g.lineWidth = 2; const ax = 6 * Math.cos(sw), ay = -16 + 7 * Math.sin(sw); g.beginPath(); g.moveTo(4, -17); g.lineTo(ax + 3, ay); g.stroke(); g.beginPath(); g.moveTo(-4, -17); g.lineTo(-6, -11); g.stroke();
  if (o.racquet) { g.save(); g.translate(ax + 3, ay); g.rotate(sw - .6); g.strokeStyle = '#7a5a3a'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, 0); g.lineTo(7, 0); g.stroke(); g.strokeStyle = '#efe6d2'; g.lineWidth = 1.1; g.beginPath(); g.ellipse(11.5, 0, 4.6, 3.4, 0, 0, 7); g.stroke(); g.restore(); }
  if (o.mallet) { g.save(); g.translate(ax + 3, ay); g.rotate(1.4 + sw * .5); g.strokeStyle = '#8a6a44'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 13); g.stroke(); g.fillStyle = '#6a4a30'; g.fillRect(-3.5, 12, 7, 3.2); g.restore(); }
  g.fillStyle = skin; g.beginPath(); g.arc(0, -25, 4.4, 0, 7); g.fill();
  g.fillStyle = hair; g.beginPath(); g.arc(0, -26.2, 4.6, Math.PI * 1.02, Math.PI * 1.98); g.fill(); if (o.long) { g.beginPath(); g.ellipse(0, -21.5, 4.4, 5.6, 0, Math.PI * .05, Math.PI * .95); g.fill(); }
  if (o.hat) { ell(g, 0, -27.5, 8, 2.6, o.hat); ell(g, 0, -29, 4.2, 2.6, shade(o.hat, .92)); }
  g.restore();
}
export function shade(hex, k) { const n = parseInt(hex.slice(1), 16); let r = n >> 16, gg = (n >> 8) & 255, b = n & 255; const f = v => Math.max(0, Math.min(255, Math.round(k > 1 ? v + (255 - v) * (k - 1) : v * k))); return `rgb(${f(r)},${f(gg)},${f(b)})`; }
// the look of someone for the little figures: their hair and skin from their own look, white for the court
export function lookOf(p, body) { const L = p?.def?.look || {}; return { skin: L.skin || '#f0d2b8', hair: L.hair || '#6a4a30', long: p?.sex === 'f' || L.sex === 'f', body: body || '#fbf8f0' }; }
