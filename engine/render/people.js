// People: smooth, layered figures in fashion-illustration proportions (about 7.5 heads tall).
// Layers (back to front): long hair behind, legs and shoes, skirt, torso, outer layer, arms,
// head and face, hair in front, accessories. Every shape is lit from the upper left and has a
// soft outline in a deeper shade of its own colour. Pictures are cached per look, pose and frame.
import { shade, mix, rgba, hash, luma } from '../core/util.js';
import { ell, fillEll, rrect } from './paint.js';

export const FIG_W = 34, FIG_H = 60, FEET_X = 17, FEET_Y = 57; // world box; feet at (17, 57)
const SS = 4; // device pixels per world unit in the figure cache (crisper than the world)

const BUILD = {
  f: { tall: [38.5, 7.2, 4.2, 6.6], petite: [34.5, 6.7, 4.0, 6.2], athletic: [37.5, 8.2, 5.0, 6.8], lean: [37, 6.8, 4.0, 6.2], slight: [35.5, 6.5, 3.9, 6.0], broad: [37, 8.4, 5.6, 7.2] },
  m: { tall: [41, 9.8, 6.8, 7.2], petite: [37, 8.8, 6.3, 6.8], athletic: [40, 10.8, 7.0, 7.4], lean: [40, 9.0, 6.2, 6.8], slight: [38.5, 8.6, 6.0, 6.6], broad: [40, 11.6, 8.4, 8.0] },
};

// ---- shapes with light and soft coloured outlines ----
function lit(g, c, x0, y0, x1, y1, a = 1.14, b = .82) { const G = g.createLinearGradient(x0, y0, x1, y1); G.addColorStop(0, shade(c, a)); G.addColorStop(1, shade(c, b)); return G; }
function paint(g, path, c, box, o = {}) { // path(): builds the path; box = [x0,y0,x1,y1] for the light gradient
  path(); g.fillStyle = o.flat ? c : lit(g, c, box[0], box[1], box[2], box[3], o.hi || 1.14, o.lo || .8); g.fill();
  if (o.outline !== false) { g.strokeStyle = rgba(shade(c, luma(c) > .75 ? .66 : .55), .9); g.lineWidth = o.lw || .42; g.lineJoin = 'round'; path(); g.stroke(); }
}
function sheen(g, path, a = .22) { g.save(); path(); g.clip(); g.fillStyle = `rgba(255,255,255,${a})`; g.fillRect(-100, -100, 0, 0); g.restore(); }

// ---- resolve an outfit into slots ----
export function slots(layers = []) {
  const S = { acc: [] };
  layers.forEach(L => { if (['top', 'bottom', 'dress', 'swimsuit', 'outer', 'shoes'].includes(L.k)) S[L.k] = L; else S.acc.push(L); });
  return S;
}
const SKIN_SHADE = s => shade(s, .86);

// ---- the figure ----
// p = { look, layers, hairStyle, makeup, wet }
export function paintFigure(g, p, dir, ph, pose = 'stand') {
  const L = p.look || {}, sex = L.sex === 'm' ? 'm' : 'f', B = (BUILD[sex][L.build] || BUILD[sex].tall);
  const [H, shW0, waW0, hipW0] = B, S = slots(p.layers);
  const side = dir === 'left' || dir === 'right', back = dir === 'up', front = dir === 'down';
  if (dir === 'left') { g.translate(FIG_W, 0); g.scale(-1, 1); }
  const seated = pose === 'sit', cx = FEET_X, feet = FEET_Y - (seated ? 0 : 0);
  const skin = L.skin || '#eecfb4', hair = p.wet ? shade(L.hair || '#6a4a30', .72) : (L.hair || '#6a4a30');
  const hh = H / 6.6, hw = hh * (sex === 'm' ? .8 : .74);
  const sit = seated ? 9 : 0, bob = !seated && (ph === 1 || ph === 3) ? -.5 : 0;
  const top = feet - H + sit + bob, headCy = top + hh * .55, chinY = top + hh * 1.08, neckY = chinY + .3, shY = neckY + hh * .42;
  const waistY = shY + H * (sex === 'm' ? .2 : .175), hipY = waistY + H * .07, crotchY = hipY + H * .045;
  const k = side ? .62 : 1, shW = shW0 * k, waW = waW0 * (side ? .82 : 1), hipW = hipW0 * (side ? .8 : 1);
  const swing = seated ? 0 : [0, 1, 0, -1][ph % 4];
  const style = p.hairStyle || L.hairStyle || (sex === 'm' ? 'short_neat' : 'long_waves');

  // 1. long hair behind the body
  hairBack(g, style, hair, cx, headCy, hw, hh, shY, waistY, front, side, back, swing);

  // 2. legs and shoes
  const dress = S.dress, bottom = S.bottom, swim = S.swimsuit;
  const legTopY = hipY - 1, ankleY = feet - 1.6;
  const legC = bottom && ['trousers', 'cigarette', 'jeans', 'leggings', 'chinos'].includes(bottom.type) ? bottom.c : skin;
  const legs = side ? [[0, swing * 2.6], [0, -swing * 2.6]] : [[-1, 0], [1, 0]];
  const shoes = S.shoes || { type: 'flats', c: '#2a2220' };
  legs.forEach(([d, stride], i) => {
    const lift = !side && !seated && ((i === 0 && ph === 1) || (i === 1 && ph === 3)) ? 1.1 : 0;
    const lx = cx + (side ? stride * .7 : d * (hipW * .27)), bot = ankleY - lift, sx = side ? stride * .5 : 0;
    const wT = sex === 'm' ? 3.3 : 2.6, wB = legC !== skin ? (bottom?.type === 'cigarette' || bottom?.type === 'leggings' ? 1.3 : 1.9) : 1.2;
    if (seated && !side) { // thighs toward us: shorter legs, knees
      const kneeY = legTopY + 3.5; paint(g, () => { g.beginPath(); g.moveTo(lx - wT / 2, legTopY); g.lineTo(lx + wT / 2, legTopY); g.lineTo(lx + wT / 2 - .2, kneeY); g.lineTo(lx + 1.1, bot); g.lineTo(lx - 1.1, bot); g.lineTo(lx - wT / 2 + .2, kneeY); g.closePath(); }, legC, [lx - 2, legTopY, lx + 2, bot]);
    } else {
      const leg = () => { g.beginPath(); g.moveTo(lx - wT / 2, legTopY); g.quadraticCurveTo(lx - wT / 2 - .3, (legTopY + bot) * .5, lx - wB / 2 + sx, bot); g.lineTo(lx + wB / 2 + sx, bot); g.quadraticCurveTo(lx + wT / 2 + .1, (legTopY + bot) * .5, lx + wT / 2, legTopY); g.closePath(); };
      // bare leg first (shows under shorts/skirts), then trousers over it
      paint(g, leg, legC === skin ? skin : legC, [lx - 2, legTopY, lx + 2, bot], { lw: .36 });
      if (bottom && ['shorts', 'cutoffs', 'swim_shorts', 'bikini'].includes(bottom.type)) {
        const cutY = legTopY + (bottom.type === 'bikini' ? 1.2 : bottom.type === 'cutoffs' ? 4 : 5.4);
        paint(g, () => { g.beginPath(); g.moveTo(lx - wT / 2 - .3, legTopY - .5); g.lineTo(lx + wT / 2 + .3, legTopY - .5); g.lineTo(lx + wT / 2 + .4, cutY); g.lineTo(lx - wT / 2 - .4, cutY); g.closePath(); }, bottom.c, [lx - 2, legTopY, lx + 2, cutY]);
        if (bottom.type === 'cutoffs') { g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = .3; for (let x = lx - wT / 2; x < lx + wT / 2; x += .5) { g.beginPath(); g.moveTo(x, cutY); g.lineTo(x + .1, cutY + .6); g.stroke(); } }
      }
      if (legC === (bottom?.c) && bottom?.type === 'jeans') { g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = .25; g.beginPath(); g.moveTo(lx + .5, legTopY + 2); g.lineTo(lx + .4 + sx, bot - 1); g.stroke(); }
    }
    drawShoe(g, shoes, lx + sx, bot, side, skin, i);
  });

  // 3. skirt or dress below the waist
  if (dress) skirtShape(g, dress, cx, waistY, hipY, feet, waW, hipW, swing, side, seated, dress.cut);
  else if (bottom && bottom.type === 'skirt') skirtShape(g, bottom, cx, waistY, hipY, feet, waW, hipW, swing, side, seated, 'skirt');
  else if (bottom && !['shorts', 'cutoffs', 'swim_shorts', 'bikini'].includes(bottom.type)) // trouser top / waistband
    paint(g, () => { g.beginPath(); g.moveTo(cx - waW / 2, waistY); g.lineTo(cx + waW / 2, waistY); g.lineTo(cx + hipW / 2, hipY); g.lineTo(cx + hipW * .36, crotchY + 1); g.lineTo(cx - hipW * .36, crotchY + 1); g.lineTo(cx - hipW / 2, hipY); g.closePath(); }, bottom.c, [cx - hipW / 2, waistY, cx + hipW / 2, crotchY]);
  else if (bottom) paint(g, () => { g.beginPath(); g.moveTo(cx - waW / 2, waistY + (bottom.type === 'bikini' ? 2.2 : 0)); g.lineTo(cx + waW / 2, waistY + (bottom.type === 'bikini' ? 2.2 : 0)); g.lineTo(cx + hipW / 2, hipY); g.lineTo(cx, crotchY + .8); g.lineTo(cx - hipW / 2, hipY); g.closePath(); }, bottom.c, [cx - hipW / 2, waistY, cx + hipW / 2, crotchY]);

  // 4. outer coat tails (behind the arms, over skirt)
  const outer = S.outer, longCoat = outer && (outer.len === 'long' || ['coat', 'trench', 'fur', 'robe'].includes(outer.type));
  if (outer && longCoat) { const hem = outer.len === 'short' ? hipY + 3 : Math.min(feet - 6, crotchY + H * .28); coatTails(g, outer, cx, shY, waistY, hem, shW, hipW, swing, side, front); }

  // 5. torso
  torso(g, S, sex, skin, cx, neckY, shY, waistY, hipY, shW, waW, hipW, side, back, front, H);

  // 6. arms (and sleeves), hands
  arms(g, S, sex, skin, cx, shY, waistY, hipY, shW, swing, side, back, seated, H);
  if (outer) outerFront(g, outer, cx, neckY, shY, waistY, hipY, shW, waW, hipW, side, back, front, longCoat);

  // 7. neck and head
  paint(g, () => { g.beginPath(); g.rect(cx - hw * .26, chinY - 1, hw * .52, shY - chinY + 1.4); }, skin, [cx - 1, chinY, cx + 1, shY], { outline: false });
  head(g, p, L, sex, skin, cx, headCy, hw, hh, side, back, front);

  // 8. hair in front
  hairFront(g, style, hair, cx, headCy, hw, hh, front, side, back, sex);

  // 9. accessories
  accessories(g, S.acc, p, L, sex, skin, cx, headCy, hw, hh, neckY, shY, waistY, hipY, shW, side, back, front, swing);
  if (p.wet) { g.fillStyle = 'rgba(180,220,240,.55)'; for (let i = 0; i < 6; i++) g.fillRect(cx - shW / 2 + hash(i, 1, 2) * shW, shY + hash(i, 2, 2) * 10, .5, 1); }
}

