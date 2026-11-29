// Bodies and clothes, generated. The painted people keep only their faces and hair; everything from
// the neck down is drawn here from the outfit's layers (see SCHEMA.md "How outfits are drawn"), so a
// summer dress is a summer dress and nobody is wearing a Victorian gown to the beach.
import { hexToRgb, clamp } from '../core/util.js';
import { LOOK } from './paint.js'; // LOOK: the realism pass's switch

// ---- what an outfit is, in shapes ----
const SLEEVES = { tee: 'short', band_tee: 'short', polo: 'short', crop: 'short', camisole: 'none', bikini: 'none', leotard: 'none',
  shirt: 'long', blouse: 'long', sweater: 'long', turtleneck: 'long', rugby: 'long', henley: 'long', cardigan: 'long', knit_polo: 'short', tennis: 'short', sailor: 'long', guernsey: 'long', pyjama: 'long', sweatshirt: 'long', rash: 'long' };
const NECK = { tee: 'crew', band_tee: 'crew', crop: 'crew', sweater: 'crew', turtleneck: 'turtle', polo: 'collar', shirt: 'collar', blouse: 'collar',
  camisole: 'straps', bikini: 'straps', leotard: 'scoop', rugby: 'collar', henley: 'crew', cardigan: 'v', knit_polo: 'collar', tennis: 'collar', sailor: 'boat', guernsey: 'crew', pyjama: 'collar', sweatshirt: 'crew', rash: 'crew',
  slip: 'straps', sundress: 'straps', gown: 'strapless', shift: 'boat', shirtdress: 'collar', kaftan: 'v', wrap: 'v', tutu: 'straps' };
const HEM = { mini: .57, short: .6, knee: .7, midi: .8, tea: .86, ankle: .92, maxi: .95, long: .985 };
// GLAM: pieces chosen one by one in the dressing room may name their own neckline and sleeves (`neck`, `sleeves` on a
// top or a dress layer); new necklines halter, bardot (off the shoulder), sweetheart and square; sleeves puff and elbow.
const NECK2 = { halter: 'halter', bardot: 'bardot', sweetheart: 'sweetheart', corset: 'sweetheart', bustier: 'sweetheart', bodysuit: 'scoop', tank: 'scoop', one_shoulder: 'one', bandeau: 'strapless', cowl: 'cowl', wrap_top: 'v' };
const SLEEVES2 = { halter: 'none', bardot: 'none', corset: 'none', bustier: 'none', bodysuit: 'long', tank: 'none', one_shoulder: 'none', bandeau: 'none', cowl: 'none', wrap_top: 'elbow' }; // (a vest was drawn with long sleeves before)
// WARDROBE: each cut of dress, by default (a layer's own neck, sleeves, len, waist, slit... win): the neckline, the
// sleeves, how full the skirt is (flare), its length, and what it does (a boned bodice, tiers, a slit, a cowl)
const CUTS = {
  shift: { neck: 'boat', flare: .55 }, slip: { neck: 'straps', flare: .7 }, gown: { neck: 'strapless', flare: 1.6, len: 'long' }, sundress: { neck: 'straps', flare: 1 },
  shirtdress: { neck: 'collar', sleeves: 'rolled', flare: 1, waist: 'belt' }, wrap: { neck: 'v', flare: 1, waist: 'tie' }, kaftan: { neck: 'v', sleeves: 'wide', flare: 1.1 }, tutu: { neck: 'straps', flare: 1.8 },
  halter: { neck: 'halter', flare: 1.05, len: 'midi' }, one_shoulder: { neck: 'one', flare: .85, len: 'long' }, strapless: { neck: 'strapless', flare: 1 },
  bustier: { neck: 'sweetheart', flare: 1.1, bodice: 'boned' }, column: { neck: 'straps', flare: .42, len: 'long', slit: 'right' }, tiered: { neck: 'straps', flare: 1.45, len: 'maxi', tiers: 3 },
  puff: { neck: 'square', sleeves: 'puff', flare: 1.25, len: 'mini' }, bias: { neck: 'cowl', flare: .78, len: 'midi', sheen: 1 }, corset: { neck: 'sweetheart', flare: 1.3, bodice: 'corset' },
  ball: { neck: 'strapless', flare: 2.3, len: 'long', bodice: 'boned' }, tea: { neck: 'v', sleeves: 'flutter', flare: 1.15, len: 'tea' }, nightgown: { neck: 'straps', flare: .9, len: 'ankle' },
  smock: { neck: 'square', sleeves: 'puff', flare: 1.2, len: 'midi', bodice: 'smocked' }, mermaid: { neck: 'strapless', flare: .45, len: 'long', mermaid: 1 },
  tennis: { neck: 'v', flare: 1.15, len: 'mini', pleats: 1 }, sweater: { neck: 'crew', sleeves: 'long', flare: .6, len: 'knee' }, coatdress: { neck: 'collar', sleeves: 'long', flare: .9, len: 'knee', db: 1 },
};
const SWIMCUT = { maillot: 'scoop', highcut: 'scoop', plunge: 'plunge', halter: 'halter', bandeau: 'strapless', square: 'square', one_shoulder: 'one', sport: 'scoop', zip: 'crew', vintage: 'sweetheart', belted: 'v' };
// a print or a finish may come by another name
const PAT = { gingham: 'check', polka: 'dots', liberty: 'floral', ticking: 'stripe', candy: 'stripe' };
const pt = l => (l.pat && PAT[l.pat]) || l.pat;
// the bits any piece of cloth may carry: its print, finish, texture and the little details
const finish = l => ({ pat: pt(l), patC: l.patC, sheen: l.sheen, sequins: l.sequins, texture: l.texture, texC: l.texC });

export function outfitSpec(layers = []) {
  const by = k => layers.find(l => l.k === k);
  const dress = by('dress'), top = by('top'), bottom = by('bottom'), outer = by('outer'), swim = by('swimsuit'), shoes = by('shoes'), neck = by('neck');
  const ears = by('earrings'), wrist = by('wrist'), bag = layers.find(l => l.k === 'hand' && BAGS[l.type]), belt = by('belt'), knit = by('shoulders'), head = by('head');
  const s = { shoes: shoes ? { t: shoes.type, c: shoes.c || '#3a2a24' } : { t: 'barefoot' }, jewel: neck ? { t: neck.type, c: neck.c } : null,
    ears: ears ? { t: ears.type, c: ears.c } : null, wrist: wrist ? { t: wrist.type, c: wrist.c } : null, bag: bag ? { t: BAGS[bag.type], c: bag.c || '#c8a070', k: bag.type } : null };
  if (head && HATS.has(head.type)) s.head = { t: head.type, c: head.c, c2: head.band || head.patC, pat: pt(head), patC: head.patC };
  if (knit) s.knit = { t: knit.type || 'sweater', c: knit.c || '#f2ece2', pat: pt(knit), patC: knit.patC };
  if (swim) { const cut = swim.cut || 'maillot';
    s.top = { c: swim.c, neck: swim.neck || SWIMCUT[cut] || 'scoop', sleeves: cut === 'sport' || cut === 'zip' ? (swim.sleeves || 'none') : 'none', len: 'onepiece', ...finish(swim), ruffle: swim.ruffle, cut };
    s.lower = { kind: 'briefs', c: swim.c, pat: pt(swim), patC: swim.patC, high: cut === 'highcut' || cut === 'plunge' || cut === 'one_shoulder' || swim.high, boy: cut === 'vintage' || cut === 'sport' }; s.swim = true;
    if (cut === 'belted') s.waist = { t: 'belt', c: swim.waistC || '#e2c06a' }; }
  else if (dress) {
    const C = CUTS[dress.cut] || {}, len = HEM[dress.len || C.len] || .7;
    s.top = { c: dress.c, neck: dress.neck || C.neck || NECK[dress.cut] || 'scoop', sleeves: dress.sleeves || C.sleeves || 'none', ...finish(dress), sheen: dress.sheen ?? C.sheen, bodice: dress.bodice || C.bodice, ruffle: dress.ruffle === 'neck' || dress.ruffle === 'both' ? 1 : 0, db: dress.db || C.db, cowl: (dress.neck || C.neck) === 'cowl' };
    s.lower = { kind: 'skirt', c: dress.c, hem: len, flare: dress.flare || C.flare || 1, ...finish(dress), sheen: dress.sheen ?? C.sheen, pleats: dress.pleats || C.pleats, slit: dress.slit ?? C.slit, tiers: dress.tiers || C.tiers, ruffle: dress.ruffle && dress.ruffle !== 'neck' ? 1 : 0,
      overlay: dress.overlay, train: dress.train, mermaid: C.mermaid, asym: dress.cut === 'bias' || dress.asym };
    const w = dress.waist || C.waist; if (w && w !== 'none') s.waist = { t: w, c: dress.waistC || (w === 'belt' ? '#6a4630' : w === 'chain' ? '#e2c06a' : dress.c) };
  } else {
    if (top) s.top = { c: top.c, neck: top.neck || (top.open && (NECK[top.type] === 'collar') ? 'open' : null) || NECK2[top.type] || NECK[top.type] || 'crew', sleeves: top.sleeves || (top.oversized && SLEEVES[top.type] === 'short' ? 'short' : SLEEVES2[top.type] || SLEEVES[top.type] || 'long'), ...finish(top), cropped: top.type === 'crop' || top.type === 'bikini' || top.type === 'bandeau' || !!top.cropped, bikini: top.type === 'bikini', bcut: top.cut || (top.type === 'bandeau' ? 'bandeau' : 'triangle'), loose: !!top.oversized, bodice: top.bodice || (top.type === 'corset' ? 'corset' : top.type === 'bustier' ? 'boned' : null), ruffle: top.ruffle ? 1 : 0, collarC: top.collarC, stripeT: top.type === 'rugby' || top.type === 'sailor', kind: top.type };
    if (bottom) {
      const t = bottom.type;
      s.lower = t === 'bikini' ? { kind: 'briefs', c: bottom.c, pat: pt(bottom), patC: bottom.patC, high: bottom.cut === 'high' || bottom.cut === 'highcut', tie: bottom.cut === 'tie' } : t === 'swim_shorts' ? { kind: 'trunks', c: bottom.c, pat: pt(bottom), patC: bottom.patC, long: bottom.len === 'knee' || bottom.len === 'long' }
        : t === 'shorts' || t === 'cutoffs' || t === 'bermuda' || t === 'running_shorts' ? { kind: 'shorts', c: bottom.c, frayed: t === 'cutoffs', long: t === 'bermuda' || bottom.len === 'knee', brief: t === 'running_shorts', pat: pt(bottom), patC: bottom.patC, cuff: bottom.cuff }
        : t === 'skirt' || t === 'tennis_skirt' || t === 'sarong' ? { kind: 'skirt', c: bottom.c, hem: HEM[bottom.len] || (t === 'tennis_skirt' ? .56 : t === 'sarong' ? .8 : .7), flare: bottom.flare || (bottom.pleats || t === 'tennis_skirt' ? 1.2 : t === 'sarong' ? .75 : 1), ...finish(bottom), pleats: bottom.pleats || t === 'tennis_skirt', slit: bottom.slit ?? (t === 'sarong' ? 'right' : null), tiers: bottom.tiers, ruffle: bottom.ruffle ? 1 : 0, wrap: t === 'sarong' }
        : { kind: 'trousers', c: bottom.c, tight: t === 'leggings' || t === 'cigarette', wide: t === 'wide' || t === 'palazzo' || !!bottom.wide, crop: bottom.len === 'crop' || t === 'capri', cuff: bottom.cuff, ...finish(bottom), pyjama: t === 'pyjama' };
      if (t === 'bikini' || t === 'swim_shorts') s.swim = true;
    }
    if (!top && !s.swim) s.top = { c: s.lower?.c || '#f2ece2', neck: 'crew', sleeves: 'long' };
    if (top?.oversized && !bottom) s.lower = { kind: 'skirt', c: top.c, hem: .58, flare: .9, pat: pt(top), patC: top.patC }; // a big shirt or sweater worn as a dress
    if (top?.waist) s.waist = { t: top.waist, c: top.waistC || top.c };
  }
  if (belt) s.waist = { t: belt.type || 'belt', c: belt.c || '#6a4630', c2: belt.buckle };
  if (outer) { const t = outer.type;
    s.outer = { c: outer.c, kind: t, len: outer.len || ({ coat: 'long', trench: 'long', robe: 'long', fur: 'long', kimono: 'long', wrap: 'short', cardigan: 'short', overcoat: 'long', polo_coat: 'long', duster: 'long' }[t] || 'short'),
      open: outer.open !== false && !(outer.db && outer.open == null) && t !== 'waistcoat', ...finish(outer), lapels: outer.lapels || (t === 'tuxedo' ? 'satin' : t === 'dinner_jacket' ? 'shawl' : null), lapC: outer.lapC,
      db: outer.db || t === 'double_breasted' || t === 'peacoat' || t === 'blazer_db', square: outer.square, sleeves: outer.sleeves, belt: outer.belt || t === 'trench' || t === 'robe', vest: t === 'waistcoat' }; }
  return s;
}
// WARDROBE: what the renderer can draw, by kind of layer (tools/tests/outfits.mjs checks the data against it)
const HATS = new Set(['sunhat', 'boater', 'panama', 'fedora', 'cap', 'visor', 'scarf', 'headscarf', 'headband', 'beret', 'bucket', 'cloche', 'turban', 'bow', 'flower_crown', 'sunglasses_up', 'beanie', 'trilby']);
export const KNOWN = {
  layers: {
    dress: [...Object.keys(CUTS)], top: [...new Set([...Object.keys(SLEEVES), ...Object.keys(NECK2), 'tank', 'bandeau', 'corset', 'bustier', 'shell'])],
    bottom: ['bikini', 'swim_shorts', 'shorts', 'cutoffs', 'bermuda', 'running_shorts', 'skirt', 'tennis_skirt', 'sarong', 'trousers', 'jeans', 'chinos', 'cigarette', 'leggings', 'wide', 'palazzo', 'capri', 'pyjama'],
    swimsuit: Object.keys(SWIMCUT), outer: ['coat', 'trench', 'robe', 'fur', 'wrap', 'cardigan', 'blazer', 'suit_jacket', 'dinner_jacket', 'tuxedo', 'double_breasted', 'blazer_db', 'peacoat', 'waistcoat', 'kimono', 'overcoat', 'polo_coat', 'duster',
      'leather_jacket', 'denim_jacket', 'hoodie', 'chef_jacket', 'sailing_jacket', 'quilted', 'barn_jacket', 'shearling', 'puffer', 'cape', 'shirt_jacket'],
    shoes: ['barefoot', 'sandals', 'heels', 'flats', 'loafers', 'boat_shoes', 'sneakers', 'espadrilles', 'boots', 'riding_boots', 'flipflops', 'slippers', 'mules', 'slingbacks', 'wellies', 'oxfords', 'pointe'],
    neck: ['pearls', 'gold_chain', 'chains', 'cross', 'sapphire', 'scarf', 'bow_tie', 'tie', 'locket', 'pendant', 'diamonds', 'choker', 'layered', 'lariat', 'emeralds', 'cravat', 'shell', 'beads', 'medallion'],
    earrings: ['pearl', 'diamond', 'hoops', 'gold', 'drops', 'silver_stud', 'mismatched', 'statement', 'chandelier', 'tassel', 'emerald', 'studs', 'shell', 'clip'],
    wrist: ['watch', 'bracelet', 'tennis_bracelet', 'cuffs', 'bangles', 'recovery_chip', 'beads', 'sweatband'],
    hand: [...Object.keys({ bag: 1, shoulder_bag: 1, clutch: 1, tote: 1, basket: 1, ballet_bag: 1, bucket_bag: 1, minaudiere: 1, straw_tote: 1, beach_bag: 1, briefcase: 1, kelly: 1 }), 'book', 'camera', 'notebook', 'planner', 'towel', 'flask', 'cigarette_case', 'racquet', 'phone'],
    head: [...HATS], face: ['sunglasses', 'aviators', 'reading_glasses', 'cat_eye'], belt: ['belt', 'chain', 'sash', 'bow', 'tie', 'obi', 'rope'], shoulders: ['sweater', 'cardigan', 'shawl'], outfit: true,
  },
  pat: ['stripe', 'breton', 'pinstripe', 'check', 'dots', 'floral', 'flag', 'seersucker', 'leopard', 'paisley', 'madras', 'tartan', 'palm', 'houndstooth', 'tweed', 'ditsy', 'toile', 'chevron', ...Object.keys(PAT)],
  texture: ['lace', 'eyelet', 'embroidery', 'cable', 'ribbed', 'sheer', 'crochet', 'boucle', 'linen', 'quilted'],
  neck: ['crew', 'turtle', 'collar', 'open', 'v', 'scoop', 'boat', 'straps', 'strapless', 'square', 'sweetheart', 'halter', 'bardot', 'one', 'cowl', 'plunge'],
  sleeves: ['none', 'short', 'long', 'rolled', 'wide', 'puff', 'elbow', 'flutter', 'cap', 'pushed', 'sheer'],
  len: Object.keys(HEM).concat(['crop', 'onepiece']), waist: ['belt', 'bow', 'sash', 'tie', 'chain', 'none', 'obi', 'rope'],
};
// GLAM: what kind of bag a `hand` layer is (others in the hand, a planner or a camera, aren't drawn on the restyled body)
const BAGS = { bag: 'shoulder', shoulder_bag: 'shoulder', clutch: 'clutch', tote: 'tote', basket: 'basket', ballet_bag: 'tote', bucket_bag: 'shoulder', minaudiere: 'clutch', straw_tote: 'tote', beach_bag: 'tote', briefcase: 'case', kelly: 'handbag' };
// WARDROBE: shoes drawn as another kind (velvet slippers are flats, mules and slingbacks heels, oxfords loafers, wellies tall boots)
const SHOE = { slippers: 'flats', pointe: 'flats', mules: 'heels', slingbacks: 'heels', oxfords: 'loafers', wellies: 'riding_boots' };
// GLAM: a print or a weave over a piece of cloth, at any scale (s: one repeat, in the drawing's own units)
// WARDROBE: prints and the hand of the cloth are drawn once, as a small seamless tile (each print's own repeat, its motifs
// wrapped round the tile's edges), and laid over the cloth as a pattern anchored to the piece, so a figure costs one fill per
// piece whatever the print. Tiles are kept by print, colours and size.
const TILES = new Map();
const Hs = (i, j, k = 0) => { const v = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); }; // a steady scatter
// each: [width, height] of one repeat (in s), and draw(g, s, C, B, at) where at(x, y, fn) draws fn(x, y) at every wrap of the tile
const PRINTS = {
  stripe: [1, 1, (g, s, C) => { g.fillStyle = rgb(C, 1, .9); g.fillRect(-1, s * .3, s + 2, s * .42); }],
  breton: [1, 1, (g, s, C) => { g.fillStyle = rgb(C, 1, .9); g.fillRect(-1, s * .3, s + 2, s * .36); }],
  pinstripe: [.7, .7, (g, s, C) => { g.fillStyle = rgb(C, 1, .75); g.fillRect(0, -1, Math.max(.3, s * .06), s + 2); }],
  check: [1, 1, (g, s, C) => { g.fillStyle = rgb(C, 1, .42); g.fillRect(-1, 0, s + 2, s * .5); g.fillRect(0, -1, s * .5, s + 2); }],
  dots: [1, 1.6, (g, s, C, B, at) => { g.fillStyle = rgb(C, 1, .95); for (const [x, y] of [[0, .4], [.5, 1.2]]) at(x * s, y * s, (X, Y) => { g.beginPath(); g.arc(X, Y, s * .17, 0, 7); g.fill(); }); }],
  floral: [3, 3, (g, s, C, B, at) => { const leaf = rgb(lum(B) > .55 ? '#6a9a5a' : '#9ac08a', 1, .8); let k = 0;
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++, k++) { const x = (c + (r % 2) * .5 + (Hs(k, 1) - .5) * .44) * s, y = (r * .75 + (Hs(k, 2) - .5) * .36) * s, R = s * (.14 + (k % 3) * .03), C2 = rgb(C, k % 4 === 3 ? .82 : 1, .95), a0 = k;
      at(x, y, (X, Y) => { g.fillStyle = leaf; g.beginPath(); g.ellipse(X + R * 1.3, Y + R * .7, R * .9, R * .4, .6, 0, 7); g.ellipse(X - R * 1.2, Y + R * .9, R * .8, R * .35, -.5, 0, 7); g.fill();
        g.fillStyle = C2; for (let p = 0; p < 5; p++) { const a = p / 5 * 6.283 + a0; g.beginPath(); g.arc(X + Math.cos(a) * R * .75, Y + Math.sin(a) * R * .75, R * .62, 0, 7); g.fill(); }
        g.fillStyle = lum(C) > .6 ? 'rgba(236,190,70,.95)' : 'rgba(255,240,200,.9)'; g.beginPath(); g.arc(X, Y, R * .4, 0, 7); g.fill(); }); } }],
  seersucker: [1.1, 1.2, (g, s, C, B) => { for (const x of [0, .55]) { g.fillStyle = rgb(C, 1, .62); g.fillRect(x * s, -1, s * .22, s * 1.2 + 2); g.fillStyle = rgb(B, .86, .3); g.fillRect((x + .22) * s, -1, s * .05, s * 1.2 + 2); }
    g.fillStyle = 'rgba(255,255,255,.14)'; for (let y = 0; y < 4; y++) for (const x of [0, .55]) g.fillRect((x + (Hs(x * 9, y) - .5) * .1) * s, y * .3 * s, s * .5, s * .06); }],
  leopard: [2.04, 2.48, (g, s, C, B, at) => { let k = 0; for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++, k++) {
    const x = (c * .68 + (r % 2) * .34 + (Hs(k, 1) - .5) * .4) * s, y = (r * .62 + (Hs(k, 2) - .5) * .3) * s, R = s * (.15 + Hs(k, 3) * .08), a0 = Hs(k, 4) * 6.28, arcs = [0, 1, 2, 3].slice(0, 3 + (k % 2)).map(q => [a0 + q * 2.1 + Hs(k, q + 5) * .7, .9 + Hs(k, q) * .5]);
    at(x, y, (X, Y) => { g.fillStyle = rgb(B, .78, .55); g.beginPath(); g.ellipse(X, Y, R * .9, R * .7, a0, 0, 7); g.fill(); g.strokeStyle = rgb(C, 1, .92); g.lineWidth = Math.max(.35, R * .42); g.lineCap = 'round';
      for (const [a, l] of arcs) { g.beginPath(); g.ellipse(X, Y, R * 1.15, R * .9, a0, a, a + l); g.stroke(); } if (k % 3 === 0) { g.fillStyle = rgb(C, 1, .9); g.beginPath(); g.arc(X + R * 2.2, Y - R * 1.3, R * .3, 0, 7); g.fill(); } g.lineCap = 'butt'; }); } }],
  paisley: [2, 1.6, (g, s, C, B, at) => { let k = 0; for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++, k++) { const R = s * .2, a = ((k + r) % 4) * 1.57 + Hs(k, 9) * .6, x = (c + (r % 2) * .5 + (Hs(k, 1) - .5) * .2) * s, y = (r * .8 + (Hs(k, 2) - .5) * .2) * s;
    at(x, y, (X, Y) => { g.save(); g.translate(X, Y); g.rotate(a); const drop = q => { g.beginPath(); g.arc(0, 0, R * q, Math.PI * .1, Math.PI * 1.6); g.quadraticCurveTo(R * q * .2, -R * q * 2.2, R * q * 1.3, -R * q * 2.4); g.quadraticCurveTo(R * q * 1.3, -R * q * .8, R * q * .99, R * q * .3); g.closePath(); };
      g.fillStyle = rgb(C, k % 2 ? 1 : .72, .92); drop(1); g.fill(); g.strokeStyle = rgb(B, 1.12, .9); g.lineWidth = Math.max(.25, R * .16); drop(.62); g.stroke(); g.fillStyle = rgb(B, 1.1, .95); g.beginPath(); g.arc(0, 0, R * .22, 0, 7); g.fill(); g.restore();
      if (k % 2) { g.fillStyle = rgb(C, .8, .8); g.beginPath(); g.arc(X + s * .5, Y + s * .1, R * .22, 0, 7); g.fill(); } }); } }],
  madras: [1, 1, (g, s, C, B) => plaid(g, s, C, mix(C, '#e8b040', .5), mix(C, '#ffffff', .6), false)],
  tartan: [1, 1, (g, s, C, B) => plaid(g, s, C, '#c8283a', '#f2d060', true)],
  palm: [2.2, 1.8, (g, s, C, B, at) => { let k = 0; for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++, k++) { const a = -1.1 + Hs(k, 3) * 2.2, L2 = s * .62, x = (c * 1.1 + (r % 2) * .55 + (Hs(k, 1) - .5) * .3) * s, y = (r * .9 + .5) * s, cc = rgb(C, k % 3 ? 1 : 1.18, .92);
    at(x, y, (X, Y) => { g.save(); g.translate(X, Y); g.rotate(a); g.strokeStyle = rgb(C, .85, .95); g.lineWidth = Math.max(.25, s * .04); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L2 * .2, -L2 * .5, 0, -L2); g.stroke(); g.fillStyle = cc;
      for (let q = 1; q < 7; q++) { const t = q / 7, px = L2 * .2 * 2 * t * (1 - t), py = -L2 * t, ll = L2 * .36 * (1 - t * .55); for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(px + sd * ll * .5, py + ll * .25, ll * .55, ll * .13, sd * .55, 0, 7); g.fill(); } } g.restore(); }); } }],
  houndstooth: [.68, .68, (g, s, C, B, at) => { g.fillStyle = rgb(C, 1, .85); const q = s * .34; at(0, 0, (x, y) => { g.fillRect(x, y, q, q); g.beginPath(); g.moveTo(x + q, y); g.lineTo(x + q * 1.5, y - q * .5); g.lineTo(x + q * 1.5, y); g.closePath(); g.moveTo(x, y + q); g.lineTo(x - q * .5, y + q * 1.5); g.lineTo(x, y + q * 1.5); g.closePath(); g.fill(); }); }],
  tweed: [2, 2, (g, s, C, B, at) => { for (let i = 0; i < 70; i++) { const x = Hs(i, 1) * 2 * s, y = Hs(i, 2) * 2 * s, w = s * (.08 + Hs(i, 3) * .12), f = i % 3 === 0 ? rgb(C, 1, .7) : i % 3 === 1 ? rgb(B, 1.25, .5) : rgb(B, .7, .5); at(x, y, (X, Y) => { g.fillStyle = f; g.fillRect(X, Y, w, w * .7); }); } }],
  chevron: [1, .6, (g, s, C) => { g.strokeStyle = rgb(C, 1, .9); g.lineWidth = s * .2; g.beginPath(); g.moveTo(-.5 * s, .25 * s); g.lineTo(0, 0); g.lineTo(.5 * s, .25 * s); g.lineTo(s, 0); g.lineTo(1.5 * s, .25 * s); g.stroke(); }],
  toile: [2.4, 2.2, (g, s, C, B, at) => { g.strokeStyle = rgb(C, 1, .8); g.lineWidth = Math.max(.25, s * .03); for (const [x0, y0] of [[.3, .5], [1.5, 1.6]]) at(x0 * s, y0 * s, (x, y) => { g.beginPath(); g.moveTo(x, y + s * .3); g.quadraticCurveTo(x + s * .1, y, x - s * .05, y - s * .3); for (let q = 0; q < 4; q++) { const yy = y + s * .2 - q * s * .14; g.moveTo(x, yy); g.quadraticCurveTo(x + (q % 2 ? 1 : -1) * s * .2, yy - s * .1, x + (q % 2 ? 1 : -1) * s * .26, yy - s * .02); } g.stroke(); }); }],
};
PRINTS.ditsy = [1.65, 1.65, (g, s, C, B, at) => PRINTS.floral[2](g, s * .55, C, B, at)];
function plaid(g, s, C, C2, C3, tart) {
  for (const [o, w, c, a] of [[0, .34, C, .45], [.46, .16, C2, .42], [.7, .1, C3, tart ? 0 : .5]]) { if (!a) continue; g.fillStyle = rgb(c, 1, a); g.fillRect(-1, o * s, s + 2, w * s); g.fillRect(o * s, -1, w * s, s + 2); }
  g.fillStyle = rgb(C3, 1, tart ? .8 : .55); const lw = Math.max(.25, s * .035); g.fillRect(-1, .86 * s, s + 2, lw); g.fillRect(.86 * s, -1, lw, s + 2);
}
const TEXTURES = {
  lace: [.4, .68, (g, s, c, tc, lite, dark, at) => { for (const [x, y, r] of [[0, 0, 0], [.2, .34, 1]]) at(x * s, y * s, (X, Y) => { g.strokeStyle = lite; g.lineWidth = Math.max(.22, s * .036); g.beginPath(); g.arc(X, Y, s * .136, 0, 7); g.stroke(); g.fillStyle = dark; g.beginPath(); g.arc(X, Y, s * .048, 0, 7); g.fill();
    if (r) { g.strokeStyle = rgb(c, 1.1, .45); g.beginPath(); g.arc(X + s * .2, Y + s * .168, s * .2, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); } }); }],
  eyelet: [1, 1.5, (g, s, c, tc, lite, dark, at) => { for (const [x0, y0] of [[0, .3], [.5, 1.05]]) for (let p = 0; p < 6; p++) { const a = p / 5 * 6.283, r = s * .07, px = p === 5 ? 0 : Math.cos(a) * s * .17, py = p === 5 ? 0 : Math.sin(a) * s * .17;
    at(x0 * s + px, y0 * s + py, (X, Y) => { g.fillStyle = rgb(c, .5, .85); g.beginPath(); g.ellipse(X, Y, r * (p === 5 ? .8 : 1.2), r * .8, a, 0, 7); g.fill(); g.strokeStyle = lite; g.lineWidth = Math.max(.2, r * .5); g.stroke(); }); } }],
  embroidery: [1.8, 1.4, (g, s, c, tc, lite, dark, at) => { const E = tc || (lum(c) > .6 ? '#c84a6a' : '#f2e0b0'); let k = 0; for (const [x0, y0] of [[.2, .2], [1.1, .9]]) { k++; const r = s * .07;
    at(x0 * s, y0 * s, (x, y) => { g.fillStyle = rgb(E, 1, .95); for (let p = 0; p < 3; p++) { g.beginPath(); g.arc(x + Math.cos(p * 2.1 + k) * r * 1.6, y + Math.sin(p * 2.1 + k) * r * 1.6, r, 0, 7); g.fill(); } g.fillStyle = 'rgba(110,150,96,.8)'; g.beginPath(); g.ellipse(x + r * 2.6, y + r * 2, r * 1.3, r * .5, .5, 0, 7); g.fill(); }); } }],
  ribbed: [.3, .5, (g, s, c, tc, lite, dark) => { g.strokeStyle = dark; g.lineWidth = Math.max(.25, s * .07); g.beginPath(); g.moveTo(.05 * s, -1); g.lineTo(.05 * s, s + 1); g.stroke(); }],
  cable: [1.2, .5, (g, s, c, tc, lite, dark) => { g.strokeStyle = dark; g.lineWidth = Math.max(.25, s * .07); g.beginPath(); for (let x = .05; x < 1.2; x += .3) { g.moveTo(x * s, -1); g.lineTo(x * s, s + 1); } g.stroke();
    const x = .62 * s; g.lineWidth = Math.max(.3, s * .1); g.strokeStyle = lite; g.beginPath(); g.moveTo(x - s * .18, 0); g.bezierCurveTo(x - s * .18, s * .2, x + s * .18, s * .3, x + s * .18, s * .5); g.stroke(); g.strokeStyle = dark; g.beginPath(); g.moveTo(x + s * .18, s * .05); g.bezierCurveTo(x + s * .18, s * .18, x + s * .05, s * .22, x, s * .25); g.stroke(); }],
  boucle: [2, 2, (g, s, c, tc, lite, dark, at) => { for (let i = 0; i < 80; i++) { const x = Hs(i, 1) * 2 * s, y = Hs(i, 2) * 2 * s, r = s * (.05 + Hs(i, 3) * .06), f = i % 2 ? lite : dark; at(x, y, (X, Y) => { g.fillStyle = f; g.beginPath(); g.arc(X, Y, r, 0, 7); g.fill(); }); } }],
  linen: [3, 3, (g, s, c, tc, lite, dark, at) => { g.lineWidth = Math.max(.2, s * .03); for (let i = 0; i < 70; i++) { const x = Hs(i, 1) * 3 * s, y = Hs(i, 2) * 3 * s, l = s * (.2 + Hs(i, 3) * .4), f = i % 2 ? rgb(c, 1.12, .45) : rgb(c, .8, .35); at(x, y, (X, Y) => { g.strokeStyle = f; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + l, Y); g.stroke(); }); } }],
  quilted: [.7, .7, (g, s, c, tc, lite, dark) => { g.strokeStyle = dark; g.lineWidth = Math.max(.25, s * .06); const T = .7 * s; g.beginPath(); for (const d of [-T, 0, T]) { g.moveTo(d, 0); g.lineTo(d + T, T); g.moveTo(d + T, 0); g.lineTo(d, T); } g.stroke(); }],
};
TEXTURES.crochet = [.55, .935, (g, s, c, tc, lite, dark, at) => TEXTURES.lace[2](g, s * 1.375, c, tc, lite, dark, at)];
function tileOf(kind, set, a, b, s, extra) {
  const def = set[kind]; if (!def) return null; const key = kind + a + b + (extra || '') + Math.round(s * 8);
  let t = TILES.get(key); if (t) return t;
  const Tx = def[0] * s, Ty = def[1] * s, W = Math.max(2, Math.round(Tx)), H = Math.max(2, Math.round(Ty)), cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'); g.scale(W / Tx, H / Ty);
  const at = (x, y, fn) => { x = ((x % Tx) + Tx) % Tx; y = ((y % Ty) + Ty) % Ty; for (const dx of [-Tx, 0, Tx]) for (const dy of [-Ty, 0, Ty]) fn(x + dx, y + dy); };
  if (set === PRINTS) def[2](g, s, a, b, at); else def[2](g, s, a, extra, rgb(a, lum(a) < .3 ? 1.9 : 1.22, .7), rgb(a, lum(a) < .3 ? .55 : .62, .55), at);
  t = { cv, Tx, Ty }; if (TILES.size > 400) TILES.clear(); TILES.set(key, t); return t;
}
function laid(g, path, t, x0, y0) { const P = g.createPattern(t.cv, 'repeat'); P.setTransform(new DOMMatrix([t.Tx / t.cv.width, 0, 0, t.Ty / t.cv.height, x0, y0])); g.save(); g.fillStyle = P; path(); g.fill(); g.restore(); }
function printOn(g, path, pat, c2, x0, y0, x1, y1, s, base) {
  if (!pat || pat === 'flag') return; pat = PAT[pat] || pat; const C = c2 || (pat === 'leopard' ? '#3a2416' : pat === 'tartan' ? '#1f2e52' : '#ffffff'), B = base || '#888888';
  const t = tileOf(pat, PRINTS, C, B, s); if (t) laid(g, path, t, x0, y0);
}
// WARDROBE: the hand of the cloth itself, over its colour and print: lace, broderie anglaise (eyelet), embroidery, cable
// knit, ribbing, crochet, boucle, linen's slubs, quilting. Seen small it is a texture; up close, the work.
function textureOn(g, path, tex, c, texC, x0, y0, x1, y1, s) {
  if (!tex || tex === 'sheer') return; const t = tileOf(tex, TEXTURES, c, '', s, texC || ''); if (t) laid(g, path, t, x0, y0);
}
// WARDROBE: a square of cloth (the dressing room's print swatches), drawn with the same prints the figures wear
export function paintSwatch(g, W, H, c, pat, c2, tex) { g.fillStyle = c || '#f2ece2'; g.fillRect(0, 0, W, H); const p = () => { g.beginPath(); g.rect(0, 0, W, H); }; if (pat && pat !== 'plain') printOn(g, p, PAT[pat] || pat, c2, 0, 0, W, H, W * (pat === 'palm' || pat === 'paisley' || pat === 'madras' || pat === 'tartan' ? .5 : .3), c); if (tex) textureOn(g, p, tex, c, null, 0, 0, W, H, W * .3);
  const L = g.createLinearGradient(0, 0, W, H); L.addColorStop(0, 'rgba(255,255,255,.22)'); L.addColorStop(1, 'rgba(0,0,0,.1)'); g.fillStyle = L; g.fillRect(0, 0, W, H); }
