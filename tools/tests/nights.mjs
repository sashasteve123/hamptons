// PORT=8765 OUT=dir node tools/tests/nights.mjs [polo|regatta|auction|white|fourth|friends] : every big summer night at its hour (dressed for it), the things to do there, and a friendship
// from acquaintance to best friend with the shared activities. Screenshots (1280x800) into ./shots/n-*.png. Prints what
// happened and "no errors" or the errors.
import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/')('playwright');
const S = (process.env.OUT || '/tmp/claude-0/-home-user/6baf35b6-edd4-5081-b216-fd84a6495f4c/scratchpad/nights/shots') + '/n-', only = process.argv[2];
const b = await chromium.launch(); const errs = [], log = (...a) => console.log(...a);
async function fresh() { const p = await b.newPage({ viewport: { width: 1280, height: 800 } }); p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' '))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(`http://127.0.0.1:${process.env.PORT || 8765}/dist/hamptons/#debug`); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(3000);
  await p.evaluate(() => { const G = __game; G.endMoment?.(); G.ui.close(); { const f0 = G.calm.free; G.calm.free = k => (k === 'scene' ? false : f0(k)); } // no scenes between other people in the photographs
    window.__click = t => { const bs = [...document.querySelectorAll('.ui button')].filter(x => x.offsetParent && x.textContent.trim().startsWith(t)); if (bs[0]) { bs[0].click(); return true; } const m = document.querySelector('.ui .more'); if (m && m.offsetParent) { m.click(); return 'more'; } return false; };
    window.__btns = () => [...document.querySelectorAll('.ui .box button, .ui .panel button')].filter(x => x.offsetParent).map(x => x.textContent.trim()).filter(t => t.length > 2).slice(0, 14);
    window.__inner = []; G.on('innerShow', t => { if (t) window.__inner.push(`${G.clock.clockStr()}: ${t}`); }, { priority: -100 });
    // to a day of the season and an hour, everyone settled where the hours took them
    window.__at = (day, h) => { G.state.time = day * 1440 + Math.round(h * 60); G.skip(0); };
    window.__dress = want => { const me = G.me(), w = G.wardrobe(me); const lum = c => { const n = parseInt(String(c).slice(1), 16); return ((n >> 16 & 255) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11) / 255; };
      const o = want === 'white' ? [...w].sort((a, b) => ((b.for || []).includes('night') ? 1 : 0) - ((a.for || []).includes('night') ? 1 : 0)).find(o => (o.layers || []).filter(l => l.c && !['shoes', 'face', 'neck', 'earrings'].includes(l.k)).every(l => lum(l.c) > .78) && !(o.for || []).includes('swim')) : w.find(o => (o.for || []).includes(want)); if (o) { me.outfit = o.id; me.dressedByPlayer = true; G.pcacheClear?.(); } return o?.name; }; });
  return p; }
const click = async (p, t, n = 4) => { for (let i = 0; i < n; i++) { const r = await p.evaluate(t => window.__click(t), t); if (r === true) return true; await p.waitForTimeout(r === 'more' ? 300 : 500); } return false; };
const ev = (p, f, a) => p.evaluate(f, a), shot = (p, n) => p.screenshot({ path: S + n + '.png' });
const inner = async p => { const L = await ev(p, () => window.__inner.splice(0)); for (const l of L) log('   ·', l); };