function drawShoe(g, s, x, y, side, skin, i) {
  const t = s.type || 'flats', c = s.c || '#2a2220';
  if (t === 'barefoot') { fillEll(g, x + (side ? 1 : 0), y + .9, 1.3, .8, shade(skin, .92)); return; }
  if (t === 'flipflops' || t === 'sandals') { fillEll(g, x + (side ? 1 : 0), y + 1, 1.4, .8, shade(skin, .92)); g.fillStyle = c; g.fillRect(x - 1.2 + (side ? 1 : 0), y + 1.4, 2.6, .5); g.fillRect(x - .2, y + .2, .5, 1.2); if (t === 'sandals') g.fillRect(x - 1, y + .3, 2, .45); return; }
  if (t === 'heels') { paint(g, () => { g.beginPath(); if (side) { g.moveTo(x - 1, y - .3); g.lineTo(x + 2.6, y + 1.6); g.lineTo(x - .8, y + 1.6); g.closePath(); } else ell(g, x, y + .8, 1.1, 1.1); }, c, [x - 1, y, x + 1, y + 2]); g.fillStyle = shade(c, .7); g.fillRect(x - 1 + (side ? 0 : .5), y + 1.1, .5, 1); return; }
  if (t === 'boots' || t === 'riding_boots') { paint(g, () => { g.beginPath(); rrect(g, x - 1.5, y - (t === 'riding_boots' ? 8 : 5), 3, (t === 'riding_boots' ? 8 : 5) + 1.4, .8); if (side) { g.moveTo(x, y); g.ellipse(x + 1.2, y + 1, 1.8, .9, 0, 0, 7); } }, c, [x - 1.5, y - 6, x + 1.5, y + 2]); return; }
  if (t === 'pointe') { paint(g, () => { ell(g, x + (side ? 1 : 0), y + .9, 1.1, 1.2); }, '#f2c8c8', [x - 1, y, x + 1, y + 2]); g.strokeStyle = '#f2c8c8'; g.lineWidth = .3; g.beginPath(); g.moveTo(x - 1, y - 1); g.lineTo(x + 1, y); g.stroke(); return; }
  paint(g, () => { ell(g, x + (side ? 1.1 : 0), y + .9, side ? 2.1 : 1.45, .95); }, t === 'sneakers' ? (s.c || '#f6f4ee') : c, [x - 1.5, y, x + 1.5, y + 2]);
  if (t === 'sneakers') { g.fillStyle = '#e8e6e0'; g.fillRect(x - 1.4 + (side ? 1 : 0), y + 1.4, 2.8, .4); }
}

function skirtShape(g, D, cx, waistY, hipY, feet, waW, hipW, swing, side, seated, cut) {
  const len = D.len || (cut === 'gown' ? 'long' : 'knee');
  const hemY = { mini: hipY + 6.2, knee: (hipY + feet) / 2 + 2.6, midi: feet - 6.5, long: feet - .3 }[len] - (seated ? (len === 'long' ? 2 : 3) : 0);
  const fl = { slip: .95, shift: 1, sundress: 1.45, gown: 1.9, wrap: 1.2, kaftan: 1.55, shirtdress: 1.1, tutu: 2.6, skirt: D.pleats ? 1.3 : 1.15 }[cut] || 1.2;
  const hemW = hipW * fl * (side ? .82 : 1) + (len === 'long' ? 2.4 : len === 'midi' ? 1.2 : 0), sw = swing * (len === 'mini' ? .4 : 1.1);
  const top0 = cut === 'skirt' ? waistY : waistY;
  const path = () => { g.beginPath(); g.moveTo(cx - waW / 2, top0); g.bezierCurveTo(cx - hipW * .58, hipY, cx - hemW * .5, (hipY + hemY) / 2, cx - hemW / 2 + sw, hemY); g.quadraticCurveTo(cx + sw, hemY + (cut === 'gown' ? 1 : .6), cx + hemW / 2 + sw, hemY); g.bezierCurveTo(cx + hemW * .5, (hipY + hemY) / 2, cx + hipW * .58, hipY, cx + waW / 2, top0); g.closePath(); };
  paint(g, path, D.c || '#f2ece2', [cx - hemW / 2, top0, cx + hemW / 2, hemY], { hi: 1.2, lo: .78 });
  g.save(); path(); g.clip();
  // folds and fabric
  g.strokeStyle = rgba(shade(D.c || '#f2ece2', .7), .35); g.lineWidth = .3; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(cx + i * waW * .2, hipY); g.quadraticCurveTo(cx + i * hemW * .18, (hipY + hemY) / 2, cx + i * hemW * .24 + sw, hemY); g.stroke(); }
  if (D.sheen || cut === 'slip') { g.fillStyle = 'rgba(255,255,255,.28)'; ell(g, cx - hemW * .18, (top0 + hemY) / 2, hemW * .1, (hemY - top0) * .42, -.1); g.fill(); }
  if (D.sequins) for (let i = 0; i < 70; i++) { g.fillStyle = i % 3 ? 'rgba(255,255,255,.75)' : 'rgba(255,240,220,.9)'; g.fillRect(cx - hemW / 2 + hash(i, 1, 9) * hemW, top0 + hash(i, 2, 9) * (hemY - top0), .4, .4); }
  pattern(g, D, cx - hemW / 2 - 2, top0, hemW + 4, hemY - top0 + 2);
  if (D.pleats) { g.strokeStyle = rgba(shade(D.c, .7), .5); g.lineWidth = .25; for (let i = -6; i <= 6; i++) { g.beginPath(); g.moveTo(cx + i * waW / 12, top0); g.lineTo(cx + i * hemW / 12 + sw, hemY); g.stroke(); } }
  g.restore();
  if (cut === 'kaftan' || cut === 'gown') { g.strokeStyle = rgba(shade(D.c, 1.3), .5); g.lineWidth = .4; g.beginPath(); g.moveTo(cx - hemW / 2 + sw + .5, hemY - .4); g.quadraticCurveTo(cx + sw, hemY + .3, cx + hemW / 2 + sw - .5, hemY - .4); g.stroke(); }
}

