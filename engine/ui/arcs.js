// ARCS on screen: the things their summers leave in the world (a hull on trestles, a card in a shop window, a manuscript on a
// desk), drawn into the depth-sorted list and looked at with E (or from the menu of the piece they sit on); and the town's
// view of you, in words, at the top of the People panel. World-agnostic: what a thing is called and says is world data
// (world.arcs: props); here are only the painters, by kind. Joins through hooks: draw, act, hint, menu.
import { TS, fill, esc } from '../core/util.js';

export function makeArcsUI(G) {
  const A = G.arcs; if (!A) return null; const W = G.world.arcs?.words || {};
  // ---- where a prop stands: on (or by) a piece of furniture, by a building's door outdoors, on a tile, at a place ----
  function at(pr, sc) {
    if (pr.near) { const o = sc.objects.find(q => q.kind === 'furniture' && (q.f?.id === pr.near || q.f?.name === pr.near)); if (!o) return null; const w = (o.f.w || 1) * TS;
      return { x: o.x + w / 2 + (pr.dx || 0) * TS, y: o.y + (pr.dy || 0) * TS - (pr.on ? (pr.lift ?? 7) : 0), z: o.y + .6 + (pr.dy || 0) * TS, obj: o }; }
    if (pr.door) { const d = (sc.doors || []).find(q => q.to === pr.door); if (!d) return null; const x = (d.x + .5 + (pr.dx || 0)) * TS, y = (d.y + (pr.dy ?? 0)) * TS; return { x, y, z: y + (pr.zb || 0) }; }
    if (pr.tile) { const x = (pr.tile[0] + .5) * TS, y = (pr.tile[1] + 1) * TS - 2; return { x, y, z: y }; }
    if (pr.place) { const pl = G.places[pr.place], q = pl?.spots?.map(s => (Array.isArray(s) ? s : sc.spots?.[s])).find(Boolean); if (!q) return null; const x = (q[0] + .5 + (pr.dx || 0)) * TS, y = (q[1] + 1 + (pr.dy || 0)) * TS; return { x, y, z: y }; }
    return null; }
  let cache = { sc: null, t: 0, list: [] };
  const here = () => { const sc = G.scene(G.here()), t = performance.now(); if (!sc) return []; if (cache.sc !== sc.id || t - cache.t > 1000) { cache = { sc: sc.id, t, list: A.props(sc.id).map(pr => ({ pr, p: at(pr, sc) })).filter(x => x.p) }; } return cache.list; };
  const near = (me, dist = 18) => { if (!me || me.moving) return null; let best = null, bd = dist; for (const x of here()) { if (x.p.obj && x.pr.menu !== false) continue; const d = Math.hypot(x.p.x - me.x, x.p.y - me.y); if (d < bd) { bd = d; best = x; } } return best; };
  const look = pr => G.ui.look(pr.name, pr.look || pr.desc || '', []);
  const thing = pr => { const n = pr.name || 'it'; return pr.proper ? n : n.charAt(0).toLowerCase() + n.slice(1); }; // "Look at a hull on trestles"; a name stays a name

  // ---- the painters (world units; the anchor is the foot of the thing) ----
  const R = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  const shadow = (c, x, y, w) => { c.fillStyle = 'rgba(40,28,20,.18)'; c.beginPath(); c.ellipse(x, y, w, w * .28, 0, 0, Math.PI * 2); c.fill(); };
  const PAINT = {
    // a little wooden boat on two trestles, half planked (n: 0..1 how far along)
    hull(c, x, y, p) { const k = p.n ?? .6, col = p.c || '#b07a4a'; shadow(c, x, y, 20); for (const dx of [-11, 9]) { R(c, x + dx, y - 9, 2, 9, '#6a4a32'); R(c, x + dx - 2, y - 10, 6, 2, '#7a5a3a'); }
      c.fillStyle = col; c.beginPath(); c.moveTo(x - 18, y - 16); c.quadraticCurveTo(x, y - 4, x + 18, y - 16); c.lineTo(x + 16, y - 19); c.quadraticCurveTo(x, y - 11, x - 16, y - 19); c.closePath(); c.fill();
      c.strokeStyle = '#5a3a22'; c.lineWidth = .6; for (let i = 0; i < 7; i++) { const t = -15 + i * 5; if (i / 7 > k) { c.strokeStyle = '#8a6a4a'; c.beginPath(); c.moveTo(x + t, y - 19); c.lineTo(x + t, y - 9); c.stroke(); } }
      c.strokeStyle = 'rgba(255,240,210,.5)'; c.beginPath(); c.moveTo(x - 15, y - 17.5); c.quadraticCurveTo(x, y - 10, x + 15, y - 17.5); c.stroke(); if (p.c2) { R(c, x + 12, y - 18, 4, 2, p.c2); } },
    // a boat on the water by the dock: a hull, a mast, a furled sail, her name on the transom (too small to read)
    boat(c, x, y, p) { const col = p.c || '#f4efe4'; c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(x, y + 1, 18, 3, 0, 0, Math.PI * 2); c.fill(); c.fillStyle = col; c.beginPath(); c.moveTo(x - 16, y - 6); c.lineTo(x + 16, y - 6); c.lineTo(x + 12, y); c.lineTo(x - 13, y); c.closePath(); c.fill(); R(c, x - 16, y - 7, 32, 1.4, p.c2 || '#8a5a32'); R(c, x - 1, y - 34, 1.4, 28, '#7a5a3a'); c.fillStyle = '#efe6d2'; c.beginPath(); c.moveTo(x, y - 33); c.lineTo(x + 1, y - 8); c.lineTo(x + 12, y - 9); c.closePath(); c.fill(); R(c, x + 9, y - 5, 5, 1.2, '#3a3a40'); },
    // plans pinned or spread: paper with ruled lines and a drawn hull
    plans(c, x, y, p) { R(c, x - 9, y - 7, 18, 7, p.c || '#efe6cf'); c.strokeStyle = 'rgba(40,60,110,.55)'; c.lineWidth = .4; c.beginPath(); c.moveTo(x - 7, y - 4); c.quadraticCurveTo(x, y - 1, x + 7, y - 4); c.stroke(); for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(x - 8, y - 6 + i * 2); c.lineTo(x - 3, y - 6 + i * 2); c.stroke(); } },
    // tins of varnish and a brush
    tins(c, x, y, p) { shadow(c, x, y, 7); for (const [dx, col] of [[-4, p.c || '#b8862e'], [2, p.c2 || '#7a8a6a']]) { R(c, x + dx - 2, y - 6, 5, 6, col); R(c, x + dx - 2, y - 6.5, 5, 1, '#d8d0c0'); } R(c, x + 5, y - 2, 6, 1.2, '#a07040'); R(c, x + 10, y - 2.3, 2, 1.8, '#3a2a1a'); },
    // a stack of typed pages tied with string (n: how many, 0..1)
    papers(c, x, y, p) { const h = 2 + (p.n ?? .5) * 6; R(c, x - 6, y - h, 12, h, '#f6f2e6'); for (let i = 1; i < h; i += 1.2) R(c, x - 6, y - i, 12, .3, 'rgba(120,110,90,.35)'); R(c, x - 6, y - h * .55, 12, .6, p.c || '#a8603a'); R(c, x - .4, y - h, .8, h, p.c || '#a8603a'); },
    // a letter, opened, its envelope beside it
    letter(c, x, y, p) { R(c, x - 6, y - 4, 8, 5, p.c || '#efe8d6'); c.strokeStyle = 'rgba(90,70,50,.5)'; c.lineWidth = .4; c.beginPath(); c.moveTo(x - 6, y - 4); c.lineTo(x - 2, y - 1.5); c.lineTo(x + 2, y - 4); c.stroke(); R(c, x, y - 5, 7, 6, '#fbf8f0'); for (let i = 0; i < 3; i++) R(c, x + 1, y - 4 + i * 1.6, 5, .35, 'rgba(40,40,60,.5)'); },
    // a card or sign with a few words (on a window, an easel or a post)
    sign(c, x, y, p) { const w = p.w || 16, h = p.h || 8, col = p.c || '#f6f0e2'; if (p.post) { R(c, x - .6, y - 14, 1.2, 14, '#5a4a3a'); y -= 12; } else if (p.lift) y -= p.lift; else shadow(c, x, y, w * .4);
      R(c, x - w / 2 - .6, y - h - .6, w + 1.2, h + 1.2, p.c2 || '#3a2a20'); R(c, x - w / 2, y - h, w, h, col); c.fillStyle = p.ink || '#2a2020'; c.font = `${p.size || 3.4}px Georgia, serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
      const L = String(p.label || '').split('\n'); L.forEach((t, i) => c.fillText(t, x, y - h / 2 + (i - (L.length - 1) / 2) * (p.size || 3.4) * 1.15)); },
    // a canvas on a little easel
    canvas(c, x, y, p) { shadow(c, x, y, 7); c.strokeStyle = '#6a4a2a'; c.lineWidth = 1; c.beginPath(); c.moveTo(x - 5, y); c.lineTo(x, y - 20); c.lineTo(x + 5, y); c.moveTo(x, y - 20); c.lineTo(x, y - 2); c.stroke(); R(c, x - 6, y - 19, 12, 10, '#f4efe4'); const cs = p.cs || ['#7aa0c8', '#e8c898', '#c87a6a']; cs.forEach((col, i) => R(c, x - 5, y - 18 + i * 3, 10, 3, col)); R(c, x - 6, y - 9, 12, 1, '#6a4a2a'); },
    // pictures hung in a row (on a wall: drawn up the wall from the anchor)
    paintings(c, x, y, p) { const n = p.count || 3, cs = p.cs || ['#7aa0c8', '#e8c898', '#c87a6a', '#9ab08a'], lift = p.wall ?? 22; for (let i = 0; i < n; i++) { const px = x + (i - (n - 1) / 2) * 9 - 3.5, py = y - lift; R(c, px - .6, py - .6, 8.2, 7.2, '#c8a860'); R(c, px, py, 7, 6, '#f4efe4'); R(c, px + .6, py + .6, 5.8, 2.4, cs[i % cs.length]); R(c, px + .6, py + 3, 5.8, 2.4, cs[(i + 1) % cs.length]); } if (p.card) { R(c, x - 4, y - lift + 9, 8, 2.6, '#fbf8f0'); } },
    // a honey cake on a plate, a fork or two
    cake(c, x, y, p) { c.fillStyle = '#f6f2ea'; c.beginPath(); c.ellipse(x, y - 1, 7, 2.4, 0, 0, Math.PI * 2); c.fill(); for (let i = 0; i < (p.layers || 6); i++) R(c, x - 5, y - 2 - i * 1.1, 10, 1.1, i % 2 ? '#e8b868' : '#c8803a'); if (p.slice) { c.fillStyle = '#f6f2ea'; c.fillRect(x + 2, y - 2 - (p.layers || 6) * 1.1, 3, (p.layers || 6) * 1.1); } for (let i = 0; i < (p.forks ?? 2); i++) R(c, x + 6 + i * 2, y - 2, .6, 3, '#c8c8c8'); },
    // a glass jar of folded notes and coins, a label in tape
    jar(c, x, y, p) { c.fillStyle = 'rgba(210,230,235,.55)'; c.fillRect(x - 3, y - 8, 6, 8); const f = p.n ?? .4; R(c, x - 2.6, y - 8 * f, 5.2, 8 * f, '#8aa060'); R(c, x - 2, y - 8 * f + 1, 2, 1.4, '#c8b060'); R(c, x - 3.2, y - 9, 6.4, 1.2, '#a8a8a8'); R(c, x - 2.4, y - 6, 4.8, 1.6, '#f4ecd0'); },
    // records: a white-label sleeve, a stack
    records(c, x, y, p) { for (let i = 0; i < (p.count || 3); i++) R(c, x - 5 + i * .6, y - 1.2 - i * 1.1, 10, 1, i % 2 ? '#1a1a1e' : '#2a2a30'); R(c, x - 5, y - 9, 9, 9, p.c || '#f4f0e6'); c.fillStyle = '#1a1a1e'; c.beginPath(); c.arc(x - .5, y - 4.5, 2.4, 0, Math.PI * 2); c.fill(); R(c, x - 3, y - 8, 4, .6, p.c2 || '#c84a4a'); },
    // a small painted chest of drawers
    chest(c, x, y, p) { shadow(c, x, y, 9); const col = p.c || '#e8dcc0'; R(c, x - 8, y - 14, 16, 14, col); for (let i = 0; i < 3; i++) { R(c, x - 7, y - 13 + i * 4.4, 14, 3.8, i === (p.open ?? -1) ? '#f8f2e2' : col); R(c, x - 7, y - 9.4 + i * 4.4, 14, .4, 'rgba(60,40,20,.3)'); R(c, x - 1, y - 11.6 + i * 4.4, 2, .8, '#b89050'); } },
    // a clothes rail with a few dresses
    rail(c, x, y, p) { shadow(c, x, y, 12); R(c, x - 12, y - 22, 24, 1, '#b8a070'); R(c, x - 12, y - 22, 1, 22, '#b8a070'); R(c, x + 11, y - 22, 1, 22, '#b8a070'); const cs = p.cs || ['#e88aa8', '#1d1a1c', '#f4efe4', '#c8a040']; cs.forEach((col, i) => { const px = x - 9 + i * 5; c.fillStyle = col; c.beginPath(); c.moveTo(px, y - 21); c.lineTo(px + 3, y - 21); c.lineTo(px + 4, y - 9); c.lineTo(px - 1, y - 9); c.closePath(); c.fill(); }); },
    // a breakfast tray: toast, a cup, a peony
    tray(c, x, y, p) { R(c, x - 8, y - 4, 16, 4, '#d8c8a0'); R(c, x - 7, y - 4, 4, 2, '#e8b868'); c.fillStyle = '#f8f4ec'; c.beginPath(); c.arc(x + 1, y - 3, 1.8, 0, Math.PI * 2); c.fill(); c.fillStyle = p.c || '#f4a8c0'; c.beginPath(); c.arc(x + 5, y - 4, 1.8, 0, Math.PI * 2); c.fill(); },
    // a silver cup
    trophy(c, x, y, p) { R(c, x - 2.5, y - 2, 5, 2, '#7a6a5a'); R(c, x - .6, y - 5, 1.2, 3, '#c8c8c8'); c.fillStyle = p.c || '#dcdcdc'; c.beginPath(); c.moveTo(x - 4, y - 11); c.lineTo(x + 4, y - 11); c.quadraticCurveTo(x + 3.5, y - 5, x, y - 5); c.quadraticCurveTo(x - 3.5, y - 5, x - 4, y - 11); c.fill(); },
    // a suitcase, shut or open
    suitcase(c, x, y, p) { shadow(c, x, y, 8); if (p.open) { R(c, x - 8, y - 4, 16, 4, p.c || '#8a5a3a'); R(c, x - 7, y - 4, 14, 2.4, '#e8dcc8'); R(c, x - 8, y - 9, 16, 5, p.c2 || '#7a4a2a'); } else { R(c, x - 8, y - 9, 16, 9, p.c || '#8a5a3a'); R(c, x - 2, y - 10.4, 4, 1.4, '#3a2a1a'); R(c, x - 8, y - 5, 16, .6, '#c8a860'); } },
    // a china pig, a desk diary with a pencil, a key on a ribbon, a vase of flowers
    pig(c, x, y, p) { c.fillStyle = p.c || '#f4c8d0'; c.beginPath(); c.ellipse(x, y - 3.5, 4.6, 3.2, 0, 0, Math.PI * 2); c.fill(); R(c, x - 3, y - 1, 1.4, 1.4, p.c || '#f4c8d0'); R(c, x + 1.8, y - 1, 1.4, 1.4, p.c || '#f4c8d0'); R(c, x - 1, y - 7, 2, .6, '#5a3a3a'); c.fillStyle = '#e8a8b4'; c.beginPath(); c.arc(x + 4.6, y - 3.8, 1.2, 0, Math.PI * 2); c.fill(); },
    diary(c, x, y, p) { R(c, x - 6, y - 4, 12, 4, p.c || '#2a3a5a'); R(c, x - 5.4, y - 4, 10.8, 3.4, '#f6f0e0'); R(c, x, y - 4, .4, 3.4, 'rgba(0,0,0,.25)'); R(c, x + 1.2, y - 2.6, 3.6, .3, 'rgba(60,60,60,.7)'); R(c, x - 6, y - 1, 9, .9, '#e8c048'); },
    key(c, x, y, p) { R(c, x - 3, y - 1.2, 5, .9, '#c8a848'); c.strokeStyle = '#c8a848'; c.lineWidth = .9; c.beginPath(); c.arc(x - 4, y - .8, 1.4, 0, Math.PI * 2); c.stroke(); c.strokeStyle = p.c || '#c84a5a'; c.beginPath(); c.moveTo(x - 5.4, y - 1); c.quadraticCurveTo(x - 8, y - 4, x - 7, y); c.stroke(); },
    vase(c, x, y, p) { R(c, x - 1.8, y - 5, 3.6, 5, '#e8eef2'); const cs = p.cs || ['#f4a8c0', '#f8f0f4', '#e86a8a']; cs.forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.arc(x - 2.4 + i * 2.4, y - 7 - (i % 2), 1.8, 0, Math.PI * 2); c.fill(); }); },
  };
  G.on('draw', (list, sc) => { if (!sc || sc.id !== G.here()) return; for (const { pr, p } of here()) { const f = PAINT[pr.kind]; if (!f) continue; list.push({ x: p.x, y: p.y, z: p.z, drawPerson: ctx => { ctx.save(); try { f(ctx, p.x, p.y, pr); } finally { ctx.restore(); } } }); } }, { name: 'arcs' });
  G.on('act', () => { const x = near(G.me()); if (!x) return false; look(x.pr); return true; }, { priority: 25, name: 'arcs' });
  G.on('hint', text => { const x = near(G.me(), 16); return x ? fill(W.look || 'Look at {thing}', { thing: thing(x.pr) }) : undefined; }, { priority: 35, name: 'arcs' });
  // a thing on a desk or a shelf: looked at from that piece's own menu
  G.on('menu', (items, o) => { if (!o?.f) return; const mine = here().filter(x => x.p.obj === o && x.pr.menu !== false); if (!mine.length) return; return [...(items || []), ...mine.map(x => ({ t: x.pr.t || fill(W.look || 'Look at {thing}', { thing: thing(x.pr) }), f: () => setTimeout(() => look(x.pr), 30) }))]; }, { priority: -5, name: 'arcs' });

  // ---- the People panel: how the town sees whoever you're playing, in words ----
  const root = document.querySelector('.ui') || document.body;
  function repLine() { const tabs = root.querySelector('.rel .rtabs'); if (!tabs || !root.querySelector('.rel .tool') || root.querySelector('.rel .arcs-rep')) return; const w = A.repWords(); if (!w) return;
    const p = document.createElement('p'); p.className = 'arcs-rep'; p.style.cssText = 'display:block;margin:12px 2px 6px;font-style:italic;font-size:1.02rem;line-height:1.5;color:inherit';
    p.innerHTML = `<span>${esc(w.lead)}</span>${w.circles.map(([n, t]) => `<br><small style="font-size:.86rem;opacity:.72">${esc(n.charAt(0).toUpperCase() + n.slice(1))}: ${esc(t)}</small>`).join('')}`; tabs.after(p); }
  new MutationObserver(() => { try { repLine(); } catch (e) { console.warn('arcs ui', e); } }).observe(root, { childList: true, subtree: true });
  return { props: here, look, repLine };
}
