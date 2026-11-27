// GLAM: the dressing room (your closet, a mix-and-match atelier, looks you've saved), the vanity (make-up looks, hair
// worn up), the hair salon (cuts, colours, a wash and blow-dry), and dressing for where you're going (a gentle "change
// first?" on the way out, or Settings → "Dress for where I'm going" to have it done for you). The words and choices are
// world data (world.glam); bodies and clothes are drawn by render/dress.js, faces, hair and make-up by render/restyle.js.
// State: state.glam.hair[personId] = { src, length, hairDo, dyed } (a cut, hair worn up, a colour); state.settings.autoDress;
// saved looks are ordinary outfits in state.owned (ids 'own_look_…', `look: true`), so the closet and the cheats see them.
import { esc, el, pick, fill, clamp, strHash } from '../core/util.js';
import { outfitColours } from '../render/restyle.js';
import { paintSwatch } from '../render/dress.js';
import { outfitFor } from '../sim/people.js';

const CSS = `
.gl{display:grid;grid-template-columns:minmax(230px,300px) 1fr;gap:20px;align-items:start}
.gl-stage{position:sticky;top:0;display:flex;flex-direction:column;align-items:center;gap:10px;padding:16px 12px 14px;border-radius:24px;
  background:radial-gradient(ellipse at 50% 0%,#fff8f2 0%,#fbe9ea 46%,#f3d8d6 100%);border:1px solid #efd2d2;box-shadow:inset 0 0 0 4px rgba(255,250,246,.6),0 6px 22px rgba(120,60,60,.12)}
.gl-stage::before{content:'';position:absolute;left:14px;right:14px;bottom:14px;height:44px;border-radius:50%;background:radial-gradient(ellipse,rgba(120,60,60,.14),rgba(120,60,60,0) 70%)}
.gl-glass{position:relative;width:100%;display:flex;gap:10px;align-items:flex-end;justify-content:center}
.gl-oval{flex:1 1 auto;max-width:200px;aspect-ratio:5/6;border-radius:50% 50% 46% 46%/42% 42% 58% 58%;overflow:hidden;border:5px solid #e6c47a;box-shadow:0 0 0 1px #b88a3a,0 0 0 7px rgba(255,248,236,.9),0 0 0 8px #d8b066,0 10px 24px rgba(90,50,30,.25);background:#f2e2d8}
.gl-oval canvas{width:100%;height:100%;display:block}
.gl-fig{flex:0 0 auto;width:88px;height:220px;position:relative}
.gl-fig canvas{width:100%;height:100%;display:block}
.gl-turn{display:flex;gap:6px}
.gl-turn button{all:unset;cursor:pointer;font:italic 14px var(--f-body);color:#8a5a5a;padding:2px 9px;border-radius:999px;border:1px solid #ecc8c8;background:rgba(255,252,248,.8)}
.gl-turn button:hover,.gl-turn button:focus-visible{border-color:var(--gold)}
.gl-what{text-align:center;font:600 17px/1.2 var(--f-display);color:var(--ink);margin:0;min-height:2.4em}
.gl-what small{display:block;font:italic 15px var(--f-body);color:var(--ink2);margin-top:3px}
.gl-acts{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
.gl-tabs{display:flex;gap:4px;border-bottom:1px solid var(--line2);margin:0 0 12px;flex-wrap:wrap}
.gl-tabs button{all:unset;cursor:pointer;font:600 16px var(--f-display);color:var(--ink2);padding:8px 14px 9px;border-radius:12px 12px 0 0;position:relative}
.gl-tabs button.on{color:var(--ink)}.gl-tabs button.on::after{content:'';position:absolute;left:12px;right:12px;bottom:-1px;height:2px;background:var(--gold);border-radius:2px}
.gl-tabs button:focus-visible{background:rgba(201,160,90,.12)}
.gl h4{font:600 14px var(--f-display);letter-spacing:.06em;text-transform:uppercase;color:#a07a6a;margin:14px 0 7px}
.gl .chips .chip{font-size:13.5px;padding:5px 12px}
.gl-sw{display:flex;flex-wrap:wrap;gap:12px 16px}
.gl-fam{display:flex;flex-direction:column;gap:5px}.gl-fam small{font:italic 13px var(--f-body);color:var(--ink2)}
.gl-fam div{display:flex;gap:6px}
.gl-dot{all:unset;box-sizing:border-box;width:26px;height:26px;border-radius:50%;cursor:pointer;border:1px solid rgba(70,40,30,.22);box-shadow:inset 0 -3px 6px rgba(0,0,0,.12),inset 0 2px 4px rgba(255,255,255,.5);transition:transform .15s,box-shadow .15s}
.gl-dot:hover,.gl-dot:focus-visible{transform:scale(1.12)}
.gl-dot.on{box-shadow:0 0 0 2px #fffaf2,0 0 0 4px #5a3f3c,inset 0 -3px 6px rgba(0,0,0,.12)}
.gl-pat{display:flex;flex-wrap:wrap;gap:8px}
.gl-pat button{all:unset;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:3px;font:13px var(--f-body);color:var(--ink2)}
.gl-pat canvas{width:40px;height:40px;border-radius:10px;border:1px solid var(--line);box-shadow:0 1px 4px rgba(70,38,28,.1)}
.gl-pat button.on canvas{box-shadow:0 0 0 2px #fffaf2,0 0 0 4px #5a3f3c}.gl-pat button.on{color:var(--ink)}
.gl-slots{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:4px}
.gl-slots button{all:unset;cursor:pointer;font:600 14px var(--f-display);padding:6px 13px;border-radius:12px;background:#fbefe8;color:#7a5050;border:1px solid #f0d4cc}
.gl-slots button.on{background:#5a3f3c;color:var(--paper);border-color:#5a3f3c}.gl-slots button:focus-visible{outline:2px solid var(--gold)}
.gl-foot{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-top:16px;padding-top:12px;border-top:1px solid var(--line2)}
.gl-foot input{font:17px var(--f-body);padding:7px 12px;border-radius:12px;border:1px solid var(--line);background:#fffdf8;color:var(--ink);flex:1 1 180px;min-width:0}
.gl-foot input:focus{outline:none;border-color:var(--gold)}
.gl-list{display:flex;flex-direction:column;gap:7px}
.gl-row{display:flex;gap:12px;align-items:center;background:var(--card);border:1px solid var(--line2);border-radius:14px;padding:8px 12px;cursor:pointer;text-align:left;font:inherit;color:inherit;width:100%;transition:border-color .2s,box-shadow .2s}
.gl-row:hover,.gl-row:focus-visible,.gl-row.on{border-color:var(--gold);outline:none;box-shadow:0 3px 12px rgba(201,160,90,.18)}
.gl-row .sw{display:flex;flex:0 0 auto;width:46px;height:46px;border-radius:12px;overflow:hidden;border:1px solid rgba(70,40,30,.15)}
.gl-row .sw i{flex:1}
.gl-row span{flex:1 1 auto;min-width:0}.gl-row b{font:600 16px var(--f-display)}.gl-row small{display:block;color:var(--ink2);font-size:14.5px;line-height:1.2}
.gl-row em{font:italic 13px var(--f-body);color:#a07a6a;white-space:nowrap}
@media (max-width:720px){.gl-row small{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.gl-row.on small{-webkit-line-clamp:6}} /* WARDROBE: twenty to a closet: two lines each on a phone, all of it on the one chosen */
.gl-row.off{opacity:.72}.gl-row.off:hover,.gl-row.off.on{opacity:1}.gl-list .gl-group{margin:12px 2px 2px}.gl-list .gl-group:first-child{margin-top:0}
.gl-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:8px}
.gl-card{all:unset;box-sizing:border-box;cursor:pointer;display:flex;flex-direction:column;gap:3px;padding:10px 12px;border-radius:16px;background:var(--card);border:1px solid var(--line2);transition:border-color .2s,box-shadow .2s}
.gl-card b{font:600 15.5px var(--f-display);display:flex;align-items:center;gap:7px}.gl-card small{color:var(--ink2);font-size:14px;line-height:1.25}
.gl-card i{width:13px;height:13px;border-radius:50%;flex:0 0 auto;box-shadow:inset 0 -2px 3px rgba(0,0,0,.2)}
.gl-card:hover,.gl-card:focus-visible,.gl-card.on{border-color:var(--gold);box-shadow:0 0 0 2px rgba(201,160,90,.25)}
.gl-bill{margin:12px 0 0;font:italic 16px var(--f-body);color:var(--ink2)}
.gl-note{font:italic 15.5px var(--f-body);color:var(--ink2);margin:6px 0}
@media (max-width:720px){.gl{grid-template-columns:1fr}.gl-stage{top:-22px;z-index:2;flex-direction:row;flex-wrap:wrap;justify-content:center;padding:8px 10px;gap:4px 10px}.gl-stage::before{display:none}.gl-glass{width:auto}.gl-oval{width:104px;border-width:3px}.gl-fig{width:52px;height:130px}.gl-turn{display:none}.gl-what{flex:1 1 140px;min-height:0;font-size:15px;text-align:left}.gl-acts{flex:1 1 100%}.gl-acts .btn{min-height:34px;padding:6px 14px}}
`;