function pattern(g, D, x, y, w, h) {
  const pc = D.patC || '#1f2e52';
  if (D.pat === 'breton' || D.pat === 'stripe') { g.fillStyle = pc; for (let yy = y + 1; yy < y + h; yy += 1.6) g.fillRect(x, yy, w, .6); }
  else if (D.pat === 'check') { g.fillStyle = rgba(pc, .45); for (let xx = x; xx < x + w; xx += 2) g.fillRect(xx, y, .8, h); for (let yy = y; yy < y + h; yy += 2) g.fillRect(x, yy, w, .8); }
  else if (D.pat === 'floral') { for (let i = 0; i < w * h / 6; i++) { const px = x + hash(i, 1, 3) * w, py = y + hash(i, 2, 3) * h; g.fillStyle = [pc, '#f4a0b8', '#ffffff'][i % 3]; g.fillRect(px, py, .7, .7); } }
  else if (D.pat === 'flag') { g.fillStyle = '#c8283a'; for (let yy = y + h * .35; yy < y + h; yy += 1.4) g.fillRect(x, yy, w, .7); g.fillStyle = '#243a72'; g.fillRect(x, y, w * .55, h * .4); g.fillStyle = '#fff'; for (let i = 0; i < 8; i++) g.fillRect(x + 1 + (i % 4) * 1.4, y + .8 + Math.floor(i / 4) * 1.4, .4, .4); }
}