// everything on the face of a piece of cloth: its print, its texture, sequins
function surface(g, path, L, x0, y0, x1, y1, s, n = 40) {
  if (L.pat) printOn(g, path, L.pat, L.patC, x0, y0, x1, y1, s * (L.pat === 'palm' || L.pat === 'paisley' ? 1.5 : L.pat === 'leopard' ? 1.2 : L.pat === 'madras' || L.pat === 'tartan' ? 1.6 : 1), L.c);
  if (L.texture) textureOn(g, path, L.texture, L.c, L.texC, x0, y0, x1, y1, s);
  if (L.sequins) sparkle(g, path, x0, y0, x1, y1, n);
}
const mix = (a, b, t) => { const A = hexToRgb(a), Bb = hexToRgb(b); return '#' + A.map((v, i) => Math.round(v + (Bb[i] - v) * t).toString(16).padStart(2, '0')).join(''); };

// ---- drawing helpers ----
const rgb = (h, f = 1, a = 1) => { const [r, g, b] = hexToRgb(h || '#888888'); return `rgba(${clamp(r * f, 0, 255) | 0},${clamp(g * f, 0, 255) | 0},${clamp(b * f, 0, 255) | 0},${a})`; };
const lum = h => { const [r, g, b] = hexToRgb(h || '#888888'); return (.299 * r + .587 * g + .114 * b) / 255; };
// fill a path with cloth: lit from the upper left, rounder at the edges, a soft coloured outline
function cloth(g, path, c, x0, x1, opts = {}) {
  const dark = lum(c) < .25, lift = dark ? 1.5 : 1.08, low = dark ? .85 : .8;
  const G = g.createLinearGradient(x0, 0, x1, 0); G.addColorStop(0, rgb(c, low)); G.addColorStop(.35, rgb(c, lift)); G.addColorStop(.6, rgb(c, 1)); G.addColorStop(1, rgb(c, low * .96));
  g.fillStyle = G; path(); g.fill();
  if (opts.sheen) { const sa = dark ? .13 : .28, S = g.createLinearGradient(x0, 0, x1, 0); S.addColorStop(.25, 'rgba(255,255,255,0)'); S.addColorStop(.4, `rgba(255,255,255,${sa})`); S.addColorStop(.55, 'rgba(255,255,255,0)'); S.addColorStop(.78, 'rgba(255,255,255,0)'); S.addColorStop(.86, `rgba(255,255,255,${sa * .4})`); S.addColorStop(.92, 'rgba(255,255,255,0)'); g.fillStyle = S; path(); g.fill(); } // silk: a soft light, and a second fainter one where the cloth turns away
  if (opts.outline !== false) { g.strokeStyle = rgb(c, dark ? 1.9 : .66, dark ? .45 : .55); g.lineWidth = opts.lw || .5; path(); g.stroke(); }
}
function skinFill(g, path, c, x0, x1) {
  const G = g.createLinearGradient(x0, 0, x1, 0); G.addColorStop(0, rgb(c, .84)); G.addColorStop(.3, rgb(c, 1.03)); G.addColorStop(.38, rgb(c, 1.12)); G.addColorStop(.46, rgb(c, 1.03)); G.addColorStop(1, rgb(c, .8));
  g.fillStyle = G; path(); g.fill(); g.strokeStyle = rgb(c, .7, .45); g.lineWidth = .4; path(); g.stroke();
}
const poly = (g, pts) => () => { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); };
function stripes(g, path, c2, y0, y1, gap) { g.save(); path(); g.clip(); g.fillStyle = rgb(c2, 1, .9); for (let y = y0; y < y1; y += gap) g.fillRect(-1e4, y, 2e4, gap * .42); g.restore(); }
function sparkle(g, path, x0, y0, x1, y1, n) { g.save(); path(); g.clip(); for (let i = 0; i < n; i++) { const x = x0 + ((i * 37.7) % 1 + (Math.sin(i * 12.9) * .5 + .5)) % 1 * (x1 - x0), y = y0 + ((Math.sin(i * 78.2) * .5 + .5)) * (y1 - y0); g.fillStyle = `rgba(255,255,255,${.35 + (i % 3) * .2})`; g.fillRect(x, y, .7, .7); } g.restore(); }

// a smooth outline through [[x, y], ...] (x increasing), monotone between the points (Fritsch-Carlson) -> f(x)
function mono(pts) {
  const n = pts.length, xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), d = [], m = [];
  for (let i = 0; i < n - 1; i++) d[i] = (ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]);
  m[0] = d[0]; m[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) { if (!d[i]) { m[i] = m[i + 1] = 0; continue; } const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b; if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; } }
  return x => { if (x <= xs[0]) return ys[0]; if (x >= xs[n - 1]) return ys[n - 1]; let i = 0; while (x > xs[i + 1]) i++; const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1]; };
}
const sm = (x, a, b) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
// a tube through centre points with a half-width at each (wa on the left of the direction of travel, wb on the right),
// smooth sides and rounded ends: a thigh to a knee to a calf to an ankle, an upper arm to an elbow to a wrist
const tube = (g, P, wa, wb = wa) => () => {
  const n = P.length, N = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; });
  const L = P.map((p, i) => [p[0] + N[i][0] * wa[i], p[1] + N[i][1] * wa[i]]), R = P.map((p, i) => [p[0] - N[i][0] * wb[i], p[1] - N[i][1] * wb[i]]);
  const side = (S, rev) => { const Q = rev ? S.slice().reverse() : S; for (let i = 1; i < Q.length - 1; i++) g.quadraticCurveTo(Q[i][0], Q[i][1], (Q[i][0] + Q[i + 1][0]) / 2, (Q[i][1] + Q[i + 1][1]) / 2); g.lineTo(Q[Q.length - 1][0], Q[Q.length - 1][1]); };
  const ang = (v) => Math.atan2(v[1], v[0]);
  g.beginPath(); g.moveTo(L[0][0], L[0][1]); side(L);
  const e = n - 1; if (wa[e] > .05 && Math.abs(wa[e] - wb[e]) < .5 * Math.max(wa[e], wb[e])) g.arc(P[e][0], P[e][1], (wa[e] + wb[e]) / 2, ang(N[e]), ang(N[e]) + Math.PI, true); else g.lineTo(R[e][0], R[e][1]);
  side(R, true); g.arc(P[0][0], P[0][1], (wa[0] + wb[0]) / 2, ang(N[0]) + Math.PI, ang(N[0]), true); g.closePath();
};
// shading across a limb: lit on the side toward the light (upper left), a shade side, and a soft rim at the shaded edge
// opts.via: a bent limb (hip, knee, ankle): each part is shaded along its own line, or a bent knee leaves the whole leg in one flat shade
function round(g, path, c, a, b, w, opts = {}) {
  const dark = opts.skin ? false : lum(c) < .25, f = opts.dim || 1;
  const across = (a, b) => { let nx = -(b[1] - a[1]), ny = b[0] - a[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; if (nx * -1 + ny * -.55 < 0) { nx = -nx; ny = -ny; } const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; return [mx + nx * w, my + ny * w, mx - nx * w, my - ny * w]; };
  const stops = G => {
  // skin in shade goes warmer, not greyer (a plain darkening reads as grey stockings)
  if (opts.skin) { const [r0, g0, b0] = hexToRgb(c), fg = 1 - (1 - f) * .75, fr = 1 - (1 - f) * .45, fb = fg * .985, S = k => `rgba(${clamp(r0 * k * fr, 0, 255) | 0},${clamp(g0 * k * fg, 0, 255) | 0},${clamp(b0 * k * fb, 0, 255) | 0},1)`;
    G.addColorStop(0, S(.98)); G.addColorStop(.24, S(1.1)); G.addColorStop(.5, S(1.0)); G.addColorStop(.86, S(.81)); G.addColorStop(1, S(.83)); }
  else { G.addColorStop(0, rgb(c, (dark ? 1.25 : 1.0) * f)); G.addColorStop(.26, rgb(c, (dark ? 1.55 : 1.09) * f)); G.addColorStop(.55, rgb(c, 1 * f)); G.addColorStop(.88, rgb(c, (dark ? .85 : .78) * f)); G.addColorStop(1, rgb(c, (dark ? 1.1 : .86) * f)); }
  return G; };
  // the region of one part of the limb: from p (stretched back past it) to q, wide
  const part = (p, q, back) => { const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, R = w * 4, bx = p[0] - ux * back, by = p[1] - uy * back; g.beginPath(); g.moveTo(bx - uy * R, by + ux * R); g.lineTo(bx + uy * R, by - ux * R); g.lineTo(q[0] + ux * R + uy * R, q[1] + uy * R - ux * R); g.lineTo(q[0] + ux * R - uy * R, q[1] + uy * R + ux * R); g.closePath(); };
  const bent = opts.via && Math.abs((opts.via[0] - a[0]) * (b[1] - a[1]) - (opts.via[1] - a[1]) * (b[0] - a[0])) / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1) > w * .2;
  const fillAlong = make => { if (!bent) { g.fillStyle = make(...across(a, b)); path(); g.fill(); return; }
    g.fillStyle = make(...across(a, opts.via)); path(); g.fill(); g.save(); path(); g.clip(); g.fillStyle = make(...across(opts.via, b)); part(opts.via, b, w * .15); g.fill(); g.restore(); };
  fillAlong((x0, y0, x1, y1) => stops(g.createLinearGradient(x0, y0, x1, y1)));
  if (opts.sheen) fillAlong((x0, y0, x1, y1) => { const S = g.createLinearGradient(x0, y0, x1, y1); S.addColorStop(.12, 'rgba(255,255,255,0)'); S.addColorStop(.28, `rgba(255,255,255,${dark ? .14 : .3})`); S.addColorStop(.45, 'rgba(255,255,255,0)'); return S; });
  if (opts.outline !== false) { g.strokeStyle = opts.skin ? rgb(c, .66 * f, .5) : rgb(c, dark ? 1.9 : .62, dark ? .4 : .5); g.lineWidth = opts.lw || .4; path(); g.stroke(); }
}

// ---- the body ----
// Proportions in u (a hundredth of the standing height; half-widths unless named), measured down from the neck: about seven
// and a half heads tall (the painted heads are a little large), long in the leg but not a stick: thigh to knee to calf to a
// slim ankle, upper arm to elbow to forearm to a slender hand. Her shoulders and hips are near the same width over a small
// waist; he is broader in the shoulder and chest, straighter at the waist, narrower in the hip.
// pf: the body in profile, [y, front, back] from its centre line.
const BODY = {
  f: { neck: 2.1, sh: 7.9, bust: 6.7, ub: 5.85, wa: 4.9, hi: 7.6, spread: 3.45, feet: .42, thigh: 4.45, knee: 2.18, calf: 2.6, ankle: 1.02,
    up: 2.0, el: 1.35, fore: 1.6, wr: .88, hand: 1.45, handL: 7.4, Lu: 13.9, Lf: 11.8, foot: 8.6, ah: 2.6, abd: .09, bob: .8, sway: .9, tilt: .045, A: 11.5, lift: 4.4, swing: .3,
    pf: [[-1, 1.9, -2.3], [1.2, 2.3, -3.1], [3, 2.9, -3.7], [6, 4.5, -3.6], [8.5, 5.5, -3.4], [11, 4.0, -3.0], [16.5, 2.9, -2.5], [20.5, 3.2, -3.7], [24, 3.4, -4.5], [27.5, 3.1, -4.0], [30.5, 2.2, -2.4]] },
  m: { neck: 2.8, sh: 9.7, bust: 8.3, ub: 7.9, wa: 6.8, hi: 7.2, spread: 3.85, feet: .78, thigh: 4.7, knee: 2.6, calf: 2.95, ankle: 1.38,
    up: 2.55, el: 1.75, fore: 2.05, wr: 1.18, hand: 1.75, handL: 8.3, Lu: 14.3, Lf: 12.2, foot: 9.8, ah: 3, abd: .1, bob: .9, sway: .45, tilt: .02, A: 12.5, lift: 4.6, swing: .32,
    pf: [[-1, 2.6, -2.8], [1.2, 3.0, -3.6], [3, 3.6, -4.4], [6, 4.8, -4.5], [8.5, 5.0, -4.4], [11, 4.8, -4.0], [16.5, 4.0, -3.4], [20.5, 3.9, -3.9], [24, 3.8, -4.4], [27.5, 3.5, -4.1], [30.5, 2.6, -2.8]] },
};
const BUILD = { petite: [.95, .96], slight: [.94, .95], lean: [.95, .96], tall: [.98, .99], broad: [1.07, 1.05] }; // [widths, limbs]
const rigs = new Map();
function bodyOf(sex, build) {
  const key = sex + (build || ''); let b = rigs.get(key); if (b) return b; const m = sex === 'm', B = BODY[m ? 'm' : 'f'], [kw, kl] = BUILD[build] || [1, 1];
  b = { ...B }; for (const k of ['neck', 'sh', 'bust', 'ub', 'wa', 'hi', 'spread']) b[k] = B[k] * kw; for (const k of ['thigh', 'knee', 'calf', 'ankle', 'up', 'el', 'fore', 'wr', 'hand']) b[k] = B[k] * kl;
  b.fw = mono(m ? [[-1, b.neck], [.8, b.neck + .2], [1.7, b.neck + 2.2], [2.5, b.sh - 1.1], [3.3, b.sh - .15], [4.4, b.sh], [6.2, b.sh - .3], [8.5, b.bust], [11, b.ub], [16.5, b.wa], [21, b.wa + .35], [25, b.hi], [28, b.hi - .45], [30.5, b.hi - 1.6]]
    : [[-1, b.neck], [.8, b.neck + .12], [1.7, b.neck + 1.5], [2.4, b.sh - 1.3], [3.1, b.sh - .2], [4.1, b.sh], [5.7, b.sh - .5], [7.6, b.bust], [9.3, b.bust - .1], [11, b.ub], [14, b.wa + .35], [16.5, b.wa], [19.5, (b.wa + b.hi) / 2 + .55], [23, b.hi - .1], [25.2, b.hi], [27.6, b.hi - .5], [30.5, b.hi - 1.8]]);
  b.pfr = mono(B.pf.map(p => [p[0], p[1] * kw])); b.pbk = mono(B.pf.map(p => [p[0], p[2] * kw]));
  rigs.set(key, b); return b;
}
// the walk: the vertical drop of the body round the stride (lowest with both feet down, highest over the standing leg)
export const gaitBob = (ph, sex) => BODY[sex === 'm' ? 'm' : 'f'].bob * (.5 + .5 * Math.cos(2 * (ph - .1 * Math.PI)));

