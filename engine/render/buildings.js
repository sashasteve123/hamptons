// Building exteriors in 3/4 view. A building stands on a footprint (x, y, w, d tiles); its front
// wall rises from the footprint's bottom edge and its roof reaches back (and up) over the footprint,
// so anyone walking behind a house is hidden by it. Everything is driven by data:
// { style, w, d, storeys, wall, trim, roof, roofType, door, porch, dormers, chimneys, gables, ... }
import { TS, hash, shade, mix, rgba, clamp } from '../core/util.js';
import { rrect, ell, fillEll, vgradFill, hgradFill, radial, courses, LOOK } from './paint.js';
import { fbm } from './ground.js'; // LOOK: weathering in drifts

export const STYLES = {
  shingle: { wall: '#a8a49c', trim: '#f7f3ea', roof: '#6c6a6c', roofType: 'gable', siding: 'shingle', storeys: 2, porch: true },
  shingle_grand: { wall: '#aaa59c', trim: '#f8f4ec', roof: '#666468', roofType: 'gambrel', siding: 'shingle', storeys: 2, porch: true, chimneys: 2, dormers: 3 },
  georgian: { wall: '#f2ece0', trim: '#ffffff', roof: '#4e5560', roofType: 'hip', siding: 'smooth', storeys: 2, shutters: '#2a3a34', portico: true, chimneys: 2 },
  brick: { wall: '#b0583e', trim: '#f6f0e4', roof: '#4a4f58', roofType: 'hip', siding: 'brick', storeys: 2, shutters: '#1e2e2a', portico: true, chimneys: 2, ivy: true },
  glass: { wall: '#f4f2ee', trim: '#2a2a2e', roof: '#e8e6e2', roofType: 'flat', siding: 'glass', storeys: 2 },
  cottage: { wall: '#f4efe4', trim: '#ffffff', roof: '#7a6e66', roofType: 'gable', siding: 'clapboard', storeys: 1, roses: true, boxes: true, shutters: '#6a8aa0' },
  clapboard: { wall: '#f2ede2', trim: '#ffffff', roof: '#5e5a5a', roofType: 'gable', siding: 'clapboard', storeys: 2, shop: true },
  hotel: { wall: '#f8f4ec', trim: '#ffffff', roof: '#5e7a74', roofType: 'hip', siding: 'smooth', storeys: 3, porch: true, awnings: '#2f6f8f', flags: true },
  church: { wall: '#f4f0e8', trim: '#ffffff', roof: '#5a5a62', roofType: 'gable', siding: 'clapboard', storeys: 2, steeple: true, arched: true },
  barn: { wall: '#9a4a3a', trim: '#f2ece0', roof: '#5a5658', roofType: 'gambrel', siding: 'boards', storeys: 2, barnDoor: true },
  diner: { wall: '#e8e6e0', trim: '#c8283a', roof: '#d8d6d2', roofType: 'flat', siding: 'chrome', storeys: 1, neon: '#ff4f7a' },
  motel: { wall: '#f0e4cc', trim: '#3a8a8a', roof: '#c06a4a', roofType: 'flat', siding: 'smooth', storeys: 1, neon: '#ff5f8a' },
  boathouse: { wall: '#9e9a92', trim: '#f6f2ea', roof: '#5e5c60', roofType: 'gable', siding: 'shingle', storeys: 1, wideDoor: true },
  pool_house: { wall: '#f6f2ea', trim: '#ffffff', roof: '#6a6e74', roofType: 'hip', siding: 'smooth', storeys: 1, colonnade: true },
  saltbox: { wall: '#e8e2d4', trim: '#ffffff', roof: '#5a5658', roofType: 'gable', siding: 'clapboard', storeys: 2 },
  farmhouse: { wall: '#ece4d2', trim: '#f6f2ea', roof: '#6a5e58', roofType: 'gable', siding: 'clapboard', storeys: 2, porch: true, peel: true },
  // MAP: a weathered fish shack (gable end to the lane, floats on the wall), a Cape Cod cottage under its big roof
  shack: { wall: '#9a958c', trim: '#ece6da', roof: '#5e5a5c', roofType: 'front', siding: 'boards', storeys: 1, buoys: true },
  cape: { wall: '#bdb6aa', trim: '#fbf8f2', roof: '#6a6460', roofType: 'gable', siding: 'shingle', storeys: 1, dormers: 2, chimneys: 1, shutters: '#3a4a5a', boxes: true },
};

const WALL_H = s => s * 21 + 5;

export function buildingSize(b) {
  const st = { ...STYLES[b.style] || STYLES.shingle, ...b };
  const W = b.w * TS, D = b.d * TS, wallH = WALL_H(st.storeys), roofH = st.roofType === 'flat' ? Math.max(D - wallH + 4, D * .4) : st.roofType === 'front' ? Math.max(D - wallH + 6, 10) + Math.min(W * .42, 34) : Math.max(D - wallH + 14, D * .5) + (st.roofType === 'gambrel' ? 6 : 0);
  const top = wallH + roofH + (st.steeple ? 46 : 0) + 18 + (b.wing?.back || 0) * TS; // MAP: a wing set back rises above the line
  return { W, D, wallH, roofH, top, st };
}