function torso(g, S, sex, skin, cx, neckY, shY, waistY, hipY, shW, waW, hipW, side, back, front, H) {
  const D = S.dress, T = S.top, W = S.swimsuit;
  const body = () => { g.beginPath(); g.moveTo(cx - shW / 2, shY + .6); g.quadraticCurveTo(cx - shW / 2 - .2, shY - .6, cx - shW * .3, shY - .7); g.lineTo(cx + shW * .3, shY - .7); g.quadraticCurveTo(cx + shW / 2 + .2, shY - .6, cx + shW / 2, shY + .6); g.bezierCurveTo(cx + shW / 2 - .2, shY + 4, cx + waW / 2 + .4, waistY - 2, cx + waW / 2, waistY); g.lineTo(cx + hipW / 2 - .4, hipY - .4); g.lineTo(cx - hipW / 2 + .4, hipY - .4); g.lineTo(cx - waW / 2, waistY); g.bezierCurveTo(cx - waW / 2 - .4, waistY - 2, cx - shW / 2 + .2, shY + 4, cx - shW / 2, shY + .6); g.closePath(); };
  const box = [cx - shW / 2, shY, cx + shW / 2, hipY];
  // skin underneath
  paint(g, body, skin, box, { lw: .36 });
  if (sex === 'f' && front && !side) { g.fillStyle = rgba(shade(skin, .82), .5); g.fillRect(cx - .2, shY + 2.2, .4, 1.2); }
  let main = null, neckline = 'crew', sleeveless = false;
  if (D) { main = D.c; neckline = { slip: 'v_straps', shift: 'boat', sundress: 'sweetheart', gown: D.straps === false ? 'strapless' : 'v_straps', wrap: 'v', kaftan: 'deep_v', shirtdress: 'collar', tutu: 'scoop' }[D.cut] || 'scoop'; sleeveless = ['slip', 'shift', 'sundress', 'gown', 'tutu'].includes(D.cut); }
  else if (W) { main = W.c; neckline = W.racing ? 'racer' : 'scoop'; sleeveless = true; }
  else if (T) { main = T.c; neckline = { tee: 'crew', band_tee: 'crew', tank: 'scoop', camisole: 'v_straps', shirt: 'collar', blouse: 'v', sweater: 'crew', turtleneck: 'high', leotard: 'scoop', bikini: 'bikini', polo: 'collar', crop: 'scoop' }[T.type] || 'crew'; sleeveless = ['tank', 'camisole', 'leotard', 'bikini', 'crop'].includes(T.type); }
  if (!main) return;
  const src = D || W || T, chestTop = { crew: shY - .5, high: neckY - .2, collar: shY - .6, boat: shY - .2, scoop: shY + 1.6, v: shY + 1, deep_v: shY + 1, v_straps: shY + 1.8, sweetheart: shY + 2.2, strapless: shY + 2.6, racer: shY + 1.2, bikini: shY + 2.4 }[neckline];
  if (neckline === 'bikini') { // two triangles and a bottom handled by legs
    [-1, 1].forEach(d => paint(g, () => { g.beginPath(); g.moveTo(cx + d * .4, shY + 4.6); g.lineTo(cx + d * shW * .4, shY + 4.6); g.lineTo(cx + d * shW * .2, shY + 2); g.closePath(); }, main, box, { lw: .3 }));
    g.strokeStyle = shade(main, .8); g.lineWidth = .25; g.beginPath(); g.moveTo(cx - shW * .2, shY + 2); g.lineTo(cx - shW * .12, shY - .4); g.moveTo(cx + shW * .2, shY + 2); g.lineTo(cx + shW * .12, shY - .4); g.stroke(); return;
  }
  const bottomY = D ? hipY : W ? hipY + .6 : T.type === 'crop' ? waistY - 1.6 : T.oversized ? hipY + 2.4 : hipY - .4;
  const garment = () => {
    g.beginPath();
    if (sleeveless) { g.moveTo(cx - shW * .36, chestTop); } else { g.moveTo(cx - shW / 2 - .1, shY + .5); g.quadraticCurveTo(cx - shW / 2, shY - .7, cx - shW * .28, shY - .7); }
    // neckline across the front
    if (back) g.lineTo(cx, shY - .7);
    else if (neckline === 'v' || neckline === 'deep_v' || neckline === 'v_straps') { g.lineTo(cx - shW * .16, chestTop - (neckline === 'v_straps' ? .6 : 1.4)); g.lineTo(cx, chestTop + (neckline === 'deep_v' ? 3.6 : 2.2)); g.lineTo(cx + shW * .16, chestTop - (neckline === 'v_straps' ? .6 : 1.4)); }
    else if (neckline === 'sweetheart') { g.quadraticCurveTo(cx - shW * .2, chestTop - 1, cx, chestTop + .6); g.quadraticCurveTo(cx + shW * .2, chestTop - 1, cx + shW * .36, chestTop); }
    else if (neckline === 'scoop' || neckline === 'racer') g.quadraticCurveTo(cx, chestTop + 1.6, cx + shW * .28, sleeveless ? chestTop : shY - .7);
    else if (neckline === 'boat') g.quadraticCurveTo(cx, shY + .5, cx + shW * .3, shY - .3);
    else if (neckline === 'high') { g.lineTo(cx - shW * .16, neckY - .2); g.lineTo(cx + shW * .16, neckY - .2); }
    else g.quadraticCurveTo(cx, shY + .9, cx + shW * .28, shY - .7);
    if (sleeveless) g.lineTo(cx + shW * .36, chestTop); else g.quadraticCurveTo(cx + shW / 2, shY - .7, cx + shW / 2 + .1, shY + .5);
    g.bezierCurveTo(cx + shW / 2 - .2, shY + 4, cx + waW / 2 + .4, waistY - 2, cx + waW / 2 + (T?.oversized ? 1.4 : 0), waistY);
    g.lineTo(cx + hipW / 2 - (D ? 0 : .3) + (T?.oversized ? 1 : 0), bottomY); g.lineTo(cx - hipW / 2 + (D ? 0 : .3) - (T?.oversized ? 1 : 0), bottomY);
    g.lineTo(cx - waW / 2 - (T?.oversized ? 1.4 : 0), waistY); g.bezierCurveTo(cx - waW / 2 - .4, waistY - 2, cx - shW / 2 + .2, shY + 4, sleeveless ? cx - shW * .42 : cx - shW / 2 - .1, sleeveless ? chestTop + 2 : shY + .5);
    g.closePath();
  };
  paint(g, garment, main, box, { hi: 1.18 });
  g.save(); garment(); g.clip(); pattern(g, src, cx - shW, shY - 2, shW * 2, hipY - shY + 4);
  if (src.sequins) for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(cx - shW / 2 + hash(i, 3, 9) * shW, shY + hash(i, 4, 9) * (hipY - shY), .35, .35); }
  if (src.sheen || D?.cut === 'slip' || T?.type === 'camisole') { g.fillStyle = 'rgba(255,255,255,.22)'; ell(g, cx - shW * .2, (shY + waistY) / 2, shW * .12, (waistY - shY) * .4); g.fill(); }
  g.restore();
  // straps, collars, plackets, graphic tees
  if (!back && (neckline === 'v_straps' || neckline === 'sweetheart' || neckline === 'racer')) { g.strokeStyle = shade(main, .85); g.lineWidth = .35; g.beginPath(); g.moveTo(cx - shW * .26, chestTop - .2); g.lineTo(cx - shW * .2, shY - .6); g.moveTo(cx + shW * .26, chestTop - .2); g.lineTo(cx + shW * .2, shY - .6); g.stroke(); }
  if (!back && neckline === 'collar') { paint(g, () => { g.beginPath(); g.moveTo(cx - shW * .26, shY - .8); g.lineTo(cx, shY + 1.4); g.lineTo(cx - shW * .06, shY + 2.2); g.lineTo(cx - shW * .32, shY + .4); g.closePath(); }, shade(main, 1.06), box, { lw: .3 }); paint(g, () => { g.beginPath(); g.moveTo(cx + shW * .26, shY - .8); g.lineTo(cx, shY + 1.4); g.lineTo(cx + shW * .06, shY + 2.2); g.lineTo(cx + shW * .32, shY + .4); g.closePath(); }, shade(main, 1.06), box, { lw: .3 }); if (!T?.open) { g.fillStyle = shade(main, .8); for (let y = shY + 3; y < bottomY - 1; y += 2) g.fillRect(cx - .15, y, .3, .3); } else { g.fillStyle = skin; g.beginPath(); g.moveTo(cx - .8, shY + 1.4); g.lineTo(cx + .8, shY + 1.4); g.lineTo(cx + .4, waistY - 1); g.lineTo(cx - .4, waistY - 1); g.fill(); } }
  if (!back && T?.type === 'band_tee') { g.fillStyle = rgba(shade(main, .45), .7); ell(g, cx, shY + 4.4, shW * .18, 1.6); g.fill(); g.fillStyle = rgba('#c8283a', .6); g.fillRect(cx - 1.2, shY + 3.6, 2.4, .5); }
  if (T?.type === 'sweater' || T?.type === 'turtleneck') { g.fillStyle = rgba(shade(main, .82), .9); g.fillRect(cx - hipW / 2 + .3, bottomY - 1.2, hipW - .6, 1.2); if (T.type === 'turtleneck' && !back) paint(g, () => { rrect(g, cx - shW * .18, neckY - 1.6, shW * .36, 2.4, .8); }, main, box, { lw: .3 }); }
  if (D && D.cut === 'wrap') { g.strokeStyle = shade(main, .78); g.lineWidth = .3; g.beginPath(); g.moveTo(cx - shW * .16, chestTop - 1.4); g.lineTo(cx + waW * .5, waistY); g.stroke(); }
  if (D && (D.cut === 'shift' || D.cut === 'shirtdress' || D.cut === 'sundress')) { g.fillStyle = rgba(shade(main, .75), .55); g.fillRect(cx - waW / 2, waistY - .4, waW, .8); }
}

function arms(g, S, sex, skin, cx, shY, waistY, hipY, shW, swing, side, back, seated, H) {
  const T = S.top, D = S.dress, O = S.outer;
  let sleeve = 'none', sc = skin;
  if (O && !['wrap'].includes(O.type)) { sleeve = O.type === 'fur' ? 'long' : 'long'; sc = O.c; }
  else if (T) { sleeve = T.sleeves || ({ tee: 'short', band_tee: 'short', shirt: 'long', blouse: 'long', sweater: 'long', turtleneck: 'long', polo: 'short' }[T.type] || 'none'); sc = T.c; }
  else if (D) { sleeve = D.cut === 'shirtdress' ? 'rolled' : D.cut === 'kaftan' ? 'wide' : 'none'; sc = D.c; }
  const armLen = H * .36, w = sex === 'm' ? 2.5 : 2.05;
  const sides = side ? [[1, -swing]] : [[-1, swing], [1, -swing]];
  sides.forEach(([d, sw]) => {
    const x0 = side ? cx + .4 : cx + d * (shW / 2 - .6), y0 = shY + .5, elbowY = y0 + armLen * .48, handY = y0 + armLen, out = side ? 0 : d * (seated ? .6 : 1.2);
    const fx = side ? sw * 2.2 : sw * .5, ex = x0 + out * .6 + fx * .5, hx = x0 + out + fx;
    const limb = (yA, yB, wA, wB) => () => { const xa = x0 + (ex - x0) * ((yA - y0) / (elbowY - y0 || 1)), t2 = (yB - y0) / (handY - y0), xb = x0 + (hx - x0) * t2; g.beginPath(); g.moveTo(xa - wA / 2, yA); g.lineTo(xa + wA / 2, yA); g.lineTo(xb + wB / 2, yB); g.lineTo(xb - wB / 2, yB); g.closePath(); };
    // bare arm
    paint(g, limb(y0, handY - 1, w, w * .62), skin, [x0 - 1, y0, x0 + 1, handY], { lw: .32 });
    // sleeve
    const sl = { none: 0, short: armLen * .3, rolled: armLen * .55, long: armLen * .93, wide: armLen * .7 }[sleeve];
    if (sl) { const yb = y0 + sl; paint(g, limb(y0 - .6, yb, w + .7, sleeve === 'wide' ? w * 1.6 : w * .9 + (sleeve === 'long' ? .2 : .5)), sc, [x0 - 1, y0, x0 + 1, yb], { lw: .34 }); if (O?.type === 'fur') { g.fillStyle = rgba(shade(sc, 1.25), .5); for (let i = 0; i < 6; i++) g.fillRect(x0 - 1 + hash(i, d, 5) * 2, y0 + hash(i, d, 6) * sl, .5, .5); } }
    // hand
    fillEll(g, hx, handY - .4, w * .42, .95, shade(skin, .97)); g.strokeStyle = rgba(shade(skin, .62), .6); g.lineWidth = .25; ell(g, hx, handY - .4, w * .42, .95); g.stroke();
  });
}

