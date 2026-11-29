// node tools/tests/deep.mjs [port] [outDir] : families and the people back home, private lives, the undercurrent.
//  1. a letter from home (Celeste: Papa in Paris), answered in French; Diana's visit to the guest suite (Monday evening)
//  2. playing four people for a day each, with their diary the next morning: Remy (the chair, the curfew, Mom's question,
//     Saskia told to Coco), Luke (lunch at the farm, the bank's letter, the shop), Isla (physio and barre, Simon told to
//     Harper, then Sunday lunch at the Moreaus' with Maman's question), Lola (Rosie's envelope, Rosie's letter, dinner at
//     eight, Grant asking where she's from)
//  3. Labor Day: the town quieter, flowers at the memorial before dawn, looking at it and sitting with it, the moment of
//     silence at Le Bleu, something almost said late at night
//  4. Sunday dinner at Grand Dune as a guest (asked by Harper), sitting in, a moment to step in, what the family thinks after
// Prints "ok"/"FAIL" per check, the diary pages, the inner voice, and "no errors" (or the errors). Screenshots deep-*.png.
import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/')('playwright');
const port = process.argv[2] || process.env.PORT || '8765', OUT = (process.argv[3] || process.env.OUT || '/tmp/claude-0/-home-user/6baf35b6-edd4-5081-b216-fd84a6495f4c/scratchpad/deep').replace(/\/$/, '');
const S = OUT + '/deep-';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' '))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); else if (m.type() === 'warning' && /kin|own|undercurrent/.test(m.text())) errs.push('warn ' + m.text().slice(0, 300)); });
await p.goto(`http://127.0.0.1:${port}/dist/hamptons/#debug`); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(3500);
const ev = (f, a) => p.evaluate(f, a), wait = ms => p.waitForTimeout(ms), shot = async n => { await p.screenshot({ path: S + n + '.png' }); console.log('  shot ' + S + n + '.png'); };
const fails = []; const check = (ok, what) => { if (ok) console.log('ok   ' + what); else { fails.push(what); console.log('FAIL ' + what); } };
await ev(() => { const G = __game; G.endMoment?.(); G.setSeason('summer'); G.state.weather = 'clear'; window.__inner = []; G.on('innerShow', t => { if (t) window.__inner.push(`${G.clock.weekdayName().slice(0, 3)} ${G.clock.clockStr()} ${G.me().short}: ${t}`); }, { priority: -100 });
  window.__said = []; const s0 = G.say; G.say = (q, t) => { window.__said.push(`${G.clock.clockStr()} ${q.short}: ${t}`); return s0(q, t); }; });
const innerLog = async tag => { const L = await ev(() => window.__inner.splice(0)); console.log(`  inner (${tag}):` + (L.length ? '\n    ' + L.join('\n    ') : ' —')); return L; };
const saidLog = async tag => { const L = await ev(() => window.__said.splice(0)); console.log(`  said (${tag}):` + (L.length ? '\n    ' + L.slice(-14).join('\n    ') : ' —')); return L; };
const quiet = () => ev(() => { document.querySelectorAll('.toast').forEach(e => e.remove()); });
const closeAll = () => ev(() => { const G = __game; for (let i = 0; i < 4; i++) { if (!G.ui.blocking()) break; G.ui.close?.(); document.querySelector('.layer .panel .x')?.click(); } });
// the talk box pages its words (▾ more) before the choices; the choices are [data-k] buttons, and More… opens the rest in groups
const readAll = async () => { let out = []; for (let k = 0; k < 14; k++) { const t = await ev(() => { const d = document.querySelector('.dlg:not(.off)'); return d ? d.querySelector('.txt')?.innerText || d.innerText : ''; }); if (t && out.at(-1) !== t) out.push(t); const m = await p.$('.dlg:not(.off) .more'); if (!m) break; await m.click(); await wait(160); } return out.join(' / ').replace(/\n+/g, ' / '); };
const buttons = async () => { await readAll(); return ev(() => [...document.querySelectorAll('.dlg:not(.off) [data-k], .dlg:not(.off) .choices button')].map(b => b.textContent)); };
async function pick(re) { await readAll();
  const tryClick = () => ev(src => { const re = new RegExp(src); const b = [...document.querySelectorAll('.dlg:not(.off) [data-k], .dlg:not(.off) .choices button')].find(b => re.test(b.textContent) && b.offsetParent); if (b) { b.click(); return true; } return false; }, re.source);
  if (await tryClick()) { await wait(600); return true; }
  const opened = await ev(() => { const b = [...document.querySelectorAll('.dlg:not(.off) [data-k], .dlg:not(.off) .choices button')].find(b => /^More/.test(b.textContent)); if (b) { b.click(); return true; } return false; });
  if (opened) { await wait(400); if (await tryClick()) { await wait(600); return true; } } return false; }