// ---- the polo, Thursday afternoon ----
async function polo() { const p = await fresh(); log('== POLO (Thursday 2:54 pm, the Ashby field)');
  await ev(p, () => { const G = __game; window.__at(31, 14.9); __dress('day'); G.place(G.me(), 'east_end', 59, 66); G.me().face = 'up'; G.social.bump('charlie', 'alix', 10); });
  await p.waitForTimeout(3500); log('  live:', await ev(p, () => __game.nights.live()?.id), ' riders:', await ev(p, () => __game.nights.debug.polo()?.riders.length), ' guests here:', await ev(p, () => __game.peopleHere().filter(q => q.goalKey?.startsWith('night:polo')).map(q => q.short).join(', ')));
  await shot(p, 'polo-arrive');
  await ev(p, () => __game.nights.act.hat(__game.nights.live())); await p.waitForTimeout(400); log('  hats:', (await ev(p, () => __btns())).join(' | ')); await click(p, 'A wide'); await p.waitForTimeout(800);
  log('  hat on:', await ev(p, () => JSON.stringify(__game.state.nights.hat.alix)), ' money', await ev(p, () => __game.me().money));
  await ev(p, () => __game.nights.act.watch(__game.nights.live())); await p.waitForTimeout(2600); await shot(p, 'polo-chukka'); await inner(p);
  await ev(p, () => { __game.endMoment(); __game.nights.act.stand(__game.nights.live()); }); await p.waitForTimeout(400); log('  stand with:', (await ev(p, () => __btns())).slice(0, 4).join(' | ')); await click(p, 'Celeste Arden') || await click(p, 'Charlie'); await p.waitForTimeout(3000); await inner(p);
  // half-time: tread in the divots
  await ev(p, () => { window.__at(31, 15.68); }); await p.waitForTimeout(1500); await ev(p, () => __game.nights.act.stomp(__game.nights.live())); await p.waitForTimeout(1800);
  const dv = await ev(p, () => __game.nights.debug.divots()?.list.map(d => [d.x, d.y]) || []); log('  divots:', dv.length);
  for (const [x, y] of dv.slice(0, 6)) { await ev(p, ([x, y]) => { const m = __game.me(); m.x = x; m.y = y; }, [x, y]); await p.waitForTimeout(450); }
  log('  stomped:', await ev(p, () => __game.nights.debug.state()?.stomped)); await shot(p, 'polo-divots'); await inner(p);
  // the hat contest at the tent
  await ev(p, () => { window.__at(31, 17.0); const G = __game; G.place(G.me(), 'east_end', 56, 68); }); await p.waitForTimeout(1500); await ev(p, () => __game.nights.act.contest(__game.nights.live())); await p.waitForTimeout(6500);
  log('  contest:', await ev(p, () => __game.nights.debug.state()?.contestWon)); await inner(p); await shot(p, 'polo-contest'); await p.close(); }

