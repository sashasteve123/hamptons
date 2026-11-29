// LOOPS, the paper side: the book of pastimes (your garden, shells and sea glass, the fish you've caught, your recipe
// cards, your rosettes), the little card when you find something, the fishing chip (hold and let go to cast, tap on the
// bite), the catch, the sandcastle builder, the dinghy race and the fair's results. Also: "Arrange in a vase" for flowers
// in the bag, seed packets drawn in the shops, and Menu → Pastimes (or O). World-agnostic: words come from world.hobbies.
import { esc, el, pick, fill, clamp, shade } from '../core/util.js';
import { drawFind, drawFish, drawRosette, plant, bedSprite, perBed, drawSandPiece, drawSandPlot, SAND_PIECES } from '../render/hobbies.js';
import { drawDish } from './plating.js';

const CSS = `
.hob-find{position:absolute;left:50%;bottom:calc(86px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);display:flex;gap:12px;align-items:center;background:linear-gradient(180deg,#fffaf2,var(--paper));border:1px solid var(--line2);border-radius:18px;padding:10px 18px 10px 10px;box-shadow:var(--shadow);max-width:min(440px,92vw);cursor:pointer;animation:hobIn .5s cubic-bezier(.2,.7,.3,1);z-index:5}
.hob-find canvas{width:72px;height:60px;flex:0 0 auto}.hob-find b{font:600 17px var(--f-display);display:block}.hob-find small{color:var(--ink2);font-style:italic;display:block;line-height:1.25}.hob-find i{font:600 11px var(--f-display);color:var(--gold);letter-spacing:.08em;text-transform:uppercase;font-style:normal}
.hob-find.out{opacity:0;transform:translate(-50%,10px);transition:opacity .6s,transform .6s}
@keyframes hobIn{from{opacity:0;transform:translate(-50%,14px)}to{opacity:1;transform:translate(-50%,0)}}
.hob-layer{position:absolute;inset:0;z-index:4;touch-action:none;cursor:pointer}
.hob-chip{position:absolute;left:50%;bottom:calc(18px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:6;background:linear-gradient(180deg,#fffaf2,var(--paper));border:1px solid var(--line2);border-radius:18px;padding:10px 16px;box-shadow:var(--shadow);min-width:min(360px,90vw);max-width:92vw;text-align:center;pointer-events:auto}
.hob-chip h4{margin:0;font:italic 600 18px var(--f-display)}.hob-chip p{margin:4px 0 8px;color:var(--ink2);font-style:italic;min-height:20px}
.hob-chip .meter{height:8px;border-radius:5px;background:#efe2cc;overflow:hidden;margin:2px 12px 8px;visibility:hidden}.hob-chip .meter u{display:block;height:100%;width:0;background:linear-gradient(90deg,#8ac0d0,#3d8fae)}
.hob-chip.bite{border-color:var(--gold);box-shadow:0 0 0 3px rgba(201,160,90,.35),var(--shadow)}.hob-chip.bite p{color:var(--ink);font-weight:600}
.hob-catch{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:7;width:min(460px,92vw);background:linear-gradient(180deg,#fdf8f0,#f6ecdc);border:1px solid var(--line2);border-radius:var(--r);box-shadow:var(--shadow);padding:18px 20px;text-align:center}
.hob-catch canvas{width:100%;max-width:360px;height:auto}.hob-catch h3{font:italic 600 24px var(--f-display);margin:2px 0}.hob-catch .w{color:var(--gold);font:600 14px var(--f-display);letter-spacing:.06em}.hob-catch p{margin:6px 0;color:var(--ink2);font-style:italic}.hob-catch .row2{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:8px}
.hob .htabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px}
.hob .hgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
.hob .hcard{background:#fffdf8;border:1px solid #eadfcb;border-radius:14px;padding:10px 12px;display:flex;flex-direction:column;gap:3px;position:relative}
.hob .hcard canvas{width:100%;height:auto;aspect-ratio:auto;align-self:center;max-width:180px}.hob .hcard b{font:600 16px var(--f-display)}.hob .hcard small{color:var(--ink2);font-style:italic;line-height:1.25}.hob .hcard .hn{position:absolute;top:8px;right:10px;font:600 12px var(--f-display);color:var(--gold)}
.hob .hcard.no{background:rgba(255,253,248,.55)}.hob .hcard.no canvas{opacity:.8}.hob .hcard.no b{color:var(--ink2)}
.hob .hnote{color:var(--ink2);font-style:italic;margin:4px 2px 12px}.hob h3{font:600 18px var(--f-display);margin:14px 0 8px}
.hob .hbeds{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px}.hob .hbeds canvas{max-height:130px;object-fit:contain}
.hob .rcard{background:#fffdf8;border:1px solid #eadfcb;border-top:4px solid #c8505a;border-radius:6px 6px 12px 12px;padding:10px 12px;background-image:repeating-linear-gradient(transparent 0 21px,rgba(122,150,190,.18) 21px 22px)}
.hob .rcard b{font:italic 600 17px var(--f-display);display:block}.hob .rcard small{display:block;color:var(--ink2);font-style:italic}.hob .rcard canvas{float:right;width:64px;height:52px;margin:-2px 0 2px 6px}
.hob .hseeds{display:flex;flex-wrap:wrap;gap:6px}.hob .hseeds span{font-size:14px;border:1px solid var(--line);border-radius:999px;padding:3px 10px;background:var(--card)}
.hob-sand canvas{width:auto;height:auto;max-width:100%;max-height:52vh;margin:0 auto;border-radius:14px;cursor:crosshair;touch-action:none;display:block}
.hob-sand .pal{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}.hob-sand .pal .chip.on{background:var(--ink);color:var(--paper);border-color:var(--ink)}
.hob-sand .row2,.hob-race .row2{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;margin-top:10px}
.hob-race canvas{width:100%;height:auto;border-radius:14px;display:block}.hob-race .boats{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}.hob-race .boats .chip i{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px;vertical-align:-1px;box-shadow:0 0 0 1px rgba(0,0,0,.15)}
.hob-race .boats .chip.on{background:var(--ink);color:var(--paper)}.hob-race .hsay{font-style:italic;min-height:22px;margin:8px 2px 0}
.hob .hres{display:flex;align-items:center;gap:12px;padding:8px 6px;border-bottom:1px solid var(--line)}.hob .hres canvas{width:46px;height:52px}.hob .hres.me{background:rgba(201,160,90,.12);border-radius:12px}.hob .hres b{font:600 16px var(--f-display)}.hob .hres small{display:block;color:var(--ink2);font-style:italic}
`;