// to a day (index from the start) and an hour, everyone settled there; the clock runs again after
const goDay = (d, h) => ev(([d, h]) => { const G = __game; const t = (d) * 1440 + Math.round(h * 60); if (t > G.state.time) G.skip(t - G.state.time); G.calm.reset(); return `${G.clock.weekdayName()} ${G.clock.clockStr()} (${G.clock.season()}, day ${G.clock.dayOfSeason()})`; }, [d, h]);
// pass time in steps where you are (so the hour's bookkeeping sees you there)
async function pass(mins, step = 20) { for (let t = 0; t < mins; t += step) { await ev(s => { const G = __game; G.skip(s); G.calm.reset(); }, Math.min(step, mins - t)); await wait(2300); await quiet(); await closeAll(); } }
const put = (scene, x, y) => ev(([s, x, y]) => { const G = __game; G.place(G.me(), s, x, y); G.me().pose = 'stand'; G.me().sitting = false; }, [scene, x, y]);
const putAt = place => ev(pl => { const G = __game, P = G.places[pl], sc = G.scene(P.scene); let s = P.spots.map(x => Array.isArray(x) ? x : sc.spots[x]).find(Boolean); let [x, y] = s; if (sc.solid[y]?.[x] !== false) for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1], [0, 2], [2, 0]]) if (sc.solid[y + dy]?.[x + dx] === false) { x += dx; y += dy; break; } G.place(G.me(), P.scene, x, y); return P.scene; }, place);
const toTable = id => ev(id => { const G = __game, d = G.world.kin.dinners.find(x => x.id === id), t = G.kin.debug.seats(id), s = t[t.length - 1]; G.place(G.me(), d.scene, s[0] + 1, s[1] + 1); return d.scene; }, id); // in the dining room, a step from the table
const goHome = () => ev(() => { const G = __game, m = G.me(), sc = G.scene(m.def.home.scene), bd = sc.spots[m.def.home.bed]; G.place(m, sc.id, bd[0], bd[1] + 2); });
const diary = async (id, tag) => { const t = await ev(id => { const G = __game; G.own.debug.keep(); const pg = (G.state.own.diary[id] || [])[0]; return pg ? pg.text : ''; }, id); console.log(`  DIARY ${tag}: ${t}`); check(t.length > 60, `${tag}: a diary page in their voice`); return t; };
const openDiary = async n => { await closeAll(); await ev(() => __game.ui.openJournal('own')); await wait(800); await shot(n); await closeAll(); };