function coatTails(g, O, cx, shY, waistY, hem, shW, hipW, swing, side, front) {
  const c = O.c || '#b8915e', w = Math.max(shW, hipW) + 2.4, sw = swing * .8;
  const path = () => { g.beginPath(); g.moveTo(cx - shW / 2 - .5, shY + 1); g.lineTo(cx - w / 2 + sw, hem); g.quadraticCurveTo(cx + sw, hem + .8, cx + w / 2 + sw, hem); g.lineTo(cx + shW / 2 + .5, shY + 1); g.closePath(); };
  paint(g, path, c, [cx - w / 2, shY, cx + w / 2, hem], { hi: 1.16 });
  if (O.type === 'fur') { g.save(); path(); g.clip(); for (let i = 0; i < 160; i++) { g.fillStyle = rgba(shade(c, hash(i, 2, 1) > .5 ? 1.25 : .78), .55); g.fillRect(cx - w / 2 + hash(i, 1, 7) * w, shY + hash(i, 3, 7) * (hem - shY), .5, 1); } g.restore(); }
  if (O.type === 'trench') { g.fillStyle = shade(c, .8); g.fillRect(cx - w / 2 + 1, waistY - .3, w - 2, .7); }
}
function outerFront(g, O, cx, neckY, shY, waistY, hipY, shW, waW, hipW, side, back, front, longCoat) {
  const c = O.c || '#b8915e', bottom = longCoat ? hipY + 2 : O.type === 'hoodie' || O.type === 'sweater' ? hipY : hipY - .4, open = O.open || ['cardigan', 'blazer', 'dinner_jacket', 'robe', 'fur', 'coat', 'trench', 'denim_jacket', 'leather_jacket', 'suit_jacket'].includes(O.type) && O.open !== 0;
  const gap = back ? 0 : open ? (O.type === 'robe' || O.type === 'fur' ? 2.6 : 1.8) : 0;
  [-1, 1].forEach(d => {
    if (side && d < 0) return;
    const path = () => { g.beginPath(); g.moveTo(cx + d * (gap / 2 + .2), shY - .2); g.lineTo(cx + d * shW * .3, shY - .8); g.quadraticCurveTo(cx + d * (shW / 2 + .2), shY - .6, cx + d * (shW / 2 + .3), shY + .8); g.lineTo(cx + d * (waW / 2 + .8), waistY); g.lineTo(cx + d * (hipW / 2 + .6), bottom); g.lineTo(cx + d * (gap / 2 + .2), bottom); g.closePath(); };
    paint(g, path, c, [cx - shW / 2, shY, cx + shW / 2, bottom], { hi: 1.15 });
    if (!back && ['blazer', 'dinner_jacket', 'suit_jacket', 'trench', 'coat'].includes(O.type)) paint(g, () => { g.beginPath(); g.moveTo(cx + d * (gap / 2 + .2), shY - .2); g.lineTo(cx + d * shW * .32, shY - .6); g.lineTo(cx + d * (gap / 2 + 1.6), shY + 4.4); g.lineTo(cx + d * (gap / 2 + .2), shY + 6); g.closePath(); }, shade(c, O.type === 'dinner_jacket' ? .9 : 1.08), [cx - 2, shY, cx + 2, shY + 6], { lw: .28 });
    if (O.type === 'fur') { g.save(); path(); g.clip(); for (let i = 0; i < 90; i++) { g.fillStyle = rgba(shade(c, hash(i, d, 1) > .5 ? 1.28 : .76), .6); g.fillRect(cx + d * hash(i, 1, d + 3) * shW * .6, shY + hash(i, 2, d + 3) * (bottom - shY), .5, .9); } g.restore(); }
  });
  if (O.type === 'hoodie' && !back) { paint(g, () => { ell(g, cx, shY - .4, shW * .34, 1.3); }, shade(c, .9), [cx - 2, shY - 1, cx + 2, shY + 1], { lw: .28 }); g.strokeStyle = '#f2ede2'; g.lineWidth = .25; g.beginPath(); g.moveTo(cx - .6, shY + .4); g.lineTo(cx - .7, shY + 3); g.moveTo(cx + .6, shY + .4); g.lineTo(cx + .7, shY + 3); g.stroke(); }
  if (O.type === 'chef_jacket' && !back) { g.fillStyle = '#d8d4cc'; for (let y = shY + 1; y < hipY - 1; y += 2) { g.fillRect(cx - 1.4, y, .5, .5); g.fillRect(cx + 1, y, .5, .5); } }
}

function head(g, p, L, sex, skin, cx, cy, hw, hh, side, back, front) {
  const mk = p.makeup || {}, ex = side ? .9 : 0;
  // face shape: softer and narrower at the chin for women, squarer jaw for men
  const face = () => { g.beginPath(); if (side) { g.moveTo(cx - hw * .5, cy - hh * .5); g.quadraticCurveTo(cx + hw * .6, cy - hh * .62, cx + hw * .62, cy - hh * .05); g.lineTo(cx + hw * .82, cy + hh * .1); g.lineTo(cx + hw * .62, cy + hh * .2); g.quadraticCurveTo(cx + hw * .58, cy + hh * .52, cx + hw * .1, cy + hh * .54); g.quadraticCurveTo(cx - hw * .5, cy + hh * .4, cx - hw * .52, cy); g.closePath(); } else { const jw = sex === 'm' ? .44 : .32; g.moveTo(cx, cy - hh * .56); g.bezierCurveTo(cx + hw * .62, cy - hh * .56, cx + hw * .56, cy + hh * .1, cx + hw * jw, cy + hh * .36); g.quadraticCurveTo(cx, cy + hh * .62, cx - hw * jw, cy + hh * .36); g.bezierCurveTo(cx - hw * .56, cy + hh * .1, cx - hw * .62, cy - hh * .56, cx, cy - hh * .56); g.closePath(); } };
  paint(g, face, skin, [cx - hw / 2, cy - hh / 2, cx + hw / 2, cy + hh / 2], { hi: 1.1, lo: .9, lw: .34 });
  if (back) return;
  // ears
  if (!side) [-1, 1].forEach(d => fillEll(g, cx + d * hw * .5, cy + hh * .02, .45, .75, shade(skin, .93)));
  const eyeY = cy + hh * .02, eyeC = L.eyes || '#5a4a3a', brow = L.brows || shade(L.hair || '#5a3a2a', .8);
  const eyesAt = side ? [cx + hw * .36] : [cx - hw * .22, cx + hw * .22];
  eyesAt.forEach(x => {
    // white, iris with a highlight, lash line
    fillEll(g, x, eyeY, side ? .38 : .55, .36, '#fbf7f2');
    fillEll(g, x + (side ? .12 : 0), eyeY + .02, .33, .33, eyeC); fillEll(g, x + (side ? .12 : 0), eyeY + .02, .16, .16, '#1a1418');
    g.fillStyle = 'rgba(255,255,255,.95)'; g.fillRect(x - .12 + (side ? .12 : 0), eyeY - .2, .17, .17);
    const lashC = sex === 'm' ? shade(brow, .8) : '#1e1416', lineW = sex === 'm' ? .2 : mk.eyes === 'winged' || mk.eyes === 'heavy_lash' ? .36 : mk.eyes === 'bare' ? .2 : .28;
    g.strokeStyle = lashC; g.lineWidth = lineW; g.beginPath(); g.moveTo(x - .62, eyeY - .05); g.quadraticCurveTo(x, eyeY - .5, x + .62, eyeY - .1); if (mk.eyes === 'winged' && sex === 'f') g.lineTo(x + (x < cx ? -.1 : .95), eyeY - .38); g.stroke();
    if (mk.eyes === 'smoky') { g.fillStyle = 'rgba(70,50,60,.35)'; ell(g, x, eyeY - .3, .8, .45); g.fill(); }
    // brow
    g.strokeStyle = brow; g.lineWidth = sex === 'm' ? .42 : .3; g.beginPath(); g.moveTo(x - .62, eyeY - .95); g.quadraticCurveTo(x, eyeY - (sex === 'm' ? 1.15 : 1.3), x + .66, eyeY - (sex === 'm' ? 1.0 : 1.05)); g.stroke();
  });
  // nose shadow, cheeks, lips
  g.fillStyle = rgba(shade(skin, .74), .55); g.fillRect(cx + (side ? hw * .62 : .1), cy + hh * .16, .32, .32);
  if (mk.blush || sex === 'f') { const bc = mk.blush ? 'rgba(232,110,120,.28)' : 'rgba(232,130,130,.14)'; eyesAt.forEach(x => fillEll(g, x + (x < cx ? -.25 : .25), cy + hh * .23, .6, .32, bc)); }
  if (L.freckles) { g.fillStyle = rgba(shade(skin, .62), .55); for (let i = 0; i < 8; i++) g.fillRect(cx - hw * .3 + hash(i, 1, 4) * hw * .6, cy + hh * .1 + hash(i, 2, 4) * hh * .14, .2, .2); }
  const lip = { bare: shade(skin, .8), nude: '#c98c80', pink_gloss: '#ec7f9a', cherry: '#d42c42', red: '#b81c30', berry: '#8e2846' }[mk.lips || (sex === 'm' ? 'bare' : 'nude')] || '#c98c80';
  const mx = cx + (side ? hw * .5 : 0), my = cy + hh * .34;
  fillEll(g, mx, my, side ? .35 : .62, sex === 'm' ? .16 : .26, lip);
  if (sex === 'f' && mk.lips && mk.lips !== 'bare') { g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(mx - .2, my - .12, .3, .1); }
  if (sex === 'm' && (L.marks || []).includes('stubble')) { g.fillStyle = rgba(shade(L.hair || '#3a2a20', .9), .22); g.beginPath(); g.moveTo(cx - hw * .42, cy + hh * .18); g.quadraticCurveTo(cx, cy + hh * .66, cx + hw * .42, cy + hh * .18); g.lineTo(cx + hw * .3, cy + hh * .28); g.quadraticCurveTo(cx, cy + hh * .46, cx - hw * .3, cy + hh * .28); g.fill(); }
}