// Paint into g with origin at the bottom-left of the footprint. Returns window/glow rects.
export function drawBuilding(g, b, se) {
  if (b.wing && !b._part) return drawWinged(g, b, se); // MAP: a lower wing to one side
  const { W, D, wallH, roofH, st } = buildingSize(b);
  const glows = [];
  const snow = se === 'winter';
  // ---- ground shadow, cast down and right ----
  const castSun = LOOK.on && !LOOK.off('shadows'); // SHADE: the sun's shadow is cast by render/shade.js; here only the contact shade at the foot
  if (!castSun) { g.fillStyle = 'rgba(46,34,56,.26)'; g.beginPath(); g.moveTo(W, -D * .2); g.lineTo(W + 14, -D * .2 + 8); g.lineTo(W + 14, 9); g.lineTo(6, 9); g.lineTo(0, 0); g.lineTo(W, 0); g.fill();
    g.fillStyle = 'rgba(46,34,56,.18)'; g.fillRect(0, 0, W + 10, 5); }
  else { g.fillStyle = vgradFill(g, 0, 4, 'rgba(46,34,56,.3)', 'rgba(46,34,56,0)'); g.fillRect(-1, 0, W + 2, 4); }

  const eave = -wallH;
  // ---- roof (drawn first; the wall covers its lower edge) ----
  drawRoof(g, st, W, D, eave, roofH, snow, glows);

  // ---- front wall ----
  wallFace(g, st, 0, eave, W, wallH, se);
  // corner boards and a water table
  if (st.siding !== 'glass' && st.siding !== 'chrome') { g.fillStyle = st.trim; g.fillRect(0, eave, 2, wallH); g.fillRect(W - 2, eave, 2, wallH); g.fillRect(0, eave, W, 2); g.fillStyle = shade(st.trim, .8); g.fillRect(0, -3, W, 3); }
  // the eave throws a soft shadow down the top of the wall; copper downspouts at the corners
  if (st.roofType !== 'flat') { g.fillStyle = vgradFill(g, eave, eave + 9, 'rgba(30,18,30,.3)', 'rgba(30,18,30,0)'); g.fillRect(0, eave, W, 9);
    if (st.siding !== 'glass') for (const x of [3, W - 4]) { g.fillStyle = shade(st.trim, .82); g.fillRect(x, eave, 1.2, wallH - 2); g.fillRect(x - .6, -3, 2.4, 1.2); } }
  // storey band
  if (st.storeys > 1 && st.siding !== 'glass') { g.fillStyle = rgba(st.trim, .9); for (let s = 1; s < st.storeys; s++) g.fillRect(0, -s * 21 - 3, W, 1.4); }

  // ---- doors ----
  const doors = (b.doors || (b.door ? [b.door] : [{ dx: Math.floor(b.w / 2) }])).filter(d => !d.hide).map(d => ({ ...d, X: d.dx * TS + TS / 2 }));
  // ---- windows, row by row, leaving room around doors ----
  const winW = st.siding === 'glass' ? 0 : st.shop ? 10 : 8, winH = 12;
  if (st.siding === 'glass') glassFace(g, st, W, wallH, doors, glows, se);
  else if (st.style === 'motel' || b.style === 'motel') motelFace(g, st, W, wallH, doors, glows);
  else {
    for (let s = 0; s < st.storeys; s++) {
      const yb = -s * 21 - 5, y = yb - winH - 2, ground = s === 0;
      const step = b.winStep || (st.style === 'hotel' || b.style === 'hotel' ? 14 : 18), n = Math.max(1, Math.floor((W - 8) / step));
      for (let i = 0; i < n; i++) {
        const cx = (W - (n - 1) * step) / 2 + i * step;
        if (ground && doors.some(d => Math.abs(d.X - cx) < (d.wide ? 18 : 11))) continue;
        if (ground && (b.bays || []).some(dx => Math.abs(dx * TS + TS / 2 - cx) < 13)) continue; // MAP: a bay window stands there
        if (ground && st.shop && b.shopWindow !== false) continue; // shop front handles the ground floor
        if (st.arched && ground) { archWindow(g, st, cx, y - 6, 8, winH + 8, glows, b.stained); continue; }
        window_(g, st, cx - winW / 2, y, winW, winH, glows, b, s, i);
      }
    }
    if (st.shop && b.shopWindow !== false) shopFront(g, st, b, W, doors, glows, se);
  }
  if (st.barnDoor || b.style === 'barn') { const X = W / 2; g.fillStyle = shade(st.wall, .8); g.fillRect(X - 14, -30, 28, 30); g.strokeStyle = st.trim; g.lineWidth = 1.4; g.strokeRect(X - 14, -30, 28, 30); g.beginPath(); g.moveTo(X - 14, -30); g.lineTo(X, 0); g.lineTo(X + 14, -30); g.moveTo(X - 14, 0); g.lineTo(X, -30); g.lineTo(X + 14, 0); g.stroke(); }
  doors.forEach(d => drawDoor(g, st, d, b, glows));
  // the seasons at the door: a wreath with a red bow in winter, pumpkins on the step in autumn
  if (se === 'winter' && st.siding !== 'glass' && !b.noSeason) doors.forEach(d => { if (d.wide) return; const x = d.X, y = -9.5; g.strokeStyle = '#2f5a34'; g.lineWidth = 2.2; g.beginPath(); g.arc(x, y, 3, 0, 7); g.stroke(); g.strokeStyle = '#4a7a3e'; g.lineWidth = .8; g.beginPath(); g.arc(x, y, 3.4, 0, 7); g.stroke();
    for (let k = 0; k < 6; k++) { g.fillStyle = '#c8283a'; g.fillRect(x + Math.cos(k) * 3 - .4, y + Math.sin(k) * 3 - .4, .8, .8); } g.fillStyle = '#c8283a'; g.beginPath(); g.moveTo(x, y + 2.6); g.lineTo(x - 2, y + 4.4); g.lineTo(x + 2, y + 4.4); g.fill(); });
  if (se === 'autumn' && !b.noSeason && st.siding !== 'glass') doors.forEach((d, i) => { if (d.wide) return; for (const [dx, r, c] of [[-8, 2.6, '#e8842a'], [-10.6, 1.8, '#d8a038'], [8.5, 2.2, '#e07428']]) { const x = d.X + dx, y = -1.6; g.fillStyle = 'rgba(40,24,20,.25)'; g.beginPath(); g.ellipse(x + .5, y + r * .7, r, r * .35, 0, 0, 7); g.fill();
    g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, r * .78, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(120,50,10,.4)'; g.lineWidth = .35; g.beginPath(); g.moveTo(x, y - r * .7); g.lineTo(x, y + r * .7); g.moveTo(x - r * .5, y - r * .55); g.quadraticCurveTo(x - r * .7, y, x - r * .5, y + r * .55); g.moveTo(x + r * .5, y - r * .55); g.quadraticCurveTo(x + r * .7, y, x + r * .5, y + r * .55); g.stroke(); g.fillStyle = '#5a7a3a'; g.fillRect(x - .25, y - r * .78 - 1, .5, 1.1); } });

  // ---- porch / colonnade / portico (in front of the wall) ----
  (b.bays || []).forEach(dx => bayWindow(g, st, dx * TS + TS / 2, glows, snow)); // MAP
  if (st.buoys || b.buoys) buoys(g, W, wallH, b.seed || 5); // MAP: floats hung on the shack wall
  if (b.porch === 'stoop') doors.forEach(d => stoop(g, st, d, snow)); // MAP: a little hood over each door
  else if (st.porch && b.porch !== false) porch(g, st, W, b, snow);
  if (st.colonnade) colonnade(g, st, W, wallH);
  if (st.portico && b.portico !== false) portico(g, st, doors[0]?.X ?? W / 2, wallH);
  if (st.awnings) { const step = 14, n = Math.floor((W - 8) / step); for (let i = 0; i < n; i++) { const cx = (W - (n - 1) * step) / 2 + i * step; if (doors.some(d => Math.abs(d.X - cx) < 11)) continue; awning(g, cx - 6, -21 * 2 - 5 - 15, 12, st.awnings); } }
  // ---- neon and signs ----
  if (b.sign) signBoard(g, b, st, W, wallH, glows);
  if (b.hangSign) hangingSign(g, b, st, W, wallH, doors); // MAP: a hand-painted sign on a bracket
  if (st.neon && b.neonText) neonSign(g, b.neonText, st.neon, W / 2, eave - 6, glows);
  // ---- greenery on the walls ----
  if ((st.roses || b.roses) && se !== 'winter') climbingRoses(g, W, wallH, b.roseColor || '#ef8aa6', se, b.seed || 1);
  if (st.ivy || b.ivy) ivy(g, W, wallH, se, b.seed || 2);
  if (b.peel || st.peel) peeling(g, W, wallH, b.seed || 3);
  return { glows };
}

function wallFace(g, st, x, y, w, h, se) {
  const base = st.wall;
  if (st.siding === 'shingle') { courses(g, x, y, w, h, base, 3.2, { tile: 4.2, jitter: .1, seed: 3 }); g.fillStyle = vgradFill(g, y, y + h, 'rgba(255,255,255,.06)', 'rgba(40,30,40,.12)'); g.fillRect(x, y, w, h); }
  else if (st.siding === 'clapboard') { courses(g, x, y, w, h, base, 2.6, { stagger: false, jitter: 0 }); g.fillStyle = vgradFill(g, y, y + h, 'rgba(255,255,255,.05)', 'rgba(40,30,40,.1)'); g.fillRect(x, y, w, h); }
  else if (st.siding === 'boards') { g.fillStyle = base; g.fillRect(x, y, w, h); for (let i = 0; i < w; i += 3.2) { g.fillStyle = shade(base, .9 + hash(i | 0, 2, 3) * .14); g.fillRect(x + i, y, 2.8, h); } }
  else if (st.siding === 'brick') { courses(g, x, y, w, h, base, 2, { tile: 4.4, jitter: .14, line: '#d8c8b8', seed: 9 }); }
  else if (st.siding === 'chrome') { g.fillStyle = vgradFill(g, y, y + h, '#fafafa', '#b8bcc4'); g.fillRect(x, y, w, h); for (let k = 0; k < h; k += 2.4) { g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(x, y + k, w, .5); } g.fillStyle = st.trim; g.fillRect(x, y + h * .58, w, 2.4); }
  else { g.fillStyle = vgradFill(g, y, y + h, shade(base, 1.04), shade(base, .9)); g.fillRect(x, y, w, h); for (let i = 0; i < w * h / 20; i++) { g.fillStyle = rgba(shade(base, .9), .3); g.fillRect(x + hash(i, 1, 4) * w, y + hash(i, 2, 4) * h, 1, 1); } }
  if (LOOK.on && !LOOK.off('materials') && st.siding !== 'glass' && st.siding !== 'chrome') { // LOOK: weather on the walls: drifts of silvering and damp (shingles and boards), the splash line darker at the foot
    if (st.siding === 'shingle' || st.siding === 'boards' || st.siding === 'brick') for (let i = 0; i < w * h / 90; i++) { const px = x + hash(i, 11, 5) * w, py = y + hash(i, 12, 5) * h, n = fbm(px / 18, py / 12, 51); if (n < .56) continue; g.fillStyle = rgba(n > .66 ? shade(base, .78) : mix(base, '#c8c4bc', .6), .16); g.beginPath(); g.ellipse(px, py, 3 + n * 5, 1.4 + n * 2, 0, 0, 7); g.fill(); }
    g.fillStyle = vgradFill(g, y + h - 6, y + h, 'rgba(40,30,30,0)', 'rgba(40,30,30,.16)'); g.fillRect(x, y + h - 6, w, 6); }
}

function drawRoof(g, st, W, D, eave, roofH, snow, glows) {
  const R0 = st.roof, ov = 4;
  const shinRoof = (x, y, w, h, c, compress = 1) => {
    if (LOOK.on && !LOOK.off('materials')) return shakes2(g, x, y, w, h, c, 2.8 * compress, st.roofWarm ?? .32, (st.seed || 0) + Math.round(W + D)); // LOOK
    shakes(g, x, y, w, h, c, 2.8 * compress, st.roofWarm ?? .32);
    // weathering: long streaks of silver and warm brown, lichen and moss toward the eaves
    for (let i = 0; i < w / 5; i++) { const sx = x + hash(i, 3, 41) * w, sw = 2 + hash(i, 4, 41) * 6; g.fillStyle = rgba(hash(i, 5, 41) > .5 ? shade(c, 1.18) : shade(c, .86), .22); g.fillRect(sx, y, sw, h); }
    for (let i = 0; i < w * h / 60; i++) { const mx = x + hash(i, 6, 41) * w, my = y + h * (.45 + hash(i, 7, 41) * .55); g.fillStyle = rgba(['#8a9a5a', '#a8a070', '#7a8a4a'][i % 3], .28); g.fillRect(mx, my, 1.6, .8); }
  };
  if (st.roofType === 'flat') {
    const th = roofH;
    g.fillStyle = shade(R0, .95); g.fillRect(-2, eave - th, W + 4, th);
    g.fillStyle = shade(R0, 1.04); g.fillRect(-2, eave - th, W + 4, 2); g.fillStyle = shade(R0, .82); g.fillRect(-2, eave - 3, W + 4, 3);
    if (st.siding === 'glass') { g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(4, eave - th + 6, W - 8, th - 12); }
    if (snow) { g.fillStyle = 'rgba(250,252,255,.9)'; g.fillRect(0, eave - th, W, th - 3); }
    return;
  }
  if (st.roofType === 'front') return frontGable(g, st, W, D, eave, roofH, snow, glows, shinRoof); // MAP
  const top = eave - roofH, ridgeY = top + roofH * .16;
  // back plane (a sliver above the ridge) and the main front plane
  g.fillStyle = shade(R0, .7); g.fillRect(-ov + 2, top, W + ov * 2 - 4, ridgeY - top + 1);
  if (st.roofType === 'gambrel') {
    const knee = eave - roofH * .5;
    shinRoof(-ov, ridgeY, W + ov * 2, knee - ridgeY, shade(R0, 1.06), .8);
    shinRoof(-ov, knee, W + ov * 2, eave - knee, R0, 1.2);
    g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(-ov, knee, W + ov * 2, 1.2);
  } else if (st.roofType === 'hip') {
    g.save(); g.beginPath(); g.moveTo(-ov, eave); g.lineTo(-ov + roofH * .5, ridgeY); g.lineTo(W + ov - roofH * .5, ridgeY); g.lineTo(W + ov, eave); g.closePath(); g.clip();
    shinRoof(-ov, ridgeY, W + ov * 2, eave - ridgeY, R0, 1); g.restore();
    // hip ends
    g.fillStyle = shade(R0, .8); g.beginPath(); g.moveTo(-ov, eave); g.lineTo(-ov + roofH * .5, ridgeY); g.lineTo(-ov + 2, top + 4); g.lineTo(-ov, eave); g.fill();
    g.beginPath(); g.moveTo(W + ov, eave); g.lineTo(W + ov - roofH * .5, ridgeY); g.lineTo(W + ov - 2, top + 4); g.fill();
  } else {
    shinRoof(-ov, ridgeY, W + ov * 2, eave - ridgeY, R0, 1);
  }
  // shading: lighter at the ridge, darker at the eave, and the light falling across from the left; a crisp ridge cap and eave line
  g.fillStyle = vgradFill(g, ridgeY, eave, 'rgba(255,240,220,.16)', 'rgba(30,20,40,.24)'); g.fillRect(-ov, ridgeY, W + ov * 2, eave - ridgeY);
  g.fillStyle = hgradFill(g, -ov, W + ov, 'rgba(255,236,210,.1)', 'rgba(30,20,50,.12)'); g.fillRect(-ov, ridgeY, W + ov * 2, eave - ridgeY);
  g.fillStyle = shade(R0, 1.25); g.fillRect(-ov + (st.roofType === 'hip' ? roofH * .5 : 0), ridgeY - 1, W + ov * 2 - (st.roofType === 'hip' ? roofH : 0), 1.6);
  g.fillStyle = st.trim; g.fillRect(-ov, eave - 1.5, W + ov * 2, 2.5); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(-ov, eave + 1, W + ov * 2, 1.5);
  // cross gables: front-facing gables that come forward out of the roof
  (st.gables || []).forEach(([gx, gw]) => crossGable(g, st, gx * TS, gw * TS, eave, roofH * .62, glows));
  // dormers
  const nd = st.dormers || 0;
  for (let i = 0; i < nd; i++) { const cx = (W / (nd + 1)) * (i + 1); if ((st.gables || []).some(([gx, gw]) => cx > gx * TS - 6 && cx < (gx + gw) * TS + 6)) continue; dormer(g, st, cx, eave - roofH * .38, glows); }
  // chimneys
  const nc = st.chimneys || 0;
  for (let i = 0; i < nc; i++) { const cx = nc === 1 ? W * .7 : i === 0 ? W * .18 : W * .82; g.fillStyle = '#9a5a46'; g.fillRect(cx - 4, top - 10, 8, ridgeY - top + 12); courses(g, cx - 4, top - 10, 8, ridgeY - top + 12, '#a8624c', 2, { tile: 4, seed: i }); g.fillStyle = '#6a6a6a'; g.fillRect(cx - 5, top - 12, 10, 2.4); if (snow) { g.fillStyle = '#fbfcfd'; g.fillRect(cx - 5, top - 13, 10, 1.4); } }
  if (st.steeple) steeple(g, st, W / 2, top, glows);
  else if (W >= 190 && !st.noCupola) cupola(g, st, W / 2, ridgeY, snow); // the big houses: a white cupola on the ridge, a weathervane
  if (snow) { // snow on the roof planes, thinner toward the eave
    g.fillStyle = 'rgba(250,252,255,.93)'; g.fillRect(-ov, ridgeY - 1, W + ov * 2, (eave - ridgeY) * .55);
    for (let x = -ov; x < W + ov; x += 3) { const d = 1 + hash(x | 0, 5, 1) * 4; g.fillRect(x, ridgeY + (eave - ridgeY) * .55, 3, d); }
    g.fillRect(-ov, eave - 3, W + ov * 2, 2);
  }
}
// Cedar shakes, the Hamptons roof: courses of split shingles, each its own width and its own weathering,
// silver mixed with honey-brown (warm: how much brown), a dark shadow under every course, the odd new shake.
// ==== LOOK ==== cedar shakes as they really lie: staggered rows of split shakes, each its own width and tone (fresh honey
// cedar to silver), a grain down each, dark keyways between them, the butt of each row catching the light and throwing a
// soft shadow on the row below; weathering in broad drifts (silvered where the sun and salt hit, darker where it's damp),
// moss and lichen gathering toward the eaves in clumps, never evenly
function shakes2(g, x, y, w, h, c, rowH, warm, seed) {
  const cedar = '#8a6a4e', silver = '#b4b0a8';
  g.fillStyle = shade(c, .55); g.fillRect(x, y, w, h); const grain = [], butt = [];
  for (let r = 0, yy = y; yy < y + h; r++, yy += rowH) {
    let xx = x - hash(r, 2, 77 + seed) * 4;
    while (xx < x + w) { const sw = 1.8 + hash(Math.round(xx * 3), r, 78) * 3.6, v = hash(Math.round(xx * 3), r, 79), k = hash(Math.round(xx * 3), r, 80);
      const drift = fbm((xx - x) / 34, (yy - y) / 22, 41 + seed), age = clamp((drift - .35) * 2.2, 0, 1); // silvered drifts
      let col = mix(c, cedar, warm * (.25 + v * .9)); col = mix(col, silver, age * .5); col = shade(col, .8 + k * .32 - (1 - (yy - y) / h) * .04);
      if (k > .985) col = mix(c, '#c8a070', .6); if (k < .015) col = shade(c, .6);
      const x0 = Math.max(x, xx + .25), ww = Math.min(sw - .45, x + w - xx - .25);
      if (ww > 0) { g.fillStyle = col; g.fillRect(x0, yy, ww, rowH - .35);
        grain.push(x0 + ww * (.3 + v * .4), yy + .3, .22, rowH - .9); butt.push(x0, yy + rowH - .75, ww, .4); } // the grain; the butt catching the light (drawn a row at a time)
      xx += sw; }
    for (const [L, c] of [[grain, 'rgba(30,20,20,.16)'], [butt, 'rgba(255,246,228,.2)']]) { g.fillStyle = c; g.beginPath(); for (let k = 0; k < L.length; k += 4) g.rect(L[k], L[k + 1], L[k + 2], L[k + 3]); g.fill(); L.length = 0; }
    g.fillStyle = vgradFill(g, yy, yy + rowH * .55, 'rgba(24,14,22,.42)', 'rgba(24,14,22,0)'); g.fillRect(x, yy, w, rowH * .55); // the shadow of the row above
  }
  // moss and lichen: clumps toward the eaves and on the shady side, a few pale lichen rosettes
  for (let i = 0; i < w * h / 26; i++) { const mx = x + hash(i, 6, 41 + seed) * w, my = y + h * (.35 + hash(i, 7, 41) * .65), n = fbm(mx / 9, my / 7, 47 + seed); if (n < .58) continue;
    fillEll(g, mx, my, .7 + (n - .58) * 6, .5 + (n - .58) * 3, rgba(['#6e7e44', '#8a9450', '#5e6e3a'][i % 3], .3 + (n - .58) * .9)); }
  for (let i = 0; i < w * h / 120; i++) { const lx = x + hash(i, 8, 43 + seed) * w, ly = y + hash(i, 9, 43) * h; fillEll(g, lx, ly, .5, .4, 'rgba(214,214,168,.45)'); }
}
function shakes(g, x, y, w, h, c, rowH, warm) {
  const cedar = '#8a6a4e'; g.fillStyle = shade(c, .7); g.fillRect(x, y, w, h);
  for (let r = 0, yy = y; yy < y + h; r++, yy += rowH) {
    let xx = x - hash(r, 2, 77) * 4;
    while (xx < x + w) { const sw = 2.2 + hash(Math.round(xx * 3), r, 78) * 3.2, v = hash(Math.round(xx * 3), r, 79), k = hash(Math.round(xx * 3), r, 80);
      let col = mix(c, cedar, warm * (.3 + v * .9)); col = shade(col, .84 + k * .3); if (k > .985) col = mix(c, '#c8a070', .6); if (k < .012) col = shade(c, .62);
      g.fillStyle = col; g.fillRect(Math.max(x, xx + .3), yy, Math.min(sw - .5, x + w - xx - .3), rowH - .5);
      g.fillStyle = 'rgba(255,245,225,.12)'; g.fillRect(Math.max(x, xx + .3), yy, Math.min(sw - .5, x + w - xx - .3), .45);
      xx += sw; }
    g.fillStyle = 'rgba(20,14,24,.38)'; g.fillRect(x, yy + rowH - .6, w, .7);
  }
}
function cupola(g, st, cx, ridgeY, snow) {
  const y = ridgeY + 1; g.fillStyle = 'rgba(30,20,30,.25)'; g.fillRect(cx - 6, y - 1, 16, 3);
  g.fillStyle = '#f6f2ea'; g.fillRect(cx - 7, y - 14, 14, 14); g.fillStyle = '#e2dccf'; g.fillRect(cx + 3, y - 14, 4, 14);
  g.fillStyle = '#3a4048'; for (const dx of [-5, 0]) g.fillRect(cx + dx, y - 11, 3.4, 7); g.fillStyle = 'rgba(255,255,255,.4)'; for (const dx of [-5, 0]) for (let k = 0; k < 4; k++) g.fillRect(cx + dx, y - 10.4 + k * 1.7, 3.4, .5);
  g.fillStyle = st.trim; g.fillRect(cx - 8, y - 15.4, 16, 1.6); g.fillStyle = shade(st.roof, .9); g.beginPath(); g.moveTo(cx - 8.5, y - 15); g.quadraticCurveTo(cx, y - 25, cx + 8.5, y - 15); g.fill();
  if (snow) { g.fillStyle = '#fbfcfd'; g.beginPath(); g.moveTo(cx - 8, y - 15.6); g.quadraticCurveTo(cx, y - 24, cx + 8, y - 15.6); g.fill(); }
  g.fillStyle = '#2a2a2e'; g.fillRect(cx - .4, y - 34, .8, 10); g.fillRect(cx - 5, y - 30, 10, .6); g.beginPath(); g.moveTo(cx - 6, y - 32); g.lineTo(cx + 3, y - 32); g.lineTo(cx + 5, y - 33.6); g.lineTo(cx + 1, y - 34.4); g.lineTo(cx - 4, y - 33.4); g.fill(); // a schooner weathervane
  g.fillStyle = '#c8a040'; g.beginPath(); g.arc(cx, y - 24.4, 1, 0, 7); g.fill();
}
function crossGable(g, st, x, w, eave, h, glows) {
  const peak = eave - h;
  g.fillStyle = 'rgba(30,20,30,.25)'; g.beginPath(); g.moveTo(x - 3, eave + 1); g.lineTo(x + w / 2 + 2, peak + 1); g.lineTo(x + w + 6, eave + 1); g.fill();
  g.save(); g.beginPath(); g.moveTo(x, eave); g.lineTo(x + w / 2, peak); g.lineTo(x + w, eave); g.closePath(); g.clip(); wallFace(g, st, x, peak, w, eave - peak, null); g.restore();
  // half-round window in the pediment
  const cx = x + w / 2, cy = eave - h * .32;
  g.fillStyle = st.trim; ell(g, cx, cy, 5.4, 5.4); g.fill(); g.fillStyle = '#6a7f98'; g.beginPath(); g.arc(cx, cy, 4.2, Math.PI, 0); g.lineTo(cx + 4.2, cy + 2.5); g.lineTo(cx - 4.2, cy + 2.5); g.fill(); g.fillStyle = st.trim; g.fillRect(cx - .4, cy - 4, .8, 6.5);
  glows.push({ x: cx - 4, y: cy - 4, w: 8, h: 6.5, k: 'win' });
  // bargeboards
  g.strokeStyle = st.trim; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 3, eave + 1); g.lineTo(cx, peak - 1.5); g.lineTo(x + w + 3, eave + 1); g.stroke();
  g.strokeStyle = shade(st.roof, .9); g.lineWidth = 1.2; g.beginPath(); g.moveTo(x - 4, eave + 2.4); g.lineTo(cx, peak - 3); g.lineTo(x + w + 4, eave + 2.4); g.stroke();
}
function dormer(g, st, cx, y, glows) {
  const w = 13, h = 11;
  g.fillStyle = 'rgba(20,10,20,.25)'; g.fillRect(cx - w / 2 + 2, y + h - 1, w, 3);
  wallFace(g, st, cx - w / 2, y, w, h, null);
  g.fillStyle = st.roof; g.beginPath(); g.moveTo(cx - w / 2 - 2, y + 1); g.lineTo(cx, y - 7); g.lineTo(cx + w / 2 + 2, y + 1); g.fill(); g.fillStyle = shade(st.roof, 1.2); g.beginPath(); g.moveTo(cx - w / 2 - 2, y + 1); g.lineTo(cx, y - 7); g.lineTo(cx, y - 5); g.lineTo(cx - w / 2, y + 1); g.fill();
  g.fillStyle = st.trim; g.fillRect(cx - 4.5, y + 1.6, 9, 8.4); g.fillStyle = glassGrad(g, y + 2.4, y + 9); g.fillRect(cx - 3.6, y + 2.4, 7.2, 6.8); g.fillStyle = st.trim; g.fillRect(cx - .4, y + 2.4, .8, 6.8); g.fillRect(cx - 3.6, y + 5.4, 7.2, .7);
  glows.push({ x: cx - 3.6, y: y + 2.4, w: 7.2, h: 6.8, k: 'win' });
}
function glassGrad(g, y0, y1) { const G = g.createLinearGradient(0, y0, 0, y1); G.addColorStop(0, '#a8c4dc'); G.addColorStop(.45, '#6f8eb2'); G.addColorStop(1, '#3f5878'); return G; }
function window_(g, st, x, y, w, h, glows, b, s, i) {
  // shutters, frame, sash, glazing bars, sill, reflection; sometimes a curtain pulled half-way
  if (st.shutters) { g.fillStyle = st.shutters; g.fillRect(x - 3.4, y - .5, 3, h + 1); g.fillRect(x + w + .4, y - .5, 3, h + 1); g.fillStyle = 'rgba(255,255,255,.12)'; for (let k = 0; k < h; k += 1.6) { g.fillRect(x - 3.4, y + k, 3, .4); g.fillRect(x + w + .4, y + k, 3, .4); } }
  g.fillStyle = 'rgba(30,20,30,.3)'; g.fillRect(x - .6, y + .6, w + 2.2, h + 1.6);
  g.fillStyle = st.trim; g.fillRect(x - 1.2, y - 1.2, w + 2.4, h + 2.4);
  g.fillStyle = glassGrad(g, y, y + h); g.fillRect(x, y, w, h);
  if (hash(s, i, b.seed || 4) > .55) { g.fillStyle = 'rgba(250,244,232,.9)'; g.fillRect(x, y, w * .3, h); g.fillRect(x + w * .7, y, w * .3, h); }
  g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(x, y + h * .6); g.lineTo(x + w * .45, y); g.lineTo(x + w * .65, y); g.lineTo(x, y + h * .95); g.fill();
  g.fillStyle = st.trim; g.fillRect(x + w / 2 - .4, y, .8, h); g.fillRect(x, y + h / 2 - .4, w, .8); g.fillRect(x, y + h * .25, w, .4); g.fillRect(x, y + h * .75, w, .4);
  g.fillStyle = shade(st.trim, .85); g.fillRect(x - 2, y + h + 1, w + 4, 1.6);
  if ((st.boxes || b.boxes) && s === 0) { g.fillStyle = '#e8e0d0'; g.fillRect(x - 1.5, y + h + 2.4, w + 3, 3); for (let k = 0; k < 6; k++) fillEll(g, x + k * (w / 5), y + h + 2, 1.3, 1.1, ['#e8506a', '#ffffff', '#f4a0b8'][k % 3]); g.fillStyle = '#4e8a46'; g.fillRect(x - 1.5, y + h + 2.4, w + 3, .8); }
  glows.push({ x, y, w, h, k: 'win' });
}
function archWindow(g, st, cx, y, w, h, glows, stained) {
  g.fillStyle = st.trim; g.beginPath(); g.moveTo(cx - w / 2 - 1.2, y + h + 1); g.lineTo(cx - w / 2 - 1.2, y + w / 2); g.arc(cx, y + w / 2, w / 2 + 1.2, Math.PI, 0); g.lineTo(cx + w / 2 + 1.2, y + h + 1); g.fill();
  g.save(); g.beginPath(); g.moveTo(cx - w / 2, y + h); g.lineTo(cx - w / 2, y + w / 2); g.arc(cx, y + w / 2, w / 2, Math.PI, 0); g.lineTo(cx + w / 2, y + h); g.clip();
  if (stained) { const cols = ['#c8284a', '#2a5ab8', '#e8b030', '#2a8a5a', '#8a3ab8']; for (let yy = y; yy < y + h; yy += 2.2) for (let xx = cx - w / 2; xx < cx + w / 2; xx += 2.2) { g.fillStyle = cols[Math.floor(hash(xx | 0, yy | 0, 7) * 5)]; g.fillRect(xx, yy, 2.2, 2.2); } g.fillStyle = 'rgba(30,20,30,.5)'; for (let xx = cx - w / 2; xx < cx + w / 2; xx += 2.2) g.fillRect(xx, y, .3, h); }
  else { g.fillStyle = glassGrad(g, y, y + h); g.fillRect(cx - w / 2, y, w, h); g.fillStyle = st.trim; g.fillRect(cx - .4, y, .8, h); }
  g.restore();
  glows.push({ x: cx - w / 2, y, w, h, k: stained ? 'stained' : 'win' });
}
function drawDoor(g, st, d, b, glows) {
  const X = d.X, wide = d.wide || st.wideDoor, w = wide ? 18 : d.double ? 12 : 8, h = wide ? 17 : 15, c = d.c || b.doorColor || (st.siding === 'glass' ? '#2a2a2e' : '#1f2e3a');
  g.fillStyle = 'rgba(20,10,20,.35)'; g.fillRect(X - w / 2 - 1, -h - 2, w + 3, h + 2);
  g.fillStyle = st.trim; g.fillRect(X - w / 2 - 2, -h - 3, w + 4, h + 3);
  if (!wide && st.siding !== 'glass') { g.fillStyle = glassGrad(g, -h - 3, -h); g.fillRect(X - w / 2, -h - 2.4, w, 2.4); glows.push({ x: X - w / 2, y: -h - 2.4, w, h: 2.4, k: 'win' }); }
  if (st.siding === 'glass' || d.glass) { g.fillStyle = glassGrad(g, -h, 0); g.fillRect(X - w / 2, -h, w, h); g.fillStyle = c; g.fillRect(X - .4, -h, .8, h); glows.push({ x: X - w / 2, y: -h, w, h, k: 'win' }); }
  else { g.fillStyle = vgradFill(g, -h, 0, shade(c, 1.2), shade(c, .85)); g.fillRect(X - w / 2, -h + (wide ? 0 : 0), w, h); g.fillStyle = 'rgba(255,255,255,.12)'; if (wide) { for (let k = 2; k < h; k += 3) g.fillRect(X - w / 2, -h + k, w, .6); } else { g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = .5; g.strokeRect(X - w / 2 + 1.2, -h + 1.4, w - 2.4, h * .42); g.strokeRect(X - w / 2 + 1.2, -h * .5, w - 2.4, h * .42); if (d.double) { g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(X - .3, -h, .6, h); } } fillEll(g, X + w / 2 - 1.6, -h * .45, .6, .6, '#e8c45a'); }
  g.fillStyle = '#d8d0c2'; g.fillRect(X - w / 2 - 3, -1, w + 6, 2); // step
  if (d.lamps !== false && st.siding !== 'glass') [X - w / 2 - 4, X + w / 2 + 4].forEach(lx => { g.fillStyle = '#2a2a2a'; g.fillRect(lx - 1, -h + 1, 2, 4); g.fillStyle = '#ffe2a0'; g.fillRect(lx - .7, -h + 1.6, 1.4, 2.6); glows.push({ x: lx - 1.5, y: -h, w: 3, h: 5, k: 'lamp' }); });
}
function porch(g, st, W, b, snow) {
  const px0 = b.porchFrom != null ? b.porchFrom * TS : 0, px1 = b.porchTo != null ? b.porchTo * TS : W, ph = 17;
  g.fillStyle = 'rgba(30,20,30,.28)'; g.fillRect(px0, -ph + 2, px1 - px0, ph - 2); // porch shadow on the wall
  g.fillStyle = shade(st.trim, .92); g.fillRect(px0 - 2, -2.5, px1 - px0 + 4, 2.5);
  g.fillStyle = st.roof; g.fillRect(px0 - 3, -ph - 3, px1 - px0 + 6, 3.4); g.fillStyle = st.trim; g.fillRect(px0 - 3, -ph, px1 - px0 + 6, 1.6);
  if (snow) { g.fillStyle = '#fbfcfd'; g.fillRect(px0 - 3, -ph - 4, px1 - px0 + 6, 1.5); }
  for (let x = px0; x <= px1; x += 12) { g.fillStyle = hgradFill(g, x - 1.2, x + 1.2, '#ffffff', shade(st.trim, .82)); g.fillRect(x - 1.1, -ph, 2.2, ph - 2); }
  g.fillStyle = st.trim; for (let x = px0; x < px1; x += 2.2) g.fillRect(x, -6.5, .6, 4); g.fillRect(px0, -7, px1 - px0, 1);
}
function colonnade(g, st, W, wallH) { for (let x = 4; x <= W - 4; x += 10) { g.fillStyle = 'rgba(30,20,30,.2)'; g.fillRect(x + 1.4, -wallH + 3, 2, wallH - 3); g.fillStyle = hgradFill(g, x - 1.5, x + 1.5, '#ffffff', '#cfc8bc'); g.fillRect(x - 1.5, -wallH + 3, 3, wallH - 4); } g.fillStyle = st.trim; g.fillRect(0, -wallH, W, 3.4); }
function portico(g, st, cx, wallH) {
  const w = 30, h = Math.min(wallH, 40);
  g.fillStyle = 'rgba(30,20,30,.22)'; g.fillRect(cx - w / 2, -h + 4, w, h - 4);
  [-12, -5, 5, 12].forEach(dx => { g.fillStyle = hgradFill(g, cx + dx - 1.6, cx + dx + 1.6, '#ffffff', '#cfc8bc'); g.fillRect(cx + dx - 1.6, -h + 4, 3.2, h - 5); });
  g.fillStyle = st.trim; g.fillRect(cx - w / 2 - 2, -h + 1, w + 4, 3.4); g.beginPath(); g.moveTo(cx - w / 2 - 3, -h + 1); g.lineTo(cx, -h - 9); g.lineTo(cx + w / 2 + 3, -h + 1); g.fill();
  g.fillStyle = shade(st.trim, .86); g.beginPath(); g.moveTo(cx - w / 2 + 2, -h); g.lineTo(cx, -h - 6); g.lineTo(cx + w / 2 - 2, -h); g.fill();
  g.fillStyle = '#e8e0d2'; g.fillRect(cx - w / 2 - 2, -2.5, w + 4, 2.5);
}
function awning(g, x, y, w, c) { for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? c : '#f6f1e6'; g.beginPath(); g.moveTo(x + i * w / 4, y); g.lineTo(x + (i + 1) * w / 4, y); g.lineTo(x + (i + 1) * w / 4 + .6, y + 5); g.lineTo(x + i * w / 4 + .6, y + 5); g.fill(); } g.fillStyle = shade(c, .8); g.fillRect(x, y - .6, w + .6, 1.2); }
function shopFront(g, st, b, W, doors, glows, se) {
  const y = -18, h = 13;
  doors.forEach(d => {
    [[0, d.X - 7], [d.X + 7, W]].forEach(([a, z]) => { if (z - a < 8) return; g.fillStyle = st.trim; g.fillRect(a + 2, y - 1, z - a - 4, h + 2); g.fillStyle = glassGrad(g, y, y + h); g.fillRect(a + 3.4, y, z - a - 6.8, h); glows.push({ x: a + 3.4, y, w: z - a - 6.8, h, k: 'shop' });
      // goods in the window
      const kind = b.goods || 'books'; for (let k = 0; k < (z - a - 8) / 3; k++) { const gx = a + 4 + k * 3; if (kind === 'books') { g.fillStyle = ['#8a2a2a', '#2a4a7a', '#d8c08a', '#3a6a4a', '#e8d8c0'][k % 5]; g.fillRect(gx, y + h - 6 - (k % 3), 2.2, 6 + (k % 3)); } else if (kind === 'flowers') fillEll(g, gx, y + h - 4, 1.6, 1.6, ['#f4a0b8', '#ffffff', '#e8506a', '#b8a0e0'][k % 4]); else if (kind === 'dresses') { g.fillStyle = ['#f4d8e0', '#ffffff', '#1d1a1c', '#e8c070'][k % 4]; g.beginPath(); g.moveTo(gx, y + 3); g.lineTo(gx + 2.4, y + 3); g.lineTo(gx + 3.4, y + h - 2); g.lineTo(gx - 1, y + h - 2); g.fill(); } else if (kind === 'jewels') { fillEll(g, gx, y + h - 4, .8, .8, '#fff6d0'); } else if (kind === 'art') { g.fillStyle = ['#e8a0a0', '#a0c0e8', '#f0e0b0'][k % 3]; g.fillRect(gx, y + 3, 2.6, 4); } else if (kind === 'sweets') fillEll(g, gx, y + h - 3, 1.2, 1.2, ['#f7c6d6', '#fff2d8', '#8a5a3a', '#c6e8c0'][k % 4]); }
      g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.moveTo(a + 3.4, y + h * .7); g.lineTo(a + 3.4 + h * .7, y); g.lineTo(a + 3.4 + h, y); g.lineTo(a + 3.4, y + h); g.fill(); });
  });
  const ac = b.awning || st.awning;
  if (ac) awning(g, 2, y - 7, W - 4, ac);
}
function glassFace(g, st, W, wallH, doors, glows, se) {
  // white concrete fins, floor slabs and big panes reflecting the sky
  g.fillStyle = '#f2f0ec'; g.fillRect(0, -wallH, W, wallH);
  for (let s = 0; s < st.storeys; s++) {
    const y = -s * 21 - 19, h = 16;
    for (let x = 3; x < W - 3; x += 12) { const w = Math.min(10.5, W - 3 - x); g.fillStyle = glassGrad(g, y, y + h); g.fillRect(x, y, w, h); g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.moveTo(x, y + h * .8); g.lineTo(x + w * .6, y); g.lineTo(x + w, y); g.lineTo(x, y + h); g.fill(); g.fillStyle = st.trim; g.fillRect(x + w, y, .8, h); glows.push({ x, y, w, h, k: 'win' }); }
    g.fillStyle = '#e6e3de'; g.fillRect(-2, y - 3, W + 4, 3); g.fillStyle = 'rgba(0,0,0,.1)'; g.fillRect(-2, y, W + 4, 1);
  }
}
function motelFace(g, st, W, wallH, doors, glows) {
  for (let x = 6, i = 0; x < W - 10; x += 22, i++) { g.fillStyle = ['#3a8a8a', '#e8806a', '#e8c05a'][i % 3]; g.fillRect(x, -15, 7, 15); g.fillStyle = '#f6f0e4'; g.font = '3px Georgia'; g.fillText(String(i + 1), x + 2.4, -11); g.fillStyle = st.trim; g.fillRect(x + 9, -13, 9, 8); g.fillStyle = glassGrad(g, -12, -6); g.fillRect(x + 9.8, -12.2, 7.4, 6.4); glows.push({ x: x + 9.8, y: -12.2, w: 7.4, h: 6.4, k: 'win' }); }
  g.fillStyle = 'rgba(30,20,30,.25)'; g.fillRect(0, -17, W, 2);
}
function signBoard(g, b, st, W, wallH, glows) {
  const text = b.sign, y = b.storeys > 1 || st.storeys > 1 ? -21 - 5 + 1 : -wallH + 2, w = Math.min(W - 6, text.length * 3.4 + 8);
  g.fillStyle = b.signBg || '#1f3a5a'; rrect(g, W / 2 - w / 2, y - 6, w, 6.4, 1); g.fill();
  g.strokeStyle = '#e8d8a8'; g.lineWidth = .4; rrect(g, W / 2 - w / 2 + .8, y - 5.2, w - 1.6, 4.8, .8); g.stroke();
  g.fillStyle = b.signInk || '#f4e8c4'; g.font = 'italic 4.4px Georgia, serif'; g.textAlign = 'center'; g.fillText(text, W / 2, y - 1.6);
}
function neonSign(g, text, c, cx, y, glows) {
  g.font = 'italic bold 8px Georgia, serif'; g.textAlign = 'center';
  const w = g.measureText(text).width + 8;
  g.fillStyle = '#1e1a22'; rrect(g, cx - w / 2, y - 9, w, 11, 2); g.fill();
  g.fillStyle = c; g.fillText(text, cx, y);
  glows.push({ x: cx - w / 2, y: y - 9, w, h: 11, k: 'neon', c });
}
function steeple(g, st, cx, top, glows) {
  const w = 14, base = top + 6;
  wallFace(g, st, cx - w / 2, base - 26, w, 26, null); g.fillStyle = st.trim; g.fillRect(cx - w / 2 - 1, base - 27, w + 2, 2);
  g.fillStyle = '#2a2a30'; g.beginPath(); g.moveTo(cx - 4, base - 10); g.lineTo(cx - 4, base - 18); g.arc(cx, base - 18, 4, Math.PI, 0); g.lineTo(cx + 4, base - 10); g.fill();
  g.fillStyle = st.roof; g.beginPath(); g.moveTo(cx - w / 2 - 1, base - 27); g.lineTo(cx, base - 52); g.lineTo(cx + w / 2 + 1, base - 27); g.fill(); g.fillStyle = shade(st.roof, 1.25); g.beginPath(); g.moveTo(cx, base - 52); g.lineTo(cx - w / 2 - 1, base - 27); g.lineTo(cx - 2, base - 27); g.fill();
  g.fillStyle = '#d8b04a'; g.fillRect(cx - .4, base - 58, .8, 6);
}
function climbingRoses(g, W, wallH, c, se, seed) {
  const n = Math.floor(W / 9);
  for (let i = 0; i < n; i++) { if (hash(i, seed, 1) < .5) continue; const x = hash(i, seed, 2) * W, h = 8 + hash(i, seed, 3) * wallH * .8;
    for (let k = 0; k < h; k += 1.6) { const xx = x + Math.sin(k * .3 + i) * 2.2; fillEll(g, xx, -k, 1.6, 1.3, k % 3 < 1 ? '#3d7a3a' : '#4e8c44'); if (se !== 'spring' && hash(i, k | 0, seed) > .55) fillEll(g, xx + .4, -k - .4, 1.15, 1, hash(k | 0, i, 4) > .5 ? c : shade(c, 1.25)); } }
}
function ivy(g, W, wallH, se, seed) { const col = se === 'autumn' ? ['#a8402a', '#c8602e', '#8a3a24'] : se === 'winter' ? ['#5a5040', '#6a5a48', '#4a4038'] : ['#2f5e30', '#3d7438', '#4a8440']; for (let i = 0; i < W * wallH / 14; i++) { const x = hash(i, seed, 1) * W, y = -Math.pow(hash(i, seed, 2), 1.6) * wallH; if (hash(i, seed, 5) < (x / W) * .9) continue; fillEll(g, x, y, 1.4, 1.1, col[i % 3]); } }
function peeling(g, W, wallH, seed) { for (let i = 0; i < W / 3; i++) { const x = hash(i, seed, 1) * W, y = -hash(i, seed, 2) * wallH; g.fillStyle = 'rgba(160,140,110,.35)'; g.fillRect(x, y, 1 + hash(i, seed, 3) * 3, .8); } g.fillStyle = 'rgba(120,100,80,.12)'; for (let x = 0; x < W; x += 5) g.fillRect(x + hash(x, seed, 4) * 3, -wallH + 2, .7, wallH * (.2 + hash(x, seed, 5) * .3)); }

// ==== MAP ==== ------------------------------------------------------------------------------------------------
// A house with a lower wing to one side ({ side: 'left'|'right', w, storeys, roofType, back: tiles set back, ...any
// option for the wing alone }): the two parts drawn as their own houses, side by side, the doors given to whichever
// part they fall in; the windows' light rects moved with them.
function drawWinged(g, b, se) {
  const wg = b.wing, ww = wg.w, left = wg.side === 'left', back = wg.back || 0, cut = left ? ww : b.w - ww;
  const inWing = d => left ? d.dx < ww : d.dx >= cut, doors = b.doors || (b.door ? [b.door] : [{ dx: Math.floor(b.w / 2) }]);
  const main = { ...b, _part: 1, w: b.w - ww, wing: null, doors: doors.filter(d => !inWing(d)).map(d => ({ ...d, dx: left ? d.dx - ww : d.dx })), bays: (b.bays || []).filter(x => left ? x >= ww : x < cut).map(x => left ? x - ww : x) };
  const wing = { ...b, sign: null, neonText: null, hangSign: null, gables: [], dormers: 0, chimneys: 0, portico: false, porch: false, bays: [], ...wg, _part: 2, w: ww, d: wg.d || Math.max(3, b.d - 3 - back), storeys: wg.storeys || 1, wing: null, // shallower: a lower roof
    doors: doors.filter(inWing).map(d => ({ ...d, dx: left ? d.dx : d.dx - cut })) };
  if (!wing.doors.length) wing.doors = [{ dx: -99, lamps: false, hide: true }];
  if (!main.doors.length) main.doors = [{ dx: -99, lamps: false, hide: true }];
  const glows = [], mx = left ? ww * TS : 0, wx = left ? 0 : cut * TS;
  g.save(); g.translate(mx, 0); for (const r of drawBuilding(g, main, se).glows) glows.push({ ...r, x: r.x + mx }); g.restore();
  g.save(); g.translate(wx, -back * TS); for (const r of drawBuilding(g, wing, se).glows) glows.push({ ...r, x: r.x + wx, y: r.y - back * TS }); g.restore();
  return { glows };
}
// the gable end facing you: the two roof planes running back from a peak over the door, a pediment in the siding with
// a little window, white bargeboards
function frontGable(g, st, W, D, eave, roofH, snow, glows, shinRoof) {
  const gh = Math.min(W * .42, 34), dz = roofH - gh, ov = 4, cx = W / 2, R0 = st.roof;
  const plane = (pts, c) => { g.save(); g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.clip(); shinRoof(-ov, eave - gh - dz - 2, W + ov * 2, gh + dz + 4, c, 1); g.restore(); };
  plane([[-ov, eave + 1], [cx, eave - gh], [cx, eave - gh - dz], [-ov, eave - dz + 1]], shade(R0, 1.06));
  plane([[W + ov, eave + 1], [cx, eave - gh], [cx, eave - gh - dz], [W + ov, eave - dz + 1]], shade(R0, .82));
  g.fillStyle = 'rgba(30,20,40,.18)'; g.beginPath(); g.moveTo(cx, eave - gh); g.lineTo(cx, eave - gh - dz); g.lineTo(W + ov, eave - dz + 1); g.lineTo(W + ov, eave + 1); g.fill();
  g.fillStyle = shade(R0, 1.3); g.fillRect(cx - .7, eave - gh - dz, 1.4, dz); // the ridge, running back
  if (snow) { g.fillStyle = 'rgba(250,252,255,.9)'; g.beginPath(); g.moveTo(-ov + 2, eave - dz + 2); g.lineTo(cx, eave - gh - dz + 1); g.lineTo(W + ov - 2, eave - dz + 2); g.lineTo(W + ov - 2, eave - dz * .3); g.lineTo(cx, eave - gh - dz * .3); g.lineTo(-ov + 2, eave - dz * .3); g.fill(); }
  // the pediment
  g.save(); g.beginPath(); g.moveTo(0, eave); g.lineTo(cx, eave - gh + 1); g.lineTo(W, eave); g.closePath(); g.clip(); wallFace(g, st, 0, eave - gh, W, gh, null); g.fillStyle = 'rgba(30,20,30,.12)'; g.fillRect(0, eave - gh, W, gh); g.restore();
  const wy = eave - gh * .42; g.fillStyle = st.trim; g.fillRect(cx - 4.4, wy - 4.6, 8.8, 7.6); g.fillStyle = glassGrad(g, wy - 3.8, wy + 2.2); g.fillRect(cx - 3.4, wy - 3.8, 6.8, 6); g.fillStyle = st.trim; g.fillRect(cx - .35, wy - 3.8, .7, 6); g.fillRect(cx - 3.4, wy - 1, 6.8, .6);
  glows.push({ x: cx - 3.4, y: wy - 3.8, w: 6.8, h: 6, k: 'win' });
  g.strokeStyle = st.trim; g.lineWidth = 2.2; g.beginPath(); g.moveTo(-ov, eave + 1.5); g.lineTo(cx, eave - gh - 1); g.lineTo(W + ov, eave + 1.5); g.stroke();
  g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = .8; g.beginPath(); g.moveTo(-ov + 1, eave + 3); g.lineTo(cx, eave - gh + 1.2); g.lineTo(W + ov - 1, eave + 3); g.stroke();
  const nc = st.chimneys || 0; if (nc) { const x = W * .74, y = eave - dz - gh * .35; g.fillStyle = '#9a5a46'; g.fillRect(x - 3.5, y - 12, 7, 14); g.fillStyle = '#6a6a6a'; g.fillRect(x - 4.5, y - 13.5, 9, 2.2); }
}
function bayWindow(g, st, X, glows, snow) { // a bay on the ground floor: three panes, a little lead roof
  const y0 = -19, h = 13, w = 18;
  g.fillStyle = 'rgba(30,20,30,.25)'; g.fillRect(X - w / 2 + 2, y0 + 1, w, h + 3);
  g.fillStyle = st.trim; g.beginPath(); g.moveTo(X - w / 2, y0 + h + 2); g.lineTo(X - w / 2 + 3, y0 - 1); g.lineTo(X + w / 2 - 3, y0 - 1); g.lineTo(X + w / 2, y0 + h + 2); g.fill();
  for (const [a, b, k] of [[-w / 2 + 1.2, -w / 2 + 4.6, .8], [-w / 2 + 5.4, w / 2 - 5.4, 1], [w / 2 - 4.6, w / 2 - 1.2, .75]]) { g.fillStyle = glassGrad(g, y0, y0 + h); g.globalAlpha = k; g.fillRect(X + a, y0 + 1, b - a, h - 1); g.globalAlpha = 1; glows.push({ x: X + a, y: y0 + 1, w: b - a, h: h - 1, k: 'win' }); }
  g.fillStyle = st.trim; g.fillRect(X - w / 2 - .5, y0 + h, w + 1, 2); g.fillStyle = shade(st.roof, .9); g.beginPath(); g.moveTo(X - w / 2 - 1, y0 - .5); g.lineTo(X - w / 2 + 3, y0 - 4); g.lineTo(X + w / 2 - 3, y0 - 4); g.lineTo(X + w / 2 + 1, y0 - .5); g.fill();
  if (snow) { g.fillStyle = '#fbfcfd'; g.fillRect(X - w / 2 + 2, y0 - 4.4, w - 4, 1.4); }
}
function stoop(g, st, d, snow) { // a little gabled hood over the door on two brackets, and a step
  const X = d.X, w = (d.double || d.wide ? 16 : 12), y = -19;
  g.fillStyle = 'rgba(30,20,30,.22)'; g.fillRect(X - w / 2 + 1, y + 1, w, 3);
  g.fillStyle = st.trim; g.fillRect(X - w / 2 + 1, y, 1.2, 4); g.fillRect(X + w / 2 - 2.2, y, 1.2, 4);
  g.fillStyle = st.roof; g.beginPath(); g.moveTo(X - w / 2 - 1, y + .5); g.lineTo(X, y - 5); g.lineTo(X + w / 2 + 1, y + .5); g.fill(); g.strokeStyle = st.trim; g.lineWidth = 1; g.beginPath(); g.moveTo(X - w / 2 - 1, y + .8); g.lineTo(X, y - 4.6); g.lineTo(X + w / 2 + 1, y + .8); g.stroke();
  if (snow) { g.fillStyle = '#fbfcfd'; g.beginPath(); g.moveTo(X - w / 2, y - .3); g.lineTo(X, y - 5.6); g.lineTo(X + w / 2, y - .3); g.lineTo(X, y - 4); g.fill(); }
  g.fillStyle = '#d8d0c2'; g.fillRect(X - w / 2, 0, w, 1.6); g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(X - w / 2, 1.2, w, .5);
}
function buoys(g, W, wallH, seed) { const cols = ['#e8502a', '#f2d040', '#f4f0e6', '#3d8fae', '#c8283a', '#5aa04a'];
  for (let i = 0; i < Math.floor(W / 14); i++) { const x = 6 + i * 13 + hash(i, seed, 1) * 5, y = -wallH + 5 + hash(i, seed, 2) * 4, c = cols[Math.floor(hash(i, seed, 3) * 6)];
    g.strokeStyle = 'rgba(60,50,40,.6)'; g.lineWidth = .35; g.beginPath(); g.moveTo(x, y - 3); g.lineTo(x, y); g.stroke(); fillEll(g, x + .6, y + 3.4, 2, 3, 'rgba(30,20,20,.2)'); fillEll(g, x, y + 3, 2, 3, c); g.fillStyle = '#f4f0e6'; g.fillRect(x - 2, y + 2.4, 4, 1); } }
function hangingSign(g, b, st, W, wallH, doors) { // a painted board on an iron bracket, beside the door
  const s = b.hangSign, d = doors[0], X = s.dx != null ? s.dx * TS + TS / 2 : (d ? d.X + 12 : W - 10), y = -wallH * .62 - (st.storeys > 1 ? 0 : -2), text = s.text || '', w = Math.max(14, text.length * 2.6 + 6);
  g.strokeStyle = '#2a2622'; g.lineWidth = .8; g.beginPath(); g.moveTo(X - 1, y - 4); g.lineTo(X + w * .5 + 2, y - 4); g.moveTo(X - 1, y - 1); g.lineTo(X + 3, y - 4); g.stroke();
  g.lineWidth = .3; g.beginPath(); g.moveTo(X + 2, y - 4); g.lineTo(X + 2, y - 2); g.moveTo(X + w * .5, y - 4); g.lineTo(X + w * .5, y - 2); g.stroke();
  const bx = X + 2 - 2, by = y - 2; g.fillStyle = 'rgba(30,20,20,.25)'; rrect(g, bx + .8, by + .8, w * .5 + 2, 7, 1.4); g.fill();
  g.fillStyle = s.bg || '#2f4a3a'; rrect(g, bx, by, w * .5 + 2, 7, 1.4); g.fill(); g.strokeStyle = s.edge || '#e8d8a8'; g.lineWidth = .35; rrect(g, bx + .6, by + .6, w * .5 + .8, 5.8, 1); g.stroke();
  g.fillStyle = s.c || '#f4e8c4'; g.font = `italic 600 ${s.size || 3.4}px Georgia, serif`; g.textAlign = 'center'; g.fillText(text, bx + w * .25 + 1, by + 4.6);
}
// ==== /MAP ====