// ============================================================== 1. a letter from home, and a visit (Monday)
console.log('\n== 1. Celeste: a letter from Paris, and Mother\'s visit ==');
console.log('  ' + await goDay(0, 18));
await ev(() => { const G = __game; G.switchTo('celeste'); }); await wait(1500); await putAt('atelier'); await wait(800); await closeAll();
const nL = await ev(() => { const G = __game; G.kin.debug.letter('celeste'); const n = G.notes.box()[0]; return n ? { away: n.away, from: n.from, text: n.text.slice(0, 80) } : null; });
console.log('  letter:', JSON.stringify(nL)); check(nL?.away === 'celeste_papa', 'a letter from Papa in Paris (from away, a name not a person)');
await ev(() => { const G = __game; G.ui.openJournal('received'); }); await wait(700); await p.click('.notes .msg'); await wait(700); await shot('letter');
const rep = await ev(() => [...document.querySelectorAll('.acts button')].map(b => b.textContent)); console.log('  the letter\'s choices:', rep.join(' | '));
check(rep.some(t => /French/.test(t)), 'the letter has its own answers (Write back, in French)');
for (const x of await p.$$('.acts button')) if (/French/.test(await x.textContent())) { await x.click(); break; }
await wait(600); check(await ev(() => !!__game.notes.box()[0]?.replied), 'answered in French'); await closeAll();
console.log('  ' + await goDay(0, 19.05)); await goHome(); await wait(500);
for (let i = 0; i < 30; i++) { await wait(1000); if (await ev(() => { const G = __game, d = G.people.diana, m = G.me(); return d.scene === G.here() && Math.hypot(d.x - m.x, d.y - m.y) < 7 * 16; })) break; } await closeAll();
await wait(9000); await quiet(); await shot('visit');
check(await ev(() => __game.people.diana.scene === __game.here()), 'Diana comes to the guest suite on Monday evening');
await pass(40, 20); await put('hart_upstairs', ...(await ev(() => { const G = __game, sc = G.scene('hart_upstairs'), bd = sc.spots[G.me().def.home.bed]; return [bd[0], bd[1] + 2]; })));
await wait(6000); const vs = await saidLog('the visit'); check(vs.some(l => /Diana|Celeste/.test(l)), 'a word or two between mother and daughter');
await innerLog('Celeste, Monday');

// ============================================================== 2a. Remy for a day (Tuesday)
console.log('\n== 2a. Remy: the chair, the curfew, Mom\'s question, Saskia told ==');
console.log('  ' + await goDay(1, 7.2)); await ev(() => { const G = __game; G.switchTo('remy'); }); await wait(1500); await goHome(); await wait(1500);
const m0 = await ev(() => __game.me().money);
// Mom asks, at breakfast
await ev(() => { const G = __game, g = G.people.grace, m = G.me(); G.place(g, m.scene, Math.round(m.x / 16) + 1, Math.round(m.y / 16)); g.hold = 'test'; G.social.rel('grace', 'remy').f = 60; G.ui.close(); G.social.talk(g); }); await wait(900);
const asked = await readAll(); console.log('  Grace:', asked.replace(/\n+/g, ' / ').slice(0, 240));
check(/boy/.test(asked), 'Grace asks Remy if there\'s a boy'); await pick(/no boy|Keep/); await wait(1200); console.log('  after:', (await readAll()).replace(/\n+/g, ' / ').slice(0, 200));
await closeAll(); await ev(() => { __game.people.grace.hold = false; });
// the chair, ten till four
await goDay(1, 9.9); await putAt('dune_club_pool'); await pass(380, 30);
const m1 = await ev(() => __game.me().money); const g1 = await ev(() => JSON.stringify(Object.entries(__game.state.own.duty).filter(([k]) => k.startsWith('remy:guard')).map(([k, v]) => [k, Math.round(v.min), v.end, v.paid])));
console.log('  the chair:', g1, 'money', m0, '->', m1); check(m1 >= m0 + 100, 'paid for the lifeguard shift');
// Coco, late, alone with Remy: tell her about Saskia
await goDay(1, 22.4); await putAt('saint'); await wait(1500);
await ev(() => { const G = __game, c = G.people.coco, m = G.me(); G.social.rel('coco', 'remy').f = 70; G.place(c, m.scene, Math.round(m.x / 16) + 1, Math.round(m.y / 16)); c.hold = 'test'; G.ui.close(); G.social.talk(c); }); await wait(900);
console.log('  menu:', (await buttons()).join(' | ')); const told = await pick(/Tell Coco about Saskia/); check(told, 'the talk menu offers to tell Coco about Saskia');
await wait(1200); await shot('remy-confide'); console.log('  Coco:', (await readAll()).replace(/\n+/g, ' / ').slice(0, 260));
check(await ev(() => (__game.state.own.told['remy:saskia'] || []).includes('coco')), 'Coco knows now (and nobody else)');
await closeAll(); await ev(() => { __game.people.coco.hold = false; });
await pass(80, 20); await wait(3000); // out past ten
const fr = await ev(() => __game.notes.box().find(n => n.from === 'frank')?.text || ''); console.log('  Frank\'s note:', fr.replace(/\n/g, ' / ')); check(/home|ten|sat up/i.test(fr), 'missing the curfew: a note from Dad');
console.log('  on her mind:', (await ev(() => __game.own.worries('remy'))).join(' | '));
await innerLog('Remy, Tuesday'); await saidLog('Remy');
await goDay(2, 6); await diary('remy', 'Remy'); await openDiary('diary-remy');

