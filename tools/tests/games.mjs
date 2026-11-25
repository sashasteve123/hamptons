// node tools/tests/games.mjs [port] [outDir] : plays every little game (GAMES) twice, well and badly, with simulated input
// (keys, pointer drags and taps through the real event listeners), at the place it belongs and with someone there: a rally
// on the grass court, croquet, dancing in time at Saint, a cocktail at the bar cart, plating from the cook's counter, the
// helm on an ordinary sail; then hosts a dinner party: the table set and the guests seated by dragging their cards to
// chairs (a good pair and a pair of rivals side by side), the evening played out, the verdict. Desktop (1280x800) and a
// phone (390x844) screenshots `g-*.png`. Prints scores and what happened, then "no errors" or the errors.
import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/')('playwright');
const PORT = process.argv[2] || '8765', OUT = process.argv[3] || '/tmp/claude-0/-home-user/6baf35b6-edd4-5081-b216-fd84a6495f4c/scratchpad/play/games', S = OUT + '/g-';
const b = await chromium.launch(); const errs = [], log = (...a) => console.log(...a);
async function fresh(vw = { width: 1280, height: 800 }) { const p = await b.newPage({ viewport: vw, ...(vw.width < 500 ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' '))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(`http://127.0.0.1:${PORT}/dist/hamptons/#debug`); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(3000);
  await p.evaluate(() => { const G = __game; G.endMoment?.(); G.ui.close(); { const f0 = G.calm.free; G.calm.free = k => (k === 'scene' ? false : f0(k)); }
    window.__at = (day, h) => { G.state.time = day * 1440 + Math.round(h * 60); G.skip(0); };
    window.__home = () => { const m = G.me(), id = G.host.homeOf(m)?.main || m.def.home.scene, e = G.entranceTo(id) || [5, 5]; G.place(m, id, e[0], e[1] - 1); return id; };
    window.__key = (code, up) => window.dispatchEvent(new KeyboardEvent(up ? 'keyup' : 'keydown', { code, key: code, bubbles: true, cancelable: true }));
    window.__S = () => G.gamesUI.frame.state();
    // a pointer on the game's canvas at its own coordinates
    window.__ptr = (type, x, y) => { const cv = document.querySelector('.gm .stage canvas'), S = __S(); if (!cv || !S) return; const r = cv.getBoundingClientRect(); cv.dispatchEvent(new PointerEvent(type, { pointerId: 7, clientX: r.left + x / S.W * r.width, clientY: r.top + y / S.H * r.height, bubbles: true, cancelable: true, isPrimary: true })); };
    window.__bring = (id, dx = 1, dy = 0) => { const p = G.people[id], m = G.me(); G.place(p, m.scene, Math.floor(m.x / 16) + dx, Math.floor((m.y - 4) / 16) + dy); p.approach = performance.now() + 60000; G.social.rel(id, m.id).met = 1; G.social.rel(m.id, id).met = 1; return p.short; };
  });
  return p; }
const ev = (p, f, a) => p.evaluate(f, a), shot = (p, n) => p.screenshot({ path: S + n + '.png' }), wait = (p, ms) => p.waitForTimeout(ms);
const endCard = async (p, n) => { for (let i = 0; i < 80; i++) { if (await ev(p, () => !!document.querySelector('.gm .end'))) break; await wait(p, 250); } if (n) await shot(p, n); const r = await ev(p, () => { const e = document.querySelector('.gm .end'); return e ? e.innerText.replace(/\s+/g, ' ').slice(0, 260) : '(no card)'; }); await ev(p, () => __game.gamesUI.close()); return r; };

// a player in the page: plays the open game well or badly, frame by frame, through the real listeners
const players = {
  tennis: good => { const S = __S(); if (!S || S.done) return; const B = S.ball; if (B && B.dir === 1 && !S.swung) { const off = B.t - B.T; if (good ? off > -.02 : Math.random() < .03) { __key('Space'); __key('Space', true); } } },
  dance: good => { const S = __S(); if (!S || S.done) return; const now = performance.now(), M = { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown' };
    if (good) { for (const s of S.steps) if (!s.hit && !s._p && now - s.at > -45 && now - s.at < 60) { s._p = 1; __key(M[s.d]); __key(M[s.d], true); } }
    else if (Math.random() < .03) { const d = ['left', 'right', 'up', 'down'][Math.floor(Math.random() * 4)]; __key(M[d]); __key(M[d], true); } },
  cocktail: good => { const S = __S(); if (!S || S.done) return; if (S._busy) return;
    if (S.phase === 'choose') { __key('ArrowRight'); __key('Space'); __key('Space', true); return; }
    if (S.phase === 'pick') { if (!good && Math.random() < .3) { const b = S.bot.find(x => x.id !== S.recipe.parts[S.i][0]); if (b) __ptr('pointerdown', b.x, b.y - 40), __ptr('pointerup', b.x, b.y - 40); } __key('Space'); return; }
    if (S.phase === 'pour') { const tgt = S.recipe.parts[S.i][1]; if (S.fill >= tgt * (good ? .99 : 1.7)) __key('Space', true); return; }
    if (S.phase === 'shake') { if (Math.random() < (good ? .5 : .2)) { __key('Space'); __key('Space', true); } return; }
    if (S.phase === 'stir') { __key('Space'); return; }
    if (S.phase === 'garnish') { __key('Space', true); __key('Space'); } },
};
async function drive(p, id, good, secs) { await ev(p, ([id, good]) => { window.__playing = true; const loop = () => { if (!window.__playing) return; try { const f = window.__players[id]; f(good); } catch (e) { console.error(e); } requestAnimationFrame(loop); }; requestAnimationFrame(loop); }, [id, good]);
  for (let i = 0; i < secs * 4; i++) { if (await ev(p, () => !__S() || __S().done)) break; await wait(p, 250); }
  await ev(p, () => { window.__playing = false; __key('Space', true); }); }
async function install(p) { await ev(p, src => { window.__players = {}; for (const [k, f] of Object.entries(src)) window.__players[k] = eval('(' + f + ')'); }, Object.fromEntries(Object.entries(players).map(([k, f]) => [k, f.toString()]))); }

// ======================================================================= desktop
{ const p = await fresh(); await install(p);
  // ---- the grass court at Linden Hill, with Harper ----
  log('== tennis');
  await ev(p, () => { __at(31, 15.5); const G = __game; G.place(G.me(), 'east_end', 6, 54); G.me().face = 'up'; __bring('harper', 2, 0); });
  const items = await ev(p, () => { const G = __game, o = G.outdoor.objects.find(o => o.t === 'tennis_court'); return G.skillMenu({ ...o, obj: o }, []).map(x => x.t); }); log('  the court offers:', items.join(' | '));
  for (const good of [true, false]) {
    await ev(p, () => { const G = __game, o = G.outdoor.objects.find(o => o.t === 'tennis_court'); __bring('harper', 2, 0); G.skillMenu({ ...o, obj: o }, []).find(x => /^Rally with/.test(x.t)).f(); });
    await wait(p, 2600); if (good) await shot(p, 'tennis-play'); await drive(p, 'tennis', good, 40);
    const S = await ev(p, () => { const S = __S(); return S && { n: S.n, sum: +S.sum.toFixed(2), winners: S.winners, best: S.best }; }); log(`  ${good ? 'good' : 'bad '} play:`, JSON.stringify(S), '→', await endCard(p, good ? 'tennis-end' : 'tennis-end-bad'));
  }
  log('  harper toward you:', await ev(p, () => Math.round(__game.social.rel('harper', 'alix').f)), ' tennis:', await ev(p, () => __game.skills.level(__game.me(), 'tennis')));

  // ---- the croquet lawn, with Celeste ----
  log('== croquet');
  await ev(p, () => { const G = __game; G.place(G.me(), 'east_end', 9, 57); __bring('celeste', 2, 0); });
  log('  a hoop offers:', await ev(p, () => { const G = __game, o = G.outdoor.objects.find(o => o.t === 'croquet' && o.p.name); return o ? G.skillMenu({ ...o, obj: o }, []).map(x => x.t).join(' | ') : 'NO NAMED HOOP'; }));
  for (const good of [true, false]) {
    await ev(p, () => { const G = __game, o = G.outdoor.objects.find(o => o.t === 'croquet' && o.p.name); __bring('celeste', 2, 0); G.skillMenu({ ...o, obj: o }, []).find(x => /croquet/i.test(x.t)).f(); }); await wait(p, 1200);
    for (let k = 0; k < 90; k++) { const st = await ev(p, () => { const S = __S(); return S && !S.done ? { turn: S.turn } : null; }); if (!st) break; if (st.turn !== 'me') { await wait(p, 400); continue; }
      // aim: good, at a point a little beyond the next hoop, along its line; bad, roughly anywhere
      await ev(p, good => { const S = __S(), m = S.me, h = S.hoops[m.next] || S.peg, tx = h.a != null ? h.x + Math.cos(h.a) * 34 : h.x, ty = h.a != null ? h.y + Math.sin(h.a) * 34 : h.y;
        const fx = h.a != null ? Math.cos(h.a) : 0, fy = h.a != null ? Math.sin(h.a) : 0, along = (m.x - h.x) * fx + (m.y - h.y) * fy, lat = (m.x - h.x) * -fy + (m.y - h.y) * fx, side = h.a != null && (Math.abs(lat) > 13 || along > -12) ? 1 : 0; // not lined up: to the front of the hoop first
        const ax = side ? h.x - fx * 50 : tx, ay = side ? h.y - fy * 50 : ty;
        let a = Math.atan2(ay - m.y, ax - m.x), d = Math.hypot(ax - m.x, ay - m.y); if (!good) { a += (Math.random() - .5) * 1.6; d *= .4 + Math.random(); }
        const pw = Math.min(1, Math.max(.075, (d * 1.9 * .95 - 40) / (S.W < 600 ? 600 : 720))), L = Math.max(14, pw * (S.W < 600 ? 150 : 190));
        __ptr('pointerdown', m.x, m.y); __ptr('pointermove', m.x - Math.cos(a) * L, m.y - Math.sin(a) * L); __ptr('pointerup', m.x - Math.cos(a) * L, m.y - Math.sin(a) * L); }, good);
      if (good && !globalThis.__cqShot) { globalThis.__cqShot = 1; await wait(p, 450); await shot(p, 'croquet-play'); } await wait(p, 900); }
    const S = await ev(p, () => { const S = __S(); return S && { next: S.me.next, strokes: S.strokes, roquets: S.roquets, pegged: S.pegged }; }); if (await ev(p, () => !!__S() && !__S().done)) await ev(p, () => __S().end());
    log(`  ${good ? 'good' : 'bad '} play:`, JSON.stringify(S), '→', await endCard(p, good ? 'croquet-end' : null)); }

  // ---- dancing at Saint, late, to the music ----
  log('== dance');
  await ev(p, () => { __at(31, 23.25); const G = __game, sc = G.scene('saint'), s = Object.values(sc.spots).find(s => Array.isArray(s) && s[2] === 'dance') || [10, 8]; G.place(G.me(), 'saint', s[0], s[1]); __bring('max', 1, 0); });
  await wait(p, 1500); log('  dance here:', await ev(p, () => !!__game.danceHere()), ' the music:', await ev(p, () => __game.sound?.style?.() || '(sound off)'));
  await ev(p, () => __game.act()); await wait(p, 500); log('  E offers:', await ev(p, () => [...document.querySelectorAll('.ui .box button')].filter(x => x.offsetParent).map(x => x.textContent.trim()).join(' | ')));
  for (const good of [true, false]) { await ev(p, () => __game.games.dance(__game.people.max)); await wait(p, 300); await drive(p, 'dance', good, 8); if (good) await shot(p, 'dance-play'); await drive(p, 'dance', good, 30);
    const S = await ev(p, () => { const S = __S(); return S && { n: S.n, sum: +S.sum.toFixed(2), best: S.best, live: S.live }; }); log(`  ${good ? 'good' : 'bad '} play:`, JSON.stringify(S), '→', await endCard(p, good ? 'dance-end' : null)); }

  // ---- a cocktail at the bar cart at home, for Coco ----
  log('== cocktail');
  await ev(p, () => { __at(32, 18.5); __home(); });
  await wait(p, 1500);
  await ev(p, () => { const G = __game, sc = G.scene(G.me().scene), o = sc.objects.find(o => o.kind === 'furniture' && o.use === 'drink'); if (o) G.place(G.me(), sc.id, o.f.x, o.f.y + (o.f.d || 1)); __bring('coco', 1, 0); window.__cart = o ? o.t : null; });
  log('  bar cart:', await ev(p, () => window.__cart), ' offers:', await ev(p, () => { const G = __game, sc = G.scene(G.me().scene), o = sc.objects.find(o => o.kind === 'furniture' && o.use === 'drink'); return o ? G.skillMenu({ ...o, obj: o }, []).map(x => x.t).join(' | ') : '-'; }));
  for (const good of [true, false]) { await ev(p, () => __game.games.cocktail({ partner: __game.people.coco })); await wait(p, 600); if (good) await shot(p, 'cocktail-choose'); await drive(p, 'cocktail', good, 5); if (good) await shot(p, 'cocktail-play'); await drive(p, 'cocktail', good, 60);
    const S = await ev(p, () => { const S = __S(); return S && { r: S.recipe?.id, pours: S.pours.map(x => +x.toFixed(2)), wrong: S.wrong, phase: S.phase }; }); log(`  ${good ? 'good' : 'bad '} play:`, JSON.stringify(S), '→', await endCard(p, good ? 'cocktail-end' : null)); }
  log('  you had:', await ev(p, () => Math.round(__game.me().drunk)), 'drunk;', 'coco', await ev(p, () => Math.round(__game.people.coco.drunk || 0)));

  // ---- plating, from the cook's counter ----
  log('== plate');
  await ev(p, () => { const G = __game; G.cook(); }); await wait(p, 800); log('  the cook offers plating:', await ev(p, () => !!document.querySelector('.cook [data-plate]')));
  await ev(p, () => document.querySelector('.cook .x')?.click());
  for (const good of [true, false]) {
    await ev(p, () => __game.games.plate({ name: 'Seared scallops', draw: (g, x, y, s) => { for (let k = 0; k < 5; k++) { g.fillStyle = '#f2e0c0'; g.beginPath(); g.ellipse(x + Math.cos(k * 1.256) * 26 * s, y + Math.sin(k * 1.256) * 20 * s, 14 * s, 11 * s, 0, 0, 7); g.fill(); g.fillStyle = '#c8904a'; g.beginPath(); g.ellipse(x + Math.cos(k * 1.256) * 26 * s, y + Math.sin(k * 1.256) * 20 * s - 2 * s, 10 * s, 6 * s, 0, 0, 7); g.fill(); } }, done: q => { window.__plated = q; } })); await wait(p, 500);
    await ev(p, good => { const S = __S(); if (good) { __ptr('pointerdown', S.food.x, S.food.y); __ptr('pointermove', (S.food.x + S.cx) / 2, (S.food.y + S.cy) / 2); __ptr('pointermove', S.cx + 3, S.cy - 2); __ptr('pointerup', S.cx + 3, S.cy - 2); } __key('Space'); __key('Space', true); }, good);
    await ev(p, good => { const S = __S(); const pts = good ? Array.from({ length: 14 }, (_, i) => [S.cx - S.R * .55 + i * S.R * .07, S.cy + S.R * .45 - Math.sin(i / 13 * Math.PI) * S.R * .18]) : [[S.cx, S.cy], [S.cx + 4, S.cy + 2], [S.cx + 9, S.cy], [S.cx + 12, S.cy + 3]];
      __ptr('pointerdown', ...pts[0]); for (const q of pts.slice(1)) __ptr('pointermove', ...q); __ptr('pointerup', ...pts[pts.length - 1]); __key('Space'); __key('Space', true); }, good);
    await ev(p, good => { const S = __S(), n = good ? 3 : 8; for (let k = 0; k < n; k++) { const a = k * 2.1 + .4, r = good ? S.R * .38 : S.R * .9, x = S.cx + Math.cos(a) * r, y = S.cy + Math.sin(a) * r * .9; __ptr('pointerdown', x, y); __ptr('pointerup', x, y); } __key('Space'); __key('Space', true); }, good);
    if (good) { await wait(p, 300); await shot(p, 'plate-play'); await ev(p, () => { const S = __S(); for (const d of S.drips) { const x = S.cx + Math.cos(d.a) * S.R * .9, y = S.cy + Math.sin(d.a) * S.R * .9 * .92; __ptr('pointerdown', x, y); __ptr('pointermove', x + 2, y + 2); __ptr('pointerup', x + 2, y + 2); } }); }
    await ev(p, () => { __key('Space'); __key('Space', true); });
    log(`  ${good ? 'good' : 'bad '} plate →`, await endCard(p, good ? 'plate-end' : null), ' boost', await ev(p, () => window.__plated)); }

  // ---- the helm: an ordinary sail with Theo, trimming by hand ----
  log('== helm');
  await ev(p, () => { __at(33, 14); const G = __game; G.games.helm; __bring('theo', 1, 0); G.feel.sail({ with: [G.people.theo], force: true }); }); await wait(p, 2500);
  // good: the sheet trimmed by hand to the telltales, Q and Z; a steady course on a reach, one turn through the wind halfway
  await ev(p, () => { const H = __game.games.helm; H.nudge(0); window.__trimLoop = setInterval(() => { const st = H.state(); if (!st) return; if (Math.abs(st.trim - st.ideal) > .04) __key(st.trim < st.ideal ? 'KeyZ' : 'KeyQ'); }, 100); });
  // a reach, whichever side has open water; halfway, an arrow toward the other reach: a tack through the wind
  const reach = await ev(p, () => { const G = __game, B = G.feel.sailing(), sc = G.outdoor, wf = B.windTo - Math.PI; let best = null; // open water a good way off, not up into the wind
    for (let y = 8; y < sc.h; y += 2) for (let x = 0; x < sc.w; x += 2) { const px = (x + .5) * 16, py = (y + .5) * 16, d = Math.hypot(px - B.x, py - B.y); if (d > 2400) continue; const dep = G.feel.depthAt(sc, px, py); if (dep < 5) continue; const off = Math.abs(Math.atan2(Math.sin(Math.atan2(py - B.y, px - B.x) - wf), Math.cos(Math.atan2(py - B.y, px - B.x) - wf))); if (off < 1.2) continue; const sc2 = dep - d / 300; if (!best || sc2 > best.s) best = { s: sc2, x: px, y: py }; }
    if (best) { B.x = best.x; B.y = best.y; B.h = wf + 1.75; B.v = 40; } /* out in the bay already (the harbour is a squeeze) */ window.__tackTo = wf + (Math.sin((B.h - wf)) > 0 ? -1.2 : 1.2); return best && { x: best.x | 0, y: best.y | 0 }; }); log('  to open water:', JSON.stringify(reach));
  const arrowTo = a => { const c = Math.cos(a), s = Math.sin(a); return Math.abs(c) > Math.abs(s) ? (c > 0 ? 'ArrowRight' : 'ArrowLeft') : (s > 0 ? 'ArrowDown' : 'ArrowUp'); };
  for (let k = 0; k < 16; k++) { if (k === 6) { await ev(p, () => { const B = __game.feel.sailing(); B.tapAim = [B.x + Math.cos(window.__tackTo) * 900, B.y + Math.sin(window.__tackTo) * 900]; }); log('  tack: a tap toward the other side of the wind'); } if (k === 8) await ev(p, () => { for (const c of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']) window.dispatchEvent(new KeyboardEvent('keyup', { code: c })); }); await wait(p, 2600); if (k === 5) await shot(p, 'helm'); }
  await ev(p, () => { window.dispatchEvent(new KeyboardEvent('keyup', { code: 'ArrowLeft' })); window.dispatchEvent(new KeyboardEvent('keyup', { code: 'ArrowRight' })); });
  log('  helm:', await ev(p, () => { const H = __game.games.debug.helm(); return H && JSON.stringify({ manual: Math.round(H.manual), good: Math.round(H.good), tacks: H.tacks, goodTacks: H.goodTacks, k: +(H.k || 0).toFixed(2), shift: +__game.games.windShift().toFixed(1) }); }));
  await ev(p, () => { clearInterval(window.__trimLoop); __game.feel._end = 1; const B = __game.feel.sailing(); }); // home: the boat's own menu, "skip ahead"
  await ev(p, () => { const G = __game; G.act(); }); await wait(p, 400); await ev(p, () => { const bs = [...document.querySelectorAll('.ui .box button')].filter(x => /skip ahead/.test(x.textContent)); bs[0]?.click(); }); await wait(p, 4500);
  log('  after the sail →', await endCard(p, 'helm-end'));

  // ======================================================================= a dinner party: the table, the seating, the evening
  log('== hosting');
  await ev(p, () => { __at(34, 15); __home(); }); await wait(p, 1500);
  const setup = await ev(p, () => { const G = __game, m = G.me(), ids = ['celeste', 'theo', 'isla', 'jules', 'harper', 'luke']; for (const id of ids) { G.social.rel(id, m.id).met = 1; G.social.rel(m.id, id).met = 1; G.social.bump(id, m.id, 20); }
    // a pair of rivals and a pair of friends, so the plan has something to say
    for (const [a, b2] of [['isla', 'jules'], ['jules', 'isla']]) { G.social.rel(a, b2).f = -45; } for (const [a, b2] of [['celeste', 'harper'], ['harper', 'celeste']]) G.social.rel(a, b2).f = Math.max(60, G.social.rel(a, b2).f);
    G.state.cheats.money = false; m.money = Math.max(m.money, 5000);
    const ev0 = G.host.plan({ kind: 'dinner', at: G.state.time + 150, guests: ids, food: 'caterers', drinks: 'champagne', music: 'jazz', decor: [] }); if (!ev0) return 'no plan';
    for (const g of ev0.guests) { g.yes = true; g.comes = true; g.replyAt = G.state.time; g.arriveAt = ev0.at + 2; } window.__ev = ev0; return { at: ev0.at, kind: ev0.kind, chairs: G.games.chairs(ev0).seats.length, scene: ev0.scene }; });
  log('  party:', JSON.stringify(setup));
  await ev(p, () => __game.gamesUI.table(window.__ev)); await wait(p, 600);
  const clickChip = (t) => ev(p, t => { const b = [...document.querySelectorAll('.tbl .chip')].find(x => x.textContent.startsWith(t)); b?.click(); return !!b; }, t);
  log('  chose:', await clickChip('White linen'), await clickChip('Gilt'), await clickChip('Tall tapers'), await clickChip('Pink peonies') || await clickChip('White garden'), await clickChip('Jazz'));
  // drag name cards to chairs with the mouse, as a person would
  const dragTo = async (id, chair) => { const r = await ev(p, ([id, chair]) => { const nm = document.querySelector(`.tbl .nm[data-id="${id}"]`), cv = document.querySelector('.tbl canvas'); if (!nm || !cv) return null; const a = nm.getBoundingClientRect(), c = cv.getBoundingClientRect(); return { ax: a.left + a.width / 2, ay: a.top + a.height / 2, c: [c.left, c.top, c.width, c.height] }; }, [id, chair]); if (!r) return false;
    const pos = await ev(p, ([chair]) => window.__chairPos?.(chair), [chair]); if (!pos) return false;
    await ev(p, id => document.querySelector(`.tbl .nm[data-id="${id}"]`)?.scrollIntoView({ block: 'nearest' }), id); const r2 = await ev(p, id => { const a = document.querySelector(`.tbl .nm[data-id="${id}"]`).getBoundingClientRect(); return [a.left + a.width / 2, a.top + a.height / 2]; }, id); r.ax = r2[0]; r.ay = r2[1]; const pos2 = await ev(p, ([chair]) => window.__chairPos?.(chair), [chair]); pos[0] = pos2[0]; pos[1] = pos2[1];
    await p.mouse.move(r.ax, r.ay); await p.mouse.down(); await p.mouse.move(r.ax + 20, r.ay - 20, { steps: 4 }); await p.mouse.move(pos[0], pos[1], { steps: 10 }); await p.mouse.up(); return true; };
  await ev(p, () => { const ev0 = window.__ev, { seats } = __game.games.chairs(ev0); window.__chairPos = i => { const cv = document.querySelector('.tbl canvas'), r = cv.getBoundingClientRect(), P = innerWidth < innerHeight * .85, W = P ? 400 : 760, H = P ? 440 : 380;
    // the same fit as table.js: the chairs' tiles to the canvas
    const T = __game.games.chairs(ev0).tables, xs = seats.map(s => s[0]).concat(...T.map(t => [t.x, t.x + (t.w || 1) - 1])), ys = seats.map(s => s[1]).concat(...T.map(t => [t.y, t.y + (t.d || 1) - 1])), x0 = Math.min(...xs) - .6, x1 = Math.max(...xs) + 1.6, y0 = Math.min(...ys) - .6, y1 = Math.max(...ys) + 1.6, sc = Math.min((W - 60) / (x1 - x0), (H - 70) / (y1 - y0), 120);
    const ox = (W - (x1 - x0) * sc) / 2 - x0 * sc, oy = (H - (y1 - y0) * sc) / 2 - y0 * sc + 6, [x, y, f, far] = seats[i], push = sc * .16, cx = ox + (x + .5) * sc + (f === 'left' ? push : f === 'right' ? -push : 0), cy = oy + (y + .5) * sc + (far ? -push : (f === 'down' || f === 'up') && !far ? push : 0);
    return [r.left + cx / W * r.width, r.top + cy / H * r.height]; }; });
  const nb = await ev(p, () => __game.games.neighbours(__game.games.chairs(window.__ev).seats).filter(x => x[2] === 1).map(x => [x[0], x[1]]));
  log('  side-by-side chairs:', JSON.stringify(nb.slice(0, 4)));
  const used = new Set(), plan = []; const put = (id, c) => { plan.push([id, c]); used.add(c); };
  if (nb[0]) { put('celeste', nb[0][0]); put('harper', nb[0][1]); } const nb2 = nb.find(([a, c]) => !used.has(a) && !used.has(c)); if (nb2) { put('isla', nb2[0]); put('jules', nb2[1]); }
  const nchairs = await ev(p, () => __game.games.chairs(window.__ev).seats.length); let free = [...Array(nchairs).keys()].filter(i => !used.has(i)); for (const id of ['theo', 'luke']) if (free.length) put(id, free.shift());
  for (const [id, c] of plan) log('  drag', id, '→ chair', c, await dragTo(id, c));
  await wait(p, 400); await shot(p, 'table-plan');
  log('  the plan:', await ev(p, () => JSON.stringify(window.__ev.table.seats)), ' known:', await ev(p, () => document.querySelector('.tbl .known')?.innerText));
  await ev(p, () => [...document.querySelectorAll('.tbl .btn')].find(x => /That's the table/.test(x.textContent))?.click());
  log('  table:', await ev(p, () => JSON.stringify({ cloth: window.__ev.table.cloth, china: window.__ev.table.china, candles: window.__ev.table.candles, flowers: window.__ev.table.flowers, music: window.__ev.music, decor: window.__ev.decor, money: Math.round(__game.me().money) })));
  // the evening: the guests come, sit down to dinner where you put them, and the table plays out
  await ev(p, () => { const G = __game; G.state.time = window.__ev.at + 3; G.skip(0); }); await wait(p, 2500);
  await ev(p, () => { const G = __game; G.state.time = window.__ev.at + 46; G.skip(0); for (const g of window.__ev.guests) { const q = G.people[g.id]; if (q) { q.goalKey = null; G.life?.decide?.(q, true); } } }); await wait(p, 2000);
  await ev(p, () => { const G = __game, ev0 = window.__ev; for (const g of ev0.guests) { const q = G.people[g.id]; if (q?.goal?.place === 'host') { G.place(q, q.goal.scene, q.goal.x, q.goal.y); q.pose = q.goal.pose; q.face = q.goal.face || q.face; } } const t = G.scene(ev0.scene)?.objects.find(o => o.t === 'dining_table'); if (t) G.place(G.me(), ev0.scene, t.f.x + (t.f.w || 1) + 1, t.f.y + 1); });
  log('  seated as planned:', await ev(p, () => { const G = __game, ev0 = window.__ev, n = G.games.chairs(ev0).seats.length; return ev0.guests.map(g => `${g.id}:${G.games.seatOf(ev0, g.id, n)}${G.people[g.id].pose === 'sit' ? '' : '(' + G.people[g.id].pose + ')'}`).join(' '); }));
  for (let k = 0; k < 14; k++) { await wait(p, 2000); if (k === 3) await shot(p, 'dinner'); if (k === 8) await shot(p, 'dinner2'); }
  log('  at the table:', await ev(p, () => JSON.stringify(window.__ev.table.res)), ' scenes:', await ev(p, () => JSON.stringify(window.__ev.scenes)), ' bonus', await ev(p, () => __game.games.hostBonus(window.__ev).toFixed(3)));
  await ev(p, () => { for (const b of document.querySelectorAll('.ui .box button')) if (/Look away|Keep out|Stay out/.test(b.textContent)) { b.click(); break; } __game.ui.close(); });
  await ev(p, () => { window.__ev.endNow = __game.state.time; }); for (let k = 0; k < 10; k++) { await wait(p, 600); if (await ev(p, () => /After the party/.test(document.querySelector('.ui .panel')?.innerText || ''))) break; }
  await wait(p, 2600); await shot(p, 'verdict'); log('  verdict:', await ev(p, () => (document.querySelector('.ui .panel')?.innerText || '(none)').replace(/\s+/g, ' ').slice(0, 520)));
  await p.close(); }

// ======================================================================= a phone
{ const p = await fresh({ width: 390, height: 844 }); await install(p);
  log('== phone');
  await ev(p, () => { __at(31, 15.5); const G = __game; G.place(G.me(), 'east_end', 6, 54); __bring('harper', 2, 0); G.games.play('tennis', { partner: G.people.harper }); }); await wait(p, 1800); await shot(p, 'm-tennis');
  await drive(p, 'tennis', true, 40); log('  tennis →', await endCard(p, 'm-tennis-end'));
  await ev(p, () => { const G = __game; G.place(G.me(), 'east_end', 9, 57); __bring('celeste', 2, 0); G.games.play('croquet', { partner: G.people.celeste }); }); await wait(p, 1200); await shot(p, 'm-croquet'); await ev(p, () => __S().end()); log('  croquet →', await endCard(p, null));
  await ev(p, () => { __at(31, 23.25); const G = __game; const sc = G.scene('saint'), s = Object.values(sc.spots).find(s => Array.isArray(s) && s[2] === 'dance') || [10, 8]; G.place(G.me(), 'saint', s[0], s[1]); __bring('max', 1, 0); G.games.dance(G.people.max); }); await wait(p, 300);
  await drive(p, 'dance', true, 6); await shot(p, 'm-dance'); await drive(p, 'dance', true, 30); log('  dance →', await endCard(p, null));
  await ev(p, () => __game.games.cocktail({ partner: null })); await wait(p, 500); await shot(p, 'm-cocktail-choose'); await drive(p, 'cocktail', true, 4); await shot(p, 'm-cocktail'); await drive(p, 'cocktail', true, 60); log('  cocktail →', await endCard(p, 'm-cocktail-end'));
  await ev(p, () => __game.games.plate({ name: 'A lobster roll', draw: (g, x, y, s) => { g.fillStyle = '#e8b070'; g.beginPath(); g.ellipse(x, y, 50 * s, 22 * s, 0, 0, 7); g.fill(); g.fillStyle = '#f06a4a'; g.beginPath(); g.ellipse(x, y - 4 * s, 40 * s, 12 * s, 0, 0, 7); g.fill(); }, done: () => {} })); await wait(p, 600); await shot(p, 'm-plate'); await ev(p, () => __S().end()); await endCard(p, null);
  await ev(p, () => { __at(33, 14); const G = __game; G.feel.sail({ force: true }); }); await wait(p, 2500); await ev(p, () => __game.games.helm.nudge(.2)); await wait(p, 1200); await shot(p, 'm-helm');
  await ev(p, () => { __at(34, 15); const G = __game; G.feel.sailing() && G.act(); }); await wait(p, 300); await ev(p, () => { const bs = [...document.querySelectorAll('.ui .box button')].filter(x => /skip ahead/.test(x.textContent)); bs[0]?.click(); }); await wait(p, 3500); await endCard(p, null);
  await ev(p, () => { __home(); }); await wait(p, 1200);
  await ev(p, () => { const G = __game, m = G.me(), ids = ['celeste', 'theo', 'isla', 'jules']; for (const id of ids) { G.social.rel(id, m.id).met = 1; G.social.rel(m.id, id).met = 1; } const ev0 = G.host.plan({ kind: 'dinner', at: G.state.time + 200, guests: ids, food: 'caterers', drinks: 'cart', music: 'jazz', decor: [] }); for (const g of ev0.guests) { g.yes = true; g.comes = true; g.replyAt = G.state.time; } G.gamesUI.table(ev0); [...document.querySelectorAll('.tbl .btn')].find(x => /Seat them/.test(x.textContent))?.click(); });
  await wait(p, 700); await shot(p, 'm-table');
  await p.close(); }

await b.close();
log(errs.length ? 'ERRORS:\n' + [...new Set(errs)].slice(0, 20).join('\n') : 'no errors');