// ---- a whole figure below the neck, for one sprite frame ----
// geo: { cx, ny (neck y), feet (y), u (height/100), dir: front|side|back, sex, build, phase (radians round a stride, walking),
//   step (-1|0|1: a frozen stride, for dancing), bob (how far ny was lowered for this point of the stride), sit (a painted
//   seated frame), seat (seated on a chair: the floor at geo.floor), hold (one hand up, holding something), out (filled
//   with where the hands are) }
export function drawBody(g, spec, geo, skin) {
  const { ny, feet, u, dir, sex } = geo, side = dir === 'side', back = dir === 'back', m = sex === 'm', B = bodyOf(sex, geo.build);
  const seated = !!(geo.sit || geo.seat), hold = !!geo.hold, floor = geo.floor ?? feet;
  const ph = seated ? null : geo.phase != null ? geo.phase : geo.step ? (geo.step > 0 ? 0 : Math.PI) : null, amp = geo.phase != null ? 1 : .55, gait = ph != null;
  const Y = k => ny + k * u, ny0 = ny - (geo.bob || 0), D = .32, DL = .22;
  const lower = spec.lower || {}, top = spec.top, outer = spec.outer, sh = spec.shoes || { t: 'barefoot' }, st = SHOE[sh.t] || sh.t;
  const legC = lower.kind === 'trousers' ? lower.c : null, cx = geo.cx;
  const shY = Y(1.6), bustY = Y(8), waistY = Y(16.5), hipY = Y(25), crotchY = Y(30.5);
  // the hips over the standing leg, the shoulders a touch the other way, the swinging side of the pelvis a little lower
  const sw0 = gait ? Math.sin(ph - .1 * Math.PI) : 0, swayX = gait && !side ? -B.sway * amp * sw0 * u : 0, shX = -swayX * .3;
  const cxAt = y => { const k = (y - ny) / u; return cx + shX * sm(k, 1, 4) * (1 - sm(k, 8, 22)) + swayX * sm(k, 8, 22); };
  const c0 = cx + (side ? .5 * u : 0);
  const P = (lat, y, z) => side ? [c0 + z, y + lat * DL] : back ? [cx + lat, y - z * D] : [cx + lat, y + z * D];
  // the body's outline at a height: [left, right] (in profile: [back, front])
  const edges = (y, gk0 = 1) => { const k = (y - ny) / u, gk = typeof gk0 === 'function' ? gk0(k) : gk0; if (side) return [c0 + B.pbk(k) * u * gk, c0 + B.pfr(k) * u * gk];
    const w = B.fw(k) * u * gk, c = cxAt(y), e = Math.max(-1, Math.min(1, swayX / (B.sway * u || 1))), h = sm(k, 15, 24);
    return [c - w - Math.max(0, -e) * .55 * u * h + Math.max(0, e) * .2 * u * h, c + w + Math.max(0, e) * .55 * u * h - Math.max(0, -e) * .2 * u * h]; };
  // a piece of the body between two heights (pad: cloth standing off the skin; gk: wider or narrower, a number or by height)
  const torso = (top0, bottom0, pad = 0, gk = 1, dip = 0) => () => { const L = [], R = []; for (let y = top0; ; y += .75 * u) { const yy = Math.min(y, bottom0), [l, r] = edges(yy, gk); L.push([l - pad, yy]); R.push([r + pad, yy]); if (yy >= bottom0) break; }
    g.beginPath(); g.moveTo(L[0][0], L[0][1]); if (dip) g.quadraticCurveTo((L[0][0] + R[0][0]) / 2 + (side ? (R[0][0] - L[0][0]) * .3 : 0), top0 + dip, R[0][0], R[0][1]); else g.lineTo(R[0][0], R[0][1]);
    for (const p of R) g.lineTo(p[0], p[1]); for (let i = L.length - 1; i >= 0; i--) g.lineTo(L[i][0], L[i][1]); g.closePath(); };
  const [bx0, bx1] = side ? [c0 - 4.6 * u, c0 + 5.6 * u] : [cx - B.sh * u, cx + B.sh * u];

  // ---- the legs and feet ----
  const fl = B.foot * u * (st === 'heels' ? .96 : 1), ah = B.ah * u, solT = ({ sneakers: .85, espadrilles: .75, boat_shoes: .5, loafers: .42, boots: .55, riding_boots: .5, flipflops: .32, sandals: .3, heels: .18, flats: .2 }[st] || 0) * u;
  const hh = st === 'heels' ? 2.5 * u : st === 'boots' || st === 'riding_boots' ? .6 * u : st === 'loafers' || st === 'boat_shoes' ? .3 * u : 0;
  const gY = floor - solT, heelL = [-1.5 * u, 0], ballL = [fl * .62, 0], p0 = hh ? Math.asin(clamp(hh / (fl * .62 + 1.5 * u), 0, .9)) : 0;
  const rot = (p, c, a) => { const dz = p[0] - c[0], dy = p[1] - c[1], co = Math.cos(a), si = Math.sin(a); return [c[0] + dz * co - dy * si, c[1] + dy * co + dz * si]; };
  const ankL = [0, -ah]; // the ankle seen from the ball of the foot, flat: [z forward, y down]
  const planted = (zb, p) => { // the ball of the foot on the ground at zb, the foot pitched p (heel up +, toe up -): where's the ankle
    const ball = [zb, gY]; if (p >= p0) { const a = rot([ball[0] - fl * .62, gY - ah], ball, p); return { a, p }; }
    const hc = rot([zb - fl * .62 - 1.5 * u, gY], ball, p0); hc[1] += hh; const a0 = rot([zb - fl * .62, gY - ah], ball, p0); return { a: rot(a0, hc, p - p0), p }; };
  const legT = i => gait ? (((ph / (2 * Math.PI) + i * .5) % 1) + 1) % 1 : 0; // leg 0 is on the screen's left (in profile, the far one)
  const A = B.A * amp * u, zOff = fl * .3;
  const stance = t => { const zb = A - 2 * A * t / .6 + zOff, p = p0 + (t < .1 ? -.24 * (1 - t / .1) ** 1.2 : t > .36 ? .62 * ((t - .36) / .24) ** 1.4 : 0); return planted(zb, p); };
  const footPose = i => {
    if (!gait) return planted(zOff - fl * .3 + (seated ? 0 : 0), p0);
    const t = legT(i); if (t < .6) return stance(t);
    const s2 = (t - .6) / .4, a = stance(.6), b = stance(0), e = .5 - .5 * Math.cos(Math.PI * s2);
    return { a: [lerp(a.a[0], b.a[0], e), lerp(a.a[1], b.a[1], s2) - B.lift * (side ? 1 : 1.3) * amp * u * Math.sin(Math.PI * s2 ** .8)], p: lerp(a.p, b.p, s2) + .22 * Math.sin(Math.PI * s2), swing: Math.sin(Math.PI * s2) };
  };
  const hipJY = Y(25.5), hipJY0 = ny0 + 25.5 * u;
  const footLat = s => s * B.spread * B.feet * u, hipLat = s => s * B.spread * u;
  const stand0 = planted(0, p0), legLen = Math.hypot(hipLat(1) - footLat(1), stand0.a[1] - hipJY0), Lt = legLen * .525, Ls = legLen * .475;
  const legs = [0, 1].map(i => {
    const s = i ? 1 : -1, t = legT(i), fp = footPose(i);
    const hipZ = gait ? .9 * u * amp * Math.cos(2 * Math.PI * (t - .08)) : 0, hipY = hipJY + (gait ? s * B.tilt * sw0 * B.spread * u * 2 : 0);
    const H3 = [hipLat(s) + swayX, hipY, side ? hipZ - .3 * u : hipZ], A3 = [footLat(s), fp.a[1], fp.a[0]];
    // the knee: two bones, bending forward
    const dx = A3[0] - H3[0], dy = A3[1] - H3[1], dz = A3[2] - H3[2], L = Math.hypot(dx, dy, dz); let K3;
    if (L >= Lt + Ls - .01) K3 = [H3[0] + dx * Lt / L, H3[1] + dy * Lt / L, H3[2] + dz * Lt / L];
    else { const a = (Lt * Lt - Ls * Ls + L * L) / (2 * L), h = Math.sqrt(Math.max(0, Lt * Lt - a * a)), ux = dx / L, uy = dy / L, uz = dz / L; let px = -uz * ux, py = -uz * uy, pz = 1 - uz * uz; const pl = Math.hypot(px, py, pz) || 1;
      K3 = [H3[0] + ux * a + px / pl * h, H3[1] + uy * a + py / pl * h, H3[2] + uz * a + pz / pl * h]; }
    const lift = gait ? Math.max(0, gY - ah - fp.a[1]) : 0;
    return { i, s, t, H3, K3, A3, p: fp.p, lift, swing: fp.swing || 0, vel: gait ? (t < .6 ? -.5 : 1.6 * Math.sin(Math.PI * (t - .6) / .4)) : 0 };
  });
  // seated: the floor (geo.floor) is the floor under the hips, which rest on the seat; the thighs lie along it, level, out
  // toward the knees (front on they come toward you: short, the knees nearest), the shins drop to the floor under the knees
  // (front on the feet are in front of the hips, so lower in the picture). A painted seated frame (geo.sit) keeps its old pose.
  const kneeH = 26 * u, thighZ = Lt * .96; // the knee's height over the floor; how far forward of the hip it is
  if (seated && geo.ground) for (const l of legs) { const s = l.s, hy = hipJY + 3 * u; // on the ground (a blanket, the sand): the legs out in front, the knees a little up
    if (side) { l.H3 = [s * 1.2 * u, hy, -1 * u]; l.K3 = [s * 1.2 * u, floor - 8 * u, Lt * .95 + (s > 0 ? 0 : .8 * u)]; const a = planted(Lt * .95 + Ls * .9 + (s > 0 ? 0 : 1.4 * u), p0 - .5).a; l.A3 = [s * 1.2 * u, a[1], a[0]]; }
    else { const zk = 8 * u / D, kx = s * (m ? 4.4 : 3.6) * u, ax = s * (m ? 5 : 4.2) * u, fz = zk + 6.5 * u / D; l.H3 = [hipLat(s) * .95, hy, 0]; l.K3 = [kx, floor - 6 * u, zk]; const a = planted(0, p0 - .5).a; l.A3 = [ax, a[1], fz]; } }
  else if (seated && geo.seat) for (const l of legs) { const s = l.s, hy = hipJY + 3 * u;
    if (side) { l.H3 = [s * 1.2 * u, hy, -1 * u]; l.K3 = [s * 1.2 * u, Math.min(floor - kneeH, hy + 1.2 * u), thighZ + (s > 0 ? 0 : .8 * u)]; const a = planted(l.K3[2] + .8 * u + zOff - fl * .3, p0).a; l.A3 = [s * 1.2 * u, a[1], a[0]]; }
    else { // (the lap drawn a little deeper than the camera would see it, 13u, so it reads as a lap and the knees as nearest)
      const zk = 10 * u / D, kx = s * (m ? 3.5 : 2.4) * u, ax = s * (m ? 3.3 : 2.0) * u, fz = zk + 1 * u; l.H3 = [hipLat(s) * .92, hy, 0]; l.K3 = [kx, hy + .8 * u, zk]; const a = planted(0, p0).a; l.A3 = [ax, a[1], fz]; } }
  else if (seated) for (const l of legs) { const s = l.s, hy = hipJY + 3 * u;
    if (side) { l.H3 = [s * 1.2 * u, hy, -1 * u]; l.K3 = [s * 1.2 * u, floor - 28 * u, 21 * u + (s > 0 ? 0 : .8 * u)]; const a = planted(l.K3[2] + 1.6 * u + zOff - fl * .3 + 1 * u, p0).a; l.A3 = [s * 1.2 * u, a[1], a[0]]; }
    else { const kx = s * (m ? 3.9 : 2.1) * u, ax = s * (m ? 4.1 : 1.8) * u; l.H3 = [hipLat(s), hy, 0]; l.K3 = [kx, floor - 29.5 * u, 0]; const a = planted(0, p0).a; l.A3 = [ax, a[1], 0]; } }
  const proj = l => ({ H: P(...l.H3), K: P(...l.K3), A: P(...l.A3) });
  for (const l of legs) Object.assign(l, proj(l));
  const out = geo.out || {}; out.hands = [];
  const tr = lower.kind === 'trousers' ? lower : null, wide = tr && tr.wide, tight = tr && tr.tight;
  const legW = (l, bare) => { const T = B.thigh * u, K = B.knee * u, C = B.calf * u, An = B.ankle * u;
    if (!tr || bare) return { P: [l.H, lerp2(l.H, l.K, .45), l.K, lerp2(l.K, l.A, .3), l.A], back: [T, T * .84, K * .96, C * (side ? 1.12 : 1.02), An], front: [T, T * .9, K, C * (side ? .86 : 1), An] };
    const k = tight ? 1.04 : 1, hemW = tight ? An * 1.15 : wide ? K * 2.1 : K * 1.4, kneeW = tight ? K * 1.05 : wide ? K * 1.75 : K * 1.4;
    const ext = tr.crop ? lerp2(l.K, l.A, .7) : lerp2(l.A, [l.A[0] + (l.A[0] - l.K[0]) * .06 - (side && wide ? l.vel * .7 * u : 0), l.A[1] + (l.A[1] - l.K[1]) * .06], 1);
    const fw = wide && !side ? 1 + .12 * Math.max(0, l.vel) : 1;
    return { P: [l.H, lerp2(l.H, l.K, .45), l.K, lerp2(l.K, ext, .5), ext], back: [T * 1.07 * k, T * .95 * k, kneeW, (kneeW + hemW) / 2, hemW * fw], front: [T * 1.07 * k, T * .95 * k, kneeW, (kneeW + hemW) / 2, hemW * fw] };
  };
  // the far side (in profile) a little in shadow
  const dim = l => side && l.s < 0 ? .8 : 1;
  const drawLeg = l => {
    const w = legW(l), wa = side ? w.back : l.s < 0 ? w.back : w.front, wb = side ? w.front : l.s < 0 ? w.front : w.back;
    const path = tube(g, w.P, wa, wb);
    footDraw(l, false);
    if (tr && tr.crop) { const w2 = legW(l, true); round(g, tube(g, w2.P, side ? w2.back : l.s < 0 ? w2.back : w2.front, side ? w2.front : l.s < 0 ? w2.front : w2.back), skin, l.H, l.A, B.thigh * u, { skin: true, dim: dim(l), via: l.K }); }
    if (tr) { round(g, path, tr.c, l.H, l.A, B.thigh * u * 1.2, { dim: dim(l), lw: .45, via: l.K, sheen: tr.sheen }); surface(g, path, tr, Math.min(l.H[0], l.A[0]) - 8 * u, l.H[1] - 6 * u, Math.max(l.H[0], l.A[0]) + 8 * u, l.A[1] + 3 * u, 1.6 * u, 20);
      const hm = w.P[w.P.length - 1], hw2 = w.back[4] * 1.02; if (tr.cuff || tr.pyjama) { const nx = l.A[0] - l.K[0], ny2 = l.A[1] - l.K[1], nl = Math.hypot(nx, ny2) || 1, px = -ny2 / nl, py = nx / nl, up2 = 1.1 * u; // a turned-up cuff, or a pyjama's piping
        if (tr.cuff) cloth(g, poly(g, [[hm[0] + px * hw2, hm[1] + py * hw2], [hm[0] - px * hw2, hm[1] - py * hw2], [hm[0] - px * hw2 - nx / nl * up2, hm[1] - py * hw2 - ny2 / nl * up2], [hm[0] + px * hw2 - nx / nl * up2, hm[1] + py * hw2 - ny2 / nl * up2]]), tr.c, hm[0] - hw2, hm[0] + hw2, { lw: .25 });
        else { g.strokeStyle = tr.patC || rgb(tr.c, 1.3); g.lineWidth = .3 * u; g.beginPath(); g.moveTo(hm[0] + px * hw2 - nx / nl * .5 * u, hm[1] + py * hw2 - ny2 / nl * .5 * u); g.lineTo(hm[0] - px * hw2 - nx / nl * .5 * u, hm[1] - py * hw2 - ny2 / nl * .5 * u); g.stroke(); } }
      // a crease down the front of the leg
      g.strokeStyle = rgb(tr.c, .8, .35); g.lineWidth = .25 * u; g.beginPath(); const c1 = lerp2(l.H, l.K, .3), c2 = w.P[w.P.length - 1]; g.moveTo(c1[0] + (side ? 1 : 0) * u, c1[1]); g.quadraticCurveTo(l.K[0] + (side ? 1.2 : 0) * u, l.K[1], c2[0] + (side ? 1.2 : 0) * u, c2[1]); g.stroke(); }
    else { round(g, path, skin, l.H, l.A, B.thigh * u, { skin: true, dim: dim(l), via: l.K });
      // the knee catches the light, softly
      const KG = g.createRadialGradient(l.K[0] - .5 * u, l.K[1] - .4 * u, .1 * u, l.K[0] - .5 * u, l.K[1] - .4 * u, B.knee * u * 1.1); KG.addColorStop(0, rgb(skin, 1.14 * dim(l), .32)); KG.addColorStop(1, rgb(skin, 1.14, 0)); g.fillStyle = KG; g.beginPath(); g.arc(l.K[0] - .5 * u, l.K[1] - .4 * u, B.knee * u * 1.1, 0, 7); g.fill(); }
    // from the front or behind, the knee coming through bends toward (or away from) us: a soft fold of shadow across it
    const th = [l.K3[0] - l.H3[0], l.K3[1] - l.H3[1], l.K3[2] - l.H3[2]], sn = [l.A3[0] - l.K3[0], l.A3[1] - l.K3[1], l.A3[2] - l.K3[2]];
    const fx = Math.acos(clamp((th[0] * sn[0] + th[1] * sn[1] + th[2] * sn[2]) / ((Math.hypot(...th) * Math.hypot(...sn)) || 1), -1, 1));
    if (fx > .25 && !seated && !side) { const a = Math.min(1, (fx - .25) / .6), kw = (tr ? B.knee * (wide ? 1.7 : 1.35) : B.knee) * u, y0 = l.K[1] + (back ? -.4 : .5) * u;
      if (tr) { g.strokeStyle = rgb(tr.c, lum(tr.c) < .25 ? 1.8 : .62, .55 * a); g.lineWidth = .45 * u; g.beginPath(); g.moveTo(l.K[0] - kw * .9, y0 - .2 * u); g.quadraticCurveTo(l.K[0], y0 + (back ? -.7 : .9) * u, l.K[0] + kw * .9, y0 - .2 * u); g.stroke();
        if (!back) { g.fillStyle = rgb(tr.c, lum(tr.c) < .25 ? 1.6 : 1.12, .45 * a); g.beginPath(); g.ellipse(l.K[0] - .3 * u, l.K[1] - .9 * u, kw * .6, .8 * u, 0, 0, 7); g.fill(); } }
      else { g.fillStyle = `rgba(120,60,50,${.1 * a})`; g.beginPath(); g.ellipse(l.K[0], y0 + .5 * u, kw * .85, 1.1 * u, 0, 0, 7); g.fill(); } }
    if (seated && !side) { // seated, from the front: the thighs come toward us (their tops in the light), the shins drop into the shade under the knees
      g.save(); path(); g.clip(); const SG = g.createLinearGradient(0, l.K[1], 0, l.A[1]); SG.addColorStop(0, 'rgba(66,30,30,.44)'); SG.addColorStop(.3, 'rgba(66,30,30,.34)'); SG.addColorStop(1, 'rgba(66,30,30,.16)'); /* LIVES: deeper under the lap */ g.fillStyle = SG; g.fillRect(l.K[0] - 6 * u, l.K[1], 12 * u, l.A[1] - l.K[1]);
      const TG = g.createLinearGradient(0, l.H[1], 0, l.K[1]); TG.addColorStop(0, 'rgba(255,248,240,0)'); TG.addColorStop(.5, 'rgba(255,248,240,.26)'); TG.addColorStop(1, 'rgba(255,248,240,.4)'); g.fillStyle = TG; g.fillRect(l.K[0] - 7 * u, l.H[1], 14 * u, l.K[1] - l.H[1]); g.restore();
      const kc = g.createRadialGradient(l.K[0] - .4 * u, l.K[1] - .5 * u, .2 * u, l.K[0], l.K[1], B.knee * u * 1.5); kc.addColorStop(0, 'rgba(255,250,240,.32)'); kc.addColorStop(1, 'rgba(255,250,240,0)'); g.fillStyle = kc; g.beginPath(); g.arc(l.K[0], l.K[1], B.knee * u * 1.5, 0, 7); g.fill();
      g.strokeStyle = tr ? rgb(tr.c, lum(tr.c) < .25 ? 1.8 : .6, .5) : 'rgba(110,60,50,.25)'; g.lineWidth = .35 * u; g.beginPath(); g.moveTo(l.K[0] - B.knee * u * (tr ? 1.3 : .95), l.K[1] + .9 * u); g.quadraticCurveTo(l.K[0], l.K[1] + 2 * u, l.K[0] + B.knee * u * (tr ? 1.3 : .95), l.K[1] + .9 * u); g.stroke(); }
    if (!tr && (st === 'boots' || st === 'riding_boots')) { const top = lerp2(l.A, l.K, st === 'riding_boots' ? .88 : .55), bp = tube(g, [l.A, lerp2(l.A, top, .5), top], [B.ankle * u * 1.35, B.calf * u * 1.12, B.calf * u * 1.12]); round(g, bp, sh.c, l.A, top, B.calf * u * 1.2, { dim: dim(l), sheen: true }); }
    footDraw(l, true);
    // shorts and trunks: a short leg of cloth round the top of the thigh
    if (lower.kind === 'shorts' || lower.kind === 'trunks') { const f = lower.kind === 'trunks' ? (lower.long ? .46 : .26) : lower.long ? .66 : lower.brief ? .2 : .36, e = lerp2(l.H, l.K, f), bp = tube(g, [l.H, lerp2(l.H, e, .5), e], [B.thigh * u * 1.12, B.thigh * u * 1.12, B.thigh * u * 1.02]);
      round(g, bp, lower.c, l.H, e, B.thigh * u * 1.2, { dim: dim(l) }); printOn(g, bp, lower.pat, lower.patC, e[0] - 8 * u, l.H[1] - 5 * u, e[0] + 8 * u, e[1] + 3 * u, 1.6 * u, lower.c);
      if (lower.cuff) { const ew = B.thigh * u * 1.08, cb = tube(g, [lerp2(l.H, e, .86), e], [ew, ew]); round(g, cb, lower.c, l.H, e, ew * 1.1, { dim: dim(l) * 1.06 }); }
      if (lower.frayed) { g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = .3 * u; g.beginPath(); for (let x = -1; x <= 1; x += .25) { g.moveTo(e[0] + x * B.thigh * u, e[1]); g.lineTo(e[0] + x * B.thigh * u + .2 * u, e[1] + .7 * u); } g.stroke(); } }
  };
  // a foot, and its shoe: the shape follows the stride (the heel striking, the toe pushing off), and each kind of shoe its own
  const footDraw = (l, over) => {
    const a2 = l.A, p = l.p, s = l.s, lat = l.A3[0], z0 = l.A3[2], y0 = l.A3[1];
    const L = (zf, yf) => { const r = rot([zf, yf], [0, 0], p); return P(lat, y0 + r[1], z0 + r[0]); }; // foot-local (z forward, y down from the ankle) to the picture
    const bare = st === 'barefoot', skinFoot = bare || st === 'sandals' || st === 'flipflops' || st === 'heels' || st === 'flats', covered = !skinFoot;
    const sc = sh.c || '#3a2a24', soleC = st === 'sneakers' ? '#f4f1ea' : st === 'espadrilles' ? '#d8c08a' : st === 'boat_shoes' ? '#efe6d6' : st === 'flipflops' ? sc : rgb(sc, .55);
    const fw = (m ? 2.05 : 1.7) * u * (covered ? 1.1 : 1), d = dim(l);
    if (!over) { // under the leg: the shadow on the ground
      if (l.lift < 1.2 * u && !seated) { const gp = P(lat, floor, z0 + fl * .25), a = .13 * (1 - l.lift / (1.2 * u)), rx = side ? fl * .7 : 3.2 * u; g.fillStyle = `rgba(40,24,36,${a})`; g.beginPath(); g.ellipse(gp[0], gp[1], rx, 1.1 * u, 0, 0, 7); g.ellipse(gp[0], gp[1], rx * .6, .6 * u, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(gp[0], gp[1], rx * .6, .6 * u, 0, 0, 7); g.fill(); }
      return; }
    const toeY = ah - (st === 'heels' ? .35 : .45) * u;
    if (side) {
      const pts = [[-.9 * u, -.6 * u], [-1.6 * u, ah * .45], [-1.45 * u, ah], [fl * .3, ah - .18 * u], [fl * .62, ah], [fl * (st === 'heels' ? 1 : .94), toeY], [fl * .88, ah - (covered ? 1.25 : 1.0) * u], [fl * .45, ah - (covered ? 2.2 : 1.95) * u], [1.1 * u, .15 * u]].map(q => L(q[0], q[1]));
      const fp = () => { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let k = 1; k < pts.length; k++) { const q = pts[k], r = pts[(k + 1) % pts.length]; g.quadraticCurveTo(q[0], q[1], (q[0] + r[0]) / 2, (q[1] + r[1]) / 2); } g.closePath(); };
      const ax = L(0, 0), bx = L(fl, ah);
      if (skinFoot) round(g, fp, skin, ax, bx, 2 * u, { skin: true, dim: d });
      // the sole, under the whole foot
      if (!bare) { const s1 = L(-1.5 * u, ah), s2 = L(fl * .3, ah - .1 * u), s3 = L(fl * .62, ah), s4 = L(fl * (st === 'heels' ? 1 : .95), toeY + .1 * u), dn = solT;
        g.fillStyle = soleC; g.beginPath(); g.moveTo(s1[0], s1[1] - .3 * u); g.quadraticCurveTo(s2[0], s2[1], s3[0], s3[1] - .2 * u); g.lineTo(s4[0], s4[1] - .2 * u); g.lineTo(s4[0] + .3 * u, s4[1] + dn * .7); g.lineTo(s3[0], s3[1] + dn); g.quadraticCurveTo(s2[0], s2[1] + dn, s1[0], s1[1] + dn); g.closePath(); g.fill(); }
      if (covered) { // loafers, boat shoes, plimsolls, boots, espadrilles: the upper over the whole foot
        round(g, fp, sc, ax, bx, 2 * u, { dim: d, sheen: st === 'loafers' || st === 'boots' || st === 'riding_boots' });
        if (st === 'sneakers' || st === 'boat_shoes') { g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = .3 * u; g.beginPath(); const q1 = L(fl * .38, ah - 1.9 * u), q2 = L(fl * .62, ah - 1.4 * u); g.moveTo(q1[0], q1[1]); g.lineTo(q2[0], q2[1]); g.stroke(); }
        if (st === 'loafers') { g.strokeStyle = rgb(sc, .6); g.lineWidth = .22 * u; g.beginPath(); const q1 = L(fl * .5, ah - 1.75 * u), q2 = L(fl * .78, ah - 1.3 * u); g.moveTo(q1[0], q1[1]); g.lineTo(q2[0], q2[1]); g.stroke(); }
      } else if (st === 'heels' || st === 'flats') { // a pump: the toe box and the heel cup, the instep bare
        g.save(); fp(); g.clip(); const cut = L(fl * (st === 'heels' ? .5 : .55), 0), cut2 = L(fl * .2, ah * 1.3), hb = L(-.4 * u, -.2 * u);
        g.fillStyle = rgb(sc, d); g.beginPath(); g.moveTo(cut[0], cut[1] - 3 * u); g.lineTo(cut2[0] + 6 * u, cut2[1] + 3 * u); g.lineTo(cut2[0] + 20 * u, cut2[1]); g.lineTo(cut[0] + 20 * u, cut[1] - 3 * u); g.fill();
        g.beginPath(); g.moveTo(hb[0], hb[1] + .8 * u); g.lineTo(hb[0] - 4 * u, hb[1] + .8 * u); g.lineTo(hb[0] - 4 * u, hb[1] + 6 * u); g.lineTo(hb[0] + .5 * u, hb[1] + 6 * u); g.fill();
        g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(cut[0], cut[1] - 3 * u, 20 * u, .7 * u); g.restore(); }
      else if (st === 'sandals' || st === 'flipflops') { g.strokeStyle = rgb(sc, st === 'flipflops' ? 1 : .85 * d); g.lineWidth = .4 * u; g.beginPath(); const q1 = L(fl * .55, ah - 1.6 * u), q2 = L(fl * .72, ah - .2 * u); g.moveTo(q1[0], q1[1]); g.lineTo(q2[0], q2[1]); if (st === 'sandals') { const q3 = L(-.9 * u, .2 * u), q4 = L(1 * u, .5 * u); g.moveTo(q3[0], q3[1]); g.lineTo(q4[0], q4[1]); } g.stroke(); }
      if (st === 'heels') { const h0 = L(-1.3 * u, ah - .1 * u), h1 = L(-.7 * u, ah + .1 * u), gp = [h0[0] + .5 * u, Math.max(h0[1], floor - .05 * u)]; g.fillStyle = rgb(sc, .8 * d); g.beginPath(); g.moveTo(h0[0], h0[1]); g.lineTo(h1[0], h1[1]); g.lineTo(gp[0] + .15 * u, floor); g.lineTo(gp[0] - .3 * u, floor); g.closePath(); g.fill(); }
      if (hh && st !== 'heels') { const h0 = L(-1.5 * u, ah), h1 = L(.4 * u, ah); g.fillStyle = rgb(soleC, .8); g.beginPath(); g.moveTo(h0[0], h0[1]); g.lineTo(h1[0], h1[1]); g.lineTo(h1[0], h1[1] + hh + solT); g.lineTo(h0[0], h0[1] + hh + solT); g.fill(); }
      if (st === 'espadrilles') { g.strokeStyle = 'rgba(150,110,60,.5)'; g.lineWidth = .15 * u; g.beginPath(); for (let k = 0; k < 5; k++) { const q = L(-1.2 * u + k * fl * .24, ah + .35 * u); g.moveTo(q[0] - .3 * u, q[1] - .3 * u); g.lineTo(q[0] + .3 * u, q[1] + .3 * u); } g.stroke(); }
      return; }
    // front or back: the foot comes toward you (or goes away), foreshortened
    const A0 = L(.6 * u, back ? .2 * u : ah * .35), T = L(fl * .95, toeY), Hh = L(-1.5 * u, ah * .9), Bl = L(fl * .55, ah), out = s * .6 * u, aw = B.ankle * u * 1.1;
    const tip = back ? Hh : [T[0] + out, T[1]], mid = back ? [lerp(A0[0], Hh[0], .6), lerp(A0[1], Hh[1], .6)] : [Bl[0] + out * .6, Bl[1]];
    const fpath = (grow = 0) => () => { const w0 = aw + grow, w1 = (back ? fw * .78 : fw) + grow; g.beginPath(); g.moveTo(A0[0] - w0, A0[1]); g.quadraticCurveTo(mid[0] - w1 * 1.05, mid[1] - .2 * u, tip[0] - w1 * .9, tip[1] - .4 * u); g.quadraticCurveTo(tip[0], tip[1] + (back ? .7 : 1.0) * u + grow, tip[0] + w1 * .9, tip[1] - .4 * u); g.quadraticCurveTo(mid[0] + w1 * 1.05, mid[1] - .2 * u, A0[0] + w0, A0[1]); g.closePath(); };
    if (back && !bare) { const fo = [T[0] + out, T[1]]; g.fillStyle = rgb(covered ? sc : skin, .8 * d); g.beginPath(); g.ellipse(fo[0], Math.min(fo[1], tip[1] - .3 * u), fw * 1.05, .9 * u, 0, 0, 7); g.fill(); } // the forefoot, peeping past the heel
    if (!bare) { const sp = fpath(.25 * u); g.save(); g.translate(0, solT); g.fillStyle = soleC; sp(); g.fill(); g.restore(); }
    if (skinFoot) round(g, fpath(), skin, [A0[0], A0[1]], tip, fw, { skin: true, dim: d });
    if (covered) round(g, fpath(.15 * u), sc, [A0[0], A0[1]], tip, fw, { dim: d, sheen: st === 'loafers' || st === 'boots' || st === 'riding_boots' });
    else if ((st === 'heels' || st === 'flats') && !back) { g.save(); fpath(.12 * u)(); g.clip(); g.fillStyle = rgb(sc, d); const vy = lerp(A0[1], tip[1], st === 'heels' ? .5 : .56); g.beginPath(); g.moveTo(tip[0] - 4 * u, vy + .5 * u); g.quadraticCurveTo(tip[0], vy - .5 * u, tip[0] + 4 * u, vy + .5 * u); g.lineTo(tip[0] + 4 * u, tip[1] + 3 * u); g.lineTo(tip[0] - 4 * u, tip[1] + 3 * u); g.fill(); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(tip[0] - 3 * u, vy + .1 * u, 2 * u, .4 * u); g.restore(); }
    else if ((st === 'heels' || st === 'flats') && back) { g.save(); fpath(.12 * u)(); g.clip(); g.fillStyle = rgb(sc, d); g.fillRect(tip[0] - 4 * u, lerp(A0[1], tip[1], .45), 8 * u, 6 * u); g.restore(); }
    if (st === 'heels' && back) { g.fillStyle = rgb(sc, .75 * d); g.beginPath(); g.moveTo(tip[0] - .55 * u, tip[1]); g.lineTo(tip[0] + .55 * u, tip[1]); g.lineTo(tip[0] + .18 * u, tip[1] + hh * .95); g.lineTo(tip[0] - .18 * u, tip[1] + hh * .95); g.closePath(); g.fill(); }
    if (st === 'sandals' || st === 'flipflops') { g.strokeStyle = rgb(sc, st === 'flipflops' ? 1 : .85 * d); g.lineWidth = .42 * u; g.beginPath(); const yb = lerp(A0[1], tip[1], .62);
      if (st === 'flipflops') { if (!back) { g.moveTo(tip[0] - fw * .9, yb); g.lineTo(tip[0] + out * .5, tip[1] - .2 * u); g.lineTo(tip[0] + fw * .9, yb); } }
      else { g.moveTo(tip[0] - fw, yb); g.quadraticCurveTo(tip[0], yb - .6 * u, tip[0] + fw, yb); g.moveTo(A0[0] - aw * 1.1, A0[1] + .4 * u); g.quadraticCurveTo(A0[0], A0[1] + 1 * u, A0[0] + aw * 1.1, A0[1] + .4 * u); } g.stroke(); }
    if (st === 'sneakers' && !back) { g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = .22 * u; g.beginPath(); for (let k = 0; k < 3; k++) { const yy = lerp(A0[1], tip[1], .2 + k * .13); g.moveTo(A0[0] - aw * .6, yy); g.lineTo(A0[0] + aw * .6, yy); } g.stroke(); }
    if (bare && !back) { g.strokeStyle = rgb(skin, .72, .45); g.lineWidth = .14 * u; g.beginPath(); for (const k of [-.45, 0, .45]) { g.moveTo(tip[0] + k * fw, tip[1] + .2 * u); g.lineTo(tip[0] + k * fw, tip[1] + .8 * u); } g.stroke(); }
  };

  // ---- the arms ----
  const sleeveO = outer && !outer.vest && outer.kind !== 'cape', sleeveL = sleeveO ? outer : top, sleeveC = sleeveL ? sleeveL.c : null;
  const sleeves = sleeveO ? (outer.kind === 'kimono' ? 'wide' : outer.sleeves || 'long') : top?.sleeves || 'none';
  const holdS = 1; // the hand that holds things: the right one on the screen from the front, the near one in profile
  const arms = [-1, 1].map(s => {
    const lt = legs[s < 0 ? 0 : 1].t; let a, flex, abd = B.abd, inw = 0, wf = .14;
    if (hold && s === holdS && !back) { a = .14; flex = 2.2; abd = .14; inw = -.38; wf = -.35; }
    else if (geo.fold && !back) { a = .24; flex = 1.55; abd = .08; inw = -1.15; wf = .05; } // LIVES: arms folded across the chest (cross, or keeping someone out)
    else if (seated) { a = .3; flex = side ? .4 : 1.05; abd = .05; inw = side ? -.22 : -.5; wf = .25; } // LIVES: from the front the hands come forward onto the lap
    else if (gait) { const c = Math.cos(2 * Math.PI * (lt - .06)); a = -B.swing * (side ? .85 : 1) * amp * c; flex = .22 + (side ? .3 : .62) * amp * Math.max(0, -c) ** 1.2; abd += .04 * c; inw = -.3 * amp * Math.max(0, -c); wf = .14 + .15 * Math.max(0, -c); }
    else { a = .03; flex = .2; }
    const S3 = [s * (B.sh - B.up * (m ? 1.1 : .95)) * u + (side ? 0 : shX), Y(2.8 + B.up * (m ? .9 : .8)) + (gait && !side ? -s * sw0 * .3 * u : 0), side ? 0 : gait ? -.7 * u * amp * Math.cos(2 * Math.PI * (lt - .06)) : 0];
    if (side) S3[0] = s * 1.8 * u;
    const dirv = (al, ab) => [s * Math.sin(ab), Math.cos(ab) * Math.cos(al), Math.cos(ab) * Math.sin(al)];
    const d1 = dirv(a, abd), E3 = [S3[0] + d1[0] * B.Lu * u, S3[1] + d1[1] * B.Lu * u, S3[2] + d1[2] * B.Lu * u];
    const d2 = dirv(a + flex, abd * .5 + inw), W3 = [E3[0] + d2[0] * B.Lf * u, E3[1] + d2[1] * B.Lf * u, E3[2] + d2[2] * B.Lf * u];
    const d3 = dirv(a + flex + wf, abd * .4 + inw * 1.1), T3 = [W3[0] + d3[0] * B.handL * u, W3[1] + d3[1] * B.handL * u, W3[2] + d3[2] * B.handL * u];
    return { s, S: P(...S3), E: P(...E3), W: P(...W3), T: P(...T3), z: (side ? S3[0] : back ? -W3[2] : W3[2]), held: hold && s === holdS && !back };
  });
  const drawArm = ar => {
    const { s, S, E, W, T } = ar, d = side && s < 0 ? .8 : 1, up = B.up * u, el = B.el * u, fo = B.fore * u, wr = B.wr * u;
    const sheer = sleeves === 'sheer', open = sleeves === 'none' || sleeves === 'puff' || sleeves === 'flutter' || sleeves === 'cap' || sheer;
    const upFill = open ? null : sleeveC, foreC = sleeves === 'long' || sleeves === 'wide' ? sleeveC : null, sh2 = sleeveL?.sheen;
    const upper = tube(g, [S, lerp2(S, E, .45), E], [up, up * .9, el], [up, up * .92, el]), fore = tube(g, [E, lerp2(E, W, .28), W], [el * 1.02, fo, wr], [el * 1.02, fo * .95, wr]);
    const pr = (path, a, b) => { if (sleeveL?.pat) printOn(g, path, sleeveL.pat, sleeveL.patC, Math.min(a[0], b[0]) - 3 * u, Math.min(a[1], b[1]) - 3 * u, Math.max(a[0], b[0]) + 3 * u, Math.max(a[1], b[1]) + 3 * u, 1.6 * u, sleeveC); if (sleeveL?.texture) textureOn(g, path, sleeveL.texture, sleeveC, sleeveL.texC, Math.min(a[0], b[0]) - 3 * u, Math.min(a[1], b[1]) - 3 * u, Math.max(a[0], b[0]) + 3 * u, Math.max(a[1], b[1]) + 3 * u, 1.6 * u); };
    // the hand: a slender palm, the fingers together, tapering
    const hand = tube(g, [W, lerp2(W, T, .42), lerp2(W, T, .75), T], [wr * 1.05, B.hand * u, B.hand * u * .78, B.hand * u * .3], [wr * 1.05, B.hand * u * .95, B.hand * u * .72, B.hand * u * .3]);
    round(g, hand, skin, W, T, B.hand * u, { skin: true, dim: d, lw: .3 });
    const sx = (sleeveO ? (outer.kind === 'fur' || outer.kind === 'puffer' || outer.kind === 'shearling' ? 1 : .55) : .28) * u;
    if (upFill) { const p = tube(g, [S, lerp2(S, E, .45), E], [up + sx, up * .95 + sx + .04 * u, el + sx + .12 * u]); round(g, p, upFill, S, E, up * 1.2, { dim: d, sheen: sh2 }); pr(p, S, E); }
    else round(g, upper, skin, S, E, up, { skin: true, dim: d });
    if (foreC) { const wd = sleeves === 'wide' ? 1.7 : 1, p = tube(g, [E, lerp2(E, W, .5), W], [el + sx + .17 * u, (fo + sx) * (1 + (wd - 1) * .5), (wr + sx + .12 * u) * wd]); round(g, p, foreC, E, W, fo * 1.3, { dim: d, sheen: sh2 }); pr(p, E, W);
      if (wd === 1 && sleeveL === top && (top?.neck === 'collar' || top?.neck === 'open')) { const c0 = lerp2(W, E, .1), c1 = lerp2(W, E, .28); round(g, tube(g, [c0, c1], [wr + sx + .2 * u, wr + sx + .3 * u]), foreC, c0, c1, wr * 1.4, { dim: d * 1.04 }); } } // a shirt's cuff
    else round(g, fore, skin, E, W, fo, { skin: true, dim: d });
    if (sheer && sleeveC) { g.globalAlpha = .42; round(g, tube(g, [S, lerp2(S, E, .45), E], [up + .3 * u, up * .95 + .3 * u, el + .4 * u]), sleeveC, S, E, up * 1.2, { dim: d, sheen: 1 }); round(g, tube(g, [E, lerp2(E, W, .5), W], [el + .45 * u, fo + .6 * u, wr + .7 * u]), sleeveC, E, W, fo * 1.3, { dim: d, sheen: 1 }); g.globalAlpha = 1; }
    if (sleeves === 'puff') { const P2 = () => { g.beginPath(); g.ellipse(lerp(S[0], E[0], .15), lerp(S[1], E[1], .15) + .6 * u, up * 1.5, up * 1.75, 0, 0, 7); }; round(g, P2, sleeveC, S, E, up * 1.6, { dim: d, sheen: sh2 }); pr(P2, S, E);
      g.strokeStyle = rgb(sleeveC, .72, .5); g.lineWidth = .18 * u; g.beginPath(); const pc = lerp2(S, E, .15); for (const k of [-.6, 0, .6]) { g.moveTo(pc[0] + k * up, pc[1] - up * 1.2); g.quadraticCurveTo(pc[0] + k * up * 1.4, pc[1] + .6 * u, pc[0] + k * up, pc[1] + up * 1.9); } g.stroke(); }
    if (sleeves === 'flutter' || sleeves === 'cap') { const fl2 = sleeves === 'flutter', e2 = lerp2(S, E, fl2 ? .42 : .3), n = [-(E[1] - S[1]), E[0] - S[0]], nl = Math.hypot(...n) || 1, w0 = up + .3 * u, w1 = up * (fl2 ? 1.9 : 1.15);
      const P3 = () => { g.beginPath(); g.moveTo(S[0] + n[0] / nl * w0, S[1] + n[1] / nl * w0 - .6 * u); g.lineTo(e2[0] + n[0] / nl * w1, e2[1] + n[1] / nl * w1); if (fl2) for (let i = 1; i <= 4; i++) { const t2 = i / 4, x = lerp(e2[0] + n[0] / nl * w1, e2[0] - n[0] / nl * w1, t2), y = lerp(e2[1] + n[1] / nl * w1, e2[1] - n[1] / nl * w1, t2); g.quadraticCurveTo(x - n[0] / nl * w1 * .25 + (E[0] - S[0]) * .08, y - n[1] / nl * w1 * .25 + (E[1] - S[1]) * .08, x, y); } else g.lineTo(e2[0] - n[0] / nl * w1, e2[1] - n[1] / nl * w1); g.lineTo(S[0] - n[0] / nl * w0, S[1] - n[1] / nl * w0 - .6 * u); g.closePath(); };
      round(g, P3, sleeveC, S, e2, up * 1.5, { dim: d, sheen: sh2 }); pr(P3, S, e2); }
    if (sleeves === 'elbow' || sleeves === 'pushed') { const p = tube(g, [E, lerp2(E, W, sleeves === 'pushed' ? .4 : .25)], [el + .5 * u, fo + .45 * u]); round(g, p, sleeveC, E, W, fo * 1.3, { dim: d, sheen: sh2 }); pr(p, E, W);
      if (sleeves === 'pushed') { const b0 = lerp2(E, W, .3), b1 = lerp2(E, W, .42); round(g, tube(g, [b0, b1], [fo + .75 * u, fo + .6 * u]), sleeveC, b0, b1, fo * 1.4, { dim: d * 1.08 }); } }
    if (sleeves === 'short' || sleeves === 'rolled') { const e2 = lerp2(S, E, sleeves === 'rolled' ? .82 : .5), p = tube(g, [S, lerp2(S, e2, .5), e2], [up + .3 * u, up + .38 * u, up * .98 + .55 * u]); round(g, p, sleeveC, S, e2, up * 1.3, { dim: d, sheen: sh2 }); pr(p, S, e2);
      if (sleeves === 'rolled') { const r0 = lerp2(S, E, .7); round(g, tube(g, [r0, e2], [up + .75 * u, up * .98 + .8 * u]), sleeveC, r0, e2, up * 1.4, { dim: d * 1.07 }); g.strokeStyle = rgb(sleeveC, .7, .55); g.lineWidth = .18 * u; const m2 = lerp2(r0, e2, .5), n = [-(E[1] - S[1]), E[0] - S[0]], nl = Math.hypot(...n) || 1; g.beginPath(); g.moveTo(m2[0] + n[0] / nl * up * 1.5, m2[1] + n[1] / nl * up * 1.5); g.lineTo(m2[0] - n[0] / nl * up * 1.5, m2[1] - n[1] / nl * up * 1.5); g.stroke(); } }
    if (spec.wrist && (side ? s > 0 : s > 0) && !foreC) { const q = lerp2(W, E, .06), n = [-(W[1] - E[1]), W[0] - E[0]], nl = Math.hypot(...n) || 1, wt = spec.wrist.t, bang = wt === 'bangles' ? [0, .7, 1.4] : wt === 'beads' ? [0, .6] : [0];
      for (const off of bang) { const q2 = lerp2(W, E, .06 + off * .04); g.strokeStyle = wt === 'watch' ? rgb(spec.wrist.c || '#e2c06a', .9) : wt === 'beads' ? rgb(spec.wrist.c || '#c84a4a') : wt === 'sweatband' ? '#f6f2ea' : rgb(spec.wrist.c || '#e8c25a', 1.05 - off * .1); g.lineWidth = (wt === 'cuffs' || wt === 'sweatband' ? .7 : .4) * u; g.beginPath(); g.moveTo(q2[0] + n[0] / nl * wr * 1.2, q2[1] + n[1] / nl * wr * 1.2); g.lineTo(q2[0] - n[0] / nl * wr * 1.2, q2[1] - n[1] / nl * wr * 1.2); g.stroke(); } void q; }
    const grip = lerp2(W, T, .4); out.hands[side ? (s > 0 ? 1 : 0) : s > 0 ? 1 : 0] = grip;
  };
  // draw order: what's furthest from us first
  const behind = ar => side ? ar.s < 0 : ar.z < -1.6 * u && !seated;
  for (const ar of arms) if (behind(ar)) drawArm(ar);
  const legOrder = side ? [legs[0], legs[1]] : legs.slice().sort((a, b) => (back ? b.K3[2] - a.K3[2] : a.K3[2] - b.K3[2]));
  if (seated && geo.seat && !side && !back && !geo.ground) { // LIVES: the shade under the seat, between and behind the shins: the lap reads as a ledge
    const [l0, l1] = legs, x0 = Math.min(l0.K[0], l1.K[0]) - B.knee * u * 1.6, x1 = Math.max(l0.K[0], l1.K[0]) + B.knee * u * 1.6, y0 = Math.min(l0.K[1], l1.K[1]), y1 = Math.max(l0.A[1], l1.A[1]);
    const UG = g.createLinearGradient(0, y0, 0, y1); UG.addColorStop(0, 'rgba(40,22,26,.46)'); UG.addColorStop(.7, 'rgba(40,22,26,.3)'); UG.addColorStop(1, 'rgba(40,22,26,0)'); g.fillStyle = UG;
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y0); g.lineTo(x1 - .8 * u, y1); g.lineTo(x0 + .8 * u, y1); g.closePath(); g.fill(); }
  if (!(seated && back)) for (const l of legOrder) drawLeg(l);

  // ---- the torso ----
  skinFill(g, tube(g, [[cx + (side ? .3 * u : 0), ny - 3.2 * u], [cx + (side ? .3 * u : 0), shY + .6 * u]], [B.neck * u * (side ? .9 : 1), B.neck * u * (side ? .95 : 1.05)]), skin, cx - 3 * u, cx + 3 * u); // the neck, under the chin
  const body = torso(shY - .6 * u, crotchY);
  skinFill(g, body, skin, bx0, bx1);
  if (!top || top.bikini || top.len === 'onepiece' || top.cropped || top.neck !== 'crew') { // a little modelling on bare skin: collarbones, the line under the bust
    g.strokeStyle = rgb(skin, .78, .4); g.lineWidth = .3 * u; g.lineCap = 'round'; g.beginPath(); if (!side && !back) for (const s of [-1, 1]) { g.moveTo(cx + s * 1.2 * u, shY + .9 * u); g.quadraticCurveTo(cx + s * 3.2 * u, shY + .5 * u, cx + s * (B.sh - 2.2) * u, shY + 1.1 * u); }
    if (back && !side) { g.moveTo(cx, shY + 2 * u); g.lineTo(cx, waistY); } g.stroke(); g.lineCap = 'butt'; }
  // what covers the hips: briefs, trunks, shorts, the top of trousers
  // WARDROBE: swimwear is cut at the leg, a V up toward the hip bone (higher on a high-cut, square on a boy-leg), not a band
  const briefs = lower.kind === 'briefs', legY = lower.high ? hipY - 2.4 * u : lower.boy ? crotchY + .4 * u : back ? hipY + 3.2 * u : hipY + 1.2 * u;
  const legCut = draw => { if (!briefs || side || lower.boy) return draw(); const [l, r] = edges(legY), xc = cxAt(crotchY);
    g.save(); g.beginPath(); g.moveTo(cx - 60 * u, ny - 60 * u); g.lineTo(cx + 60 * u, ny - 60 * u); g.lineTo(cx + 60 * u, legY); g.lineTo(r + .3 * u, legY); g.quadraticCurveTo(lerp(r, xc, .55), lerp(legY, crotchY, .35), xc + 1 * u, crotchY + .8 * u); g.lineTo(xc - 1 * u, crotchY + .8 * u); g.quadraticCurveTo(lerp(l, xc, .55), lerp(legY, crotchY, .35), l - .3 * u, legY); g.lineTo(cx - 60 * u, legY); g.closePath(); g.clip(); draw(); g.restore(); };
  if (briefs) legCut(() => { const bp = torso(hipY - 1.8 * u, crotchY + .6 * u, .15 * u, k => k > 28 ? lerp(1, .55, (k - 28) / 3) : 1); cloth(g, bp, lower.c, bx0, bx1); if (!top || top.len !== 'onepiece') printOn(g, bp, lower.pat, lower.patC, bx0, hipY - 2 * u, bx1, crotchY + u, 1.4 * u, lower.c);
    if (lower.tie && !back) { g.strokeStyle = rgb(lower.c, .85); g.lineWidth = .3 * u; g.lineCap = 'round'; g.beginPath(); for (const s2 of side ? [1] : [-1, 1]) { const [l, r] = edges(hipY - 1.2 * u), x = side ? r - .6 * u : s2 < 0 ? l + .2 * u : r - .2 * u; g.moveTo(x, hipY - 1.2 * u); g.lineTo(x + s2 * .5 * u, hipY + 1.4 * u); g.moveTo(x, hipY - 1.2 * u); g.lineTo(x + s2 * 1.1 * u, hipY + .9 * u); } g.stroke(); g.lineCap = 'butt'; } });
  if (lower.kind === 'trunks' || lower.kind === 'shorts' || lower.kind === 'trousers') { const t0 = lower.kind === 'trunks' ? hipY - 2.4 * u : waistY + .6 * u, bp = torso(t0, crotchY + 1.2 * u, .3 * u);
    cloth(g, bp, lower.c, bx0, bx1); surface(g, bp, lower, bx0, t0, bx1, crotchY + u, 1.6 * u);
    if (lower.kind !== 'trunks' && !side) { g.strokeStyle = rgb(lower.c, .7, .45); g.lineWidth = .22 * u; g.beginPath(); g.moveTo(cxAt(crotchY), waistY + 2 * u); g.lineTo(cxAt(crotchY), crotchY); g.stroke(); }
    if (lower.kind === 'trunks' && !side && !back) { g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = .2 * u; g.beginPath(); g.moveTo(cx - .5 * u, t0 + .4 * u); g.lineTo(cx - .9 * u, t0 + 2 * u); g.moveTo(cx + .5 * u, t0 + .4 * u); g.lineTo(cx + .9 * u, t0 + 2 * u); g.stroke(); } } // the drawstring
  // the top / bodice
  if (top) {
    const nk = top.neck, one = nk === 'one', plunge = nk === 'plunge', cowl = nk === 'cowl';
    const bottom0 = top.bikini ? bustY + 2.4 * u : top.len === 'onepiece' ? crotchY + .6 * u : top.cropped ? waistY - 1.5 * u : lower.kind === 'skirt' ? waistY + .8 * u : lower.kind === 'trousers' || lower.kind === 'shorts' ? waistY + (top.loose ? 5 : 1.6) * u : hipY + 1 * u;
    const bare = nk === 'strapless' || nk === 'sweetheart' || nk === 'halter';
    const neckTop = one ? shY - .6 * u : bare ? bustY - (nk === 'halter' ? 2.6 : 2.2) * u : nk === 'straps' || plunge ? bustY - 2.6 * u : nk === 'scoop' || nk === 'square' || cowl ? shY + 2.4 * u : nk === 'boat' ? shY + .9 * u : nk === 'bardot' ? shY + 2.2 * u : shY - .3 * u;
    const narrow = nk === 'straps' || bare || plunge || nk === 'scoop' || nk === 'square' || cowl, gk = nk === 'bardot' ? (k => k < 6 ? 1.07 : 1) : narrow ? (k => k < 8 ? lerp(nk === 'halter' ? .7 : .8, 1, sm(k, 3, 8)) : 1) : top.loose ? 1.1 : 1;
    const shape = torso(neckTop, bottom0, .22 * u, gk, back || side ? 0 : nk === 'sweetheart' ? 1.4 * u : nk === 'scoop' ? 1.1 * u : cowl ? 1.7 * u : 0);
    // one shoulder: everything below a line from the bare side's underarm up over the other shoulder
    const so = back ? 1 : -1, oneClip = one && !side ? () => { g.beginPath(); g.moveTo(cx - so * 14 * u, bustY - 1.6 * u); g.quadraticCurveTo(cx - so * 2 * u, bustY - 2.4 * u, cx + so * 1.9 * u, shY - .3 * u); g.lineTo(cx + so * 14 * u, shY - 4 * u); g.lineTo(cx + so * 14 * u, feet + 20 * u); g.lineTo(cx - so * 14 * u, feet + 20 * u); g.closePath(); } : null;
    if (top.bikini) { // two triangles and a string; or a bandeau; or a halter
      const bw = B.bust / 6.7;
      if (top.bcut === 'bandeau') { const bp = torso(bustY - 2.3 * u, bustY + 1.9 * u, .18 * u); cloth(g, bp, top.c, bx0, bx1, { lw: .3 }); surface(g, bp, top, bx0, bustY - 3 * u, bx1, bustY + 2 * u, 1.4 * u);
        if (!back && !side) { cloth(g, () => { g.beginPath(); g.ellipse(cxAt(bustY), bustY, .8 * u, 1.9 * u, 0, 0, 7); }, top.c, cx - u, cx + u, { lw: .25 }); } }
      else { if (!back) for (const s2 of side ? [1] : [-1, 1]) { const ox = side ? c0 + 1.6 * u : cxAt(bustY), tri = poly(g, [[ox + s2 * .4 * u * bw + (side ? 1.4 * u : 0), bustY + 1.6 * u], [ox + s2 * 2.6 * u * bw + (side ? 1.8 * u : 0), bustY - 2.2 * u], [ox + s2 * 4.6 * u * bw * (side ? .62 : 1) + (side ? 1.8 * u : 0), bustY + 1.6 * u]]); cloth(g, tri, top.c, ox - 5 * u, ox + 5 * u, { lw: .3 }); printOn(g, tri, top.pat, top.patC, ox - 5 * u, bustY - 3 * u, ox + 5 * u, bustY + 2 * u, 1.2 * u, top.c); }
        const [l, r] = edges(bustY + 1.3 * u); g.strokeStyle = rgb(top.c, .85); g.lineWidth = .4 * u; g.beginPath(); g.moveTo(l, bustY + 1.3 * u); g.lineTo(r, bustY + 1.3 * u);
        if (!back) for (const s2 of side ? [1] : [-1, 1]) { const ox = side ? c0 + 1.6 * u : cxAt(bustY); if (top.bcut === 'halter') { g.moveTo(ox + s2 * 2.6 * u * bw + (side ? 1.8 * u : 0), bustY - 2.2 * u); g.lineTo(cx + s2 * .8 * u, shY - 1.3 * u); } else { g.moveTo(ox + s2 * 2.6 * u * bw + (side ? 1.8 * u : 0), bustY - 2.2 * u); g.lineTo(cx + s2 * B.sh * .5 * u, shY + .5 * u); } }
        else for (const s2 of [-1, 1]) { g.moveTo(cx + s2 * B.sh * .45 * u, bustY + 1.3 * u); g.lineTo(cx + s2 * B.sh * .5 * u, shY + .5 * u); }
        g.lineWidth = .25 * u; g.stroke(); }
    } else {
      if (oneClip) { g.save(); oneClip(); g.clip(); }
      const sheer = top.texture === 'sheer';
      if (sheer) { const lin = torso(Math.max(neckTop, bustY - 2.6 * u), Math.min(bottom0, top.len === 'onepiece' ? crotchY + .6 * u : bustY + 2.6 * u), .2 * u, gk); cloth(g, lin, mix(top.c, '#f4ece2', .25), bx0, bx1, { outline: false }); g.globalAlpha = .55; }
      legCut(() => { cloth(g, shape, top.c, bx0, bx1, { sheen: top.sheen }); surface(g, shape, top, bx0 - 2 * u, neckTop + (top.pat === 'stripe' || top.pat === 'breton' ? 1 * u : 0), bx1 + 2 * u, bottom0, 1.6 * u); });
      g.globalAlpha = 1;
      if (!side) { const V = g.createLinearGradient(0, bustY + 1 * u, 0, bustY + 3.5 * u); V.addColorStop(0, 'rgba(40,20,30,0)'); V.addColorStop(.5, 'rgba(40,20,30,.07)'); V.addColorStop(1, 'rgba(40,20,30,0)'); g.fillStyle = V; shape(); g.fill(); } // the soft shadow under the bust
      // WARDROBE: the bodice's work: boning seams, a corset's lacing and point, smocking; a cowl's drape; a plunge
      if (top.bodice && !side) { const sl = lum(top.c) < .25; g.lineWidth = .22 * u; for (const k2 of back ? [-1.2, 1.2] : [-3.4, -1.5, 1.5, 3.4]) { const x = cxAt(waistY) + k2 * u * (B.wa / 4.9);
          g.strokeStyle = rgb(top.c, sl ? 1.7 : .7, .55); g.beginPath(); g.moveTo(x + k2 * .12 * u, bustY - .6 * u); g.quadraticCurveTo(x - k2 * .08 * u, waistY - 3 * u, x, bottom0 - .2 * u); g.stroke();
          g.strokeStyle = rgb(top.c, sl ? 2.2 : 1.22, .4); g.beginPath(); g.moveTo(x + k2 * .12 * u - .3 * u, bustY - .4 * u); g.quadraticCurveTo(x - k2 * .08 * u - .3 * u, waistY - 3 * u, x - .3 * u, bottom0 - .4 * u); g.stroke(); }
        if (top.bodice === 'corset') { const x = cxAt(waistY), lc = top.texC || (lum(top.c) < .4 ? '#efe2c8' : rgb(top.c, .55)); g.strokeStyle = lc; g.lineWidth = .2 * u; g.beginPath(); for (let y = bustY - .2 * u, i = 0; y < waistY + .4 * u; y += 1.1 * u, i++) { g.moveTo(x - .55 * u, y); g.lineTo(x + .55 * u, y + 1.1 * u); g.moveTo(x + .55 * u, y); g.lineTo(x - .55 * u, y + 1.1 * u); } g.stroke();
          if (lower.kind === 'skirt' && !back) { cloth(g, poly(g, [[x - 3 * u, bottom0 - .4 * u], [x + 3 * u, bottom0 - .4 * u], [x, bottom0 + 1.8 * u]]), top.c, x - 3 * u, x + 3 * u, { lw: .3 }); } }
        if (top.bodice === 'smocked') { g.strokeStyle = rgb(top.c, .72, .5); g.lineWidth = .18 * u; for (let y = bustY - 1.4 * u; y < bustY + 3.6 * u; y += .75 * u) { const [l, r] = edges(y); g.beginPath(); for (let x = l + .3 * u, i = 0; x < r - .3 * u; x += .5 * u, i++) g.lineTo(x, y + (i % 2 ? .18 : -.12) * u); g.stroke(); } } }
      if (cowl && !back && !side) { g.lineCap = 'round'; for (let i = 0; i < 3; i++) { const w = (3.3 - i * .55) * u, y0 = neckTop + i * .55 * u, y1 = neckTop + (1.9 + i * 1.05) * u;
          g.strokeStyle = rgb(top.c, lum(top.c) < .25 ? 1.8 : .68, .55); g.lineWidth = .3 * u; g.beginPath(); g.moveTo(cx - w, y0); g.quadraticCurveTo(cx, y1 + .4 * u, cx + w, y0); g.stroke();
          g.strokeStyle = rgb(top.c, lum(top.c) < .25 ? 2.4 : 1.25, top.sheen ? .75 : .5); g.lineWidth = .25 * u; g.beginPath(); g.moveTo(cx - w * .9, y0 + .4 * u); g.quadraticCurveTo(cx - .5 * u, y1 - .2 * u, cx + w * .5, y0 + .6 * u); g.stroke(); } g.lineCap = 'butt'; }
      if (plunge && !back && !side) skinFill(g, () => { g.beginPath(); g.moveTo(cx - 2.2 * u, neckTop - .3 * u); g.quadraticCurveTo(cx - .8 * u, bustY + .6 * u, cx, bustY + 2.8 * u); g.quadraticCurveTo(cx + .8 * u, bustY + .6 * u, cx + 2.2 * u, neckTop - .3 * u); g.closePath(); }, skin, cx - 2.2 * u, cx + 2.2 * u);
      if (nk === 'halter' && !back) { g.strokeStyle = rgb(top.c, .9); g.lineWidth = .45 * u; g.beginPath(); for (const s2 of side ? [1] : [-1, 1]) { g.moveTo(cx + s2 * B.sh * .4 * u, neckTop + .4 * u); g.lineTo(cx + s2 * .9 * u, shY - 1.2 * u); } g.stroke(); }
      if (nk === 'bardot' && !back) { g.strokeStyle = rgb(top.c, 1.1, .8); g.lineWidth = .4 * u; const [l, r] = edges(neckTop, 1.07); g.beginPath(); g.moveTo(l, neckTop + .2 * u); g.quadraticCurveTo(cx, neckTop + .9 * u, r, neckTop + .2 * u); g.stroke(); }
      if (nk === 'straps' || plunge || (one && side)) { g.strokeStyle = rgb(top.c, .9); g.lineWidth = .35 * u; g.beginPath(); for (const s2 of side ? [1] : [-1, 1]) { g.moveTo(cx + s2 * B.sh * .42 * u, neckTop); g.lineTo(cx + s2 * B.sh * .55 * u, shY + .6 * u); } g.stroke(); }
      if (top.ruffle && !side && (bare || nk === 'straps' || nk === 'square' || nk === 'bardot' || one || nk === 'scoop')) { // a frill along the neckline
        const fy = one ? null : neckTop, [l, r] = one ? [0, 0] : edges(neckTop + .3 * u, nk === 'bardot' ? 1.07 : gk);
        if (one) frill(g, top.c, [[cx - so * B.sh * u * .95, bustY - 1.8 * u], [cx - so * 1 * u, bustY - 2.4 * u], [cx + so * 2.2 * u, shY - .2 * u]], .9 * u, u);
        else frill(g, top.c, [[l, fy + .2 * u], [cx, fy + (nk === 'sweetheart' ? 1.2 : nk === 'scoop' ? 1 : .3) * u], [r, fy + .2 * u]], .9 * u, u); }
      if (top.kind === 'pyjama' && top.patC && !back && !side) { g.strokeStyle = top.patC; g.lineWidth = .28 * u; g.beginPath(); g.moveTo(cx + .5 * u, shY + 3.5 * u); g.lineTo(cx + .5 * u, bottom0 - .3 * u); g.stroke(); }
      if (!back && !side) neckline(g, top, cx, shY, u, skin, m, B.neck);
      if (top.len !== 'onepiece' && lower.kind !== 'skirt' && !top.cropped) { const [l, r] = edges(bottom0 - .3 * u); g.strokeStyle = rgb(top.c, .8, .5); g.lineWidth = .3 * u; g.beginPath(); g.moveTo(l + .4 * u, bottom0 - .2 * u); g.quadraticCurveTo((l + r) / 2, bottom0 + .5 * u, r - .4 * u, bottom0 - .2 * u); g.stroke();
        if (top.kind === 'sweater' || top.kind === 'guernsey' || top.kind === 'sweatshirt' || top.kind === 'cardigan' || top.texture === 'cable') { g.strokeStyle = rgb(top.c, .78, .45); g.lineWidth = .15 * u; g.beginPath(); for (let x = l + .6 * u; x < r - .4 * u; x += .45 * u) { g.moveTo(x, bottom0 - 1.4 * u); g.lineTo(x, bottom0); } g.stroke(); } } // a ribbed hem
      if (top.len === 'onepiece' && top.cut === 'zip' && !back && !side) { g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = .2 * u; g.beginPath(); g.moveTo(cx, shY - .2 * u); g.lineTo(cx, bustY + 2 * u); g.stroke(); }
      if (oneClip) { g.restore(); if (!back) { g.strokeStyle = rgb(top.c, .7, .55); g.lineWidth = .3 * u; g.beginPath(); g.moveTo(cx - so * B.sh * u * .95, bustY - 1.7 * u); g.quadraticCurveTo(cx - so * 2 * u, bustY - 2.4 * u, cx + so * 1.9 * u, shY - .3 * u); g.stroke(); } }
    }
  }
  // how the cloth below the hips moves: where the legs are at a height (to push a hem out), and the swish that follows the hips
  const legAt = (l, y) => { const q = y <= l.K[1] ? (y - l.H[1]) / ((l.K[1] - l.H[1]) || 1) : 1 + (y - l.K[1]) / ((l.A[1] - l.K[1]) || 1), a = q <= 1 ? l.H3 : l.K3, b = q <= 1 ? l.K3 : l.A3, t = clamp(q <= 1 ? q : q - 1, 0, 1); return [lerp(a[0], b[0], t), lerp(a[2], b[2], t)]; };
  const swish = gait ? -B.sway * 1.5 * amp * u * Math.sin(ph - .1 * Math.PI - .75) : 0;
  const hemOf = (hem, fl0, flare) => { // -> { l, r, yl, yr, yc } the hem's corners and its lowest point, pushed by the legs
    if (seated) return null;
    if (side) { let f = fl0 * .85, b = -fl0 * .95; for (const l of legs) { const [, z] = legAt(l, hem), w = B.thigh * u * .7 + .6 * u; f = Math.max(f, z + w); b = Math.min(b, z - w); }
      const lag = gait ? -.7 * u * amp * Math.sin(2 * ph) : 0; return { l: c0 + b + lag, r: c0 + f + lag * .5, yl: hem - .5 * u, yr: hem - .6 * u - Math.max(0, legs[1].lift + legs[0].lift) * .12, yc: hem + .9 * u }; }
    let lw = fl0, rw = fl0, zf = 0; for (const l of legs) { const [x, z] = legAt(l, hem), w = B.thigh * u * .75 + .8 * u; if (x < 0) lw = Math.max(lw, -x + w); else rw = Math.max(rw, x + w); zf = Math.max(zf, back ? -z : z); }
    const tip = gait ? (legs[0].K3[2] - legs[1].K3[2]) / (2 * A || 1) : 0;
    return { l: cx - lw + swish, r: cx + rw + swish, yl: hem - .6 * u + (back ? -1 : 1) * tip * .9 * u * flare, yr: hem - .6 * u - (back ? -1 : 1) * tip * .9 * u * flare, yc: hem + 1.4 * u + zf * D * .8 };
  };
  // a skirt, from the waist, swinging with the stride
  if (lower.kind === 'skirt') skirt(lower, waistY, Math.min(feet + (lower.hem > .97 ? .3 : -.4) * u, ny0 + (feet - ny0) * ((lower.hem - .2) / .8)), lower.flare || 1, false);
  function skirt(L0, top0, hem, flare, coat) {
    const mer = L0.mermaid && !side, fl = L0.mermaid ? (side ? 1.1 : 1.9) : flare, [wl, wr] = edges(top0, coat ? 1.12 : 1), [hl, hr] = edges(hipY, coat ? 1.18 : 1.04), fl0 = (B.hi * u + (hem - hipY) * .12 * fl) * (side ? .8 : 1);
    if (seated) return seatSkirt(L0, top0, hem, coat);
    const h = hemOf(hem, fl0, fl), c = L0.c, long = hem > legs[0].K[1] + 6 * u, dk = lum(c) < .25;
    if (L0.train && long) { if (side) { h.l -= 4.5 * u; h.yl = feet + .4 * u; } else if (back) h.yc += 2.4 * u; else h.yc += .6 * u; }
    if (L0.asym && !side) { h.yl += 1.1 * u; h.yr -= .8 * u; }
    // in profile the cloth also has to clear a knee coming through above the hem: its edges, sampled down from the hips
    let F = null, Bk = null; if (side && gait && hem > hipY + 4 * u) { F = []; Bk = []; for (let i = 1; i <= 3; i++) { const t = i / 4, y = lerp(hipY, hem, t); let f = lerp(hr + .3 * u, h.r, t * t), b = lerp(hl - .3 * u, h.l, t * t);
      for (const l of legs) { const [, z] = legAt(l, y), w = B.thigh * u * (1 - t * .45) + .5 * u; f = Math.max(f, c0 + z + w); b = Math.min(b, c0 + z - w); } F.push([f, y]); Bk.push([b, y]); } }
    // a mermaid: close over the hips and thighs to the knee, then the flare
    const yk = lerp(hipY, hem, .58), [kl, kr] = side ? [c0 - 3.4 * u + (h.l - c0) * .15, c0 + 3.4 * u + (h.r - c0) * .15] : [cx - B.hi * u * .78 + swish * .3, cx + B.hi * u * .78 + swish * .3];
    const via = (P, x1, y1) => { let px = P[0][0], py = P[0][1]; for (let i = 1; i < P.length; i++) { g.quadraticCurveTo(px, py, (px + P[i][0]) / 2, (py + P[i][1]) / 2); px = P[i][0]; py = P[i][1]; } g.quadraticCurveTo(px, py, x1, y1); };
    const hx = (h.l + h.r) / 2 + (side ? (h.r - h.l) * .15 : 0), hy = h.yc + (side ? .4 * u : 0);
    const sk = () => { g.beginPath(); g.moveTo(wl, top0); g.lineTo(wr, top0);
      if (F) { g.quadraticCurveTo(hr + .3 * u, hipY, (hr + .3 * u + F[0][0]) / 2, (hipY + F[0][1]) / 2); via(F, h.r, h.yr); } else if (mer) { g.quadraticCurveTo(hr + .3 * u, hipY, kr, yk); g.quadraticCurveTo(kr - .2 * u, lerp(yk, h.yr, .55), h.r, h.yr); } else g.quadraticCurveTo(hr + .3 * u, hipY, h.r, h.yr);
      g.quadraticCurveTo(hx, hy, h.l, h.yl);
      if (Bk) { const R2 = Bk.slice().reverse(); g.lineTo(h.l, h.yl); via(R2, (hl - .3 * u + Bk[0][0]) / 2, (hipY + Bk[0][1]) / 2); g.quadraticCurveTo(hl - .3 * u, hipY, wl, top0); } else if (mer) { g.quadraticCurveTo(kl + .2 * u, lerp(yk, h.yl, .55), kl, yk); g.quadraticCurveTo(hl - .3 * u, hipY, wl, top0); } else g.quadraticCurveTo(hl - .3 * u, hipY, wl, top0); g.closePath(); };
    // WARDROBE: a slit (a column gown, a sarong): the leg on that side comes through it as it steps forward
    let wedge = null; const ss = L0.slit && hem > hipY + 12 * u ? (L0.slit === 'left' ? -1 : 1) * (back ? -1 : 1) : 0;
    if (ss && !side) { const l = legs[ss > 0 ? 1 : 0], ya = lerp(hipY, hem, L0.wrap ? .12 : .3), [xa] = legAt(l, ya), [xh, zh] = legAt(l, hem), open = gait ? clamp((back ? -zh : zh) / (A * .8) + .3, .22, 1) : .22, w = (.8 + 3 * open) * u;
      wedge = () => { g.moveTo(cx + xa + ss * .5 * u, ya); g.lineTo(cx + xh + w + ss * .5 * u + swish, hem + 4 * u); g.lineTo(cx + xh - w + ss * .5 * u + swish, hem + 4 * u); g.closePath(); }; }
    else if (ss && side && !back) { const l = legs[1], ya = lerp(hipY, hem, .34), [, za] = legAt(l, ya), [, zh] = legAt(l, hem), open = gait ? clamp(zh / (A * .8) + .25, .15, 1) : .15;
      wedge = () => { g.moveTo(c0 + za + B.thigh * u * .6, ya); g.lineTo(c0 + zh + 9 * u, hem + 4 * u); g.lineTo(c0 + zh - (.6 + 2.6 * open) * u, hem + 4 * u); g.closePath(); }; }
    if (wedge) { g.save(); g.beginPath(); g.rect(cx - 80 * u, ny - 80 * u, 160 * u, 260 * u); wedge(); g.clip('evenodd'); }
    const x0 = Math.min(h.l, hl), x1 = Math.max(h.r, hr);
    if (L0.texture === 'sheer') { g.save(); g.beginPath(); g.rect(cx - 80 * u, top0 - u, 160 * u, Math.min(hem, hipY + 9 * u) - top0 + u); g.clip(); cloth(g, sk, mix(c, '#f4ece2', .2), x0, x1, { outline: false }); g.restore(); g.globalAlpha = .55; }
    cloth(g, sk, c, x0, x1, { sheen: L0.sheen });
    surface(g, sk, L0, h.l - 2 * u, top0, h.r + 2 * u, h.yc + 2 * u, 1.6 * u, Math.round(60 * (hem - top0) / (30 * u)));
    // WARDROBE: the folds, shaded as cloth (a soft light down one side, a shade down the other), many and fine on a gown or
    // pleats, a few on a slim skirt; silk takes the light more sharply. They fan from the waist and swing with the hem.
    { const nF = L0.pleats ? 10 : fl > 1.5 ? 7 : fl > 1.1 ? 5 : fl < .6 ? 3 : 4, silk = !!L0.sheen, lt = rgb(c, dk ? 1.9 : 1.16, silk ? .55 : .3), sd = rgb(c, dk ? .5 : .74, silk ? .42 : .34);
      g.save(); sk(); g.clip();
      for (let i = 0; i < nF; i++) { const t = -1 + (2 * i + 1) / nF, xa = lerp((wl + wr) / 2, t < 0 ? wl : wr, Math.abs(t) * .92), xb = lerp((h.l + h.r) / 2, t < 0 ? h.l : h.r, Math.abs(t) * .9) + swish * .25, yb = lerp(h.yc, t < 0 ? h.yl : h.yr, Math.abs(t)) + 1.5 * u, ya = top0 + (L0.pleats ? 1.2 : 2.6) * u;
        const w1 = (h.r - h.l) / nF * (L0.pleats ? .5 : .46), dx = xb - xa, dy = yb - ya, dl = Math.hypot(dx, dy) || 1, nx = dy / dl, ny2 = -dx / dl;
        const G1 = g.createLinearGradient(xb - nx * w1, yb - ny2 * w1, xb + nx * w1, yb + ny2 * w1); G1.addColorStop(0, rgb(c, 1, 0)); G1.addColorStop(.3, lt); G1.addColorStop(.5, rgb(c, 1, 0)); G1.addColorStop(.72, sd); G1.addColorStop(1, rgb(c, 1, 0));
        g.fillStyle = G1; g.beginPath(); g.moveTo(xa - .3 * u, ya); g.lineTo(xa + .3 * u, ya); g.lineTo(xb + w1, yb); g.lineTo(xb - w1, yb); g.closePath(); g.fill(); }
      const HV = g.createLinearGradient(0, top0, 0, top0 + 3 * u); HV.addColorStop(0, rgb(c, dk ? .6 : .78, .5)); HV.addColorStop(1, rgb(c, 1, 0)); g.fillStyle = HV; g.fillRect(x0 - 2 * u, top0, x1 - x0 + 4 * u, 3 * u); // the shade under the waist
      const hm = Math.min(h.yl, h.yr), HB = g.createLinearGradient(0, hm - 3 * u, 0, h.yc + .5 * u); HB.addColorStop(0, rgb(c, 1, 0)); HB.addColorStop(1, rgb(c, dk ? .55 : .8, .45)); g.fillStyle = HB; g.fillRect(x0 - 2 * u, hm - 3 * u, x1 - x0 + 4 * u, h.yc - hm + 4 * u); // the weight at the hem
      // tiers: a gathered seam across, the shade of the tier above falling on the one below
      if (L0.tiers > 1) for (let i = 1; i < L0.tiers; i++) { const t = i / L0.tiers, y = lerp(hipY + 1.5 * u, (h.yl + h.yr) / 2, t), bow = (1.2 + t) * u, sk2 = swish * t * .5;
        const TG = g.createLinearGradient(0, y, 0, y + 2 * u); TG.addColorStop(0, rgb(c, dk ? .5 : .7, .5)); TG.addColorStop(1, rgb(c, 1, 0)); g.fillStyle = TG; g.beginPath(); g.moveTo(cx - 40 * u, y - 1.5 * u); g.quadraticCurveTo(cx + sk2, y + bow, cx + 40 * u, y - 1.5 * u); g.lineTo(cx + 40 * u, y + 2 * u); g.quadraticCurveTo(cx + sk2, y + bow + 2 * u, cx - 40 * u, y + 2 * u); g.fill();
        g.strokeStyle = rgb(c, dk ? 2 : 1.22, .65); g.lineWidth = .26 * u; g.beginPath(); g.moveTo(cx - 40 * u, y - 1.8 * u); g.quadraticCurveTo(cx + sk2, y + bow - .35 * u, cx + 40 * u, y - 1.8 * u); g.stroke();
        g.strokeStyle = rgb(c, dk ? .5 : .66, .35); g.lineWidth = .16 * u; g.beginPath(); for (let x = x0; x < x1; x += .7 * u) { const yy = y + bow * (1 - ((x - cx - sk2) / (20 * u)) ** 2) * .9 - .2 * u; g.moveTo(x, yy); g.lineTo(x + .1 * u, yy + 1.1 * u); } g.stroke(); }
      g.restore(); }
    // a long skirt drapes over the knee coming through: a soft light down from it
    if (!side && long && gait) for (const l of legs) { const zt = back ? -l.K3[2] : l.K3[2]; if (zt < .5 * u) continue; const a = Math.min(1, zt / (6 * u)), x0 = l.K[0] + swish * .4, y0 = l.K[1] - 2 * u;
      const HG = g.createLinearGradient(x0 - 2.4 * u, 0, x0 + 2.4 * u, 0); HG.addColorStop(0, rgb(c, 1, 0)); HG.addColorStop(.45, rgb(c, dk ? 1.9 : 1.18, (L0.sheen ? .75 : .55) * a)); HG.addColorStop(1, rgb(c, 1, 0));
      g.save(); sk(); g.clip(); g.fillStyle = HG; g.beginPath(); g.moveTo(x0 - 1.2 * u, y0); g.lineTo(x0 + 1.2 * u, y0); g.lineTo(x0 + 2.6 * u + swish * .3, hem + 2 * u); g.lineTo(x0 - 2.6 * u + swish * .3, hem + 2 * u); g.closePath(); g.fill(); g.restore(); }
    // the hem catches the light, its underside in shade
    g.strokeStyle = rgb(c, .62, .45); g.lineWidth = .3 * u; g.beginPath(); g.moveTo(h.l, h.yl); g.quadraticCurveTo(hx, hy, h.r, h.yr); g.stroke();
    g.globalAlpha = 1;
    if (wedge) { g.restore(); g.save(); sk(); g.clip(); g.strokeStyle = rgb(c, dk ? 1.8 : .58, .7); g.lineWidth = .32 * u; g.beginPath(); wedge(); g.stroke(); g.restore(); }
    if (L0.wrap && !side && !back) { g.strokeStyle = rgb(c, .65, .5); g.lineWidth = .28 * u; g.beginPath(); g.moveTo(wl + (wr - wl) * .3, top0 + .5 * u); g.quadraticCurveTo(cx + 2 * u, lerp(top0, hem, .5), h.r - 1 * u, h.yr); g.stroke(); } // a sarong's wrapped edge
    if (L0.ruffle) frill(g, c, [[h.l - .3 * u, h.yl - .2 * u], [hx, hy - .2 * u], [h.r + .3 * u, h.yr - .2 * u]], (hem - top0 > 30 * u ? 2.4 : 1.7) * u, u, L0);
    if (L0.overlay) { const o2 = hemOf(Math.min(feet + .5 * u, hem + 1.4 * u), fl0 * 1.2, fl * 1.1), oc = L0.overlay;
      const ov = () => { g.beginPath(); g.moveTo(wl - .2 * u, top0); g.lineTo(wr + .2 * u, top0); g.quadraticCurveTo(hr + 1 * u, hipY, o2.r + .6 * u, o2.yr); g.quadraticCurveTo((o2.l + o2.r) / 2, o2.yc + .6 * u, o2.l - .6 * u, o2.yl); g.quadraticCurveTo(hl - 1 * u, hipY, wl - .2 * u, top0); g.closePath(); };
      g.fillStyle = rgb(oc, 1, .32); ov(); g.fill(); g.strokeStyle = rgb(oc, 1.15, .55); g.lineWidth = .22 * u; ov(); g.stroke();
      g.save(); ov(); g.clip(); g.strokeStyle = rgb(oc, 1.3, .35); g.lineWidth = .4 * u; g.beginPath(); for (const t of [-.6, -.15, .35, .75]) { g.moveTo(lerp(cx, t < 0 ? wl : wr, Math.abs(t)), top0 + 2 * u); g.quadraticCurveTo(lerp(cx, t < 0 ? o2.l : o2.r, Math.abs(t)) + swish * .5, lerp(top0, hem, .6), lerp((o2.l + o2.r) / 2, t < 0 ? o2.l : o2.r, Math.abs(t)) + swish, o2.yc); } g.stroke(); g.restore(); }
  }
  function seatSkirt(L0, top0, hem, coat) { // seated: over the lap to the hem (to the knee, or down the shins, or to the floor)
    const c = L0.c, frac = clamp(((L0.hem ?? .985) - .5) / .2, .3, 2.45), drop = clamp((frac - 1) / 1.4, 0, 1), [wl, wr] = edges(top0, coat ? 1.12 : 1);
    if (side) { const l = legs[1], K = l.K, H = l.H, ft = Math.min(1, frac), hx = lerp(H[0], K[0], ft) + (frac > 1 ? 1.2 * u : .6 * u), long = frac > 1, low = long ? lerp(K[1], floor - .5 * u, drop) : K[1] + 1.2 * u;
      const sk = () => { g.beginPath(); g.moveTo(wl, top0); g.lineTo(wr, top0); g.quadraticCurveTo(wr + 1 * u, H[1] - 3 * u, hx - 2 * u, lerp(H[1], K[1], ft) - B.thigh * u * 1.05); g.lineTo(hx + (long ? 1.6 * u : 0), long ? K[1] - 1 * u : lerp(H[1], K[1], ft) + .2 * u); if (long) { g.lineTo(K[0] + 3.2 * u, low); g.lineTo(K[0] - 2.5 * u, low + .3 * u); } g.lineTo(lerp(H[0], K[0], ft * .5), H[1] + B.thigh * u * 1.1); g.lineTo(edges(crotchY)[0] - .4 * u, H[1] + B.thigh * u * .9); g.closePath(); };
      cloth(g, sk, c, wl, hx + 3 * u, { sheen: L0.sheen }); surface(g, sk, L0, wl - 2 * u, top0, hx + 4 * u, low + 2 * u, 1.6 * u); return; }
    const [l, r] = [legs[0], legs[1]], ft = Math.min(1, frac), yk = lerp(l.H[1], l.K[1], ft), long = frac > 1, low = long ? lerp(l.K[1] + 1 * u, floor - .5 * u, drop) : yk, wk = Math.abs(r.K[0] - l.K[0]) / 2 + B.knee * u * 1.6 + (long ? drop * 4 * u : 0);
    const sk = () => { g.beginPath(); g.moveTo(wl, top0); g.lineTo(wr, top0); g.quadraticCurveTo(wr + 2.4 * u, hipY, cx + wk + .4 * u, low - .6 * u); g.quadraticCurveTo(cx, low + (long ? 1 : 1.6) * u, cx - wk - .4 * u, low - .6 * u); g.quadraticCurveTo(wl - 2.4 * u, hipY, wl, top0); g.closePath(); };
    if (!back) { cloth(g, sk, c, cx - wk, cx + wk, { sheen: L0.sheen }); surface(g, sk, L0, cx - wk - 2 * u, top0, cx + wk + 2 * u, low + 2 * u, 1.6 * u); g.strokeStyle = rgb(c, .7, .45); g.lineWidth = .28 * u; g.beginPath(); g.moveTo(cx, hipY); g.lineTo(cx, low); g.stroke();
      if (long) { g.save(); sk(); g.clip(); const LG = g.createLinearGradient(0, l.K[1], 0, low); LG.addColorStop(0, rgb(c, 1.12, .35)); LG.addColorStop(.2, rgb(c, .7, .3)); LG.addColorStop(1, rgb(c, .62, .4)); g.fillStyle = LG; g.fillRect(cx - wk - u, l.K[1], 2 * wk + 2 * u, low - l.K[1] + 2 * u); g.restore(); } // over the knees, then falling in shade to the floor
      if (L0.ruffle) frill(g, c, [[cx - wk - .4 * u, low - .8 * u], [cx, low + (long ? .6 : 1.2) * u], [cx + wk + .4 * u, low - .8 * u]], 1.4 * u, u, L0); }
    else { const bs = torso(top0, crotchY + 1.5 * u, .4 * u, 1.06); cloth(g, bs, c, bx0, bx1); }
  }
  // WARDROBE: at the waist: a belt and its buckle, a bow, a sash, a wrap's tie, a chain, an obi, a rope
  if (spec.waist && !(outer && !outer.open && !outer.vest)) waistband(spec.waist);
  function waistband(w) {
    const t = w.t, y = waistY + (lower.kind === 'skirt' ? .5 : .3) * u, hb = (t === 'obi' ? 1.7 : t === 'sash' ? 1.1 : t === 'chain' || t === 'rope' ? .22 : t === 'tie' || t === 'bow' ? .5 : .62) * u, [l, r] = edges(y, 1.02), c = w.c, dip = side || back ? 0 : .35 * u;
    const band = () => { g.beginPath(); g.moveTo(l - .15 * u, y - hb); g.quadraticCurveTo((l + r) / 2, y - hb + dip, r + .15 * u, y - hb); g.lineTo(r + .15 * u, y + hb); g.quadraticCurveTo((l + r) / 2, y + hb + dip, l - .15 * u, y + hb); g.closePath(); };
    if (t === 'chain') { g.fillStyle = '#e8c25a'; for (let x = l; x <= r; x += .55 * u) { g.beginPath(); g.arc(x, y + dip * (1 - ((x - (l + r) / 2) / ((r - l) / 2 || 1)) ** 2), .24 * u, 0, 7); g.fill(); } return; }
    if (t === 'rope') { g.strokeStyle = rgb(c, 1); g.lineWidth = .45 * u; g.beginPath(); g.moveTo(l, y); g.quadraticCurveTo((l + r) / 2, y + dip, r, y); g.stroke(); }
    else { cloth(g, band, c, l, r, { sheen: t === 'sash' || t === 'bow' || t === 'obi', lw: .25 }); if (t === 'obi') { g.strokeStyle = rgb(c, 1.3, .6); g.lineWidth = .2 * u; g.beginPath(); g.moveTo(l, y); g.quadraticCurveTo((l + r) / 2, y + dip, r, y); g.stroke(); } }
    const kx = side ? r - .5 * u : t === 'tie' || t === 'sash' ? lerp(l, r, back ? .3 : .72) : cxAt(y), ky = y + (side ? 0 : dip * .8);
    if (t === 'belt' && !back) { const bw = 1.3 * u, bh = Math.max(hb * 2.2, 1.1 * u); g.fillStyle = w.c2 || '#e2c06a'; g.beginPath(); g.roundRect(kx - bw / 2, ky - bh / 2, bw, bh, .25 * u); g.fill(); g.fillStyle = rgb(c, .8); g.fillRect(kx - bw * .22, ky - bh * .25, bw * .44, bh * .5); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(kx - bw / 2 + .15 * u, ky - bh / 2 + .1 * u, .2 * u, bh * .6); }
    if ((t === 'bow' && !back) || ((t === 'sash' || t === 'obi') && (back || side)) || t === 'tie' || t === 'rope') { // a bow (or a knot) and its tails, which swing a little
      const sz = (t === 'sash' || t === 'obi' ? 2 : t === 'bow' ? 1.5 : 1) * u, tl = (t === 'tie' || t === 'rope' ? 5 : 3.6) * u, sw2 = swish * .6;
      if (t !== 'tie' && t !== 'rope') for (const s2 of [-1, 1]) cloth(g, () => { g.beginPath(); g.moveTo(kx, ky); g.quadraticCurveTo(kx + s2 * sz * 1.4, ky - sz * 1.3, kx + s2 * sz * 1.5, ky - sz * .1); g.quadraticCurveTo(kx + s2 * sz * 1.2, ky + sz * .6, kx, ky); g.closePath(); }, c, kx - sz * 1.5, kx + sz * 1.5, { sheen: 1, lw: .2 });
      for (const s2 of [-1, 1]) cloth(g, () => { g.beginPath(); g.moveTo(kx - .25 * u, ky); g.lineTo(kx + .25 * u, ky); g.quadraticCurveTo(kx + s2 * .6 * u + sw2 * .5, ky + tl * .5, kx + s2 * (.9 + (s2 > 0 ? .3 : 0)) * u + sw2 + .5 * u, ky + tl * (s2 > 0 ? 1 : .85)); g.lineTo(kx + s2 * (.9 + (s2 > 0 ? .3 : 0)) * u + sw2 - .4 * u, ky + tl * (s2 > 0 ? 1 : .85) - .3 * u); g.quadraticCurveTo(kx + s2 * .2 * u + sw2 * .5, ky + tl * .5, kx - .25 * u, ky); g.closePath(); }, c, kx - u, kx + 2 * u, { lw: .2 });
      cloth(g, () => { g.beginPath(); g.ellipse(kx, ky, .55 * u, .5 * u, 0, 0, 7); }, c, kx - u, kx + u, { sheen: 1, lw: .2 }); }
  }
  // a coat or jacket over everything; a long one swings like a skirt below the waist. WARDROBE: tailoring: notched, peaked,
  // satin or shawl lapels, single or double-breasted (buttons in two columns), a waistcoat (no sleeves, the shirt's show),
  // a pocket square, a trench's or a robe's belt tied at the waist; quilting, tweed, a kimono's wide sleeves
  if (outer) {
    const k = outer.kind, long = outer.len === 'long', vest = outer.vest, cape = k === 'cape', bot = long ? Math.min(feet - 6 * u, ny0 + (feet - ny0) * .76) : vest ? waistY + 2.6 * u : k === 'shrug' ? bustY + 3 * u : hipY + 2 * u, wide = k === 'fur' || k === 'puffer' || k === 'shearling' ? 1.16 : cape ? 1.22 : 1.08;
    const top1 = vest ? shY + .6 * u : shY - .5 * u, gk1 = k2 => k2 < 6 ? 1 + (wide - 1) * .4 : k2 < 16 ? lerp(1 + (wide - 1) * .4, cape ? 1.3 : vest ? 1.02 : 1.1, (k2 - 6) / 10) : cape ? 1.34 : vest ? 1.04 : 1.12;
    const coat = torso(top1, long ? waistY + .4 * u : bot, vest ? .3 * u : .45 * u, vest ? (k2 => k2 < 4 ? .78 : gk1(k2)) : gk1);
    const paint = () => { cloth(g, coat, outer.c, bx0, bx1, { sheen: outer.sheen }); surface(g, coat, { ...outer, texture: outer.texture || (k === 'quilted' || k === 'puffer' ? 'quilted' : null) }, bx0 - 2 * u, shY - u, bx1 + 2 * u, bot, 1.6 * u); if (long) skirt({ c: outer.c, hem: (bot - ny0) / (feet - ny0) * .8 + .2, pat: outer.pat, patC: outer.patC, sheen: outer.sheen }, waistY, bot, k === 'kimono' ? 1.3 : 1.15, true); };
    const gap = outer.open && !back && !side ? (vest ? 0 : k === 'robe' || k === 'kimono' ? 1.2 : 1.7) * u : 0;
    if (gap) { g.save(); g.beginPath(); g.rect(cx - 50 * u, 0, 50 * u - gap, 1e4); g.rect(cx + gap, 0, 50 * u, 1e4); g.clip('evenodd'); paint(); g.restore(); } else paint();
    if (!back && !side && !cape && k !== 'fur') { // the front: lapels, the opening, the buttons
      const sat = outer.lapels === 'satin', shawl = outer.lapels === 'shawl' || k === 'robe' || k === 'kimono' || k === 'cardigan', lc = outer.lapC || (sat ? (lum(outer.c) < .3 ? outer.c : '#1d1a1c') : outer.c), vy = vest ? bustY + 3.2 * u : outer.db ? bustY + 1.2 * u : bustY + 2.6 * u;
      if (vest) { cloth(g, poly(g, [[cx - 2.6 * u, top1 - .2 * u], [cx + 2.6 * u, top1 - .2 * u], [cx, vy]]), spec.top?.c || '#f4f0e8', cx - 3 * u, cx + 3 * u, { lw: .25 });
        g.strokeStyle = rgb(outer.c, .62, .7); g.lineWidth = .3 * u; g.beginPath(); g.moveTo(cx - 2.6 * u, top1); g.lineTo(cx, vy); g.lineTo(cx + 2.6 * u, top1); g.moveTo(cx, vy); g.lineTo(cx, bot - .4 * u); g.stroke();
        g.fillStyle = rgb(outer.c, lum(outer.c) < .3 ? 1.8 : .55); for (let y = vy + .9 * u; y < bot - .8 * u; y += 1.5 * u) { g.beginPath(); g.arc(cx + .3 * u, y, .26 * u, 0, 7); g.fill(); }
        cloth(g, poly(g, [[cx - 3 * u, bot - .6 * u], [cx, bot - .6 * u], [cx - .6 * u, bot + 1 * u]]), outer.c, cx - 3 * u, cx, { lw: .2 }); cloth(g, poly(g, [[cx, bot - .6 * u], [cx + 3 * u, bot - .6 * u], [cx + .6 * u, bot + 1 * u]]), outer.c, cx, cx + 3 * u, { lw: .2 }); }
      else { const ox = outer.db ? 1.3 * u : gap;
        if (!outer.open || outer.db) { g.strokeStyle = rgb(outer.c, .6, .75); g.lineWidth = .3 * u; g.beginPath(); g.moveTo(cx + ox, vy); g.lineTo(cx + ox, bot - .2 * u); g.stroke(); // the closed front, and its buttons
          g.fillStyle = rgb(outer.c, lum(outer.c) < .3 ? 2 : .55); for (const [bx, by] of outer.db ? [[-1.4, 1.2], [1.4, 1.2], [-1.4, 3.4], [1.4, 3.4], [-1.4, 5.6], [1.4, 5.6]] : [[0, 2], [0, 4.6]]) { if (vy + by * u > bot - .6 * u) continue; g.beginPath(); g.arc(cx + (outer.db ? bx * u + .3 * u : ox + .8 * u), vy + by * u, .28 * u, 0, 7); g.fill(); } }
        for (const s2 of [-1, 1]) { // a lapel each side: from the collar down to the opening (a notch where the collar meets it; none on a shawl)
          const nx = cx + s2 * (outer.db ? 4.4 : 4.1) * u, lp = shawl ? [[cx + s2 * 1.9 * u, shY - .6 * u], [cx + s2 * 3.4 * u, shY + .6 * u], [nx, shY + 3.6 * u], [cx + s2 * (gap ? gap / u + .3 : .6) * u + (outer.db && s2 > 0 ? ox : 0), vy]]
            : [[cx + s2 * 1.9 * u, shY - .6 * u], [cx + s2 * 3.6 * u, shY + .5 * u], [cx + s2 * 3.2 * u, shY + 1.8 * u], [nx + s2 * (sat || outer.db ? .9 : 0) * u, shY + (sat || outer.db ? 1.5 : 2.4) * u], [nx, shY + 3.4 * u], [cx + s2 * (gap ? gap / u + .3 : .6) * u + (outer.db && s2 > 0 ? ox : 0), vy]];
          const lpath = () => { g.beginPath(); g.moveTo(lp[0][0], lp[0][1]); for (let i = 1; i < lp.length; i++) g.lineTo(lp[i][0], lp[i][1]); g.lineTo(cx + s2 * (gap || .4 * u), shY + 1.2 * u); g.closePath(); };
          cloth(g, lpath, lc, cx + s2 * 1 * u, nx, { sheen: sat || outer.sheen, lw: .25 }); if (sat) { g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.moveTo(lp[1][0], lp[1][1]); g.lineTo(lp[lp.length - 2][0], lp[lp.length - 2][1]); g.lineTo(lp[lp.length - 2][0] - s2 * .4 * u, lp[lp.length - 2][1] + .4 * u); g.lineTo(lp[1][0] - s2 * .4 * u, lp[1][1] + .3 * u); g.fill(); } }
        if (outer.square && !outer.db) { const px = cx + 3.6 * u, py = bustY + .4 * u; g.fillStyle = outer.square; g.beginPath(); g.moveTo(px - .9 * u, py); g.lineTo(px - .3 * u, py - .9 * u); g.lineTo(px + .2 * u, py - .3 * u); g.lineTo(px + .8 * u, py - .8 * u); g.lineTo(px + 1 * u, py); g.closePath(); g.fill(); }
        if (['blazer', 'suit_jacket', 'double_breasted', 'blazer_db', 'tuxedo', 'dinner_jacket', 'peacoat', 'barn_jacket', 'shirt_jacket'].includes(k)) { g.strokeStyle = rgb(outer.c, lum(outer.c) < .3 ? 1.7 : .66, .55); g.lineWidth = .22 * u; g.beginPath(); for (const s2 of [-1, 1]) { g.moveTo(cx + s2 * 2.6 * u, hipY - .6 * u); g.lineTo(cx + s2 * 5.2 * u, hipY - .8 * u); } g.stroke(); } } } // the pocket flaps
    if (k === 'fur' || k === 'shearling') { g.fillStyle = rgb(k === 'shearling' ? '#efe4cf' : outer.c, 1.12, .7); for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; g.beginPath(); g.arc(cx + Math.cos(a) * B.sh * .8 * u, shY + 1 * u + Math.abs(Math.sin(a)) * 1.5 * u, .9 * u, 0, 7); g.fill(); } }
    if (outer.belt && (outer.open === false || k === 'trench' || k === 'robe' || k === 'kimono')) waistband({ t: k === 'robe' || k === 'kimono' ? 'tie' : 'belt', c: outer.c, c2: k === 'trench' ? rgb(outer.c, .7) : null });
  }
  if (spec.jewel && !back) jewel(g, spec.jewel, cx, shY, u, side);
  // LOOK: the soft shade the chin throws down the neck (form, not outline)
  if (LOOK.on && !LOOK.off('people') && !back) { const nx = cx + (side ? .3 * u : 0);
    const nw = B.neck * u * (side ? .9 : 1) * .96; // (a plain rectangle the neck's width: the head is painted over its top, the collar or the body's own fill below)
    const CG = g.createLinearGradient(0, ny - 3.2 * u, 0, shY + .6 * u); CG.addColorStop(0, 'rgba(96,40,36,.26)'); CG.addColorStop(.4, 'rgba(96,40,36,.08)'); CG.addColorStop(1, 'rgba(96,40,36,0)');
    g.fillStyle = CG; g.fillRect(nx - nw, ny - 3.2 * u, nw * 2, shY - ny + 3.8 * u); if (side) { g.fillStyle = 'rgba(96,40,36,.1)'; g.fillRect(nx + .1 * u, ny - 3.2 * u, nw * .9, shY - ny + 3 * u); }
  }
  // the arms in front of the body
  for (const ar of arms) if (!behind(ar)) drawArm(ar);
  // WARDROBE: a sweater over the shoulders, the sleeves knotted loosely at the chest (from behind, its body down the back);
  // a shawl: a soft drape round the shoulders, its ends falling in front
  if (spec.knit && !seated || spec.knit && seated && !back) { const K = spec.knit, c = K.c, kp = { ...K, texture: K.t === 'shawl' ? null : 'ribbed' }, sl = .95 * u;
    if (back) { const p = torso(shY - .7 * u, bustY + (K.t === 'shawl' ? 9 : 5.5) * u, .55 * u, 1.05); cloth(g, p, c, bx0, bx1); surface(g, p, kp, bx0, shY - u, bx1, bustY + 9 * u, 1.4 * u);
      if (K.t !== 'shawl') { g.strokeStyle = rgb(c, .7, .55); g.lineWidth = .2 * u; const [l, r] = edges(bustY + 5 * u); g.beginPath(); g.moveTo(l, bustY + 4.4 * u); g.lineTo(r, bustY + 4.4 * u); g.stroke(); } }
    else if (side) { const x0 = c0 - 2.6 * u, x1 = c0 + 3.2 * u, roll = () => { g.beginPath(); g.ellipse((x0 + x1) / 2, shY + .2 * u, (x1 - x0) / 2 + .5 * u, 1.3 * u, -.08, 0, 7); }; cloth(g, roll, c, x0, x1); surface(g, roll, kp, x0, shY - 2 * u, x1, shY + 2 * u, 1.4 * u);
      const p = tube(g, [[x1 - .6 * u, shY + .6 * u], [x1 + .4 * u, bustY + 1 * u], [x1, bustY + 4.4 * u]], [sl, sl * .95, sl * .9]); cloth(g, p, c, x1 - 2 * u, x1 + 2 * u); }
    else if (K.t === 'shawl') { const sh = () => { g.beginPath(); g.moveTo(bx0 - .6 * u, shY + 2.6 * u); g.quadraticCurveTo(bx0, shY - 1.2 * u, cx, shY - 1.2 * u); g.quadraticCurveTo(bx1, shY - 1.2 * u, bx1 + .6 * u, shY + 2.6 * u); g.lineTo(cx + 3.4 * u, bustY + 6 * u); g.lineTo(cx + 1.6 * u, bustY + 6.4 * u); g.quadraticCurveTo(cx + 1.4 * u, shY + 3 * u, cx, shY + 1.6 * u); g.quadraticCurveTo(cx - 1.4 * u, shY + 3 * u, cx - 1.6 * u, bustY + 6.4 * u); g.lineTo(cx - 3.4 * u, bustY + 6 * u); g.closePath(); };
      cloth(g, sh, c, bx0, bx1, { sheen: 1 }); surface(g, sh, K, bx0, shY - 2 * u, bx1, bustY + 7 * u, 1.4 * u); }
    else { // the body of it hangs down the back; from the front only its roll on top of each shoulder shows, then the sleeves, round
      // as arms, come over the shoulders and cross to a loose knot on the chest, the ribbed cuffs hanging
      for (const s2 of [-1, 1]) { const a = [cx + s2 * (B.sh - .4) * u, shY + 1.2 * u], b = [cx + s2 * 2.6 * u, shY - .9 * u], p = tube(g, [a, lerp2(a, b, .5), b], [sl * 1.1, sl * 1.15, sl]); round(g, p, c, a, b, sl * 1.1); }
      const kx = cxAt(bustY) + .3 * u, ky = bustY - 1 * u;
      for (const s2 of [-1, 1]) { const a = [cx + s2 * (B.sh - 1.2) * u, shY + .2 * u], m2 = [cx + s2 * 3.6 * u, shY + 3.2 * u], b = [kx + s2 * .8 * u, ky], p = tube(g, [a, m2, b], [sl * 1.05, sl * .98, sl * .88]); round(g, p, c, a, b, sl * 1.05); textureOn(g, p, 'ribbed', c, null, cx - 8 * u, shY - u, cx + 8 * u, ky + u, 1.4 * u); if (K.pat) printOn(g, p, K.pat, K.patC, cx - 8 * u, shY - u, cx + 8 * u, ky + u, 1.4 * u, c); }
      for (const s2 of [-1, 1]) { const e = [kx + s2 * 1.3 * u + swishK(s2), ky + 3.4 * u], a = [kx + s2 * .2 * u, ky + .2 * u], p = tube(g, [a, [kx + s2 * .8 * u, ky + 1.7 * u], e], [sl * .82, sl * .78, sl * .72]); round(g, p, c, a, e, sl * .8);
        const r0 = lerp2(a, e, .72); round(g, tube(g, [r0, e], [sl * .84, sl * .8]), c, r0, e, sl * .85, { dim: 1.06 }); textureOn(g, tube(g, [r0, e], [sl * .84, sl * .8]), 'ribbed', c, null, kx - 3 * u, ky, kx + 3 * u, e[1] + u, 1.1 * u); }
      round(g, () => { g.beginPath(); g.ellipse(kx, ky, 1.15 * u, .9 * u, .1, 0, 7); }, c, [kx - u, ky], [kx + u, ky], 1.1 * u); } }
  function swishK(s2) { return gait ? -B.sway * .5 * amp * u * Math.sin(ph - .5) * s2 * .3 : 0; }
  if (spec.bag) bagOn(g, spec.bag, { cx, shY, hipY, waistY, shW: B.sh * u, hiW: B.hi * u, u, side, back, hands: out.hands });
  out.hold = arms.find(a => a.held) ? out.hands[1] : null;
}
// WARDROBE: a frill: a band of cloth hanging from a curve (a quadratic through [a, m, b]), fluted, its lower edge in scallops
function frill(g, c, [a, m, b], d, u, L0) {
  const q = t => [(1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * m[0] + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * m[1] + t * t * b[1]];
  const n = Math.max(4, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / (1.25 * u)));
  const path = () => { g.beginPath(); let p = q(0); g.moveTo(p[0], p[1] - .15 * u); for (let i = 1; i <= 16; i++) { p = q(i / 16); g.lineTo(p[0], p[1] - .15 * u); } g.lineTo(p[0] + .3 * u, p[1] + d * .7);
    for (let i = n; i > 0; i--) { const p1 = q(i / n), p0 = q((i - 1) / n); g.quadraticCurveTo((p1[0] + p0[0]) / 2, (p1[1] + p0[1]) / 2 + d * 1.45, p0[0] + (i === 1 ? -.3 * u : 0), p0[1] + d * .7); } g.closePath(); };
  cloth(g, path, c, Math.min(a[0], b[0]), Math.max(a[0], b[0]), { sheen: L0?.sheen, lw: .2 });
  if (L0?.pat) printOn(g, path, L0.pat, L0.patC, Math.min(a[0], b[0]) - u, Math.min(a[1], m[1]) - u, Math.max(a[0], b[0]) + u, Math.max(a[1], b[1]) + d * 2, 1.4 * u, c);
  const dk = lum(c) < .25; g.save(); path(); g.clip(); g.lineWidth = .2 * u;
  for (let i = 0; i <= n; i++) { const p = q(i / n), p2 = q(Math.min(1, (i + .5) / n)); g.strokeStyle = rgb(c, dk ? .5 : .68, .55); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0] + (p[0] - m[0]) * .02, p[1] + d * .8); g.stroke();
    g.strokeStyle = rgb(c, dk ? 2 : 1.22, .5); g.beginPath(); g.moveTo(p2[0], p2[1] + .2 * u); g.lineTo(p2[0], p2[1] + d * 1.1); g.stroke(); }
  g.restore();
}
// WARDROBE: hats and things on the head, over the painted head: drawn the same way for a walking figure and a portrait. The
// crown of the head is at y = T, the head is hw either side of cx, u is a hundredth of the standing height (a portrait passes its
// own, so a hat is the same shape at any size). A wide straw sunhat, a boater, a panama, a fedora, a cap, a tennis visor, a silk
// scarf (knotted under the chin) or a headscarf (knotted at the nape), an Alice band, a beret, a bucket hat, a cloche, a turban,
// a big bow, flowers, a beanie, sunglasses pushed up.
const HATC = { sunhat: '#e8d3a0', boater: '#ead9a8', panama: '#efe4c8', fedora: '#8a7a68', trilby: '#6a5e54', cap: '#1f2e52', visor: '#f6f2ea', scarf: '#c9617a', headscarf: '#c9617a', headband: '#1d1a1c', beret: '#1d1a1c', bucket: '#efe8da', cloche: '#d8c8a8', turban: '#f2ece0', bow: '#1d1a1c', flower_crown: '#f4a0b8', beanie: '#c8b8a0', sunglasses_up: '#2a2220' };
const STRAW = new Set(['sunhat', 'boater', 'panama']);
// a hat for outdoors comes off indoors (a sun hat at a dinner table, a cap at the bar); scarves, headbands and crowns stay
const OUT_HATS = new Set(['sunhat', 'boater', 'panama', 'fedora', 'trilby', 'bucket', 'cap', 'visor', 'beanie', 'beret']);
export const hatsOff = (layers, indoors) => !indoors || !layers.some(l => l.k === 'head' && OUT_HATS.has(l.type)) ? layers : layers.filter(l => !(l.k === 'head' && OUT_HATS.has(l.type)));
export function drawHat(g, h, cx, T, hw, u, dir, portrait) {
  if (!h) return; const t = h.t, c = h.c || HATC[t] || '#e8d8b0', side = dir === 'side', back = dir === 'back', dk = lum(c) < .3, straw = STRAW.has(t) && !h.c || ['#e8d3a0', '#ead9a8', '#efe4c8'].includes(h.c);
  const fill = (path, col, x0, x1, opts = {}) => { cloth(g, path, col, x0, x1, { lw: .22 * u, ...opts }); };
  const lw = .22 * u, f = side ? .7 * u : 0; // in profile the face is to the right
  const ell = (x, y, rx, ry, a = 0) => () => { g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, 7); };
  const weave = (path, x0, y0, x1, y1) => { if (!straw) return; g.save(); path(); g.clip(); g.lineWidth = Math.max(.15, .12 * u); for (let y = y0; y < y1; y += .45 * u) { g.strokeStyle = (y / (.45 * u)) % 2 < 1 ? 'rgba(150,110,50,.22)' : 'rgba(255,250,230,.3)'; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y + .1 * u); g.stroke(); } g.restore(); };
  const ring = (x, y, rx, ry) => { if (!straw) return; g.lineWidth = Math.max(.15, .12 * u); for (const k of [.62, .78, .9]) { g.strokeStyle = 'rgba(150,110,50,.25)'; g.beginPath(); g.ellipse(x, y, rx * k, ry * k, 0, 0, 7); g.stroke(); } };
  const band = (x0, x1, y0, y1, col) => fill(() => { g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2, y0 + .5 * u, x1, y0); g.lineTo(x1, y1); g.quadraticCurveTo((x0 + x1) / 2, y1 + .5 * u, x0, y1); g.closePath(); }, col, x0, x1);
  const shade = (y, rx) => { if (back) return; const G = g.createRadialGradient(cx + f, y, .2 * u, cx + f, y, rx); G.addColorStop(0, 'rgba(60,30,30,.2)'); G.addColorStop(1, 'rgba(60,30,30,0)'); g.fillStyle = G; g.save(); g.translate(cx + f, y); g.scale(1, .4); g.translate(-cx - f, -y); g.fillRect(cx + f - rx, y - rx, rx * 2, rx * 2); g.restore(); };
  if (t === 'sunhat' || t === 'boater' || t === 'panama' || t === 'fedora' || t === 'trilby' || t === 'bucket') {
    const W = { sunhat: 2.25, boater: 1.6, panama: 1.75, fedora: 1.7, trilby: 1.45, bucket: 1.35 }[t], by = T + ({ sunhat: 4.6, boater: 3, panama: 3.6, fedora: 3.6, trilby: 3.4, bucket: 3.8 }[t]) * u, rx = hw * W * (side ? .95 : 1), ry = ({ sunhat: 2.6, boater: 1.45, panama: 1.6, fedora: 1.5, trilby: 1.3, bucket: 1.5 }[t]) * u, bx = cx + (side ? .7 * u : 0);
    if (t === 'sunhat') shade(by + ry + 1.4 * u, hw * 1.1);
    // the brim: a disc seen from a little above (a bucket hat's turns down; a fedora's dips at the front)
    const brim = t === 'bucket' ? () => { g.beginPath(); g.moveTo(bx - hw * 1.02, by - .6 * u); g.lineTo(bx + hw * 1.02, by - .6 * u); g.lineTo(bx + rx, by + ry); g.quadraticCurveTo(bx, by + ry * 2, bx - rx, by + ry); g.closePath(); }
      : t === 'fedora' || t === 'trilby' ? () => { g.beginPath(); g.ellipse(bx, by, rx, ry, 0, Math.PI, 0); g.quadraticCurveTo(bx + rx * .5, by + ry * (back ? .9 : 1.6), bx, by + ry * (back ? .9 : 1.5)); g.quadraticCurveTo(bx - rx * .5, by + ry * (back ? .9 : 1.6), bx - rx, by); g.closePath(); } : ell(bx, by, rx, ry);
    fill(brim, c, bx - rx, bx + rx, { sheen: !straw }); ring(bx, by, rx, ry);
    if (!back) { g.save(); brim(); g.clip(); const G = g.createLinearGradient(0, by, 0, by + ry * 1.6); G.addColorStop(0, 'rgba(255,255,255,0)'); G.addColorStop(1, rgb(c, .7, .45)); g.fillStyle = G; g.fillRect(bx - rx, by, rx * 2, ry * 2); g.restore(); } // the near edge
    // the crown: a dome (sunhat, bucket), flat-topped with straight sides (boater), pinched (panama, fedora)
    const ch = ({ sunhat: 5.2, boater: 3.4, panama: 4.4, fedora: 4.6, trilby: 4, bucket: 4.4 }[t]) * u, cw = hw * ({ sunhat: .98, boater: 1.02, panama: .98, fedora: .96, trilby: .92, bucket: 1 }[t]), cxx = bx - (side ? .6 * u : 0), y0 = by - .3 * u;
    const crown = t === 'boater' ? () => { g.beginPath(); g.moveTo(cxx - cw, y0); g.lineTo(cxx - cw, y0 - ch); g.ellipse(cxx, y0 - ch, cw, .9 * u, 0, Math.PI, 0); g.lineTo(cxx + cw, y0); g.ellipse(cxx, y0, cw, .9 * u, 0, 0, Math.PI); g.closePath(); }
      : t === 'panama' || t === 'fedora' || t === 'trilby' ? () => { g.beginPath(); g.moveTo(cxx - cw, y0); g.bezierCurveTo(cxx - cw * 1.02, y0 - ch * .7, cxx - cw * .85, y0 - ch, cxx - cw * .4, y0 - ch * .96); g.quadraticCurveTo(cxx, y0 - ch * .72, cxx + cw * .4, y0 - ch * .96); g.bezierCurveTo(cxx + cw * .85, y0 - ch, cxx + cw * 1.02, y0 - ch * .7, cxx + cw, y0); g.ellipse(cxx, y0, cw, .9 * u, 0, 0, Math.PI); g.closePath(); }
      : () => { g.beginPath(); g.moveTo(cxx - cw, y0); g.bezierCurveTo(cxx - cw * 1.05, y0 - ch * .9, cxx - cw * .5, y0 - ch * 1.05, cxx, y0 - ch); g.bezierCurveTo(cxx + cw * .5, y0 - ch * 1.05, cxx + cw * 1.05, y0 - ch * .9, cxx + cw, y0); g.ellipse(cxx, y0, cw, .9 * u, 0, 0, Math.PI); g.closePath(); };
    fill(crown, c, cxx - cw, cxx + cw); weave(crown, cxx - cw, y0 - ch * 1.1, cxx + cw, y0 + u);
    if (t === 'boater') fill(ell(cxx, y0 - ch, cw, .9 * u), c, cxx - cw, cxx + cw);
    const bc = h.c2 || (t === 'sunhat' ? '#1d1a1c' : t === 'boater' ? '#1f2e52' : t === 'panama' ? '#2a2220' : t === 'bucket' ? null : '#2a2220');
    if (bc) { band(cxx - cw - .05 * u, cxx + cw + .05 * u, y0 - (t === 'boater' ? 1.5 : 1.2) * u, y0 + .2 * u, bc); if (t === 'boater' || t === 'sunhat') { if (!back) fill(ell(cxx + cw * (side ? -.6 : .75), y0 - .5 * u, .9 * u, .6 * u, .4), bc, cxx, cxx + cw); } }
    return; }
  if (t === 'cap' || t === 'visor') { // a dome and a bill (a visor: only the band and the bill)
    const y0 = T + 3.4 * u, cw = hw * .98;
    if (t === 'cap') { fill(() => { g.beginPath(); g.moveTo(cx - cw, y0); g.bezierCurveTo(cx - cw * 1.04, T - 1 * u, cx + cw * 1.04, T - 1 * u, cx + cw, y0); g.closePath(); }, c, cx - cw, cx + cw); if (!side) { g.strokeStyle = rgb(c, .7, .5); g.lineWidth = lw; g.beginPath(); g.moveTo(cx, T - .3 * u); g.lineTo(cx, y0); g.moveTo(cx - cw * .1, T - .2 * u); g.quadraticCurveTo(cx - cw * .55, T + .6 * u, cx - cw * .75, y0); g.moveTo(cx + cw * .1, T - .2 * u); g.quadraticCurveTo(cx + cw * .55, T + .6 * u, cx + cw * .75, y0); g.stroke(); g.fillStyle = rgb(c, .8); g.beginPath(); g.arc(cx, T - .45 * u, .35 * u, 0, 7); g.fill(); } }
    else band(cx - cw, cx + cw, y0 - 1 * u, y0 + .2 * u, c);
    const bill = side ? ell(cx + cw * .9, y0 + .1 * u, hw * .75, .6 * u, .05) : back ? null : () => { g.beginPath(); g.moveTo(cx - hw * .82, y0 - .2 * u); g.quadraticCurveTo(cx, y0 - .9 * u, cx + hw * .82, y0 - .2 * u); g.quadraticCurveTo(cx + hw * .7, y0 + 1.9 * u, cx, y0 + 2.1 * u); g.quadraticCurveTo(cx - hw * .7, y0 + 1.9 * u, cx - hw * .82, y0 - .2 * u); g.closePath(); };
    if (bill) { if (!back) shade(y0 + 2.2 * u, hw * .8); fill(bill, h.c2 || c, cx - hw, cx + hw * 1.6, { sheen: t === 'visor' }); }
    return; }
  if (t === 'scarf' || t === 'headscarf') { // silk over the hair: under the chin (Grace Kelly in the convertible) or knotted at the nape
    const under = t === 'scarf', fy = T + 9 * u, cw = hw * 1.08, chin = T + 13.5 * u;
    const cl = back ? () => { g.beginPath(); g.moveTo(cx - cw, T + 5 * u); g.bezierCurveTo(cx - cw * 1.08, T - 1.3 * u, cx + cw * 1.08, T - 1.3 * u, cx + cw, T + 5 * u); g.quadraticCurveTo(cx + cw * .9, T + 10.5 * u, cx, T + 11.5 * u); g.quadraticCurveTo(cx - cw * .9, T + 10.5 * u, cx - cw, T + 5 * u); g.closePath(); }
      : side ? () => { g.beginPath(); g.moveTo(cx - cw * .95, T + 9 * u); g.bezierCurveTo(cx - cw * 1.15, T - 1 * u, cx + cw * 1.1, T - 1.4 * u, cx + cw * .95, T + 3 * u); g.quadraticCurveTo(cx + cw * .2, T + 3.4 * u, under ? cx + cw * .1 : cx - cw * .1, under ? chin - 2 * u : T + 7 * u); g.quadraticCurveTo(cx - cw * .4, T + 9.5 * u, cx - cw * .95, T + 9 * u); g.closePath(); }
      : under ? () => { g.beginPath(); g.moveTo(cx - cw, T + 6 * u); g.bezierCurveTo(cx - cw * 1.1, T - 1.4 * u, cx + cw * 1.1, T - 1.4 * u, cx + cw, T + 6 * u); g.quadraticCurveTo(cx + cw * 1.05, chin - 3 * u, cx + cw * .55, chin - 1.2 * u); g.lineTo(cx + cw * .5, chin - 2 * u); g.quadraticCurveTo(cx + cw * .78, fy, cx + cw * .7, T + 4.2 * u); g.quadraticCurveTo(cx, T + 2.4 * u, cx - cw * .7, T + 4.2 * u); g.quadraticCurveTo(cx - cw * .78, fy, cx - cw * .5, chin - 2 * u); g.lineTo(cx - cw * .55, chin - 1.2 * u); g.quadraticCurveTo(cx - cw * 1.05, chin - 3 * u, cx - cw, T + 6 * u); g.closePath(); }
      : () => { g.beginPath(); g.moveTo(cx - cw * 1.04, T + 8 * u); g.bezierCurveTo(cx - cw * 1.16, T - 1.4 * u, cx + cw * 1.16, T - 1.4 * u, cx + cw * 1.04, T + 8 * u); g.lineTo(cx + cw * .86, T + 8.2 * u); g.bezierCurveTo(cx + cw * .9, T + 3.4 * u, cx + cw * .4, T + 2.4 * u, cx, T + 2.6 * u); g.bezierCurveTo(cx - cw * .4, T + 2.4 * u, cx - cw * .9, T + 3.4 * u, cx - cw * .86, T + 8.2 * u); g.closePath(); }; // (tied at the nape: from the front, a frame of silk from the hairline back)
    fill(cl, c, cx - cw, cx + cw, { sheen: 1 }); printOn(g, cl, h.pat, h.patC, cx - cw, T - 2 * u, cx + cw, chin, 1.6 * u, c);
    g.save(); cl(); g.clip(); g.strokeStyle = rgb(c, .72, .45); g.lineWidth = lw; g.beginPath(); for (const k of [-.5, 0, .5]) { g.moveTo(cx + k * cw, T); g.quadraticCurveTo(cx + k * cw * 1.3, T + 3 * u, cx + k * cw * 1.6, T + 5 * u); } g.stroke(); g.restore();
    const knot = (x, y, dn) => { fill(ell(x, y, .9 * u, .7 * u), c, x - u, x + u, { sheen: 1 }); for (const s2 of [-1, 1]) fill(() => { g.beginPath(); g.moveTo(x - .3 * u, y); g.lineTo(x + .3 * u, y); g.lineTo(x + s2 * 1.1 * u + .5 * u, y + dn); g.lineTo(x + s2 * 1.1 * u - .5 * u, y + dn - .3 * u); g.closePath(); }, c, x - 2 * u, x + 2 * u); };
    if (under && !back) knot(cx + (side ? cw * .15 : .3 * u), chin - 1 * u, 2.4 * u); else if (!under && (back || side)) knot(side ? cx - cw * .95 : cx, side ? T + 7.5 * u : T + 6.5 * u, 3.4 * u);
    return; }
  if (t === 'headband') { const y0 = T + 2.2 * u, w = .75 * u; if (back) return; fill(() => { g.beginPath(); g.moveTo(cx - hw * 1.0, y0 + 3.2 * u); g.bezierCurveTo(cx - hw * .9, y0 - 1.6 * u, cx + hw * .9, y0 - 1.6 * u, cx + hw * 1.0, y0 + 3.2 * u); g.lineTo(cx + hw * 1.0 - w, y0 + 3.4 * u); g.bezierCurveTo(cx + hw * .8, y0 - 1.6 * u + w * 1.4, cx - hw * .8, y0 - 1.6 * u + w * 1.4, cx - hw * 1.0 + w, y0 + 3.4 * u); g.closePath(); }, c, cx - hw, cx + hw, { sheen: 1 }); return; }
  if (t === 'bow') { const x = back ? cx : side ? cx - hw * .7 : cx + hw * .6, y = back ? T + 5.5 * u : T + 1.2 * u, s = 1.5 * u; for (const s2 of [-1, 1]) fill(() => { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + s2 * s * 1.5, y - s * 1.3, x + s2 * s * 1.6, y); g.quadraticCurveTo(x + s2 * s * 1.4, y + s, x, y); g.closePath(); }, c, x - 2 * s, x + 2 * s, { sheen: 1 }); fill(ell(x, y, .5 * u, .55 * u), c, x - u, x + u); return; }
  if (t === 'beret') { fill(ell(cx - (side ? .8 * u : .6 * u), T + 1.4 * u, hw * 1.22, 2.2 * u, -.12), c, cx - hw * 1.3, cx + hw * 1.3); g.fillStyle = rgb(c, .7); g.fillRect(cx - .15 * u, T - 1.3 * u, .3 * u, .8 * u); return; }
  if (t === 'cloche' || t === 'beanie' || t === 'turban') { const lo = t === 'cloche' ? 6.2 : t === 'beanie' ? 4.8 : 5.4, cw = hw * (t === 'turban' ? 1.12 : 1.05);
    const dome = () => { g.beginPath(); g.moveTo(cx - cw, T + lo * u); g.bezierCurveTo(cx - cw * 1.08, T - 1.8 * u, cx + cw * 1.08, T - 1.8 * u, cx + cw, T + lo * u); g.quadraticCurveTo(cx, T + (lo - 1.4) * u, cx - cw, T + lo * u); g.closePath(); };
    fill(dome, c, cx - cw, cx + cw, { sheen: t === 'turban' }); printOn(g, dome, h.pat, h.patC, cx - cw, T - 2 * u, cx + cw, T + lo * u, 1.4 * u, c);
    g.save(); dome(); g.clip(); g.strokeStyle = rgb(c, .7, .5); g.lineWidth = lw * 1.2; g.beginPath();
    if (t === 'turban') for (const k of [-.6, -.2, .2, .6]) { g.moveTo(cx - cw, T + (lo - 1) * u + k * u * 2); g.quadraticCurveTo(cx, T + (k * 3 - 1) * u, cx + cw, T + (lo - 1) * u - k * u * 2); }
    else if (t === 'beanie') { for (let x = cx - cw; x < cx + cw; x += .5 * u) { g.moveTo(x, T + (lo - 1.6) * u); g.lineTo(x, T + lo * u); } }
    else { g.moveTo(cx - cw, T + (lo - 1.2) * u); g.quadraticCurveTo(cx, T + (lo - 2.4) * u, cx + cw, T + (lo - 1.2) * u); }
    g.stroke(); g.restore(); return; }
  if (t === 'flower_crown') { if (back) return; for (let i = -4; i <= 4; i++) { const a = i / 4, x = cx + a * hw * .95, y = T + 2.4 * u + a * a * 2.4 * u, r = .7 * u; g.fillStyle = ['#f4a0b8', '#fbf4e8', '#f2c860', '#e88aa0'][(i + 4) % 4]; for (let p = 0; p < 5; p++) { g.beginPath(); g.arc(x + Math.cos(p * 1.26) * r * .6, y + Math.sin(p * 1.26) * r * .6, r * .5, 0, 7); g.fill(); } g.fillStyle = '#e8b040'; g.beginPath(); g.arc(x, y, r * .3, 0, 7); g.fill(); } return; }
  if (t === 'sunglasses_up' && !back) { for (const s2 of side ? [1] : [-1, 1]) fill(ell(cx + (side ? 1.4 * u : s2 * 1.5 * u), T + 1.8 * u, 1.3 * u, .8 * u), c, cx - 3 * u, cx + 3 * u, { sheen: 1 }); return; }
}
const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// GLAM: a bag, worn the way that kind is worn: a shoulder bag on its strap at the hip, a tote over the shoulder,
// a clutch in the hand, a straw basket on the arm
function bagOn(g, b, o) {
  const { cx, shY, hipY, waistY, shW, hiW, u, side, back, hands } = o, s = back ? -1 : 1, c = b.c, edge = rgb(c, .62, .7);
  const rr = (x, y, w, h, r) => () => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  if (b.t === 'handbag' || b.t === 'case') { const [hx, hy] = hands[1] || [cx + s * (hiW + 1.4 * u), hipY], cs = b.t === 'case', w = (cs ? 4.6 : 3.4) * u, h = (cs ? 3.2 : 2.6) * u, x = hx - w / 2 + (side ? .6 * u : 0), y = hy + (cs ? .9 : .7) * u; // carried by its handle
    g.strokeStyle = rgb(c, .7); g.lineWidth = .3 * u; g.beginPath(); g.moveTo(x + w * .3, y); g.quadraticCurveTo(hx, hy - 1.2 * u, x + w * .7, y); g.stroke();
    const bp = () => { g.beginPath(); g.moveTo(x + (cs ? 0 : .4 * u), y); g.lineTo(x + w - (cs ? 0 : .4 * u), y); g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.closePath(); }; cloth(g, bp, c, x, x + w, { sheen: 1, lw: .25 });
    g.strokeStyle = edge; g.lineWidth = .18 * u; g.beginPath(); g.moveTo(x + .2 * u, y + h * .35); g.lineTo(x + w - .2 * u, y + h * .35); g.stroke(); g.fillStyle = '#e8c25a'; g.fillRect(hx - .3 * u + (side ? .6 * u : 0), y + h * .3, .6 * u, .5 * u); return; }
  if (b.t === 'clutch') { const [hx, hy] = hands[1] || [cx + s * (hiW + 1.4 * u), hipY]; const x = hx - 1.7 * u + (side ? 1 * u : 0), y = hy - 1.6 * u; cloth(g, rr(x, y, 3.4 * u, 1.7 * u, .4 * u), c, x, x + 3.4 * u, { lw: .25 }); if (b.k === 'minaudiere') sparkle(g, rr(x, y, 3.4 * u, 1.7 * u, .4 * u), x, y, x + 3.4 * u, y + 1.7 * u, 14); g.strokeStyle = edge; g.lineWidth = .18 * u; g.beginPath(); g.moveTo(x + .3 * u, y + .7 * u); g.lineTo(x + 3.1 * u, y + .7 * u); g.stroke(); return; }
  if (b.t === 'basket') { const [hx, hy] = hands[1] || [cx + s * (hiW + 1.4 * u), hipY]; const x = hx + (side ? .6 * u : 0), y = hy + 1.8 * u;
    g.strokeStyle = rgb('#b88a50', .9); g.lineWidth = .32 * u; g.beginPath(); g.ellipse(x, y - 1.4 * u, 1.7 * u, 2.2 * u, 0, Math.PI, 0); g.stroke();
    cloth(g, () => { g.beginPath(); g.moveTo(x - 2.3 * u, y - 1.4 * u); g.lineTo(x + 2.3 * u, y - 1.4 * u); g.lineTo(x + 1.8 * u, y + 1.4 * u); g.lineTo(x - 1.8 * u, y + 1.4 * u); g.closePath(); }, c || '#d8b07a', x - 2.3 * u, x + 2.3 * u, { lw: .25 });
    g.strokeStyle = 'rgba(120,80,40,.35)'; g.lineWidth = .16 * u; g.beginPath(); for (const k of [-.7, 0, .7]) { g.moveTo(x - 2.1 * u, y + k * u); g.lineTo(x + 2.1 * u, y + k * u); } g.stroke(); return; }
  const tote = b.t === 'tote', px = side ? cx - .6 * u : cx + s * (hiW + (tote ? 1.1 : 1.6) * u), py = tote ? waistY + 2.5 * u : hipY - .4 * u, w = (tote ? 4.4 : 3.4) * u, h = (tote ? 4.2 : 2.6) * u;
  g.strokeStyle = rgb(c, .7); g.lineWidth = (tote ? .45 : .26) * u; g.beginPath();
  if (side) { g.moveTo(cx + .2 * u, shY + .4 * u); g.lineTo(px, py); } else if (tote) { g.moveTo(cx + s * shW * .62, shY + .6 * u); g.lineTo(px - w * .3, py); g.moveTo(cx + s * shW * .82, shY + 1 * u); g.lineTo(px + w * .3, py); } else { g.moveTo(cx - s * shW * .5, shY + .4 * u); g.lineTo(px, py); }
  g.stroke();
  const P = rr(px - w / 2, py, w, h, (tote ? .5 : .7) * u); cloth(g, P, c, px - w / 2, px + w / 2, { lw: .25 });
  if (b.k === 'straw_tote' || b.k === 'beach_bag') { g.save(); P(); g.clip(); g.strokeStyle = 'rgba(120,80,40,.3)'; g.lineWidth = .15 * u; g.beginPath(); for (let y = py + .5 * u; y < py + h; y += .6 * u) { g.moveTo(px - w / 2, y); g.lineTo(px + w / 2, y); } g.stroke(); g.restore(); }
  if (!tote) { g.strokeStyle = edge; g.lineWidth = .18 * u; g.beginPath(); g.moveTo(px - w / 2 + .2 * u, py + 1.1 * u); g.quadraticCurveTo(px, py + 1.6 * u, px + w / 2 - .2 * u, py + 1.1 * u); g.stroke(); g.fillStyle = '#e8c25a'; g.fillRect(px - .25 * u, py + 1.1 * u, .5 * u, .4 * u); }
}