// ---- the regatta, Wednesday: crew for Theo; then (a fresh day) watch from the wharf and the party on the docks ----
async function regatta() { let p = await fresh(); log('== REGATTA: crewing (Wednesday 3:45 pm, the marina)');
  await ev(p, () => { const G = __game; window.__at(30, 15.75); __dress('day'); G.place(G.me(), 'east_end', 58, 3); G.social.bump('theo', 'alix', 10); });
  await p.waitForTimeout(3000); log('  theo at:', await ev(p, () => { const t = __game.people.theo; return t.scene + ' ' + Math.round(t.x / 16) + ',' + Math.round(t.y / 16) + ' ' + t.goalKey; }));
  await ev(p, () => __game.nights.menu()); await p.waitForTimeout(400); log('  menu:', (await ev(p, () => __btns())).join(' | ')); await click(p, 'Crew for Theo'); await p.waitForTimeout(600); await click(p, 'Aboard'); await p.waitForTimeout(4500);
  log('  sailing:', await ev(p, () => !!__game.feel.sailing?.()), ' clock', await ev(p, () => __game.clock.clockStr())); await p.waitForTimeout(9000); await shot(p, 'regatta-crew'); await p.close();
  p = await fresh(); log('== REGATTA: watching from the wharf (Wednesday 4 pm)');
  await ev(p, () => { const G = __game; window.__at(30, 16.0); __dress('day'); G.place(G.me(), 'east_end', 55, 2); });
  await p.waitForTimeout(2000); await ev(p, () => __game.nights.act.watch(__game.nights.live())); await p.waitForTimeout(1500); log('  pick:', (await ev(p, () => __btns())).slice(0, 5).join(' | ')); await click(p, 'Wind Song'); await p.waitForTimeout(800);
  await ev(p, () => window.__at(30, 16.3)); await p.waitForTimeout(2500); log('  boats:', await ev(p, () => (__game.nights.debug.boats() || []).map(b => b.name + '@' + Math.round(b.x / 16) + ',' + Math.round(b.y / 16)).join(' '))); await ev(p, () => __game.endMoment()); await p.waitForTimeout(400);
  await ev(p, () => { const G = __game; G.place(G.me(), 'east_end', 64, 3); G.me().face = 'right'; window.__at(30, 16.27); }); await p.waitForTimeout(2500); await shot(p, 'regatta-race'); await ev(p, () => { const G = __game; G.place(G.me(), 'east_end', 55, 2); });
  await ev(p, () => window.__at(30, 17.48)); await p.waitForTimeout(6000); await inner(p); log('  results:', await ev(p, () => __game.nights.results(__game.nights.live()).map(b => b.name).join(', ')));
  // after dark: lanterns, champagne in a paper cup, the end of the pier with someone
  await ev(p, () => { const G = __game; window.__at(30, 21.2); __dress('night'); G.place(G.me(), 'east_end', 58, 3); }); await p.waitForTimeout(3000); await shot(p, 'regatta-docks');
  await ev(p, () => __game.nights.act.drink(__game.nights.live())); await p.waitForTimeout(600); await ev(p, () => __game.nights.act.pier(__game.nights.live())); await p.waitForTimeout(400); log('  pier:', (await ev(p, () => __btns())).slice(0, 4).join(' | '));
  await click(p, 'With'); await p.waitForTimeout(2500); await shot(p, 'regatta-pier'); await inner(p); await p.close(); }

// ---- the Benefit, Tuesday night: black tie, a paddle, the bidding ----
async function auction() { const p = await fresh(); log('== THE BENEFIT (Tuesday 7:40 pm, the Village Theatre)');
  await ev(p, () => { const G = __game; window.__at(29, 19.65); __dress('formal'); }).catch(() => {});
  await p.waitForTimeout(1500); await ev(p, () => { const G = __game; window.__dress('formal'); G.place(G.me(), 'village_theatre', 8, 9); G.state.cheats.money = false; G.me().money = 25000; }); await p.waitForTimeout(3000);
  log('  here:', await ev(p, () => __game.peopleHere().filter(q => !q.extra && q.goalKey?.startsWith('night:auction')).map(q => q.short).join(', '))); await inner(p); await shot(p, 'auction-lobby');
  await ev(p, () => __game.nights.act.paddle(__game.nights.live())); await ev(p, () => window.__at(29, 20.42)); await p.waitForTimeout(2500);
  await ev(p, () => __game.nights.act.seat(__game.nights.live())); await p.waitForTimeout(2200); await shot(p, 'auction-pews');
  await ev(p, () => { __game.state.time = 29 * 1440 + 20.5 * 60; }); // the first lot comes up
  for (let i = 0; i < 40; i++) { await p.waitForTimeout(700); const bs = await ev(p, () => __btns()); if (i === 4) await shot(p, 'auction-lot'); const raise = bs.find(t => t.startsWith('Raise your paddle')); if (raise) await click(p, 'Raise your paddle'); const st = await ev(p, () => JSON.stringify(__game.nights.debug.state()?.lots || {})); if (st.includes('painting')) break; }
  await p.waitForTimeout(2000); log('  lots:', await ev(p, () => JSON.stringify(__game.nights.debug.state()?.lots))); log('  money:', await ev(p, () => __game.me().money), ' stash:', await ev(p, () => JSON.stringify(Object.values(__game.state.stash || {}).flat().map(x => x.name))));
  await ev(p, () => { __game.state.time = 29 * 1440 + 20.8 * 60; }); for (let i = 0; i < 30; i++) { await p.waitForTimeout(700); if (i === 3) await shot(p, 'auction-lot2'); if ((await ev(p, () => __btns())).includes('Let it go')) await click(p, 'Let it go'); if ((await ev(p, () => JSON.stringify(__game.nights.debug.state()?.lots || {}))).includes('pendant')) break; } await p.waitForTimeout(1500);
  log('  lots:', await ev(p, () => JSON.stringify(__game.nights.debug.state()?.lots))); await inner(p);
  await ev(p, () => { window.__at(29, 22.7); }); await p.waitForTimeout(3000); await shot(p, 'auction-dance'); await p.close(); }