// ---- hair ----
const LONG = { long_waves: 1, long_straight: 1, teased_waves: 1, braid: .6, blowout: .82, slicked_wet: .8, ponytail: .5 };
function hairBack(g, style, c, cx, cy, hw, hh, shY, waistY, front, side, back, swing) {
  const len = LONG[style]; if (!len) return;
  const bottom = style === 'blowout' ? shY + (waistY - shY) * .55 : style === 'ponytail' ? shY + 4 : shY + (waistY - shY) * (style === 'teased_waves' ? .9 : len);
  const w = hw * (style === 'teased_waves' ? 1.45 : style === 'blowout' ? 1.32 : 1.16), wave = style === 'long_waves' || style === 'teased_waves' || style === 'blowout';
  if (style === 'ponytail') { if (side || back) paint(g, () => { g.beginPath(); g.moveTo(cx - (side ? hw * .5 : .8), cy - hh * .1); g.quadraticCurveTo(cx - (side ? hw * 1.1 : 1.6) - swing * .4, cy + hh * .8, cx - (side ? hw * .8 : 0), bottom); g.quadraticCurveTo(cx - (side ? hw * .4 : -1.6), cy + hh * .8, cx + (side ? -hw * .2 : .8), cy - hh * .1); g.closePath(); }, c, [cx - 2, cy, cx + 2, bottom]); return; }
  if (style === 'braid') { if (!front) { for (let y = cy; y < bottom; y += 1.3) paint(g, () => ell(g, cx - (side ? hw * .4 : 0) + ((y * 3 | 0) % 2 ? .3 : -.3), y, .9, .8), c, [cx - 1, y - 1, cx + 1, y + 1], { lw: .25 }); } return; }
  const path = () => { g.beginPath(); g.moveTo(cx - w / 2, cy - hh * .2); if (wave) { for (let y = cy, i = 0; y <= bottom; y += 1.6, i++) g.lineTo(cx - w / 2 - (i % 2 ? .5 : -.1) - (y - cy) * .05, y); } else g.lineTo(cx - w / 2 - (bottom - cy) * .04, bottom); g.quadraticCurveTo(cx, bottom + (wave ? 1.6 : .8), cx + w / 2 + (bottom - cy) * .04, bottom); if (wave) { for (let y = bottom, i = 0; y >= cy; y -= 1.6, i++) g.lineTo(cx + w / 2 + (i % 2 ? .5 : -.1) + (y - cy) * .05, y); } g.lineTo(cx + w / 2, cy - hh * .2); g.closePath(); };
  paint(g, path, c, [cx - w / 2, cy, cx + w / 2, bottom], { hi: 1.12, lo: .78 });
  strands(g, c, cx - w / 2, cy, w, bottom - cy, wave);
}
function strands(g, c, x, y, w, h, wave) { g.strokeStyle = rgba(shade(c, 1.35), .4); g.lineWidth = .25; for (let i = 1; i < 6; i++) { const xx = x + w * i / 6; g.beginPath(); g.moveTo(xx, y + 1); for (let k = 1; k <= 4; k++) g.lineTo(xx + (wave ? (k % 2 ? .5 : -.5) : 0), y + h * k / 4); g.stroke(); } g.strokeStyle = rgba(shade(c, .7), .35); for (let i = 1; i < 5; i++) { const xx = x + w * (i + .5) / 6; g.beginPath(); g.moveTo(xx, y + 2); g.lineTo(xx + (wave ? .4 : 0), y + h - 1); g.stroke(); } }
function hairFront(g, style, c, cx, cy, hw, hh, front, side, back, sex) {
  const top = cy - hh * .58, glossy = (path, box) => { paint(g, path, c, box, { hi: 1.2, lo: .82 }); g.save(); path(); g.clip(); g.fillStyle = rgba(shade(c, 1.6), .32); g.beginPath(); g.ellipse(cx - hw * .15, cy - hh * .38, hw * .32, hh * .1, -.3, 0, 7); g.fill(); g.restore(); };
  if (back) { // the whole back of the head
    const w = LONG[style] ? hw * 1.16 : hw * 1.04;
    glossy(() => { g.beginPath(); g.ellipse(cx, cy - hh * .05, w / 2 + .1, hh * .58, 0, 0, 7); }, [cx - w / 2, top, cx + w / 2, cy + hh / 2]);
    if (['low_bun', 'high_bun', 'messy_bun'].includes(style)) glossy(() => { ell(g, cx, style === 'high_bun' ? cy - hh * .5 : cy + hh * .3, hw * .3, hh * .22); }, [cx - 1, cy, cx + 1, cy + 2]);
    return;
  }
  if (sex === 'm') {
    const vol = { short_neat: .14, short_messy: .2, curls: .28, slick_back: .1, tousled: .26, sun_streaked: .18, silver_temples: .12, cropped: .08 }[style] ?? .16;
    glossy(() => { g.beginPath(); g.moveTo(cx - hw * .56, cy - hh * .02); g.quadraticCurveTo(cx - hw * .66, top - hh * vol, cx, top - hh * vol * 1.1); g.quadraticCurveTo(cx + hw * .66, top - hh * vol, cx + hw * .56, cy - hh * .02); g.quadraticCurveTo(cx + hw * .46, cy - hh * .3, cx + hw * .2, cy - hh * .34); if (style === 'tousled' || style === 'short_messy' || style === 'curls') { g.lineTo(cx + hw * .05, cy - hh * .22); g.lineTo(cx - hw * .12, cy - hh * .34); g.lineTo(cx - hw * .3, cy - hh * .24); } else if (style === 'slick_back') g.quadraticCurveTo(cx, cy - hh * .44, cx - hw * .2, cy - hh * .36); else g.quadraticCurveTo(cx - hw * .05, cy - hh * .42, cx - hw * .3, cy - hh * .32); g.quadraticCurveTo(cx - hw * .5, cy - hh * .28, cx - hw * .56, cy - hh * .02); g.closePath(); }, [cx - hw / 2, top, cx + hw / 2, cy]);
    if (style === 'curls') for (let i = 0; i < 10; i++) fillEll(g, cx - hw * .5 + hash(i, 1, 1) * hw, top - hh * .1 + hash(i, 2, 1) * hh * .3, .6, .6, shade(c, 1.15));
    if (style === 'silver_temples') [-1, 1].forEach(d => { g.fillStyle = 'rgba(220,220,224,.8)'; g.fillRect(cx + d * hw * .5 - .3, cy - hh * .24, .6, hh * .22); });
    if (style === 'sun_streaked') { g.strokeStyle = 'rgba(255,236,170,.55)'; g.lineWidth = .3; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(cx - hw * .4 + i * hw * .26, top); g.lineTo(cx - hw * .3 + i * hw * .26, cy - hh * .3); g.stroke(); } }
    return;
  }
  const crown = style === 'teased_waves' ? hh * .3 : style === 'blowout' ? hh * .18 : style === 'high_bun' ? hh * .02 : hh * .08;
  const sideW = LONG[style] ? hw * (style === 'teased_waves' ? .74 : style === 'blowout' ? .68 : .6) : hw * .56;
  const part = side ? 0 : (style === 'long_straight' || style === 'slicked_wet') ? 0 : -hw * .12;
  glossy(() => { g.beginPath();
    g.moveTo(cx - sideW, cy + (LONG[style] ? hh * .5 : hh * .06));
    g.quadraticCurveTo(cx - sideW - .3, top - crown, cx + part, top - crown);
    g.quadraticCurveTo(cx + sideW + .3, top - crown, cx + sideW, cy + (LONG[style] ? hh * .5 : hh * .06));
    if (side) { g.lineTo(cx + hw * .3, cy - hh * .25); g.quadraticCurveTo(cx, cy - hh * .38, cx - hw * .5, cy - hh * .1); }
    else if (style === 'bob' || style === 'pixie') { g.lineTo(cx + hw * .42, cy - hh * .05); g.quadraticCurveTo(cx + hw * .25, cy - hh * .42, cx - hw * .1, cy - hh * .34); g.quadraticCurveTo(cx - hw * .42, cy - hh * .3, cx - hw * .44, cy - hh * .05); }
    else { g.lineTo(cx + hw * .42, cy + hh * .2); g.quadraticCurveTo(cx + hw * .4, cy - hh * .34, cx + part, cy - hh * .44); g.quadraticCurveTo(cx - hw * .42, cy - hh * .32, cx - hw * .44, cy + hh * .22); }
    g.closePath(); }, [cx - sideW, top, cx + sideW, cy + hh / 2]);
  if (LONG[style] && !side) strands(g, c, cx - sideW, cy - hh * .2, sideW * .5, hh * .7, style !== 'long_straight');
  if (style === 'low_bun' || style === 'messy_bun') glossy(() => { ell(g, cx + (side ? -hw * .5 : 0), cy + hh * .38, hw * .3, hh * .2); }, [cx - 2, cy, cx + 2, cy + 2]);
  if (style === 'high_bun') glossy(() => { ell(g, cx - (side ? hw * .2 : 0), top - hh * .14, hw * .26, hh * .2); }, [cx - 2, top - 2, cx + 2, top]);
  if (style === 'messy_bun') { g.strokeStyle = c; g.lineWidth = .3; [[-1, 1], [1, .6]].forEach(([d, k]) => { g.beginPath(); g.moveTo(cx + d * hw * .38, cy - hh * .1); g.quadraticCurveTo(cx + d * hw * .55, cy + hh * .2 * k, cx + d * hw * .42, cy + hh * .4); g.stroke(); }); }
}