// ============================================================== 2b. Luke for a day (Wednesday)
console.log('\n== 2b. Luke: the farm, the bank, the shop ==');
await ev(() => { const G = __game; G.switchTo('luke'); }); await wait(1500); console.log('  ' + await goDay(2, 9.5)); await goHome(); await wait(800);
await ev(() => { const G = __game, s = (G.state.kin.post.luke ||= { i: 0, day: -9 }); s.i = 0; G.kin.debug.letter('luke'); }); await wait(500);
const lb = await ev(() => { const n = __game.notes.box().find(n => n.kin) || __game.notes.box()[0]; return n ? n.from + ': ' + n.text.slice(0, 90) : ''; }); /* the letter from home, even if other post came in the same moment */ console.log('  letter:', lb); check(/bank/.test(lb), 'Mom writes about the bank');
const lm0 = await ev(() => __game.me().money);
await ev(() => __game.ui.openJournal('received')); await wait(600); await ev(() => { const G = __game, n = G.notes.box().find(n => n.kin && /bank/.test(n.text)); if (n) G.ui.openNote(n); }); await wait(600); // the letter from home itself, even if other post came in the same moment
for (const x of await p.$$('.acts button')) if (/\$40/.test(await x.textContent())) { await x.click(); break; }
await wait(500); const lm1 = await ev(() => __game.me().money); check(lm1 === lm0 - 40, `forty dollars home (${lm0} -> ${lm1})`); await closeAll();
await goDay(2, 11.85); await toTable('dunn'); await wait(500);
const din = await ev(() => { const G = __game; return G.kin.debug.diners('dunn'); }); console.log('  at the farm table:', din.join(', '));
for (let i = 0; i < 40; i++) { await wait(1000); const b2 = await buttons(); if (b2.length) { console.log('   ·', b2.join(' | ')); if (b2.some(t => /Fix the ceiling/.test(t))) { await pick(/Fix the ceiling/); break; } await pick(/Take your place|Sit down|Let it ring|Not this time|Keep it to yourself|Leave them to it/); } }
await wait(6000); await shot('farm'); await saidLog('lunch at the farm'); check(await ev(() => !!__game.state.kin.din[`dunn:${__game.clock.dayIndex()}`]), 'lunch at the farm played as a scene');
await pass(60, 30); await goDay(2, 13.5); await putAt('bookshop'); await pass(200, 40);
console.log('  on his mind:', (await ev(() => __game.own.worries('luke'))).join(' | ')); check((await ev(() => __game.own.worries('luke'))).some(t => /owed|bank|\$/.test(t)), 'Luke: the money on his mind (the farm\'s debt)'); await innerLog('Luke, Wednesday'); await goDay(3, 6.5); await diary('luke', 'Luke'); await openDiary('diary-luke');