// ---- the White Party, Saturday night: in white, the champagne tower, the photographer ----
async function white() { const p = await fresh(); log('== THE WHITE PARTY (Saturday 9:30 pm, the lawn at Grand Dune)');
  await ev(p, () => { const G = __game; window.__at(5, 21.5); log0 = __dress('white'); G.place(G.me(), 'east_end', 121, 83); }).catch(() => {}); await p.waitForTimeout(3500);
  log('  wearing:', await ev(p, () => __game.outfitOf(__game.me()).name), ' white guests:', await ev(p, () => __game.peopleHere().filter(q => q.goalKey?.startsWith('night:white')).length)); await inner(p); await shot(p, 'white-lawn');
  await ev(p, () => __game.nights.act.tower(__game.nights.live())); await p.waitForTimeout(400); await click(p, 'Take a glass'); await p.waitForTimeout(1200);
  await ev(p, () => { const G = __game, o = G.outdoor.objects.find(o => o.nights === 'photo'); if (o) G.place(G.me(), 'east_end', Math.round(o.x / 16) - 1, Math.round(o.y / 16)); }); await p.waitForTimeout(1500);
  await ev(p, () => __game.nights.act.photo(__game.nights.live())); await p.waitForTimeout(400); log('  photo:', (await ev(p, () => __btns())).join(' | ')); await click(p, 'With someone'); await p.waitForTimeout(400); await click(p, 'Celeste Arden') || await click(p, 'Theo'); await p.waitForTimeout(300); await shot(p, 'white-photo');
  await p.waitForTimeout(1500); log('  bag:', await ev(p, () => __game.bag().map(x => x.name).join(' | '))); await inner(p); await p.close(); }

// ---- the Fourth, Friday: a picnic spot before dark, the fireworks with someone ----
async function fourth() { const p = await fresh(); log('== THE FOURTH (Friday 6 pm, Main Beach)');
  await ev(p, () => { const G = __game; window.__at(4, 18.0); __dress('day'); G.place(G.me(), 'east_end', 88, 99); }); await p.waitForTimeout(2500);
  await ev(p, () => __game.nights.act.claim(__game.nights.live())); await p.waitForTimeout(400); log('  spots:', (await ev(p, () => __btns())).join(' | ')); await click(p, 'By the lifeguard'); await p.waitForTimeout(2000);
  await ev(p, () => __game.nights.act.invite(__game.nights.live())); await p.waitForTimeout(400); await click(p, 'Celeste Arden') || await click(p, 'Theo'); await p.waitForTimeout(1500);
  await ev(p, () => window.__at(4, 20.5)); await p.waitForTimeout(3000); await ev(p, () => __game.nights.act.sit(__game.nights.live())); await p.waitForTimeout(800); await shot(p, 'fourth-blanket'); await inner(p);
  await ev(p, () => { window.__at(4, 22.1); }); await p.waitForTimeout(2000); await ev(p, () => { __game.nights.act.sit(__game.nights.live()); __game.nights.act.sparkler(__game.nights.live()); __game.nights.act.fireworks(__game.nights.live()); }); await p.waitForTimeout(400); await click(p, 'Celeste Arden') || await click(p, 'Theo'); await p.waitForTimeout(4200);
  await shot(p, 'fourth-fireworks'); await inner(p); log('  watched with:', await ev(p, () => __game.nights.debug.state()?.watchedWith), ' joke:', await ev(p, () => JSON.stringify(__game.friends.arc(__game.people.celeste)?.jokes))); await p.close(); }