function accessories(g, acc, p, L, sex, skin, cx, cy, hw, hh, neckY, shY, waistY, hipY, shW, side, back, front, swing) {
  acc.forEach(a => {
    const c = a.c;
    if (a.k === 'earrings' && !back) { const col = c || { diamond: '#ffffff', pearl: '#f6efe2', hoops: '#e2b84a', gold: '#e2b84a', mismatched: '#e8a0c0', silver_stud: '#d8dce2' }[a.type] || '#e2b84a'; const xs = side ? [cx - hw * .05] : [cx - hw * .5, cx + hw * .5]; xs.forEach((x, i) => { if (a.type === 'hoops') { g.strokeStyle = col; g.lineWidth = .25; g.beginPath(); g.arc(x, cy + hh * .3, .55, 0, 7); g.stroke(); } else { fillEll(g, x, cy + hh * .2, .3, .3, a.type === 'mismatched' ? ['#e8a0c0', '#7fb6d6'][i] : col); g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(x - .1, cy + hh * .14, .14, .14); } }); }
    if (a.k === 'neck' && !back) { const col = c || { pearls: '#f6efe2', gold_chain: '#e2b84a', cross: '#e2b84a', sapphire: '#2a4ab8', choker: '#1d1a1c', chains: '#e2b84a', locket: '#e2b84a', tie: '#1f2e52', bow_tie: '#1d1a1c', scarf: '#c8283a' }[a.type];
      if (a.type === 'tie') { g.fillStyle = col; g.beginPath(); g.moveTo(cx - .5, shY); g.lineTo(cx + .5, shY); g.lineTo(cx + .7, waistY - 2); g.lineTo(cx, waistY - 1); g.lineTo(cx - .7, waistY - 2); g.fill(); }
      else if (a.type === 'bow_tie') { g.fillStyle = col; g.beginPath(); g.moveTo(cx - 1.2, shY - .9); g.lineTo(cx + 1.2, shY + .1); g.lineTo(cx + 1.2, shY - .9); g.lineTo(cx - 1.2, shY + .1); g.fill(); }
      else if (a.type === 'scarf') { paint(g, () => { rrect(g, cx - shW * .26, neckY - .4, shW * .52, 2, .8); }, col, [cx - 2, neckY, cx + 2, neckY + 2], { lw: .25 }); g.fillStyle = col; g.fillRect(cx + .6, neckY + 1, 1, 3.4); }
      else if (a.type === 'choker') { g.fillStyle = col; g.fillRect(cx - hw * .26, neckY + .3, hw * .52, .5); }
      else { const pearls = a.type === 'pearls'; g.strokeStyle = col; g.lineWidth = pearls ? .4 : .2; g.beginPath(); g.moveTo(cx - shW * .2, shY - .6); g.quadraticCurveTo(cx, shY + (pearls ? 2.2 : 2.8), cx + shW * .2, shY - .6); g.stroke(); if (pearls) for (let i = 0; i <= 8; i++) { const t = i / 8, x = cx - shW * .2 + shW * .4 * t, y = shY - .6 + Math.sin(t * Math.PI) * 2.6; fillEll(g, x, y, .26, .26, '#fbf7ee'); }
        if (a.type === 'cross') { g.fillStyle = col; g.fillRect(cx - .12, shY + 2.2, .24, 1.2); g.fillRect(cx - .4, shY + 2.5, .8, .22); } if (a.type === 'sapphire' || a.type === 'locket') fillEll(g, cx, shY + 2.6, .5, .55, col); if (a.type === 'chains') { g.beginPath(); g.moveTo(cx - shW * .22, shY - .4); g.quadraticCurveTo(cx, shY + 4, cx + shW * .22, shY - .4); g.stroke(); } } }
    if (a.k === 'head') { const col = c || { headband: '#1d1a1c', bow: '#e8506a', scarf: '#c8283a', beret: '#1d1a1c', cap: '#1f2e52', sunhat: '#e8d8b0', flower_crown: '#f4a0b8', turban: '#f2ece0', sunglasses_up: '#2a2220' }[a.type];
      if (a.type === 'headband') { g.strokeStyle = col; g.lineWidth = .7; g.beginPath(); g.ellipse(cx, cy - hh * .2, hw * .55, hh * .4, 0, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); }
      else if (a.type === 'bow') { const x = back ? cx : cx + hw * .42, y = back ? cy + hh * .2 : cy - hh * .42; paint(g, () => { g.beginPath(); g.moveTo(x, y); g.lineTo(x - 1.5, y - .9); g.lineTo(x - 1.5, y + .9); g.closePath(); g.moveTo(x, y); g.lineTo(x + 1.5, y - .9); g.lineTo(x + 1.5, y + .9); g.closePath(); }, col, [x - 1, y - 1, x + 1, y + 1], { lw: .2 }); g.fillStyle = col; g.fillRect(x - .3, y, .3, 2); }
      else if (a.type === 'beret') paint(g, () => { ell(g, cx + hw * .15, cy - hh * .5, hw * .62, hh * .2, -.15); }, col, [cx - 2, cy - hh, cx + 2, cy], { lw: .3 });
      else if (a.type === 'cap') paint(g, () => { g.beginPath(); g.ellipse(cx, cy - hh * .36, hw * .56, hh * .3, 0, Math.PI, 0); g.lineTo(cx + hw * .8, cy - hh * .3); g.lineTo(cx - hw * .56, cy - hh * .3); g.closePath(); }, col, [cx - 2, cy - hh, cx + 2, cy], { lw: .3 });
      else if (a.type === 'sunhat') paint(g, () => { ell(g, cx, cy - hh * .38, hw * 1.15, hh * .2); g.moveTo(cx + hw * .42, cy - hh * .4); g.ellipse(cx, cy - hh * .5, hw * .42, hh * .25, 0, 0, 7); }, col, [cx - 3, cy - hh, cx + 3, cy], { lw: .3 });
      else if (a.type === 'turban') paint(g, () => { ell(g, cx, cy - hh * .42, hw * .6, hh * .34); }, col, [cx - 2, cy - hh, cx + 2, cy], { lw: .3 });
      else if (a.type === 'flower_crown') for (let i = 0; i < 7; i++) { const t = i / 6, x = cx - hw * .55 + t * hw * 1.1, y = cy - hh * .42 - Math.sin(t * Math.PI) * hh * .14; fillEll(g, x, y, .55, .5, ['#f4a0b8', '#ffffff', '#f6d26a', '#e8506a'][i % 4]); }
      else if (a.type === 'scarf') paint(g, () => { ell(g, cx, cy - hh * .36, hw * .6, hh * .26); }, col, [cx - 2, cy - hh, cx + 2, cy], { lw: .3 });
      else if (a.type === 'sunglasses_up' && !back) { g.fillStyle = col; [-1, 1].forEach(d => fillEll(g, cx + d * hw * .22, cy - hh * .48, .7, .4, col)); } }
    if (a.k === 'face' && !back) { const col = c || '#2a2220'; const xs = side ? [cx + hw * .36] : [cx - hw * .22, cx + hw * .22]; xs.forEach(x => { fillEll(g, x, cy + hh * .03, a.type === 'reading_glasses' ? .55 : .8, a.type === 'aviators' ? .65 : .55, a.type === 'reading_glasses' ? 'rgba(255,255,255,.2)' : col); if (a.type !== 'reading_glasses') { g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(x - .4, cy - hh * .04, .3, .15); } }); if (!side) { g.fillStyle = col; g.fillRect(cx - .3, cy - .1, .6, .2); } }
    if (a.k === 'wrist' && !back) { const x = side ? cx + .3 : cx - shW / 2 - .2, y = hipY - 1.6; g.fillStyle = c || (a.type === 'watch' ? '#d8b04a' : a.type === 'recovery_chip' ? '#c8a050' : '#f6f2ea'); g.fillRect(x - .7, y, 1.4, .5); }
    if (a.k === 'hand') { const x = side ? cx - 1 : cx + shW / 2 + 1, y = hipY;
      if (a.type === 'bag' || a.type === 'ballet_bag') { g.strokeStyle = shade(c || '#c8a070', .7); g.lineWidth = .25; g.beginPath(); g.moveTo(cx + shW * .3, shY); g.lineTo(x, y - 1); g.stroke(); paint(g, () => { rrect(g, x - 1.6, y - 1.2, 3.2, 2.4, .6); }, c || '#c8a070', [x - 1, y - 1, x + 1, y + 1], { lw: .25 }); }
      else if (a.type === 'towel') paint(g, () => { rrect(g, cx - shW / 2 - .4, shY - .4, 2, 6, .6); }, c || '#f4efe4', [cx - 3, shY, cx, shY + 6], { lw: .25 });
      else if (a.type === 'camera') paint(g, () => { rrect(g, cx - 1.6, shY + 3, 3.2, 2.2, .4); }, c || '#1d1a1c', [cx - 1, shY + 3, cx + 1, shY + 5], { lw: .2 });
      else paint(g, () => { rrect(g, x - 1, y - 2.2, 2, 2.6, .3); }, c || ({ planner: '#c8283a', notebook: '#c8b48a', book: '#2a4a7a', flask: '#c9ccd2', cigarette_case: '#d8b04a' }[a.type] || '#6a4a3a'), [x - 1, y - 2, x + 1, y], { lw: .2 }); }
  });
}

