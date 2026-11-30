// The paper side of places that work: the little card that says where you are and what you can do here, the menu
// card (ivory and gold at Ondine, red and chrome at Dot's), the bill (tip or not, split it or treat them), the shop
// counter with what's on the rail, and you at the table: seated, served, eating, paying. Sim: engine/sim/venues.js.
import { esc, el, pick, clamp, fill, strHash, lineText, lineHourOk } from '../core/util.js';
import { paintFurniture } from '../world/scene.js';
import { findPath, tileOf } from '../world/path.js';

export const VCSS = `
.ui:has(.layer .panel) .vn-chip,.ui:has(.dlg:not(.off)) .vn-chip{display:none} /* SENSE: a place's corner card never sits over a panel or the talk box */
.vn-chip{position:absolute;left:max(12px,env(safe-area-inset-left,0px));bottom:calc(16px + env(safe-area-inset-bottom,0px));max-width:min(340px,62vw);background:rgba(251,245,236,.93);border:1px solid var(--line);border-radius:14px;padding:8px 10px 8px 12px;box-shadow:0 4px 16px rgba(30,10,25,.2);font:15px var(--f-body);color:var(--ink);transition:opacity .3s;backdrop-filter:blur(6px)}
.vn-chip b{font:italic 600 15px var(--f-display);display:block;line-height:1.15}.vn-chip small{display:block;color:var(--ink2);font-size:13px;font-style:italic;margin:1px 0 5px}
.vn-chip .acts{display:flex;flex-wrap:wrap;gap:5px}.vn-chip button{font:600 12.5px var(--f-display);border:1px solid var(--line);background:#fff;border-radius:999px;padding:5px 11px;cursor:pointer;color:var(--ink);min-height:30px}
.vn-chip button.p{background:var(--ink);color:var(--paper);border-color:var(--ink)}.vn-chip button:hover,.vn-chip button:focus-visible{border-color:var(--gold);outline:none}
.vn-chip .vn-bar{height:4px;border-radius:2px;background:rgba(59,42,46,.12);margin:2px 0 6px;overflow:hidden}.vn-chip .vn-bar u{display:block;height:100%;background:var(--gold)}
.vn-card{--c1:#fffdf7;--c2:#c99a4a;--c3:#3b2a2e;background:var(--c1);color:var(--c3);border-radius:4px;box-shadow:0 18px 50px rgba(30,10,25,.35);position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(560px,94vw);max-height:90vh;overflow:auto;padding:26px 30px 20px;outline:1px solid var(--c2);outline-offset:-9px;border:1px solid var(--c2)}
.vn-card.t1{--c1:#fffaf4;--c2:#c8283a;--c3:#2a1e22;border-top:10px solid #c8283a;outline-style:dashed;border-radius:10px}.vn-card.t2{--c1:#f8fbfd;--c2:#3d6f9a;--c3:#24323e}
.vn-card .x{position:absolute;right:16px;top:14px}
.vn-card h2{text-align:center;font:italic 600 30px var(--f-display);margin:4px 0 0;letter-spacing:.02em}.vn-card.t1 h2{font:700 30px var(--f-display);font-style:normal;color:#c8283a;text-transform:uppercase;letter-spacing:.06em}
.vn-card .orn{text-align:center;color:var(--c2);letter-spacing:.5em;margin:2px 0 6px;font-size:13px}.vn-card .when{text-align:center;font:italic 15px var(--f-body);opacity:.75;margin:0 0 10px}
.vn-card h4{font:600 12px var(--f-display);text-transform:uppercase;letter-spacing:.18em;color:var(--c2);text-align:center;margin:16px 0 6px}
.vn-item{all:unset;box-sizing:border-box;display:block;width:100%;padding:6px 8px;border-radius:6px;cursor:pointer;position:relative}.vn-item:hover,.vn-item:focus-visible{background:rgba(201,154,74,.1)}
.vn-item .l{display:flex;align-items:baseline;gap:6px;font:500 17px var(--f-display)}.vn-item .l i{flex:1;border-bottom:1px dotted rgba(59,42,46,.35);transform:translateY(-4px)}.vn-item .l span{font:500 16px var(--f-body)}
.vn-item small{display:block;font:italic 15px var(--f-body);opacity:.78;margin-top:1px}.vn-item.on{background:rgba(201,154,74,.16)}.vn-item.on::before{content:attr(data-n);position:absolute;left:-14px;top:7px;font:600 12px var(--f-display);color:#fff;background:var(--c2);border-radius:999px;min-width:18px;height:18px;line-height:18px;text-align:center}
.vn-item.off{opacity:.42;cursor:default}
.vn-foot{border-top:1px solid rgba(59,42,46,.15);margin-top:14px;padding-top:10px;display:flex;flex-direction:column;gap:8px}.vn-foot .who{font:italic 15px var(--f-body);opacity:.8}
.vn-foot .row2{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;align-items:center}.vn-foot .tot{margin-right:auto;font:600 16px var(--f-display)}
.vn-bill{width:min(380px,92vw);font:17px var(--f-body);background:#fffef9;padding:24px 26px 18px;outline:none;border:0;border-radius:2px;box-shadow:0 18px 50px rgba(30,10,25,.35),inset 0 -12px 0 -8px rgba(0,0,0,.04);
  -webkit-mask:radial-gradient(circle 5px at 50% 100%,transparent 98%,#000) 0 0/14px 100% repeat-x}
.vn-bill h2{font:600 20px var(--f-display);text-align:center;margin:0}.vn-bill .orn{margin:0 0 12px}
.vn-bill .ln{display:flex;justify-content:space-between;gap:10px;padding:2px 0}.vn-bill .ln span:first-child{flex:1}.vn-bill .ln.sub{opacity:.7;font-style:italic;font-size:15px}.vn-bill .ln.tot{font:600 18px var(--f-display);border-top:1px dashed rgba(59,42,46,.4);margin-top:8px;padding-top:8px}
.vn-bill .vn-say{margin:8px 0 0;font:italic 15px/1.35 var(--f-body);opacity:.85}.vn-bill .vn-say b{font:600 12px var(--f-display);font-style:normal;letter-spacing:.04em;margin-right:4px} /* EASE: the host's word */
.vn-bill h5{font:600 11px var(--f-display);text-transform:uppercase;letter-spacing:.16em;margin:14px 0 6px;opacity:.7}
.vn-chips{display:flex;flex-wrap:wrap;gap:6px}.vn-chips button{font:600 13px var(--f-display);border:1px solid var(--line);background:#fff;border-radius:999px;padding:6px 11px;cursor:pointer;color:var(--ink)}.vn-chips button.on{background:var(--ink);color:var(--paper);border-color:var(--ink)}
.vn-store .tabs{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 12px}.vn-store .keeper{display:flex;gap:10px;align-items:center;font:italic 17px var(--f-body);color:var(--ink2);margin:-4px 0 12px}.vn-store .keeper canvas{width:42px;height:42px;border-radius:50%;border:1px solid var(--gold);object-fit:cover}
.vn-store .wrap{display:grid;grid-template-columns:minmax(190px,250px) 1fr;gap:18px}.vn-store .look{position:sticky;top:0;align-self:start;background:linear-gradient(#fbf6ee,#f1e6d6);border:1px solid var(--line);border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:8px;align-items:center;text-align:center}
.vn-store .look canvas.big{width:100%;max-width:220px;image-rendering:auto}.vn-store .look .fig{display:flex;align-items:flex-end;justify-content:center;gap:6px;min-height:170px}.vn-store .look .fig canvas{max-height:230px;width:auto}
.vn-store .look b{font:600 18px var(--f-display)}.vn-store .look p{margin:0;font:italic 16px var(--f-body);color:var(--ink2)}.vn-store .look .btns2{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}
.vn-store .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;align-content:start;align-items:start}.vn-store .it{all:unset;box-sizing:border-box;cursor:pointer;background:#fff;border:1px solid var(--line);border-radius:12px;padding:8px;display:flex;flex-direction:column;gap:3px;align-items:center;text-align:center}
.vn-store .it:hover,.vn-store .it:focus-visible,.vn-store .it.on{border-color:var(--gold);box-shadow:0 0 0 2px rgba(201,160,90,.3)}.vn-store .it canvas{width:84px;height:84px}.vn-store .it b{font:600 14px var(--f-display);line-height:1.15}.vn-store .it small{color:var(--ink2);font-size:13px}.vn-store .it.out{opacity:.45}
.vn-panel h3{font:600 17px var(--f-display);margin:14px 0 6px;color:var(--ink2)}.vn-panel .ledger{font:16px var(--f-body);border-collapse:collapse;width:100%}.vn-panel .ledger td,.vn-panel .ledger th{padding:5px 6px;border-bottom:1px solid var(--line);text-align:right}.vn-panel .ledger th{font:600 11px var(--f-display);text-transform:uppercase;letter-spacing:.1em;color:var(--ink2)}.vn-panel .ledger td:first-child,.vn-panel .ledger th:first-child{text-align:left}.vn-panel .ledger .neg{color:var(--rose)}
.vn-panel .stat{display:flex;gap:18px;flex-wrap:wrap;margin:4px 0 10px}.vn-panel .stat div{display:flex;flex-direction:column}.vn-panel .stat b{font:600 22px var(--f-display)}.vn-panel .stat small{color:var(--ink2);font-style:italic}
.vn-panel input.name{font:italic 600 22px var(--f-display);border:0;border-bottom:1px solid var(--line);background:transparent;color:var(--ink);padding:2px 4px;width:min(360px,80vw)}
.vn-pose{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(14,10,14,.82)}.vn-pose .set{position:relative;width:min(760px,96vw);height:min(560px,86vh);background:radial-gradient(ellipse at 50% 40%,#ffffff,#e8e4e0 70%,#cfc8c4);border-radius:10px;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,.5)}
.vn-pose .fig{position:absolute;left:50%;bottom:16%;transform-origin:50% 100%;transition:transform .35s ease}.vn-pose .fig canvas{height:min(330px,52vh);width:auto;display:block}.vn-pose .call{position:absolute;left:0;right:0;top:14px;text-align:center;font:italic 22px var(--f-body);color:#3b2a2e}
.vn-pose .call b{display:block;font:600 12px var(--f-display);letter-spacing:.2em;text-transform:uppercase;color:#a08a7a}.vn-pose .opts{position:absolute;left:0;right:0;bottom:14px;display:flex;gap:8px;justify-content:center;flex-wrap:wrap;padding:0 10px}
.vn-pose .flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none;transition:opacity .5s}.vn-pose .flash.on{opacity:.95;transition:none}.vn-pose .timer{position:absolute;left:20%;right:20%;top:70px;height:3px;background:rgba(0,0,0,.1)}.vn-pose .timer u{display:block;height:100%;background:#c99a4a}
.vn-pose .score{position:absolute;right:16px;top:14px;font:600 14px var(--f-display);color:#7a6468}
@media (max-width:640px){.vn-card h2{margin-top:34px}.vn-store .wrap{grid-template-columns:1fr}.vn-store .look{position:static}.vn-card{padding:22px 18px 16px}.vn-chip{bottom:calc(60px + env(safe-area-inset-bottom,0px));max-width:72vw}}
`;