// ---- a friendship, acquaintance to best friend ----
async function friends() { const p = await fresh(); log('== FRIENDS: Alix and Saskia, from hello to best friends');
  const word = () => ev(p, () => __game.friends.word(__game.people.saskia) || (__game.social.rel('saskia', 'alix').met ? 'acquaintances' : 'strangers'));
  await ev(p, () => { const G = __game; window.__at(32, 12.0); G.ui.close(); const s = G.people.saskia; G.place(G.me(), 'dune_club', 32, 22); s.scene = 'dune_club'; s.x = 34 * 16 + 8; s.y = 22 * 16 + 12; s.hold = true; G.social.talk(s); G.ui.close(); s.hold = false; });
  log('  met:', await word(), ' f', await ev(p, () => G0 = Math.round(__game.social.rel('saskia', 'alix').f)).catch(() => '?'));
  await ev(p, () => { for (let i = 0; i < 6; i++) __game.social.bump('saskia', 'alix', 5); }); log('  after a week of chats:', await word());
  const act = async (kind, o, n) => { await ev(p, ([k, o]) => __game.friends.activity(__game.people.saskia, k, o), [kind, o]); await p.waitForTimeout(1800); await shot(p, 'friends-' + n); for (let i = 0; i < 12; i++) { const bs = await ev(p, () => __btns()); if (!bs.length && !(await ev(p, () => !!__game.friends.live()))) break; if (await ev(p, () => !!document.querySelector('.fr-best'))) await shot(p, 'friends-bestcard'); const pick = bs.find(t => !/^(Back|Not now|Never mind)/.test(t)); if (pick) await click(p, pick); await p.waitForTimeout(900); } await p.waitForTimeout(1500); await inner(p); log(`  after ${kind}:`, await word(), ' shared', await ev(p, () => __game.friends.arc(__game.people.saskia)?.n)); };
  await act('lunch', { place: 'ondine' }, 'lunch');
  await ev(p, () => { window.__at(32, 17.0); const G = __game; G.place(G.me(), 'hart_upstairs', 4, 4); const s = G.people.saskia; s.scene = 'hart_upstairs'; s.x = G.me().x + 16; s.y = G.me().y; }); await p.waitForTimeout(1500);
  await ev(p, () => { for (let i = 0; i < 4; i++) __game.social.bump('saskia', 'alix', 5); });
  await ev(p, () => __game.friends.activity(__game.people.saskia, 'ready', {})); await p.waitForTimeout(1800); await shot(p, 'friends-ready'); await click(p, 'Go on'); for (let i = 0; i < 4; i++) { await p.waitForTimeout(900); const bs = await ev(p, () => __btns()); log('    ready:', bs.slice(0, 5).join(' | ')); if (bs.some(t => t.startsWith('Borrow something'))) { await click(p, 'Borrow something'); await p.waitForTimeout(900); await shot(p, 'friends-borrow'); await ev(p, () => document.querySelector('.fr-closet button')?.click()); await p.waitForTimeout(1500); break; } const pick = bs.find(t => !/^(Back|Not now)/.test(t)); if (pick) await click(p, pick); }
  log('  borrowed:', await ev(p, () => __game.outfitOf(__game.me()).name)); for (let i = 0; i < 4; i++) { await p.waitForTimeout(800); if (await click(p, 'Go to') || await click(p, "That's enough")) break; const bs = await ev(p, () => __btns()); const pick = bs.find(t => !/^(Back|Not now)/.test(t)); if (pick) await click(p, pick); }
  await p.waitForTimeout(1500); log('  after getting ready:', await word());
  await ev(p, () => { window.__at(32, 20.0); const G = __game; G.place(G.me(), 'hart_upstairs', 4, 4); const s = G.people.saskia; s.follow = null; s.scene = 'hart_upstairs'; s.x = G.me().x + 16; s.y = G.me().y; for (let i = 0; i < 3; i++) G.social.bump('saskia', 'alix', 5); }); await p.waitForTimeout(1000);
  await act('nightIn', {}, 'nightin');
  // borrowing from her closet (close friends now)
  await ev(p, () => { const G = __game, s = G.people.saskia; s.hold = false; s.scene = G.me().scene; s.x = G.me().x + 16; s.y = G.me().y; G.friends.menu(s); }); await p.waitForTimeout(500); log('  friends menu:', (await ev(p, () => __btns())).join(' | '));
  await click(p, 'Borrow something'); await p.waitForTimeout(1500); await shot(p, 'friends-borrow'); await ev(p, () => document.querySelector('.fr-closet button')?.click()); await p.waitForTimeout(1200); log('  borrowed:', await ev(p, () => __game.outfitOf(__game.me()).name));
  await ev(p, () => { window.__at(33, 6.0); const G = __game; G.state.weather = 'clear'; for (let i = 0; i < 3; i++) G.social.bump('saskia', 'alix', 5); }); await p.waitForTimeout(800);
  await act('dawn', {}, 'dawn');
  log('  can say it:', await ev(p, () => __game.friends.canBest(__game.people.saskia)), ' f', await ev(p, () => Math.round(__game.social.rel('saskia', 'alix').f)), ' kinds', await ev(p, () => Object.keys(__game.friends.arc(__game.people.saskia)?.k || {}).join(',')));
  await ev(p, () => { const G = __game, s = G.people.saskia; G.ui.close(); s.scene = G.me().scene; s.x = G.me().x + 16; s.y = G.me().y; G.friends.bestMoment(s, true); }); await p.waitForTimeout(1500); await shot(p, 'friends-best'); await click(p, 'Best friends'); await p.waitForTimeout(500);
  log('  now:', await word(), ' People says:', await ev(p, () => JSON.stringify(__game.relations.standing(__game.people.saskia))));
  // a day later: the joke comes back; three days of silence: hurt; making up
  await ev(p, () => { window.__at(34, 11); const G = __game, s = G.people.saskia; s.scene = G.me().scene; s.x = G.me().x + 16; s.y = G.me().y; s.hold = true; }); for (let k = 0; k < 4; k++) { const g = await ev(p, () => { const G = __game; G.social.talk(G.people.saskia); const t = document.querySelector('.ui .txt p')?.textContent; G.ui.close(); return t; }); log('   hello:', g); }
  await ev(p, () => { const G = __game; G.friends.arc(G.people.saskia).seen = G.clock.dayIndex() - 4; G.friends.arc(G.people.saskia).forgotSent = 0; window.__at(35, 12); }); await p.waitForTimeout(4500);
  log('  forgotten:', await word(), ' hello:', await ev(p, () => { const G = __game; G.social.talk(G.people.saskia); const t = document.querySelector('.ui .txt p')?.textContent; G.ui.close(); return t; }));
  await ev(p, () => __game.friends.menu(__game.people.saskia)); await p.waitForTimeout(400); log('  menu:', (await ev(p, () => __btns())).join(' | ')); await click(p, 'Make it up'); await p.waitForTimeout(400); log('  make up:', (await ev(p, () => __btns())).join(' | '));
  for (const t of ['Say:', 'Say sorry', 'Lunch']) if (await click(p, t, 1)) break; await p.waitForTimeout(1200); log('  after:', await word()); await shot(p, 'friends-makeup');
  // People shows it in words
  await ev(p, () => { const G = __game; G.ui.close(); G.relations.open?.('all', 'saskia'); }); await p.waitForTimeout(2500); await shot(p, 'friends-people'); await p.close(); }

for (const [k, f] of Object.entries({ polo, regatta, auction, white, fourth, friends })) if (!only || only === k) { try { await f(); } catch (e) { errs.push('TEST ' + k + ': ' + e.message); } }
console.log(errs.length ? 'ERRORS:\n' + [...new Set(errs)].join('\n') : 'no errors'); await b.close();