// ============================================================== 2c. Isla for a day (Thursday), and Sunday lunch
console.log('\n== 2c. Isla: physio and barre, Simon told to Harper ==');
await ev(() => { const G = __game; G.switchTo('isla'); }); await wait(1500); console.log('  ' + await goDay(3, 7.8)); await putAt('barn_studio'); await pass(200, 25);
const ib = await ev(() => JSON.stringify(Object.entries(__game.state.own.duty).filter(([k]) => k.startsWith('isla:barre')).map(([k, v]) => [Math.round(v.min), v.end])));
console.log('  barre:', ib); check(/,1\]/.test(ib), 'physio and barre kept');
await goDay(3, 22.6); await putAt('wharf'); await wait(1500);
await ev(() => { const G = __game, h = G.people.harper, m = G.me(); G.social.rel('harper', 'isla').f = 66; G.place(h, m.scene, Math.round(m.x / 16) + 1, Math.round(m.y / 16)); h.hold = 'test'; G.ui.close(); G.social.talk(h); }); await wait(900); for (let k = 0; k < 3; k++) { const bs = await buttons(); if (bs.some(t => /^Chat$|^Goodbye$/.test(t)) || !bs.includes('Not now')) break; await pick(/^Not now$/); await wait(700); await ev(() => { const G = __game; G.ui.close(); G.social.talk(G.people.harper); }); await wait(900); } // her own summer's question first (ARCS), then the talk
console.log('  menu:', (await buttons()).join(' | ')); check(await pick(/Tell Harper about Simon|Tell Harper something/), 'Isla can tell Harper'); await pick(/Simon/); await wait(1000);
console.log('  Harper:', (await readAll()).replace(/\n+/g, ' / ').slice(0, 260)); await closeAll(); await ev(() => { __game.people.harper.hold = false; });
console.log('  on her mind:', (await ev(() => __game.own.worries('isla'))).join(' | ')); await innerLog('Isla, Thursday'); await goDay(4, 6.5); await diary('isla', 'Isla'); await openDiary('diary-isla');

// ============================================================== 3. Labor Day (summer, day 7: a Sunday)
console.log('\n== 3. Labor Day: the memorial before dawn, the quiet, the silence at Le Bleu, something almost said ==');
await ev(() => { const G = __game; G.switchTo('alix'); }); await wait(1500); console.log('  ' + await goDay(6, 5.6)); await ev(() => { const G = __game; G.endMoment?.(); G.state.drama.lastT = G.state.time + 1500; }); // the written scenes wait: the memorial and the silence on their own
check(await ev(() => __game.under.isAnniv()), 'it is the anniversary'); check(await ev(() => __game.under.flowersAge() === 0), 'flowers at the memorial before anyone is up');
await ev(() => { const G = __game, w = G.under.where(); G.place(G.me(), w.scene, Math.round(w.x / 16), Math.round(w.y / 16) + 2); G.me().face = 'up'; }); await wait(4000); await quiet(); await shot('memorial-dawn');
const hint = await ev(() => document.querySelector('.hint')?.textContent || ''); console.log('  hint:', hint);
await ev(() => { const G = __game; G.under.look(); }); await wait(700); const look = await readAll(); console.log('  look:', look.replace(/\n+/g, ' / ').slice(0, 420));
check(/shells/.test(look) && /flowers/.test(look), 'the memorial: shells, a ribbon, a faded photograph, and this morning, flowers'); await shot('memorial-look');
await pick(/Sit with it/); await wait(3500); await innerLog('at the memorial');
await goDay(6, 11); await putAt('beach'); await wait(8000); await innerLog('Labor Day morning on the beach');
await goDay(6, 20.85); await putAt('le_bleu'); await wait(4000); await closeAll(); await quiet();
for (let i = 0; i < 30; i++) { await ev(() => { const G = __game; if (G.clock.hour() < 21.06) G.skip(2); }); await wait(700); if (await ev(() => __game.under.silenceOn())) break; }
check(await ev(() => __game.under.silenceOn()), 'the moment of silence at Le Bleu (nobody announces it)'); await wait(3500); await shot('silence');
console.log('  still:', await ev(() => __game.peopleHere().filter(q => q.hold === 'hush').length), 'people');
await wait(22000); check(await ev(() => !__game.under.silenceOn()), 'and then the music comes back'); await innerLog('the silence');
await goDay(7, 1.2); await putAt('le_bleu'); await wait(1500);
await closeAll(); const al = await ev(() => { const G = __game, m = G.me(); G.endMoment?.(); for (const id of ['max', 'theo', 'celeste']) { const q = G.people[id]; G.place(q, m.scene, Math.round(m.x / 16) + (id === 'max' ? 1 : id === 'theo' ? -1 : 2), Math.round(m.y / 16)); q.drunk = 70; q.pose = 'stand'; q.hold = false; } G.calm.reset(); return G.under.debug.almost(); });
await wait(9000); const als = await saidLog('late at Le Bleu'); check(!!al && als.length > 0, `something almost said, late (${al})`); await innerLog('after');