export function makeHobbiesUI(G, ui, root, H) {
  if (!document.getElementById('hob-css')) { const st = document.createElement('style'); st.id = 'hob-css'; st.textContent = CSS; document.head.appendChild(st); }
  const { world, clock } = G, D = world.hobbies || {}, FE = D.festival || {}, FI = D.fishing || {};
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const lower = s => String(s || '').replace(/^(A|An|The) /, m => m.toLowerCase());
  const btn = (t, f, cls = 'btn') => { const b = el('button', cls, esc(t)); b.type = 'button'; b.addEventListener('click', f); return b; };
  const SEASON_WORD = d => clock.seasonOn?.(d) || '';
  const WD = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const dayWords = d => `a ${WD[((d % 7) + 7) % 7]} in ${SEASON_WORD(d)}`;
  const findPic = new Map();
  function findCanvas(f, faded) { const k = f.id + (faded ? ':f' : ''); let c = findPic.get(k); if (c) return c; c = cv(240, 180); const g = c.getContext('2d'); g.scale(2, 2);
    if (faded) { g.globalAlpha = .16; g.filter = 'grayscale(1)'; } drawFind(g, f.look, 60, 44, 1.7); findPic.set(k, c); return c; }
  const copy = (src, w = src.width, h = src.height) => { const c = cv(w, h); c.getContext('2d').drawImage(src, 0, 0, w, h); return c; };

  // ---- a find: a little card with its picture, then gone ----
  let findEl = null, findT = 0;
  function found(f, first, n) { findEl?.remove(); clearTimeout(findT);
    const d = el('div', 'hob-find', `<div class="pic"></div><span>${first ? `<i>${esc(D.shells?.lines?.first || 'New in your collection')}</i>` : ''}<b>${esc(f.n)}</b><small>${esc(first ? f.lines[0] : fill(D.shells?.lines?.again || 'Another.', { n: lower(f.n).replace(/^(a|an) /, '') }))}</small></span>`);
    d.querySelector('.pic').appendChild(copy(findCanvas(f), 144, 108)); d.addEventListener('click', () => { d.remove(); book('shells'); });
    root.appendChild(d); findEl = d; findT = setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 700); }, first ? 6500 : 4200);
    if (!first) ui.inner(pick(D.shells?.lines?.take || ['You keep it.'])); }

  // ---- fishing: a tap layer over the water, a chip with the words, the rod and float drawn in the world ----
  let layer = null, chip = null;
  const fishing = {
    open() { fishing.close(); layer = el('div', 'hob-layer'); chip = el('div', 'hob-chip', `<h4>Fishing off the dock</h4><div class="meter"><u></u></div><p></p>`);
      chip.appendChild(btn(FI.lines?.stop || 'Reel in and stop', e => { e.stopPropagation(); H.fish.stop(); }));
      layer.addEventListener('pointerdown', e => { e.preventDefault(); H.fish.press(); }); layer.addEventListener('pointerup', e => { e.preventDefault(); H.fish.release(); });
      root.appendChild(layer); root.appendChild(chip); addEventListener('keydown', kd, true); addEventListener('keyup', ku, true); fishing.update(H.fish.state); },
    close() { layer?.remove(); chip?.remove(); layer = chip = null; removeEventListener('keydown', kd, true); removeEventListener('keyup', ku, true); catchEl?.remove(); catchEl = null; },
    update(F) { if (!chip) return; const p = chip.querySelector('p'), m = chip.querySelector('.meter'), msg = F.phase === 'ready' ? (F.msg ? F.msg + ' ' : '') + (FI.lines?.cast || '') : F.phase === 'aim' ? 'Let go to cast' : F.msg || '';
      if (p.textContent !== msg) p.textContent = msg; chip.classList.toggle('bite', F.phase === 'bite'); m.style.visibility = F.phase === 'aim' ? 'visible' : 'hidden';
      if (F.phase === 'aim') { const u = ((performance.now() - F.t) / 1300) % 2; m.firstChild.style.width = Math.round((u < 1 ? u : 2 - u) * 100) + '%'; } },
    draw(ctx, me, F, t) { // world units: the rod from the hands, the line, the float riding the swell
      const face = F.face, sg = face === 'left' ? -1 : 1, hand = face === 'up' ? [me.x + 3, me.y - 15] : face === 'down' ? [me.x + 4, me.y - 12] : [me.x + 4 * sg, me.y - 14];
      let tip = face === 'up' ? [me.x + 10, me.y - 56] : face === 'down' ? [me.x + 12, me.y + 6] : [me.x + 26 * sg, me.y - 36];
      if (F.phase === 'aim') { const u = Math.min(1, (t - F.t) / 400); tip = face === 'up' || face === 'down' ? [me.x + 5, me.y - 20 - 18 * (1 - u * .4)] : [me.x - 8 * sg * u + 10 * sg * (1 - u), me.y - 36]; }
      if (F.phase === 'reel') { const w = Math.sin(t / 60) * 1.5; tip = [tip[0], tip[1] + 3 + w]; }
      const night = clock.darkness() > .3;
      ctx.strokeStyle = '#3a2618'; ctx.lineWidth = .9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(hand[0], hand[1]); ctx.lineTo(tip[0], tip[1]); ctx.stroke();
      ctx.strokeStyle = '#8a6a4a'; ctx.lineWidth = .5; ctx.beginPath(); ctx.moveTo(hand[0], hand[1]); ctx.lineTo(hand[0] + (tip[0] - hand[0]) * .3, hand[1] + (tip[1] - hand[1]) * .3); ctx.stroke();
      ctx.fillStyle = '#9a9aa0'; ctx.beginPath(); ctx.arc(hand[0] + (tip[0] - hand[0]) * .12, hand[1] + (tip[1] - hand[1]) * .12 + 1, 1.1, 0, 7); ctx.fill(); // the reel
      let b = null; const T = F.target;
      if (F.phase === 'fly' && T) { const u = Math.min(1, (t - F.t) / 650); b = [tip[0] + (T.x - tip[0]) * u, tip[1] + (T.y - tip[1]) * u - Math.sin(u * Math.PI) * 26]; }
      else if (T && ['wait', 'nibble', 'bite', 'reel'].includes(F.phase)) { const bob = Math.sin(t / 520) * .6 + Math.sin(t / 1300) * .4; b = [T.x, T.y + bob + (F.phase === 'nibble' ? 1.2 : 0)];
        if (F.phase === 'reel') { const u = Math.min(1, (t - F.t) / 1300); b = [T.x + (tip[0] - T.x) * u * .85, T.y + (me.y - 2 - T.y) * u * .85]; } }
      ctx.strokeStyle = night ? 'rgba(230,230,240,.5)' : 'rgba(250,250,245,.75)'; ctx.lineWidth = .25;
      if (b) { ctx.beginPath(); ctx.moveTo(tip[0], tip[1]); ctx.quadraticCurveTo((tip[0] + b[0]) / 2, Math.max(tip[1], b[1]) + 6, b[0], b[1]); ctx.stroke(); }
      else { ctx.beginPath(); ctx.moveTo(tip[0], tip[1]); ctx.lineTo(tip[0] + .5, tip[1] + 9); ctx.stroke(); ctx.fillStyle = '#c8283a'; ctx.beginPath(); ctx.arc(tip[0] + .5, tip[1] + 9.8, .9, 0, 7); ctx.fill(); }
      if (F.splash && T && t - F.splash < 1600) for (let k = 0; k < 3; k++) { const a = (t - F.splash) / 1600 - k * .18; if (a <= 0 || a >= 1) continue; ctx.strokeStyle = `rgba(255,255,255,${(1 - a) * .7})`; ctx.lineWidth = .4; ctx.beginPath(); ctx.ellipse(T.x, T.y + 1, 2 + a * 9, (2 + a * 9) * .4, 0, 0, 7); ctx.stroke(); }
      if (b && F.phase !== 'bite') { ctx.fillStyle = 'rgba(20,40,60,.2)'; ctx.beginPath(); ctx.ellipse(b[0], b[1] + 1.2, 1.8, .6, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#fbf8f2'; ctx.beginPath(); ctx.arc(b[0], b[1], 1.3, 0, Math.PI); ctx.fill(); ctx.fillStyle = '#d8283a'; ctx.beginPath(); ctx.arc(b[0], b[1], 1.3, Math.PI, 0); ctx.fill();
        ctx.fillStyle = night ? 'rgba(180,255,170,.95)' : '#2a2a2a'; ctx.fillRect(b[0] - .15, b[1] - 2.4, .3, 1.2); if (night) { ctx.fillStyle = 'rgba(180,255,170,.25)'; ctx.beginPath(); ctx.arc(b[0], b[1] - 2, 2.2, 0, 7); ctx.fill(); } }
      if (F.phase === 'bite' && T) { const a = ((t - F.t) % 500) / 500; ctx.strokeStyle = `rgba(255,255,255,${.9 - a * .8})`; ctx.lineWidth = .5; ctx.beginPath(); ctx.ellipse(T.x, T.y + 1, 1.5 + a * 4, (1.5 + a * 4) * .4, 0, 0, 7); ctx.stroke(); ctx.fillStyle = '#d8283a'; ctx.beginPath(); ctx.arc(T.x, T.y + 1.2, .7, Math.PI, 0); ctx.fill(); }
    },
  };
  const isAct = e => ['Space', 'KeyE', 'Enter'].includes(e.code);
  function kd(e) { if (!H.fish.state.on || !isAct(e) || e.repeat || catchEl) return; e.preventDefault(); e.stopPropagation(); H.fish.press(); }
  function ku(e) { if (!H.fish.state.on || !isAct(e) || catchEl) return; e.preventDefault(); e.stopPropagation(); H.fish.release(); }
  let catchEl = null;
  function catchCard(f, lb, first, big, keep, free) {
    catchEl?.remove(); const d = el('div', 'hob-catch', `<canvas width="720" height="300"></canvas><div class="w">${[first && 'NEW IN YOUR BOOK', !f.crab && lb + ' LB', big && 'A BEAUTY'].filter(Boolean).join(' · ')}</div><h3>${esc(f.n)}</h3><p>${esc(first ? f.lines[0] : pick(f.lines))}</p><div class="row2"></div>`);
    const g = d.querySelector('canvas').getContext('2d'); g.scale(2, 2); const wg = g.createLinearGradient(0, 0, 0, 150); wg.addColorStop(0, 'rgba(160,200,214,.0)'); wg.addColorStop(1, 'rgba(160,200,214,.35)'); g.fillStyle = wg; g.fillRect(0, 0, 360, 150);
    drawFish(g, f.look, 180, 72, f.crab ? 150 : 140 + Math.min(80, lb * 6));
    const row = d.querySelector('.row2'), done = fn => () => { d.remove(); catchEl = null; fn(); };
    if (f.k && !f.release) row.appendChild(btn(FI.lines?.keep || 'Keep it', done(keep), 'btn primary'));
    row.appendChild(btn(FI.lines?.free || 'Let it go', done(free), f.k && !f.release ? 'btn' : 'btn primary'));
    root.appendChild(d); catchEl = d; }

  // ---- the book of pastimes ----
  let tabNow = 'garden';
  function book(tab = tabNow) { tabNow = tab; findEl?.remove(); const body = el('div', 'hob'), me = G.me(), m = H.me();
    const TABS = [['garden', 'The garden'], ['shells', 'Shells & sea glass'], ['dock', 'The dock'], ['recipes', 'Recipe box'], ['fair', 'The fair']];
    const tabs = el('div', 'htabs'); for (const [k, t] of TABS) { const b = btn(t, () => book(k), 'chip' + (k === tab ? ' on' : '')); tabs.appendChild(b); } if (G.nature?.book) tabs.appendChild(btn('The field book ›', () => G.nature.book(), 'chip')); body.appendChild(tabs); // NATURE
    const pane = el('div'); body.appendChild(pane);
    if (tab === 'garden') gardenPane(pane, me, m); else if (tab === 'shells') shellPane(pane, m); else if (tab === 'dock') dockPane(pane, m); else if (tab === 'recipes') recipePane(pane, m); else fairPane(pane, m);
    const strip = ui.thingsStrip?.('pastimes'); if (strip) body.prepend(strip);
    ui.panel('Things', `${me.short}'s pastimes: things to do with a slow day, the garden, the beach, the dock, the kitchen, and the fair once a year.`, body, true); }
  function gardenPane(pane, me, m) {
    const gd = H.garden.mine(me), beds = H.garden.beds().filter(b => b.g === gd), se = clock.season();
    if (!gd || !beds.length) pane.appendChild(el('p', 'hnote', 'Where you live has no garden of its own. A friend with a lawn might lend you a bed.'));
    else { pane.appendChild(el('p', 'hnote', `${gd.name.replace(/^./, c => c.toUpperCase())}: ${beds.length} ${beds.length === 1 ? 'bed' : 'beds'}. Water them on dry days; rain does it for you.`)); const box = el('div', 'hbeds');
      for (const b of beds) { const st = H.garden.state(b), seed = H.garden.seed(st.s), c = el('div', 'hcard'); const s = seed ? H.garden.stage(st, seed) : -1;
        const sp = bedSprite(b.style, b.w, seed ? Array.from({ length: perBed(seed.look, b.w, b.style) }, () => ({ look: seed.look, st: { s: Math.max(0, s), over: !!st.over, rest: H.garden.resting(st, seed) } })) : [], st.w === clock.dayIndex(), b.i * 97, se);
        c.appendChild(copy(sp.c, sp.c.width, sp.c.height)); c.appendChild(el('b', '', esc(seed ? seed.n : 'An empty bed'))); c.appendChild(el('small', '', esc(seed ? H.garden.line(st, seed).replace(/^[^:]+: /, '').replace(/^./, x => x.toUpperCase()) : 'Ready for planting.'))); box.appendChild(c); }
      pane.appendChild(box); }
    pane.appendChild(el('h3', '', `To plant this ${se}`));
    const now = (D.garden?.seeds || []).filter(s => s.sow.includes(se)), sd = el('div', 'hseeds'); for (const s of now) sd.appendChild(el('span', '', `${esc(s.n)} <small style="color:var(--ink2)">· ${s.shop === 'florist' ? 'the florist' : 'the hardware store'}</small>`)); pane.appendChild(sd);
    const have = H.garden.packets(); if (have.length) pane.appendChild(el('p', 'hnote', `In your bag: ${have.map(it => esc(lower(it.name))).join(', ')}.`));
    const grown = Object.entries(m.grown || {}); if (grown.length) { pane.appendChild(el('h3', '', 'What you\'ve grown')); pane.appendChild(el('p', 'hnote', grown.map(([id, n]) => `${esc(H.garden.seed(id)?.n || id)} ×${n}`).join(' · '))); }
    const bk = Object.entries(H.recipes.basket()); if (bk.length) { pane.appendChild(el('h3', '', 'In your basket, for the kitchen')); pane.appendChild(el('p', 'hnote', bk.map(([k, n]) => `${esc(lower(world.cooking?.ingredients?.[k]?.n || k).replace(/^(a|an) /, ''))} ×${n}`).join(' · '))); } }
  const rareWord = r => r >= .75 ? 'very rare' : r >= .45 ? 'rare' : r >= .2 ? 'uncommon' : 'common';
  function shellPane(pane, m) { const finds = H.shells.finds, got = finds.filter(f => m.shells[f.id]);
    pane.appendChild(el('p', 'hnote', `${got.length} of ${finds.length} found. Things wash up every morning along the tideline; more after a storm${H.shells.storm ? ' (and there was one: the beach is strewn with things today)' : ''}. Sea glass is in the bay.`));
    if (got.length >= 3 && G.atHome() && G.inventory?.tableNear(G.me())) pane.appendChild(btn('Set out a dish of your shells here', () => H.setDish(), 'btn primary'));
    const grid = el('div', 'hgrid'); for (const f of finds) { const r = m.shells[f.id], c = el('div', 'hcard' + (r ? '' : ' no')); c.appendChild(copy(findCanvas(f, !r), 180, 135));
      c.appendChild(el('b', '', esc(r ? f.n : 'Not yet found'))); c.appendChild(el('small', '', esc(r ? f.lines.join(' ') : `${rareWord(f.rare)}${f.where === 'bay' ? ', along the bay' : f.where === 'ocean' ? ', on the ocean beach' : ''}${f.storm ? ', mostly after a storm' : ''}${f.seasons ? ', in ' + f.seasons.join(' and ') : ''}.`)));
      if (r) { c.appendChild(el('span', 'hn', '×' + r.n)); c.appendChild(el('small', '', `First found ${esc(dayWords(r.first))}.`)); } grid.appendChild(c); } pane.appendChild(grid); }
  const fishPic = new Map();
  function dockPane(pane, m) { const fish = FI.fish || [], got = fish.filter(f => m.fish[f.id]);
    pane.appendChild(el('p', 'hnote', `${got.length} of ${fish.length} caught. Any dock at the water's edge will do: a bait bucket marks the good places. What bites depends on the season and the hour.`));
    const pool = H.fish.pool(); if (pool.length) pane.appendChild(el('p', 'hnote', `Biting about now: ${pool.map(f => esc(lower(f.n).replace(/^(a|an) /, ''))).join(', ')}.`));
    const grid = el('div', 'hgrid'); for (const f of fish) { const r = m.fish[f.id], c = el('div', 'hcard' + (r ? '' : ' no')); let pc = fishPic.get(f.id + !!r); if (!pc) { pc = cv(360, 200); const g = pc.getContext('2d'); g.scale(2, 2); if (!r) { g.globalAlpha = .15; g.filter = 'grayscale(1)'; } drawFish(g, f.look, 90, 50, 130); fishPic.set(f.id + !!r, pc); }
      c.appendChild(copy(pc, 180, 100)); c.appendChild(el('b', '', esc(r ? f.n : 'Not yet caught'))); c.appendChild(el('small', '', esc(r ? f.lines[0] : `${rareWord(f.rare)}; in ${f.seasons.join(' and ')}, at ${f.hours.join(' or ')}.`)));
      if (r) { c.appendChild(el('span', 'hn', '×' + r.n)); if (!f.crab) c.appendChild(el('small', '', `The best: ${r.best} lb.`)); } grid.appendChild(c); } pane.appendChild(grid); }
  function recipePane(pane, m) { const all = H.recipes.all(), box = H.recipes.box(), known = all.filter(r => box[r.id]);
    pane.appendChild(el('p', 'hnote', `${known.length} ${known.length === 1 ? 'card' : 'cards'} in the box. A card goes in the first time you cook a recipe; some people in town will give you theirs, if you ask them nicely: ${Object.keys(H.recipes.teachers()).map(id => esc(G.people[id]?.short || id)).join(', ')}. Cook at any stove; the box is in the kitchen too.`));
    pane.appendChild(recipeCards(known, box)); }
  function recipeCards(list, box, onPick) { const grid = el('div', 'hgrid');
    for (const r of list) { const c = box[r.id], d = el('div', 'rcard'); const pc = cv(128, 104), g = pc.getContext('2d'); if (r.plate) { g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(64, 54, 58, 46, 0, 0, 7); g.fill(); g.strokeStyle = '#2e4a82'; g.lineWidth = 2; g.stroke(); drawDish(g, r.plate, 64, 52, .5); } d.appendChild(pc);
      d.appendChild(el('b', '', esc(r.n))); d.appendChild(el('small', '', esc(r.desc || ''))); d.appendChild(el('small', '', esc(`${c?.from ? fill(D.cooking?.lines?.taught || 'From {who}', { who: G.people[c.from]?.name || c.from }) + ' · ' : ''}${c?.n ? `made ${c.n === 1 ? 'once' : c.n + ' times'}` : 'not made yet'}`)));
      if (onPick) { d.style.cursor = 'pointer'; d.addEventListener('click', () => onPick(r)); } grid.appendChild(d); }
    return grid; }
  function fairPane(pane, m) { const d0 = clock.dayIndex(); let next = null; for (let d = d0; d < d0 + 29; d++) if (H.fair.isDay(d)) { next = d; break; }
    pane.appendChild(el('p', 'hnote', `${esc(FE.name || 'The fair')}: once a year, on a ${WD[(FE.day || 6) - 1]} in ${FE.season}. ${esc(FE.lines?.diaryHow || '')}. ${next == null ? '' : next === d0 ? 'It\'s today!' : next === d0 + 1 ? 'It\'s tomorrow.' : `Next in ${next - d0} days.`}`));
    if (!m.ribbons.length) { pane.appendChild(el('p', 'hnote', 'No rosettes yet. Bake a pie, build a castle, cheer for a boat.')); return; }
    const grid = el('div', 'hgrid'); for (const r of m.ribbons.slice().reverse()) { const c = el('div', 'hcard'), pc = cv(320, 240), g = pc.getContext('2d'); g.scale(4, 4); drawRosette(g, 40, 26, r.col, r.place <= 3 ? String(r.place) : '★', .9); pc.style.maxWidth = '110px'; c.appendChild(pc);
      c.appendChild(el('b', '', esc(`${r.rib}: ${r.kind === 'pie' ? 'pies' : r.kind === 'sand' ? 'sandcastles' : 'the dinghy race'}`))); c.appendChild(el('small', '', esc(`${r.what ? r.what + ', ' : ''}${dayWords(r.day)}.`.replace(/^./, x => x.toUpperCase())))); grid.appendChild(c); } pane.appendChild(grid); }

  // ---- the sandcastle builder ----
  function sandBuilder(start, done) {
    const W = 640, Hh = 384, body = el('div', 'hob hob-sand'), c = cv(W * 2, Hh * 2), g = c.getContext('2d'); g.scale(2, 2); body.appendChild(c);
    const mine = Object.keys(H.me().shells), shells = mine.filter(id => !H.shells.finds.find(f => f.id === id)?.glass), glass = mine.filter(id => H.shells.finds.find(f => f.id === id)?.glass);
    const looks = Object.fromEntries(H.shells.finds.map(f => [f.id, f.look])), names = { tower: 'A bucket tower', keep: 'A keep', wall: 'A wall', moat: 'A moat', bridge: 'A driftwood bridge', flag: 'A paper flag', seaweed: 'Seaweed', shell: 'Your shells', glass: 'Your sea glass' };
    let pieces = start.map(p => ({ ...p })), cur = 'tower', k = 0;
    const pal = el('div', 'pal'), avail = SAND_PIECES.filter(p => p !== 'shell' || shells.length).filter(p => p !== 'glass' || glass.length);
    for (const p of [...avail, 'erase']) { const b = btn(p === 'erase' ? 'Smooth one away' : names[p], () => { cur = p; pal.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === b)); }, 'chip' + (p === cur ? ' on' : '')); pal.appendChild(b); }
    body.appendChild(pal); body.appendChild(el('p', 'hnote', `${esc(FE.lines?.sandHow || 'Tap the sand to build.')} ${shells.length ? 'Your shells and sea glass make the windows.' : 'Shells you\'ve found on the beach could decorate it.'}`));
    const row = el('div', 'row2'); row.appendChild(btn('Start again', () => { pieces = []; draw(); })); row.appendChild(btn('Done', () => { ui.close(); done(pieces); }, 'btn primary')); body.appendChild(row);
    function draw() { drawSandPlot(g, W, Hh); [...pieces].sort((a, b) => (a.k === 'moat' ? -1 : 0) - (b.k === 'moat' ? -1 : 0) || a.y - b.y).forEach(p => drawSandPiece(g, p, W / 100, looks));
      if (!pieces.length) { g.fillStyle = 'rgba(120,90,50,.45)'; g.font = 'italic 18px Georgia'; g.textAlign = 'center'; g.fillText('Wet sand, a bucket, a spade. Tap to build.', W / 2, Hh * .6); } }
    c.addEventListener('pointerdown', e => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 100, y = clamp((e.clientY - r.top) / r.height * 60, 12, 58);
      if (cur === 'erase') { let bi = -1, bd = 1e9; pieces.forEach((p, i) => { const d = Math.hypot(p.x - x, (p.y - y) * 1.4); if (d < bd) { bd = d; bi = i; } }); if (bi >= 0 && bd < 12) pieces.splice(bi, 1); draw(); return; }
      if (pieces.length >= 48) { ui.toast('That\'s plenty', 'Any more and it\'s a city.'); return; }
      const p = { k: cur, x: clamp(x, 6, 94), y }; if (cur === 'shell') p.c = shells[k++ % shells.length]; if (cur === 'glass') p.c = glass[k++ % glass.length]; if (cur === 'flag') p.c = ['#c8283a', '#2a4ab0', '#f2c040', '#3a8a5a'][k++ % 4];
      pieces.push(p); G.sound?.ui?.('click'); draw(); });
    draw(); ui.panel('Your sandcastle', `${FE.name || 'The fair'}: judged at ${G.venues?.hh?.(FE.sand?.at || 15) || '3pm'}.`, body, true); }

  // ---- results and prizes ----
  const judgeOf = id => G.people[id]?.short || 'The judge';
  function resultsBody(list, kind) { const box = el('div'); for (const e of list.slice(0, 8)) { const r = (FE.ribbons || {})[Math.min(e.place, 4)] || ['Highly commended', '#3a8a5a'], row = el('div', 'hres' + (e.me ? ' me' : '')), pc = cv(92, 104), g = pc.getContext('2d'); g.scale(2, 2); drawRosette(g, 23, 18, r[1], e.place <= 3 ? String(e.place) : '★', .62);
      row.appendChild(pc); row.appendChild(el('span', '', `<b>${esc(e.me ? 'You' : e.name)}</b><small>${esc(r[0])}${kind === 'pie' && e.what ? ' · ' + esc(e.what) : ''}</small>`)); box.appendChild(row); } return box; }
  function results(kind, list, mine) { const body = el('div', 'hob'), C = kind === 'pie' ? FE.pie : FE.sand, j = G.people[C?.judge] ? C.judge : C?.judgeAlt;
    body.appendChild(el('p', 'hnote', esc(fill(pick((kind === 'pie' ? FE.lines?.pieJudge : FE.lines?.sandJudge) || ['']), { judge: judgeOf(j) })))); body.appendChild(resultsBody(list, kind));
    if (!mine) body.appendChild(el('p', 'hnote', kind === 'pie' ? 'You didn\'t enter a pie this year. There\'s always next summer.' : 'You didn\'t build one this year. The tide takes them all anyway.'));
    else body.appendChild(el('p', 'hnote', 'Rosettes are given out at the prize-giving, by the pie table.'));
    ui.panel(kind === 'pie' ? 'The pie contest' : 'The sandcastle contest', FE.name || '', body); }
  function prizes(won) { const body = el('div', 'hob'), me = G.me(); for (const w of won) { const row = el('div', 'hres me'), pc = cv(92, 104), g = pc.getContext('2d'); g.scale(2, 2); drawRosette(g, 23, 18, w.col, w.place <= 3 ? String(w.place) : '★', .62); row.appendChild(pc);
      row.appendChild(el('span', '', `<b>${esc(w.what)}: ${esc(w.rib)}</b><small>${esc(w.place === 1 ? fill(pick(FE.lines?.youWon || ['First!']), { name: me.short }) : fill(FE.lines?.youPlaced || '', { ribbon: w.rib.toLowerCase() }))}</small>`)); body.appendChild(row); }
    body.appendChild(el('p', 'hnote', 'Your rosettes are in your bag: set one out on a table at home, if you like.')); ui.panel('The prize-giving', FE.name || '', body); G.sound?.ui?.('note');
    const j = G.people[FE.pie?.judge] || G.people[FE.pie?.judgeAlt]; if (j && j.scene === me.scene) { G.emote?.(j, 'heart', 2600); G.say?.(j, `Congratulations, ${me.short}!`); } }

  // ---- the dinghy race: pick a boat to cheer for (a little wager if you like), then watch ----
  function race(boats, start) {
    const W = 640, Hh = 300, body = el('div', 'hob hob-race'), c = cv(W * 2, Hh * 2), g = c.getContext('2d'); g.scale(2, 2); body.appendChild(c);
    const list = el('div', 'boats'), sayEl = el('p', 'hsay', 'Pick a boat to cheer for.'), row = el('div', 'row2'); let pickId = null, bet = 0, res = null, t0 = 0, raf = 0;
    for (const b of boats) { const ch = btn('', () => { if (res) return; pickId = b.id; list.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === ch)); sayEl.textContent = `You're cheering for ${b.name}.`; }, 'chip'); ch.innerHTML = `<i style="background:${b.c}"></i>${esc(b.name)}`; list.appendChild(ch); }
    const betSel = el('select'); betSel.innerHTML = `<option value="0">No wager</option><option value="20">${G.price(20)} with Nick on your boat</option><option value="100">${G.price(100)} with Nick on your boat</option>`;
    betSel.addEventListener('change', () => { bet = +betSel.value; }); row.appendChild(betSel);
    const go = btn('Start the race', () => { if (res) return; if (bet && !G.venues?.pay?.(bet)) { bet = 0; betSel.value = '0'; } res = start(pickId, bet); t0 = performance.now(); { const me = G.me(), won = pickId && res[0].id === pickId; if (won) { if (bet) me.money += bet * 3; me.mood = clamp(me.mood + 6, 0, 100); if (G.people[pickId]) G.social?.bump?.(pickId, me.id, 4); } else me.mood = clamp(me.mood + 2, 0, 100); G.state.time += 25; } go.disabled = true; betSel.disabled = true; sayEl.textContent = FE.lines?.raceStart || 'They\'re off!'; }, 'btn primary');
    row.appendChild(go); body.appendChild(list); body.appendChild(sayEl); body.appendChild(row);
    const T = 15000, lanes = boats.map((b, i) => 70 + i * (Hh - 110) / Math.max(1, boats.length - 1));
    const order = () => res ? Object.fromEntries(res.map(e => [e.id, e.place])) : {};
    function boat(x, y, col, heel, k) { g.save(); g.translate(x, y); g.scale(k, 1); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.moveTo(-4, 3); g.lineTo(-30, 1); g.lineTo(-30, 6); g.closePath(); g.fill();
      g.fillStyle = '#f4f0e6'; g.beginPath(); g.moveTo(-12, 0); g.lineTo(12, 0); g.quadraticCurveTo(9, 6, -9, 6); g.closePath(); g.fill(); g.fillStyle = '#c8b090'; g.fillRect(-10, -1, 20, 1.4);
      g.rotate(heel); g.fillStyle = col; g.beginPath(); g.moveTo(-1, -2); g.lineTo(-1, -34); g.lineTo(13, -4); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.moveTo(-1, -30); g.lineTo(3, -24); g.lineTo(-1, -14); g.fill(); g.fillStyle = '#5a4a3a'; g.fillRect(-1.6, -35, 1.2, 35); g.restore(); }
    function frame(t) { if (!c.isConnected) return cancelAnimationFrame(raf); const u = res ? Math.min(1, (t - t0) / T) : 0;
      const sky = g.createLinearGradient(0, 0, 0, Hh); sky.addColorStop(0, '#bcd8e4'); sky.addColorStop(.18, '#6aa8c4'); sky.addColorStop(1, '#2e6e8e'); g.fillStyle = sky; g.fillRect(0, 0, W, Hh);
      g.fillStyle = '#e2d2a8'; g.beginPath(); g.moveTo(0, 0); g.lineTo(W, 0); g.lineTo(W, 24); for (let x = W; x >= 0; x -= 20) g.lineTo(x, 24 + Math.sin(x * .05) * 3); g.closePath(); g.fill(); // the far shore: sand, trees, a few white houses
      for (let x = 6, i = 0; x < W; x += 15 + (i * 7) % 11, i++) { if (i % 5 === 2) { g.fillStyle = '#f4f0e6'; g.fillRect(x - 6, 6, 12, 9); g.fillStyle = '#7a7470'; g.beginPath(); g.moveTo(x - 7, 7); g.lineTo(x, 1); g.lineTo(x + 7, 7); g.fill(); continue; } g.fillStyle = ['#6a9a52', '#5a8a48', '#7aa85e'][i % 3]; g.beginPath(); g.arc(x, 10, 7 + (i % 3), 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.arc(x - 2, 7, 3, 0, 7); g.fill(); }
      g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 1; for (let i = 0; i < 46; i++) { const x = (i * 97 + t / 40) % (W + 40) - 20, y = 40 + (i * 53) % (Hh - 50); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 10, y); g.stroke(); }
      g.fillStyle = '#e8862a'; g.beginPath(); g.arc(W - 60, Hh / 2, 6, 0, 7); g.fill(); g.fillStyle = '#fbf6ea'; g.fillRect(W - 61, Hh / 2 - 16, 2, 12); // the mark
      g.setLineDash([6, 6]); g.strokeStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.moveTo(52, 34); g.lineTo(52, Hh - 10); g.stroke(); g.setLineDash([]);
      const O = order(), wind = G.weatherNow?.wind || .3;
      boats.forEach((b, i) => { const place = O[b.id] || i + 1, sp = 1 - (boats.length - place) * .045, prog = Math.min(1, u / sp), e = prog < .5 ? 2 * prog * prog : 1 - Math.pow(-2 * prog + 2, 2) / 2; // out to the mark and home
        const over = Math.max(0, u / sp - 1), leg = e < .5 ? e * 2 : 2 - e * 2, x = Math.max(16, 52 + leg * (W - 140) - over * 130) /* past the line, the winners run on */, y = lanes[i] + Math.sin(e * 18 + i) * 10 * (1 - Math.abs(e - .5) * 2) + (e > .45 && e < .55 ? (Hh / 2 - lanes[i]) * (1 - Math.abs(e - .5) * 20) : 0);
        boat(x, y, b.c, (e < .5 ? -.12 : .12) * (1 + wind), e < .5 ? 1 : -1);
        if (b.id === pickId) { g.fillStyle = '#fbf6ea'; g.font = '600 11px Georgia'; g.textAlign = 'center'; g.fillText('▼ ' + b.name, x, y - 42); } });
      if (res && u >= 1 && !frame.done) { frame.done = true; const win = res[0], mineB = res.find(e => e.id === pickId), won = pickId && win.id === pickId;
        sayEl.textContent = `${win.me ? 'You win' : win.name + ' wins'}! ${pickId ? (won ? 'Your boat! ' + (bet ? `Nick pays up: ${G.price(bet * 3)}.` : 'You cheered the loudest.') : `Yours came ${['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'last'][mineB?.place || 7]}.${bet ? ' Nick is insufferable about it.' : ''}`) : ''}`;
        row.innerHTML = ''; row.appendChild(btn('Lovely', () => ui.close(), 'btn primary')); }
      else if (res && u > .5 && u < .56) sayEl.textContent = 'Round the mark! ' + (boats.find(b => order()[b.id] === 1)?.name || '') + ' leads.';
      raf = requestAnimationFrame(frame); }
    frame.done = false; raf = requestAnimationFrame(frame); ui.panel('The dinghy race', `${FE.name || ''}: once round the mark and home.`, body, true); }
  function raceResults(res) { const body = el('div', 'hob'); body.appendChild(resultsBody(res, 'race')); ui.panel('The dinghy race', FE.name || '', body); }

  // ---- bits of other panels: flowers into a vase from the bag; seed packets drawn in the shop ----
  const packet = new Map();
  function packetPic(seed) { let c = packet.get(seed.id); if (c) return c; c = cv(84, 84); const g = c.getContext('2d'); g.scale(84 / 100, 84 / 100);
    g.fillStyle = 'rgba(60,40,30,.15)'; g.fillRect(28, 16, 50, 74); g.fillStyle = '#f6eedc'; g.fillRect(24, 12, 50, 74); g.fillStyle = shade(seed.look.c?.[0] || '#5a9a44', .8); g.fillRect(24, 12, 50, 9);
    g.fillStyle = '#fffaf0'; g.fillRect(29, 24, 40, 40); g.save(); g.translate(49, 60); g.scale(2.4, 2.4); plant(g, seed.look, { s: 4, over: false, rest: false }, 0, 0, 7); g.restore();
    g.fillStyle = '#5a3a2e'; g.font = 'italic 600 8px Georgia'; g.textAlign = 'center'; const w = (seed.word || seed.n).split(' ').pop(); g.fillText(w[0].toUpperCase() + w.slice(1), 49, 77); packet.set(seed.id, c); return c; }
  let seedMap = null; const seedByName = () => seedMap ||= Object.fromEntries((D.garden?.seeds || []).flatMap(s => [s.n, s.n + ' seeds', s.pack].filter(Boolean).flatMap(n => [[n, s], [n + ' (saved)', s]])));
  function decorate(node) {
    if (!(node instanceof HTMLElement) || node.closest?.('.bar,.needs,.hint,.inner,.toasts,.clock')) return; // the HUD redraws itself often: nothing for us there
    const inv = node.classList?.contains('inv') ? node : node.querySelector?.('.inv');
    if (inv) { const bag = G.bag(), me = G.me(), table = G.atHome() && G.inventory?.tableNear(me);
      inv.querySelectorAll('[data-i]').forEach(row => { const it = bag[+row.dataset.i], acts = row.querySelector('.acts'); if (!it || !acts || acts.querySelector('[data-hob]')) return;
        const add = (t, f) => { const b = el('button', 'chip', esc(t)); b.type = 'button'; b.dataset.hob = '1'; b.addEventListener('click', e => { e.stopPropagation(); f(); }); acts.insertBefore(b, acts.firstChild); };
        if ((it.flowers || it.id === 'flowers') && table) add('Arrange in a vase', () => H.arrange(it));
        if (it.rosette && table) add('Set it out', () => H.setRosette(it)); }); }
    const S = seedByName(); node.querySelectorAll?.('.it').forEach(b => { const s = S[b.querySelector('b')?.textContent || '']; const c0 = b.querySelector('canvas'); if (!s || !c0 || c0.dataset.hob) return; const g = c0.getContext('2d'); g.clearRect(0, 0, c0.width, c0.height); g.drawImage(packetPic(s), 0, 0, c0.width, c0.height); c0.dataset.hob = '1'; });
    const big = node.querySelector?.('canvas.big'); if (big && !big.dataset.hob) { const name = big.parentElement?.querySelector('h3,h4,b')?.textContent || ''; const s = S[name]; if (s) { const g = big.getContext('2d'); g.clearRect(0, 0, big.width, big.height); g.drawImage(packetPic(s), 0, 0, big.width, big.height); big.dataset.hob = '1'; } }
  }
  new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1 && n.className !== 'toast' && !n.classList?.contains('hob-find')) decorate(n); }).observe(root, { childList: true, subtree: true });

  // ---- the diary: the fair, if it's this week ----
  G.on('diary', pane => { try { const t = clock.dayIndex(); let d = null; for (let k = t; k < t + 7; k++) if (H.fair.isDay(k)) { d = k; break; } if (d == null) return;
      const pl = [].concat(FE.place || []).map(id => G.places[id]).find(Boolean), row = el('div', 'row', `<span><b>${esc(FE.lines?.diary || FE.name)}</b><br><small>${d === t ? 'Today' : d === t + 1 ? 'Tomorrow' : WD[d % 7]}, ${G.venues?.hh?.(FE.from) || ''} to ${G.venues?.hh?.(FE.to) || ''} · ${esc(FE.lines?.diaryHow || '')}</small></span>`);
      if (d === t && pl && H.fair.live()) row.appendChild(btn('Go', () => { ui.close(); G.goTo?.(pl.scene, pl.id); }));
      const box = el('div', 'list'); box.style.marginBottom = '8px'; box.appendChild(row); const h = pane.querySelector('h3'); if (h) h.before(box); else pane.prepend(box); } catch (e) { console.error(e); } }, { name: 'hobbies:fair' });

  // ---- O: Things, on your pastimes (the Things button and its tabs are ui.js's) ----
  addEventListener('keydown', e => { if (e.code !== 'KeyO' || e.target?.closest?.('input,textarea,select') || e.ctrlKey || e.metaKey) return; if (ui.blocking()) { if (root.querySelector('.hob,.inv')) { e.preventDefault(); ui.close(); } return; } if (G.paused || G.build?.active?.()) return; e.preventDefault(); book(); });

  return { found, fishing, catchCard, book, sandBuilder, results, prizes, race, raceResults, recipeCards };
}