export function makeGlam(G) {
  const ui = G.ui, world = G.world, D = world.glam || {}, state = G.state, clock = G.clock;
  { const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); }
  const S = () => (state.glam ||= {}), HAIR = () => (S().hair ||= {});
  const sources = world.cast?.sources || {}, cast0 = new Map();
  const cap = s => (s ? s[0].toUpperCase() + s.slice(1) : s);
  const div = (cls, html) => el('div', cls, html);
  const free = () => !!state.cheats?.money, pay = (me, n) => { if (free()) return true; if ((me.money || 0) < n) return false; me.money -= n; return true; };

  // ---- a person's hair and lips, applied onto their look (and undone to the painting they started with) ----
  const LIP = Object.fromEntries((D.tune?.lips || []).map(([id, , c]) => [id, c]));
  const lipHex = mk => (mk?.lips && mk.lips !== 'bare' && mk.lips !== 'nude' ? LIP[mk.lips] || null : null);
  function base(p) { if (!cast0.has(p.id)) cast0.set(p.id, { src: p.src, hair: p.def.look?.hair, hairLength: p.def.look?.hairLength }); return cast0.get(p.id); }
  function apply(p) {
    const b = base(p), h = HAIR()[p.id] || {}, look = p.def.look ||= {};
    const src = h.src && sources[h.src] ? h.src : b.src; if (src !== p.src) { p.src = src; G.loadSource?.(src); }
    p.keepHair = !!sources[src]?.keepHair;
    look.hair = h.dyed || b.hair; look.hairLength = 'length' in h ? h.length : b.hairLength;
    const g = { hairDo: canUp(p) && h.hairDo ? h.hairDo : null, dyed: !!h.dyed && canDye(p), lips: lipHex(p.makeup), shortened: 'length' in h && !h.length && b.hairLength === 'long' };
    if (!g.dyed) look.hair = b.hair;
    look.glam = g.hairDo || g.dyed || g.lips || g.shortened ? g : undefined;
  }
  const applyAll = () => { for (const p of Object.values(G.people)) apply(p); G.pcacheClear?.(); };
  const srcMeta = p => G.restyle?.meta?.[p.src] || {};
  // what the salon can do with this head: dye hair it can find; pin up long hair it can find (not on men)
  function canDye(p) { return !!(srcMeta(p).bakedHair || sources[p.src]?.hairMask); }
  function canUp(p) { return p.sex !== 'm' && canDye(p); }
  // hair masks named in cast.json are loaded with the painting
  for (const [n, s] of Object.entries(sources)) if (s.hairMask && G.restyle?.meta?.[n]) G.restyle.meta[n].hairMask = true;
  for (const id in HAIR()) if (!G.people[id]) delete HAIR()[id];
  applyAll();

  // ---- the mirror: a portrait in a gilt oval, and the whole figure walking in place, turning on request ----
  function mirror(who, getOutfit, caption) {
    const stage = div('gl-stage'), glass = div('gl-glass'), oval = div('gl-oval'), fig = div('gl-fig'), pc = document.createElement('canvas'), fc = document.createElement('canvas');
    pc.width = 300; pc.height = 360; fc.width = 176; fc.height = 440; oval.appendChild(pc); fig.appendChild(fc); glass.append(oval, fig); stage.appendChild(glass);
    const turn = div('gl-turn'); turn.innerHTML = ['front', 'side', 'back'].map(d => `<button type="button" data-d="${d}">${{ front: 'Front', side: 'Profile', back: 'Back' }[d]}</button>`).join(''); stage.appendChild(turn);
    const what = el('p', 'gl-what'); stage.appendChild(what);
    let dir = 'front', walkOn = true, sheet = null, frames = null, t0 = performance.now(), pend = 0;
    turn.addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (!b) return; dir = b.dataset.d; walkOn = true; });
    fig.addEventListener('click', () => { walkOn = !walkOn; });
    const redraw = () => { clearTimeout(pend); pend = setTimeout(() => {
      const o = getOutfit(), p = typeof who === 'function' ? who() : who; if (!o) return; const P = G.portrait(p, 'smile', 3, o); const g = pc.getContext('2d'); g.clearRect(0, 0, pc.width, pc.height); if (P) g.drawImage(P, 0, 0, pc.width, pc.height);
      const entry = G.srcs.get(p.src); if (!entry?.ready) { G.loadSource(p.src); setTimeout(redraw, 300); return; }
      sheet = G.restyle.walkSheet(entry.data, outfitColours(p.def.look, o.layers || [], p.wet, p.keepHair)); frames = entry.data.meta.walk.frames;
      const c = caption?.(o); what.innerHTML = c || ''; }, 40); };
    const entryGN = fr => fr.filter(x => x.gait != null && x.dir === 'front').length || 8;
    const loop = now => { if (!stage.isConnected) { if (now - t0 > 1500) return; requestAnimationFrame(loop); return; } t0 = now;
      if (sheet && frames) { const GN = entryGN(frames), k = Math.floor(now / (880 / GN)) % GN, f = (walkOn && frames.find(x => x.key === `gait:${dir}:${k}`)) || frames.find(x => x.key === `stand:${dir}:0`) || frames[0];
        const g = fc.getContext('2d'), base0 = frames.find(x => x.key === 'stand:front:0'), s = (fc.height - 30) / base0.oy;
        g.clearRect(0, 0, fc.width, fc.height); g.fillStyle = 'rgba(110,60,60,.16)'; g.beginPath(); g.ellipse(fc.width / 2, fc.height - 18, 34, 9, 0, 0, 7); g.fill();
        g.imageSmoothingQuality = 'high'; g.save(); g.translate(fc.width / 2, fc.height - 18); if (dir === 'side') g.scale(-1, 1); g.drawImage(sheet, f.x, 0, f.w, f.h, -f.ox * s, -f.oy * s, f.w * s, f.h * s); g.restore(); }
      requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
    return { el: stage, redraw, what };
  }

  // ---- outfits as pieces: an outfit's layers <-> the atelier's choices ----
  const PZ = D.pieces || {}, pieceOf = (slot, id) => (PZ[slot] || []).find(x => x[0] === id), forSex = (list, sex) => (list || []).filter(x => !x[3] || x[3] === sex);
  const colourName = hex => { for (const [, fam] of D.palette || []) for (const [n, c] of fam) if (c.toLowerCase() === String(hex).toLowerCase()) return n; return null; };
  const nearestName = hex => { const [r, g, b] = [1, 3, 5].map(i => parseInt(String(hex).slice(i, i + 2), 16)); let best = null, bd = 1e9; for (const [, fam] of D.palette || []) for (const [n, c] of fam) { const [R, G2, B] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), d = (r - R) ** 2 + (g - G2) ** 2 + (b - B) ** 2; if (d < bd) { bd = d; best = n; } } return best || ''; };
  function fromLayers(layers, sex) {
    const XK = ['texture', 'texC', 'ruffle', 'waist', 'waistC', 'slit', 'tiers', 'overlay', 'train', 'bodice', 'flare', 'cut', 'open', 'cuff', 'piping', 'collarC', 'lapels', 'lapC', 'db', 'square', 'belt', 'oversized', 'cropped', 'band'], x = l => l ? Object.fromEntries(Object.entries(l).filter(([k]) => XK.includes(k))) : {};
    const by = k => layers.find(l => l.k === k), s = { sil: 'sep', keep: layers.filter(l => ['shoulders', 'belt', 'face'].includes(l.k)) }, d = by('dress'), t = by('top'), bo = by('bottom'), sw = by('swimsuit'), ou = by('outer'), sh = by('shoes'), ea = by('earrings'), ne = by('neck'), wr = by('wrist'), ba = layers.find(l => l.k === 'hand' && ['bag', 'clutch', 'shoulder_bag', 'tote', 'basket'].includes(l.type));
    if (sw || (t?.type === 'bikini' && bo?.type === 'bikini') || bo?.type === 'swim_shorts') { s.sil = 'swim'; const x = sw || bo; s.swim = { kind: sw ? 'onepiece' : bo.type === 'swim_shorts' ? 'trunks' : 'bikini', cut: sw?.cut || '', c: x.c, pat: x.pat, patC: x.patC }; }
    else if (d) { s.sil = 'dress'; s.dress = { cut: d.cut || 'sundress', len: d.len || (LONG.has(d.cut) ? 'long' : 'knee'), neck: d.neck || '', sleeves: d.sleeves || '', c: d.c, pat: d.pat, patC: d.patC, sheen: d.sheen, sequins: d.sequins, texture: d.texture || '', detail: d.ruffle && d.ruffle !== 'neck' ? 'ruffle' : d.slit ? 'slit' : (d.waist && d.waist !== 'none' ? d.waist : ''), x: x(d) }; }
    if (t && s.sil === 'sep') { const id = (forSex(PZ.top, sex).find(x => x[2].type === t.type) || [])[0] || 'shirt'; s.top = { id, c: t.c, pat: t.pat, patC: t.patC, neck: t.neck || '', sleeves: t.sleeves || '', texture: t.texture || '', x: x(t) }; }
    if (bo && s.sil === 'sep') { const id = bo.type === 'skirt' ? (bo.pleats ? 'pleated' : 'skirt') : (forSex(PZ.bottom, sex).find(x => x[2].type === bo.type) || [])[0] || 'trousers'; s.bottom = { id, c: bo.c, pat: bo.pat, patC: bo.patC, len: bo.len, x: x(bo) }; }
    if (s.sil === 'sep') { s.top ||= { id: sex === 'm' ? 'shirt' : 'blouse', c: '#fbf6ec' }; s.bottom ||= { id: sex === 'm' ? 'trousers' : 'skirt', c: '#1f2e52' }; }
    s.outer = ou ? { id: ou.type, c: ou.c, pat: ou.pat, patC: ou.patC, x: x(ou) } : { id: '' }; const hd = by('head'); s.hat = hd ? { id: hd.type, c: hd.c, x: x(hd) } : { id: '' }; s.shoes = sh ? { id: sh.type, c: sh.c } : { id: 'barefoot' };
    s.earrings = { id: ea?.type || '' }; s.neck = { id: ne?.type || '', c: ne?.c }; s.wrist = { id: wr?.type || '' }; s.bag = { id: ba ? (ba.type === 'bag' ? 'shoulder_bag' : ba.type) : '', c: ba?.c };
    return s;
  }
  function toLayers(s) {
    const L = [], pz = (slot, id) => ({ ...((pieceOf(slot, id) || [])[2] || {}) }), cl = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== '' && v != null && v !== false));
    if (s.sil === 'dress') { const d = s.dress, x = { ...(d.x || {}) }; delete x.ruffle; delete x.slit; delete x.waist; delete x.cut; const dt = d.detail || ''; L.push(cl({ k: 'dress', ...x, cut: d.cut, len: LONG.has(d.cut) ? 'long' : d.len, neck: d.neck, sleeves: d.sleeves, c: d.c, pat: d.pat === 'plain' ? '' : d.pat, patC: d.patC, sheen: d.sheen ? 1 : 0, sequins: d.sequins ? 1 : 0, texture: d.texture, ruffle: dt === 'ruffle' ? 1 : (d.x?.ruffle === 'neck' ? 'neck' : 0), slit: dt === 'slit' ? 'right' : '', waist: ['bow', 'belt', 'sash'].includes(dt) ? dt : (d.x?.waist === 'none' ? 'none' : '') })); }
    else if (s.sil === 'swim') { const w = s.swim; if (w.kind === 'onepiece') L.push(cl({ k: 'swimsuit', cut: w.cut, c: w.c, pat: w.pat === 'plain' ? '' : w.pat, patC: w.patC })); else if (w.kind === 'trunks') L.push(cl({ k: 'bottom', type: 'swim_shorts', c: w.c, pat: w.pat === 'plain' ? '' : w.pat, patC: w.patC })); else { L.push(cl({ k: 'top', type: 'bikini', c: w.c, pat: w.pat === 'plain' ? '' : w.pat, patC: w.patC })); L.push(cl({ k: 'bottom', type: 'bikini', c: w.c, pat: w.pat === 'plain' ? '' : w.pat, patC: w.patC })); } }
    else { const t = s.top, b = s.bottom; L.push(cl({ k: 'top', ...(t.x || {}), ...pz('top', t.id), neck: t.neck, sleeves: t.sleeves, texture: t.texture, c: t.c, pat: t.pat === 'plain' ? '' : t.pat, patC: t.patC })); const bb = pz('bottom', b.id); L.push(cl({ k: 'bottom', ...(b.x || {}), ...bb, len: bb.type === 'skirt' ? b.len || bb.len : undefined, c: b.c, pat: b.pat === 'plain' ? '' : b.pat, patC: b.patC })); }
    if (s.outer?.id) L.push(cl({ k: 'outer', ...(s.outer.x || {}), type: s.outer.id, c: s.outer.c || '#c49a6a', pat: s.outer.pat, patC: s.outer.patC }));
    if (s.hat?.id) L.push(cl({ k: 'head', ...(s.hat.x || {}), type: s.hat.id, c: s.hat.c })); for (const l of s.keep || []) L.push({ ...l });
    L.push(cl({ k: 'shoes', type: s.shoes?.id || 'barefoot', c: s.shoes?.c }));
    if (s.earrings?.id) L.push({ k: 'earrings', type: s.earrings.id }); if (s.neck?.id) L.push(cl({ k: 'neck', type: s.neck.id, c: s.neck.c })); if (s.wrist?.id) L.push({ k: 'wrist', type: s.wrist.id });
    if (s.bag?.id) L.push(cl({ k: 'hand', type: s.bag.id, c: s.bag.c }));
    return L;
  }
  // what it's for, and when, read from the pieces (the player can change it)
  function tagsFor(s) {
    const t = new Set(); const d = s.dress, heels = s.shoes?.id === 'heels', o = s.outer?.id;
    if (s.sil === 'swim') { t.add('swim'); t.add('beach'); }
    else if (s.sil === 'dress') { if (LONG.has(d.cut) || d.sequins || (d.len === 'long' && d.sheen)) { t.add('night'); t.add('formal'); } else if (d.cut === 'slip' || d.sheen || heels) { t.add('night'); t.add('day'); } else { t.add('day'); if (['sundress', 'kaftan', 'shirtdress'].includes(d.cut)) t.add('beach'); } }
    else { const b = s.bottom?.id; t.add('day'); if (b === 'shorts' || b === 'cutoffs') t.add('beach'); if (o === 'blazer' || s.top?.id === 'shirt') t.add('work'); if (o === 'dinner_jacket' || s.neck?.id === 'bow_tie') { t.clear(); t.add('night'); t.add('formal'); } else if (heels || s.top?.id === 'blouse' && s.bottom?.id !== 'shorts') t.add('night'); }
    return [...t];
  }
  const LONG = new Set(['gown', 'ball', 'column', 'mermaid', 'one_shoulder']); // (cut to the floor whatever the length says)
  const seasonFor = s => (s.sil === 'swim' || (s.sil === 'dress' && ['sundress', 'kaftan', 'tiered', 'smock', 'halter'].includes(s.dress.cut)) || s.hat?.id === 'sunhat' ? 'summer' : ['coat', 'fur', 'polo_coat', 'peacoat', 'shearling'].includes(s.outer?.id) ? 'winter' : 'all');
  function suggestName(s) {
    const main = s.sil === 'dress' ? s.dress : s.sil === 'swim' ? s.swim : s.top, c = (colourName(main.c) || nearestName(main.c)).toLowerCase();
    const p = s.sil === 'dress' ? (pieceOf('dress', s.dress.cut)?.[1] || 'dress').toLowerCase() + (/gown|dress/i.test(pieceOf('dress', s.dress.cut)?.[1] || '') ? '' : ' dress') : s.sil === 'swim' ? (pieceOf('swim', s.swim.kind)?.[1] || 'swimsuit').toLowerCase() : `${(pieceOf('top', s.top.id)?.[1] || 'top').toLowerCase()} and ${(colourName(s.bottom.c) || nearestName(s.bottom.c)).toLowerCase()} ${(pieceOf('bottom', s.bottom.id)?.[1] || '').toLowerCase()}`;
    const pat = main.pat && main.pat !== 'plain' ? ((D.prints || []).find(x => x[0] === main.pat)?.[1] || '').toLowerCase() + ' ' : '';
    return `the ${pat}${c} ${p}`.replace(/\s+/g, ' ').trim();
  }
  const swatches = o => { const cs = (o.layers || []).filter(l => l.c && ['dress', 'top', 'bottom', 'swimsuit', 'outer', 'shoes', 'hand'].includes(l.k)).map(l => l.c).slice(0, 4); return `<span class="sw">${(cs.length ? cs : ['#f2ece2']).map(c => `<i style="background:${esc(c)}"></i>`).join('')}</span>`; };

  // ---- saved looks: ordinary outfits in the person's own closet ----
  const owned = p => ((state.owned ||= {})[p.id] ||= []);
  function saveLook(p, layers, name, tags, season, replaceId) {
    const list = owned(p); if (replaceId) { const o = list.find(x => x.id === replaceId); if (o) { Object.assign(o, { layers, name, for: tags, season }); G.venues?.syncWardrobe?.(p); const w = p.def.wardrobe.find(x => x.id === replaceId); if (w) Object.assign(w, { layers, name, for: tags, season }); return o; } }
    const looks = list.filter(o => o.look); while (looks.length >= 16) { const old = looks.shift(); if (old.id === p.outfit) continue; removeLook(p, old.id); }
    const o = { id: 'own_look_' + strHash(name + clock.time + Math.random()).toString(36), name, desc: 'One of your own looks, put together in the dressing room.', for: tags, season, layers, look: true };
    if (G.venues?.addOutfit) G.venues.addOutfit(p, o); else { list.push(o); (p.def.wardrobe ||= []).push(o); }
    return o;
  }
  function removeLook(p, id) { const list = owned(p), i = list.findIndex(x => x.id === id); if (i >= 0) list.splice(i, 1); const w = p.def.wardrobe || [], j = w.findIndex(x => x.id === id); if (j >= 0) w.splice(j, 1); if (p.outfit === id) p.outfit = w[0]?.id; }

  // ---- the dressing room ----
  function closet(owner, onWear) {
    const me = G.me(), mine = owner.id === me.id, sex = me.sex, list = () => G.wardrobe(owner);
    let tab = 'closet', sel = Math.max(0, list().findIndex(o => o.id === me.outfit && mine)), filter = 'all', at = null, slot = null, editing = null;
    const body = div('gl'), right = div(''), M = mirror(me, () => current(), o => `${esc(cap(o.name || ''))}${o.for?.length ? `<small>${esc(o.for.map(t => (D.studio?.whens?.[t] || t)).join(' · '))}</small>` : ''}`);
    body.append(M.el, right);
    const acts = div('gl-acts'); M.el.appendChild(acts);
    function current() { if (tab === 'atelier' && at) return { id: 'atelier_' + JSON.stringify(at).length + strHash(JSON.stringify(at)), name: at.name || suggestName(at), for: tagsFor(at), layers: toLayers(at) }; const l = tab === 'looks' ? list().filter(o => o.look) : shown(); return l[Math.min(sel, l.length - 1)] || list()[0]; }
    // WARDROBE: twenty outfits read best in groups: by what each is mostly for (its first tag), the ones for this season first
    const GROUPS = [['day', 'Day'], ['night', 'Evening'], ['formal', 'Black tie'], ['beach', 'Beach & swim'], ['sport', 'Sport'], ['work', 'Work'], ['sleep', 'Night things']];
    const groupOf = o => { const f = (o.for || [])[0] === 'swim' ? 'beach' : (o.for || [])[0]; return GROUPS.findIndex(g => g[0] === f) < 0 ? 0 : GROUPS.findIndex(g => g[0] === f); };
    const inSeason = o => { const se = G.clock?.season?.() || 'summer', w = se === 'winter'; return !o.season || o.season === 'all' || (w ? o.season === 'winter' : o.season !== 'winter'); };
    const shown = () => { const l = list().filter(o => filter === 'all' || (o.for || []).includes(filter) || (filter === 'beach' && (o.for || []).includes('swim'))); return l.map((o, i) => [o, i]).sort((a, b) => (filter === 'all' ? groupOf(a[0]) - groupOf(b[0]) : 0) || (inSeason(b[0]) - inSeason(a[0])) || a[1] - b[1]).map(x => x[0]); };
    sel = Math.max(0, shown().findIndex(o => o.id === me.outfit && mine)); // (in the order shown)
    const wear = o => { ui.close(); onWear(o); };
    function render() {
      right.innerHTML = ''; const tabs = div('gl-tabs');
      for (const [k, t] of [['closet', mine ? 'My closet' : `${owner.short}'s closet`], ...(mine ? [['atelier', 'Make a look'], ['looks', 'My looks']] : [])]) { const b = el('button', tab === k ? 'on' : '', t); b.type = 'button'; b.addEventListener('click', () => { tab = k; sel = 0; if (k === 'atelier' && !at) startAtelier(); render(); }); tabs.appendChild(b); }
      right.appendChild(tabs); acts.innerHTML = '';
      if (tab === 'closet') renderCloset(); else if (tab === 'looks') renderLooks(); else renderAtelier();
      M.redraw();
    }
    function renderCloset() {
      const f = div('chips'); f.style.marginBottom = '10px';
      for (const [k, t] of [['all', 'Everything'], ['day', 'Day'], ['night', 'Evening'], ['formal', 'Black tie'], ['beach', 'Beach'], ['swim', 'Swim'], ['sport', 'Sport'], ['work', 'Work'], ['sleep', 'Night things']]) { if (k !== 'all' && !list().some(o => (o.for || []).includes(k))) continue; const b = el('button', 'chip' + (filter === k ? ' on' : ''), t); b.type = 'button'; b.addEventListener('click', () => { filter = k; sel = 0; render(); }); f.appendChild(b); }
      right.appendChild(f);
      const L = div('gl-list'), items = shown();
      let g0 = -1; items.forEach((o, k) => { if (filter === 'all' && groupOf(o) !== g0) { g0 = groupOf(o); const h = el('h4', 'gl-group', esc(GROUPS[g0][1])); L.appendChild(h); }
        const tag = o.id === me.outfit && mine ? 'wearing' : o.look ? 'your look' : !inSeason(o) ? (o.season === 'winter' ? 'for winter' : 'for summer') : '';
        const b = el('button', 'gl-row' + (k === sel ? ' on' : '') + (inSeason(o) ? '' : ' off'), `${swatches(o)}<span><b>${esc(cap(o.name))}</b><small>${esc(o.desc || '')}</small></span><em>${tag}</em>`); b.type = 'button'; b.addEventListener('click', () => { sel = k; render(); }); b.addEventListener('dblclick', () => wear(o)); L.appendChild(b); });
      right.appendChild(L);
      const w = el('button', 'btn primary', esc(D.studio?.wear || 'Wear this')); w.type = 'button'; w.addEventListener('click', () => { const o = current(); if (o) wear(o); }); acts.appendChild(w);
      if (mine) { const e = el('button', 'btn', 'Change something'); e.type = 'button'; e.addEventListener('click', () => { const o = current(); startAtelier(o); tab = 'atelier'; render(); }); acts.appendChild(e); }
    }
    function renderLooks() {
      const looks = list().filter(o => o.look);
      if (!looks.length) { right.appendChild(el('p', 'gl-note', 'Nothing saved yet. Put a look together under “Make a look” and keep it here.')); return; }
      const L = div('gl-list'); looks.forEach((o, k) => { const b = el('button', 'gl-row' + (k === sel ? ' on' : ''), `${swatches(o)}<span><b>${esc(cap(o.name))}</b><small>${esc((o.for || []).map(t => D.studio?.whens?.[t] || t).join(' · '))}</small></span><em>${o.id === me.outfit ? 'wearing' : ''}</em>`); b.type = 'button'; b.addEventListener('click', () => { sel = k; render(); }); L.appendChild(b); });
      right.appendChild(L);
      const o = looks[Math.min(sel, looks.length - 1)];
      const w = el('button', 'btn primary', 'Wear it'); w.type = 'button'; w.addEventListener('click', () => wear(o));
      const e = el('button', 'btn', 'Change it'); e.type = 'button'; e.addEventListener('click', () => { startAtelier(o, o.id); tab = 'atelier'; render(); });
      const r = el('button', 'btn', 'Let it go'); r.type = 'button'; r.addEventListener('click', () => { if (o.id === me.outfit) return ui.toast('You\'re wearing it', 'Change first, then let it go.'); removeLook(me, o.id); sel = 0; render(); });
      acts.append(w, e, r);
    }
    function startAtelier(from, id) { const o = from || G.outfitOf(me); at = fromLayers(JSON.parse(JSON.stringify(o?.layers || [])), sex); if (sex === 'm' && at.sil === 'dress') at.sil = 'sep'; at.name = from?.look ? from.name : ''; at.tags = null; editing = id || null; slot = null; }
    // ---- the atelier: piece by piece ----
    function renderAtelier() {
      const s = at, wrap = div('');
      // what kind of look
      const sil = div('chips'); for (const [k, t] of [...(sex === 'f' ? [['dress', 'A dress']] : []), ['sep', sex === 'f' ? 'Separates' : 'Shirt & trousers'], ['swim', 'Swimwear']]) { const b = el('button', 'chip' + (s.sil === k ? ' on' : ''), t); b.type = 'button'; b.addEventListener('click', () => { s.sil = k; if (k === 'dress') s.dress ||= { cut: 'sundress', len: 'knee', c: '#c8dcee', neck: '', sleeves: '' }; if (k === 'swim') s.swim ||= { kind: sex === 'f' ? 'bikini' : 'trunks', c: '#1f2e52' }; if (k === 'sep') { s.top ||= { id: sex === 'm' ? 'shirt' : 'blouse', c: '#fbf6ec' }; s.bottom ||= { id: sex === 'm' ? 'trousers' : 'skirt', c: '#1f2e52' }; } slot = null; s.tags = null; render(); }); sil.appendChild(b); }
      wrap.appendChild(sil);
      const slots = [...(s.sil === 'dress' ? [['dress', 'The dress'], ['outer', 'Over it']] : s.sil === 'swim' ? [['swim', sex === 'f' ? 'Swimwear' : 'Swim shorts'], ['outer', 'Over it']] : [['top', 'Top'], ['bottom', sex === 'f' ? 'Skirt or trousers' : 'Trousers'], ['outer', 'Jacket or coat']]), ['shoes', 'Shoes'], ['hat', 'Hat'], ['jewels', s.sil === 'sep' && sex === 'm' ? 'Tie & watch' : 'Jewellery'], ['bag', 'Bag']]; s.hat ||= { id: '' };
      if (!slot || !slots.some(x => x[0] === slot)) slot = slots[0][0];
      const sl = div('gl-slots'); sl.style.marginTop = '12px'; for (const [k, t] of slots) { const b = el('button', slot === k ? 'on' : '', t); b.type = 'button'; b.addEventListener('click', () => { slot = k; render(); }); sl.appendChild(b); } wrap.appendChild(sl);
      const set = () => { s.tags = null; render(); };
      const chips = (title, list, cur, f) => { if (!list.length) return; wrap.appendChild(el('h4', '', esc(title))); const c = div('chips'); for (const it of list) { const b = el('button', 'chip' + (String(cur ?? '') === String(it[0]) ? ' on' : ''), esc(it[1])); b.type = 'button'; b.addEventListener('click', () => { f(it[0]); set(); }); c.appendChild(b); } wrap.appendChild(c); };
      const palette = (title, cur, f) => { wrap.appendChild(el('h4', '', esc(title))); const sw = div('gl-sw'); for (const [fam, cols] of D.palette || []) { const fd = div('gl-fam', `<small>${esc(fam)}</small><div></div>`); for (const [n, c] of cols) { const b = el('button', 'gl-dot' + (String(cur).toLowerCase() === c.toLowerCase() ? ' on' : '')); b.type = 'button'; b.title = n; b.setAttribute('aria-label', n); b.style.background = c; b.addEventListener('click', () => { f(c); set(); }); fd.lastChild.appendChild(b); } sw.appendChild(fd); } wrap.appendChild(sw); };
      const prints = (part) => { wrap.appendChild(el('h4', '', 'Print')); const pp = div('gl-pat'); for (const [id, n] of D.prints || []) { const b = el('button', (part.pat || 'plain') === id ? 'on' : ''); b.type = 'button'; const cv = document.createElement('canvas'); cv.width = cv.height = 80; drawSwatch(cv, part.c, id, part.patC || '#fbf6ec'); b.append(cv, el('span', '', esc(n))); b.addEventListener('click', () => { part.pat = id; if (id !== 'plain' && !part.patC) part.patC = '#fbf6ec'; set(); }); pp.appendChild(b); } wrap.appendChild(pp); if (part.pat && part.pat !== 'plain') palette('The print\'s colour', part.patC, c => { part.patC = c; }); };
      if (slot === 'dress') { const d = s.dress; chips('Cut', forSex(PZ.dress, sex), d.cut, v => { d.cut = v; if (LONG.has(v)) d.len = 'long'; }); if (!LONG.has(d.cut)) chips('Length', PZ.len, d.len, v => { d.len = v; }); chips('Neckline', PZ.neckline, d.neck, v => { d.neck = v; }); chips('Sleeves', PZ.sleeves, d.sleeves, v => { d.sleeves = v; });
        chips('Finish', [['matte', 'Matte'], ['sheen', 'Silk sheen'], ['sequins', 'Sequins'], ...(PZ.texture || [])], d.sequins ? 'sequins' : d.texture || (d.sheen ? 'sheen' : 'matte'), v => { d.sheen = v === 'sheen'; d.sequins = v === 'sequins'; d.texture = ['matte', 'sheen', 'sequins'].includes(v) ? '' : v; }); chips('A detail', PZ.detail || [], d.detail || '', v => { d.detail = v; }); palette('Colour', d.c, c => { d.c = c; }); prints(d); }
      if (slot === 'top') { const t = s.top; chips('The top', forSex(PZ.top, sex), t.id, v => { t.id = v; t.neck = ''; t.sleeves = ''; }); if (sex === 'f') { chips('Neckline', PZ.neckline, t.neck, v => { t.neck = v; }); chips('Sleeves', PZ.sleeves, t.sleeves, v => { t.sleeves = v; }); } palette('Colour', t.c, c => { t.c = c; }); prints(t); }
      if (slot === 'bottom') { const b = s.bottom; chips(sex === 'f' ? 'Skirt or trousers' : 'Trousers', forSex(PZ.bottom, sex), b.id, v => { b.id = v; }); if (['skirt', 'pleated'].includes(b.id)) chips('Length', PZ.len, b.len || (b.id === 'pleated' ? 'midi' : 'knee'), v => { b.len = v; }); palette('Colour', b.c, c => { b.c = c; }); prints(b); }
      if (slot === 'swim') { const w = s.swim; chips('Cut', forSex(PZ.swim, sex), w.kind, v => { w.kind = v; }); if (w.kind === 'onepiece') chips('Its line', PZ.swimcut || [], w.cut || '', v => { w.cut = v; }); palette('Colour', w.c, c => { w.c = c; }); prints(w); }
      if (slot === 'outer') { const o = s.outer; chips('Over it', forSex(PZ.outer, sex), o.id, v => { o.id = v; if (v && !o.c) o.c = '#c49a6a'; }); if (o.id) palette('Colour', o.c, c => { o.c = c; }); }
      if (slot === 'hat') { const o = s.hat; chips('On the head', forSex(PZ.head || [], sex), o.id, v => { o.id = v; }); if (o.id && !['flower_crown', 'sunglasses_up'].includes(o.id)) palette('Colour', o.c || '#e8d3a0', c => { o.c = c; }); }
      if (slot === 'shoes') { const o = s.shoes; chips('Shoes', forSex(PZ.shoes, sex), o.id, v => { o.id = v; if (!o.c) o.c = '#7a5236'; }); if (o.id !== 'barefoot') palette('Colour', o.c, c => { o.c = c; }); }
      if (slot === 'jewels') { chips('Earrings', forSex(PZ.earrings, sex), s.earrings.id, v => { s.earrings.id = v; }); chips(sex === 'f' ? 'At the throat' : 'At the collar', forSex(PZ.neck, sex), s.neck.id, v => { s.neck.id = v; }); if (['scarf', 'tie', 'bow_tie', 'choker'].includes(s.neck.id)) palette('Its colour', s.neck.c, c => { s.neck.c = c; }); chips('On the wrist', forSex(PZ.wrist, sex), s.wrist.id, v => { s.wrist.id = v; }); }
      if (slot === 'bag') { const o = s.bag; chips('Bag', forSex(PZ.bag, sex), o.id, v => { o.id = v; if (!o.c) o.c = '#c8a070'; }); if (o.id && o.id !== 'basket') palette('Colour', o.c, c => { o.c = c; }); }
      // what it's for, then name it, wear it, keep it
      const tags = s.tags || tagsFor(s); wrap.appendChild(el('h4', '', 'Wear it for'));
      const tc = div('chips'); for (const [k, t] of [['day', 'Day'], ['night', 'Evening'], ['formal', 'Black tie'], ['beach', 'Beach'], ['swim', 'Swimming'], ['work', 'Work']]) { const b = el('button', 'chip' + (tags.includes(k) ? ' on' : ''), t); b.type = 'button'; b.addEventListener('click', () => { const T = new Set(s.tags || tagsFor(s)); if (T.has(k)) T.delete(k); else T.add(k); if (!T.size) T.add('day'); s.tags = [...T]; render(); }); tc.appendChild(b); } wrap.appendChild(tc);
      const foot = div('gl-foot'), inp = el('input'); inp.type = 'text'; inp.maxLength = 48; inp.placeholder = cap(suggestName(s)); inp.value = s.name || ''; inp.setAttribute('aria-label', D.studio?.nameIt || 'Call it'); inp.addEventListener('input', () => { s.name = inp.value; });
      const keep = (andWear) => { const name = (s.name || '').trim() || suggestName(s), o = saveLook(me, toLayers(s), name, s.tags || tagsFor(s), seasonFor(s), editing); editing = o.id; ui.toast(fill(D.studio?.saved || 'Saved: {name}', { name: cap(name) }), ''); G.skills?.practise?.('style', 1, me); if (andWear) wear(o); else render(); };
      const w = el('button', 'btn primary', 'Wear it'); w.type = 'button'; w.addEventListener('click', () => keep(true));
      const k = el('button', 'btn', editing ? 'Save the changes' : 'Keep it in my closet'); k.type = 'button'; k.addEventListener('click', () => keep(false));
      foot.append(inp, k, w); wrap.appendChild(foot);
      right.appendChild(wrap);
      const w2 = el('button', 'btn primary', 'Wear it'); w2.type = 'button'; w2.addEventListener('click', () => keep(true)); acts.appendChild(w2);
    }
    render();
    ui.panel(mine ? (D.studio?.title || 'The dressing room') : `${owner.short}'s closet`, mine ? (D.studio?.sub || '') : 'Their clothes. They will notice too.', body, true);
  }
  // a little square of cloth for the print chooser
  function drawSwatch(cv, c, pat, c2) { paintSwatch(cv.getContext('2d'), cv.width, cv.height, c, pat, c2); } // WARDROBE: dress.js draws every print

  // ---- the vanity: a face for the day, and the hair up or down ----
  function vanity(onDone) {
    const me = G.me(), fem = me.sex !== 'm', mk = { ...me.makeup }, st = { wet: me.wet, perfume: false }, h0 = { ...(HAIR()[me.id] || {}) }, hair = { hairDo: h0.hairDo || '' };
    const preview = () => ({ ...me, makeup: { ...mk }, wet: st.wet });
    // the mirror shows the face being made up, before it's done: a stand-in for her with the new face
    const body = div('gl'), right = div(''), M = mirror(() => previewP(), () => G.outfitOf(me), () => `${esc(lookName(mk) || 'Your own face')}`); body.append(M.el, right);
    function previewP() { const q = preview(); q.def = { ...me.def, look: { ...me.def.look, glam: { ...(me.def.look.glam || {}), hairDo: canUp(me) && hair.hairDo ? hair.hairDo : null, lips: lipHex(mk) } } }; return q; }
    const lookName = m => (D.makeup || []).find(l => Object.entries(l.mk).every(([k, v]) => (m[k] ?? '') === v) && ['lips', 'eyes', 'blush', 'skin', 'lid'].every(k => (m[k] ?? '') === (l.mk[k] ?? '')))?.n;
    function render() {
      right.innerHTML = '';
      if (fem) {
        right.appendChild(el('h4', '', 'A look'));
        const cards = div('gl-cards'); for (const l of D.makeup || []) { const b = el('button', 'gl-card' + (lookName(mk) === l.n ? ' on' : ''), `<b><i style="background:${LIP[l.mk.lips] || '#d8a090'}"></i>${esc(l.n)}</b><small>${esc(l.d)}</small>`); b.type = 'button'; b.addEventListener('click', () => { for (const k of ['lips', 'eyes', 'blush', 'skin', 'lid', 'gloss']) delete mk[k]; Object.assign(mk, l.mk); render(); }); cards.appendChild(b); } right.appendChild(cards);
        const T = D.tune || {}, chips = (title, list, cur, f, sw) => { right.appendChild(el('h4', '', esc(title))); const c = div('chips'); for (const it of list) { const b = el('button', 'chip' + (String(cur ?? '') === String(it[0]) ? ' on' : ''), (sw && it[2] ? `<i style="display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px;background:${it[2]}"></i>` : '') + esc(it[1])); b.type = 'button'; b.addEventListener('click', () => { f(it[0]); render(); }); c.appendChild(b); } right.appendChild(c); };
        chips('Lips', T.lips || [], mk.lips, v => { mk.lips = v; }, true); chips('Eyes', T.eyes || [], mk.eyes, v => { mk.eyes = v; }); chips('On the lids', T.lid || [], mk.lid || '', v => { mk.lid = v || undefined; });
        chips('Cheeks', T.blush || [], mk.blush === true ? 'soft' : mk.blush ?? false, v => { mk.blush = v; }); chips('Skin', T.skin || [], mk.skin || '', v => { mk.skin = v || undefined; });
        if (canUp(me)) chips('Hair', D.salon?.hairDos || [], hair.hairDo, v => { hair.hairDo = v; });
      } else right.appendChild(el('p', 'gl-note', 'A shave, cold water, a comb through it. That is the whole ritual, and it takes ten minutes.'));
      right.appendChild(el('h4', '', 'Last'));
      const c = div('chips'); if (st.wet) { const b = el('button', 'chip', 'A blow-dry: your hair is wet'); b.type = 'button'; b.addEventListener('click', () => { st.wet = false; render(); }); c.appendChild(b); }
      const pf = el('button', 'chip' + (st.perfume ? ' on' : ''), fem ? 'Perfume on the wrists' : 'A splash of cologne'); pf.type = 'button'; pf.addEventListener('click', () => { st.perfume = !st.perfume; render(); }); c.appendChild(pf); right.appendChild(c);
      const foot = div('gl-foot'), done = el('button', 'btn primary', 'Ready'); done.type = 'button'; done.addEventListener('click', () => { ui.close(); if (canUp(me)) { const H = (HAIR()[me.id] ||= {}); if (hair.hairDo) H.hairDo = hair.hairDo; else delete H.hairDo; if (!Object.keys(H).length) delete HAIR()[me.id]; } onDone(mk, st); apply(me); G.pcacheClear?.(); });
      foot.appendChild(done); right.appendChild(foot); M.redraw();
    }
    render(); ui.panel('At the vanity', fem ? 'The mirror, the bottles, the little rituals.' : 'The mirror and a razor.', body, true);
  }

  // ---- the salon ----
  const salonDef = D.salon || {};
  const stylist = () => G.people[salonDef.stylist];
  const salonOpen = () => { const h = clock.hour(), [a, b] = salonDef.open || [9, 18]; return h >= a && h < b && !(salonDef.closed || []).includes(clock.weekday()); };
  function salon() {
    const me = G.me(), sty = stylist(), here = sty && sty.scene === me.scene, W2 = salonDef.words || {}, prices = salonDef.prices || {};
    if (!salonOpen()) return G.inner(W2.closed || 'Closed.');
    if (!here) return G.inner(W2.away || 'Nobody here to do it.');
    const fem = me.sex !== 'm', H0 = HAIR()[me.id] || {}, cuts = salonDef.cuts?.[me.id] || [], b = base(me);
    const want = { src: H0.src || b.src, length: 'length' in H0 ? H0.length : b.hairLength, hairDo: H0.hairDo || '', dyed: H0.dyed || '', wash: false };
    const body = div('gl'), right = div('');
    const previewP = () => { const q = { ...me, src: want.src, keepHair: !!sources[want.src]?.keepHair }; const can = !!(G.restyle?.meta?.[want.src]?.bakedHair || sources[want.src]?.hairMask);
      q.def = { ...me.def, look: { ...me.def.look, hair: want.dyed && can ? want.dyed : b.hair, hairLength: want.length, glam: { hairDo: fem && can && want.hairDo ? want.hairDo : null, dyed: !!want.dyed && can, lips: lipHex(me.makeup), shortened: !want.length && b.hairLength === 'long' } } }; G.loadSource(want.src); return q; };
    const hairWords = () => { const c = cuts.find(x => x.src === want.src), d = (salonDef.hairDos || []).find(x => x[0] === want.hairDo), col = ((salonDef.colours || {})[me.sex] || []).find(x => x[1] === want.dyed); return [c?.n || (fem ? 'Your own cut' : 'A trim'), want.hairDo && d ? d[1] : '', col ? col[0] : ''].filter(Boolean).map(x => cap(x)).join(' · '); };
    const M = mirror(() => previewP(), () => G.outfitOf(me), () => esc(hairWords()));
    body.append(M.el, right);
    const cost = () => { let n = 0, mins = 0; const cutCh = want.src !== (H0.src || b.src); if (cutCh) { n += prices.cut; mins += 45; } if ((want.dyed || '') !== (H0.dyed || '')) { n += prices.colour; mins += 90; } if ((want.hairDo || '') !== (H0.hairDo || '')) { n += prices.set; mins += 30; } if (want.wash || (!n)) { n += prices.wash; mins += 30; } return { n, mins }; };
    function render() {
      right.innerHTML = '';
      right.appendChild(el('p', 'gl-note', `“${esc(pick(fem ? W2.hello || [''] : W2.man || W2.hello || ['']))}”`));
      const chips = (title, list, cur, f, sw) => { right.appendChild(el('h4', '', esc(title))); const c = div('chips'); for (const it of list) { const bt = el('button', 'chip' + (String(cur ?? '') === String(it[0]) ? ' on' : ''), (sw && it[2] ? `<i style="display:inline-block;width:11px;height:11px;border-radius:50%;margin-right:6px;vertical-align:-1px;background:${it[2]};box-shadow:inset 0 -2px 3px rgba(0,0,0,.25)"></i>` : '') + esc(it[1])); bt.type = 'button'; bt.addEventListener('click', () => { f(it[0]); render(); }); c.appendChild(bt); } right.appendChild(c); };
      if (cuts.length) chips('The cut', cuts.map(c => [c.src, c.n]), want.src, v => { const c = cuts.find(x => x.src === v); want.src = v; want.length = c.length ?? null; if (!(G.restyle?.meta?.[v]?.bakedHair || sources[v]?.hairMask)) { want.dyed = ''; want.hairDo = ''; } });
      const can = !!(G.restyle?.meta?.[want.src]?.bakedHair || sources[want.src]?.hairMask);
      if (fem && can) chips('Worn', salonDef.hairDos || [], want.hairDo, v => { want.hairDo = v; });
      if (can) { const lumH = h => { const n = parseInt(String(h).slice(1), 16); return ((n >> 16 & 255) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11) / 255; }, baked = !!G.restyle?.meta?.[want.src]?.bakedHair, reach = baked ? 1 : fem ? .62 : .42; // a found (not baked) head takes colours near its own best
        const cols = ((salonDef.colours || {})[me.sex] || []).filter(([, c]) => Math.abs(lumH(c) - lumH(b.hair)) <= reach); chips('Colour', [['', 'Your own colour', b.hair], ...cols.map(([n, c]) => [c, n, c])], want.dyed, v => { want.dyed = v; }, true); }
      else right.appendChild(el('p', 'gl-note', esc(W2.noDye || '')));
      chips('And', [[1, fem ? 'A wash and blow-dry' : 'A wash, a trim and a hot towel']], want.wash ? 1 : '', () => { want.wash = !want.wash; });
      const { n, mins } = cost(); right.appendChild(el('p', 'gl-bill', `${mins} minutes in the chair · ${free() ? 'on the house' : G.price(n)} · you have ${G.money(me)}`));
      const foot = div('gl-foot'), go = el('button', 'btn primary', 'Sit down'); go.type = 'button';
      go.addEventListener('click', () => { if (!pay(me, n)) return ui.toast(W2.broke || 'Not today.', G.price(n)); ui.close();
        const changed = { cut: want.src !== (H0.src || b.src), colour: (want.dyed || '') !== (H0.dyed || '') };
        ui.fade(() => { state.time += mins; const H = (HAIR()[me.id] ||= {}); if (want.src !== b.src) { H.src = want.src; H.length = want.length; } else { delete H.src; delete H.length; } if (want.dyed && can) H.dyed = want.dyed; else delete H.dyed; if (fem && want.hairDo && can) H.hairDo = want.hairDo; else delete H.hairDo; if (!Object.keys(H).length) delete HAIR()[me.id];
          me.wet = false; me.polish = clamp((me.polish || 0) + 40, 0, 100); me.mood = clamp(me.mood + 10, 0, 100); me.fresh = clamp((me.fresh ?? 75) + 20, 0, 100); apply(me); G.pcacheClear?.(); G.skills?.practise?.('style', 1, me); G.memory?.note?.(sty.id, 'came'); G.social?.bump?.(sty.id, me.id, 2, 0); },
        () => { G.say?.(sty, pick(changed.colour ? W2.colourDone || W2.done : W2.done || ['Voilà.'])); G.emote?.(sty, 'heart', 2000); ui.inner(pick(['You keep catching yourself in shop windows.', 'Your hair moves when you turn your head, and so do other people\'s.', 'Lighter. Somehow everything is lighter.'])); }); });
      foot.appendChild(go); right.appendChild(foot); M.redraw();
    }
    render(); ui.panel(D.salon && G.places?.[salonDef.place]?.name || 'The salon', 'A cut, a colour, a set. Or only an hour of being looked after.', body, true);
  }
  // tapping a styling chair or a basin in the salon opens it
  G.venues?.claimers?.push((o, labelOnly) => { const f = o.obj?.f || o.f; if (o.kind !== 'furniture' || !f?.salon) return false; if (labelOnly) return salonOpen() ? 'Sit in the chair' : 'Closed'; salon(); return true; });

  // ---- dressing for where you're going ----
  const OC = D.occasion || {}, OW = OC.words || {};
  const tagsOf = o => o?.for || [];
  const isSwim = o => { const t = tagsOf(o); return (t.includes('swim') || t.includes('beach')) && !t.includes('day') && !t.includes('night') && (o.layers || []).some(l => l.k === 'swimsuit' || l.type === 'bikini' || l.type === 'swim_shorts'); };
  const isGown = o => { const t = tagsOf(o); return (t.includes('formal') || (t.includes('night') && !t.includes('day'))) && (o.layers || []).some(l => (l.k === 'dress' && (l.cut === 'gown' || l.len === 'long' || l.sequins)) || l.type === 'dinner_jacket'); };
  const isSleep = o => { const t = tagsOf(o); return t.includes('sleep') && t.length === 1; };
  const lum = c => { const n = parseInt(String(c).slice(1), 16); return isNaN(n) ? 0 : ((n >> 16 & 255) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11) / 255; };
  const isWhite = o => (o?.layers || []).filter(l => l.c && ['dress', 'top', 'bottom', 'outer', 'swimsuit'].includes(l.k)).every(l => lum(l.c) > .78);
  // where a trip ends: a scene (behind a door) or an open-air place, and the hour you'd get there
  function destOf(pl) {
    if (pl.door) { const d = G.outdoor.doors.find(d => d.x === pl.door[0] && d.y === pl.door[1]); if (d) return { scene: d.to, place: world.places.find(p => p.scene === d.to) }; }
    if (pl.id && G.places[pl.id]) return { scene: G.places[pl.id].scene, place: G.places[pl.id] };
    return null;
  }
  function wantAt(dest, hour) {
    const sc = dest.scene, dd = world.drama || {}, seasonDay = clock.dayOfSeason?.() ?? (clock.dayIndex() % 7 + 1);
    const ev = (dd.calendar || []).find(e => e.dress && (!e.season || e.season === clock.season()) && e.day === seasonDay && hour >= (e.from || 19) - 1 && (G.places[e.place]?.scene === sc) && (G.nights?.dest?.(e, dest) ?? true)); // NIGHTS: an outdoor night's code is for going to it, not anywhere outdoors
    if (ev) return { want: [].concat(ev.dress), why: 'code', name: ev.name };
    const code = dd.dress?.codes?.[sc]; if (code) { const hrs = code.hours, h = hour < 5 ? hour + 24 : hour; if (!hrs || (h >= hrs[0] && h < hrs[1])) return { want: [].concat(code.want || code), why: 'code' }; }
    return null;
  }
  function verdict(pl, mins) {
    const me = G.me(), o = G.outfitOf(me), dest = destOf(pl); if (!o || !dest) return null;
    const hour = (clock.hour() + (mins || 0) / 60) % 24, hs = me.def.home?.scene, dh = G.scene(dest.scene)?.home, mh = G.scene(hs)?.home, home = pl.name === 'home' || dest.scene === hs || dh?.id === hs || (dh && mh && (dh.building || dh.id) === (mh.building || mh.id)) || Object.values(dh?.links || {}).some(l => l.to === hs); /* any floor of your own house is home: you change there */
    const beach = (OC.beachPlaces || []).includes(dest.place?.id) || dest.scene === world.map.id && (OC.beachPlaces || []).includes(pl.id), name = pl.label || pl.name || dest.place?.name || 'there', H = Math.floor(hour), hh = `${((H + 11) % 12) + 1}${H < 12 ? 'am' : 'pm'}`;
    if (home) return null;
    if (isSleep(o)) return { text: OW.sleepOut, want: hour >= 19 || hour < 4 ? 'night' : beach ? 'beach' : 'day', name };
    const code = wantAt(dest, hour);
    if (code) { const w = code.want, ok = w.includes('white') ? isWhite(o) : w.some(t => tagsOf(o).includes(t)); if (!ok) return { text: fill(OW.code || '', { place: code.name || name, want: (OW.wantWords || {})[w[0]] || w[0] }), want: w[0], name: code.name || name }; return null; }
    if (beach && hour >= 7 && hour < 19 && isGown(o)) return { text: fill(OW.gownToBeach || '', { hour: hh }), want: 'beach', name };
    if (!beach && isSwim(o)) return { text: fill(OW.swimToTown || '', { place: name }), want: hour >= 19 || hour < 4 ? 'night' : 'day', name };
    return null;
  }
  function bestFor(me, want) {
    if (want === 'white') return G.wardrobe(me).find(o => isWhite(o) && !isSleep(o) && !isSwim(o)) || null;
    const o = outfitFor(me, want, clock.season()); if (!o || o.id === me.outfit) return null;
    const t = tagsOf(o); if (!t.includes(want) && !(want === 'formal' && t.includes('night')) && !(want === 'beach' && t.includes('swim'))) { const alt = want === 'formal' ? outfitFor(me, 'night', clock.season()) : null; return alt && tagsOf(alt).includes('night') ? alt : (t.includes(want) ? o : null); }
    return o;
  }
  const changeInto = (me, o, mins) => { me.outfit = o.id; me.dressedByPlayer = true; me.wet = false; state.time += mins; G.pcacheClear?.(); };
  // before setting off: ask (or, with Settings → Dress for where I'm going, just do it)
  // only trips the player sets off on ask: never during a scene, a date or a ride already agreed, nor twice for one trip
  let okFor = null;
  const busy = () => !!(G.drama?.live?.() || G.romance?.live?.() || G.feel?.driving?.());
  function before(pl, mins, go) {
    const me = G.me(), key = pl.name + ':' + (pl.door || pl.tile || [pl.x, pl.y]).join(','); if (!me || busy() || (okFor && okFor.key === key && performance.now() < okFor.until)) return go();
    const go0 = go; go = () => { okFor = { key, until: performance.now() + 180000 }; go0(); };
    const v = verdict(pl, mins); if (!v) return go();
    const o = bestFor(me, v.want), atHome = G.atHome(me), quick = !!o && (atHome || (isSwim(G.outfitOf(me)) && !isGown(o))); // a dress over a swimsuit, yes; a gown on the sand, no
    if (state.settings.autoDress && o && quick) { changeInto(me, o, atHome ? 10 : 4); ui.toast(fill(OW.auto || 'Changed', { outfit: cap(o.name), place: v.name }), ''); return go(); }
    const hs = me.def.home?.scene, door = hs && (G.outdoor.doors.find(d => d.to === hs) || G.outdoor.doors.find(d => G.scene(d.to)?.home?.links && Object.values(G.scene(d.to).home.links).some(l => l.to === hs)));
    const homeMins = door ? G.tripsTo({ x: door.x, y: door.y })[G.ride(me) === 'car' ? 1 : 0].mins : 0;
    const opts = [];
    if (o && quick) opts.push({ t: fill(OW.quick || 'Slip on {outfit}', { outfit: o.name, mins: atHome ? 10 : 4 }), f: () => { changeInto(me, o, atHome ? 10 : 4); G.inner(pick(OW.changed || ['Better.'])); setTimeout(go, 50); } });
    if (atHome) opts.push({ t: OW.closet || 'Open the closet first', f: () => setTimeout(() => closet(me, oo => { me.outfit = oo.id; me.dressedByPlayer = true; state.time += 10; G.pcacheClear?.(); setTimeout(go, 50); }), 50) });
    else if (o && door) opts.push({ t: fill(OW.changeHome || 'Change at home first', { mins: homeMins * 2 + 12 }), f: () => { changeInto(me, o, homeMins * 2 + 12); G.inner(pick(OW.changed || ['Better.'])); setTimeout(go, 50); } });
    opts.push({ t: OW.asIs || 'Go as I am', f: () => setTimeout(go, 50) });
    ui.choose(OW.title || 'Change first?', v.text, opts);
  }
  // HOOKS: every trip asks first (G.travelTo, G.journeyTo, G.feel.drive to a place; a drive to Montauk, or just driving, doesn't).
  // Held while you answer; then on (G._glamGo: the rest of the way without asking again, as G.goQuietly does)
  G.on('beforeTravel', (t, go) => {
    const on = () => { G._glamGo = 1; try { go(); } finally { G._glamGo = 0; } };
    if (G._glamGo) return false;
    if (t.kind === 'travel') { if (t.instant) return false; before(t.pl, t.trip?.mins || 0, on); return true; }
    if (t.kind === 'journey') { const mins = G.tripsTo(t.pl)[0]?.mins || 0; G.ui.close(); before(t.pl, mins, on); return true; }
    if (t.kind === 'drive') { if (!t.pl) return false; before(t.pl, G.tripsTo(t.pl)[1]?.mins || 0, on); return true; }
    return false; }, { priority: 30, name: 'glam:change-first' });

  // ---- Settings: dress for where I'm going ----
  function settings(body) {
    const s = state.settings, sec = div(''); sec.innerHTML = `<h3>Clothes</h3><div class="chips" data-glam="auto"><button class="chip${!s.autoDress ? ' on' : ''}" data-v="0" type="button">Ask me when I'm dressed wrong</button><button class="chip${s.autoDress ? ' on' : ''}" data-v="1" type="button">Dress for where I'm going</button></div>`;
    sec.addEventListener('click', e => { const c = e.target.closest('[data-glam] [data-v]'); if (!c) return; e.stopPropagation(); s.autoDress = c.dataset.v === '1'; sec.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === c)); G.saveNow?.(); });
    const snd = [...body.querySelectorAll('h3')].find(h => /sound/i.test(h.textContent)); if (snd) body.insertBefore(sec, snd); else body.appendChild(sec);
  }

  return { closet, vanity, salon, settings, apply, applyAll, lipHex, canDye, canUp, verdict, toLayers, fromLayers, saveLook, removeLook };
}