function neckline(g, top, cx, shY, u, skin, m, nw = 2.15) {
  const c = top.c, n = nw * u, cc = top.collarC || rgb(c, 1.12);
  if (top.neck === 'collar' || top.neck === 'open') { // shirt collar points and an open V (open: two buttons undone, the collar spread)
    const o = top.neck === 'open', dv = o ? (m ? 6.2 : 6.6) : m ? 3.6 : 4.6;
    skinFill(g, poly(g, [[cx - (o ? 2 : 1.6) * u, shY - .2 * u], [cx + (o ? 2 : 1.6) * u, shY - .2 * u], [cx, shY + dv * u]]), skin, cx - 2 * u, cx + 2 * u);
    g.fillStyle = cc; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * .6 * u, shY - .6 * u); g.lineTo(cx + s * (o ? 3.8 : 3.2) * u, shY - (o ? .4 : .2) * u); g.lineTo(cx + s * (o ? 1.9 : 1.4) * u, shY + (o ? 2.9 : 2.4) * u); g.closePath(); g.fill(); g.strokeStyle = rgb(c, .7, .4); g.lineWidth = .15 * u; g.stroke(); }
    if (top.piping) { g.strokeStyle = top.piping; g.lineWidth = .22 * u; g.beginPath(); for (const s of [-1, 1]) { g.moveTo(cx + s * (o ? 3.8 : 3.2) * u, shY - .3 * u); g.lineTo(cx + s * 1.5 * u, shY + 2.5 * u); } g.stroke(); }
  } else if (top.neck === 'v') skinFill(g, poly(g, [[cx - 2 * u, shY - .2 * u], [cx + 2 * u, shY - .2 * u], [cx, shY + 5.6 * u]]), skin, cx - 2 * u, cx + 2 * u);
  else if (top.neck === 'crew') { g.strokeStyle = rgb(c, .78); g.lineWidth = .45 * u; g.beginPath(); g.ellipse(cx, shY - .1 * u, n + .45 * u, 1.1 * u, 0, .1, Math.PI - .1); g.stroke(); }
  else if (top.neck === 'turtle') cloth(g, poly(g, [[cx - n - .35 * u, shY - 3 * u], [cx + n + .35 * u, shY - 3 * u], [cx + n + .65 * u, shY + .6 * u], [cx - n - .65 * u, shY + .6 * u]]), c, cx - n - u, cx + n + u);
  else if (top.neck === 'boat') { g.strokeStyle = rgb(c, .78); g.lineWidth = .4 * u; g.beginPath(); g.moveTo(cx - 4.6 * u, shY + 1 * u); g.quadraticCurveTo(cx, shY + 2.2 * u, cx + 4.6 * u, shY + 1 * u); g.stroke(); }
}
const GOLD = '#e8c25a';
function jewel(g, j, cx, shY, u, side) {
  const arc = (y, w = 2.2, c = GOLD, lw = .22) => { g.strokeStyle = c; g.lineWidth = lw * u; g.beginPath(); g.moveTo(cx - w * u, shY - .2 * u); g.quadraticCurveTo(cx, shY + y * u, cx + w * u, shY - .2 * u); g.stroke(); };
  const dot = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r * u, 0, 7); g.fill(); };
  if (j.t === 'pearls') { g.fillStyle = '#fbf6ee'; for (let i = -4; i <= 4; i++) { g.beginPath(); g.arc(cx + i * .6 * u, shY + .6 * u + (1 - Math.cos(i / 4.5)) * -1.4 * u + 1.2 * u, .32 * u, 0, 7); g.fill(); } }
  else if (j.t === 'gold_chain' || j.t === 'chains' || j.t === 'cross' || j.t === 'sapphire' || j.t === 'medallion' || j.t === 'shell' || j.t === 'lariat') { arc(3); if (j.t === 'cross' || j.t === 'sapphire') dot(cx, shY + 2.4 * u, .45, j.t === 'sapphire' ? '#2f5ab0' : GOLD); if (j.t === 'medallion') dot(cx, shY + 2.6 * u, .6, GOLD); if (j.t === 'shell') dot(cx, shY + 2.5 * u, .5, '#fbf2e6');
    if (j.t === 'lariat') { g.strokeStyle = GOLD; g.lineWidth = .2 * u; g.beginPath(); g.moveTo(cx, shY + 2.3 * u); g.lineTo(cx, shY + 6 * u); g.stroke(); dot(cx, shY + 6 * u, .3, '#fff6e0'); } if (j.t === 'chains') arc(4.6, 2.6); }
  else if (j.t === 'layered') { arc(1.6, 1.9); arc(3.2, 2.3); arc(5, 2.7); dot(cx, shY + 3.8 * u, .45, GOLD); }
  else if (j.t === 'emeralds' || j.t === 'diamonds') { for (let i = -3; i <= 3; i++) dot(cx + i * .62 * u, shY + .5 * u + (1 - (i / 3.4) ** 2) * 1.6 * u, .3, j.t === 'emeralds' ? '#1f8a5a' : 'rgba(240,248,255,.95)'); }
  else if (j.t === 'beads') { const cs = [j.c || '#c84a4a', '#f2e0b0', '#2f8aa8']; for (let i = -4; i <= 4; i++) dot(cx + i * .58 * u, shY + .6 * u + (1 - Math.cos(i / 4.5)) * -1.4 * u + 1.4 * u, .3, cs[(i + 4) % 3]); }
  else if (j.t === 'choker') { g.strokeStyle = j.c || '#1d1a1c'; g.lineWidth = .5 * u; g.beginPath(); g.moveTo(cx - 1.9 * u, shY - 1.6 * u); g.quadraticCurveTo(cx, shY - .9 * u, cx + 1.9 * u, shY - 1.6 * u); g.stroke(); }
  else if (j.t === 'locket' || j.t === 'pendant') { arc(4.2, 2.2, j.c || GOLD, .18); dot(cx, shY + 3.9 * u, .45, j.t === 'locket' ? GOLD : 'rgba(240,250,255,.95)'); }
  else if (j.t === 'scarf' || j.t === 'cravat') { g.fillStyle = rgb(j.c || '#c9617a'); g.beginPath(); g.ellipse(cx, shY + .4 * u, 3 * u, 1.3 * u, 0, 0, 7); g.fill(); if (j.t === 'cravat') { g.beginPath(); g.moveTo(cx - .9 * u, shY + .8 * u); g.lineTo(cx + .9 * u, shY + .8 * u); g.lineTo(cx + 1.1 * u, shY + 3.6 * u); g.lineTo(cx - 1.1 * u, shY + 3.6 * u); g.fill(); } }
  else if (j.t === 'bow_tie' || j.t === 'tie') { g.fillStyle = rgb(j.c || '#1d1a1c'); if (j.t === 'tie') { g.beginPath(); g.moveTo(cx - .6 * u, shY); g.lineTo(cx + .6 * u, shY); g.lineTo(cx + .9 * u, shY + 8 * u); g.lineTo(cx, shY + 9 * u); g.lineTo(cx - .9 * u, shY + 8 * u); g.fill(); } else { g.beginPath(); g.moveTo(cx, shY + .6 * u); g.lineTo(cx - 1.6 * u, shY - .2 * u); g.lineTo(cx - 1.6 * u, shY + 1.4 * u); g.closePath(); g.moveTo(cx, shY + .6 * u); g.lineTo(cx + 1.6 * u, shY - .2 * u); g.lineTo(cx + 1.6 * u, shY + 1.4 * u); g.closePath(); g.fill(); } }
}
// GLAM: earrings on a portrait, hung from each lobe (lobes: [[x, y], [x, y]] in the 360x480 face picture). Drawn over the
// painted head; the caller masks out any hair that falls over them.
export function drawEarrings(g, e, lobes) {
  if (!e) return; const t = e.t, gold = e.c || '#e2b84a';
  lobes.forEach(([x, y], i) => {
    const glint = (X, Y, r) => { g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(X - r * .35, Y - r * .35, r * .35, 0, 7); g.fill(); };
    const gem = (X, Y, r, c) => { const G = g.createRadialGradient(X - r * .3, Y - r * .3, r * .1, X, Y, r); G.addColorStop(0, '#ffffff'); G.addColorStop(.35, c); G.addColorStop(1, rgb(c, .55)); g.fillStyle = G; g.beginPath(); g.arc(X, Y, r, 0, 7); g.fill(); glint(X, Y, r); };
    const drop = (X, Y, r, c) => { const L = g.createRadialGradient(X - r * .3, Y - r * .4, r * .1, X, Y, r * 1.3); L.addColorStop(0, '#ffffff'); L.addColorStop(.4, c); L.addColorStop(1, rgb(c, .6)); g.fillStyle = L; g.beginPath(); g.moveTo(X, Y - r); g.quadraticCurveTo(X + r, Y + r * .2, X, Y + r * 1.2); g.quadraticCurveTo(X - r, Y + r * .2, X, Y - r); g.fill(); };
    if (t === 'hoops') { g.strokeStyle = rgb(gold, .78); g.lineWidth = 3; g.beginPath(); g.ellipse(x, y + 11, 8, 11, 0, 0, 7); g.stroke(); g.strokeStyle = rgb(gold, 1.25, .9); g.lineWidth = 1.4; g.beginPath(); g.ellipse(x - .6, y + 10.5, 8, 11, 0, 2.2, 4.4); g.stroke(); return; }
    const stud = (c, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y + 1, r, 0, 7); g.fill(); glint(x, y + 1, r); };
    if (t === 'pearl') { g.fillStyle = rgb(gold, .9); g.beginPath(); g.arc(x, y, 1.8, 0, 7); g.fill(); const P = g.createRadialGradient(x - 1.5, y + 5, .5, x, y + 7, 5); P.addColorStop(0, '#ffffff'); P.addColorStop(1, '#e6dccc'); g.fillStyle = P; g.beginPath(); g.arc(x, y + 7, 4.6, 0, 7); g.fill(); return; }
    if (t === 'diamond') { stud('rgba(240,248,255,.98)', 3.4); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = .8; g.beginPath(); g.moveTo(x - 6, y + 1); g.lineTo(x + 6, y + 1); g.moveTo(x, y - 5); g.lineTo(x, y + 7); g.stroke(); g.fillStyle = 'rgba(240,248,255,.95)'; g.beginPath(); g.moveTo(x, y + 6); g.quadraticCurveTo(x + 4, y + 11, x, y + 15); g.quadraticCurveTo(x - 4, y + 11, x, y + 6); g.fill(); return; }
    if (t === 'gold' || t === 'drops') { g.strokeStyle = rgb(gold, .9); g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + (t === 'drops' ? 16 : 6)); g.stroke(); const Y = y + (t === 'drops' ? 20 : 10), L = g.createRadialGradient(x - 1.5, Y - 2, .5, x, Y, 6); L.addColorStop(0, '#fff2c0'); L.addColorStop(1, rgb(gold, .8)); g.fillStyle = L; g.beginPath(); g.moveTo(x, Y - 5); g.quadraticCurveTo(x + 5, Y + 1, x, Y + 6); g.quadraticCurveTo(x - 5, Y + 1, x, Y - 5); g.fill(); return; }
    // WARDROBE: statement gold (a sculpted disc and a drop), chandeliers (tiers of crystal), a silk tassel, emerald drops, shells, clips
    if (t === 'statement') { const D = g.createRadialGradient(x - 3, y - 1, 1, x, y + 2, 9); D.addColorStop(0, '#fff4c8'); D.addColorStop(.5, rgb(gold, 1)); D.addColorStop(1, rgb(gold, .6)); g.fillStyle = D; g.beginPath(); g.arc(x, y + 3, 7, 0, 7); g.fill(); g.strokeStyle = rgb(gold, .6); g.lineWidth = 1; g.beginPath(); g.arc(x, y + 3, 4.2, 0, 7); g.stroke();
      g.fillStyle = D; g.beginPath(); g.moveTo(x - 5, y + 12); g.quadraticCurveTo(x, y + 30, x + 5, y + 12); g.quadraticCurveTo(x, y + 16, x - 5, y + 12); g.fill(); glint(x, y + 3, 6); return; }
    if (t === 'chandelier') { gem(x, y + 1, 2.4, '#e8f0ff'); g.strokeStyle = rgb(gold, 1, .9); g.lineWidth = .8; for (const [dx, dy, r] of [[0, 8, 2.2], [-5, 13, 1.8], [5, 13, 1.8], [0, 16, 2.6], [-7, 20, 1.6], [7, 20, 1.6], [0, 25, 3.2]]) { g.beginPath(); g.moveTo(x, y + 2); g.lineTo(x + dx, y + dy); g.stroke(); drop(x + dx, y + dy, r, e.c && e.c !== gold ? e.c : '#dce8ff'); } return; }
    if (t === 'tassel') { gem(x, y + 1, 2.2, gold); const c = e.c && e.c !== gold ? e.c : '#c8283a'; g.fillStyle = rgb(c, 1); g.beginPath(); g.moveTo(x - 2, y + 4); g.lineTo(x + 2, y + 4); g.lineTo(x + 5, y + 26); g.lineTo(x - 5, y + 26); g.closePath(); g.fill(); g.strokeStyle = rgb(c, .7, .7); g.lineWidth = .7; g.beginPath(); for (let k = -4; k <= 4; k += 2) { g.moveTo(x + k * .3, y + 6); g.lineTo(x + k, y + 26); } g.stroke(); g.fillStyle = rgb(gold); g.fillRect(x - 2.4, y + 5, 4.8, 2); return; }
    if (t === 'emerald') { gem(x, y + 1, 2.2, '#f2f6ff'); g.strokeStyle = rgb(gold); g.lineWidth = .9; g.beginPath(); g.moveTo(x, y + 3); g.lineTo(x, y + 8); g.stroke(); drop(x, y + 12, 4.4, '#1f8a5a'); return; }
    if (t === 'shell') { g.fillStyle = '#fbf2e6'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6, y + 10); g.quadraticCurveTo(x, y + 13, x - 6, y + 10); g.closePath(); g.fill(); g.strokeStyle = 'rgba(180,150,120,.6)'; g.lineWidth = .7; g.beginPath(); for (const k of [-4, -2, 0, 2, 4]) { g.moveTo(x, y + 1); g.lineTo(x + k, y + 11); } g.stroke(); return; }
    if (t === 'clip') { const D = g.createRadialGradient(x - 2, y - 1, 1, x, y + 2, 7); D.addColorStop(0, '#fff4c8'); D.addColorStop(1, rgb(gold, .7)); g.fillStyle = D; for (let p = 0; p < 5; p++) { const a = p / 5 * 6.283; g.beginPath(); g.ellipse(x + Math.cos(a) * 3.4, y + 2 + Math.sin(a) * 3.4, 3, 2, a, 0, 7); g.fill(); } gem(x, y + 2, 2.2, e.c || '#f8f2ea'); return; }
    if (t === 'silver_stud') return stud('#dce0e6', 2.6);
    if (t === 'studs') return stud(e.c || 'rgba(240,248,255,.98)', 2.4);
    if (t === 'mismatched') return stud(i ? '#7fb6d6' : '#e8a0c0', 3);
    stud(rgb(gold), 2.6);
  });
}

