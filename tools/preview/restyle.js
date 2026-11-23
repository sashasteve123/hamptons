// Preview: restyled people for the core cast (development only). Serve the repo over http to view.
import chars from '../../worlds/hamptons/data/characters/index.js';
import { makeRestyle, outfitColours, composePortrait } from '../../engine/render/restyle.js';
const qs = new URLSearchParams(location.search), want = (qs.get('ids') || '').split(',').filter(Boolean), outfitWant = qs.get('for') || 'day';
document.body.style.cssText = 'margin:0;background:#2a2430;display:flex;flex-wrap:wrap;gap:12px;padding:12px;font:12px Georgia;color:#eee';
(async () => {
  const [cast, meta] = await Promise.all([fetch('../worlds/hamptons/art/cast.json').then(r => r.json()), fetch('../worlds/hamptons/art/people/people.json').then(r => r.json())]);
  const R = makeRestyle('../worlds/hamptons/art/people', meta);
  for (const c of chars) {
    if (want.length && !want.includes(c.id)) continue;
    const src = await R.load(cast.core[c.id]); if (!src) continue;
    for (const o of (qs.get('all') ? c.wardrobe : [c.wardrobe.find(w => (w.for || []).includes(outfitWant)) || c.wardrobe[0]])) {
    const col = outfitColours(c.look, o.layers, false, cast.sources[cast.core[c.id]]?.keepHair);
    const box = document.createElement('div'); box.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:4px;background:#3a3440;padding:6px;border-radius:8px';
    if (src.face) { const pc = composePortrait(R.faceCanvas(src, col), { scale: 3, glow: c.look.glow, id: c.id, look: c.look }); pc.style.cssText = 'width:210px;border-radius:8px'; box.appendChild(pc); }
    const row = document.createElement('div'); row.style.cssText = `display:flex;align-items:flex-end;gap:2px;background:#bcd9a8;border-radius:6px;padding:4px;height:${(+qs.get('h') || 140) + 10}px`;
    const sheet = R.walkSheet(src, col), frames = src.meta.walk.frames;
    const wantEve = (o.for || []).includes('night');
    for (const k of ['stand:front:0', 'stand:side:1', 'stand:back:0', 'sit:front:0', wantEve ? 'stand+eve:front:0' : null]) {
      const f = frames.find(x => x.key === k); if (!f) continue;
      const cv = document.createElement('canvas'); cv.width = f.w; cv.height = f.h; cv.getContext('2d').drawImage(sheet, f.x, 0, f.w, f.h, 0, 0, f.w, f.h);
      cv.style.cssText = `height:${(+qs.get("h") || 140) * f.h / 185}px;image-rendering:auto`; row.appendChild(cv);
    }
    box.appendChild(row); box.appendChild(Object.assign(document.createElement('div'), { textContent: `${c.short} (${cast.core[c.id]}) — ${o.name}` }));
    box.lastChild.style.cssText = 'max-width:230px;text-align:center';
    document.body.appendChild(box);
  } }
  document.title = 'ready';
})();