export function makeVenueUI(G, uiRoot) {
  const V = G.venues, clock = G.clock, ui = G.ui;
  { const s = document.createElement('style'); s.textContent = VCSS; document.head.appendChild(s); }
  const layer = uiRoot.querySelector('.layer'), dlg = uiRoot.querySelector('.dlg');
  const me = () => G.me();
  // a panel of our own on the layer (so the clock stops and Escape closes it like any other)
  function sheet(node) { if (!layer.firstChild) G.sound?.ui?.('open'); layer.innerHTML = ''; dlg.classList.add('off'); layer.appendChild(node); node.querySelector('.x')?.addEventListener('click', () => ui.close()); setTimeout(() => (node.querySelector('[data-first]') || node.querySelector('.x'))?.focus({ preventScroll: true }), 30); return node; }
  function panel(title, sub, body, cls = '') { const p = el('div', 'panel vn-panel ' + cls, `<button class="btn x" type="button" aria-label="Close">Close</button><h2>${esc(title)}</h2>${sub ? `<p class="sub">${esc(sub)}</p>` : ''}`); p.appendChild(body); return sheet(p); }
  const portraitThumb = (p, size = 42) => { const c = document.createElement('canvas'); c.width = c.height = size * 2; const pc = G.portrait?.(p, 'smile', 1); if (pc) c.getContext('2d').drawImage(pc, pc.width * .2, pc.height * .06, pc.width * .6, pc.width * .6, 0, 0, size * 2, size * 2); return c; };
  const hh = V.hh;

  // ---- the chip: where you are, and what you can do here ----
  const chipEl = el('div', 'vn-chip off'); uiRoot.appendChild(chipEl); let chipSig = '';
  const providers = []; // other systems add actions: f() -> { title?, sub?, acts: [{ t, f, p }] , bar? } or null
  function chip() { const m = me(); if (!m || ui.blocking() || uiRoot.classList.contains('prestart')) { chipEl.classList.add('off'); chipSig = ''; return; }
    const d = V.here(); let title = '', sub = '', acts = [], bar = null;
    if (d) { const o = V.hoursOf(d), open = V.openAt(d); title = G.business?.nameOf?.(d.id) || d.name;
      sub = !o ? 'Open' : open ? (o[1] >= 24 && o[0] <= 0 ? 'Open day and night' : `Open until ${hh(o[1])}`) : `Closed · opens at ${hh(o[0])}`;
      if (open && d.type === 'menu' && !G.work?.servingAt?.(d.id)) acts.push(...dining.acts(d));
      if (open && d.type === 'store') acts.push({ t: 'Browse', p: 1, f: () => store(d) }); }
    for (const f of providers) { const r = f(d); if (!r) continue; if (r.title && !title) { title = r.title; sub = r.sub || sub; } else if (r.sub && r.replace) sub = r.sub; if (r.bar != null) bar = r.bar; acts.push(...r.acts); }
    if (!title || !acts.length && !d) { chipEl.classList.add('off'); chipSig = ''; return; }
    { const keep = acts.filter(a => a.keep).slice(0, 1); if (keep.length && acts.length > 4) acts = [...acts.filter(a => !a.keep).slice(0, 3), ...keep]; } // INVITE: "Invite someone here…" is always on the card
    const sig = title + sub + acts.map(a => a.t).join('|') + (bar == null ? '' : Math.round(bar * 20)); if (sig === chipSig) return; chipSig = sig;
    chipEl.innerHTML = `<b>${esc(title)}</b><small>${esc(sub)}</small>${bar != null ? `<div class="vn-bar"><u style="width:${Math.round(bar * 100)}%"></u></div>` : ''}<div class="acts">${acts.slice(0, 4).map((a, k) => `<button type="button" data-k="${k}"${a.p ? ' class="p"' : ''}>${esc(a.t)}</button>`).join('')}</div>`;
    chipEl.querySelectorAll('[data-k]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); chipSig = ''; acts[+b.dataset.k].f(); }));
    chipEl.classList.remove('off'); }

  // ---- little pictures for things in shops ----
  function icon(it, size = 96) { const c = document.createElement('canvas'); c.width = c.height = size * 2; const g = c.getContext('2d'); g.scale(size * 2 / 100, size * 2 / 100);
    const ell = (x, y, rx, ry, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
    const blooms = (cols, n = 9, r = 9, cx = 50, cy = 38) => { g.strokeStyle = '#4a7a3a'; g.lineWidth = 2; for (let k = 0; k < n; k++) { g.beginPath(); g.moveTo(50, 84); g.lineTo(cx - 22 + (k * 37 % 44), cy + 6 + (k * 13 % 14)); g.stroke(); }
      g.fillStyle = '#f2ece2'; g.beginPath(); g.moveTo(32, 62); g.lineTo(68, 62); g.lineTo(56, 92); g.lineTo(44, 92); g.closePath(); g.fill(); g.strokeStyle = 'rgba(120,90,60,.3)'; g.lineWidth = 1; g.stroke();
      for (let k = 0; k < n; k++) { const x = cx - 22 + (k * 37 % 44), y = cy - 6 + (k * 23 % 22), col = cols[k % cols.length]; ell(x, y, r, r * .9, col); ell(x - r * .25, y - r * .3, r * .45, r * .35, 'rgba(255,255,255,.35)'); g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 1; g.beginPath(); g.arc(x, y, r * .5, 0, 5); g.stroke(); } };
    const ic = it.icon || it.k;
    if (it.k === 'furniture' && it.piece) { try { const sp = paintFurniture({ x: 0, y: 0, ...it.piece }, clock.season()); const k = Math.min(80 / sp.w, 80 / sp.h); g.drawImage(sp.c, 50 - sp.w * k / 2, 90 - sp.h * k, sp.w * k, sp.h * k); return c; } catch (e) { /* drawn below instead */ } }
    switch (ic) {
      case 'roses': blooms(['#f2b8c8', '#fbf4f0', '#e88aa4', '#f8d8e0']); break; case 'rose': g.strokeStyle = '#3e6e3a'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(50, 92); g.lineTo(50, 34); g.stroke(); ell(44, 60, 8, 3.5, '#4a8a3a'); ell(50, 28, 11, 12, '#b0172c'); ell(47, 24, 5, 4, '#d8283f'); g.fillStyle = '#c9a27a'; g.beginPath(); g.moveTo(38, 70); g.lineTo(62, 70); g.lineTo(54, 94); g.lineTo(46, 94); g.fill(); break;
      case 'peonies': blooms(['#fbf8f2', '#f6eee8', '#f8e8e8'], 6, 12); break; case 'hydrangea': blooms(['#8aa8e0', '#a8c0ec', '#7a98d8', '#c0d0f0'], 7, 11); break; case 'wild': blooms(['#c8a8e0', '#fbfaf2', '#f2a8c0', '#f2e080'], 11, 6); break;
      case 'bulbs': ell(50, 82, 22, 8, '#c86a3a'); g.fillStyle = '#c86a3a'; g.fillRect(30, 66, 40, 16); g.strokeStyle = '#5a9a4a'; g.lineWidth = 2.5; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(40 + k * 5, 66); g.lineTo(34 + k * 8, 26); g.stroke(); ell(34 + k * 8, 24, 5, 4, '#fbfaf6'); } break;
      case 'amaryllis': blooms(['#c8202e', '#fbf8f2', '#d83a4a'], 6, 11); ell(30, 64, 6, 4, '#2e6a3a'); ell(70, 64, 6, 4, '#2e6a3a'); ell(32, 60, 2, 2, '#c8202e'); break; case 'lilies': blooms(['#fbfaf6', '#f6f2e8'], 6, 10); break;
      case 'sunflowers': blooms(['#f2c020', '#e8b018'], 5, 13); for (const [x, y] of [[28, 32], [50, 26], [72, 32]]) ell(x, y, 5, 5, '#5a3a1a'); break;
      case 'perfume': case 'bottle': g.fillStyle = ic === 'perfume' ? 'rgba(232,200,170,.85)' : '#f2f0ea'; g.beginPath(); g.roundRect(30, 40, 40, 48, 6); g.fill(); g.strokeStyle = 'rgba(120,90,60,.4)'; g.stroke(); g.fillStyle = ic === 'perfume' ? '#c99a4a' : '#3d8fae'; g.fillRect(42, 26, 16, 14); ell(38, 52, 4, 14, 'rgba(255,255,255,.5)'); g.fillStyle = '#fff'; g.fillRect(36, 60, 28, 12); break;
      case 'lipstick': g.fillStyle = '#c99a4a'; g.fillRect(40, 50, 20, 40); g.fillStyle = '#b0172c'; g.beginPath(); g.moveTo(42, 50); g.lineTo(42, 26); g.lineTo(58, 34); g.lineTo(58, 50); g.fill(); break;
      case 'jar': ell(50, 80, 24, 8, '#e8d8e0'); g.fillStyle = '#f4e8ee'; g.fillRect(26, 50, 48, 30); ell(50, 50, 24, 8, '#f8f0f4'); g.fillStyle = '#c99a4a'; g.fillRect(26, 40, 48, 10); break;
      case 'pills': g.fillStyle = '#e8eef2'; g.beginPath(); g.roundRect(34, 34, 32, 54, 5); g.fill(); g.fillStyle = '#f2f2f2'; g.fillRect(32, 26, 36, 12); g.fillStyle = '#3d8fae'; g.fillRect(36, 50, 28, 16); break;
      case 'scarf': g.fillStyle = '#e8c8a8'; g.beginPath(); g.moveTo(18, 30); g.quadraticCurveTo(50, 60, 82, 30); g.lineTo(76, 84); g.quadraticCurveTo(50, 64, 24, 84); g.closePath(); g.fill(); for (let k = 0; k < 6; k++) ell(30 + k * 8, 50 + (k % 2) * 10, 3, 2, '#3d6f9a'); break;
      case 'bag': case 'basket': g.strokeStyle = '#8a6a3a'; g.lineWidth = 3; g.beginPath(); g.arc(50, 44, 18, Math.PI, 0); g.stroke(); g.fillStyle = '#d8b878'; g.beginPath(); g.moveTo(22, 44); g.lineTo(78, 44); g.lineTo(70, 88); g.lineTo(30, 88); g.fill(); g.strokeStyle = 'rgba(120,80,40,.4)'; g.lineWidth = 1; for (let y = 50; y < 88; y += 6) { g.beginPath(); g.moveTo(26, y); g.lineTo(74, y); g.stroke(); } if (ic === 'basket') { g.fillStyle = '#c8283a'; g.fillRect(26, 44, 48, 6); } break;
      case 'book': case 'notebook': case 'magazine': case 'paper': { const col = it.c || (ic === 'notebook' ? '#7a4a2a' : ic === 'magazine' ? '#e8a0b0' : ic === 'paper' ? '#f2ece0' : '#2a4a7a'); g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(30, 22, 46, 66); g.fillStyle = col; g.fillRect(26, 18, 46, 66); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(26, 18, 6, 66); g.fillStyle = ic === 'paper' ? '#3b2a2e' : 'rgba(255,248,230,.85)'; g.fillRect(38, 32, 26, 3); g.fillRect(38, 40, 20, 2); if (ic === 'paper') for (let y = 48; y < 78; y += 5) g.fillRect(32, y, 34, 1.4); break; }
      case 'bracelet': case 'diamonds': g.strokeStyle = '#d8b04a'; g.lineWidth = 5; g.beginPath(); g.ellipse(50, 56, 26, 14, 0, 0, 7); g.stroke(); if (ic === 'diamonds') for (let k = 0; k < 12; k++) { const a = k / 12 * 6.28; ell(50 + Math.cos(a) * 26, 56 + Math.sin(a) * 14, 3, 3, '#f4fbff'); } break;
      case 'pearls': for (let k = 0; k < 2; k++) { ell(36 + k * 28, 52, 11, 11, '#f6f0e8'); ell(33 + k * 28, 48, 4, 3, '#ffffff'); } break;
      case 'ring': g.strokeStyle = '#d8b04a'; g.lineWidth = 6; g.beginPath(); g.arc(50, 58, 18, 0, 7); g.stroke(); g.fillStyle = '#c8a040'; g.fillRect(42, 34, 16, 10); break;
      case 'sapphire': g.strokeStyle = '#d8b04a'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(22, 20); g.quadraticCurveTo(50, 64, 78, 20); g.stroke(); ell(50, 66, 10, 13, '#2a4aa8'); ell(47, 61, 3, 4, '#8aa8f0'); break;
      case 'croissant': g.fillStyle = '#d89a50'; g.beginPath(); g.moveTo(20, 66); g.quadraticCurveTo(50, 20, 80, 66); g.quadraticCurveTo(50, 50, 20, 66); g.fill(); ell(50, 46, 12, 9, '#e8b060'); break;
      case 'box': g.fillStyle = '#f2e4d8'; g.fillRect(24, 40, 52, 44); g.fillStyle = '#e8d4c4'; g.fillRect(22, 34, 56, 10); g.strokeStyle = '#c8283a'; g.lineWidth = 2; g.beginPath(); g.moveTo(50, 34); g.lineTo(50, 84); g.moveTo(22, 58); g.lineTo(78, 58); g.stroke(); break;
      case 'candy': g.fillStyle = '#f2ece0'; g.beginPath(); g.moveTo(32, 30); g.lineTo(68, 30); g.lineTo(72, 88); g.lineTo(28, 88); g.fill(); for (let k = 0; k < 9; k++) ell(38 + (k * 7) % 26, 46 + (k * 11) % 34, 4, 3, ['#e8404a', '#f2c020', '#5ab0e0', '#7ac85a'][k % 4]); break;
      case 'candles': for (let k = 0; k < 4; k++) { g.fillStyle = '#f2e8c8'; g.fillRect(28 + k * 12, 40, 7, 46); ell(31.5 + k * 12, 34, 3, 5, '#ffd870'); } break;
      case 'rake': g.strokeStyle = '#8a6a4a'; g.lineWidth = 3; g.beginPath(); g.moveTo(30, 90); g.lineTo(64, 22); g.stroke(); g.strokeStyle = '#8a8a8a'; g.lineWidth = 2; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(54 + k * 4, 20 + k * 2); g.lineTo(58 + k * 4, 32 + k * 2); g.stroke(); } break;
      case 'tomatoes': case 'cherries': case 'peach': case 'pumpkin': case 'pie': { const col = { tomatoes: '#d8302a', cherries: '#a8102a', peach: '#f0a060', pumpkin: '#e8862a', pie: '#d8a058' }[ic];
        if (ic === 'pie') { ell(50, 64, 34, 16, '#c8883e'); ell(50, 60, 30, 13, '#e8b060'); g.strokeStyle = '#c8883e'; g.lineWidth = 3; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(50 + k * 10, 48); g.lineTo(50 + k * 10, 72); g.stroke(); } break; }
        const n = ic === 'pumpkin' || ic === 'peach' ? 1 : ic === 'cherries' ? 6 : 5; for (let k = 0; k < n; k++) { const r = n === 1 ? 26 : 11, x = n === 1 ? 50 : 30 + (k * 19) % 42, y = n === 1 ? 60 : 50 + (k * 13) % 30; ell(x, y, r, r * .9, col); ell(x - r * .35, y - r * .35, r * .3, r * .22, 'rgba(255,255,255,.4)'); g.fillStyle = '#4a7a3a'; g.fillRect(x - 1, y - r - 4, 2.5, 6); } break; }
      case 'painting': { const cs = it.colors || ['#9ac0d8', '#f2e8d0', '#4a7a9a']; g.fillStyle = '#c8a050'; g.fillRect(14, 22, 72, 56); g.fillStyle = cs[1]; g.fillRect(20, 28, 60, 44); g.fillStyle = cs[0]; g.fillRect(20, 28, 60, 22); g.fillStyle = cs[2]; g.beginPath(); g.moveTo(20, 60); g.quadraticCurveTo(50, 50, 80, 62); g.lineTo(80, 72); g.lineTo(20, 72); g.fill(); break; }
      case 'bronze': g.fillStyle = '#e8e0d0'; g.fillRect(36, 70, 28, 20); g.fillStyle = '#8a5a2a'; g.beginPath(); g.ellipse(50, 50, 6, 18, -.4, 0, 7); g.fill(); ell(56, 30, 5, 5, '#9a6a3a'); g.strokeStyle = '#8a5a2a'; g.lineWidth = 3; g.beginPath(); g.moveTo(52, 38); g.lineTo(70, 30); g.stroke(); break;
      case 'outfit': { const ly = it.outfit?.layers || [], dr = ly.find(l => l.k === 'dress') || ly.find(l => l.k === 'top') || ly[0] || {}; g.strokeStyle = '#8a7a6a'; g.lineWidth = 2; g.beginPath(); g.moveTo(50, 14); g.lineTo(50, 22); g.moveTo(30, 30); g.lineTo(50, 22); g.lineTo(70, 30); g.stroke();
        g.fillStyle = dr.c || '#f2ece2'; g.beginPath(); g.moveTo(38, 28); g.lineTo(62, 28); g.lineTo(dr.k === 'dress' ? 74 : 66, dr.k === 'dress' ? 90 : 62); g.lineTo(dr.k === 'dress' ? 26 : 34, dr.k === 'dress' ? 90 : 62); g.closePath(); g.fill(); g.strokeStyle = 'rgba(0,0,0,.12)'; g.stroke(); break; }
      default: ell(50, 56, 26, 24, '#e8d8c0'); }
    return c; }

  // ---- the shop counter ----
  function store(d, section) { const m = me(), keeper = V.keeperOf(d); let tab = section ? d.sections.indexOf(section) : 0, sel = 0; if (tab < 0) tab = 0;
    const body = el('div', 'vn-store');
    const draw = () => { const sec = d.sections.length > 1 ? d.sections[tab] : d.sections[0], list = V.stockOf(d, sec), it = list[sel] || list[0];
      body.innerHTML = `${keeper ? `<div class="keeper"></div>` : ''}${d.sections.length > 1 ? `<div class="tabs">${d.sections.map((s, k) => `<button type="button" class="chip${k === tab ? ' on' : ''}" data-t="${k}">${esc(s.name)}</button>`).join('')}</div>` : ''}<div class="wrap"><div class="look"></div><div class="grid"></div></div>`;
      if (keeper) { const k = body.querySelector('.keeper'); k.appendChild(portraitThumb(keeper)); k.appendChild(el('span', '', `${esc(keeper.short)}: “${esc(pick(d.hello || ['Let me know if you need anything.']))}”`)); }
      body.querySelectorAll('[data-t]').forEach(b => b.addEventListener('click', () => { tab = +b.dataset.t; sel = 0; draw(); }));
      const grid = body.querySelector('.grid'); if (!list.length) grid.innerHTML = '<p class="sub">Nothing in this week. The season has moved on.</p>';
      list.forEach((x, k) => { const b = el('button', 'it' + (k === sel ? ' on' : '') + (x.left ? '' : ' out'), ''); b.type = 'button'; b.appendChild(icon(x.k === 'outfit' ? { ...x, icon: 'outfit' } : x, 42)); b.appendChild(el('b', '', esc(x.n))); b.appendChild(el('small', '', `${G.price(x.price)}${x.left ? (x.left <= 2 ? ` · ${x.left} left` : '') : ' · sold out'}`)); b.addEventListener('click', () => { sel = k; draw(); }); grid.appendChild(b); });
      const look = body.querySelector('.look'); if (!it) return;
      if (it.k === 'outfit') { const fig = el('div', 'fig'), o = { ...it.outfit, id: 'try' }; const pc = G.portrait(m, 'smile', 2, o), fc = G.figure?.(m, o, 3); if (fc) fig.appendChild(fc); if (pc) { const c = document.createElement('canvas'); c.width = pc.width; c.height = pc.height; c.getContext('2d').drawImage(pc, 0, 0); c.style.maxHeight = '120px'; c.style.borderRadius = '10px'; fig.appendChild(c); } look.appendChild(fig); }
      else { const c = icon(it, 110); c.className = 'big'; look.appendChild(c); }
      look.appendChild(el('b', '', esc(it.n))); look.appendChild(el('p', '', esc(it.d || ''))); look.appendChild(el('div', '', `<span style="font:600 18px var(--f-display)">${G.price(it.price)}</span> <small style="color:var(--ink2)">· you have ${esc(G.money(m))}</small>`));
      const bs = el('div', 'btns2'); const btn = (t, f, p) => { const b = el('button', 'btn' + (p ? ' primary' : ''), esc(t)); b.type = 'button'; b.disabled = !it.left; b.addEventListener('click', f); bs.appendChild(b); return b; };
      if (it.k === 'outfit') { btn('Buy and wear it', () => { if (V.buy(d, it, { wear: true })) { ui.close(); G.inner(pick(['The vendeuse cuts the tags with a little gold pair of scissors.', 'You walk out wearing it. The old one goes home in tissue paper.'])); } }, 1).dataset.first = 1; btn('Buy it', () => { if (V.buy(d, it)) draw(); }); }
      else if (it.k === 'book') { btn('Buy and read it', () => { if (V.buy(d, it, { quiet: true })) { ui.close(); const bk = G.bag()[G.bag().length - 1]; G.takeFromBag?.(bk); V.readBook(it, bk); } }, 1).dataset.first = 1; btn('Buy it, for later or for someone', () => { if (V.buy(d, it)) draw(); }); }
      else btn(it.k === 'treat' ? 'Buy one' : it.k === 'flowers' ? 'Have them wrapped' : 'Buy it', () => { if (V.buy(d, it)) { if (it.k === 'treat') ui.close(); else draw(); } }, 1).dataset.first = 1;
      look.appendChild(bs); if (it.k === 'flowers') look.appendChild(el('p', '', 'To give them: talk to someone, then Give a gift.'));
      if (it.k === 'furniture' || it.k === 'art') look.appendChild(el('p', '', 'Delivered to your house; place it from Storage when you redecorate.')); };
    draw(); const p = panel(G.business?.nameOf?.(d.id) || d.name, keeper ? '' : (d.alone || 'Nobody at the counter just now. There\'s a little brass bell; somebody will come.'), body); p.style.width = 'min(980px,96vw)';
    if (keeper) { G.say?.(keeper, pick(d.hello || [])); } }

  // ---- the menu card ----
  function menuCard(d, opts = {}) { const m = me(), tier = d.tier || 2, sel = new Map(), party = opts.party || [];
    const secs = (d.menu || []).filter(s => opts.only ? opts.only(s) : true);
    const card = el('div', `vn-card t${tier}`); const h = clock.hour();
    const total = () => [...sel.entries()].reduce((a, [it, n]) => a + it.p * n * (G.business?.priceAt?.(d.id) || 1), 0);
    const draw = () => { card.innerHTML = `<button class="btn x" type="button" aria-label="Close">Not yet</button><h2>${esc(G.business?.nameOf?.(d.id) || d.name)}</h2><div class="orn">✦ ✦ ✦</div><p class="when">${esc(opts.title || (h < 11 ? 'Breakfast' : h < 16 ? 'Luncheon' : h < 22 ? 'Dinner' : 'Late'))}</p>`;
      secs.forEach(s => { card.appendChild(el('h4', '', esc(s.s))); s.items.forEach(it => { const n = sel.get(it) || 0, off = it.day && h >= 15, b = el('button', 'vn-item' + (n ? ' on' : '') + (off ? ' off' : ''), `<div class="l">${esc(it.n)}<i></i><span>${it.p ? G.price(it.p * (G.business?.priceAt?.(d.id) || 1)) : '—'}</span></div><small>${esc(off ? 'Sold out since noon.' : it.d || '')}</small>`); b.type = 'button'; b.dataset.n = n;
        if (!off) b.addEventListener('click', () => { const k = sel.get(it) || 0; if (k >= (opts.max || 2)) sel.delete(it); else sel.set(it, k + 1); draw(); b.focus?.(); }); card.appendChild(b); }); });
      const foot = el('div', 'vn-foot'); if (party.length) foot.appendChild(el('div', 'who', party.map(x => `${esc(x.p.short)} will have ${esc(x.items.map(i => i.n.replace(/^An? /, 'the ').replace(/^(\w)/, c => c.toLowerCase())).join(' and '))}.`).join(' ')));
      const r2 = el('div', 'row2', `<span class="tot">${sel.size ? 'Yours: ' + G.price(total()) : 'Tap what you\'d like'}</span>`); const ok = el('button', 'btn primary', esc(opts.okText || 'Order')); ok.type = 'button'; ok.disabled = !sel.size && !party.length; ok.addEventListener('click', () => { const out = []; for (const [it, n] of sel) for (let k = 0; k < n; k++) out.push(it); ui.close(); opts.onOrder?.(out); }); r2.appendChild(ok); foot.appendChild(r2); card.appendChild(foot);
      card.querySelector('.x').addEventListener('click', () => { ui.close(); opts.onCancel?.(); }); };
    draw(); sheet(card); }

  // ---- the bill ----
  function bill(d, lines, party, onPay) { const tier = d.tier || 2, sub = lines.reduce((a, l) => a + l.p, 0); let tip = tier >= 3 ? 20 : tier === 2 ? 15 : 15, who = 'me';
    const card = el('div', 'vn-card vn-bill t' + tier), rich = party.filter(x => (x.money || 0) > sub * 3 && G.social.rel(x.id, me().id).f >= 15);
    // EASE: whoever invited you (a note, a love note, their plan) offers to pay: 'Who pays' starts on them, and they say so
    let hostLine = ''; const host = G.ease?.hostOf?.(party, sub * 1.25); if (host) { who = 'them'; const i = rich.indexOf(host); if (i >= 0) rich.splice(i, 1); rich.unshift(host); hostLine = G.ease.treatLine(host); }
    const draw = () => { const t = Math.round(sub * tip / 100), mine = who === 'split' ? Math.round((sub + t) / (party.length + 1)) : who === 'me' ? sub + t : 0;
      card.innerHTML = `<h2>${esc(G.business?.nameOf?.(d.id) || d.name)}</h2><div class="orn">${esc(clock.weekdayName())} · ${esc(clock.clockStr())}</div>${lines.map(l => `<div class="ln"><span>${esc(l.n)}${l.who ? ` <small style="opacity:.6">· ${esc(l.who)}</small>` : ''}</span><span>${l.p ? G.price(l.p) : '—'}</span></div>`).join('')}
        <div class="ln sub"><span>Gratuity, ${tip}%</span><span>${G.price(t)}</span></div><div class="ln tot"><span>Total</span><span>${G.price(sub + t)}</span></div>
        <h5>A tip</h5><div class="vn-chips" data-g="tip">${[0, 15, 20, 25].map(v => `<button type="button" data-v="${v}" class="${v === tip ? 'on' : ''}">${v ? v + '%' : 'None'}</button>`).join('')}</div>
        ${party.length ? `<h5>Who pays</h5><div class="vn-chips" data-g="who"><button type="button" data-v="me" class="${who === 'me' ? 'on' : ''}">My treat</button><button type="button" data-v="split" class="${who === 'split' ? 'on' : ''}">Split it</button>${rich.length ? `<button type="button" data-v="them" class="${who === 'them' ? 'on' : ''}">${host === rich[0] ? `${esc(rich[0].short)}'s treat` : `Let ${esc(rich[0].short)} get it`}</button>` : ''}</div>${hostLine && who === 'them' ? `<p class="vn-say"><b>${esc(host.short)}</b> ${esc(hostLine)}</p>` : ''}` : ''}
        <div class="vn-foot"><div class="row2"><span class="tot">You pay ${G.price(mine)}</span><button class="btn primary" type="button" data-first data-pay>Pay</button></div></div>`;
      card.querySelectorAll('[data-g="tip"] [data-v]').forEach(b => b.addEventListener('click', () => { tip = +b.dataset.v; draw(); }));
      card.querySelectorAll('[data-g="who"] [data-v]').forEach(b => b.addEventListener('click', () => { who = b.dataset.v; draw(); }));
      card.querySelector('[data-pay]').addEventListener('click', () => { if (who !== 'them' && !G.state.cheats?.money && me().money < mine) return G.toast('Not enough money', `You have ${G.money(me())}.`); ui.close(); onPay({ tip, tipAmt: t, who, mine, total: sub + t, payer: who === 'them' ? rich[0] : null }); }); };
    draw(); sheet(card); }

  // ---- you, at the table ----
  const dining = (() => {
    let P = null, greeted = null;
    const sayAs = (who, words, k, vars = {}) => { const all = [].concat(words?.[k] || []), fit = all.filter(t => !G.social?.sensible || G.social.sensible(t, who, { places: false })); // TALK: what fits the hour (no "Are you lunching?" at nine at night)
      return fill(lineText(pick(fit.length ? fit : all.filter(t => lineHourOk(t, G.clock.hour())))) || '', { name: me().short, /* LINES: a line tagged for another hour (core/util.js) is never the fallback */ n: vars.n || 1, who: vars.who || '', place: vars.place || '' }); };
    const company = () => Object.values(G.people).filter(p => p.follow === me().id && p.scene === me().scene);
    // choose a table for you and whoever's with you: the best one if they know who you are
    function tableFor(d, n, prefer) { const seats = V.freeSeats(d).filter(s => !s.standing || d.kind === 'bar'); if (!seats.length) return null; const by = new Map(); for (const s of seats) { const k = s.table || s; if (!by.has(k)) by.set(k, []); by.get(k).push(s); }
      const m = me(), vip = m.core && (m.money > 15000 || G.social.rel(V.hostOf(d)?.id || '', m.id).f > 30), score = ([t, ss]) => (ss.length >= n ? 0 : 50) + (t === prefer ? -100 : 0) + (vip && t.f?.id === d.best ? -40 : 0) + (!vip && t.f?.id === d.best ? 25 : 0) + Math.hypot(t.x - m.x, t.y - m.y) / 40;
      const [t, ss] = [...by.entries()].sort((a, b) => score(a) - score(b))[0];
      ss.sort((a, b) => (b.top ? 1 : 0) - (a.top ? 1 : 0) || a.px - b.px); // you face out into the room; your company across from you
      const mine = ss[0], rest = ss.slice(1).sort((a, b) => Math.abs(a.px - mine.px) - Math.abs(b.px - mine.px) + (a.top === mine.top ? 30 : 0) - (b.top === mine.top ? 30 : 0));
      if (rest.length < n - 1) { const more = seats.filter(s => s !== mine && !rest.includes(s)).sort((a, b) => Math.hypot(a.px - mine.px, a.py - mine.py) - Math.hypot(b.px - mine.px, b.py - mine.py)); rest.push(...more); }
      return { mine, rest: rest.slice(0, n - 1), best: t.f?.id === d.best }; }
    function seatUs(d, pick0) { const party = company(), t = pick0 || tableFor(d, party.length + 1); if (!t) { G.inner(pick(['Every table is taken. You could wait at the bar.', 'Not a table free. Another time.'])); return false; }
      const m = me(); P = { d, seat: t.mine, party: party.map((p, i) => ({ p, seat: t.rest[i] })).filter(x => x.seat), phase: 'walking', lines: [], best: t.best };
      m.sitting = false; m.pose = 'stand'; const path = findPath(G.scene(m.scene), tileOf(m.x), tileOf(m.y - 4), t.mine.ap[0], t.mine.ap[1]); m.path = path && path.length > 1 ? path.slice(1) : null; if (!m.path) arrive();
      for (const x of P.party) V.walk(x.p, x.seat.ap, () => { V.seatPerson(x.p, x.seat); x.T = V.sitDown(x.p, d, x.seat); x.T.withMe = true; }, d);
      if (t.best) setTimeout(() => G.inner(pick(d.words?.inner || ['Everyone looks up to see who has the window.'])), 900); return true; }
    function arrive() { const m = me(), d = P.d; V.seatPerson(m, P.seat); P.phase = 'seated';
      const T = P.T = V.sitDown(m, d, P.seat, { cb: { onArrive: (T, done) => { P.done = done; order(); }, onServed: () => served(), onAbandon: () => abandon() } }); T.player = true; T.minutes = 999;
      for (const x of P.party) if (!x.T) { V.seatPerson(x.p, x.seat); x.T = V.sitDown(x.p, d, x.seat); x.T.withMe = true; }
      if (d.kind === 'counter' && P.preordered) { T.items = P.preordered.map(it => ({ it })); P.ordered = P.preordered; } V.serve(T); }
    // the waiter is here: the card
    function order(only, title) { const d = P.d, party = P.party.map(x => ({ p: x.p, items: x.wants ||= V.choose(d, x.p, { drinkOnly: d.kind === 'bar' }) }));
      const w = P.T.waiter; if (w) G.say(w, sayAs(w, d.words, P.lines.length ? 'order' : 'seat'));
      menuCard(d, { party: only ? [] : party, only, title, onOrder: items => { if (!items.length && !party.length) return; P.ordered = [...(P.ordered || []), ...items]; P.T.items.push(...items.map(it => ({ it }))); if (!only) for (const x of P.party) { x.T.items = x.wants.map(it => ({ it })); x.T.phase = 'ordered'; }
        P.lines.push(...items.map(it => ({ n: it.n, p: Math.round(it.p * (G.business?.priceAt?.(d.id) || 1)) })), ...(only ? [] : P.party.flatMap(x => x.wants.map(it => ({ n: it.n, p: Math.round(it.p * (G.business?.priceAt?.(d.id) || 1)), who: x.p.short, of: x.p })))));
        if (d.kind === 'bar') { const tot = P.lines.slice(P.paidLines || 0).reduce((a, l) => a + l.p, 0); if (!V.pay(tot)) { P.lines.length = P.paidLines || 0; P.T.items = P.T.items.filter(x => !items.includes(x.it)); return; } P.paidLines = P.lines.length; G.business?.sale?.(d.id, tot, me()); }
        P.phase = 'ordered'; const w = P.T.waiter; if (w) G.say(w, sayAs(w, d.words, 'order')); if (P.done) { const f = P.done; P.done = null; f(); } else { P.T.phase = 'waiting'; V.serve(P.T); } },
        onCancel: () => { if (P.done) { const w = P.T.waiter; P.cancelled = P.done; P.done = null; if (w) { V.release(w); P.T.waiter = null; } } } }); }
    function served() { const d = P.d; P.phase = 'served'; for (const x of P.party) if (x.T && x.T.items.length) { x.T.phase = 'served'; x.T.until = 1e12; }
      const w = P.T.waiter; if (w) G.say(w, sayAs(w, d.words, 'serve')); setTimeout(() => mealBox(), 700); }
    function mealBox() { if (!P || P.phase !== 'served' || ui.blocking()) return; const d = P.d, mine = P.T.items.filter(x => !x.eaten), food = mine.filter(x => !x.it.glass), drinks = mine.filter(x => x.it.glass);
      const what = mine.map(x => x.it.n.replace(/^An? /, 'the ').replace(/^(\w)/, c => c.toLowerCase())).join(' and ') || 'it';
      const text = fill(pick(food.length ? ['{what}, in front of you. It looks like a photograph of itself.', 'Here it is: {what}. You could cry. You might.', '{What} {arrive}, and for a moment nobody talks.'] : ['{What}, cold and beautiful.', 'The glass sweats in your hand.']), { what, What: what[0].toUpperCase() + what.slice(1), arrive: mine.length > 1 ? 'arrive' : 'arrives' });
      ui.choose(d.name, text, [{ t: food.length ? (P.party.length ? 'Eat, and talk' : 'Eat, slowly') : 'Drink it', f: () => eat() }, ...(d.kind !== 'counter' ? [{ t: 'Order something else', f: () => order(null, 'Anything else?') }] : []), { t: 'Leave it for a moment', f: () => {} }]); }
    function eat() { const d = P.d, m = me(), mine = P.T.items.filter(x => !x.eaten), party = P.party, food = mine.filter(x => !x.it.glass);
      const mins = (food.length ? ({ 3: 70, 2: 35, 1: 25 }[d.tier] || 35) : 20) + party.length * 10, lines = party.length ? (G.social.exchange?.(party[0].p, m, true) || []) : [];
      ui.fade(() => { G.state.time += mins; let fd = 0, md = 0;
        for (const x of mine) { const it = x.it; fd += it.food || 0; md += it.mood || 3; if (it.energy) m.energy = clamp(m.energy + it.energy, 0, 100); if (it.hangover) m.hangover = Math.max(0, m.hangover - it.hangover); x.eaten = true; }
        G.feed(m, fd); m.mood = clamp(m.mood + md + party.length * 6 + (d.tier >= 3 ? 4 : 0), 0, 100); if (food.length) m.hangover = Math.max(0, m.hangover - 10);
        for (const x of party) { G.social.bump(x.p.id, m.id, 3 + (d.tier >= 3 ? 2 : 0), G.planTag?.(x.p, m) === 'date' ? 3 : 0); G.feed(x.p, 40); x.T.items.forEach(i => i.eaten = true); x.T.phase = 'eaten'; G.memory?.note?.(x.p.id, 'dined', { place: d.name }); }
        P.T.phase = 'eaten'; P.phase = 'eaten'; if (party.length) G.skills?.practise?.('charm', 1); },
      () => { for (const x of mine) if (x.it.glass && x.it.drink) G.buy({ kind: 'drink', price: 0, name: x.it.n, strength: x.it.drink }); afterBox(lines); }); }
    function afterBox(lines) { const d = P.d, party = P.party; const go = () => { if (!P) return; const sweet = d.kind === 'restaurant' && !P.sweet && (d.menu || []).some(s => /sweet|after/i.test(s.s));
      ui.choose(d.name, party.length ? pick([`${party[0].p.short} leans back. "That was the best thing that's happened all week."`, 'The candles have burned down an inch. Nobody wants to be the one to say it\'s late.', `${party[0].p.short} steals the last of yours. You let them.`]) : pick(['The plate is clean. So, for a moment, is your conscience.', 'You sit a while and watch the room.']),
        [...(sweet ? [{ t: 'Something sweet', f: () => { P.sweet = 1; order(s => /sweet|after/i.test(s.s), 'Something sweet'); } }] : []), ...(d.kind === 'bar' || d.kind === 'diner' ? [{ t: 'Another round', f: () => order(s => s.drinks, 'Another?') }] : []),
          { t: d.kind === 'bar' ? 'Settle up and go' : 'The bill, please', f: () => askBill() }, { t: 'Sit a while longer', f: () => {} }]); };
      if (lines.length && party[0]) ui.converse(party[0].p, 'smile', lines.map(([w, t]) => [w ? 1 : 0, t]), [{ t: 'Go on', f: () => { ui.close(); setTimeout(go, 100); } }]); else go(); }
    function askBill() { const d = P.d, lines = P.lines.slice(P.paidLines || 0), party = P.party.map(x => x.p);
      if (!lines.length) return leave(); const w = V.waiterOf(d); if (w) G.say(w, sayAs(w, d.words, 'bill'));
      bill(d, lines, party, r => { const m = me(), waiter = P.T.waiter || V.staffOf(d)[0];
        if (r.who === 'them' && r.payer) { r.payer.money = Math.max(0, r.payer.money - r.total); G.memory?.note?.(r.payer.id, 'they_paid', { place: d.name }); G.social.bump(r.payer.id, m.id, 1); G.inner(`${r.payer.short} has already signed for it before you can reach for your bag.`); }
        else { if (!G.state.cheats?.money) m.money -= r.mine; if (r.who === 'split') for (const x of party) { x.money = Math.max(0, (x.money || 0) - r.mine); G.memory?.note?.(x.id, 'went_dutch', { place: d.name }); }
          if (r.who === 'me') for (const x of party) { G.memory?.note?.(x.id, 'treated', { place: d.name }); G.social.bump(x.id, m.id, 5); } }
        G.business?.sale?.(d.id, r.total, m); if (waiter) { G.memory?.note?.(waiter.id, r.tip >= 15 ? 'tipped' : 'stiffed', { place: d.name }); G.social.bump(waiter.id, m.id, r.tip >= 15 ? 3 : -3); }
        P.paidLines = P.lines.length; P.paid = true; const tw = r.tip >= 15 ? d.words?.tipYes : d.words?.tipNo; G.toast('Paid', `${G.price(r.who === 'them' ? 0 : r.mine)}${r.tipAmt ? ` with a ${r.tip}% tip` : ''}`); if (tw) setTimeout(() => G.inner(tw), 600);
        setTimeout(() => leaveBox(), 900); }); }
    function leaveBox() { if (!P) return; ui.choose(P.d.name, pick(['Your coat appears as if by magic.', 'The table is cleared around you with great tact.']), [{ t: 'Leave', f: () => leave() }, { t: 'Stay a little longer', f: () => {} }]); }
    function leave(quiet) { if (!P) return; const m = me(), d = P.d; for (const x of [P, ...P.party]) { const T = x.T; if (T && V.live()[T.seat.key] === T) { T.phase = 'eaten'; T.items.forEach(i => i.eaten = true); V.clearTable(T); } }
      for (const x of P.party) V.release(x.p); V.unperch(m); m.sitting = false; m.pose = 'stand'; const ap = P.seat.ap; if (ap && !quiet) { m.x = ap[0] * 16 + 8; m.y = ap[1] * 16 + 12; } P = null; if (!quiet) G.sound?.ui?.('close'); }
    function abandon() { if (!P) return; const unpaid = P.lines.slice(P.paidLines || 0).reduce((a, l) => a + l.p, 0); const d = P.d;
      if (unpaid > 0) { if (!G.state.cheats?.money) me().money -= unpaid; const w = P.T.waiter || V.staffOf(d)[0]; if (w) G.memory?.note?.(w.id, 'stiffed', { place: d.name }); G.toast('Put on your account', `${G.price(unpaid)} at ${d.name}. No tip.`); }
      for (const x of P.party) V.release(x.p); V.unperch(me()); P = null; }
    // a counter: order, pay, then eat it here or take it to a table
    function counter(d) { menuCard(d, { okText: 'Order and pay', onOrder: items => { const tot = items.reduce((a, it) => a + Math.round(it.p * (G.business?.priceAt?.(d.id) || 1)), 0); if (!items.length || !V.pay(tot)) return; G.business?.sale?.(d.id, tot, me()); const k = V.keeperOf?.(d) || V.staffOf(d)[0]; if (k) G.say(k, sayAs(k, d.words, 'order'));
      const seats = V.freeSeats(d).filter(s => !s.standing);
      if (!d.standing && seats.length) ui.choose(d.name, d.brought ? 'Somebody will bring it over to you.' : 'Here you are. Take it to a table?', [{ t: d.brought ? 'Find somewhere to sit' : 'Take it to a table', f: () => { if (seatUs(d)) { P.preordered = items; P.lines = items.map(it => ({ n: it.n, p: Math.round(it.p * (G.business?.priceAt?.(d.id) || 1)) })); P.paidLines = P.lines.length; P.paid = true; } } }, { t: 'Have it standing up', f: () => standing(d, items) }]);
      else standing(d, items); } }); }
    function standing(d, items) { const m = me(); ui.fade(() => { G.state.time += 12; let f = 0, md = 0; for (const it of items) { f += it.food || 0; md += it.mood || 3; if (it.energy) m.energy = clamp(m.energy + it.energy, 0, 100); if (it.hangover) m.hangover = Math.max(0, m.hangover - it.hangover); } G.feed(m, f); m.mood = clamp(m.mood + md, 0, 100); },
      () => { for (const it of items) if (it.drink) G.buy({ kind: 'drink', price: 0, name: it.n, strength: it.drink }); if (!items.some(it => it.drink)) G.inner(pick(d.words?.serve ? [`${items[0].n}. Gone in a minute, and worth every one.`, 'It melts down your wrist before you\'ve finished paying.'] : ['A small, perfect pleasure.'])); }); }
    // what the chip offers
    function acts(d) { if (P && P.d === d) { const a = []; if (P.phase === 'walking') return [{ t: 'Sit down', f: () => { if (P) { me().path = null; arrive(); } } }];
        if (P.phase === 'seated' && !P.T.waiter) a.push({ t: 'Call the waiter', p: 1, f: () => { if (P.cancelled) { const f = P.cancelled; P.cancelled = null; P.done = f; order(); } else { P.T.phase = 'waiting'; V.serve(P.T); } } });
        if (P.phase === 'served') a.push({ t: 'Your table…', p: 1, f: () => mealBox() }); if (P.phase === 'eaten') a.push({ t: 'Your table…', p: 1, f: () => afterBox([]) }); if (!P.paid && P.lines.length > (P.paidLines || 0)) a.push({ t: 'The bill', f: () => askBill() }); if (P.paid || !P.lines.length) a.push({ t: 'Leave the table', f: () => leave() }); return a; }
      if (d.kind === 'restaurant') return [{ t: company().length ? `A table for ${company().length + 1}` : 'Ask for a table', p: 1, f: () => greet(d, true) }];
      if (d.kind === 'counter') return [{ t: 'Order', p: 1, f: () => counter(d) }];
      return [{ t: d.kind === 'bar' ? 'Sit and order' : 'Grab a booth', p: 1, f: () => seatUs(d) }]; }
    // the host at the door
    function greet(d, asked) { const host = V.hostOf(d), n = company().length + 1, words = d.words || {}, line = sayAs(host, words, 'greet', { n });
      const choices = [{ t: n > 1 ? `A table for ${n}, please` : 'A table for one, please', f: () => { ui.close(); const t = tableFor(d, n); if (t?.best) G.say(host || me(), pick(words.best || [])); seatUs(d, t); } }, { t: 'Just looking', f: () => ui.close() }];
      if (G.work?.offerHere?.(d.id)) choices.splice(1, 0, { t: 'Ask about work here', f: () => { ui.close(); G.work.ask(G.work.offerHere(d.id)); } });
      if (host) ui.converse(host, 'smile', [line], choices); else ui.choose(d.host ? d.host[0].toUpperCase() + d.host.slice(1) : d.name, line, choices.map(c => ({ t: c.t, f: () => c.f() }))); }
    function tick(dt) { const m = me(), d = V.here();
      if (P) { if (P.phase === 'walking') { const ap = P.seat.ap; P.stuck = (P.stuck || 0) + 1; if (!m.path?.length && Math.hypot(m.x - (ap[0] * 16 + 8), m.y - (ap[1] * 16 + 12)) < 12) arrive(); else if (!m.path?.length && (m.moving || P.stuck > 400)) { for (const x of P.party) V.release(x.p); P = null; } }
        else if (!m.sitting) { const sc = G.scene(m.scene), ap = P.seat.ap; if (sc && ap && sc.solid[tileOf(m.y - 4)]?.[tileOf(m.x)] !== false) { m.x = ap[0] * 16 + 8; m.y = ap[1] * 16 + 12; } // stood up inside the table: step out beside it
          if (Math.hypot(m.x - P.seat.px, m.y - P.seat.py) > 44 || !V.inside(P.d, m)) { if (!P.paid && P.lines.length > (P.paidLines || 0)) abandon(); else leave(true); } } }
      if (d !== greeted) { greeted = d; if (d && d.type === 'menu' && !G.work?.servingAt?.(d.id) && !P) setTimeout(() => { if (V.here() !== d || P || ui.blocking()) return; if (!V.openAt(d)) return G.inner(d.words?.closed || 'Closed.');
        if (d.kind === 'restaurant') return greet(d); const s = V.hostOf(d) || V.keeperOf?.(d); if (s) G.say(s, sayAs(s, d.words, 'greet', { n: company().length + 1 })); else if (d.words?.inner) G.inner(pick(d.words.inner)); }, 1300);
        if (d && d.type === 'store' && V.openAt(d)) setTimeout(() => { const k = V.keeperOf(d); if (k && V.here() === d) G.say(k, pick(d.hello || [])); }, 1200); } }
    function tapSeat(d, o) { if (P && P.d === d) { const a = acts(d)[0]; a?.f(); return true; } const obj = o.obj || o;
      if (d.kind === 'counter' && (obj.t === 'pastry_case' || obj.t === 'counter' || obj.f?.id === d.counter)) { counter(d); return true; }
      const seats = V.freeSeats(d).filter(s => !s.standing || d.kind === 'bar'); let mine = seats.filter(s => s.table === obj || (o.kind === 'prop' && Math.hypot(s.px - o.x, s.py - o.y) < 20)); if (!mine.length && CHAIR(obj)) mine = seats.filter(s => Math.hypot(s.px - (obj.x + 8), s.py - obj.y) < 22);
      if (!mine.length) { G.inner(pick(['Somebody is already sitting there.', 'That table\'s taken.'])); return true; }
      if (d.kind === 'restaurant' && !P && V.hostOf(d)) { greet(d); return true; } // you wait to be seated
      const party = company(), m = me(); mine.sort((a, b) => Math.hypot(a.px - m.x, a.py - m.y) - Math.hypot(b.px - m.x, b.py - m.y)); const t = tableFor(d, party.length + 1, mine[0].table) || { mine: mine[0], rest: [] };
      if (d.kind === 'counter') P = null; seatUs(d, t); return true; }
    const CHAIR = obj => ['chair', 'stool', 'armchair'].includes(obj.t);
    function labelFor(d, o) { if (P && P.d === d) return acts(d)[0]?.t || null; const obj = o.obj || o; if (d.kind === 'counter' && (obj.t === 'pastry_case' || obj.t === 'counter' || obj.f?.id === d.counter)) return 'Order at the counter';
      return d.kind === 'restaurant' ? 'Ask to be seated' : d.kind === 'bar' ? 'Sit and order a drink' : 'Sit down'; }
    return { acts, tick, tapSeat, labelFor, greet, counter, session: () => P, leave };
  })();
  G.dining = dining;

  // ---- a shoot: the photographer calls it, you strike it, the flash goes ----
  const POSES = [['Over the shoulder', 'Turn away. Now look back at me, over the shoulder.', 'scaleX(-1) rotate(-3deg)'], ['Chin down', 'Chin down. Eyes up. Like you know something.', 'translateY(5px) rotate(2deg)'],
    ['Lean in', 'Lean in to me. Closer. Closer than that.', 'rotate(-6deg) scale(1.04)'], ['Hand on the hip', 'Hand on the hip, weight back. Bored. More bored.', 'rotate(4deg) scale(1.02)'],
    ['Walk to me', 'Walk to me. Don\'t smile. Don\'t you dare smile.', 'scale(1.1) translateY(6px)'], ['Look away', 'Look out of the window. Forget I\'m here.', 'scaleX(-1) rotate(2deg)'], ['Laugh', 'Now laugh. A real one. Think of something filthy.', 'rotate(-2deg) translateY(-6px)']];
  function shoot(s, done) { const m = me(), node = el('div', 'vn-pose'), set = el('div', 'set'), fig = el('div', 'fig'), fc = G.figure?.(m, G.outfitOf?.(m), 4); if (fc) fig.appendChild(fc);
    const call = el('div', 'call'), opts = el('div', 'opts'), flash = el('div', 'flash'), timer = el('div', 'timer', '<u></u>'), score = el('div', 'score');
    set.append(fig, call, timer, opts, flash, score); node.appendChild(set); sheet(node); const N = 6, sk = G.skills?.level?.(m, 'modelling') || 0, secs = 4.2 + sk * .25; let k = 0, hit = 0, raf = 0;
    const next = () => { cancelAnimationFrame(raf); if (k >= N) { call.innerHTML = `<b>${esc(s.j.name)}</b>${hit >= 5 ? 'That\'s the one. That\'s the one I\'ll print.' : hit >= 3 ? 'Good. We have something.' : 'We\'ll fix it in the darkroom.'}`; opts.innerHTML = ''; const b = el('button', 'btn primary', 'Done'); b.type = 'button'; b.addEventListener('click', () => { ui.close(); done({ done: hit, of: N }); }); opts.appendChild(b); b.focus(); return; }
      const want = POSES[(strHash(s.id + s.day + k) + k * 3) % POSES.length], others = POSES.filter(p => p !== want).sort(() => Math.random() - .5).slice(0, 2), list = [want, ...others].sort(() => Math.random() - .5); k++;
      call.innerHTML = `<b>${esc(G.people[s.j.boss]?.short || 'The photographer')} · ${k} of ${N}</b>“${esc(want[1])}”`; score.textContent = `${hit} kept`;
      opts.innerHTML = ''; list.forEach(p => { const b = el('button', 'btn', esc(p[0])); b.type = 'button'; b.addEventListener('click', () => answer(p === want, p)); opts.appendChild(b); });
      const t0 = performance.now(), u = timer.querySelector('u'); const run = () => { const f = 1 - (performance.now() - t0) / 1000 / secs; u.style.width = Math.max(0, f * 100) + '%'; if (f <= 0) return answer(false, null); raf = requestAnimationFrame(run); }; raf = requestAnimationFrame(run); };
    const answer = (ok, p) => { cancelAnimationFrame(raf); opts.querySelectorAll('button').forEach(b => b.disabled = true); if (p) fig.style.transform = `translateX(-50%) ${p[2]}`;
      if (ok) { hit++; flash.classList.add('on'); G.sound?.ui?.('chime'); setTimeout(() => flash.classList.remove('on'), 60); } else call.innerHTML += `<br><small style="font-size:16px;opacity:.7">${p ? 'No. No, no.' : 'Too slow, darling.'}</small>`;
      setTimeout(() => { fig.style.transform = 'translateX(-50%)'; next(); }, ok ? 900 : 1200); };
    fig.style.transform = 'translateX(-50%)'; next(); }

  // ---- the diary: shifts by the hour and in the week ahead, your jobs, what's yours ----
  const hourOf = t => { const m = /(\d+)(?::(\d+))?\s*(am|pm)/i.exec(t || ''); if (!m) return 99; let h = +m[1] % 12 + (m[3].toLowerCase() === 'pm' ? 12 : 0); return h + (+m[2] || 0) / 60; };
  function diary(pane) { const W = G.work; if (!W) return; const today = clock.dayIndex(), h3s = [...pane.querySelectorAll('h3')];
    const todayH = h3s.find(h => /^Today/.test(h.textContent)), rows = W.diaryRows(today);
    if (todayH && rows.length) { let list = todayH.nextElementSibling; if (!list || !list.classList.contains('list')) { const n = el('div', 'list'); if (list && list.tagName === 'P') list.replaceWith(n); else todayH.after(n); list = n; }
      for (const r of rows) { const j = W.jobs[r.id], pl = G.places[j.place], row = el('div', 'row', `<span><b>${esc(r.t)}</b><br><small>${esc(r.s)}${r.done ? ' · done' : ''}</small></span><span style="display:flex;gap:8px;align-items:center"><small>${esc(hh(r.h))}</small>${pl && !r.done ? '<button class="btn" type="button">Go</button>' : ''}</span>`);
        row.querySelector('button')?.addEventListener('click', () => { ui.close(); G.goTo(pl.scene, pl.id); }); const after = [...list.children].find(c => hourOf(c.lastElementChild?.querySelector?.('small')?.textContent) > r.h); list.insertBefore(row, after || null); } }
    [...pane.querySelectorAll('.wk')].forEach((wk, k) => { const rs = W.diaryRows(today + k + 1); if (!rs.length) return; const quiet = wk.querySelector('div small'); if (wk.children.length === 2 && quiet && /quiet/i.test(quiet.textContent)) quiet.parentElement.remove();
      for (const r of rs) { const line = el('div', '', `<small>${esc(hh(r.h))}</small> ${esc(r.t)} <small>· ${esc(r.s)}</small>`); const after = [...wk.querySelectorAll('div')].find(c => hourOf(c.querySelector('small')?.textContent) > r.h); wk.insertBefore(line, after || null); } });
    const jobs = Object.entries(W.mine()); if (jobs.length) { const box = el('div', ''); box.innerHTML = `<h3>Work</h3><div class="list">${jobs.map(([id, J]) => { const j = W.jobs[id], n = W.nextShift(j), r = W.rankOf(id); return `<div class="row"><span><b>${esc(r[0])}</b> <small>· ${esc(j.name)}</small><br><small>${esc(G.price(r[1]))} a shift · ${J.shifts} worked${J.strikes ? ` · ${J.strikes} missed` : ''}${n ? ` · next ${esc(G.when(n.a))}` : ''}</small></span><button class="btn" type="button" data-quit="${id}">Quit</button></div>`; }).join('')}</div>`;
      box.querySelectorAll('[data-quit]').forEach(b => b.addEventListener('click', () => { W.quit(b.dataset.quit); ui.openNotes('plans'); })); pane.appendChild(box); }
    G.business?.diary(pane); }

  return { chip, providers, store, menuCard, bill, panel, sheet, icon, portraitThumb, shoot, diary };
}
