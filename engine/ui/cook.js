// Cooking, Golden Harbour's way: a painted close-up of the counter, free to play with. Take things from the larder,
// put them on the board, in the bowl, the pot, the pan, the oven or on the dish; slice, dice, chop, fill, mix, whisk,
// knead, boil, fry, bake. What you do changes what you see: the pot steams, the pan sizzles, the oven glows, and what you
// carry follows your hand. Nothing is timed or scored: follow a card in the cookbook, or don't, and what you plate is yours
// to eat, carry, or share. The ingredients, shelves, made things and recipes are world data (world.cooking).
import { esc, el, pick, shade, mix } from '../core/util.js';
import { drawDish } from './plating.js';

const CSS = `
.cook{position:absolute;left:50%;top:calc(46px + env(safe-area-inset-top,0px));transform:translateX(-50%);width:min(1200px,calc(100vw - 16px));max-height:calc(100vh - 56px);overflow:auto;background:linear-gradient(#fbf6ee,#f6efe3);border:1px solid var(--line);border-radius:18px;box-shadow:var(--shadow);padding:12px 14px 14px;color:var(--ink);font:16px var(--f-body)}
.cook header{display:flex;align-items:center;gap:12px;margin-bottom:6px;flex-wrap:wrap}.cook header h3{font:italic 600 24px var(--f-display);margin:0;flex:1}
.cook header small{font:italic 15px var(--f-body);color:var(--ink2);display:block}
.cook select{font:15px var(--f-body);background:#fff;border:1px solid var(--line);border-radius:999px;padding:5px 12px;color:var(--ink);max-width:280px}
.cook .shelves{display:flex;flex-wrap:wrap;gap:4px;margin:4px 0 6px}.cook .shelves button{all:unset;font:600 13px var(--f-display);border:1px solid var(--line);border-radius:999px;padding:3px 11px;cursor:pointer;background:#fff;color:var(--ink2)}
.cook .shelves button.on{background:var(--ink);color:var(--paper);border-color:var(--ink)}
.cook .larder{display:flex;flex-wrap:wrap;gap:5px;margin-bottom:8px;min-height:84px}
.cook .ing{all:unset;box-sizing:border-box;position:relative;display:flex;flex-direction:column;align-items:center;width:74px;background:#fff;border:1px solid #eadfcb;border-radius:12px;font:12.5px/1.12 var(--f-body);text-align:center;padding:3px 3px 5px;cursor:pointer;box-shadow:0 1px 3px rgba(80,50,30,.08)}
.cook .ing canvas{width:46px;height:46px}.cook .ing:hover,.cook .ing:focus-visible{border-color:var(--gold);transform:translateY(-1px)}.cook .ing.on{border-color:var(--gold);box-shadow:0 0 0 2px rgba(201,154,74,.4)}
.cook .ing.need::after{content:'';position:absolute;top:5px;right:6px;width:7px;height:7px;border-radius:50%;background:var(--gold)}
.cook .cbody{display:grid;grid-template-columns:minmax(0,1fr) 260px;gap:12px}@media (max-width:860px){.cook .cbody{grid-template-columns:minmax(0,1fr)}}
.cook .stage{position:relative}.cook .stage canvas{width:100%;height:auto;display:block;border-radius:14px;cursor:pointer;box-shadow:inset 0 0 0 1px rgba(0,0,0,.04)}
.cook .tools{position:absolute;display:flex;flex-wrap:wrap;gap:3px;justify-content:center;transform:translateX(-50%)}
.cook .tools button{all:unset;font:600 12.5px var(--f-display);background:rgba(255,252,246,.94);border:1px solid #e2d2b4;border-radius:999px;padding:2px 10px;cursor:pointer;color:var(--ink);box-shadow:0 1px 3px rgba(80,50,30,.12)}.cook .tools button:hover,.cook .tools button:focus-visible{border-color:var(--gold);background:#fff}
.cook .card{background:#fffdf8;border:1px solid #eadfcb;border-radius:14px;padding:12px 14px;display:flex;flex-direction:column;gap:5px;align-self:start}
.cook .card h4{font:italic 600 19px var(--f-display);margin:0}.cook .card .desc{font-style:italic;color:var(--ink2);font-size:14.5px;margin:0 0 4px}
.cook .step{font-size:15px;color:var(--ink2);padding-left:18px;position:relative}.cook .step::before{content:'○';position:absolute;left:0;color:#c8b89a}.cook .step.ok{color:#4f7f3f}.cook .step.ok::before{content:'✓';color:#4f7f3f}
.cook .say{font-style:italic;min-height:42px;margin:6px 0 4px;color:var(--ink);border-top:1px solid #f0e6d4;padding-top:6px}
.cook .cdesc{font:italic 16px var(--f-body);color:var(--ink2);margin:0}
.cook .done{display:flex;flex-direction:column;align-items:center;gap:8px;padding:12px;text-align:center}.cook .done h3{font:italic 600 28px var(--f-display);margin:0}.cook .done canvas{width:300px;height:240px}
.cook .done p{margin:0;max-width:440px}.cook .done .row2{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:4px}
`;
// the counter (canvas 960 x 560): the board and the bowl on marble, the dish on its placemat, the range with the pot, the pan and the oven
const VES = { board: { x: 26, y: 34, w: 300, h: 232, n: 'the board' }, bowl: { x: 352, y: 36, w: 236, h: 230, n: 'the bowl' }, pot: { x: 622, y: 34, w: 152, h: 152, n: 'the pot' }, pan: { x: 792, y: 40, w: 148, h: 140, n: 'the pan' },
  oven: { x: 632, y: 246, w: 298, h: 128, n: 'the oven' }, plate: { x: 356, y: 300, w: 228, h: 230, n: 'the dish' } };
const TOOLS = { board: [['slice', 'Slice'], ['dice', 'Dice'], ['fine', 'Chop fine'], ['fill', 'Fill a pastry']], bowl: [['mix', 'Mix'], ['whisk', 'Whisk'], ['knead', 'Knead']], pot: [['boil', 'Boil']], pan: [['fry', 'Fry']], oven: [['bake', 'Bake']], plate: [] };

