// Build mode: making your own home yours, the way life sims let you. Open it at home (Menu > Redecorate, or the
// button in the corner): pick up any piece and move it (drag it, or the arrow keys), turn a seat the other way, put a
// piece in storage or sell it, buy new pieces from the world's catalogue, change a room's floor and its walls.
// Nothing here knows about any one world: prices, categories and looks come from world.catalogue.
// What the player changes is saved per home in state.build[homeId] (applyOverrides in world/scene.js reads it) and
// the interior is rebuilt in place (G.rebuildScene) so walking, sitting, sleeping, depth and lamplight all follow.
// Pieces put away are kept per house (homes sharing a building share one store room) in state.stash[house].
import { TS, clamp, esc, el } from '../core/util.js';
import { FURNITURE, NAMES, DECOR, wallDecor } from '../render/furniture.js';
import { paintFurniture, paintWall, blankScene, objectSprite } from '../world/scene.js';
import { paintChunk } from '../render/ground.js';
import { R } from '../render/paint.js';

// which way each kind of seat can face (the renderer draws these); everything else has one way only
const FACINGS = { armchair: ['down', 'left', 'up', 'right'], sofa: ['down', 'up'], chair: ['down', 'up'], bench: ['down', 'up'], pew: ['down', 'up'] };
const FACE_WORD = { down: 'facing the room', up: 'facing the wall', left: 'facing left', right: 'facing right' };
const TALL = ['fireplace', 'closet', 'bookshelf', 'trophy_shelf', 'vanity', 'fridge', 'shelves', 'surfboard', 'jukebox', 'mirror_stand', 'rail', 'backdrop', 'dress_form', 'coat_stand', 'plant', 'floor_lamp', 'dresser', 'garment_bag', 'easel', 'studio_light', 'piano']; // pieces a picture would be hidden behind
const tallPiece = f => TALL.includes(f.t) && !(f.t === 'shelves' && !f.tall) && !(f.t === 'plant' && ['fern', 'orchid'].includes(f.kind));
const AGAINST_WALL = ['bed', 'closet', 'bookshelf', 'fireplace', 'counter', 'stove', 'fridge', 'shelves', 'vanity', 'basin', 'toilet', 'towel'];
const WOODS = { oak: '#b5814f', walnut: '#6e4a33', mahogany: '#6a3428', white: '#f4f0e8', black: '#2a2628', teak: '#a06a3e', pine: '#d8b07c' };
const cap = s => (s ? s[0].toUpperCase() + s.slice(1) : s);
const an = s => (/^[aeiou]/i.test(s) ? 'an ' : 'a ') + s;

export const BUILD_CSS = `
.ui>.bld,.ui>.bld-go{pointer-events:none}
.bld-go{position:absolute;left:max(12px,env(safe-area-inset-left,0px));bottom:calc(14px + env(safe-area-inset-bottom,0px));transition:opacity .4s}
.bld-go button{pointer-events:auto;display:flex;align-items:center;gap:7px;font:600 13px var(--f-display);letter-spacing:.02em;color:var(--ink);background:rgba(251,245,236,.9);border:1px solid var(--line);border-radius:999px;padding:6px 14px 6px 10px;box-shadow:0 2px 10px rgba(30,10,25,.16);cursor:pointer;backdrop-filter:blur(6px)}
.bld-go button:hover,.bld-go button:focus-visible{border-color:var(--gold);outline:none;background:#fff}
.bld-go svg{width:16px;height:16px;stroke:var(--gold);fill:none;stroke-width:1.6}
.ui.building .needs,.ui.building .hint,.ui.building .bld-go,.ui.building .btns{opacity:0;pointer-events:none!important}.ui.building .me{pointer-events:none}
.bld{position:absolute;left:0;right:0;bottom:0;top:0;pointer-events:none;font-family:var(--f-body);z-index:2}
.bld>*{pointer-events:auto}
.bld-foot{position:absolute;left:0;right:0;bottom:0;display:flex;flex-direction:column;align-items:center;gap:7px;padding:0 max(10px,env(safe-area-inset-left,0px)) calc(10px + env(safe-area-inset-bottom,0px));pointer-events:none}
.bld-foot>*{pointer-events:auto}
.bld-rooms{display:flex;gap:5px;flex-wrap:wrap;justify-content:center;max-width:min(1100px,100%)}
.bld-rooms button{font:600 12.5px var(--f-display);color:var(--ink);background:rgba(251,245,236,.9);border:1px solid var(--line);border-radius:999px;padding:4px 11px;cursor:pointer;box-shadow:0 2px 8px rgba(30,10,25,.14)}
.bld-rooms button.on{background:var(--ink);color:var(--paper);border-color:var(--ink)}
.bld-rooms button.floor{font-style:italic;color:var(--ink2)}
.bld-bar{display:flex;align-items:center;gap:12px;background:rgba(251,245,236,.97);border:1px solid var(--line);border-radius:18px;box-shadow:0 10px 34px rgba(30,10,25,.3);padding:8px 10px 8px 18px;width:min(1100px,100%)}
.bld-what{flex:1 1 auto;min-width:0;line-height:1.15}
.bld-what b{font:600 16px var(--f-display);display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bld-what small{display:block;color:var(--ink2);font-style:italic;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bld-what small.bad{color:var(--rose)}
.bld-group{display:flex;gap:4px;align-items:center;flex:0 0 auto}
.bld-btns{display:flex;gap:4px;align-items:center;flex:0 1 auto;min-width:0}
.bld-sep{width:1px;align-self:stretch;background:var(--line);margin:2px 2px}
.bld .bb{font:600 13px var(--f-display);letter-spacing:.01em;border:1px solid var(--line);background:#fff;border-radius:999px;padding:6px 12px;cursor:pointer;color:var(--ink);white-space:nowrap;min-height:34px}
.bld .bb:hover:not(:disabled),.bld .bb:focus-visible{border-color:var(--gold);outline:none}
.bld .bb:disabled{opacity:.38;cursor:default}
.bld .bb.on{border-color:var(--gold);box-shadow:0 0 0 2px rgba(201,154,74,.28)}
.bld .bb.primary{background:var(--ink);color:var(--paper);border-color:var(--ink)}
.bld .bb.ok{background:#3f7a55;color:#fff;border-color:#3f7a55}
.bld .bb.money{background:transparent;border-color:transparent;font-style:italic;color:var(--ink2);cursor:default;padding:6px 6px}
.bld-sheet{position:absolute;right:max(12px,env(safe-area-inset-right,0px));top:calc(58px + env(safe-area-inset-top,0px));width:min(430px,44vw);max-height:calc(100% - 58px - var(--bld-foot,120px) - 10px);display:flex;flex-direction:column;background:var(--paper);border:1px solid var(--line);border-radius:18px;box-shadow:var(--shadow);overflow:hidden}
.bld-sheet header{display:flex;align-items:center;gap:6px;padding:12px 14px 8px;border-bottom:1px solid var(--line)}
.bld-sheet header .tab{font:600 15px var(--f-display);background:none;border:0;padding:4px 8px;border-radius:8px;cursor:pointer;color:var(--ink2)}
.bld-sheet header .tab.on{color:var(--ink);box-shadow:inset 0 -2px 0 var(--gold);border-radius:0}
.bld-sheet header .x{margin-left:auto}
.bld-sheet .body{overflow:auto;padding:10px 14px 14px}
.bld-sheet h4{margin:10px 0 6px;font:italic 600 16px var(--f-body);color:var(--rose)}
.bld-sheet h4 small{font:italic 14px var(--f-body);color:var(--ink2);margin-left:6px}
.bld-sheet .sub{margin:0 0 6px;color:var(--ink2);font-style:italic;font-size:15px}
.bld-cats{display:flex;flex-wrap:wrap;gap:5px;margin-bottom:10px}
.bld-cats button{font:600 12.5px var(--f-display);border:1px solid var(--line);background:#fff;border-radius:999px;padding:4px 10px;cursor:pointer;color:var(--ink)}
.bld-cats button.on{background:var(--ink);color:var(--paper);border-color:var(--ink)}
.bld-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(122px,1fr));gap:8px}
.bld-card{position:relative;background:#fff;border:1px solid var(--line);border-radius:12px;padding:6px 6px 7px;display:flex;flex-direction:column;gap:3px;text-align:left;font:inherit;color:inherit;cursor:pointer}
.bld-card:hover,.bld-card:focus-within{border-color:var(--gold);box-shadow:0 0 0 2px rgba(201,154,74,.25)}
.bld-card canvas{width:100%;aspect-ratio:4/3;border-radius:8px;background:linear-gradient(#f7efe4,#ead9c6);display:block}
.bld-card b{font:600 13.5px/1.15 var(--f-display)}
.bld-card .vn{font-style:italic;color:var(--ink2);font-size:14px;line-height:1.1;min-height:15px}
.bld-card .pr{font:600 13px var(--f-display);color:#9a7432}
.bld-card.poor .pr{color:var(--rose)}
.bld-card.poor canvas{opacity:.6}
.bld-card.on{border-color:var(--gold);box-shadow:0 0 0 2px rgba(201,154,74,.35)}
.bld-sw{display:flex;gap:4px;flex-wrap:wrap;margin-top:1px}
.bld-sw button{width:15px;height:15px;padding:0;border-radius:50%;border:1px solid rgba(40,20,20,.22);cursor:pointer}
.bld-sw button.on{box-shadow:0 0 0 2px #fff,0 0 0 3.5px var(--gold)}
.bld-papers{display:grid;grid-template-columns:repeat(auto-fill,minmax(74px,1fr));gap:6px}
.bld-papers .bld-card{padding:4px;gap:2px}.bld-papers canvas{aspect-ratio:3/2}.bld-papers b{font-size:12px}
.bld-dots{display:flex;flex-wrap:wrap;gap:6px}
.bld-dots button{width:24px;height:24px;border-radius:50%;padding:0;border:1px solid rgba(40,20,20,.2);cursor:pointer}
.bld-dots button.on{box-shadow:0 0 0 2px #fff,0 0 0 4px var(--gold)}
.bld-empty{color:var(--ink2);font-style:italic;padding:10px 2px}
@media (max-width:900px){.bld-sheet{left:max(8px,env(safe-area-inset-left,0px));right:max(8px,env(safe-area-inset-right,0px));width:auto;top:auto;bottom:calc(var(--bld-foot,120px) + 4px);max-height:min(52vh,calc(100% - var(--bld-foot,120px) - 70px))}}
@media (max-width:760px){.bld-bar{display:grid;grid-template-columns:1fr auto;grid-template-areas:'what end' 'btns btns';gap:6px 8px;padding:8px 8px 8px 12px;border-radius:16px}
  .bld-what{grid-area:what;align-self:center}.bld-end{grid-area:end}.bld-btns{grid-area:btns;overflow-x:auto;scrollbar-width:none;padding-bottom:1px}.bld-btns::-webkit-scrollbar{display:none}
  .bld-what b{font-size:15px}.bld-what small{font-size:14px}.bld .bb{padding:5px 10px;font-size:12.5px;min-height:32px}.bld-sep{margin:2px 1px}
  .bld-rooms{flex-wrap:nowrap;overflow-x:auto;justify-content:flex-start;scrollbar-width:none;width:100%;padding:2px 0}.bld-rooms::-webkit-scrollbar{display:none}.bld-rooms button{flex:0 0 auto;font-size:12px;padding:3px 10px}
  .bld-cards{grid-template-columns:repeat(auto-fill,minmax(104px,1fr))}.bld-foot{gap:5px}
  .bld-sheet .body>.bld-cats{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}.bld-sheet .body>.bld-cats::-webkit-scrollbar{display:none}.bld-cats button{flex:0 0 auto}}
@media (max-width:420px){.bld .bb.money{display:none}}
`;

