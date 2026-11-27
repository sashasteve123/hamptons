// The wardrobe gallery: every core character in every outfit, standing front, walking (side and front), from behind,
// seated (front and side), and the portrait bust, a page per six outfits; and the extras dressed for a party and the beach.
// Asserts no page errors, that every layer kind / type / cut / print / finish used in the data (wardrobes, role kits, the
// shops) is one dress.js knows how to draw (dress.js KNOWN), and that every figure actually drew something.
//   PORT=8765 node tools/tests/outfits.mjs [outDir] [ids=all] [outfitFilter]
//   e.g. PORT=8805 node tools/tests/outfits.mjs /tmp/gal alix,lola        (only those two)
//        PORT=8805 node tools/tests/outfits.mjs /tmp/gal alix gown          (only Alix's outfits whose id has 'gown')
//        PORT=8805 node tools/tests/outfits.mjs /tmp/gal none               (only the checks and the crowds)
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url';
const { chromium } = createRequire('/home/user/three-cities/tools/')('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), PORT = process.env.PORT || 8765;
const OUT = process.argv[2] || '/tmp/claude-0/-home-user/6baf35b6-edd4-5081-b216-fd84a6495f4c/scratchpad/gal', ONLY = process.argv[3] && process.argv[3] !== 'all' ? process.argv[3].split(',') : null, FILTER = process.argv[4] || '';
fs.mkdirSync(OUT, { recursive: true });
let fails = 0; const fail = m => { fails++; console.log('FAIL', m); };

// ---- 1. everything the data wears is drawable ----
// (the world pack imports JSON, so it is bundled first, the way tools/check-data.mjs does it)
const esb = createRequire(ROOT + '/')('esbuild'), bundled = await esb.build({ stdin: { contents: "export { default as world } from './worlds/hamptons/world.js'; export { KNOWN } from './engine/render/dress.js';", resolveDir: ROOT, loader: 'js' }, bundle: true, write: false, platform: 'node', format: 'esm', loader: { '.json': 'json' } });
const tmp = path.join(ROOT, 'dist', `outfits-check-${process.pid}.mjs`); fs.mkdirSync(path.dirname(tmp), { recursive: true }); fs.writeFileSync(tmp, bundled.outputFiles[0].text);
const { KNOWN, world } = await import(pathToFileURL(tmp)); fs.unlinkSync(tmp);
const outfits = [];
for (const c of world.characters) for (const o of c.wardrobe || []) outfits.push([c.id, o]);
for (const [kit, v] of Object.entries(world.roles.kits || {})) for (const s of ['f', 'm']) for (const o of v[s] || []) outfits.push(['kit:' + kit, o]);
for (const b of world.background) for (const o of b.wardrobe || []) outfits.push([b.id, o]);
for (const [sid, st] of Object.entries(world.venues?.stores || {})) for (const sec of st.sections || []) for (const it of sec.items || []) if (it.outfit) outfits.push(['shop:' + sid, { id: it.n, ...it.outfit }]);
for (const it of world.glam?.extraOutfits || []) outfits.push(['glam', it]);
const used = {}; let unknown = 0;
for (const [who, o] of outfits) for (const l of o.layers || []) {
  const kk = KNOWN.layers[l.k]; if (!kk) { fail(`${who}/${o.id}: unknown layer kind ${l.k}`); unknown++; continue; }
  const ts = [l.type || l.cut, ...(l.cuts || []), ...(l.types || [])].filter(Boolean); // (a kit's layer may offer several: see varyOutfit)
  for (const t of ts) if (kk !== true && !kk.includes(t)) { fail(`${who}/${o.id}: ${l.k} '${t}' isn't drawn`); unknown++; }
  for (const f of ['pat', 'neck', 'sleeves', 'len', 'waist', 'texture']) for (const v of [l[f], ...(l[f + 's'] || [])]) if (v && KNOWN[f] && !KNOWN[f].includes(v)) { fail(`${who}/${o.id}: ${l.k}.${f} '${v}' isn't drawn`); unknown++; }
  for (const t of ts.length ? ts : ['-']) { const key = l.k + ':' + t; used[key] = (used[key] || 0) + 1; } }
console.log(`checked ${outfits.length} outfits: ${Object.keys(used).length} kinds of piece, ${unknown} not drawable`);
const core = world.characters.filter(c => c.core !== false);
for (const c of core) { const w = c.wardrobe || [], has = (f, se) => w.some(o => o.for?.includes(f) && (o.season === 'all' || !o.season || o.season === se));
  const miss = []; for (const f of ['day', 'night', 'formal', 'sleep']) for (const se of ['summer', 'winter']) if (!has(f, se)) miss.push(f + '/' + se); if (!has('swim', 'summer')) miss.push('swim/summer');
  console.log(`${c.id.padEnd(8)} ${String(w.length).padStart(2)} outfits${miss.length ? '  missing: ' + miss.join(' ') : ''}`); if (w.length < 14) fail(`${c.id} has only ${w.length} outfits`); }

// ---- 2. the gallery ----
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 900 } });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto(`http://127.0.0.1:${PORT}/dist/hamptons/#debug`); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(2500);
const ids = ONLY ? ONLY.filter(x => x !== 'none') : core.map(c => c.id);
for (const id of ids) await p.evaluate(id => __game.loadSource(__game.people[id].src), id);
await p.waitForTimeout(2500);
const t0 = Date.now(); let blank = 0;
for (const id of ids) {
  const list = await p.evaluate(([id, flt]) => (__game.people[id].def.wardrobe || []).map(o => o.id).filter(o => !flt || o.includes(flt)), [id, FILTER]);
  for (let page = 0; page * 6 < list.length; page++) {
    const r = await p.evaluate(async ([id, oids]) => {
      const G = __game, q = G.people[id], S = 5, CW = 34, CH = 54, LW = 210, PWD = 250, cols = [['down', 'stand', 0], ['right', 'walk', .75], ['down', 'walk', 1.75], ['up', 'stand', 0], ['down', 'sit', 0], ['right', 'sit', 0]];
      const c = document.createElement('canvas'); c.width = LW + cols.length * CW * S + PWD; c.height = oids.length * CH * S; const g = c.getContext('2d');
      const save = { x: q.x, y: q.y, face: q.face, moving: q.moving, pose: q.pose, step: q.step, pair: q.pair, emote: q.emote, goal: q.goal, outfit: q.outfit, _ml: q._ml, scene: q.scene, _seed: q._seed };
      let blank = 0;
      for (let i = 0; i < oids.length; i++) {
        const o = q.def.wardrobe.find(w => w.id === oids[i]); q.outfit = o.id;
        const wc = document.createElement('canvas').getContext('2d'); G._drawFigure(wc, q, 1000); // bake it (tools draw at once)
        const y0 = i * CH * S; g.fillStyle = i % 2 ? '#e9e2d6' : '#efe9de'; g.fillRect(0, y0, c.width, CH * S);
        g.fillStyle = '#3a2e2a'; g.font = 'bold 15px Georgia'; g.fillText(o.id, 10, y0 + 24); g.font = '12px Georgia'; g.fillStyle = '#6a5a50';
        const words = (o.name + ' · ' + (o.for || []).join(', ') + ' · ' + (o.season || 'all')).split(' '); let line = '', ly = y0 + 44; for (const w of words) { if (g.measureText(line + w).width > LW - 16) { g.fillText(line, 10, ly); ly += 15; line = ''; } line += w + ' '; } g.fillText(line, 10, ly);
        cols.forEach(([face, mode, st], ci) => { g.save(); g.translate(LW + ci * CW * S, y0); g.scale(S, S); g.beginPath(); g.rect(0, 0, CW, CH); g.clip();
          g.fillStyle = mode === 'sit' ? '#d9cbb6' : '#cfe0c0'; g.fillRect(0, 0, CW, CH);
          if (mode === 'sit') { g.fillStyle = '#8a5a44'; g.fillRect(CW / 2 - 9, CH - 30, 18, 16); g.fillStyle = '#a8704f'; g.fillRect(CW / 2 - 8, CH - 21, 16, 6); }
          Object.assign(q, { x: CW / 2, y: CH - (mode === 'sit' ? 8 : 4), face, moving: mode === 'walk', pose: mode === 'sit' ? 'sit' : 'stand', step: st, pair: null, emote: null, goal: mode === 'sit' ? { act: 'sit' } : null, _ml: null, scene: mode === 'sit' ? null : save.scene, _seed: .3 });
          try { G._drawFigure(g, q, 1000); } catch (e) { console.error(id + '/' + o.id + ': ' + e.message); }
          g.restore();
          const d = g.getImageData(LW + ci * CW * S, y0, CW * S, CH * S).data; let n = 0; for (let k = 0; k < d.length; k += 16) if (Math.abs(d[k] - (mode === 'sit' ? 0xd9 : 0xcf)) + Math.abs(d[k + 2] - (mode === 'sit' ? 0xb6 : 0xc0)) > 40) n++; if (n < 300) { blank++; console.error('blank: ' + id + '/' + o.id + ' ' + face + ' ' + mode); } });
        const pc = G.portrait(q, 'neutral', 2.5, o); if (pc) g.drawImage(pc, LW + cols.length * CW * S, y0 + (CH * S - pc.height) / 2); else blank++;
      }
      Object.assign(q, save);
      return { url: c.toDataURL(), blank };
    }, [id, list.slice(page * 6, page * 6 + 6)]);
    blank += r.blank; const f = `${OUT}/outfits-${id}-${page + 1}.png`; fs.writeFileSync(f, Buffer.from(r.url.split(',')[1], 'base64')); console.log('wrote', f);
  }
}
if (blank) fail(`${blank} figures drew nothing`);
console.log(`gallery in ${((Date.now() - t0) / 1000).toFixed(1)} s`);