// ---- cache & draw ----
const CACHE = new Map();
export function figureKey(p) { return JSON.stringify([p.look, p.layers, p.hairStyle, p.makeup, p.wet ? 1 : 0]); }
export function figureCanvas(p, dir, ph, pose) {
  const key = (p._key ||= figureKey(p)) + dir + ph + pose;
  let c = CACHE.get(key);
  if (c) return c;
  c = document.createElement('canvas'); c.width = FIG_W * SS; c.height = FIG_H * SS;
  const g = c.getContext('2d'); g.scale(SS, SS);
  try { paintFigure(g, p, dir, ph, pose); } catch (e) { console.error('figure paint failed', e); }
  if (CACHE.size > 900) CACHE.delete(CACHE.keys().next().value);
  CACHE.set(key, c);
  return c;
}
// Draw a person at world position (x, y) = their feet.
export function drawPerson(ctx, p, x, y, dir, step, moving, pose = 'stand', opts = {}) {
  const ph = moving ? Math.floor(step) % 4 : 0;
  if (pose === 'lie') { // lying down: the standing picture turned on its side
    const c = figureCanvas(p, 'down', 0, 'stand');
    ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(-Math.PI / 2); ctx.drawImage(c, -FEET_Y + 8, -FIG_W / 2, FIG_H, FIG_W); ctx.restore(); return;
  }
  const c = figureCanvas(p, dir, ph, pose === 'sit' ? 'sit' : 'stand');
  if (!opts.noShadow && pose !== 'swim') { ctx.fillStyle = 'rgba(40,24,40,.24)'; ctx.beginPath(); ctx.ellipse(x + 1, y, 7, 2.4, 0, 0, 7); ctx.fill(); }
  if (pose === 'swim') { // only head and shoulders above the water, with a ring of ripples
    ctx.save(); ctx.beginPath(); ctx.rect(x - FEET_X, y - FEET_Y, FIG_W, FEET_Y * .42); ctx.clip(); ctx.drawImage(c, x - FEET_X, y - FEET_Y + 20, FIG_W, FIG_H); ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = .7; ctx.beginPath(); ctx.ellipse(x, y - FEET_Y * .58 + 20 + 3, 7 + Math.sin(opts.time / 300) * 1, 2.2, 0, 0, 7); ctx.stroke(); return;
  }
  const dy = pose === 'sit' ? 2 : 0;
  ctx.drawImage(c, x - FEET_X, y - FEET_Y + dy, FIG_W, FIG_H);
}