export function makeBuild(G, { scenes, homes, view, canvas, uiRoot }) {
  const world = G.world, C = world.catalogue || { items: [], categories: [], prices: {}, floors: [] };
  const season = () => G.clock.season();
  const style = document.createElement('style'); style.textContent = BUILD_CSS; document.head.appendChild(style);
  const go = el('div', 'bld-go off', `<button type="button" aria-label="Redecorate your home"><svg viewBox="0 0 16 16"><path d="M2 14l1-4 7.5-7.5 3 3L6 13z"/><path d="M9 4l3 3"/></svg>Redecorate</button>`);
  const box = el('div', 'bld'); box.style.display = 'none';
  uiRoot.appendChild(go); uiRoot.appendChild(box);
  go.querySelector('button').addEventListener('click', () => open());

  let on = false, scId = null, roomI = -1, sel = null, mv = null, hover = null, tab = null, cat = (C.categories[0] || {}).id, undo = [], down = null, wasPaused = false;
  const pick = {}; // the variant chosen on each catalogue card
  const cur = () => scenes[scId];
  const me = () => G.me();
  const free$ = () => !!G.state.cheats?.money;
  const canPay = n => free$() || me().money >= n;
  const pay = n => { if (!free$()) me().money -= n; };

  // ---------------- what the player has changed, and what's in storage ----------------
  const ovOf = id => ((G.state.build ||= {})[id] ||= { moved: {}, gone: [], added: [], dmoved: {}, dgone: [], dadded: [], rooms: {}, floorColor: {}, n: 0 });
  const houseOf = sc => sc.home.building || sc.home.id;
  const stash = () => ((G.state.stash ||= {})[houseOf(cur())] ||= []);
  const item = id => C.items.find(i => i.id === id);
  const nameOf = (f, decor) => f.name || item(f.cid)?.name || (decor ? DECOR[f.t]?.name : NAMES[f.t]) || cap(an(f.t.replace(/_/g, ' ')));
  const theName = (f, decor) => { const n = nameOf(f, decor); return /^(An?|The) /.test(n) ? n.replace(/^(An?|The) /, 'the ') : /^\S+'s\b/.test(n) ? n : n[0].toLowerCase() + n.slice(1); };
  function worth(f) {
    if (f.price != null) return f.price;
    for (const t of C.tiers || []) if (t.t === f.t && Object.entries(t.if).every(([k, v]) => f[k] === v)) return t.price;
    const p = C.prices?.[f.t] ?? 400; return Array.isArray(p) ? Math.round(p[0] * (f.w || 1) * (f.d || 1) / p[1]) : p;
  }
  const sellFor = f => Math.round(worth(f) * (C.sellBack ?? .5) / 10) * 10;
  // pieces you can pick up (the stairs are part of the house)
  function pieces(sc = cur()) {
    const out = [];
    for (const o of sc.objects) if (o.kind === 'furniture' && o.f._key && o.t !== 'staircase') out.push({ f: o.f, key: o.f._key, obj: o });
    for (const d of sc.home.decor || []) if (d._key) out.push({ f: d, key: d._key, decor: true });
    return out;
  }
  const byKey = (key, decor) => pieces().find(p => p.key === key && !!p.decor === !!decor) || null;
  function lockOf(P) { // what you may move but not part with
    const f = P.f; if (f.secret) return 'It belongs to this house. You can move it, but you can\'t part with it.';
    if (f.t === 'bed' || FURNITURE[f.t]?.use === 'bed') {
      if (f.spare) return 'Every house keeps a spare bed. You can move it, but it stays.';
      const who = Object.values(G.people).find(p => p.def.home?.scene === scId && p.def.home.bed && p.def.home.bed === f.id);
      if (who) return `${who.short || who.name} sleeps in it. Move it, but it stays.`;
    }
    return null;
  }
  // a snapshot to go back to (one step of undo): this home's changes, the store room, the money
  function snapshot() { undo.push({ id: scId, ov: JSON.stringify(ovOf(scId)), st: JSON.stringify(stash()), house: houseOf(cur()), money: me().money }); if (undo.length > 40) undo.shift(); }
  function doUndo() {
    const u = undo.pop(); if (!u) return; cancelMove();
    G.state.build[u.id] = JSON.parse(u.ov); G.state.stash[u.house] = JSON.parse(u.st); me().money = u.money;
    rebuild(u.id); sel = null; render(); G.toast('Undone', '');
  }
  function rebuild(id = scId) { const k = sel?.key, dk = sel?.decor; hover = null; G.rebuildScene(id); if (k) sel = byKey(k, dk); G.saveNow(); }

  // ---------------- where things may go ----------------
  const layerOf = f => { const def = FURNITURE[f.t] || {}; return f.t === 'staircase' ? 'stair' : def.overhead ? 'over' : f.t === 'rug' ? 'rug' : def.flat || def.walk || f.walk ? 'walk' : 'solid'; };
  const CLASH = { solid: ['solid', 'walk', 'stair'], walk: ['solid', 'walk', 'stair'], rug: ['rug', 'stair'], over: ['over'] };
  function holds(sc, skip) { // who holds each tile, by layer (a rug lies under a sofa; a chandelier hangs over a table)
    const H = { solid: {}, walk: {}, rug: {}, over: {}, stair: {} };
    for (const o of sc.objects) { if (o.kind !== 'furniture' || (skip && o.f._key === skip)) continue; const f = o.f, L = layerOf(f);
      for (let y = f.y; y < f.y + (f.d || 1); y++) for (let x = f.x; x < f.x + (f.w || 1); x++) H[L][x + ',' + y] = f; }
    return H;
  }
  const mainExit = sc => (sc.exits.A ? 'A' : Object.keys(sc.exits)[0]);
  const wayOf = (sc, k) => (sc.home.links?.[k] ? 'the stairs' : 'the way in');
  function reach(sc, solid) { // every tile you can walk to from the way in (the front door, or the stairs up to this floor)
    const W = sc.w, seen = new Uint8Array(W * sc.h), q = [];
    for (const [x, y] of sc.exits[mainExit(sc)] || []) if (!solid[y][x]) { seen[y * W + x] = 1; q.push(x, y); }
    while (q.length) { const y = q.pop(), x = q.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= sc.h || solid[ny][nx] || seen[ny * W + nx]) continue; seen[ny * W + nx] = 1; q.push(nx, ny); } }
    return seen;
  }
  function issues(sc, seen, fs) { // what a person walking through would find they can't get to
    const W = sc.w, out = new Map(), ok = (x, y) => x >= 0 && y >= 0 && x < W && y < sc.h && !!seen[y * W + x];
    const m = mainExit(sc), ex = sc.exits[m] || []; let n = 0; for (const v of seen) n += v; if (n <= ex.length) { out.set('exit', `It would block ${wayOf(sc, m)}`); return out; }
    for (const k in sc.exits) if (!sc.exits[k].some(([x, y]) => ok(x, y))) out.set('exit' + k, `It would block ${wayOf(sc, k)}`);
    for (const [x, y] of sc.doorway || []) if (!ok(x, y)) out.set(`door${x},${y}`, 'It would block a doorway');
    for (const r of sc.rooms) if (r.rect) { const [rx, ry, rw, rh] = r.rect; let any = false; for (let y = ry; y < ry + rh && !any; y++) for (let x = rx; x < rx + rw && !any; x++) any = ok(x, y); if (!any) out.set('room' + r.id, `It would shut off ${r.name.replace(/^The /, 'the ')}`); }
    for (const f of fs) { if (!(f.use || FURNITURE[f.t]?.use) || layerOf(f) !== 'solid') continue; const w = f.w || 1, d = f.d || 1; let any = false;
      for (let x = f.x; x < f.x + w; x++) any = any || ok(x, f.y - 1) || ok(x, f.y + d); for (let y = f.y; y < f.y + d; y++) any = any || ok(f.x - 1, y) || ok(f.x + w, y);
      if (!any) out.set('use' + f._key, f); }
    return out;
  }
  const yes = { ok: true, why: '' }, no = why => ({ ok: false, why });
  function check(spec, x, y, skip) {
    const sc = cur(), L = sc.home.layout, ch = (i, j) => (L[j] || '')[i] || ' ', w = spec.w || 1, d = spec.d || 1;
    if (spec.decor) return checkDecor(spec, x, y, skip);
    const H = holds(sc, skip), layer = layerOf(spec); let room = null;
    for (let ty = y; ty < y + d; ty++) for (let tx = x; tx < x + w; tx++) {
      if (tx < 0 || ty < 0 || tx >= sc.w || ty >= sc.h || ch(tx, ty) === ' ') return no('There\'s no floor there');
      if (sc.structural[ty][tx]) return no(sc.wallTiles[ty][tx] ? 'That\'s the wall' : 'There\'s no floor there');
      const c = ch(tx, ty); if (c === 'd' || /[A-Z]/.test(c)) return no('Not in a doorway');
      const r = sc.roomAt[ty][tx]; if (r < 0) return no('There\'s no floor there'); if (room === null) room = r; else if (r !== room) return no('Keep it inside one room');
      for (const k of CLASH[layer]) { const o = H[k][tx + ',' + ty]; if (o) return no(o.t === 'staircase' ? 'Not on the stairs' : `Not on top of ${theName(o)}`); }
    }
    if ((C.againstWall || AGAINST_WALL).includes(spec.t)) for (let tx = x; tx < x + w; tx++) if (!sc.wallTiles[y - 1]?.[tx]) return no('It needs to stand against the wall');
    if (tallPiece(spec)) for (const dd of sc.home.decor || []) if (dd.y === y && dd.x < x + w && x < dd.x + (dd.w || 1)) return no(`It would hide ${theName(dd, true)}`);
    if (layer !== 'solid') return yes;
    // walking: what you could get to before, and what you could get to with it there
    const fs0 = sc.objects.filter(o => o.kind === 'furniture').map(o => o.f), seen0 = reach(sc, sc.solid), before = issues(sc, seen0, fs0);
    const solid = sc.structural.map(r => r.slice()); for (const k in H.solid) { const [i, j] = k.split(',').map(Number); solid[j][i] = true; }
    for (let ty = y; ty < y + d; ty++) for (let tx = x; tx < x + w; tx++) solid[ty][tx] = true;
    const placed = { ...spec, x, y, _key: skip || '+new' }, seen = reach(sc, solid), after = issues(sc, seen, [...fs0.filter(f => f._key !== skip), placed]);
    for (const [k, v] of after) if (!before.has(k)) return no(typeof v === 'string' ? v : v === placed ? 'There\'d be no way to get to it' : `It would block the way to ${theName(v)}`);
    for (let i = 0; i < seen.length; i++) if (seen0[i] && !seen[i] && !solid[Math.floor(i / sc.w)][i % sc.w]) return no('It would shut off a corner of the room');
    return yes;
  }
  function checkDecor(spec, x, y, skip) { // a picture hangs on a far wall, above the floor, never over a window or a door
    const sc = cur(), L = sc.home.layout, ch = (i, j) => (L[j] || '')[i] || ' ', w = spec.w || 1; let room = null;
    for (let tx = x; tx < x + w; tx++) {
      const b = ch(tx, y), u1 = ch(tx, y - 1), u2 = ch(tx, y - 2);
      if (y < 1 || ' #W'.includes(b)) return no('Pictures hang on a wall');
      if (u1 === 'W' || u2 === 'W') return no('Not over a window');
      if (u1 !== '#') return no('Pictures hang on the far wall');
      if (b === 'd' || /[A-Z]/.test(b)) return no('Not over a doorway');
      const r = sc.roomAt[y]?.[tx]; if (r == null || r < 0) return no('Pictures hang on a wall'); if (room === null) room = r; else if (r !== room) return no('Keep it on one room\'s wall');
    }
    for (const d of sc.home.decor || []) if (d._key !== skip && d.y === y && d.x < x + w && x < d.x + (d.w || 1)) return no(`${cap(theName(d, true))} hangs there`);
    for (const o of sc.objects) { const f = o.f; if (o.kind !== 'furniture' || f.y !== y || f.x >= x + w || x >= f.x + (f.w || 1) || !tallPiece(f)) continue; return no(`It would hang behind ${theName(f)}`); }
    return yes;
  }
  // the far-wall row for a picture at column x near tile row y: walk up the room to the first floor row under a wall
  function wallRow(x, y) {
    const sc = cur(), wt = sc.wallTiles, floor = (i, j) => j >= 0 && j < sc.h && !wt[j][i] && !sc.structural[j][i];
    let j = clamp(y, 0, sc.h - 1); if (!floor(x, j)) { for (let k = 1; k <= 2; k++) if (floor(x, j + k)) { j += k; break; } }
    if (!floor(x, j)) return y;
    while (j > 0 && floor(x, j - 1)) j--;
    return j;
  }

  // ---------------- moving, turning, storing, selling, buying ----------------
  const facingOf = f => f.facing || 'down';
  const canTurn = f => !!FACINGS[f.t];
  function select(P) { sel = P; if (P && roomI >= 0) { const r = cur().roomAt[P.f.y]?.[P.f.x]; if (r >= 0 && r !== roomI) roomI = r; } render(); }
  function beginMove(sticky, grab) { // pick up the selected piece: a ghost follows the pointer or the arrow keys
    if (!sel) return; const f = sel.f, spec = { ...f, decor: sel.decor };
    mv = { spec, key: sel.key, x: f.x, y: f.y, ok: true, why: '', sticky, grab: grab || [0, 0], from: [f.x, f.y], facing: f.facing };
    if (sel.obj) sel.obj.hidden = true; ghostAt(f.x, f.y); render();
  }
  function beginPlace(spec, src) { // a new piece (bought, or out of storage): the ghost appears in the room for you to place
    cancelMove(); sel = null; const w = spec.w || 1, d = spec.d || 1; if (src.cid) spec.cid = src.cid;
    mv = { spec, key: null, src, x: 0, y: 0, ok: false, why: '', sticky: true, grab: spec.decor ? [Math.floor(w / 2), 0] : [Math.floor(w / 2), d - 1], facing: spec.facing };
    const sc = cur(), r = roomI >= 0 ? sc.rooms[roomI]?.rect : null, [rx, ry, rw, rh] = r || [0, 0, sc.w, sc.h], cx = rx + Math.floor((rw - w) / 2), cy = ry + Math.floor((rh - d) / 2);
    let best = null;
    for (let rad = 0; rad < Math.max(rw, rh) + 2 && !best; rad++) for (let dy = -rad; dy <= rad && !best; dy++) for (let dx = -rad; dx <= rad && !best; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== rad) continue; const x = cx + dx, y = spec.decor ? wallRow(cx + dx, ry) : cy + dy;
      if (check(spec, x, y).ok) best = [x, y]; }
    const [x, y] = best || [cx, spec.decor ? wallRow(cx, ry) : cy]; ghostAt(x, y); tab = null; render();
  }
  function ghostAt(x, y) { if (!mv) return; mv.x = x; mv.y = y; const r = check({ ...mv.spec, facing: mv.facing }, x, y, mv.key); const changed = r.ok !== mv.ok || r.why !== mv.why; mv.ok = r.ok; mv.why = r.why; if (changed) renderBar(); }
  function cancelMove() { if (!mv) return; if (sel?.obj) sel.obj.hidden = false; mv = null; render(); }
  function place() {
    if (!mv) return; if (!mv.ok) { G.toast('It can\'t go there', mv.why); return; }
    const m = mv, ov = ovOf(scId), decor = !!m.spec.decor, at = { x: m.x, y: m.y, ...(m.facing ? { facing: m.facing } : {}) };
    if (m.key && m.from[0] === m.x && m.from[1] === m.y && m.facing === m.spec.facing) { cancelMove(); return; } // put down where it was
    if (m.src?.buy && !canPay(m.src.price)) { G.toast('Not enough money', `It costs ${G.price(m.src.price)}.`); return; }
    snapshot();
    if (m.key && !m.key.startsWith('+')) (decor ? ov.dmoved : ov.moved)[m.key] = at;
    else if (m.key) Object.assign((decor ? ov.dadded : ov.added).find(a => a.k === m.key) || {}, at);
    else { const k = '+' + (ov.n = (ov.n || 0) + 1), { decor: _d, ...spec } = m.spec, add = { ...spec, ...at, k };
      if (m.src.buy) { pay(m.src.price); add.price = m.src.price; add.cid = m.src.cid; }
      if (m.src.stash != null) stash().splice(m.src.stash, 1);
      (decor ? ov.dadded : ov.added).push(add); m.key = k;
      G.toast(m.src.buy ? 'Bought' : 'Out of storage', `${nameOf(add, decor)}${m.src.buy && !free$() ? ' · ' + G.price(m.src.price) : ''}`); }
    mv = null; rebuild(); sel = byKey(m.key, decor); render();
  }
  function turn() {
    const f = mv ? mv.spec : sel?.f; if (!f || !canTurn(f)) return; const L = FACINGS[f.t], nf = L[(L.indexOf(mv ? (mv.facing || 'down') : facingOf(f)) + 1) % L.length];
    if (mv) { mv.facing = nf; ghostAt(mv.x, mv.y); thumbs.delete('ghost'); render(); return; }
    const r = check({ ...f, facing: nf }, f.x, f.y, sel.key); if (!r.ok) { G.toast('It can\'t face that way', r.why); return; }
    snapshot(); const ov = ovOf(scId);
    if (sel.key.startsWith('+')) Object.assign(ov.added.find(a => a.k === sel.key) || {}, { facing: nf }); else ov.moved[sel.key] = { ...(ov.moved[sel.key] || { x: f.x, y: f.y }), facing: nf };
    rebuild(); render();
  }
  function takeAway(P) { const ov = ovOf(scId), d = !!P.decor;
    if (P.key.startsWith('+')) { const L = d ? ov.dadded : ov.added, i = L.findIndex(a => a.k === P.key); if (i >= 0) L.splice(i, 1); }
    else { (d ? ov.dgone : ov.gone).push(P.key); delete (d ? ov.dmoved : ov.moved)[P.key]; } }
  function clean(P) { const { _key, k, x, y, ...o } = P.f; if (o.id && o.id.includes('~')) delete o.id; if (P.decor) o.decor = true; return o; }
  function store() { if (!sel) return; const why = lockOf(sel); if (why) { G.toast('It stays', why); return; }
    snapshot(); const P = sel; stash().push(clean(P)); takeAway(P); cancelMove(); sel = null; rebuild(); render(); G.toast('Put away', `${nameOf(P.f, P.decor)} is in storage.`); }
  function sell() { if (!sel) return; const why = lockOf(sel); if (why) { G.toast('It stays', why); return; }
    const P = sel, n = sellFor(P.f); snapshot(); me().money += n; takeAway(P); cancelMove(); sel = null; rebuild(); render(); G.toast('Sold', `${nameOf(P.f, P.decor)} · ${G.price(n)}`); }
  function nudge(dx, dy) {
    if (!mv) { if (!sel) return; beginMove(true); }
    const x = mv.x + dx; let y = mv.y + dy;
    if (mv.spec.decor) { if (dy) return; y = wallRow(x, mv.y); }
    ghostAt(x, y);
  }

  // ---------------- floors and walls ----------------
  function focusRoom() { const sc = cur(); if (roomI >= 0) return sc.rooms[roomI]; const t = sc.roomOf(Math.floor(me().x / TS), Math.floor((me().y - 4) / TS)); return t || sc.rooms[0]; }
  const tilesOf = r => (r.rect ? r.rect[2] * r.rect[3] : 20);
  const floorOf = r => r.floor || cur().home.floor || 'oak';
  const wallOf = r => ({ ...(cur().home.wall || {}), ...(r.wall || {}) });
  function setFloor(r, id) { const fl = C.floors.find(f => f.id === id); if (!fl || floorOf(r) === id) return; const cost = fl.tile * tilesOf(r);
    if (!canPay(cost)) { G.toast('Not enough money', `New floors here would cost ${G.price(cost)}.`); return; }
    snapshot(); pay(cost); const ov = ovOf(scId); ov.rooms[r.name] = { ...(ov.rooms[r.name] || {}), floor: id }; rebuild(); render(); G.toast(fl.name, `${r.name}${free$() ? '' : ' · ' + G.price(cost)}`); }
  function setTint(kind, c) { if ((cur().home.floorColor || {})[kind] === c) return; const cost = 400; if (!canPay(cost)) { G.toast('Not enough money', ''); return; }
    snapshot(); pay(cost); const ov = ovOf(scId); ov.floorColor = { ...(ov.floorColor || {}), [kind]: c || undefined }; if (!c) delete ov.floorColor[kind]; rebuild(); render(); }
  function setWall(r, ch) { const now = wallOf(r), next = { paper: now.paper || 'plain', c: now.c, c2: now.c2, panel: !!now.panel, panelC: now.panelC || '#f6f4ee', ...ch };
    if (JSON.stringify([now.paper || 'plain', now.c, now.c2, !!now.panel]) === JSON.stringify([next.paper, next.c, next.c2, next.panel])) return;
    const cost = next.paper === 'plain' ? C.walls?.paint ?? 1200 : C.walls?.paper ?? 2800;
    if (!canPay(cost)) { G.toast('Not enough money', `The walls here would cost ${G.price(cost)}.`); return; }
    snapshot(); pay(cost); const ov = ovOf(scId); ov.rooms[r.name] = { ...(ov.rooms[r.name] || {}), wall: next }; rebuild(); render(); }

  // ---------------- pictures: catalogue thumbnails, floor and wall swatches ----------------
  const thumbs = new Map();
  function bounds(c) { // the drawn part of a sprite (its padding trimmed), cached on the canvas
    if (c._b) return c._b; const k = document.createElement('canvas'); k.width = c.width; k.height = c.height; const g = k.getContext('2d', { willReadFrequently: true }); g.drawImage(c, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
    for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) if (d[(y * c.width + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return (c._b = x1 > x0 ? [x0, y0, x1 - x0 + 2, y1 - y0 + 2] : [0, 0, c.width, c.height]);
  }
  function thumb(spec, W = 168, H = 126) {
    const key = JSON.stringify([spec, season(), W, H]); let src = thumbs.get(key);
    if (!src) {
      src = document.createElement('canvas'); src.width = W; src.height = H; const g = src.getContext('2d'); g.imageSmoothingQuality = 'high';
      if (spec.decor) { // a stretch of wall with the thing hanging on it
        const w = (spec.w || 1) * TS, ww = w + 22, k = Math.min(W / ww, H / 34); g.save(); g.translate((W - ww * k) / 2, (H - 34 * k) / 2); g.scale(k, k);
        paintWall(g, 0, 0, 32, ww, { ...(wallOf(focusRoom() || {}) || {}) }); wallDecor(g, spec, 11, 32); g.restore();
      } else {
        const sp = paintFurniture({ ...spec, x: 0, y: 0 }, season()), [bx, by, bw, bh] = bounds(sp.c), k = Math.min(W * .86 / bw, H * .84 / bh, 1.6);
        g.fillStyle = 'rgba(80,50,40,.10)'; g.beginPath(); g.ellipse(W / 2, H / 2 + bh * k / 2 - 2, Math.min(W * .4, bw * k * .55), 5, 0, 0, 7); g.fill();
        g.drawImage(sp.c, bx, by, bw, bh, (W - bw * k) / 2, (H - bh * k) / 2, bw * k, bh * k);
      }
      thumbs.set(key, src); if (thumbs.size > 300) thumbs.delete(thumbs.keys().next().value);
    }
    const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(src, 0, 0); return c;
  }
  function floorSwatch(type, tint) {
    const key = JSON.stringify(['floor', type, tint, cur().home.floorColor]); let src = thumbs.get(key);
    if (!src) { const s = blankScene('swatch', 3, 2, { fill: type, inside: true, floorColor: { ...(cur().home.floorColor || {}), ...(tint || {}) } }); s.wallTiles = s.ground.map(r => r.map(() => false)); s.decals = [];
      src = paintChunk(s, 0, 0, world.palette.ground, season()); thumbs.set(key, src); }
    const c = document.createElement('canvas'); c.width = 144; c.height = 96; c.getContext('2d').drawImage(src, 0, 0, 144, 96); return c;
  }
  function wallSwatch(wall) {
    const c = document.createElement('canvas'); c.width = 120; c.height = 80; const g = c.getContext('2d'); g.scale(120 / 48, 80 / 32); paintWall(g, 0, 0, 32, 48, wall); return c;
  }
  const dot = p => p.c || p.head || p.velvet || p.cloth || p.skirt || p.dress || p.colors?.[0] || p.bg || WOODS[p.wood] || p.pot || p.towel || p.c2 || '#e8dcc8';

  // ---------------- the bar, the room chips, the sheet ----------------
  box.innerHTML = `<div class="bld-sheet" style="display:none"></div><div class="bld-foot"><div class="bld-rooms"></div><div class="bld-bar"></div></div>`;
  const sheetEl = box.querySelector('.bld-sheet'), roomsEl = box.querySelector('.bld-rooms'), barEl = box.querySelector('.bld-bar'), footEl = box.querySelector('.bld-foot');
  const btn = (label, a, opts = {}) => `<button type="button" class="bb${opts.cls ? ' ' + opts.cls : ''}" data-b="${a}"${opts.off ? ' disabled' : ''}${opts.title ? ` title="${esc(opts.title)}"` : ''}>${label}</button>`;
  function render() { if (!on) return; renderRooms(); renderBar(); renderSheet(); }
  function renderRooms() {
    const sc = cur(), floors = Object.entries(sc.home.links || {}).map(([k, l]) => l).filter(l => scenes[l.to]);
    roomsEl.innerHTML = sc.rooms.map((r, i) => `<button type="button" data-r="${i}" class="${i === roomI ? 'on' : ''}">${esc(r.name)}</button>`).join('')
      + `<button type="button" data-r="-1" class="${roomI < 0 ? 'on' : ''}">The whole floor</button>` + floors.map(l => `<button type="button" class="floor" data-f="${esc(l.to)}">${esc(l.label || 'Another floor')} ›</button>`).join('');
  }
  function renderBar() {
    if (!on) return; const has = !!sel && !mv, f = mv ? mv.spec : sel?.f, lock = sel && lockOf(sel);
    let what;
    if (mv) what = `<b>${esc(nameOf(mv.spec, mv.spec.decor))}</b>${mv.ok ? `<small>${mv.src?.buy ? (free$() ? 'On the house' : G.price(mv.src.price)) + ' · ' : ''}${matchMedia('(pointer:coarse)').matches ? 'Tap a spot, then place it' : 'Click to place it · arrows to nudge'}</small>` : `<small class="bad">${esc(mv.why)}</small>`}`;
    else if (sel) what = `<b>${esc(nameOf(sel.f, sel.decor))}</b><small>${canTurn(sel.f) ? cap(FACE_WORD[facingOf(sel.f)]) + ' · ' : ''}${lock ? 'Stays with the house' : 'Sells for ' + G.price(sellFor(sel.f))}</small>`;
    else what = `<b>${esc(roomI < 0 ? cur().name : focusRoom()?.name || cur().name)}</b><small>${matchMedia('(pointer:coarse)').matches ? 'Tap a piece to pick it up' : 'Click a piece to pick it up, or drag it'}</small>`;
    barEl.innerHTML = `<div class="bld-what">${what}</div><div class="bld-btns">
      <div class="bld-group">${mv ? btn('Place', 'place', { cls: 'ok', off: !mv.ok }) + btn('Turn', 'turn', { off: !canTurn(f), title: 'Turn it (R)' }) + btn('Cancel', 'cancel')
        : btn('Move', 'move', { off: !has, title: 'Move (arrow keys)' }) + btn('Turn', 'turn', { off: !has || !canTurn(f), title: 'Turn it (R)' }) + btn('Store', 'store', { off: !has || !!lock, title: 'Put it in storage (Delete)' }) + btn(has && !lock ? `Sell · ${G.price(sellFor(f))}` : 'Sell', 'sell', { off: !has || !!lock })}</div>
      <div class="bld-sep"></div>
      <div class="bld-group">${btn('Catalogue', 'cat', { cls: tab === 'cat' ? 'on' : '' })}${btn(`Storage${stash().length ? ' · ' + stash().length : ''}`, 'stash', { cls: tab === 'stash' ? 'on' : '' })}${btn('Floors &amp; walls', 'floors', { cls: tab === 'floors' ? 'on' : '' })}${btn('Undo', 'undo', { off: !undo.length, title: 'Undo (Ctrl+Z)' })}</div></div>
      <div class="bld-group bld-end">${btn(esc(G.money(me())), 'money', { cls: 'money' })}${btn('Done', 'done', { cls: 'primary' })}</div>`;
    requestAnimationFrame(() => box.style.setProperty('--bld-foot', footEl.offsetHeight + 'px'));
  }
  function renderSheet() {
    if (!tab) { sheetEl.style.display = 'none'; return; }
    sheetEl.style.display = '';
    const head = `<header>${[['cat', 'Catalogue'], ['stash', 'Storage'], ['floors', 'Floors &amp; walls']].map(([t, n]) => `<button type="button" class="tab${t === tab ? ' on' : ''}" data-t="${t}">${n}</button>`).join('')}${btn('✕', 'close', { cls: 'x', title: 'Close' })}</header>`;
    sheetEl.innerHTML = head + '<div class="body"></div>'; const body = sheetEl.querySelector('.body');
    if (tab === 'cat') {
      body.innerHTML = `<div class="bld-cats">${C.categories.map(c => `<button type="button" data-c="${c.id}" class="${c.id === cat ? 'on' : ''}">${esc(c.name)}</button>`).join('')}</div><div class="bld-cards"></div>`;
      const grid = body.querySelector('.bld-cards');
      for (const it of C.items.filter(i => i.cat === cat)) grid.appendChild(card(it));
      if (!grid.firstChild) grid.innerHTML = '<div class="bld-empty">Nothing here yet.</div>';
    } else if (tab === 'stash') {
      const S = stash(); body.innerHTML = S.length ? `<p class="sub">Put away for later: choose one to bring it back.</p><div class="bld-cards"></div>` : '<div class="bld-empty">The store room is empty. Pick up a piece and choose Store to keep it here.</div>';
      const grid = body.querySelector('.bld-cards');
      S.forEach((s, i) => { const b = el('div', 'bld-card'); b.tabIndex = 0; b.setAttribute('role', 'button'); b.appendChild(thumb(s)); b.insertAdjacentHTML('beforeend', `<b>${esc(nameOf(s, s.decor))}</b><span class="vn">In storage</span>`);
        const goIt = () => beginPlace({ ...s }, { stash: i }); b.addEventListener('click', goIt); b.addEventListener('keydown', e => { if (e.key === 'Enter') goIt(); }); grid?.appendChild(b); });
    } else if (tab === 'floors') {
      const r = focusRoom(); if (!r) { body.innerHTML = '<div class="bld-empty">Choose a room first.</div>'; return; }
      const fl = floorOf(r), wall = wallOf(r), ht = cur().home.floorColor || {};
      body.innerHTML = `<p class="sub">${esc(r.name)}${roomI < 0 ? ' (choose another room below)' : ''}</p><h4>The floor <small>priced for this room</small></h4><div class="bld-cards fl"></div><div class="tints"></div>
        <h4>The walls <small>${G.price(C.walls?.paint ?? 1200)} to paint · ${G.price(C.walls?.paper ?? 2800)} to paper</small></h4><div class="bld-papers"></div><h4>Colour</h4><div class="bld-dots paints"></div>
        <h4>Panelling</h4><div class="bld-cats pan"><button type="button" data-p="1" class="${wall.panel ? 'on' : ''}">Panelled below</button><button type="button" data-p="0" class="${wall.panel ? '' : 'on'}">Plain to the floor</button></div>`;
      const fg = body.querySelector('.fl');
      for (const f of C.floors) { const b = el('button', 'bld-card' + (f.id === fl ? ' on' : '')); b.type = 'button'; b.appendChild(floorSwatch(f.id)); b.insertAdjacentHTML('beforeend', `<b>${esc(f.name)}</b><span class="pr">${f.id === fl ? 'Laid' : free$() ? 'Free' : G.price(f.tile * tilesOf(r))}</span>`); b.addEventListener('click', () => setFloor(r, f.id)); fg.appendChild(b); }
      const tints = body.querySelector('.tints'), tint = (kind, list, label) => { tints.innerHTML = `<h4>${label} <small>through the whole floor · ${G.price(400)}</small></h4><div class="bld-dots">${list.map(([n, c]) => `<button type="button" title="${esc(n)}" data-tint="${c || ''}" style="background:${c || '#f7f2ea'}" class="${(ht[kind] || null) === c ? 'on' : ''}"></button>`).join('')}</div>`;
        tints.querySelectorAll('[data-tint]').forEach(b => b.addEventListener('click', () => setTint(kind, b.dataset.tint || null))); };
      if (fl === 'carpet' && C.carpets) tint('carpet', C.carpets, 'Carpet colour'); if (fl === 'marble' && C.marbles) tint('marble', C.marbles, 'Marble');
      const pg = body.querySelector('.bld-papers');
      for (const [id, n] of C.papers || []) { const b = el('button', 'bld-card' + ((wall.paper || 'plain') === id ? ' on' : '')); b.type = 'button'; b.appendChild(wallSwatch({ ...wall, paper: id })); b.insertAdjacentHTML('beforeend', `<b>${esc(n)}</b>`); b.addEventListener('click', () => setWall(r, { paper: id })); pg.appendChild(b); }
      const pd = body.querySelector('.paints'); for (const [n, c, c2] of C.paints || []) { const b = el('button', wall.c === c ? 'on' : ''); b.type = 'button'; b.title = n; b.style.background = `linear-gradient(135deg,${c} 60%,${c2} 60%)`; b.addEventListener('click', () => setWall(r, { c, c2 })); pd.appendChild(b); }
      body.querySelectorAll('.pan [data-p]').forEach(b => b.addEventListener('click', () => setWall(r, { panel: b.dataset.p === '1' })));
    }
  }
  function card(it) {
    const vs = it.variants || [], vi = clamp(pick[it.id] || 0, 0, Math.max(0, vs.length - 1)), v = vs[vi], price = v?.price || it.price;
    const spec = { t: it.t, w: it.w || 1, d: it.d || 1, ...(it.p || {}), ...(v?.p || {}), ...(it.decor ? { decor: true } : {}) };
    for (const k in spec) if (spec[k] === null) delete spec[k];
    const b = el('div', 'bld-card' + (canPay(price) ? '' : ' poor')); b.tabIndex = 0; b.setAttribute('role', 'button'); b.setAttribute('aria-label', `${it.name}${v ? ', ' + v.n : ''}, ${G.price(price)}`);
    b.appendChild(thumb(spec));
    b.insertAdjacentHTML('beforeend', `<b>${esc(it.name)}</b><span class="vn">${esc(v?.n || '')}</span>${vs.length > 1 ? `<div class="bld-sw">${vs.map((x, i) => `<button type="button" data-v="${i}" title="${esc(x.n)}" class="${i === vi ? 'on' : ''}" style="background:${dot({ ...(it.p || {}), ...x.p })}"></button>`).join('')}</div>` : ''}<span class="pr">${free$() ? 'Free' : G.price(price)}${canPay(price) ? '' : ' · more than you have'}</span>`);
    b.addEventListener('click', e => { const s = e.target.closest('[data-v]'); if (s) { e.stopPropagation(); pick[it.id] = +s.dataset.v; b.replaceWith(card(it)); return; }
      if (!canPay(price)) { G.toast('Not enough money', `${it.name} costs ${G.price(price)}.`); return; } beginPlace(spec, { buy: true, price, cid: it.id }); });
    b.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target === b) b.click(); });
    return b;
  }
  box.addEventListener('click', e => {
    const b = e.target.closest('[data-b],[data-r],[data-f],[data-t],[data-c]'); if (!b || b.disabled) return;
    if (b.dataset.r != null) { roomI = +b.dataset.r; cancelMove(); render(); return; }
    if (b.dataset.f) { toFloor(b.dataset.f); return; }
    if (b.dataset.t) { tab = b.dataset.t; renderSheet(); renderBar(); return; }
    if (b.dataset.c) { cat = b.dataset.c; renderSheet(); return; }
    const a = b.dataset.b;
    if (a === 'move') beginMove(true); if (a === 'turn') turn(); if (a === 'store') store(); if (a === 'sell') sell(); if (a === 'place') place(); if (a === 'cancel') cancelMove();
    if (a === 'cat' || a === 'stash' || a === 'floors') { tab = tab === a ? null : a; renderSheet(); renderBar(); }
    if (a === 'close') { tab = null; renderSheet(); renderBar(); } if (a === 'undo') doUndo(); if (a === 'done') close();
  });

  // ---------------- pointer and keys ----------------
  // the picture inside the canvas element (it is letterboxed when the screen is narrower than the view allows)
  const content = () => { const r = canvas.getBoundingClientRect(), k = Math.min(r.width / view.VW, r.height / view.VH), w = view.VW * k, h = view.VH * k; return { left: r.left + (r.width - w) / 2, top: r.top + (r.height - h) / 2, width: w, height: h }; };
  const toWorld = e => { const r = content(); return view.toWorld((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); };
  const tile = v => Math.floor(v / TS);
  function anchor(p, grab) { if (mv?.spec.decor) { const x = tile(p.x) - grab[0]; return [x, wallRow(x, tile(p.y))]; } return [tile(p.x) - grab[0], tile(p.y) - grab[1]]; }
  const probe = document.createElement('canvas'); probe.width = probe.height = 1; const pg = probe.getContext('2d', { willReadFrequently: true });
  function alpha(c, x, y) { if (x < 0 || y < 0 || x >= c.width || y >= c.height) return 0; pg.clearRect(0, 0, 1, 1); pg.drawImage(c, x, y, 1, 1, 0, 0, 1, 1); return pg.getImageData(0, 0, 1, 1).data[3]; }
  function hitAt(p) { // what's under the pointer: the front-most thing drawn there, then pictures, then rugs
    const sc = cur(), se = season(), list = sc.objects.filter(o => o.kind === 'furniture' && o.f._key && o.t !== 'staircase' && o.t !== 'rug' && !o.hidden).sort((a, b) => b.z - a.z);
    for (const o of list) { const sp = objectSprite(o, se), lx = (p.x - (o.x + sp.ox)) * R, ly = (p.y - (o.y + sp.oy)) * R;
      if (lx < 0 || ly < 0 || lx >= sp.c.width || ly >= sp.c.height) continue;
      if ([[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]].some(([dx, dy]) => alpha(sp.c, Math.floor(lx + dx), Math.floor(ly + dy)) > 90)) return byKey(o.f._key); }
    for (const d of sc.home.decor || []) if (d._key && p.x >= d.x * TS && p.x < (d.x + (d.w || 1)) * TS && p.y >= d.y * TS - 28 && p.y < d.y * TS - 3) return byKey(d._key, true);
    const tx = tile(p.x), ty = tile(p.y); for (const o of list) if (!o.overhead && tx >= o.f.x && tx < o.f.x + (o.f.w || 1) && ty >= o.f.y && ty < o.f.y + (o.f.d || 1)) return byKey(o.f._key); // a thin thing: its footprint
    for (const o of sc.objects) if (o.kind === 'furniture' && o.t === 'rug' && o.f._key && tx >= o.f.x && tx < o.f.x + (o.f.w || 1) && ty >= o.f.y && ty < o.f.y + (o.f.d || 1)) return byKey(o.f._key);
    return null;
  }
  canvas.addEventListener('pointerdown', e => {
    if (!on) return; const p = toWorld(e); down = { cx: e.clientX, cy: e.clientY, type: e.pointerType, moved: false }; try { canvas.setPointerCapture(e.pointerId); } catch (err) { }
    if (mv?.sticky) { const [x, y] = anchor(p, mv.grab); down.onGhost = x === mv.x && y === mv.y; if (!down.onGhost) ghostAt(x, y); return; }
    const h = hitAt(p);
    if (h) { if (mv) cancelMove(); select(h); down.piece = h; down.grab = h.decor ? [tile(p.x) - h.f.x, 0] : [tile(p.x) - h.f.x, tile(p.y) - h.f.y]; }
    else { cancelMove(); sel = null; const r = cur().roomAt[tile(p.y)]?.[tile(p.x)]; if (roomI >= 0 && r >= 0 && r !== roomI) roomI = r; render(); }
  });
  canvas.addEventListener('pointermove', e => {
    if (!on) return; const p = toWorld(e);
    if (!down) { if (e.pointerType === 'mouse') { if (mv?.sticky) { const [x, y] = anchor(p, mv.grab); if (x !== mv.x || y !== mv.y) ghostAt(x, y); } else hover = hitAt(p); } return; }
    if (!down.moved && Math.hypot(e.clientX - down.cx, e.clientY - down.cy) < 6) return;
    down.moved = true; hover = null;
    if (down.piece && !mv) beginMove(false, down.grab);
    if (mv) { const [x, y] = anchor(p, mv.grab); if (x !== mv.x || y !== mv.y) ghostAt(x, y); }
  });
  const up = e => {
    if (!on || !down) return; const d = down; down = null;
    if (mv && !mv.sticky) { if (mv.ok) place(); else { G.toast('It can\'t go there', mv.why); cancelMove(); } return; }
    if (mv?.sticky && (d.type === 'mouse' || (d.onGhost && !d.moved))) { if (mv.ok) place(); else if (d.type !== 'mouse' || !d.moved) G.toast('It can\'t go there', mv.why); }
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', () => { down = null; if (mv && !mv.sticky) cancelMove(); });
  addEventListener('keydown', e => {
    if (!on || e.target.closest?.('input,textarea,select')) return; const k = e.code;
    const dir = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] }[k];
    if (dir) { e.preventDefault(); nudge(...dir); return; }
    if (k === 'KeyR') turn(); else if (k === 'Enter' || k === 'Space') { if (e.target.closest?.('button,[role=button]')) return; e.preventDefault(); if (mv) place(); else if (sel) beginMove(true); }
    else if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); if (sel && !mv) store(); }
    else if (k === 'KeyZ' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); doUndo(); }
    else if (k === 'BracketRight' || k === 'BracketLeft') { const L = pieces().filter(P => roomI < 0 || cur().roomAt[P.f.y]?.[P.f.x] === roomI); if (!L.length) return; const i = L.findIndex(P => P.key === sel?.key && !!P.decor === !!sel?.decor); cancelMove(); select(L[(i + (k === 'BracketRight' ? 1 : L.length - 1) + (i < 0 ? 1 : 0)) % L.length]); }
  });

  // ---------------- drawing over the room: the grid, the selection, the ghost ----------------
  const ghostSprites = new Map();
  function ghostSprite(spec) { const key = JSON.stringify({ ...spec, x: 0, y: 0, k: 0, _key: 0 }) + season(); let sp = ghostSprites.get(key); if (!sp) { sp = paintFurniture({ ...spec, x: 0, y: 0 }, season()); ghostSprites.set(key, sp); if (ghostSprites.size > 30) ghostSprites.delete(ghostSprites.keys().next().value); } return sp; }
  function footRect(ctx, f, decor, fill, line, wd = .7) {
    const w = (f.w || 1) * TS, x = f.x * TS; let y, h; if (decor) { y = f.y * TS - 27; h = 24; } else { y = f.y * TS; h = (f.d || 1) * TS; }
    ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(x + .5, y + .5, w - 1, h - 1, 2.4); ctx.fill(); ctx.strokeStyle = line; ctx.lineWidth = wd; ctx.stroke();
  }
  function pill(ctx, t, x, y, bg, fg) { ctx.save(); ctx.font = `600 5.6px ${world.fonts.display}`; const w = ctx.measureText(t).width + 9; ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - 6.6, w, 9, 4.5); ctx.fill(); ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.fillText(t, x, y); ctx.restore(); }
  function overlay(ctx, time, sc) {
    if (!on || sc !== cur()) return; ctx.save();
    const r = roomI >= 0 ? sc.rooms[roomI]?.rect : null, Z = view.zoom || 1, cx = view.cam.x, cy = view.cam.y, VW = view.VW / Z, VH = view.VH / Z;
    if (r) { const x0 = (r[0] - .15) * TS, y0 = (r[1] - 2.3) * TS, x1 = (r[0] + r[2] + .15) * TS, y1 = (r[1] + r[3] + .35) * TS; ctx.fillStyle = 'rgba(18,10,18,.58)'; ctx.beginPath(); ctx.rect(cx - 40, cy - 40, VW + 80, VH + 80); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.fill('evenodd'); }
    // a faint tile grid on the floor, so you can see where things will sit
    ctx.strokeStyle = 'rgba(255,250,240,.13)'; ctx.lineWidth = .3; ctx.beginPath();
    for (let y = 0; y < sc.h; y++) for (let x = 0; x < sc.w; x++) { if (sc.structural[y][x] || (r && sc.roomAt[y][x] !== roomI)) continue; ctx.rect(x * TS, y * TS, TS, TS); }
    ctx.stroke();
    if (hover && !mv && hover !== sel && !(sel && hover.key === sel.key)) { ctx.setLineDash([2, 1.6]); footRect(ctx, hover.f, hover.decor, 'rgba(255,250,240,.10)', 'rgba(255,250,240,.75)', .6); ctx.setLineDash([]); }
    if (sel && !mv) { const a = .55 + Math.sin(time / 300) * .2; footRect(ctx, sel.f, sel.decor, `rgba(232,192,112,${.16 + a * .1})`, `rgba(232,192,112,${a + .3})`, .9); }
    if (mv) { const s = { ...mv.spec, x: mv.x, y: mv.y, facing: mv.facing }, ok = mv.ok;
      footRect(ctx, s, s.decor, ok ? 'rgba(110,190,130,.32)' : 'rgba(214,88,104,.34)', ok ? 'rgba(120,210,140,.95)' : 'rgba(240,110,120,.95)', .9);
      ctx.globalAlpha = .84;
      if (s.decor) wallDecor(ctx, s, s.x * TS, s.y * TS);
      else { const sp = ghostSprite(s); ctx.drawImage(sp.c, s.x * TS + sp.ox, (s.y + (s.d || 1)) * TS + sp.oy, sp.w, sp.h); }
      ctx.globalAlpha = 1; if (!ok) { ctx.setLineDash([2.4, 1.6]); footRect(ctx, s, s.decor, 'rgba(214,88,104,.12)', 'rgba(240,110,120,.95)', .8); ctx.setLineDash([]); }
      const tx = (s.x + (s.w || 1) / 2) * TS, ty = s.decor ? s.y * TS - 31 : s.y * TS - Math.min(30, (FURNITURE[s.t]?.h || 20)) - 4;
      if (!ok) pill(ctx, mv.why, tx, Math.max(cy + 10, ty), 'rgba(150,40,60,.9)', '#fff6f2');
      else if (mv.src?.buy && !free$()) pill(ctx, G.price(mv.src.price), tx, Math.max(cy + 10, ty), 'rgba(40,80,55,.86)', '#f6fff6');
    }
    ctx.restore();
  }

  // ---------------- the camera: the whole room, clear of the bar and the sheet ----------------
  let area = { x0: 0, x1: 1, y0: .1, y1: .8 }, areaT = 0;
  function measure() {
    const cr = content(); if (!cr.height) return; const top = uiRoot.querySelector('.bar')?.getBoundingClientRect(), ft = footEl.getBoundingClientRect(), sh = sheetEl.style.display === 'none' ? null : sheetEl.getBoundingClientRect();
    let x1 = 1, y1 = (ft.top - cr.top) / cr.height - .01; const y0 = top ? (top.bottom - cr.top) / cr.height + .01 : .06;
    if (sh && sh.width) { if (sh.left > cr.left + cr.width * .3) x1 = (sh.left - cr.left) / cr.width - .01; else y1 = Math.min(y1, (sh.top - cr.top) / cr.height - .01); }
    area = { x0: 0, x1: clamp(x1, .35, 1), y0: clamp(y0, 0, .3), y1: clamp(y1, .3, 1) };
  }
  function camera() {
    if (!on) return null; const sc = cur(); if (!sc) return null; const now = performance.now(); if (now - areaT > 200) { areaT = now; measure(); }
    const r = roomI >= 0 ? sc.rooms[roomI]?.rect : null, [fx, fy, fw, fh] = r ? [r[0] - .5, r[1] - 2.3, r[2] + 1, r[3] + 2.8] : [-.2, -.2, sc.w + .4, sc.h + .4];
    const Z = clamp(Math.min(view.VW * (area.x1 - area.x0) / (fw * TS), view.VH * (area.y1 - area.y0) / (fh * TS)), .5, 2.3), VW = view.VW / Z, VH = view.VH / Z;
    return { x: (fx + fw / 2) * TS + (.5 - (area.x0 + area.x1) / 2) * VW, y: (fy + fh / 2) * TS + (.5 - (area.y0 + area.y1) / 2) * VH, zoom: Z };
  }

  // ---------------- in and out ----------------
  function toFloor(to) { // another floor of the house: go there (on the stairs) and carry on
    const e = (G.edges[scId] || []).find(e => e.to === to); if (!e) return; cancelMove(); sel = null;
    G.place(me(), to, e.arrive[0], e.arrive[1]); scId = to; if (!G.state.build?.[to]) { ovOf(to); G.rebuildScene(to); }
    const sc = cur(); roomI = sc.roomAt[e.arrive[1]]?.[e.arrive[0]] ?? -1; render();
  }
  function open() {
    if (on) return; const m = me(); if (!m?.scene || !G.atHome()) { G.toast('Not here', 'You can only redecorate your own home.'); return; }
    G.ui.close(); G.ui.letterbox?.(false); on = true; scId = m.scene; if (!G.state.build?.[scId]) { ovOf(scId); G.rebuildScene(scId); }
    const sc = cur(); roomI = sc.roomAt[Math.floor((m.y - 4) / TS)]?.[Math.floor(m.x / TS)] ?? -1;
    m.sitting = false; m.pose = 'stand'; m.path = null; m.moving = false; wasPaused = !!G.paused; G.paused = true;
    sel = null; mv = null; tab = null; undo = []; box.style.display = ''; uiRoot.classList.add('building'); areaT = 0; render();
  }
  function close() { if (!on) return; cancelMove(); on = false; sel = null; hover = null; tab = null; box.style.display = 'none'; uiRoot.classList.remove('building'); G.paused = wasPaused; G.saveNow(); G.ui.hud?.(); }
  function back() { if (tab) { tab = null; render(); } else if (mv) cancelMove(); else if (sel) { sel = null; render(); } else close(); return true; }
  setInterval(() => { const show = !on && !!G.me()?.playing && G.atHome() && !G.ui.blocking() && !uiRoot.classList.contains('prestart'); go.classList.toggle('off', !show); }, 400);

  return { open, close, back, active: () => on, camera, overlay, check: (spec, x, y, skip) => (on ? check(spec, x, y, skip) : null), state: () => ({ on, scene: scId, room: roomI, sel: sel && { key: sel.key, decor: !!sel.decor, name: nameOf(sel.f, sel.decor) }, mv: mv && { x: mv.x, y: mv.y, ok: mv.ok, why: mv.why } }),
    // for tests and tools: pick a piece by key, move/place it programmatically
    select: (key, decor) => { const P = byKey(key, decor); if (P) select(P); return !!P; }, moveTo: (x, y) => { if (!mv) beginMove(true); ghostAt(x, y); return { ok: mv.ok, why: mv.why }; }, place, turn, store, sell, undo: doUndo,
    buy: (id, vi = 0) => { const it = item(id); if (!it) return false; const v = it.variants?.[vi]; const spec = { t: it.t, w: it.w || 1, d: it.d || 1, ...(it.p || {}), ...(v?.p || {}), ...(it.decor ? { decor: true } : {}) }; for (const k in spec) if (spec[k] === null) delete spec[k]; beginPlace(spec, { buy: true, price: v?.price || it.price, cid: it.id }); return true; },
    setFloor: (id) => setFloor(focusRoom(), id), setWall: ch => setWall(focusRoom(), ch), room: i => { roomI = i; render(); }, tab: t => { tab = t; render(); } };
}
