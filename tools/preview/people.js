// Preview: portraits and figures for a few characters (development only).
import chars from '../../worlds/hamptons/data/characters/index.js';
import { portraitCanvas } from '../../engine/render/portrait.js';
import { figureCanvas, FIG_W, FIG_H } from '../../engine/render/people.js';
const ids = (new URLSearchParams(location.search).get('ids') || 'alix,celeste,isla,lola,remy,coco,theo,max').split(',');
const mood = new URLSearchParams(location.search).get('mood') || 'smile';
document.body.style.cssText = 'margin:0;background:#2a2430;display:flex;flex-wrap:wrap;gap:10px;padding:10px;font:12px Georgia;color:#eee';
for (const id of ids) {
  const c = chars.find(x => x.id === id); if (!c) continue;
  const o = c.wardrobe.find(w => (w.for || []).includes('day')) || c.wardrobe[0];
  const p = { id, look: c.look, layers: o.layers, hairStyle: c.look.hairStyle, makeup: c.makeup };
  const box = document.createElement('div'); box.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:4px';
  const pc = portraitCanvas(p, mood, { scale: 3, bg: c.color ? undefined : undefined }); pc.style.cssText = 'width:200px;border-radius:8px';
  box.appendChild(pc);
  const row = document.createElement('div'); row.style.cssText = 'display:flex;background:#cfe7c0;border-radius:6px';
  for (const d of ['down', 'right', 'up', 'left']) { const f = figureCanvas(p, d, 1, 'stand'); f.style.cssText = `width:${FIG_W * 2.2}px;height:${FIG_H * 2.2}px`; row.appendChild(f); }
  box.appendChild(row); box.appendChild(Object.assign(document.createElement('div'), { textContent: `${c.short} — ${o.name}` }));
  document.body.appendChild(box);
}