export function makeCook(G, ui, root) {
  if (!document.getElementById('cook-css')) { const st = document.createElement('style'); st.id = 'cook-css'; st.textContent = CSS; document.head.appendChild(st); }
  const W = () => G.world.cooking || {}, ING = () => W().ingredients || {}, MADE = () => W().made || {}, RECIPES = () => (W().recipes || []).filter(r => !r.taught || !!G.hobbies?.recipes?.visible(r)); // LOOPS: a card someone gave you joins the cookbook
  const BOX = () => G.hobbies?.recipes || null; // LOOPS: the recipe box, and your basket (what you've grown and caught)
  const S = { items: [], hand: null, uid: 1, rec: '', mins: 0, hover: null, where: 'The kitchen', el: null, shelf: null, t: 0, pt: null, bg: null, raf: 0 };
  const info = k => ING()[k] || MADE()[k] || { n: k, c: '#cccccc' };
  const liquid = i => !!info(i.k).l, uncut = i => !!info(i.k).u || i.k === 'pie' || i.k === 'dough' || i.k === 'meringue' || i.k === 'guacamole';
  const at = v => S.items.filter(i => i.at === v);
  const nameOf = k => info(k).n.replace(/^(a|an) /i, '');
  const label = i => { const I = info(i.k);
    if (i.k === 'pie') return `${i.cook ? 'A' : 'An unbaked'} pie with ${i.fill.map(nameOf).map(s => s.toLowerCase()).join(' and ')}`;
    if (i.k === 'cookiedough' && i.cut) return i.cook ? 'Baked cookies' : 'Unbaked cookies';
    if (i.k === 'chocolate' && i.cook === 'boiled') return 'Melted chocolate';
    const base = nameOf(i.k).toLowerCase(), cut = { sliced: 'sliced ', diced: 'diced ', fine: I.s === 'berries' ? 'crushed ' : I.s === 'block' || I.s === 'bar' ? 'grated ' : 'finely chopped ', beaten: 'beaten ', whipped: 'whipped ' }[i.cut] || '',
      cook = { boiled: 'boiled ', fried: ['bun', 'loaf', 'tortilla'].includes(I.s) ? 'toasted ' : I.s === 'fillet' || I.s === 'steak' || I.s === 'scallop' ? 'seared ' : 'fried ', baked: I.s === 'chicken' || i.k === 'potato' ? 'roast ' : 'baked ' }[i.cook] || '';
    const t = cook + cut + base; return t.charAt(0).toUpperCase() + t.slice(1); };
  const fits = (i, n) => { if (![].concat(n.k).includes(i.k)) return false; if (n.cut && ![].concat(n.cut).includes(i.cut)) return false; if (n.cook && ![].concat(n.cook).includes(i.cook)) return false;
    if (n.fill && !(i.fill && n.fill.every(f => i.fill.includes(f)))) return false; if (n.in && i.at !== n.in) return false; return true; };
  const anywhere = n => S.items.some(i => fits(i, n)) || (S.hand?.items || []).some(i => fits(i, n));
  function stepOk(r, st) { const nums = st[1].filter(x => typeof x === 'number'), specs = st[1].filter(x => typeof x !== 'number'); return nums.every(x => anywhere(r.need[x])) && (!specs.length || specs.some(anywhere)); }
  function judge(list) { let best = null, bs = 0; for (const r of RECIPES()) { const got = r.need.filter(n => list.some(i => fits(i, n))).length / r.need.length; if (got > bs) { bs = got; best = r; } }
    if (best && bs >= .99) return { r: best, name: best.n, whole: true };
    const main = list.slice(0, 2).map(label).map(s => s.toLowerCase()); return { r: bs >= .5 ? best : null, name: (main.join(' with ') || 'Something').replace(/^./, c => c.toUpperCase()), own: true, near: bs >= .5 ? best.n : null }; }
  // what a recipe asks you to fetch from the larder (and what its made things are made of)
  function wanted(r) { const out = new Set(), add = k => { if (ING()[k]) out.add(k); const m = MADE()[k]; if (m?.from) for (const t in m.from) m.from[t].forEach(add); if (k === 'pie') ['flour', 'butter'].forEach(add); };
    for (const n of r.need) { [].concat(n.k).slice(0, 1).forEach(add); (n.fill || []).forEach(add); } for (const st of r.steps) for (const x of st[1]) if (typeof x !== 'number') [].concat(x.k).slice(0, 1).forEach(add); return out; }

  // ---- painting: a little pantry of shapes, lit from the top left ----
  const tint = (c, i) => i.cook === 'boiled' ? (info(i.k).boiled || mix(c, '#ffffff', .1)) : i.cook === 'fried' ? mix(c, '#b8782a', .42) : i.cook === 'baked' ? mix(c, '#a8642a', .46) : c;
  const circ = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const ellf = (g, x, y, rx, ry, c, a = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), a, 0, 7); g.fill(); };
  const lit = (g, x, y, rx, ry, c, a = 0) => { const G2 = g.createRadialGradient(x - rx * .35, y - ry * .4, 1, x, y, Math.max(rx, ry) * 1.1); G2.addColorStop(0, shade(c, 1.28)); G2.addColorStop(.55, c); G2.addColorStop(1, shade(c, .72)); g.fillStyle = G2; g.beginPath(); g.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), a, 0, 7); g.fill(); };
  const gloss = (g, x, y, rx, ry, a = .35) => ellf(g, x, y, rx, ry, `rgba(255,255,255,${a})`);
  const cube = (g, x, y, s, c) => { g.fillStyle = shade(c, .78); g.fillRect(x, y + s * .3, s, s * .7); g.fillStyle = shade(c, 1.12); g.fillRect(x, y, s, s * .34); g.fillStyle = c; g.fillRect(x, y + s * .3, s * .7, s * .7); };
  function drawThing(g, i, x, y, s = 1, ctx = 'board') { // one ingredient or made thing, about 50 px across, centred on x, y, looking right for where it is
    const I = info(i.k), c = tint(I.c, i), f = tint(I.f || I.c, i); g.save(); g.translate(x, y); g.scale(s, s);
    const inside = ['bowl', 'pot', 'pan', 'plate'].includes(ctx), drinkish = ['lemonade', 'bellini', 'mojito', 'champagne', 'wine', 'soda', 'rum', 'water', 'milk'].includes(i.k);
    if (!(I.l && (ctx === 'pot' || ctx === 'pan'))) ellf(g, 3, 18, 22, 6, 'rgba(60,36,20,.16)');
    // in a bowl, a pot or on a plate there are no sacks, tubs or bottles: flour is a heap, ice cream is scoops, oil is a drizzle
    if (inside && I.s === 'sack' && !i.cut) { if (i.cook) { lit(g, 0, 2, 22, 13, shade(c, .96)); for (let k = 0; k < 40; k++) { const a = k * 2.39, r = Math.sqrt(k / 40) * 18; ellf(g, Math.cos(a) * r, 2 + Math.sin(a) * r * .6, 2.2, 1.2, shade(c, 1.08), a); } }
      else { lit(g, 0, 4, 22, 12, c); ellf(g, 0, -2, 14, 7, shade(c, 1.06)); for (let k = 0; k < 10; k++) circ(g, -12 + k * 2.6, 2 + (k % 3) * 2, .8, shade(c, .85)); } g.restore(); return; }
    if (inside && I.s === 'tub') { if (i.k === 'icecream') { for (const [dx, dy] of [[-9, 4], [9, 4], [0, -6]]) { lit(g, dx, dy, 11, 9.5, c); ellf(g, dx, dy + 7, 10, 2.5, shade(c, .9)); } } else { if (ctx === 'plate') { ellf(g, 0, 6, 20, 12, '#2e4a82'); ellf(g, 0, 4, 18, 10, '#f8f6f0'); } lit(g, 0, 3, 16, 9, c); } g.restore(); return; }
    if ((ctx === 'pan' || ctx === 'pot') && i.k === 'butter') { ellf(g, 0, 4, 22, 12, 'rgba(240,206,96,.6)'); lit(g, 0, 2, 9, 5, '#f6e08a'); g.restore(); return; }
    if (ctx === 'pan' && I.l && i.k !== 'batter') { ellf(g, 0, 4, 24, 14, `rgba(${i.k === 'oil' ? '200,180,70' : '230,220,200'},.35)`); gloss(g, -6, 0, 8, 3, .25); g.restore(); return; }
    if (ctx === 'plate' && ['oil', 'maple', 'honey'].includes(i.k)) { g.strokeStyle = i.k === 'oil' ? 'rgba(184,168,58,.85)' : i.k === 'honey' ? 'rgba(224,160,48,.9)' : 'rgba(168,90,26,.9)'; g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); for (let k = 0; k < 6; k++) { const px = -18 + k * 7, py = Math.sin(k * 1.7) * 8; k ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); g.restore(); return; }
    if (ctx === 'plate' && ['mayonnaise', 'ketchup', 'cream', 'vinaigrette'].includes(i.k) && !i.cut) { ellf(g, 0, 7, 16, 8, 'rgba(60,36,20,.14)'); ellf(g, 0, 4, 15, 10, '#f8f6f0'); ellf(g, 0, 2, 12, 7, c); gloss(g, -4, 0, 4, 1.6, .5); g.restore(); return; }
    if (i.k === 'egg' && !i.cut && i.cook === 'fried') { for (const [dx, dy] of [[-10, 2], [10, 0]]) { g.fillStyle = '#fbfaf2'; g.beginPath(); for (let k = 0; k < 9; k++) { const a = k / 9 * 6.28, r = 11 + (k % 3) * 2; g.lineTo(dx + Math.cos(a) * r, dy + Math.sin(a) * r * .8); } g.fill(); g.strokeStyle = 'rgba(200,150,80,.5)'; g.lineWidth = 1.2; g.stroke(); lit(g, dx, dy - 1, 5, 4.5, '#f2b030'); } g.restore(); return; }
    if (i.k === 'egg' && !i.cut && i.cook === 'boiled') { for (const [dx, dy] of [[-9, 2], [9, 0], [0, -8]]) { lit(g, dx, dy, 9, 7, '#fbfaf2'); lit(g, dx, dy, 4.5, 3.6, '#f2c040'); } g.restore(); return; }
    if (i.k === 'tortilla' && i.cut) { for (let k = 0; k < 7; k++) { const a = k * .9; g.save(); g.translate(Math.cos(a) * 10, Math.sin(a) * 7); g.rotate(a); g.fillStyle = i.cook ? '#e0b860' : '#f2dca0'; g.beginPath(); g.moveTo(-10, -8); g.lineTo(12, 0); g.lineTo(-10, 8); g.closePath(); g.fill(); g.restore(); } g.restore(); return; }
    if (I.l && (ctx === 'bowl' || ctx === 'pot') && i.k !== 'batter') { ellf(g, 0, 6, 23, 14, shade(I.pour || c, .84)); lit(g, 0, 3, 21, 12, I.pour || c); gloss(g, -7, -1, 7, 3, .4); g.restore(); return; }
    if (!inside && I.l && !drinkish && !['batter'].includes(i.k) && !['jug', 'bottle', 'jar', 'wine'].includes(I.s)) { ellf(g, 0, 7, 20, 10, '#2e4a82'); ellf(g, 0, 5, 18, 8.5, '#f8f6f0'); lit(g, 0, 4, 15, 6.5, c); g.restore(); return; } // a made sauce on the side: a little bowl
    if (i.k === 'pie') { lit(g, 0, 2, 25, 19, i.cook ? '#c88a40' : '#ecd8ae'); ellf(g, 0, 0, 20, 14, i.fill?.[0] ? tint(info(i.fill[0]).f || info(i.fill[0]).c, i) : '#e8c890'); g.strokeStyle = i.cook ? '#b8783a' : '#e8d2a2'; g.lineWidth = 3.4; g.lineCap = 'round';
      for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(k * 7, -13 + Math.abs(k) * 1.5); g.lineTo(k * 7, 13 - Math.abs(k) * 1.5); g.moveTo(-18 + Math.abs(k) * 2, k * 5); g.lineTo(18 - Math.abs(k) * 2, k * 5); g.stroke(); } g.restore(); return; }
    if (i.k === 'cookiedough' && i.cut) { for (const [dx, dy] of [[-12, -6], [10, -8], [-6, 9], [13, 8]]) { lit(g, dx, dy, 10, 9, i.cook ? '#c8945a' : '#e0c49a'); for (let k = 0; k < 4; k++) circ(g, dx - 4 + k * 3, dy - 2 + (k % 2) * 4, 1.4, '#4a2a1a'); } g.restore(); return; }
    if (i.k === 'meringue') { for (const [dx, dy, r] of [[-9, 4, 11], [9, 4, 11], [0, -3, 12], [0, -12, 6]]) lit(g, dx, dy, r, r * .9, i.cook ? '#f4e2c0' : '#fffdf6'); g.restore(); return; }
    if (i.k === 'guacamole') { ellf(g, 0, 6, 24, 14, '#e8e4dc'); lit(g, 0, 2, 20, 11, '#9ab858'); for (let k = 0; k < 6; k++) circ(g, -10 + k * 4, (k % 2) * 3, 1.5, '#c8e090'); g.restore(); return; }
    if ((I.l && !(['jug', 'bottle', 'jar', 'wine'].includes(I.s) && ctx !== 'plate')) || i.k === 'batter') { // made liquids: batter, a drink in its glass
      if (i.k === 'batter' && i.cook === 'fried') { for (const [dx, dy] of [[-9, 6], [9, 2], [0, -6]]) { lit(g, dx, dy, 14, 9, '#d8a050'); gloss(g, dx - 3, dy - 3, 6, 2, .25); } g.restore(); return; }
      if (['lemonade', 'bellini', 'mojito', 'champagne', 'wine', 'soda'].includes(i.k)) { const col = I.pour || c; g.fillStyle = 'rgba(230,240,245,.55)'; g.beginPath(); g.moveTo(-11, -18); g.lineTo(11, -18); g.lineTo(9, 16); g.lineTo(-9, 16); g.fill(); g.fillStyle = col; g.beginPath(); g.moveTo(-10, -8); g.lineTo(10, -8); g.lineTo(8.6, 15); g.lineTo(-8.6, 15); g.fill(); gloss(g, -6, 2, 1.5, 10, .5); if (i.k === 'mojito') for (const dx of [-4, 3]) ellf(g, dx, -4, 3, 2, '#5aa05a'); if (i.k === 'lemonade') ellf(g, 5, -9, 5, 5, '#f2d040'); g.restore(); return; }
      ellf(g, 0, 6, 23, 14, shade(c, .84)); lit(g, 0, 3, 21, 12, c); gloss(g, -7, -1, 7, 3, .4); g.restore(); return; }
    if (i.k === 'dough' || i.k === 'cookiedough') { lit(g, 0, 4, 23, 16, c); if (MADE()[i.k]?.chips) for (let k = 0; k < 7; k++) circ(g, -12 + k * 4, -2 + (k % 3) * 4, 1.8, MADE()[i.k].chips); gloss(g, -6, -2, 8, 4, .3); g.restore(); return; }
    if (i.cut === 'diced') { for (let k = 0; k < 9; k++) { const a = k * 2.4, r = 3 + (k % 3) * 6; cube(g, Math.cos(a) * r - 5, Math.sin(a) * r * .7 - 5, 9, f); } g.restore(); return; }
    if (i.cut === 'sliced') { if (I.s === 'leaf' || I.s === 'herb') { for (let k = 0; k < 8; k++) ellf(g, -14 + (k % 4) * 9, -6 + Math.floor(k / 4) * 10, 6, 3.5, k % 2 ? c : f, k * .7); g.restore(); return; }
      if (['bun', 'loaf'].includes(I.s)) { for (let k = 0; k < 3; k++) { g.save(); g.translate(-12 + k * 12, 0); g.rotate(-.2); g.fillStyle = shade(c, .85); g.beginPath(); g.roundRect(-9, -13, 18, 26, 7); g.fill(); g.fillStyle = f; g.beginPath(); g.roundRect(-7, -11, 14, 22, 6); g.fill(); g.restore(); } g.restore(); return; }
      if (I.s === 'fish' || I.s === 'fillet' || I.s === 'steak' || I.s === 'chicken' || I.s === 'tortilla') { for (let k = 0; k < 4; k++) { g.fillStyle = k % 2 ? f : shade(f, .92); g.fillRect(-16 + k * 8.5, -10, 7, 20); } g.restore(); return; }
      for (let k = 0; k < 4; k++) { const dx = -13 + k * 8.5, dy = 2 - (k % 2) * 3; ellf(g, dx, dy, 10.5, 9.5, c); ellf(g, dx, dy, 8.5, 7.5, f); if (i.k === 'lemon' || i.k === 'lime') { g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = .7; for (let a = 0; a < 6; a++) { g.beginPath(); g.moveTo(dx, dy); g.lineTo(dx + Math.cos(a) * 7, dy + Math.sin(a) * 6); g.stroke(); } } if (i.k === 'tomato' || i.k === 'cucumber' || i.k === 'zucchini') for (let a = 0; a < 5; a++) circ(g, dx + Math.cos(a * 1.3) * 4, dy + Math.sin(a * 1.3) * 3, .9, shade(f, 1.2)); }
      g.restore(); return; }
    if (i.cut === 'fine') { for (let k = 0; k < 26; k++) { const a = k * 1.7, r = (k % 8) * 2.4; g.fillStyle = k % 3 ? f : c; g.beginPath(); g.ellipse(Math.cos(a) * r, Math.sin(a) * r * .7, 2, 1.5, a, 0, 7); g.fill(); } g.restore(); return; }
    if (i.cut === 'beaten') { ellf(g, 0, 6, 22, 14, shade('#f6d050', .85)); lit(g, 0, 3, 20, 12, i.cook ? '#f2c860' : '#f6d050'); if (i.cook) { g.strokeStyle = '#d8a040'; g.lineWidth = 2; g.beginPath(); g.ellipse(0, 3, 17, 9, 0, 0, 7); g.stroke(); for (let k = 0; k < 5; k++) circ(g, -10 + k * 5, 2 + (k % 2) * 3, 1.2, '#5aa04a'); } else gloss(g, -6, -1, 7, 3, .4); g.restore(); return; }
    if (i.cut === 'whipped') { for (const [dx, dy, r] of [[-9, 4, 10], [9, 4, 10], [0, -2, 11], [0, -11, 6]]) lit(g, dx, dy, r, r * .92, '#fffdf6'); g.restore(); return; }
    if (i.k === 'chocolate' && i.cook === 'boiled') { ellf(g, 0, 6, 22, 13, '#2a160c'); lit(g, 0, 3, 20, 11, '#5a3020'); gloss(g, -6, -1, 8, 2.5, .3); g.restore(); return; }
    switch (I.s) {
      case 'round': { const r = 16 * (I.z || 1); if (i.k === 'watermelon') break; lit(g, 0, 0, r, r * .95, c); gloss(g, -r * .38, -r * .38, r * .3, r * .2, .45);
        if (['tomato', 'peach', 'apple'].includes(i.k)) { g.fillStyle = '#4f8a46'; g.beginPath(); g.ellipse(-2, -r + 2, 5, 2, -.4, 0, 7); g.fill(); g.strokeStyle = '#5a3a20'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, -r + 3); g.lineTo(1, -r - 3); g.stroke(); }
        if (i.k === 'peach') { g.strokeStyle = shade(c, .85); g.lineWidth = 1; g.beginPath(); g.arc(r * .3, 0, r * .9, 1.8, 2.8); g.stroke(); }
        if (i.k === 'lemon' || i.k === 'lime') { ellf(g, r + 1, 0, 3, 2.2, c); ellf(g, -r - 1, 0, 3, 2.2, c); }
        if (i.k === 'garlic') { g.strokeStyle = 'rgba(160,140,120,.6)'; g.lineWidth = .8; for (const a of [-.5, 0, .5]) { g.beginPath(); g.moveTo(Math.sin(a) * r, -r * .8); g.quadraticCurveTo(Math.sin(a) * r * 1.4, 0, Math.sin(a) * r, r * .8); g.stroke(); } }
        if (i.k === 'onion') { g.strokeStyle = shade(c, .78); g.lineWidth = .8; for (const a of [-.4, .4]) { g.beginPath(); g.arc(a * 10, 0, r * .9, -1, 1); g.stroke(); } }
        if (i.k === 'mozzarella') gloss(g, -2, -2, r * .6, r * .4, .25);
        if (i.cook === 'baked' && i.k === 'potato') gloss(g, -4, -4, 6, 3, .25); break; }
      case 'melon': lit(g, 0, 0, 26, 18, c); g.strokeStyle = shade(c, .7); g.lineWidth = 3; for (let k = -2; k <= 2; k++) { g.beginPath(); g.ellipse(k * 6, 0, 3, 17, 0, -1.5, 1.5); g.stroke(); } gloss(g, -9, -8, 8, 4, .3); break;
      case 'lobster': { lit(g, 0, -2, 10, 15, c); for (let k = 0; k < 4; k++) lit(g, 0, 13 + k * 4.4, 8 - k, 3.4, shade(c, .92)); ellf(g, 0, 31, 9, 3, shade(c, .85));
        for (const sd of [-1, 1]) { g.strokeStyle = c; g.lineWidth = 3.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(sd * 6, -10); g.quadraticCurveTo(sd * 14, -14, sd * 15, -20); g.stroke(); lit(g, sd * 17, -26, 7, 10, c, sd * .35); g.strokeStyle = shade(c, .7); g.lineWidth = 1.4; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(sd * 8, -2 + k * 6); g.lineTo(sd * 15, 2 + k * 6); g.stroke(); } }
        g.strokeStyle = shade(c, .65); g.lineWidth = 1; g.beginPath(); g.moveTo(-3, -16); g.quadraticCurveTo(-12, -30, -18, -36); g.moveTo(3, -16); g.quadraticCurveTo(12, -30, 18, -36); g.stroke(); circ(g, -3, -14, 1.2, '#1d1a1c'); circ(g, 3, -14, 1.2, '#1d1a1c'); break; }
      case 'shell': for (const [dx, dy] of [[-10, 5], [10, 5], [0, -6]]) { lit(g, dx, dy, 10.5, 8.5, c); g.strokeStyle = shade(c, .72); g.lineWidth = .9; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(dx, dy + 7); g.lineTo(dx + k * 3.6, dy - 6.5); g.stroke(); } if (i.cook) ellf(g, dx, dy + 1, 5.5, 3.2, f); } break;
      case 'oyster': for (const [dx, dy, a] of [[-9, 4, .4], [9, 3, -.3], [0, -7, .1]]) { lit(g, dx, dy, 12, 8, c, a); ellf(g, dx, dy, 8, 5, f, a); gloss(g, dx - 2, dy - 1, 4, 2, .5); } break;
      case 'shrimp': for (const [dx, dy, a] of [[-8, 2, 0], [8, 0, .6], [0, -8, -.4]]) { g.save(); g.translate(dx, dy); g.rotate(a); g.strokeStyle = c; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, 7, -.4, 3.6); g.stroke(); g.strokeStyle = shade(c, 1.2); g.lineWidth = 1.2; g.beginPath(); g.arc(0, 0, 7, -.4, 3.6); g.stroke(); g.restore(); } break;
      case 'scallop': for (const [dx, dy] of [[-10, 4], [10, 4], [0, -6]]) { lit(g, dx, dy, 9, 7, c); if (i.cook) ellf(g, dx, dy - 2, 7.5, 4, '#c88a40'); gloss(g, dx - 3, dy - 2, 3, 1.5, .5); } break;
      case 'fish': lit(g, 0, 0, 25, 9.5, c); g.fillStyle = c; g.beginPath(); g.moveTo(21, 0); g.lineTo(34, -10); g.lineTo(31, 0); g.lineTo(34, 10); g.fill(); g.strokeStyle = shade(c, .6); g.lineWidth = 1.1; for (let k = -12; k < 18; k += 6) { g.beginPath(); g.moveTo(k, -8); g.lineTo(k + 3, 8); g.stroke(); } circ(g, -17, -2, 2.2, '#f6f2ea'); circ(g, -17, -2, 1.2, '#1d1a1c'); gloss(g, -4, -5, 12, 2, .3); break;
      case 'fillet': lit(g, 0, 0, 22, 12, c, -.1); g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 1.2; for (let k = -14; k < 16; k += 5) { g.beginPath(); g.moveTo(k, -10); g.quadraticCurveTo(k + 4, 0, k, 10); g.stroke(); } break;
      case 'steak': lit(g, 0, 0, 22, 14, c, .15); g.strokeStyle = '#f4e4d8'; g.lineWidth = 3; g.beginPath(); g.ellipse(0, 0, 21, 13, .15, -1.2, .6); g.stroke(); if (i.cook) { g.strokeStyle = 'rgba(60,30,20,.55)'; g.lineWidth = 2; for (let k = -12; k <= 12; k += 8) { g.beginPath(); g.moveTo(k - 6, -9); g.lineTo(k + 6, 9); g.stroke(); } } break;
      case 'chicken': lit(g, 0, 2, 22, 17, c); for (const sd of [-1, 1]) { lit(g, sd * 17, 12, 7, 9, c, sd * .5); circ(g, sd * 21, 19, 3, '#f8f2e8'); } gloss(g, -6, -6, 9, 5, .3); break;
      case 'bacon': for (let k = 0; k < 3; k++) { g.save(); g.translate(0, -10 + k * 9); g.fillStyle = c; g.beginPath(); for (let x = -20; x <= 20; x += 4) g.lineTo(x, Math.sin(x * .3 + k) * 2); for (let x = 20; x >= -20; x -= 4) g.lineTo(x, 6 + Math.sin(x * .3 + k) * 2); g.fill(); g.fillStyle = f; g.fillRect(-20, 2, 40, 1.6); g.restore(); } break;
      case 'corn': ellf(g, 0, 0, 10.5, 22, shade(f, .9)); g.fillStyle = shade(f, 1.08); for (let yy = -18; yy < 19; yy += 4) for (let xx = -7; xx < 8; xx += 4) { g.beginPath(); g.ellipse(xx, yy, 1.6, 1.8, 0, 0, 7); g.fill(); } gloss(g, -4, -8, 2.5, 10, .3);
        if (!i.cook) { for (const sd of [-1, 1]) { g.fillStyle = sd < 0 ? c : shade(c, .85); g.beginPath(); g.moveTo(sd * 11, 12); g.quadraticCurveTo(sd * 18, -12, sd * 3, -28); g.quadraticCurveTo(sd * 9, -4, sd * 5, 10); g.fill(); } } break;
      case 'long': g.save(); g.rotate(-.4); lit(g, 0, 0, 25, 8, c); g.strokeStyle = shade(c, .78); g.lineWidth = .8; for (let k = -18; k < 20; k += 7) { g.beginPath(); g.moveTo(k, -6); g.lineTo(k + 2, 6); g.stroke(); } ellf(g, -25, 0, 3, 4, shade(c, .7)); gloss(g, -4, -4, 14, 1.8, .3); g.restore(); break;
      case 'pepper': lit(g, 0, 2, 15, 16, c); g.strokeStyle = shade(c, .75); g.lineWidth = 1; for (const dx of [-5, 5]) { g.beginPath(); g.moveTo(dx, -12); g.quadraticCurveTo(dx * 1.6, 2, dx, 16); g.stroke(); } g.fillStyle = '#4f8a46'; g.fillRect(-2.5, -20, 5, 7); gloss(g, -6, -4, 4, 7, .35); break;
      case 'spears': for (let k = 0; k < 6; k++) { const x0 = -12 + k * 5; g.strokeStyle = c; g.lineWidth = 3.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, 18); g.lineTo(x0 + 3, -16); g.stroke(); ellf(g, x0 + 3, -18, 2.6, 4, shade(c, .8)); } g.fillStyle = '#c8282a'; g.fillRect(-14, 4, 30, 3); break;
      case 'mushroom': for (const [dx, dy] of [[-10, 4], [10, 2], [0, -8]]) { ellf(g, dx, dy + 5, 3.5, 6, f); lit(g, dx, dy, 11, 7, c); gloss(g, dx - 3, dy - 3, 4, 1.8, .35); } break;
      case 'avocado': lit(g, 0, 0, 14, 19, c); if (i.cut || i.cook) break; g.save(); g.translate(14, 2); lit(g, 0, 0, 12, 17, '#3a5a2a'); ellf(g, 0, 0, 10, 15, f); lit(g, 0, 3, 5.5, 6, '#7a4a2a'); g.restore(); break;
      case 'leaf': for (const [dx, a] of [[-8, -.35], [8, .35], [0, 0]]) { lit(g, dx, 0, 11, 22, dx ? c : shade(c, 1.1), a); g.strokeStyle = shade(c, 1.4); g.lineWidth = 1.5; g.beginPath(); g.moveTo(dx - Math.sin(a) * 20, 20); g.lineTo(dx + Math.sin(a) * 20, -20); g.stroke(); } break;
      case 'herb': g.strokeStyle = '#4a7a30'; g.lineWidth = 1.5; for (let k = 0; k < 6; k++) { const tx = -12 + k * 5, ty = -10 + (k % 2) * 5; g.beginPath(); g.moveTo(0, 20); g.quadraticCurveTo(tx * .5, 6, tx, ty); g.stroke(); lit(g, tx, ty - 2, 5.5, 7.5, c, (k - 2.5) * .3); } if (i.k === 'chives') { g.strokeStyle = c; g.lineWidth = 2; for (let k = 0; k < 7; k++) { g.beginPath(); g.moveTo(-6 + k * 2, 18); g.lineTo(-10 + k * 3.5, -20); g.stroke(); } } break;
      case 'block': g.fillStyle = shade(c, .8); g.beginPath(); g.roundRect(-17, -6, 34, 18, 3); g.fill(); g.fillStyle = shade(c, 1.1); g.beginPath(); g.roundRect(-17, -13, 34, 9, 3); g.fill(); gloss(g, -8, -10, 8, 1.6, .5); if (i.k === 'butter') { g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(-18, -4, 6, 16); } if (i.k === 'cheddar') { g.fillStyle = '#c8282a'; g.fillRect(-18, -13, 3, 25); } break;
      case 'bar': g.fillStyle = '#c8a040'; g.fillRect(-18, -12, 36, 6); g.fillStyle = c; g.beginPath(); g.roundRect(-18, -8, 36, 22, 2); g.fill(); g.strokeStyle = shade(c, 1.4); g.lineWidth = 1; for (let k = -12; k < 18; k += 9) { g.beginPath(); g.moveTo(k, -6); g.lineTo(k, 12); g.stroke(); } g.beginPath(); g.moveTo(-16, 3); g.lineTo(16, 3); g.stroke(); break;
      case 'sack': { g.fillStyle = '#e4d2ae'; g.beginPath(); g.moveTo(-15, 17); g.quadraticCurveTo(-18, -2, -12, -14); g.lineTo(12, -14); g.quadraticCurveTo(18, -2, 15, 17); g.closePath(); g.fill(); g.fillStyle = 'rgba(120,90,60,.18)'; g.fillRect(-15, 10, 30, 7); lit(g, 0, -12, 11, 4.5, c); g.fillStyle = 'rgba(110,80,50,.65)'; g.font = 'italic 8px Georgia'; g.textAlign = 'center'; g.fillText(nameOf(i.k).split(' ').pop().toLowerCase(), 0, 6); break; }
      case 'jug': { g.fillStyle = '#f8f4ec'; g.beginPath(); g.moveTo(-12, 17); g.quadraticCurveTo(-17, 0, -13, -13); g.lineTo(9, -14); g.lineTo(16, -18); g.lineTo(12, -9); g.quadraticCurveTo(15, 4, 12, 17); g.closePath(); g.fill(); ellf(g, -2, -13, 11, 3.8, c); g.strokeStyle = '#3a5a8a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-14, 4); g.lineTo(13, 4); g.stroke(); g.strokeStyle = '#e8e0d0'; g.lineWidth = 3; g.beginPath(); g.arc(-15, 1, 6, 1.6, 4.6); g.stroke(); gloss(g, -8, 0, 2, 9, .5); break; }
      case 'bottle': g.fillStyle = c; g.beginPath(); g.roundRect(-8, -6, 16, 24, 4); g.fill(); g.fillRect(-3.2, -19, 6.4, 14); g.fillStyle = shade(c, .6); g.fillRect(-3.6, -21, 7.2, 3); g.fillStyle = '#f4ecdc'; g.fillRect(-8, 2, 16, 8); gloss(g, -5, 4, 1.5, 9, .45); break;
      case 'wine': g.fillStyle = c; g.beginPath(); g.moveTo(-8, 18); g.lineTo(-8, -2); g.quadraticCurveTo(-8, -8, -3, -12); g.lineTo(-3, -22); g.lineTo(3, -22); g.lineTo(3, -12); g.quadraticCurveTo(8, -8, 8, -2); g.lineTo(8, 18); g.fill(); g.fillStyle = '#d8b04a'; g.fillRect(-3.4, -24, 6.8, 6); g.fillStyle = '#f6efe0'; g.fillRect(-8, 2, 16, 9); gloss(g, -5, 4, 1.5, 11, .4); break;
      case 'jar': g.fillStyle = c; g.beginPath(); g.roundRect(-12, -9, 24, 26, 5); g.fill(); g.fillStyle = '#d8b04a'; g.beginPath(); g.roundRect(-13, -15, 26, 7, 2); g.fill(); g.fillStyle = '#f6efe0'; g.fillRect(-12, -1, 24, 9); gloss(g, -8, 0, 2, 11, .45); break;
      case 'egg': for (const [dx, dy] of [[-9, 5], [9, 3], [0, -8]]) { lit(g, dx, dy, 8.5, 10.5, c); gloss(g, dx - 3, dy - 4, 2.5, 3, .6); } break;
      case 'pasta': if (i.cook) { g.strokeStyle = c; g.lineWidth = 1.6; for (let k = 0; k < 12; k++) { g.beginPath(); g.ellipse(0, 2, 6 + k * 1.4, 4 + k, k * .6, 0, 4.5); g.stroke(); } } else { g.strokeStyle = c; g.lineWidth = 1.6; for (let k = -10; k <= 10; k += 2) { g.beginPath(); g.moveTo(k, 20); g.lineTo(k * .55, -20); g.stroke(); } g.fillStyle = '#1f2e52'; g.fillRect(-9, -2, 18, 6); } break;
      case 'berries': for (let k = 0; k < 10; k++) { const bx = Math.cos(k * 2.3) * (k % 3) * 6.5, by = Math.sin(k * 2.3) * (k % 3) * 5; if (i.k === 'strawberries') { g.save(); g.translate(bx, by); lit(g, 0, 0, 5.5, 6.5, c); g.fillStyle = '#4f8a46'; g.fillRect(-2.5, -7, 5, 2.2); for (let d = 0; d < 4; d++) circ(g, -2 + d * 1.4, -1 + (d % 2) * 3, .6, '#fbe8a0'); g.restore(); } else lit(g, bx, by, 5, 5, k % 2 ? c : shade(c, 1.1)); } break;
      case 'cherries': for (const [dx, dy] of [[-8, 6], [6, 8], [-2, -4], [10, -2]]) { g.strokeStyle = '#5a7a30'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(dx, dy - 5); g.quadraticCurveTo(dx + 4, dy - 14, 0, -20); g.stroke(); lit(g, dx, dy, 6, 6, c); gloss(g, dx - 2, dy - 2, 1.8, 1.4, .6); } break;
      case 'bun': ellf(g, 0, 5, 22, 11, shade(c, .8)); lit(g, 0, 0, 20, 12, c); gloss(g, -6, -5, 8, 3, .3); break;
      case 'loaf': lit(g, 0, 0, 24, 14, c); g.strokeStyle = shade(c, 1.25); g.lineWidth = 2; for (const k of [-10, 0, 10]) { g.beginPath(); g.moveTo(k - 4, -8); g.quadraticCurveTo(k + 2, 0, k - 4, 8); g.stroke(); } break;
      case 'tortilla': for (let k = 0; k < 3; k++) { ellf(g, 0, 6 - k * 4, 22, 12, shade(c, .9 + k * .05)); } for (let k = 0; k < 8; k++) circ(g, -12 + k * 3.5, -3 + (k % 3) * 2, 1.2, i.cook ? '#a8702a' : '#d8b878'); break;
      case 'tub': g.fillStyle = '#e8eef4'; g.beginPath(); g.moveTo(-15, -6); g.lineTo(15, -6); g.lineTo(12, 17); g.lineTo(-12, 17); g.fill(); g.fillStyle = '#3a5a8a'; g.fillRect(-14, 2, 27, 3); if (i.k === 'icecream') for (const [dx, dy] of [[-6, -9], [6, -9], [0, -15]]) lit(g, dx, dy, 7, 6, c); else lit(g, 0, -7, 13, 4, c); break;
      case 'ice': for (const [dx, dy] of [[-8, 4], [8, 2], [0, -7], [-2, 10]]) { g.fillStyle = 'rgba(220,240,250,.85)'; g.beginPath(); g.roundRect(dx - 6, dy - 6, 12, 12, 3); g.fill(); g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(dx - 4, dy - 4, 3, 3); } break;
      default: lit(g, 0, 0, 14, 14, c);
    }
    if (i.k === 'watermelon') { lit(g, 0, 0, 26, 18, c); g.strokeStyle = shade(c, .7); g.lineWidth = 3; for (let k = -2; k <= 2; k++) { g.beginPath(); g.ellipse(k * 6, 0, 3, 17, 0, -1.5, 1.5); g.stroke(); } gloss(g, -9, -8, 8, 4, .3); }
    if (i.cook === 'fried' && !['pasta'].includes(I.s)) gloss(g, -5, -6, 9, 2.5, .22); // a little shine from the butter
    g.restore();
  }

  // ---- the counter, painted once: marble, the range, and the things that live there ----
  function paintBackground() {
    const c = document.createElement('canvas'); c.width = 960; c.height = 560; const g = c.getContext('2d');
    const m = g.createLinearGradient(0, 0, 960, 560); m.addColorStop(0, '#f7f4ee'); m.addColorStop(1, '#e8e2d7'); g.fillStyle = m; g.fillRect(0, 0, 960, 560);
    for (let k = 0; k < 40; k++) ellf(g, (k * 173) % 960, (k * 97) % 560, 60 + (k % 5) * 30, 20 + (k % 4) * 12, `rgba(${k % 2 ? '255,255,255' : '210,204,196'},.18)`, k);
    for (let v = 0; v < 9; v++) { g.strokeStyle = `rgba(140,134,126,${.12 + (v % 3) * .07})`; g.lineWidth = .6 + (v % 3) * .5; g.beginPath(); let x = (v * 131) % 960 - 60, y = 0; g.moveTo(x, y); while (y < 580) { x += ((v * 37 + y * 7) % 50) - 20; y += 26 + (v % 4) * 8; g.lineTo(x, y); } g.stroke(); }
    // the range: cream enamel, a hob plate, burners, brass rail, knobs, the oven door
    const R = { x: 604, y: 14, w: 350, h: 380 };
    g.fillStyle = 'rgba(70,50,30,.18)'; g.beginPath(); g.roundRect(R.x + 6, R.y + 10, R.w, R.h, 16); g.fill();
    const en = g.createLinearGradient(R.x, 0, R.x + R.w, 0); en.addColorStop(0, '#f6eedd'); en.addColorStop(1, '#e6dac2'); g.fillStyle = en; g.beginPath(); g.roundRect(R.x, R.y, R.w, R.h, 16); g.fill();
    g.fillStyle = '#e2d4b8'; g.beginPath(); g.roundRect(R.x + 10, R.y + 10, R.w - 20, 196, 10); g.fill();
    for (const [cx, cy] of [[698, 110], [858, 112]]) { circ(g, cx, cy, 70, '#2a2624'); circ(g, cx, cy, 62, '#3a3532'); g.strokeStyle = '#1e1b1a'; g.lineWidth = 5; for (let a = 0; a < 4; a++) { g.beginPath(); g.moveTo(cx + Math.cos(a * 1.57 + .78) * 20, cy + Math.sin(a * 1.57 + .78) * 20); g.lineTo(cx + Math.cos(a * 1.57 + .78) * 62, cy + Math.sin(a * 1.57 + .78) * 62); g.stroke(); } circ(g, cx, cy, 18, '#2a2624'); }
    g.fillStyle = '#c99a4a'; g.fillRect(R.x + 6, 214, R.w - 12, 6); g.fillStyle = '#e8c070'; g.fillRect(R.x + 6, 214, R.w - 12, 2); for (const x of [R.x + 10, R.x + R.w - 18]) { g.fillStyle = '#b8883a'; g.fillRect(x, 208, 8, 16); }
    for (let k = 0; k < 4; k++) { circ(g, 650 + k * 30, 232, 8, '#d8cbb0'); circ(g, 650 + k * 30, 232, 5.5, '#f4ece0'); g.fillStyle = '#8a7a6a'; g.fillRect(649 + k * 30, 226, 2, 6); }
    const O = VES.oven; g.fillStyle = '#efe4cf'; g.beginPath(); g.roundRect(O.x - 6, O.y - 6, O.w + 12, O.h + 14, 10); g.fill(); g.fillStyle = '#c9ccd2'; g.beginPath(); g.roundRect(O.x + 40, O.y - 2, O.w - 80, 7, 3.5); g.fill(); g.fillStyle = '#f2f4f6'; g.fillRect(O.x + 44, O.y - 1, O.w - 88, 2);
    // the board: oak, a juice groove, a hole to hang it by
    let v = VES.board; g.fillStyle = 'rgba(70,46,24,.22)'; g.beginPath(); g.roundRect(v.x + 6, v.y + 9, v.w, v.h, 16); g.fill();
    const wd = g.createLinearGradient(v.x, v.y, v.x + v.w, v.y + v.h); wd.addColorStop(0, '#d6a874'); wd.addColorStop(1, '#b8844e'); g.fillStyle = wd; g.beginPath(); g.roundRect(v.x, v.y, v.w, v.h, 16); g.fill();
    g.strokeStyle = 'rgba(110,70,30,.22)'; g.lineWidth = 1.2; for (let y = v.y + 10; y < v.y + v.h - 6; y += 8) { g.beginPath(); g.moveTo(v.x + 8, y); g.bezierCurveTo(v.x + 90, y + 3 * Math.sin(y), v.x + 210, y - 3, v.x + v.w - 8, y + 2); g.stroke(); }
    g.strokeStyle = 'rgba(100,60,24,.35)'; g.lineWidth = 3; g.beginPath(); g.roundRect(v.x + 12, v.y + 12, v.w - 24, v.h - 24, 10); g.stroke(); circ(g, v.x + v.w - 26, v.y + v.h / 2, 9, '#e8e2d7'); circ(g, v.x + v.w - 26, v.y + v.h / 2, 9, 'rgba(70,46,24,.25)');
    // the bowl: blue-and-white stoneware
    v = VES.bowl; const bx = v.x + v.w / 2, by = v.y + v.h / 2; ellf(g, bx + 7, by + 10, v.w / 2, v.h / 2.1, 'rgba(60,40,30,.2)'); ellf(g, bx, by, v.w / 2, v.h / 2.1, '#2e4a82'); ellf(g, bx, by, v.w / 2 - 5, v.h / 2.1 - 5, '#f8f6f0');
    g.strokeStyle = '#2e4a82'; g.lineWidth = 3; g.beginPath(); g.ellipse(bx, by, v.w / 2 - 12, v.h / 2.1 - 12, 0, 0, 7); g.stroke();
    const bi = g.createRadialGradient(bx - 20, by - 26, 10, bx, by, v.w / 2); bi.addColorStop(0, '#fbfaf6'); bi.addColorStop(1, '#e2dccf'); g.fillStyle = bi; g.beginPath(); g.ellipse(bx, by + 3, v.w / 2 - 18, v.h / 2.1 - 20, 0, 0, 7); g.fill();
    // the dish on a linen placemat
    v = VES.plate; g.fillStyle = 'rgba(60,40,30,.12)'; g.fillRect(v.x - 18, v.y - 4, v.w + 36, v.h + 14); g.fillStyle = '#f2ead8'; g.fillRect(v.x - 22, v.y - 8, v.w + 36, v.h + 12); g.strokeStyle = 'rgba(122,150,190,.45)'; g.lineWidth = 2;
    for (let k = 8; k < v.w + 36; k += 16) { g.beginPath(); g.moveTo(v.x - 22 + k, v.y - 8); g.lineTo(v.x - 22 + k, v.y + v.h + 4); g.stroke(); } for (let k = 8; k < v.h + 12; k += 16) { g.beginPath(); g.moveTo(v.x - 22, v.y - 8 + k); g.lineTo(v.x + v.w + 14, v.y - 8 + k); g.stroke(); }
    const px = v.x + v.w / 2, py = v.y + v.h / 2; ellf(g, px + 5, py + 7, v.w / 2, v.h / 2.1, 'rgba(60,40,30,.18)'); const pg = g.createRadialGradient(px - 20, py - 24, 10, px, py, v.w / 2); pg.addColorStop(0, '#ffffff'); pg.addColorStop(1, '#ece8e0'); g.fillStyle = pg; g.beginPath(); g.ellipse(px, py, v.w / 2, v.h / 2.1, 0, 0, 7); g.fill();
    g.strokeStyle = '#2e4a82'; g.lineWidth = 4; g.beginPath(); g.ellipse(px, py, v.w / 2 - 9, v.h / 2.1 - 9, 0, 0, 7); g.stroke(); g.strokeStyle = '#d8b04a'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(px, py, v.w / 2 - 15, v.h / 2.1 - 15, 0, 0, 7); g.stroke();
    // a striped tea towel, a crock of wooden spoons, a bowl of lemons, salt and pepper
    g.save(); g.translate(636, 400); g.rotate(-.06); g.fillStyle = 'rgba(60,40,30,.12)'; g.fillRect(6, 8, 150, 130); g.fillStyle = '#f6f2ea'; g.fillRect(0, 0, 150, 130); g.fillStyle = '#3a5a8a'; for (const y of [14, 22, 104, 112]) g.fillRect(0, y, 150, 4); g.fillStyle = 'rgba(60,40,30,.08)'; for (let x = 0; x < 150; x += 6) g.fillRect(x, 0, 1, 130); g.restore();
    circ(g, 856, 484, 44, 'rgba(60,40,30,.14)'); circ(g, 852, 478, 42, '#f8f6f0'); g.strokeStyle = '#2e4a82'; g.lineWidth = 3; g.beginPath(); g.arc(852, 478, 38, 0, 7); g.stroke(); for (const [dx, dy] of [[-14, -8], [10, -12], [0, 8], [16, 10], [-14, 14]]) { lit(g, 852 + dx, 478 + dy, 12, 10, '#f2d040'); gloss(g, 848 + dx, 474 + dy, 3, 2, .5); }
    circ(g, 924, 400, 22, 'rgba(60,40,30,.15)'); circ(g, 920, 396, 20, '#c8b8a0'); circ(g, 920, 396, 15, '#a89878'); g.strokeStyle = '#c89a62'; g.lineWidth = 4; g.lineCap = 'round'; for (const [x2, y2] of [[900, 360], [918, 354], [938, 362]]) { g.beginPath(); g.moveTo(920, 396); g.lineTo(x2, y2); g.stroke(); ellf(g, x2, y2 - 6, 6, 9, '#d8aa72'); }
    circ(g, 566, 520, 9, '#fbfaf6'); circ(g, 566, 520, 6, '#e8e4dc'); g.fillStyle = '#2a2624'; g.beginPath(); g.roundRect(582, 500, 12, 30, 4); g.fill(); circ(g, 588, 500, 6, '#3a3532');
    return c;
  }
  // ---- every frame: what's in each vessel, steam, sizzle, glow, the cookbook, your hand ----
  function paint() {
    const cv = S.el?.querySelector('canvas.stagec'); if (!cv) return; const g = cv.getContext('2d'), t = S.t;
    if (!S.bg) S.bg = paintBackground(); g.drawImage(S.bg, 0, 0);
    const pot = at('pot'), pan = at('pan'), ov = at('oven'), boiling = pot.some(i => i.cook === 'boiled'), frying = pan.some(i => i.cook === 'fried'), baking = ov.some(i => i.cook === 'baked');
    // flames under what's cooking
    for (const [cx, cy, on] of [[698, 110, boiling], [858, 112, frying]]) if (on) { for (let a = 0; a < 16; a++) { const r = 56 + Math.sin(t * .3 + a) * 2; g.fillStyle = `rgba(90,140,255,${.35 + .2 * Math.sin(t * .2 + a)})`; g.beginPath(); g.ellipse(cx + Math.cos(a / 16 * 6.28) * r, cy + Math.sin(a / 16 * 6.28) * r, 4, 7, a / 16 * 6.28, 0, 7); g.fill(); } }
    // the pot: copper, two brass handles, water when there's something to boil
    { const V = VES.pot, cx = V.x + V.w / 2, cy = V.y + V.h / 2; for (const sd of [-1, 1]) { g.fillStyle = '#b8883a'; g.beginPath(); g.roundRect(cx + sd * (V.w / 2 + 4) - 10, cy - 7, 20, 14, 5); g.fill(); }
      const cg = g.createRadialGradient(cx - 30, cy - 30, 10, cx, cy, V.w / 2); cg.addColorStop(0, '#f0a868'); cg.addColorStop(.6, '#c8783e'); cg.addColorStop(1, '#8a4a22'); g.fillStyle = cg; g.beginPath(); g.arc(cx, cy, V.w / 2, 0, 7); g.fill();
      g.strokeStyle = 'rgba(255,220,170,.7)'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, V.w / 2 - 3, 3.6, 5.4); g.stroke(); circ(g, cx, cy, V.w / 2 - 9, '#5a5450'); circ(g, cx, cy, V.w / 2 - 12, '#7a746e');
      const liq = pot.find(liquid); if (liq || boiling || pot.length) { const wg = g.createRadialGradient(cx - 18, cy - 18, 6, cx, cy, V.w / 2 - 12); const wc = liq ? (info(liq.k).pour || info(liq.k).c) : '#b8d6e2'; wg.addColorStop(0, shade(wc, 1.12)); wg.addColorStop(1, shade(wc, .86)); g.fillStyle = wg; g.beginPath(); g.arc(cx, cy, V.w / 2 - 13, 0, 7); g.fill(); }
      if (boiling) for (let k = 0; k < 9; k++) { const a = k * 2.1 + t * .02, r = 14 + (k * 13) % 44, ph = (t * .08 + k) % 1; circ(g, cx + Math.cos(a) * r, cy + Math.sin(a) * r, 2 + ph * 3, `rgba(255,255,255,${.5 - ph * .4})`); } }
    // the pan: black iron with a shine; a shimmer of butter when it's hot
    { const V = VES.pan, cx = V.x + V.w / 2 - 6, cy = V.y + V.h / 2 + 2; g.fillStyle = '#1e1b1a'; g.beginPath(); g.roundRect(cx + V.w / 2 - 14, cy - 7, 54, 14, 7); g.fill(); circ(g, cx + V.w / 2 + 32, cy, 4, '#3a3532');
      const pg = g.createRadialGradient(cx - 24, cy - 24, 6, cx, cy, V.w / 2); pg.addColorStop(0, '#4a4644'); pg.addColorStop(1, '#141212'); g.fillStyle = pg; g.beginPath(); g.arc(cx, cy, V.w / 2 - 6, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, V.w / 2 - 10, 3.8, 5.2); g.stroke();
      if (frying) { ellf(g, cx, cy, V.w / 2 - 16, V.w / 2 - 18, 'rgba(240,200,90,.18)'); for (let k = 0; k < 12; k++) { const ph = (t * .12 + k * .37) % 1, a = k * 1.9, r = 10 + (k * 17) % 46; circ(g, cx + Math.cos(a) * r, cy + Math.sin(a) * r, 1 + ph * 1.6, `rgba(255,240,200,${.7 - ph * .6})`); } } }
    // the oven window: dark, and warm when something's baking
    { const O = VES.oven; g.fillStyle = '#2a2220'; g.beginPath(); g.roundRect(O.x + 14, O.y + 14, O.w - 28, O.h - 22, 10); g.fill(); if (baking) { const gl = .28 + Math.sin(t * .08) * .06; const og = g.createRadialGradient(O.x + O.w / 2, O.y + O.h / 2, 10, O.x + O.w / 2, O.y + O.h / 2, O.w / 2); og.addColorStop(0, `rgba(255,170,70,${gl + .2})`); og.addColorStop(1, `rgba(160,60,20,${gl})`); g.fillStyle = og; g.beginPath(); g.roundRect(O.x + 14, O.y + 14, O.w - 28, O.h - 22, 10); g.fill(); }
      g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 2; g.beginPath(); g.moveTo(O.x + 30, O.y + 22); g.lineTo(O.x + 70, O.y + 22); g.stroke(); }
    // what's in each, laid out loosely
    const onPlate = at('plate'), pj = onPlate.length ? judge(onPlate) : null; // a finished recipe on the dish is drawn as the dish itself
    if (pj?.whole && pj.r.plate) { const V = VES.plate; drawDish(g, pj.r.plate, V.x + V.w / 2, V.y + V.h / 2, 1.05); }
    for (const k in VES) { const L = at(k), V = VES[k], n = L.length; if (!n || (k === 'plate' && pj?.whole && pj.r.plate)) continue; const cols = Math.ceil(Math.sqrt(n * V.w / V.h)), rows = Math.ceil(n / cols), s = Math.min(k === 'board' ? 1.7 : 1.45, 2.1 / Math.max(cols, rows) + .25), pad = k === 'pot' || k === 'pan' ? .2 : k === 'oven' ? .12 : .1;
      L.forEach((i, j) => { const cx = V.x + V.w * (pad + (1 - 2 * pad) * ((j % cols) + .5) / cols), cy = V.y + V.h * (pad + (1 - 2 * pad) * (Math.floor(j / cols) + .5) / rows) + (k === 'oven' ? 4 : 0); drawThing(g, i, cx, cy, s, k); }); }
    // steam over the pot, a curl over the oven door
    if (boiling) { const V = VES.pot; for (let s2 = 0; s2 < 6; s2++) { const ph = (t * .012 + s2 / 6) % 1; ellf(g, V.x + V.w / 2 + Math.sin(s2 * 2 + t * .03) * 22, V.y + V.h * .4 - ph * 90, 16 + ph * 14, 10 + ph * 6, `rgba(255,255,255,${.32 * (1 - ph)})`); } }
    if (baking) { const O = VES.oven; for (let s2 = 0; s2 < 3; s2++) { const ph = (t * .01 + s2 / 3) % 1; ellf(g, O.x + O.w / 2 + (s2 - 1) * 60, O.y - 6 - ph * 40, 12 + ph * 10, 6, `rgba(255,255,255,${.25 * (1 - ph)})`); } }
    // the cookbook, open at the recipe
    { const r = RECIPES().find(x => x.id === S.rec); g.save(); g.translate(30, 306); g.rotate(-.03); g.fillStyle = 'rgba(60,40,30,.16)'; g.fillRect(6, 8, 290, 220); g.fillStyle = '#7a3a3a'; g.fillRect(-4, -4, 298, 228);
      for (const [x0, w] of [[0, 145], [145, 145]]) { const pp = g.createLinearGradient(x0, 0, x0 + w, 0); pp.addColorStop(0, x0 ? '#efe6d2' : '#fbf6ea'); pp.addColorStop(1, x0 ? '#fbf6ea' : '#efe6d2'); g.fillStyle = pp; g.fillRect(x0, 0, w, 220); }
      g.fillStyle = '#5a4030'; g.textAlign = 'center';
      if (r) { g.font = 'italic 600 15px Georgia'; wrap(g, r.n, 72, 30, 128, 17); g.font = 'italic 11px Georgia'; g.fillStyle = '#7a6050'; wrap(g, r.desc || '', 72, 76, 124, 13);
        g.textAlign = 'left'; g.font = '11.5px Georgia'; let y = 22; for (const st of r.steps) { const ok = stepOk(r, st); g.fillStyle = ok ? '#4f7f3f' : '#5a4030'; y = wrap(g, (ok ? '✓ ' : '· ') + st[0], 156, y, 126, 13.5) + 6; } }
      else { g.font = 'italic 600 15px Georgia'; g.fillText('Free cooking', 72, 40); g.font = 'italic 12px Georgia'; g.fillStyle = '#7a6050'; wrap(g, 'Choose a recipe above, or make something of your own.', 72, 66, 120, 15);
        g.textAlign = 'left'; g.font = '12px Georgia'; ['Take something from', 'the larder, then click', 'where it goes. Click a', 'pot or the bowl to lift', 'what\'s in it out again.', 'The tools are under', 'each one.'].forEach((l, j) => g.fillText(l, 158, 32 + j * 16)); }
      g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(143, 0, 4, 220); g.restore(); }
    // the one under the pointer glows
    if (S.hover) { const V = VES[S.hover]; g.save(); g.strokeStyle = `rgba(201,154,74,${S.hand ? .95 : .6})`; g.lineWidth = 3; g.shadowColor = 'rgba(201,154,74,.8)'; g.shadowBlur = 14; g.beginPath(); g.roundRect(V.x - 8, V.y - 8, V.w + 16, V.h + 16, 18); g.stroke(); g.restore(); }
    // what you carry follows your hand
    if (S.hand) { const hs = S.hand.items || [{ k: S.hand.k }], [hx, hy] = S.pt || [180, 420]; hs.slice(0, 5).forEach((i, j) => drawThing(g, i, hx + 14 + j * 16, hy + 14 + j * 6, 1.1, 'hand')); }
  }
  function wrap(g, text, x, y, w, lh) { const words = String(text).split(' '); let line = ''; for (const wd of words) { const tt = line ? line + ' ' + wd : wd; if (g.measureText(tt).width > w && line) { g.fillText(line, x, y); y += lh; line = wd; } else line = tt; } if (line) { g.fillText(line, x, y); y += lh; } return y; }
  // a better cook plates better: a swoosh of sauce under it, then herbs, microgreens, flowers, a few flakes of gold
  function sauce(g, lv, cu) { const col = /sea/i.test(cu || '') ? [216, 172, 64] : /garden/i.test(cu || '') ? [96, 150, 58] : /sweet/i.test(cu || '') ? [160, 40, 74] : [138, 74, 42];
    const arc = (R1, R2, w0) => { const out = [], inn = []; for (let k = 0; k <= 40; k++) { const u = k / 40, a = .5 + u * 2.15, w = w0 * Math.sin(Math.PI * Math.pow(u, .75)); out.push([150 + Math.cos(a) * (R1 + w), 122 + Math.sin(a) * (R2 + w * .8)]); inn.push([150 + Math.cos(a) * (R1 - w), 122 + Math.sin(a) * (R2 - w * .8)]); }
      g.beginPath(); out.forEach(([x, y], k) => k ? g.lineTo(x, y) : g.moveTo(x, y)); inn.reverse().forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.fill(); };
    g.fillStyle = `rgba(${col},.82)`; arc(64, 50, 3.4); g.fillStyle = 'rgba(255,255,255,.28)'; arc(63, 49, 1); // a brushed crescent under the dish, with a shine
    if (lv >= 5) for (let k = 0; k < 5; k++) { const a = 3.55 + k * .22; const x = 150 + Math.cos(a) * 70, y = 122 + Math.sin(a) * 55; ellf(g, x, y, 2.8 - k * .38, 2.4 - k * .33, `rgb(${col})`); gloss(g, x - .7, y - .7, .9, .6, .55); } }
  function garnish(g, lv) {
    const leafy = (x, y, r, a, c = '#4f8a3a') => { g.save(); g.translate(x, y); g.rotate(a); lit(g, 0, 0, r, r * .45, c); g.strokeStyle = 'rgba(220,240,200,.6)'; g.lineWidth = .6; g.beginPath(); g.moveTo(-r, 0); g.lineTo(r, 0); g.stroke(); g.restore(); };
    g.strokeStyle = '#3a6a2a'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(186, 96); g.quadraticCurveTo(194, 86, 204, 82); g.stroke(); leafy(194, 86, 6, -.8); leafy(201, 82, 5, -.2); leafy(190, 92, 5, -1.6, '#5a9a44');
    if (lv >= 4) for (let k = 0; k < 9; k++) { const a = k * 2.4 + .3, r = 46 + (k % 3) * 5; leafy(150 + Math.cos(a) * r, 120 + Math.sin(a) * r * .7, 2.6, a, k % 2 ? '#6aa848' : '#8ac060'); }
    if (lv >= 6) for (const [x, y, c] of [[112, 92, '#b48ad8'], [196, 146, '#f2c440'], [120, 150, '#f08aa8']]) { for (let p = 0; p < 5; p++) { const a = p / 5 * 6.283; ellf(g, x + Math.cos(a) * 3, y + Math.sin(a) * 3, 2.6, 1.8, c, a); } circ(g, x, y, 1.3, '#f6e08a'); }
    if (lv >= 8) for (let k = 0; k < 18; k++) { const a = k * 1.7, r = (k % 6) * 6; g.fillStyle = k % 3 ? 'rgba(255,255,255,.9)' : 'rgba(232,196,90,.95)'; g.fillRect(150 + Math.cos(a) * r - .7, 112 + Math.sin(a) * r * .6, 1.4, 1.4); }
    if (lv >= 9) { g.fillStyle = 'rgba(236,200,96,.95)'; g.beginPath(); g.moveTo(146, 98); g.lineTo(156, 95); g.lineTo(158, 102); g.lineTo(149, 104); g.closePath(); g.fill(); gloss(g, 152, 98, 3, 1.2, .6); }
  }
  const vesAt = (x, y) => Object.keys(VES).find(k => { const V = VES[k]; return x >= V.x - 8 && x <= V.x + V.w + 8 && y >= V.y - 8 && y <= V.y + V.h + 8; });
  const say = t => { const p = S.el?.querySelector('.say'); if (p) p.textContent = t; };
  const tick = n => { S.mins += n || 3; };
  function act(v, what) {
    const L = at(v); if (!L.length) { say(`Nothing in ${VES[v].n} yet.`); return; }
    const has = k => L.some(i => i.k === k), take = ks => { for (const k of ks) { const i = L.find(x => x.k === k && S.items.includes(x)); if (i) S.items.splice(S.items.indexOf(i), 1); } };
    const made = (k, extra) => S.items.push({ id: S.uid++, k, at: v, ...extra });
    let line = '';
    if (['slice', 'dice', 'fine'].includes(what)) { let n = 0; const fresh = L.filter(i => !i.cut && !liquid(i)), targets = fresh.length ? fresh : L; /* the knife goes to what isn't cut yet */
      for (const i of targets) { const I = info(i.k); if (liquid(i) || (uncut(i) && !(i.k === 'cookiedough' && what === 'slice') && !(i.k === 'tortilla')) && !((I.s === 'block' || I.s === 'bar') && what === 'fine')) continue; if (i.k === 'cookiedough' && what !== 'slice') continue; i.cut = { slice: 'sliced', dice: 'diced', fine: 'fine' }[what]; n++; }
      line = n ? { slice: 'Neat slices, thin as paper.', dice: 'Knock, knock, knock: little cubes.', fine: 'A fine fragrant heap.' }[what] : 'Nothing there a knife will improve.'; }
    if (what === 'fill') { const d = L.find(i => i.k === 'dough'), rest = L.filter(i => i !== d && !liquid(i)); if (!d || !rest.length) { say('Put some pastry on the board, with a filling beside it.'); return; }
      S.items = S.items.filter(i => !rest.includes(i) && i !== d); made('pie', { fill: [...new Set(rest.map(i => i.k))], own: rest.some(i => i.own) || undefined }); line = 'Rolled, filled, latticed, crimped round the edge.'; }
    if (['knead', 'whisk', 'mix'].includes(what)) { // the made thing with the most ingredients that are all here
      const rules = Object.entries(MADE()).filter(([, m]) => m.from?.[what]).sort((a, b) => b[1].from[what].length - a[1].from[what].length).find(([, m]) => m.from[what].every(has));
      if (rules) { const [k, m] = rules; const own = L.some(i => i.own && m.from[what].includes(i.k)) || undefined; take(m.from[what]); made(k, own ? { own } : undefined); line = { knead: `Cold hands, a few turns: ${m.n}.`, whisk: `Whisked until your arm aches: ${m.n}.`, mix: `Stirred together: ${m.n}.` }[what]; }
      else if (what === 'whisk') { let n = 0; for (const i of L) { if (i.k === 'egg' && !i.cut) { i.cut = 'beaten'; n++; } if (i.k === 'cream' && !i.cut) { i.cut = 'whipped'; n++; } } line = n ? 'Whisked until your arm aches. Worth it.' : 'Whisking won\'t do much to that.'; }
      else line = what === 'knead' ? 'Kneading wants flour and butter.' : 'Tossed together. Everything glistens.'; }
    if (['boil', 'fry', 'bake'].includes(what)) { const c = { boil: 'boiled', fry: 'fried', bake: 'baked' }[what]; for (const i of L) if (!i.cook || i.cook === 'boiled' && c !== 'boiled') i.cook = c; tick(8);
      line = { boil: 'The water rolls; the kitchen fills with steam.', fry: 'A hiss, butter browning, the smell reaching the hall.', bake: 'The oven ticks. The whole house smells of it.' }[what]; }
    tick(); say(line); refresh();
  }
  function click(v) {
    if (!v) { if (S.hand) { if (S.hand.items) for (const i of S.hand.items) { i.at = i.was; S.items.push(i); } S.hand = null; say('Put back.'); refresh(); } return; }
    if (S.hand?.k) { const own = S.hand.own && BOX()?.take(S.hand.k); S.items.push({ id: S.uid++, k: S.hand.k, at: v, own: own || undefined }); say(`${info(S.hand.k).n.replace(/^./, c => c.toUpperCase())}${own ? ' from your basket' : ''} into ${VES[v].n}.`); S.hand = null; tick(1); if (own) larder(); }
    else if (S.hand?.items) { for (const i of S.hand.items) { i.at = v; S.items.push(i); } say(`Into ${VES[v].n}.`); S.hand = null; }
    else { const L = at(v); if (!L.length) { say(`${VES[v].n.charAt(0).toUpperCase() + VES[v].n.slice(1)} is empty.`); return; } S.items = S.items.filter(i => !L.includes(i)); for (const i of L) i.was = v; S.hand = { items: L }; say(`You lift out ${L.map(label).map(s => s.toLowerCase()).join(', ')}.`); }
    refresh();
  }
  function larder() { // the shelves, and what's on the one you're looking at; a gold dot on what the recipe wants. LOOPS: your basket first
    const box = S.el.querySelector('.larder'), r = RECIPES().find(x => x.id === S.rec), want = r ? wanted(r) : new Set(), bk = BOX()?.basket() || {}, mine = Object.keys(bk).filter(k => bk[k] > 0 && info(k));
    const shelves = [...(mine.length ? [['basket', 'Your basket']] : []), ...(W().shelves || [['all', 'Everything']])]; if (S.shelf === 'basket' && !mine.length) S.shelf = shelves[0][0];
    S.el.querySelector('.shelves').innerHTML = shelves.map(([k, n]) => `<button type="button" data-sh="${k}" class="${k === S.shelf ? 'on' : ''}">${esc(n)}${r && (k === 'basket' ? mine.some(i => want.has(i)) : Object.keys(ING()).some(i => ING()[i].g === k && want.has(i))) ? ' •' : ''}</button>`).join('');
    S.el.querySelectorAll('[data-sh]').forEach(b => b.addEventListener('click', () => { S.shelf = b.dataset.sh; larder(); }));
    const own = S.shelf === 'basket', keys = own ? mine : Object.keys(ING()).filter(k => !W().shelves || ING()[k].g === S.shelf);
    box.innerHTML = keys.map(k => `<button class="ing${want.has(k) ? ' need' : ''}${S.hand?.k === k && !!S.hand.own === own ? ' on' : ''}" data-k="${k}" type="button" title="${esc(info(k).n)}"><canvas width="92" height="92"></canvas>${esc((own && BOX()?.basketName?.(k)) || nameOf(k).replace(/^./, c => c.toUpperCase()))}${own ? ` <b style="color:var(--gold);font:600 11px var(--f-display)">×${bk[k]}</b>` : ''}</button>`).join('') || '<p class="cdesc">Nothing here.</p>';
    box.querySelectorAll('.ing').forEach(b => { const g = b.querySelector('canvas').getContext('2d'); g.scale(2, 2); drawThing(g, { k: b.dataset.k }, 23, 24, .78, 'larder'); b.addEventListener('click', () => { S.hand = S.hand?.k === b.dataset.k && !!S.hand.own === own ? null : { k: b.dataset.k, own }; say(S.hand ? `${info(b.dataset.k).n.replace(/^./, c => c.toUpperCase())}${own ? ', from your own basket,' : ''} in your hand. Click where it goes.` : ''); larder(); }); });
  }
  function refresh() { // the card beside the counter, and the gold dots in the larder
    const r = RECIPES().find(x => x.id === S.rec), st = S.el?.querySelector('.steps'); if (!st) return;
    st.innerHTML = r ? `<h4>${esc(r.n)}</h4><p class="desc">${esc(r.desc || '')}</p>${r.steps.map(s => `<div class="step${stepOk(r, s) ? ' ok' : ''}">${esc(s[0])}</div>`).join('')}` : '<h4>Free cooking</h4><p class="desc">Choose a recipe for a card to follow, or make something of your own. Anything that comes out is yours.</p>';
    S.el.querySelectorAll('.ing').forEach(b => b.classList.toggle('on', S.hand?.k === b.dataset.k));
  }
  function loop() { if (!S.el) return; S.t++; if (!S.el.querySelector('.cmain').hidden) paint(); S.raf = requestAnimationFrame(loop); }
  function giveBack() { for (const i of [...S.items, ...(S.hand?.items || [])]) if (i.own && !i.cut && !i.cook && info(i.k)) BOX()?.give(i.k); } // LOOPS: untouched things from your basket go back in it
  function close() { giveBack(); G.state.time += S.mins; S.mins = 0; cancelAnimationFrame(S.raf); S.el?.remove(); S.el = null; }
  function serve(boost) { boost = typeof boost === 'number' ? boost : 0; // GAMES: plated with care, a little better
    const L = at('plate'); if (!L.length) { say('Put something on the dish first.'); return; }
    const j = judge(L), me = G.me(), drinkS = j.whole ? j.r.drink || 0 : 0, others = G.peopleHere().filter(p => p !== me);
    // skill: a drink teaches mixology, a dish cooking; the better you are, the better it comes out (and the more it feeds)
    const skill = drinkS || L.every(i => info(i.k).l) ? 'mixology' : 'cooking', lv = G.skills?.level(me, skill) || 0, food = Math.round((j.whole ? j.r.food : 15 + L.length * 8) * (1 + lv * .03));
    const q = Math.max(0, Math.min(1, boost + (j.whole ? .5 : j.near ? .34 : .24) + lv * .05 + (j.whole && L.length >= (j.r.need?.length || 1) ? .02 : 0)));
    G.skills?.practise(skill, j.whole ? 5 : j.near ? 3.5 : 2.5);
    const ownN = L.filter(i => i.own).length, ownLine = ownN ? BOX()?.ownLine(L) || '' : ''; let q2 = Math.min(1, q + Math.min(.12, ownN * .06)); // LOOPS: from your own garden, off your own dock
    const firstCard = j.whole && BOX() ? BOX().cooked(j.r.id, q2) : false;
    S.items = S.items.filter(i => i.at !== 'plate'); tick(5);
    const main = S.el.querySelector('.cmain'), done = S.el.querySelector('.done'); main.hidden = true; done.hidden = false;
    done.innerHTML = `<canvas width="600" height="480"></canvas><h3>${esc(j.name)}</h3><p class="cdesc">${j.whole ? esc(j.r.desc || 'Just like the card.') : j.near ? `Almost ${esc(j.near.toLowerCase())}. Your own way.` : 'A dish of your own invention.'}</p>${ownLine ? `<p class="cdesc" style="color:#4f7f3f">${esc(ownLine.replace(/^./, c => c.toUpperCase()))}.</p>` : ''}${firstCard ? '<p class="cdesc" style="color:var(--rose)">A new card for your recipe box.</p>' : ''}${L.some(i => i.k === 'pie' && i.cook === 'baked') && BOX()?.fairSoon() ? '<p class="cdesc" style="color:var(--gold)">One for the pie contest at the fair, maybe.</p>' : ''}<div class="row2"></div>`;
    const g = done.querySelector('canvas').getContext('2d'); g.scale(2, 2); g.fillStyle = '#f2ead8'; g.fillRect(20, 14, 260, 212); g.strokeStyle = 'rgba(122,150,190,.4)'; g.lineWidth = 2; for (let k = 28; k < 280; k += 16) { g.beginPath(); g.moveTo(k, 14); g.lineTo(k, 226); g.stroke(); } for (let k = 22; k < 226; k += 16) { g.beginPath(); g.moveTo(20, k); g.lineTo(280, k); g.stroke(); }
    ellf(g, 154, 126, 104, 92, 'rgba(60,40,30,.16)'); const pg = g.createRadialGradient(130, 100, 10, 150, 120, 100); pg.addColorStop(0, '#ffffff'); pg.addColorStop(1, '#ece8e0'); g.fillStyle = pg; g.beginPath(); g.ellipse(150, 120, 102, 90, 0, 0, 7); g.fill(); g.strokeStyle = '#2e4a82'; g.lineWidth = 4; g.beginPath(); g.ellipse(150, 120, 93, 81, 0, 0, 7); g.stroke(); g.strokeStyle = '#d8b04a'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(150, 120, 86, 74, 0, 0, 7); g.stroke();
    if (lv >= 6 && !drinkS) { g.strokeStyle = 'rgba(216,176,74,.85)'; g.lineWidth = 2.2; g.beginPath(); g.ellipse(150, 120, 99, 87, 0, 0, 7); g.stroke(); } // a gilt-rimmed charger
    if (lv >= 4 && !drinkS) sauce(g, lv, j.r?.cu);
    if (!(j.whole && j.r.plate && drawDish(g, j.r.plate, 150, 118, .98))) L.forEach((i, k) => { const n = L.length, a = k / n * 6.283 - 1.2; drawThing(g, i, 150 + (n > 1 ? Math.cos(a) * 26 : 0), 118 + (n > 1 ? Math.sin(a) * 20 : 0), n > 3 ? 1.25 : 1.5, 'plate'); }); // plated close together, round the middle
    if (lv >= 2 && !drinkS) garnish(g, lv);
    if (lv >= 5) { const cap = done.querySelector('.cdesc'); cap.insertAdjacentHTML('afterend', `<p class="cdesc" style="color:var(--gold)">${esc(lv >= 9 ? 'Plated like a restaurant that takes no reservations.' : lv >= 7 ? 'Plated like Ondine.' : 'Neat, generous, a little garnish. You\'re good at this.')}</p>`); }
    const row = done.querySelector('.row2'), btn = (t, f, pr) => { const b = el('button', 'btn' + (pr ? ' primary' : ''), esc(t)); b.type = 'button'; b.addEventListener('click', f); row.appendChild(b); };
    const dish = { id: 'dish:' + (j.whole ? j.r.id : 'own'), name: j.name, kind: 'dish', food, drink: drinkS, q: q2, desc: ownLine ? `Made by your own hands, ${ownLine}.` : 'Made by your own hands.' };
    try { G.hooks?.emit?.('cooked', { dish, ownN, n: L.length }); } catch (e) { console.warn(e); } // NATURE: how much of it came from your own basket
    const praise = q > .78 ? pick(['Honestly the best thing you\'ve ever made.', 'Restaurant good. Better: it\'s yours.', 'You could charge for this.']) : q > .55 ? pick(['Perfect.', 'Exactly right.']) : '';
    if (G.host?.forParty?.()) btn('Set it out for the party', () => { close(); G.host.addDish({ name: j.name, q }); }, true);
    btn(drinkS ? 'Drink it now' : 'Eat it now', () => { close(); G.feed(me, food); me.mood = Math.min(100, me.mood + (j.whole ? 10 : 6) + Math.round(lv / 2)); if (drinkS) { me.drunk = Math.min(100, me.drunk + drinkS); me.peak = Math.max(me.peak || 0, me.drunk); } G.state.time += 20; ui.inner(j.whole ? `${j.name}, made by your own hands. ${praise || 'Perfect.'}` : `${j.name}. Strange, and yours, and good.`); }, !G.host?.forParty?.());
    if (G.inventory?.tableNear(me)) btn('Set it on the table', () => { close(); G.bag().push(dish); G.inventory.setOnTable(dish); });
    btn('Put it in your bag', () => { close(); G.bag().push(dish); ui.toast('In your bag', `${j.name}: eat it later, or give it to someone.`); });
    if (others.length) btn(`Share it with ${others.length === 1 ? others[0].short : 'everyone here'}`, () => { close(); G.feed(me, Math.round(food / 2)); for (const p of others) { G.social.bump(p.id, me.id, Math.round(4 + q * 6)); p.mood = Math.min(100, (p.mood || 60) + 6); } G.state.time += 30;
      const a = others[0]; if (a) setTimeout(() => G.say?.(a, q > .7 ? pick([`${me.short}, this is incredible.`, 'Who taught you to cook like this?', 'I want this every day.']) : q > .45 ? pick(['Mm. Lovely.', 'This is good!']) : pick(['It\'s… interesting.', 'Brave.'])), 900);
      ui.inner(`${j.name}, shared round the table. ${q > .7 ? 'Nobody speaks for a minute, which is the best review there is.' : others.length === 1 ? others[0].short + ' asks for the recipe.' : 'Somebody asks for the recipe.'}`); });
    btn('Cook something else', () => { main.hidden = false; done.hidden = true; refresh(); });
  }
  // LOOPS: the recipe box, a tin of index cards: the ones you've made (and who gave you which), then the rest of the cookbook
  function recipeBox() { const B = BOX(), U = G.hobbies?.ui; if (!B || !U) return; const main = S.el.querySelector('.cmain'), done = S.el.querySelector('.done'); main.hidden = true; done.hidden = false;
    const box = B.box(), all = RECIPES(), mine = all.filter(r => box[r.id]), rest = all.filter(r => !box[r.id]), pick2 = r => { S.rec = r.id; const sel = S.el.querySelector('select'); if (sel) sel.value = r.id; main.hidden = false; done.hidden = true; const w = wanted(r), sh = (W().shelves || []).find(([k]) => Object.keys(ING()).some(i => ING()[i].g === k && w.has(i))); if (sh) S.shelf = sh[0]; larder(); refresh(); };
    done.innerHTML = `<h3>Your recipe box</h3><p class="cdesc">${mine.length} ${mine.length === 1 ? 'card' : 'cards'}. Choose one to cook it. ${Object.keys(B.teachers()).length ? 'Some people in town will give you theirs if you ask: ' + Object.keys(B.teachers()).map(id => esc(G.people[id]?.short || id)).join(', ') + '.' : ''}</p>`;
    const wrap = el('div', 'hob'); wrap.style.cssText = 'width:100%;text-align:left'; if (mine.length) wrap.appendChild(U.recipeCards(mine, box, pick2)); else wrap.appendChild(el('p', 'cdesc', 'Empty, for now. Cook anything from the cookbook and its card goes in.'));
    if (rest.length) { const h = el('h3', '', 'Still to try'); h.style.cssText = 'font:600 18px var(--f-display);margin:16px 0 8px'; wrap.appendChild(h); const g2 = U.recipeCards(rest, box, pick2); g2.style.opacity = '.62'; wrap.appendChild(g2); }
    done.appendChild(wrap); const row = el('div', 'row2'); const b = el('button', 'btn primary', 'Back to the counter'); b.type = 'button'; b.addEventListener('click', () => { main.hidden = false; done.hidden = true; refresh(); }); row.appendChild(b); done.appendChild(row); }
  function open(where) {
    if (S.el) close(); S.items = []; S.hand = null; S.mins = 0; S.where = where || 'The kitchen'; S.shelf = (W().shelves || [['all']])[0][0]; S.bg = null;
    const groups = {}; for (const r of RECIPES()) (groups[r.cu || 'Recipes'] ||= []).push(r);
    S.el = el('div', 'cook', `<header><h3>Cooking<small>${esc(S.where)}</small></h3><select aria-label="Recipe"><option value="">Free cooking</option>${Object.entries(groups).map(([gname, rs]) => `<optgroup label="${esc(gname)}">${rs.map(r => `<option value="${r.id}">${esc(r.n)}</option>`).join('')}</optgroup>`).join('')}</select>${BOX() ? `<button class="btn" data-box type="button">Recipe box</button>` : ''}<button class="btn x" type="button">Done</button></header>
      <div class="cmain"><div class="shelves" aria-label="The larder shelves"></div><div class="larder" aria-label="The larder"></div>
      <div class="cbody"><div class="stage"><canvas class="stagec" width="960" height="560" aria-label="The counter: a board, a bowl, a pot, a pan, the oven and a dish"></canvas></div>
      <aside class="card"><div class="steps"></div><p class="say">The kitchen is yours.</p><button class="btn primary" data-serve type="button">Serve what's on the dish</button>${G.games?.plate ? '<button class="btn" data-plate type="button">Plate it with care…</button>' : ''}<button class="btn" data-clear type="button">Clear the counter</button></aside></div></div><div class="done" hidden></div>`);
    root.appendChild(S.el);
    const stage = S.el.querySelector('.stage'), cv = stage.querySelector('canvas');
    for (const [v, ts] of Object.entries(TOOLS)) { if (!ts.length) continue; const V = VES[v], d = el('div', 'tools'); d.style.left = ((V.x + V.w / 2) / 960 * 100) + '%'; d.style.top = ((V.y + V.h + 12) / 560 * 100) + '%';
      for (const [k, t] of ts) { const b = el('button', '', esc(t)); b.type = 'button'; b.addEventListener('click', () => act(v, k)); d.appendChild(b); } stage.appendChild(d); }
    const pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 960, (e.clientY - r.top) / r.height * 560]; };
    cv.addEventListener('click', e => click(vesAt(...pt(e))));
    cv.addEventListener('pointermove', e => { S.pt = pt(e); S.hover = vesAt(...S.pt); });
    cv.addEventListener('pointerleave', () => { S.pt = null; S.hover = null; });
    S.el.querySelector('select').addEventListener('change', e => { S.rec = e.target.value; const r = RECIPES().find(x => x.id === S.rec); if (r) { const w = wanted(r), sh = (W().shelves || []).find(([k]) => Object.keys(ING()).some(i => ING()[i].g === k && w.has(i))); if (sh) S.shelf = sh[0]; } larder(); refresh(); });
    S.el.querySelector('.x').addEventListener('click', close);
    S.el.querySelector('[data-box]')?.addEventListener('click', recipeBox);
    S.el.querySelector('[data-serve]').addEventListener('click', serve);
    S.el.querySelector('[data-plate]')?.addEventListener('click', () => { const L = at('plate'); if (!L.length) { say('Put something on the dish first.'); return; } const j = judge(L); // GAMES: plating it yourself (engine/ui/play/plate.js), then served as ever
      G.games.plate({ name: j.name, drink: L.every(i => info(i.k).l), draw: (g, x, y, s) => { if (!(j.whole && j.r.plate && drawDish(g, j.r.plate, x, y, s * .98))) L.forEach((i, k) => { const n = L.length, a = k / n * 6.283 - 1.2; drawThing(g, i, x + (n > 1 ? Math.cos(a) * 26 * s : 0), y + (n > 1 ? Math.sin(a) * 20 * s : 0), (n > 3 ? 1.25 : 1.5) * s, 'plate'); }); }, sauce: j.r?.plate?.sauce, done: boost => serve(boost) }); });
    S.el.querySelector('[data-clear]').addEventListener('click', () => { giveBack(); S.items = []; S.hand = null; larder(); say('A clean counter.'); refresh(); });
    S.el.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') close(); });
    larder(); refresh(); S.raf = requestAnimationFrame(loop);
  }
  return { open, close, isOpen: () => !!S.el };
}