// ---- 3. the crowd: a party at night, the beach at noon (summer), the green in winter ----
for (const [n, se, h, js] of [['party', 'summer', 22.5, "{ const pl = G.places[G.partyPlace()], s = pl.spots.find(s => Array.isArray(s)); G.place(G.me(), pl.scene, s[0], s[1] + 1); }"],
  ['beach', 'summer', 13, "G.place(G.me(), 'east_end', 12, 105)"], ['club', 'summer', 12.5, "G.place(G.me(), 'east_end', 90, 97)"], ['winter', 'winter', 13, "G.place(G.me(), 'east_end', 60, 20)"]]) {
  await p.evaluate(([se, h, js]) => { const G = __game; G.setSeason(se); G.jumpTo(h); new Function('G', js)(G); G.state && (G.state.settings.zoom = 1.3); }, [se, h, js]);
  await p.waitForTimeout(4500); await p.screenshot({ path: `${OUT}/crowd-${n}.png` }); console.log('wrote', `${OUT}/crowd-${n}.png`);
}
const E = [...new Set(errs)]; if (E.length) fail('page errors: ' + E.slice(0, 6).join(' | '));
console.log(fails ? `${fails} FAIL` : 'no errors, 0 FAIL'); await b.close(); process.exit(fails ? 1 : 0);