// ============================================================== 2d. Lola for a day (Monday)
console.log('\n== 2d. Lola: Rosie\'s envelope, Rosie\'s letter, dinner at eight, "Greenwich, wasn\'t it?" ==');
await ev(() => { const G = __game; G.switchTo('lola'); }); await wait(1500); console.log('  ' + await goDay(7, 11)); await goHome(); await wait(1000); await closeAll();
const lo0 = await ev(() => { const G = __game; G.me().money = Math.max(G.me().money, 120); return G.me().money; });
await ev(() => { const G = __game; G.calm.reset(); G.own.debug.money(); }); await wait(800);
const env = await readAll(); console.log('  envelope:', env.replace(/\n+/g, ' / ').slice(0, 200)); check(/Rosie/.test(env), 'Monday: Rosie\'s envelope');
await shot('lola-envelope'); await pick(/\$40/); await wait(800); const lo1 = await ev(() => __game.me().money); check(lo1 === lo0 - 40, `forty in the envelope (${lo0} -> ${lo1})`);
await ev(() => { const G = __game, s = (G.state.kin.post.lola ||= { i: 0, day: -9 }); s.i = 0; G.kin.debug.letter('lola'); }); await wait(500);
console.log('  post:', (await ev(() => __game.notes.box()[0]?.text || '')).replace(/\n+/g, ' / ').slice(0, 220));
await goDay(7, 19.9); await goHome(); await wait(800);
await ev(() => { const G = __game, g = G.people.grant, m = G.me(); G.social.rel('grant', 'lola').f = 40; G.place(g, m.scene, Math.round(m.x / 16) + 1, Math.round(m.y / 16)); g.hold = 'test'; G.ui.close(); G.social.talk(g); }); await wait(900);
const gq = await readAll(); console.log('  Grant:', gq.replace(/\n+/g, ' / ').slice(0, 220)); check(/Greenwich/.test(gq), 'Grant asks where she\'s from');
await pick(/Tell him the truth/); await wait(1200); console.log('  after:', (await readAll()).replace(/\n+/g, ' / ').slice(0, 260)); await shot('lola-told'); await closeAll(); await ev(() => { __game.people.grant.hold = false; });
await pass(110, 25);
console.log('  on her mind:', (await ev(() => __game.own.worries('lola'))).join(' | '));
await innerLog('Lola, Monday'); await goDay(8, 6.5); await diary('lola', 'Lola'); await openDiary('diary-lola');