// ---- a portrait from the shoulders up (face pictures are 360x480, faces aligned: chin near y 282) ----
// geo: { cx, sex }. Draws the neck, shoulders and the neckline of whatever they wear. WARDROBE: and the work on it: a one-
// shoulder line, a cowl's drape, a plunge, a frill at the neckline, a bodice's seams and lacing, lace and eyelet, tailoring
// (notched, peaked, shawl and satin lapels, double-breasted buttons, a waistcoat, a pocket square), a sweater over the shoulders.
export function drawBust(g, spec, geo, skin) {
  const { cx, sex } = geo, m = sex === 'm', top = spec.top, outer = spec.outer, swim = spec.swim;
  const nw = m ? 25 : 19, shX = m ? 140 : 108, shY = m ? 352 : 356, baseX = m ? 165 : 138;
  const shoulders = (grow = 0) => () => { g.beginPath(); g.moveTo(cx - nw - 2 - grow, 300); g.bezierCurveTo(cx - nw - 6 - grow, 330, cx - shX * .55 - grow, 334 - grow, cx - shX - grow, shY - grow * .4);
    g.bezierCurveTo(cx - shX - 18 - grow, shY + 10, cx - baseX - grow, 420, cx - baseX - grow, 520); g.lineTo(cx + baseX + grow, 520); g.bezierCurveTo(cx + baseX + grow, 420, cx + shX + 18 + grow, shY + 10, cx + shX + grow, shY - grow * .4);
    g.bezierCurveTo(cx + shX * .55 + grow, 334 - grow, cx + nw + 6 + grow, 330, cx + nw + 2 + grow, 300); g.closePath(); };
  // neck and shoulders, softly lit, with a hint of collarbones
  const S = g.createLinearGradient(cx - baseX, 0, cx + baseX, 0); S.addColorStop(0, rgb(skin, .84)); S.addColorStop(.42, rgb(skin, 1.05)); S.addColorStop(.6, rgb(skin, 1.02)); S.addColorStop(1, rgb(skin, .82));
  g.fillStyle = S; g.beginPath(); g.moveTo(cx - nw, 236); g.lineTo(cx + nw, 236); g.lineTo(cx + nw + 2, 312); g.lineTo(cx - nw - 2, 312); g.closePath(); g.fill();
  g.save(); g.translate(0, -24); g.fillStyle = S; shoulders()(); g.fill();
  const N = g.createLinearGradient(0, 270, 0, 318); N.addColorStop(0, rgb(skin, .78, .55)); N.addColorStop(1, rgb(skin, .78, 0)); g.fillStyle = N; g.fillRect(cx - nw - 2, 270, nw * 2 + 4, 48); // shadow under the jaw
  g.strokeStyle = rgb(skin, .82, .45); g.lineWidth = 2.2; g.lineCap = 'round'; g.beginPath(); for (const s of [-1, 1]) { g.moveTo(cx + s * 12, 344); g.quadraticCurveTo(cx + s * 40, 336, cx + s * (m ? 78 : 66), 342); } g.stroke();
  g.restore();
  if (!top && !outer) return;
  g.save(); g.translate(0, -24);
  // the neckline: the top edge of the cloth, by kind
  const kind = top?.bikini ? (top.bcut === 'bandeau' ? 'strapless' : 'bikini') : top?.neck || 'crew', U = 8; // (U: a figure's hundredth, at this size)
  const edge = {
    crew: [[cx - 34, 318], [cx, 340], [cx + 34, 318]], turtle: [[cx - nw - 3, 290], [cx, 294], [cx + nw + 3, 290]], collar: [[cx - 26, 316], [cx, 384], [cx + 26, 316]], open: [[cx - 30, 316], [cx, 436], [cx + 30, 316]],
    v: [[cx - 30, 318], [cx, 404], [cx + 30, 318]], scoop: [[cx - 62, 336], [cx, 392], [cx + 62, 336]], cowl: [[cx - 70, 338], [cx, 404], [cx + 70, 338]], boat: [[cx - 92, 340], [cx, 352], [cx + 92, 340]],
    straps: [[cx - 76, 432], [cx, 426], [cx + 76, 432]], plunge: [[cx - 70, 418], [cx, 492], [cx + 70, 418]], strapless: [[cx - 84, 428], [cx, 422], [cx + 84, 428]], bikini: null, one: null,
    square: [[cx - 54, 344], [cx, 396], [cx + 54, 344]], sweetheart: [[cx - 86, 424], [cx, 432], [cx + 86, 424]], halter: [[cx - 74, 430], [cx, 430], [cx + 74, 430]], bardot: [[cx - 160, 386], [cx, 392], [cx + 160, 386]],
  }[kind] || [[cx - 34, 318], [cx, 340], [cx + 34, 318]];
  const c = top?.c || outer?.c;
  const clothPath = (e, grow = 3) => () => { g.beginPath();
    if (kind === 'halter') { g.moveTo(cx - nw + 3, 300); g.quadraticCurveTo(cx - 30, 360, cx - 72, 426); g.lineTo(cx - baseX * .72, 520); g.lineTo(cx + baseX * .72, 520); g.lineTo(cx + 72, 426); g.quadraticCurveTo(cx + 30, 360, cx + nw - 3, 300); g.closePath(); return; }
    if (kind === 'bardot') { g.moveTo(cx - baseX - 30, 390); g.quadraticCurveTo(cx, 404, cx + baseX + 30, 390); g.lineTo(cx + baseX + 30, 520); g.lineTo(cx - baseX - 30, 520); g.closePath(); return; }
    if (kind === 'one') { // over the left shoulder (the right of the picture), bare on the other side
      g.moveTo(cx - baseX * .8, 446); g.quadraticCurveTo(cx - 20, 420, cx + nw + 8, 318); g.bezierCurveTo(cx + shX * .55, 330, cx + shX * .9, shY - 6, cx + shX + 3, shY - 1); g.bezierCurveTo(cx + shX + 21, shY + 10, cx + baseX + 3, 420, cx + baseX + 3, 520); g.lineTo(cx - baseX * .8, 520); g.closePath(); return; }
    g.moveTo(e[0][0], e[0][1]);
    if (kind === 'square') { g.lineTo(e[0][0], e[1][1]); g.lineTo(e[2][0], e[1][1]); g.lineTo(e[2][0], e[2][1]); }
    else if (kind === 'sweetheart') { g.quadraticCurveTo(cx - 44, 384, cx, e[1][1]); g.quadraticCurveTo(cx + 44, 384, e[2][0], e[2][1]); }
    else if (kind === 'collar' || kind === 'v' || kind === 'open') { g.lineTo(e[1][0], e[1][1]); g.lineTo(e[2][0], e[2][1]); }
    else if (kind === 'plunge') { g.quadraticCurveTo(cx - 12, 440, e[1][0], e[1][1]); g.quadraticCurveTo(cx + 12, 440, e[2][0], e[2][1]); }
    else g.quadraticCurveTo(e[1][0], e[1][1] + (e[1][1] - e[0][1]) * .9, e[2][0], e[2][1]);
    if (e[2][1] < 345) { g.bezierCurveTo(cx + shX * .55 + grow, Math.max(e[2][1], 334 - grow), cx + shX * .9, shY - 6, cx + shX + grow, shY - grow * .4); g.bezierCurveTo(cx + shX + 18 + grow, shY + 10, cx + baseX + grow, 420, cx + baseX + grow, 520); }
    else g.lineTo(cx + baseX * .78, 520);
    if (e[0][1] < 345) { g.lineTo(cx - baseX - grow, 520); g.bezierCurveTo(cx - baseX - grow, 420, cx - shX - 18 - grow, shY + 10, cx - shX - grow, shY - grow * .4); g.bezierCurveTo(cx - shX * .9, shY - 6, cx - shX * .55 - grow, Math.max(e[0][1], 334 - grow), e[0][0], e[0][1]); }
    else g.lineTo(cx - baseX * .78, 520);
    g.closePath(); };
  const paintCloth = (path, col, opts = {}) => {
    const dark = lum(col) < .25, G = g.createLinearGradient(cx - baseX, 0, cx + baseX, 0); G.addColorStop(0, rgb(col, dark ? .8 : .78)); G.addColorStop(.38, rgb(col, dark ? 1.6 : 1.08)); G.addColorStop(.62, rgb(col, 1)); G.addColorStop(1, rgb(col, .76));
    g.fillStyle = G; path(); g.fill();
    const V = g.createLinearGradient(0, 300, 0, 520); V.addColorStop(0, 'rgba(255,255,255,.12)'); V.addColorStop(1, 'rgba(0,0,0,.08)'); g.fillStyle = V; path(); g.fill();
    if (opts.sheen) { const H = g.createRadialGradient(cx - 40, 400, 4, cx - 40, 400, 90); H.addColorStop(0, 'rgba(255,255,255,.3)'); H.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = H; path(); g.fill();
      const H2 = g.createLinearGradient(cx - 120, 0, cx + 120, 0); H2.addColorStop(.18, 'rgba(255,255,255,0)'); H2.addColorStop(.26, 'rgba(255,255,255,.22)'); H2.addColorStop(.34, 'rgba(255,255,255,0)'); H2.addColorStop(.7, 'rgba(255,255,255,0)'); H2.addColorStop(.76, 'rgba(255,255,255,.12)'); H2.addColorStop(.82, 'rgba(255,255,255,0)'); g.fillStyle = H2; path(); g.fill(); }
    if (opts.folds !== false) { g.save(); path(); g.clip(); g.strokeStyle = rgb(col, dark ? 1.8 : .8, .35); g.lineWidth = 2; g.beginPath(); for (const t of [-1, 1]) { g.moveTo(cx + t * 70, 372); g.quadraticCurveTo(cx + t * 60, 430, cx + t * 74, 520); } g.stroke(); g.restore(); }
    g.strokeStyle = rgb(col, dark ? 1.9 : .62, .5); g.lineWidth = 1.6; path(); g.stroke();
  };
  const PS = { stripe: 22, breton: 22, pinstripe: 16, check: 18, dots: 22, floral: 36, ditsy: 40, seersucker: 22, leopard: 30, paisley: 34, madras: 34, tartan: 34, palm: 40, houndstooth: 16, tweed: 18, chevron: 22, toile: 40 };
  const wear = (p, L, x0, y0, x1, y1) => { if (L.pat) printOn(g, p, L.pat, L.patC, x0, y0, x1, y1, PS[L.pat] || 20, L.c); if (L.texture) textureOn(g, p, L.texture, L.c, L.texC, x0, y0, x1, y1, 20); };
  if (kind === 'bikini') { // straps over the shoulders, the top of two triangles at the bottom of the frame
    g.strokeStyle = rgb(top.c, .9); g.lineWidth = 4; g.beginPath(); for (const s of [-1, 1]) { if (top.bcut === 'halter') { g.moveTo(cx + s * 50, 446); g.quadraticCurveTo(cx + s * 34, 380, cx + s * (nw - 2), 304); } else { g.moveTo(cx + s * 52, 446); g.quadraticCurveTo(cx + s * 50, 380, cx + s * 30, 318); } } g.stroke();
    if (top.bcut === 'halter') { g.fillStyle = rgb(top.c, .92); g.beginPath(); g.moveTo(cx - nw - 1, 300); g.quadraticCurveTo(cx, 310, cx + nw + 1, 300); g.lineTo(cx + nw, 306); g.quadraticCurveTo(cx, 316, cx - nw, 306); g.closePath(); g.fill(); }
    for (const s of [-1, 1]) { const tri = () => { g.beginPath(); g.moveTo(cx + s * 8, 520); g.lineTo(cx + s * 50, 440); g.lineTo(cx + s * 92, 520); g.closePath(); }; paintCloth(tri, top.c, { folds: false }); printOn(g, tri, top.pat, top.patC, cx - 100, 430, cx + 100, 520, PS[top.pat] || 20, top.c); }
  } else if (top) {
    const p = clothPath(edge), sleeveless = (top.sleeves === 'none' || top.sleeves === 'flutter' || top.sleeves === 'cap' || top.sleeves === 'sheer') && !['straps', 'strapless', 'sweetheart', 'halter', 'bardot', 'one', 'plunge'].includes(kind);
    if (sleeveless) { g.save(); g.beginPath(); g.rect(-1e4, -1e4, 2e4, 2e4); for (const s of [-1, 1]) { const ax = cx + s * (kind === 'boat' ? 86 : kind === 'scoop' || kind === 'square' || kind === 'cowl' ? 70 : 64); g.moveTo(ax, 300); g.bezierCurveTo(ax + s * 2, 380, cx + s * (shX - 22), 440, cx + s * (shX - 6), 520); g.lineTo(cx + s * 400, 520); g.lineTo(cx + s * 400, 300); g.closePath(); } g.clip('evenodd'); }
    if (top.texture === 'sheer') { g.save(); g.beginPath(); g.rect(cx - 300, 440, 600, 200); g.clip(); paintCloth(p, mix(top.c, '#f4ece2', .2), { folds: false }); g.restore(); g.globalAlpha = .5; }
    paintCloth(p, top.c, { sheen: top.sheen });
    wear(p, top, cx - baseX - 40, edge ? edge[1][1] + (top.pat === 'stripe' || top.pat === 'breton' ? 8 : 0) : 300, cx + baseX + 40, 520);
    g.globalAlpha = 1;
    if (sleeveless) g.restore();
    if (top.sleeves === 'sheer' && !['straps', 'strapless', 'sweetheart', 'halter', 'bardot', 'one', 'plunge'].includes(kind)) { g.globalAlpha = .42; for (const s of [-1, 1]) { const sp = () => { g.beginPath(); g.moveTo(cx + s * 66, 300); g.bezierCurveTo(cx + s * shX * .7, 330, cx + s * (shX + 10), shY - 8, cx + s * (shX + 6), shY); g.bezierCurveTo(cx + s * (shX + 22), shY + 10, cx + s * (baseX + 6), 420, cx + s * (baseX + 6), 520); g.lineTo(cx + s * (shX - 10), 520); g.bezierCurveTo(cx + s * (shX - 22), 440, cx + s * 70, 380, cx + s * 66, 300); g.closePath(); }; paintCloth(sp, top.c, { sheen: 1, folds: false }); } g.globalAlpha = 1; }
    if (top.sleeves === 'flutter') for (const s of [-1, 1]) frill(g, top.c, [[cx + s * (shX - 36), shY - 18], [cx + s * (shX + 4), shY - 14], [cx + s * (shX + 22), shY + 16]], 22, 10, top);
    if (kind === 'halter') { skinFill(g, () => { g.beginPath(); g.moveTo(cx - 9, 314); g.quadraticCurveTo(cx - 4, 372, cx, 414); g.quadraticCurveTo(cx + 4, 372, cx + 9, 314); g.closePath(); }, skin, cx - 12, cx + 12); g.strokeStyle = rgb(top.c, .7, .6); g.lineWidth = 1.6; g.beginPath(); g.moveTo(cx - 9, 314); g.quadraticCurveTo(cx - 4, 372, cx, 414); g.quadraticCurveTo(cx + 4, 372, cx + 9, 314); g.stroke(); // a V between the two halves, and the band round the neck
      g.fillStyle = rgb(top.c, .92); g.beginPath(); g.moveTo(cx - nw - 1, 300); g.quadraticCurveTo(cx, 312, cx + nw + 1, 300); g.lineTo(cx + nw, 310); g.quadraticCurveTo(cx, 322, cx - nw, 310); g.closePath(); g.fill(); }
    if (kind === 'bardot') { g.strokeStyle = rgb(top.c, 1.14, .9); g.lineWidth = 3; g.beginPath(); for (let x = -baseX - 26; x < baseX + 26; x += 14) { const y = 392 + (1 - (x / (baseX + 30)) ** 2) * 6; g.moveTo(cx + x, y); g.quadraticCurveTo(cx + x + 7, y + 7, cx + x + 14, y + .5); } g.stroke(); }
    if (kind === 'cowl') { g.save(); p(); g.clip(); g.lineCap = 'round'; for (let i = 0; i < 4; i++) { const w = 74 - i * 12, y0 = 342 + i * 10, y1 = 404 + i * 22; g.strokeStyle = rgb(top.c, lum(top.c) < .25 ? 1.8 : .7, .6); g.lineWidth = 3.4; g.beginPath(); g.moveTo(cx - w, y0); g.quadraticCurveTo(cx, y1 + 14, cx + w, y0); g.stroke(); g.strokeStyle = rgb(top.c, lum(top.c) < .25 ? 2.4 : 1.25, top.sheen ? .8 : .5); g.lineWidth = 2.4; g.beginPath(); g.moveTo(cx - w + 6, y0 + 6); g.quadraticCurveTo(cx - 6, y1 + 4, cx + w * .6, y0 + 8); g.stroke(); } g.restore(); }
    if (kind === 'plunge' || kind === 'one') { g.strokeStyle = rgb(top.c, .7, .6); g.lineWidth = 2; p(); g.stroke(); }
    if (top.puff || top.sleeves === 'puff') if (kind !== 'bardot' && kind !== 'halter') for (const s of [-1, 1]) { const P = () => { g.beginPath(); g.ellipse(cx + s * (shX - 6), shY + 10, 36, 30, s * .35, 0, 7); }; paintCloth(P, top.c, { sheen: top.sheen, folds: false }); wear(P, top, cx - 200, shY - 30, cx + 200, shY + 50); g.strokeStyle = rgb(top.c, .78, .45); g.lineWidth = 1.6; g.beginPath(); for (const t of [-14, 0, 14]) { g.moveTo(cx + s * (shX - 8 + t), shY - 14); g.quadraticCurveTo(cx + s * (shX - 2 + t * 1.2), shY + 10, cx + s * (shX - 8 + t), shY + 34); } g.stroke(); }
    if (top.sequins) { g.save(); p(); g.clip(); for (let i = 0; i < 160; i++) { const x = cx - baseX + ((i * 61.8) % 100) / 100 * baseX * 2, y = 330 + ((i * 38.2) % 100) / 100 * 160; g.fillStyle = `rgba(255,255,255,${.25 + (i % 4) * .15})`; g.fillRect(x, y, 2, 2); } g.restore(); }
    if (kind === 'straps' || kind === 'plunge') { g.strokeStyle = rgb(top.c, .92); g.lineWidth = 4; g.beginPath(); for (const s of [-1, 1]) { g.moveTo(cx + s * (kind === 'plunge' ? 62 : 56), kind === 'plunge' ? 424 : 436); g.quadraticCurveTo(cx + s * 60, 380, cx + s * 64, 338); } g.stroke(); }
    if (top.bodice) { g.save(); p(); g.clip(); const sl = lum(top.c) < .25; for (const k of [-70, -30, 30, 70]) { g.strokeStyle = rgb(top.c, sl ? 1.7 : .7, .6); g.lineWidth = 1.8; g.beginPath(); g.moveTo(cx + k, 420); g.quadraticCurveTo(cx + k * .9, 470, cx + k * .86, 520); g.stroke(); g.strokeStyle = rgb(top.c, sl ? 2.3 : 1.25, .45); g.lineWidth = 1.4; g.beginPath(); g.moveTo(cx + k - 3, 422); g.quadraticCurveTo(cx + k * .9 - 3, 470, cx + k * .86 - 3, 520); g.stroke(); }
      if (top.bodice === 'corset') { g.strokeStyle = top.texC || (lum(top.c) < .4 ? '#efe2c8' : rgb(top.c, .5)); g.lineWidth = 1.6; g.beginPath(); for (let y = 440; y < 520; y += 12) { g.moveTo(cx - 7, y); g.lineTo(cx + 7, y + 12); g.moveTo(cx + 7, y); g.lineTo(cx - 7, y + 12); } g.stroke(); g.fillStyle = 'rgba(40,24,20,.5)'; for (let y = 440; y < 520; y += 12) for (const s of [-1, 1]) { g.beginPath(); g.arc(cx + s * 8, y, 1.6, 0, 7); g.fill(); } }
      if (top.bodice === 'smocked') { g.strokeStyle = rgb(top.c, .7, .55); g.lineWidth = 1.4; for (let y = 420; y < 520; y += 9) { g.beginPath(); for (let x = cx - 160, i = 0; x < cx + 160; x += 6, i++) g.lineTo(x, y + (i % 2 ? 1.8 : -1.2)); g.stroke(); } }
      g.restore(); }
    if (top.ruffle && edge) frill(g, top.c, [[edge[0][0] - 4, edge[0][1] - 2], [cx, edge[1][1] + (kind === 'strapless' || kind === 'straps' ? 0 : 8)], [edge[2][0] + 4, edge[2][1] - 2]], 16, 9, top);
    if (top.ruffle && kind === 'one') frill(g, top.c, [[cx - baseX * .8, 446], [cx - 20, 420], [cx + nw + 8, 318]], 16, 9, top);
    if (kind === 'collar' || kind === 'open') { const o = kind === 'open', cc = top.collarC || rgb(top.c, 1.12); g.fillStyle = cc; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * 22, 300); g.lineTo(cx + s * (o ? 78 : 66), o ? 326 : 330); g.lineTo(cx + s * (o ? 20 : 16), o ? 392 : 372); g.closePath(); g.fill(); g.strokeStyle = rgb(top.c, .7, .5); g.lineWidth = 1.4; g.stroke(); if (top.piping) { g.strokeStyle = top.piping; g.lineWidth = 2.6; g.beginPath(); g.moveTo(cx + s * (o ? 78 : 66), o ? 326 : 330); g.lineTo(cx + s * (o ? 20 : 16), o ? 392 : 372); g.stroke(); } }
      g.fillStyle = rgb(top.c, .7); for (let y = o ? 452 : 400; y < 520; y += 30) { g.beginPath(); g.arc(cx, y, 3, 0, 7); g.fill(); } }
    if (kind === 'turtle') { g.strokeStyle = rgb(top.c, .78, .5); g.lineWidth = 1.6; g.beginPath(); for (const y of [304, 318, 332]) { g.moveTo(cx - nw - 3, y); g.quadraticCurveTo(cx, y + 6, cx + nw + 3, y); } g.stroke(); }
    if (top.stripeT && kind === 'collar') { /* a rugby's white collar is collarC */ }
  }
  if (outer) { // a coat or jacket, open, with lapels (notched, peaked or shawl; satin on a dinner suit); fur gets a soft collar
    const k = outer.kind, vest = outer.vest, sat = outer.lapels === 'satin', shawl = outer.lapels === 'shawl' || k === 'robe' || k === 'kimono' || k === 'cardigan', lc = outer.lapC || (sat ? (lum(outer.c) < .3 ? outer.c : '#1d1a1c') : outer.c);
    for (const s of [-1, 1]) {
      const inner = vest ? 22 : outer.db ? (s > 0 ? 8 : 34) : 34, vy = vest ? 450 : outer.db ? 470 : 430;
      const p = vest ? () => { g.beginPath(); g.moveTo(cx + s * (nw + 14), 318); g.bezierCurveTo(cx + s * (nw + 30), 340, cx + s * (shX - 30), 360, cx + s * (shX - 22), 380); g.bezierCurveTo(cx + s * (shX - 16), 430, cx + s * (baseX - 20), 470, cx + s * (baseX - 22), 520); g.lineTo(cx + s * 2, 520); g.lineTo(cx + s * 2, vy); g.closePath(); }
        : () => { g.beginPath(); g.moveTo(cx + s * (nw + 6), 304); g.bezierCurveTo(cx + s * (nw + 10), 330, cx + s * shX * .55, 334 - 6, cx + s * (shX + 6), shY - 3); g.bezierCurveTo(cx + s * (shX + 26), shY + 10, cx + s * (baseX + 8), 420, cx + s * (baseX + 8), 520); g.lineTo(cx + s * inner, 520); g.lineTo(cx + s * (inner - 4), vy); g.lineTo(cx + s * (nw + 4), 318); g.closePath(); };
      paintCloth(p, outer.c, { sheen: outer.sheen }); wear(p, { ...outer, texture: outer.texture || (k === 'quilted' || k === 'puffer' ? 'quilted' : null) }, cx - 240, 280, cx + 240, 520);
      if (k !== 'fur' && k !== 'cape' && !vest) { // the lapel
        const lp = shawl ? [[cx + s * (nw + 6), 306], [cx + s * 66, 352], [cx + s * 58, 420], [cx + s * (inner - 2), vy + 4], [cx + s * (inner - 6), vy - 30]]
          : sat || outer.db ? [[cx + s * (nw + 6), 306], [cx + s * 60, 338], [cx + s * 92, 330], [cx + s * 72, 376], [cx + s * (inner - 2), vy + 4], [cx + s * (inner - 6), vy - 30]]
          : [[cx + s * (nw + 6), 306], [cx + s * 70, 346], [cx + s * 52, 360], [cx + s * 66, 372], [cx + s * (inner - 2), vy + 4], [cx + s * (inner - 6), vy - 30]];
        const lpath = () => { g.beginPath(); g.moveTo(lp[0][0], lp[0][1]); if (shawl) { g.quadraticCurveTo(lp[1][0], lp[1][1] - 20, lp[1][0], lp[1][1]); g.quadraticCurveTo(lp[2][0], lp[2][1], lp[3][0], lp[3][1]); g.lineTo(lp[4][0], lp[4][1]); } else for (let i = 1; i < lp.length; i++) g.lineTo(lp[i][0], lp[i][1]); g.closePath(); };
        paintCloth(lpath, lc, { sheen: sat || outer.sheen, folds: false }); if (sat) { g.save(); lpath(); g.clip(); const H = g.createLinearGradient(cx + s * 30, 300, cx + s * 80, 420); H.addColorStop(0, 'rgba(255,255,255,0)'); H.addColorStop(.45, 'rgba(255,255,255,.38)'); H.addColorStop(.6, 'rgba(255,255,255,0)'); g.fillStyle = H; g.fillRect(cx - 200, 280, 400, 260); g.restore(); } }
      if (vest) { g.fillStyle = rgb(outer.c, lum(outer.c) < .3 ? 1.9 : .55); if (s > 0) for (let y = vy + 16; y < 520; y += 24) { g.beginPath(); g.arc(cx + 8, y, 3.2, 0, 7); g.fill(); } }
    }
    if (outer.db) { g.fillStyle = rgb(outer.c, lum(outer.c) < .3 ? 2 : .55); for (const [bx, by] of [[-24, 488], [24, 488]]) { g.beginPath(); g.arc(cx + bx, by, 4, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.arc(cx + bx - 1, by - 1, 1.4, 0, 7); g.fill(); g.fillStyle = rgb(outer.c, lum(outer.c) < .3 ? 2 : .55); } }
    if (outer.square && !vest) { const px = cx + 96, py = 470; g.fillStyle = rgb(outer.square, 1); g.beginPath(); g.moveTo(px - 16, py); g.lineTo(px - 8, py - 14); g.lineTo(px - 1, py - 5); g.lineTo(px + 7, py - 15); g.lineTo(px + 16, py); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(px - 16, py - 2, 32, 2); }
    if (k === 'fur' || k === 'shearling') { for (let i = 0; i < 46; i++) { const a = Math.PI * (i / 45), x = cx - Math.cos(a) * (66 + (i % 3) * 6), y = 318 + Math.sin(a) * -4 + (i % 4) * 4 + Math.abs(Math.cos(a)) * 30; g.fillStyle = rgb(k === 'shearling' ? '#efe4cf' : outer.c, .9 + (i % 3) * .1, .85); g.beginPath(); g.arc(x, y, 12 + (i % 3) * 3, 0, 7); g.fill(); } }
  }
  // WARDROBE: a sweater over the shoulders: its body as a roll behind the neck, the sleeves coming over each shoulder to a loose knot
  const K = spec.knit; if (K && K.t !== 'shawl') { const kc = K.c, rib = (p, y0, y1) => { if (K.pat) printOn(g, p, K.pat, K.patC, cx - 200, y0, cx + 200, y1, PS[K.pat] || 20, kc); g.save(); p(); g.clip(); g.strokeStyle = rgb(kc, .82, .4); g.lineWidth = 1.2; g.beginPath(); for (let x = cx - 200; x < cx + 200; x += 6) { g.moveTo(x, y0); g.lineTo(x + 4, y1); } g.stroke(); g.restore(); };
    const roll = () => { g.beginPath(); g.moveTo(cx - shX - 8, shY + 4); g.bezierCurveTo(cx - shX * .6, 320, cx - nw - 10, 304, cx, 303); g.bezierCurveTo(cx + nw + 10, 304, cx + shX * .6, 320, cx + shX + 8, shY + 4); g.lineTo(cx + shX - 4, shY + 16); g.bezierCurveTo(cx + shX * .5, 334, cx + nw + 8, 320, cx, 319); g.bezierCurveTo(cx - nw - 8, 320, cx - shX * .5, 334, cx - shX + 4, shY + 16); g.closePath(); };
    paintCloth(roll, kc, { folds: false }); rib(roll, 290, 400);
    for (const s of [-1, 1]) { const sl = () => { g.beginPath(); g.moveTo(cx + s * (shX - 4), shY + 2); g.bezierCurveTo(cx + s * (shX - 22), shY + 46, cx + s * 40, 432, cx + s * 10, 458); g.lineTo(cx - s * 4, 446); g.bezierCurveTo(cx + s * 22, 420, cx + s * (shX - 44), shY + 36, cx + s * (shX - 30), shY); g.closePath(); }; paintCloth(sl, kc, { folds: false }); rib(sl, 300, 520); }
    for (const s of [-1, 1]) { const e = () => { g.beginPath(); g.moveTo(cx - 6, 458); g.bezierCurveTo(cx + s * 8, 480, cx + s * 16, 496, cx + s * 22, 520); g.lineTo(cx + s * 4, 520); g.bezierCurveTo(cx + s * 2, 500, cx - s * 2, 480, cx + 6, 462); g.closePath(); }; paintCloth(e, kc, { folds: false }); rib(e, 450, 520); }
    const kn = () => { g.beginPath(); g.ellipse(cx, 454, 15, 11, .1, 0, 7); }; paintCloth(kn, kc, { folds: false }); }
  else if (K) { const sh = () => { g.beginPath(); g.moveTo(cx - baseX - 12, 520); g.bezierCurveTo(cx - baseX - 10, 400, cx - shX - 20, shY - 30, cx, 296); g.bezierCurveTo(cx + shX + 20, shY - 30, cx + baseX + 10, 400, cx + baseX + 12, 520); g.lineTo(cx + 70, 520); g.bezierCurveTo(cx + 60, 420, cx + 40, 340, cx, 330); g.bezierCurveTo(cx - 40, 340, cx - 60, 420, cx - 70, 520); g.closePath(); }; paintCloth(sh, K.c, { sheen: 1 }); wear(sh, K, cx - 240, 290, cx + 240, 520); }
  const j = spec.jewel;
  const chain = (dy, w = 2, c = '#e8c25a') => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(cx - nw - 2, 312); g.quadraticCurveTo(cx, 312 + dy, cx + nw + 2, 312); g.stroke(); g.strokeStyle = 'rgba(255,250,220,.6)'; g.lineWidth = w * .4; g.beginPath(); g.moveTo(cx - nw - 2, 311); g.quadraticCurveTo(cx, 311 + dy, cx + nw + 2, 311); g.stroke(); };
  const goldBall = (x, y, r, c0 = '#e8c25a') => { const L = g.createRadialGradient(x - r * .3, y - r * .3, r * .1, x, y, r); L.addColorStop(0, '#fff2c0'); L.addColorStop(1, rgb(c0, .75)); g.fillStyle = L; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  if (j?.t === 'pearls') { for (let i = -11; i <= 11; i++) { const x = cx + i * 5.2, y = 330 + (1 - Math.cos(i / 11 * 1.3)) * -2 + (i * i) * -.06 + 14; g.fillStyle = '#f8f2ea'; g.beginPath(); g.arc(x, y, 3.4, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(x - 1, y - 1, 1.1, 0, 7); g.fill(); } }
  else if (j && ['gold_chain', 'chains', 'cross', 'sapphire', 'medallion', 'shell', 'lariat'].includes(j.t)) { chain(68, 1.6); if (j.t === 'chains') chain(100, 2.2); if (j.t === 'cross' || j.t === 'sapphire') { g.fillStyle = j.t === 'sapphire' ? '#2f5ab0' : '#e8c25a'; g.beginPath(); g.arc(cx, 352, 5, 0, 7); g.fill(); }
    if (j.t === 'medallion') goldBall(cx, 356, 9); if (j.t === 'shell') { g.fillStyle = '#fbf2e6'; g.beginPath(); g.moveTo(cx, 346); g.lineTo(cx + 9, 362); g.quadraticCurveTo(cx, 368, cx - 9, 362); g.closePath(); g.fill(); }
    if (j.t === 'lariat') { g.strokeStyle = '#e8c25a'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(cx, 346); g.lineTo(cx + 1, 430); g.stroke(); goldBall(cx + 1, 432, 4, '#f6f0e4'); } }
  else if (j?.t === 'layered') { chain(30, 1.4); chain(62, 1.6); chain(104, 1.8); goldBall(cx, 354, 6); g.fillStyle = 'rgba(240,248,255,.95)'; g.beginPath(); g.arc(cx, 334, 2.4, 0, 7); g.fill(); }
  else if (j?.t === 'emeralds') { for (let i = -8; i <= 8; i++) { const t = i / 8, x = cx + t * (nw + 14), y = 318 + (1 - t * t) * 26; const G = g.createRadialGradient(x - 1, y - 1, .5, x, y, 4 + (1 - Math.abs(t)) * 2); G.addColorStop(0, '#c8f0d8'); G.addColorStop(.5, '#1f8a5a'); G.addColorStop(1, '#0e4a30'); g.fillStyle = G; g.beginPath(); g.arc(x, y, 3 + (1 - Math.abs(t)) * 2, 0, 7); g.fill(); } }
  else if (j?.t === 'beads') { const cs = [j.c || '#c84a4a', '#f2e0b0', '#2f8aa8']; for (let i = -10; i <= 10; i++) { const x = cx + i * 5.6, y = 330 + (i * i) * -.08 + 16; g.fillStyle = cs[(i + 10) % 3]; g.beginPath(); g.arc(x, y, 3.6, 0, 7); g.fill(); } }
  else if (j?.t === 'scarf' || j?.t === 'cravat') { // a silk scarf knotted at the throat, the ends tucked in (a cravat: folded into the open shirt)
    const c = j.c || '#c9617a'; g.fillStyle = rgb(c, 1); g.beginPath(); g.moveTo(cx - nw - 4, 300); g.quadraticCurveTo(cx, 322, cx + nw + 4, 300); g.lineTo(cx + nw + 2, 314); g.quadraticCurveTo(cx, 336, cx - nw - 2, 314); g.closePath(); g.fill();
    if (j.t === 'cravat') { const cr = () => { g.beginPath(); g.moveTo(cx - 16, 316); g.quadraticCurveTo(cx, 330, cx + 16, 316); g.lineTo(cx + 22, 384); g.quadraticCurveTo(cx, 396, cx - 22, 384); g.closePath(); }; paintCloth(cr, c, { sheen: 1, folds: false }); printOn(g, cr, 'paisley', rgb(c, .6), cx - 30, 300, cx + 30, 400, 24, c); }
    else { g.fillStyle = rgb(c, .86); g.beginPath(); g.ellipse(cx + 4, 330, 9, 7, .3, 0, 7); g.fill(); g.fillStyle = rgb(c, .95); g.beginPath(); g.moveTo(cx, 334); g.lineTo(cx - 12, 372); g.lineTo(cx + 2, 368); g.closePath(); g.moveTo(cx + 6, 334); g.lineTo(cx + 18, 370); g.lineTo(cx + 6, 372); g.closePath(); g.fill(); } }
  const b = spec.bag; // GLAM: the strap of a shoulder bag or a tote, over the shoulder
  if (b && (b.t === 'shoulder' || b.t === 'tote')) { const w = b.t === 'tote' ? 11 : 6, x0 = cx + (m ? 84 : 70), x1 = cx + (m ? 104 : 90), S2 = g.createLinearGradient(x0 - w, 0, x0 + w, 0); S2.addColorStop(0, rgb(b.c, .72)); S2.addColorStop(.5, rgb(b.c, 1.08)); S2.addColorStop(1, rgb(b.c, .7));
    g.fillStyle = S2; g.beginPath(); g.moveTo(x0 - w / 2 - 2, 326); g.quadraticCurveTo(x0 + 6, 330, x0 + w / 2 + 4, 334); g.lineTo(x1 + w / 2, 520); g.lineTo(x1 - w / 2, 520); g.closePath(); g.fill(); g.strokeStyle = rgb(b.c, .55, .6); g.lineWidth = 1; g.stroke();
    if (b.t === 'shoulder') { g.fillStyle = '#e8c25a'; g.fillRect(x0 + 4 + (x1 - x0) * .55 - 5, 430, 10, 7); g.fillStyle = rgb(b.c, .6); g.fillRect(x0 + 4 + (x1 - x0) * .55 - 2, 432, 4, 3); } }
  if (j?.t === 'choker') { g.fillStyle = rgb(j.c || '#1d1a1c', 1); g.beginPath(); g.moveTo(cx - nw - 1, 304); g.quadraticCurveTo(cx, 316, cx + nw + 1, 304); g.lineTo(cx + nw + 1, 313); g.quadraticCurveTo(cx, 325, cx - nw - 1, 313); g.closePath(); g.fill(); g.fillStyle = '#f4e6c0'; g.beginPath(); g.arc(cx, 320, 3.2, 0, 7); g.fill(); }
  else if (j && ['locket', 'pendant'].includes(j.t)) { g.strokeStyle = j.c || '#e8c25a'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(cx - nw - 2, 312); g.quadraticCurveTo(cx, 396, cx + nw + 2, 312); g.stroke(); const y = 356;
    if (j.t === 'locket') { const L = g.createRadialGradient(cx - 2, y - 3, 1, cx, y, 9); L.addColorStop(0, '#fff2c0'); L.addColorStop(1, '#c8962e'); g.fillStyle = L; g.beginPath(); g.ellipse(cx, y + 2, 6, 8, 0, 0, 7); g.fill(); }
    else { g.fillStyle = 'rgba(240,250,255,.95)'; g.beginPath(); g.moveTo(cx, y - 4); g.quadraticCurveTo(cx + 6, y + 4, cx, y + 9); g.quadraticCurveTo(cx - 6, y + 4, cx, y - 4); g.fill(); g.fillStyle = '#fff'; g.fillRect(cx - 1, y, 2, 2); } }
  else if (j?.t === 'diamonds') { for (let i = -8; i <= 8; i++) { const t = i / 8, x = cx + t * (nw + 14), y = 318 + (1 - t * t) * 26; g.fillStyle = 'rgba(236,246,255,.96)'; g.beginPath(); g.arc(x, y, 3 + (1 - Math.abs(t)) * 1.6, 0, 7); g.fill(); g.fillStyle = 'rgba(150,180,220,.5)'; g.beginPath(); g.arc(x + 1, y + 1, 1.2, 0, 7); g.fill(); if (i % 3 === 0) { g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = .8; g.beginPath(); g.moveTo(x - 5, y); g.lineTo(x + 5, y); g.moveTo(x, y - 5); g.lineTo(x, y + 5); g.stroke(); } } }
  else if (j?.t === 'bow_tie') { const bc = j.c || '#1d1a1c', bw = () => { g.beginPath(); g.moveTo(cx, 322); g.quadraticCurveTo(cx - 12, 306, cx - 24, 310); g.quadraticCurveTo(cx - 20, 322, cx - 24, 334); g.quadraticCurveTo(cx - 12, 338, cx, 322); g.moveTo(cx, 322); g.quadraticCurveTo(cx + 12, 306, cx + 24, 310); g.quadraticCurveTo(cx + 20, 322, cx + 24, 334); g.quadraticCurveTo(cx + 12, 338, cx, 322); }; paintCloth(bw, bc, { sheen: 1, folds: false }); g.fillStyle = rgb(bc, lum(bc) < .3 ? 1.6 : .8); g.beginPath(); g.ellipse(cx, 322, 5, 7, 0, 0, 7); g.fill(); }
  else if (j?.t === 'tie') { const tc = j.c || '#1f2e52', tp = () => { g.beginPath(); g.moveTo(cx - 9, 322); g.lineTo(cx + 9, 322); g.lineTo(cx + 15, 520); g.lineTo(cx - 15, 520); g.closePath(); }; g.fillStyle = rgb(tc, .9); g.beginPath(); g.moveTo(cx - 10, 304); g.lineTo(cx + 10, 304); g.lineTo(cx + 8, 324); g.lineTo(cx - 8, 324); g.closePath(); g.fill(); paintCloth(tp, tc, { sheen: 1, folds: false }); if (j.pat) printOn(g, tp, j.pat, j.patC, cx - 20, 320, cx + 20, 520, 16, tc); }
  g.restore();
}
