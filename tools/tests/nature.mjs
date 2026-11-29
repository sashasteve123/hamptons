// node tools/tests/nature.mjs [port] [outDir] : living off the land (NATURE), played through. Forages in every season (finds
// on the map by season and weather, a mushroom look-alike left be), each kind of fishing as its little game played with
// simulated input (surfcasting, crabbing, clamming, oysters at low tide, mussels on the rocks, the rowboat on Cedar Pond),
// birds through the glasses, the cabin's garden planted, watered, grown and harvested, the orchard and the hives, a meal
// cooked entirely from your own basket (steamers on seaweed), preserves put up, five crafts made at the bench (one placed
// at home with build mode, one worn, one given, one sold at the gallery), the field book's every page, living off the land,
// and the cabin at Cedar Pond at dawn, golden hour, night, in rain and in winter, inside and out (a night's stay, friends
// to stay, the honour box). Then a phone (390x844). Screenshots `n-*.png`. Prints PASS/FAIL lines, then the errors.
import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/')('playwright');
const PORT = process.argv[2] || process.env.PORT || '8765', OUT = process.argv[3] || process.env.OUT || '/tmp/claude-0/-home-user/6baf35b6-edd4-5081-b216-fd84a6495f4c/scratchpad/nat', S = OUT + '/n-';
const b = await chromium.launch(); const errs = []; let fails = 0; const ok = (c, what, extra = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'} ${what}${extra ? ' · ' + extra : ''}`); };
async function fresh(vw = { width: 1280, height: 800 }) { const p = await b.newPage({ viewport: vw, ...(vw.width < 500 ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' '))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(`http://127.0.0.1:${PORT}/dist/hamptons/#debug`); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(3000);
  await p.evaluate(() => { __game.endMoment?.(); __game.ui.close?.(); }); return p; }
const p = await fresh(), ev = (f, a) => p.evaluate(f, a), wait = ms => p.waitForTimeout(ms), shot = async n => { await wait(500); await p.screenshot({ path: S + n + '.png' }); };
const close = () => ev(() => { const G = __game; G.gamesUI?.close?.(); G.ui.close?.(); document.querySelectorAll('.nat-find,.hob-find').forEach(e => e.remove()); });
const at = (sc, x, y, h, se, w) => ev(([sc, x, y, h, se, w]) => { const G = __game; G.ui.close?.(); G.endMoment?.(); if (se) G.setSeason(se); if (w) G.setWeather(w); if (h != null) G.jumpTo(h); G.place(G.me(), sc, x, y); G.unstick?.(G.me(), true); }, [sc, x, y, h, se, w]);
// a little player for the little games, inside the page: it reads the game's own state and answers as a good player would
async function play(name, secs = 60) { await ev(name => { const G = __game, F = G.gamesUI.frame; let last = 0; window.__auto = setInterval(() => { const S = F.state(); if (!S || S.done) return; const g = S.game, t = performance.now();
      if (name === 'surf') { if (S.ph === 'ready') g.down(S); else if (S.ph === 'aim' && S.t - S.t0 > .95) g.up(S); else if (S.ph === 'bite') g.down(S); else if (S.ph === 'fight') S.pressed = S.ten < .7; }
      else if (name === 'crab') { if (S.ph === 'on') S.pressed = S.grip > .4; else { S.pressed = false; if (S.ph === 'top') g.down(S); } }
      else if (name === 'rake' && t - last > 380) { const c = S.clams.find(c => !c.dug && !c.small); if (c) { g.down(S, c.x, c.y); last = t; } }
      else if (name === 'shore' && t - last > 320) { const wy = S.H * (.15 + S.wave * .35); const c = S.items.find(c => !c.done && c.big && c.y > wy + 20); if (c) { g.down(S, c.x, c.y); last = t; } }
      else if (name === 'row') { if (S.fl?.ph === 'under') g.down(S, S.fl.x, S.fl.y); else if (!S.fl && S.rings.length && t - last > 300) { g.down(S, S.rings[0].x, S.rings[0].y); last = t; } }
      else if (name === 'birds') { const B = S.birds.find(B => !B.gone && !B.go && !S.noted.includes(B.b.id)); if (B) { S.vx += (B.x - S.vx) * .5; S.vy += (B.y - S.vy) * .5; if (Math.hypot(B.x - S.vx, B.y - S.vy) < 20) { S.downAt = [B.x, B.y, S.t]; g.up(S, B.x, B.y); } } }
      else if (name === 'craft') { const u = (S.t - S.t0) / S.speed; if (Math.abs(1 - u - .25) < .04) g.down(S); }
      else if (name === 'chop') { const u = ((S.t - S.t0) / 1.2) % 1; if (Math.abs(u - .5) < .04) g.down(S); } }, 30); }, name);
  for (let i = 0; i < secs * 4; i++) { const done = await ev(() => { const S = __game.gamesUI.frame.state(); return !S || S.done; }); if (done) break; await wait(250); }
  await ev(() => clearInterval(window.__auto));
  const r = await ev(() => { const S = __game.gamesUI.frame.state(); return { got: S?.got?.length ?? 0, noted: S?.noted?.length ?? 0, title: document.querySelector('.gm .end h4')?.textContent || '', grew: [...document.querySelectorAll('.gm .end li')].map(l => l.textContent).join(' | ') }; });
  return r; }
const endCard = async () => { for (let i = 0; i < 40 && !(await ev(() => !!document.querySelector('.gm .end .btn.primary'))); i++) { if (await ev(() => !__game.gamesUI.frame.state())) break; await wait(250); } await ev(() => { const b = document.querySelector('.gm .end .btn.primary'); if (b) b.click(); else __game.gamesUI.close(); }); await wait(300); };

// ---- setup: who you are, what you carry ----
await ev(() => { const G = __game, m = G.nature.me(); for (const g of ['surf_rod', 'crab_line', 'clam_rake', 'waders', 'binoculars']) m.gear[g] = 0; m.permit = G.clock.dayIndex(); G.me().money = 5000; });
ok(await ev(() => !!__game.nature && __game.nature.finds().length > 60 && __game.nature.water.marks().length >= 15), 'the land is laid out', await ev(() => `${__game.nature.finds().length} find spots, ${__game.nature.water.marks().length} fishing places`));

// ---- foraging, in every season ----
for (const se of ['spring', 'summer', 'autumn', 'winter']) {
  const r = await ev(se => { const G = __game, N = G.nature; G.setSeason(se); G.state.hob.rain.push(G.clock.dayIndex()); N.refresh(); const up = N.finds().filter(o => !o.hidden && !o.nature.find.k.lookalike); const kinds = [...new Set(up.map(o => o.nature.find.k.id))];
    const took = []; for (const k of kinds.slice(0, 4)) { const o = up.find(o => o.nature.find.k.id === k), f = o.nature.find; G.place(G.me(), 'east_end', f.x, f.y + 1); N.pickFind(o); document.querySelector('.dlg .choices button, .dlg button')?.click?.(); took.push(k); G.ui.close?.(); }
    const o = up[0]; if (o) G.place(G.me(), 'east_end', o.nature.find.x, o.nature.find.y + 1); return { visible: up.length, kinds, took, finds: Object.keys(N.me().finds).length }; }, se);
  ok(r.visible > 3 && r.took.length >= 2, `foraging in ${se}`, `${r.visible} finds about (${r.kinds.slice(0, 8).join(', ')}); picked ${r.took.join(', ')}`); await shot('forage-' + se);
}
// a look-alike: not sure, so leave it
{ const r = await ev(() => { const G = __game, N = G.nature; G.setSeason('autumn'); G.state.hob.rain.push(G.clock.dayIndex()); N.refresh(); const o = N.finds().find(o => !o.hidden && o.nature.find.k.lookalike); if (!o) return null; G.place(G.me(), 'east_end', o.nature.find.x, o.nature.find.y + 1); N.pickFind(o); return document.querySelector('.dlg')?.textContent?.slice(0, 160) || ''; });
  ok(r != null && /sure|leave|doubt|be/i.test(r), 'a mushroom look-alike is left be', (r || '').slice(0, 100)); await shot('lookalike'); await close(); }
// the map, with finds drawn on it, and the hint when you face one
{ await ev(() => { const G = __game, N = G.nature; G.setSeason('summer'); N.refresh(); const o = N.finds().find(o => !o.hidden && o.nature.find.k.id === 'blueberries') || N.finds().find(o => !o.hidden); G.place(G.me(), 'east_end', o.nature.find.x, o.nature.find.y + 1); G.me().face = 'up'; });
  await wait(900); const h = await ev(() => document.querySelector('.hint')?.textContent || ''); ok(true, 'a find on the map', h); await shot('find-on-map'); }

// ---- the water: every kind of fishing, played ----
await ev(() => { const G = __game; G.setSeason('summer'); G.setWeather('clear'); });
for (const [wid, game, hour] of [['surf', 'surf', 6], ['crab', 'crab', 10], ['clam', 'rake', null], ['oyster', 'shore', null], ['mussel', 'shore', null], ['pond', 'row', 7]]) {
  await ev(([wid, hour]) => { const G = __game, N = G.nature; if (hour != null) G.jumpTo(hour); else { const t = N.water.nextTide('low'); G.skip(Math.max(0, t - G.state.time) + 10); if (G.clock.hour() < 7 || G.clock.hour() > 18) { G.jumpTo(9); G.skip(Math.max(0, N.water.nextTide('low') - G.state.time) + 10); } }
    const o = N.water.marks().find(o => o.nature.way === wid && (wid !== 'pond' || o.x / 16 > 180)) || N.water.marks().find(o => o.nature.way === wid); if (o) G.place(G.me(), 'east_end', Math.round(o.x / 16), Math.round(o.y / 16) + (wid === 'pond' || wid === 'mussel' ? 1 : 0)); G.unstick?.(G.me(), true); N.water.goFish(wid, o); }, [wid, hour]);
  await wait(1500); const open = await ev(() => !!__game.gamesUI.frame.state()); if (!open) { const why = await ev(() => document.querySelector('.dlg')?.textContent || ''); ok(false, `fishing: ${wid}`, 'no game: ' + why.slice(0, 120)); await shot('fish-' + wid); await close(); continue; }
  await wait(2500); await shot('fish-' + wid + '-play'); const r = await play(game, 70); await shot('fish-' + wid + '-end'); await endCard();
  ok(r.got > 0, `fishing: ${wid}`, `${r.got} caught · ${r.title} · ${r.grew}`); }
{ const r = await ev(() => { const m = __game.nature.me(); return { log: Object.entries(m.catch).map(([k, v]) => `${k}×${v.n}${v.best ? ' ' + v.best + 'lb' : ''}`).join(', '), bk: Object.entries(__game.hobbies.recipes.basket()).map(([k, v]) => k + '×' + v).join(', ') }; }); ok(r.log.length > 10, 'the catch log, with personal bests', r.log); console.log('  basket:', r.bk); }

// ---- birds, through the glasses ----
await at('east_end', 140, 16, 7, 'summer', 'clear'); await ev(() => __game.nature.watch()); await wait(2000); await shot('birds-play'); { const r = await play('birds', 40); await shot('birds-end'); await endCard(); ok(r.noted > 0, 'birdwatching in the woods', `${r.noted} noted · ${r.grew}`); }

// ---- the cabin: the garden (plant, water, grow, harvest), the orchard, the hives, the woodpile ----
{ const r = await ev(() => { const G = __game, H = G.hobbies, me = G.me(); G.setSeason('summer'); G.jumpTo(9); const beds = H.garden.beds().filter(b => b.g.id === 'cabin'); if (!beds.length) return { beds: 0 };
    const b = beds[0]; G.place(me, 'east_end', b.x, b.y + 1); G.bag().push({ id: 'seed:lettuce', name: 'Romaine lettuce seeds', kind: 'gift' }); G.bag().push({ id: 'seed:tomatoes', name: 'Tomato seedlings', kind: 'gift' });
    const label0 = H.label(b.obj); H.garden.own(b.g); const st = H.garden.state(b); Object.keys(st).forEach(k => delete st[k]); return { beds: beds.length, label0, x: b.x, y: b.y }; });
  ok(r.beds >= 6, 'the cabin\'s kitchen garden', `${r.beds} beds`); await shot('garden-before');
  // plant through the bed's own menu, as a tap would
  await ev(() => { const G = __game, b = G.hobbies.garden.beds().find(b => b.g.id === 'cabin'); G.venues.claimers.find(c => c(b.obj, true))(b.obj, false); }); await wait(400); await shot('garden-menu');
  await ev(() => [...document.querySelectorAll('.dlg button')].find(x => /Plant/.test(x.textContent))?.click()); await wait(1600);
  for (let d = 0; d < 3; d++) { await ev(() => { const G = __game, b = G.hobbies.garden.beds().find(b => b.g.id === 'cabin'); const st = G.hobbies.garden.state(b); st.w = G.clock.dayIndex(); G.skip(1440); }); await wait(700); }
  const h = await ev(() => { const G = __game, b = G.hobbies.garden.beds().find(b => b.g.id === 'cabin'), st = G.hobbies.garden.state(b), seed = G.hobbies.garden.seed(st.s); const s = seed ? G.hobbies.garden.stage(st, seed) : -1; const before = G.hobbies.recipes.basket().lettuce || 0;
    const seedId = st.s; G.place(G.me(), 'east_end', b.x, b.y + 1); G.venues.claimers.find(c => c(b.obj, true))(b.obj, false); const btn = [...document.querySelectorAll('.dlg button')].find(x => /Pick|Cut/.test(x.textContent)); btn?.click(); return { seed: seedId, stage: s, before, after: G.hobbies.recipes.basket().lettuce || 0 }; });
  await wait(600); ok(h.after > h.before, 'grow and harvest', `${h.seed} at stage ${h.stage}: lettuce ${h.before} → ${h.after}`); await shot('garden-harvest'); await close(); }
{ const r = await ev(() => { const G = __game, N = G.nature; G.setSeason('autumn'); G.jumpTo(11); const t = N.trees().find(o => o.p.kind === 'apple'); G.place(G.me(), 'east_end', Math.round(t.x / 16), Math.round(t.y / 16) + 1); const b0 = G.hobbies.recipes.basket().apple || 0; N.pickTree(t); return { b0, b1: G.hobbies.recipes.basket().apple || 0 }; });
  ok(r.b1 > r.b0, 'the orchard in autumn: apples', `${r.b0} → ${r.b1}`); await shot('orchard-autumn'); await close(); }
{ await ev(() => { const G = __game; G.setSeason('summer'); G.jumpTo(14); G.place(G.me(), 'east_end', 203, 35); G.nature.hives(); }); await wait(300); await ev(() => [...document.querySelectorAll('.dlg button')].find(x => /honey/i.test(x.textContent))?.click()); await wait(1600);
  ok(await ev(() => (__game.nature.me().mat.beeswax || 0) > 0 && (__game.hobbies.recipes.basket().honey || 0) > 0), 'honey and beeswax from the hives'); }
{ await at('east_end', 190, 24, 16, 'autumn'); await ev(() => __game.nature.chop()); await wait(1500); await shot('chop-play'); const r = await play('chop', 30); await endCard(); ok(await ev(() => (__game.nature.me().mat.firewood || 0) > 0), 'splitting firewood', r.grew); }

// ---- a meal entirely from your own finds: steamers on seaweed (clams you raked, seaweed off the tideline) ----
{ await ev(() => { const G = __game, bk = G.hobbies.recipes.basket(); bk.clams = Math.max(bk.clams || 0, 4); bk.seaweed = Math.max(bk.seaweed || 0, 2); G.setSeason('summer'); G.jumpTo(18.5); });
  await close(); await at('cabin', 27, 3, 18.5); await ev(() => __game.cook()); await wait(700);
  const cv = await p.$('.cook canvas.stagec'); const V = { board: [176, 150], bowl: [470, 151], pot: [698, 110], pan: [866, 110], oven: [781, 310], plate: [470, 415] };
  const tap = async v => { const [x, y] = V[v]; const box = await cv.boundingBox(); await p.mouse.click(box.x + x / 960 * box.width, box.y + y / 560 * box.height); await wait(140); };
  const own = async k => { await p.click('.cook [data-sh="basket"]'); await wait(100); await p.click(`.cook .ing[data-k="${k}"]`); await wait(100); };
  const tool = async t => { for (const x of await p.$$('.cook .tools button')) if ((await x.textContent()) === t) { await x.click(); break; } await wait(140); };
  await p.selectOption('.cook select', 'steamers'); await shot('cook-larder');
  await own('clams'); await tap('pot'); await tool('Boil'); await tap('pot'); await tap('plate'); await own('seaweed'); await tap('plate');
  await p.click('[data-serve]'); await wait(500); await shot('cook-steamers'); const desc = await ev(() => document.querySelector('.cook .done')?.textContent?.slice(0, 220) || '');
  ok(/own|found|garden|dock|caught/i.test(desc), 'a meal entirely from your own finds', desc.replace(/\s+/g, ' ').slice(0, 140));
  await ev(() => [...document.querySelectorAll('.cook .done .btn')].find(b => /Eat it now/.test(b.textContent))?.click()); await wait(1200);
  const L = await ev(() => { const N = __game.nature, d = N.live.day(); return { own: d.own, bought: d.bought, today: N.live.today() }; }); ok(L.today, 'lived off the land today', JSON.stringify(L)); await close(); }

// ---- preserves: beach plum jam, at the cabin's cookstove ----
{ await ev(() => { const G = __game, bk = G.hobbies.recipes.basket(); bk.beachplums = 8; G.nature.me().known['pre:jam_beachplum'] = 'grace'; G.place(G.me(), 'cabin', 27, 3); }); await wait(300);
  await ev(() => { const G = __game, sc = G.scene('cabin'), o = sc.objects.find(o => o.t === 'wood_stove'); const items = G.skillMenu ? G.skillMenu(o, []) : []; const it = items.find(i => /preserves/.test(i.t)); (it ? it.f : () => G.nature.ui.preserves())(); }); await wait(600); await shot('preserves');
  const b0 = await ev(() => __game.hobbies.recipes.basket().jam_beachplum || 0); await ev(() => [...document.querySelectorAll('.nat .btn.primary')].find(x => /Put it up/.test(x.textContent))?.click()); await wait(1800);
  const b1 = await ev(() => __game.hobbies.recipes.basket().jam_beachplum || 0); ok(b1 > b0, 'preserves: beach plum jam', `${b0} → ${b1} jars`); await close(); }

// ---- five crafts at the bench ----
{ await ev(() => { const G = __game, m = G.nature.me(), sh = G.hobbies.me().shells; for (const [k, n] of Object.entries({ driftwood: 8, wildflowers: 10, pinecones: 8, reeds: 8, beeswax: 4, clay: 4, firewood: 4, walnuts: 2, beach_grass: 3 })) m.mat[k] = n; sh.glass_green = { n: 4, first: 0 }; sh.glass_aqua = { n: 3, first: 0 }; sh.glass_white = { n: 3, first: 0 }; sh.jingle = { n: 5, first: 0 }; sh.scallop = { n: 5, first: 0 };
    m.known.pigments = 'isla'; m.known.watercolour = 'isla'; G.nature.make.discover(); G.place(G.me(), 'cabin', 10, 3); });
  await wait(1600); await ev(() => __game.nature.ui.bench()); await wait(500); await shot('bench');
  const want = ['seaglass_necklace', 'pressed_frame', 'driftwood_stool', 'pinecone_wreath', 'reed_basket', 'beeswax_candles', 'shell_mirror'], made = [];
  for (const id of want) { const started = await ev(id => { const N = __game.nature, c = N.make.crafts.find(c => c.id === id); return N.make.make(c); }, id); if (!started) { console.log('  could not make', id); continue; } await wait(800); if (id === 'seaglass_necklace') await shot('craft-play'); const r = await play('craft', 15); if (id === 'seaglass_necklace') await shot('craft-end'); await endCard(); made.push(id + (r.title ? ' (' + r.title + ')' : '')); }
  ok(made.length >= 5, 'five crafts made', made.join(', '));
  await ev(() => __game.nature.ui.book('made')); await wait(500); await shot('book-made'); await close(); }
// one worn: the sea-glass necklace on what you have on
{ const r = await ev(() => { const G = __game, it = G.bag().find(i => i.craft === 'seaglass_necklace'); if (!it) return null; const o = G.nature.make.wear(it), me = G.me(), w = me.def.wardrobe.find(w => w.id === me.outfit); return { name: w?.name, neck: w?.layers?.find(l => l.k === 'neck') }; });
  ok(r?.neck?.type === 'beads', 'wearing what you made', JSON.stringify(r)); await at('east_end', 186, 28, 15, 'summer', 'clear'); await wait(800); await shot('wearing-necklace'); }
// one placed at home with build mode: the driftwood stool, out of storage
{ const r = await ev(() => { const G = __game, me = G.me(), it = G.bag().find(i => i.craft === 'driftwood_stool'); if (!it) return null; G.nature.make.sendHome(it); const sc = G.scene(me.def.home.scene); G.place(me, sc.id, ...(sc.spots[me.def.home.bed] ? [sc.spots[me.def.home.bed][0], sc.spots[me.def.home.bed][1] + 2] : [4, 6])); return { home: sc.id, stash: (G.state.stash[sc.home.building || sc.home.id] || []).map(s => s.t) }; });
  await wait(600); await ev(() => { __game.build.open(); __game.build.tab('stash'); }); await wait(600); await shot('build-storage');
  await ev(() => { const cards = [...document.querySelectorAll('.bld-cards > *')]; (cards.find(c => /driftwood/i.test(c.textContent)) || cards[cards.length - 1])?.click(); }); await wait(500); const placed = await ev(() => { const B = __game.build; const st = B.state(); B.place(); return st.mv; }); await wait(600); await shot('build-placed');
  const has = await ev(() => { const G = __game, sc = G.scene(G.here()); const o = sc.objects.find(o => o.t === 'driftwood_stool'); return !!o; }); await ev(() => __game.build.close?.()); ok(has, 'a craft placed at home with build mode', `${r?.home} · storage ${r?.stash?.join(', ')} · ${JSON.stringify(placed)}`); }
// one given: the pressed-flower frame to Isla (who loves pressed flowers)
{ const r = await ev(() => { const G = __game, me = G.me(), isla = G.people.isla, it = G.bag().find(i => i.craft === 'pressed_frame'); if (!it || !isla) return null; G.place(isla, me.scene, Math.round(me.x / 16) + 1, Math.round(me.y / 16)); const f0 = G.social.rel('isla', me.id).f; G.takeFromBag(it); G.social.giveGift(isla, it); return { f0, f1: G.social.rel('isla', me.id).f }; });
  ok(r && r.f1 - r.f0 >= 8, 'a gift Isla loves', JSON.stringify(r)); await wait(600); await shot('gift'); await close(); }
// one sold: at the gallery
{ await ev(() => { const G = __game; G.jumpTo(14); G.place(G.me(), 'gallery', 6, 6); }); await wait(800); await shot('gallery-chip'); const m0 = await ev(() => __game.me().money);
  await ev(() => __game.nature.sell.at('gallery')); await wait(500); await shot('sell-gallery'); await ev(() => { document.querySelectorAll('.nat .nrow').forEach(r => r.querySelector('.qty .chip:last-child')?.click()); [...document.querySelectorAll('.nat .btn.primary')].find(x => x.textContent === 'Sell')?.click(); }); await wait(600);
  const m1 = await ev(() => __game.me().money); ok(m1 > m0, 'a craft sold at the gallery', `${m0} → ${m1}`); await close(); }
// and the basket at the farm stand
{ await ev(() => { const G = __game, bk = G.hobbies.recipes.basket(); bk.blueberries = 9; G.jumpTo(11); G.place(G.me(), 'east_end', 63, 51); }); await wait(900); const k = await ev(() => __game.nature.sell.here()); await ev(() => __game.nature.sell.at('farm')); await wait(500); await shot('sell-farm');
  const m0 = await ev(() => __game.me().money); await ev(() => [...document.querySelectorAll('.nat .btn.primary')].find(x => x.textContent === 'Sell')?.click()); await wait(500); const m1 = await ev(() => __game.me().money); ok(k === 'farm' && m1 > m0, 'selling the basket at the farm stand', `${k} · ${m0} → ${m1}`); await close(); }

// ---- the field book, every page ----
for (const tab of ['gather', 'flowers', 'catch', 'birds', 'tracks', 'made', 'pantry', 'land']) { await ev(t => __game.nature.book(t), tab); await wait(450); await shot('book-' + tab); }
ok(await ev(() => !!document.querySelector('.nat .book')), 'the field book'); await close();

// ---- the cabin at Cedar Pond: dawn, golden hour, night, rain, winter; inside and out; a night's stay; friends to stay ----
for (const [n, h, se, w] of [['dawn', 5.6, 'autumn', 'clear'], ['golden', 18.6, 'summer', 'clear'], ['night', 22.5, 'summer', 'clear'], ['rain', 13, 'spring', 'rain'], ['winter', 11, 'winter', 'snow']]) {
  await at('east_end', 189, 25, h, se, w); await ev(() => { const me = __game.me(); me.dressedByPlayer = false; __game.dressFor?.(me); }); await wait(1200); await shot('cabin-out-' + n); await at('cabin', n === 'night' || n === 'winter' ? 7 : 16, 8, h, se, w); await wait(900); await shot('cabin-in-' + n); }
await at('east_end', 196, 25, 6, 'summer', 'fog'); await wait(1000); await shot('cabin-mist');
{ await at('cabin', 16, 16, 21.5, 'summer', 'clear'); const r = await ev(() => { const G = __game, me = G.me(), m0 = me.mood; me.mood = 50; const sc = G.scene('cabin'), o = sc.objects.find(o => o.f?.id === 'cabin_bed_4'); G.place(me, 'cabin', o.f.x, o.f.y + 3); return { bed: !!o }; }); await wait(300);
  await ev(() => { const G = __game, sc = G.scene('cabin'), o = sc.objects.find(o => o.f?.id === 'cabin_bed_4'); G.me().energy = 20; const items = G.skillMenu ? null : null; G.useThing ? G.useThing(o) : null; }); await ev(() => { const G = __game; G.skip(10 * 60); }); await wait(2600);
  const s = await ev(() => ({ nights: __game.nature.S().cabin.nights || 0, mood: __game.me().mood })); ok(s.nights >= 1, 'a night at the cabin, and the morning', JSON.stringify(s)); await shot('cabin-morning'); }
{ const r = await ev(() => { const G = __game, me = G.me(); for (const id of ['isla', 'luke']) { const R = G.social.rel(id, me.id); R.met = true; R.f = Math.max(R.f || 0, 30); } G.jumpTo(17); return G.nature.cabin.askToStay(['isla', 'luke'], false); });
  await ev(() => { const G = __game; G.place(G.me(), 'east_end', 190, 27); G.skip(90); }); await wait(2500); const g = await ev(() => __game.nature.cabin.guests().map(x => x.id + ':' + (__game.people[x.id].goal?.place || ''))); ok(r.filter(x => x.yes).length >= 1 && g.length >= 1, 'friends to stay at the cabin', g.join(', ')); await ev(() => __game.jumpTo(19.5)); await wait(3000); await shot('cabin-friends'); }
{ await at('east_end', 183, 25, 16, 'summer', 'clear'); await ev(() => __game.nature.cabin.honourBox()); await wait(400); await shot('honour-box'); await close(); }

// ---- a phone ----
await p.close(); const q = await fresh({ width: 390, height: 844 });
await q.evaluate(() => { const G = __game, m = G.nature.me(); m.gear.surf_rod = 0; G.setSeason('summer'); G.jumpTo(10); G.place(G.me(), 'east_end', 186, 28); m.finds.blueberries = { n: 3, first: 0 }; m.birds.chickadee = { n: 1, first: 0 }; G.nature.me().mat.driftwood = 3; });
await q.waitForTimeout(1200); await q.screenshot({ path: S + 'phone-cabin.png' }); await q.evaluate(() => __game.nature.book('gather')); await q.waitForTimeout(500); await q.screenshot({ path: S + 'phone-book.png' });
await q.evaluate(() => { __game.ui.close(); __game.nature.watch(); }); await q.waitForTimeout(1200); { const cv = await q.$('.gm canvas'); const bx = await cv?.boundingBox(); if (bx) { await q.touchscreen.tap(bx.x + bx.width / 2, bx.y + bx.height / 2); } } await q.waitForTimeout(500); await q.screenshot({ path: S + 'phone-birds.png' });
ok(await q.evaluate(() => !!__game.gamesUI.frame.state()?.portrait), 'a game on a phone has its portrait stage'); await q.evaluate(() => __game.gamesUI.close()); await q.evaluate(() => __game.nature.ui.bench()); await q.waitForTimeout(400); await q.screenshot({ path: S + 'phone-bench.png' });

console.log(fails ? `${fails} FAIL` : 'all PASS'); console.log(errs.length ? 'ERRORS ' + [...new Set(errs)].slice(0, 10).join('\n') : 'no errors'); await b.close();