// ============================================================== 4. Sunday: lunch at the Moreaus' (as Isla), dinner at Grand Dune (as Alix, a guest)
console.log('\n== 4. Sunday: Maman\'s question at lunch; dinner at Grand Dune ==');
await ev(() => { const G = __game; G.switchTo('isla'); G.setSeason(null); }); // the next Sunday: autumn (Labor Day was last week)
await wait(1500); console.log('  ' + await goDay(13, 12.8)); await toTable('moreau');
for (let i = 0; i < 45; i++) { await wait(1000); const b2 = await buttons(); if (b2.length) { console.log('   ·', b2.join(' | ')); if (b2.some(t => /saint|Papa until/.test(t))) { await shot('moreau'); await pick(/Talk about the ankle|saint/); break; } await pick(/Take your place|Sit down|Let it ring|Not this time|Keep it to yourself|Leave them to it/); } }
await wait(6000); await saidLog('Sunday lunch');
await ev(() => { const G = __game, a = G.people.annika, m = G.me(); G.social.rel('annika', 'isla').f = 60; a.hold = 'test'; G.ui.close(); G.social.talk(a); }); await wait(900);
const aq = await readAll(); console.log('  Annika:', aq.replace(/\n+/g, ' / ').slice(0, 200)); check(/someone/.test(aq), 'Maman asks Isla if there\'s someone');
await pick(/only the ankle|Keep/); await wait(900); await closeAll(); await ev(() => { __game.people.annika.hold = false; });
await ev(() => { const G = __game; G.switchTo('alix'); }); await wait(1500); console.log('  ' + await goDay(13, 9.5)); await goHome();
await ev(() => { const G = __game; G.social.rel('harper', 'alix').f = 55; G.social.rel('theo', 'alix').f = 50; }); await pass(60, 30);
const inv = await ev(() => __game.notes.box().find(n => /Sunday dinner at Grand Dune|Grandmother/.test(n.text))?.text || ''); console.log('  asked:', inv.replace(/\n/g, ' / ')); check(!!inv, 'asked to Sunday dinner at Grand Dune by a friend whose family it is');
await goDay(13, 19.3); await put('grand_dune', 41, 10); await wait(1000);
let stepped = false; for (let i = 0; i < 60; i++) { await wait(1000); const b2 = await buttons(); if (b2.length) { console.log('   ·', b2.join(' | ')); if (b2.some(t => /roses/.test(t))) { await shot('dinner'); await pick(/roses/); stepped = true; break; } await pick(/Sit down|Take your place|Let it ring|Not this time|Keep it to yourself|Leave them to it/); } }
check(stepped, 'sat in on Sunday dinner, and a moment to step in'); await wait(9000); await shot('dinner-after'); await saidLog('Sunday dinner');
const op = await ev(() => { const G = __game; return ['margaret', 'caroline', 'bianca', 'peter'].map(id => `${id} f=${Math.round(G.social.rel(id, 'alix').f)}`).join(', ') + ' | Harper remembers: ' + ((G.state.memory?.harper || []).map(m => m.k).join(',')); });
console.log('  what the family thinks of Alix now:', op); check(/sat_in/.test(op), 'Harper remembers you sat through it'); await innerLog('Sunday dinner');
// the family's view of you, felt in a romance: a mother who likes you warms it
const ap = await ev(() => { const G = __game; G.social.rel('theo', 'alix').r = 40; G.social.rel('caroline', 'alix').f = 45; G.state.kin.met['caroline|alix'] ||= 1; const r0 = G.social.rel('theo', 'alix').r; const a = G.kin.debug.approve(); return [r0, G.social.rel('theo', 'alix').r, JSON.stringify(a.theo || null)]; });
console.log('  approval:', ap.join(' → ')); check(ap[1] > ap[0], 'a mother who likes you warms her son\'s romance a little');

await closeAll();
console.log('\n' + (fails.length ? `FAIL ${fails.length} checks: ${fails.join('; ')}` : 'all checks passed'));
console.log(errs.length ? 'ERRORS:\n' + errs.join('\n') : 'no errors');
await b.close();
