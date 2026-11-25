// node arcs.mjs [port]: their own summers, choices that come back, the town's view of you (engine/sim/arcs.js).
// Fast-forwards days and prints every arc's stage; drives Theo (helped: Block Island), Max (tempted: the lost weekend),
// Coco (told on: caught), Lola (helped: her own key) and Harper (helped: lost on purpose) to their endings; plays several
// dilemmas (in the talk and staged as scenes) and checks what comes back days later; prints the reputation and the People
// panel's line; photographs props and moments. Prints "no errors" or the console errors.
import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/play.mjs')('playwright');
const port = process.argv[2] || '8765', S = '/tmp/claude-0/-home-user/6baf35b6-edd4-5081-b216-fd84a6495f4c/scratchpad/arcs/shots/arcs-';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1])); p.on('console', m => { if (m.type() === 'error' || (m.type() === 'warning' && /arcs/.test(m.text()))) errs.push(m.text()); });
await p.goto(`http://127.0.0.1:${port}/dist/hamptons/#debug`); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(3500);
const ev = (f, a) => p.evaluate(f, a), wait = ms => p.waitForTimeout(ms), shot = n => p.screenshot({ path: S + n + '.png' });
const dlg = () => ev(() => { const d = document.querySelector('.dlg:not(.off)'); return d ? [...d.querySelectorAll('.txt p')].map(x => x.textContent).join(' ') + ' || ' + [...d.querySelectorAll('.choices button')].map(x => x.textContent).join(' | ') : ''; });
const more = async () => { for (let i = 0; i < 8; i++) { const m = await p.$('.dlg:not(.off) .more'); if (!m) break; await m.click(); await wait(150); } };
async function clickText(re) { await more(); for (const x of await p.$$('.dlg:not(.off) .choices button')) if (re.test(await x.textContent())) { await x.click(); return true; } return false; }
const stages = () => ev(() => Object.entries(__game.arcs.debug.state()).map(([id, a]) => `${id}:${a.end ? '=' + a.end : a.st}`).join(' '));
await ev(() => { const G = __game; G.endMoment?.(); G.ui.close?.(); window.__inner = []; G.on('innerShow', t => { if (t) window.__inner.push(t); }, { priority: -100 }); G.on('talkMenu', c => { window.__ch = (c.choices || []).map(x => x.t); }, { priority: -100 }); });
console.log('start  ', await stages());
// drive someone's summer stage by stage, taking every help (or every hindrance) on offer at each stage
await ev(() => { window.__drive = (id, kind, n = 9) => { const G = __game, D = G.world.arcs.people[id], log = []; G.arcs.debug.tell(id); G.social.rel(id, G.me().id).f = Math.max(G.social.rel(id, G.me().id).f, 40); G.me().money = Math.max(G.me().money, 5000);
  for (let i = 0; i < n && !G.arcs.debug.ending(id); i++) { const a = G.arcs.debug.state(id), s = D.stages[a.st]; for (const h of s[kind] || []) { if (G.arcs.debug.help(id, h.id)) log.push(a.st + ':' + h.id); G.ui.close(); if (G.arcs.debug.ending(id)) break; } if (!G.arcs.debug.ending(id)) G.arcs.debug.advance(id); }
  return log.join(' ') + ' => ' + G.arcs.debug.ending(id); }; });
const dlgAll = async () => { const out = []; for (let i = 0; i < 8; i++) { out.push(await ev(() => document.querySelector('.dlg:not(.off) .txt p')?.textContent || '')); const m = await p.$('.dlg:not(.off) .more'); if (!m) break; await m.click(); await wait(150); } return out.filter(Boolean).join(' / '); };

// ---- 1. the days go by: everyone a little further on their own
for (let d = 0; d < 4; d++) { await ev(() => { const G = __game; G.skip(1440); G.arcs.debug.pass(); }); await wait(300); }
console.log('4 days ', await stages());

// ---- 8. a scene from an arc, staged where you are (Dev and Charlie at the club)
const sc = await ev(() => { const G = __game, me = G.me(); G.ui.close(); G.state.arcs.a.dev.st = 1; G.state.arcs.a.dev.sc = {}; G.jumpTo(13); G.place(me, 'linden_club', 10, 8); return true; }); await wait(2500);
let started = false; for (let i = 0; i < 20 && !started; i++) { started = await ev(() => { __game.ui.close(); if (__game.drama.live()) return false; const r = __game.arcs.debug.scene('dev'); window.__why = r; return r === true; }); if (!started) await wait(800); } if (!started) console.log('  why not:', JSON.stringify(await ev(() => window.__why))); console.log('dev & charlie scene staged at Linden Hill:', started, started ? '' : JSON.stringify(await ev(() => ({ live: !!__game.drama.live(), here: __game.notes.hereAsPlace(), dev: __game.people.dev.scene, ch: __game.people.charlie.scene, calm: __game.calm.why('scene'), block: __game.ui.blocking() }))));
for (let i = 0; i < 14; i++) { await wait(900); if (i === 6) await shot('5-dev-charlie-scene'); if (!(await ev(() => !!__game.drama.live()))) break; }
console.log('  inner lines:', (await ev(() => window.__inner.slice(-3))).map(t => t.slice(0, 80)).join(' / '));

// ---- 2. learning Theo's goal by being close (the gate), then helping him all the way
const gate = await ev(() => { const G = __game, th = G.people.theo, me = G.me(); G.ui.close(); G.place(me, th.scene, Math.round(th.x / 16), Math.round(th.y / 16) + 1);
  const R = G.social.rel('theo', me.id); R.f = 10; G.social.talk(th); const before = window.__ch; G.ui.close();
  R.f = 40; G.social.talk(th); const after = window.__ch; return { before: before.filter(t => /sawdust|catboat/i.test(t)), after: after.filter(t => /sawdust|catboat/i.test(t)) }; });
console.log('gate: at f10', JSON.stringify(gate.before), ' at f40', JSON.stringify(gate.after));
await clickText(/sawdust/); await wait(300); console.log('  told:', (await dlg()).slice(0, 220)); await ev(() => __game.ui.close());
for (let st = 0; st < 4; st++) { const r = await ev(() => { const G = __game, a = G.arcs.debug.state('theo'), D = G.world.arcs.people.theo, s = D.stages[a.st]; const h = (s.help || [])[0]; if (h) G.arcs.debug.help('theo', h.id); G.ui.close(); G.arcs.debug.advance('theo'); return `${a.st}:${h?.id || '-'}`; }); await wait(400); console.log('  theo', r, await stages().then(s => s.match(/theo:\S+/)[0])); }
const theo = await ev(() => { const G = __game; G.ui.close(); return { end: G.arcs.debug.ending('theo'), flag: !!G.state.flags.arc_theo_block_island, op: G.world.lore.people.harper.opinions.theo.slice(0, 60), notes: G.notes.box().slice(0, 2).map(n => n.text.slice(0, 70)) }; });
console.log('  theo ending', JSON.stringify(theo));
await ev(() => { const G = __game, th = G.people.theo; G.calm.reset(); G.ui.close(); G.social.talk(th); }); await wait(300); console.log('  theo says, after:', (await dlgAll()).slice(0, 300)); await ev(() => __game.ui.close());
// the boat at the marina, and the hull by the boathouse (props); E to look
await ev(() => { const G = __game, me = G.me(); G.jumpTo(17.5); G.place(me, 'east_end', 61, 6); }); await wait(2500); await shot('1-marina-boat');
const look = await ev(() => { const G = __game, me = G.me(), pr = G.arcsUI.props().find(x => x.pr.id === 'theo_moored'); if (!pr) return 'no prop'; me.x = pr.p.x; me.y = pr.p.y + 10; me.moving = false; G.act(); return document.querySelector('.dlg:not(.off) .txt p')?.textContent?.slice(0, 120); });
console.log('  look at the boat:', look); await ev(() => __game.ui.close());

// ---- 3. Max, tempted: the lost weekend
console.log('max (tempted):', await ev(() => window.__drive('max', 'hinder')), JSON.stringify(await ev(() => ({ drunk: Math.round(__game.people.max.drunk), dev: __game.world.lore.people.dev.opinions.max.slice(0, 60), mem: __game.memory.of('max').map(m => m.k).join(',') }))));
console.log('charlie (helped):', await ev(() => window.__drive('charlie', 'help')), '| isla (hindered):', await ev(() => window.__drive('isla', 'hinder')), '| alix stays paused while you play her:', await ev(() => __game.arcs.debug.stage('alix')));

// ---- 4. Coco and the scarf: the dilemma staged as a scene at Maison Blanche; you tell on her
await ev(() => { const G = __game, me = G.me(); G.ui.close(); G.jumpTo(14); G.arcs.debug.advance('coco'); G.social.rel('coco', me.id).f = 30; G.goTo('boutique', 'boutique'); }); await wait(3500);
let staged = false; for (let i = 0; i < 30 && !staged; i++) { staged = await ev(() => { const G = __game; G.ui.close(); if (G.drama.live()) return false; return G.arcs.debug.dilemma('coco_scarf'); }); if (!staged) await wait(800); }
console.log('coco_scarf staged:', staged, 'here', await ev(() => __game.here()), staged ? '' : JSON.stringify(await ev(() => __game.arcs.debug.why('coco_scarf'))));
let chose = false; for (let i = 0; i < 40 && !chose; i++) { await wait(700); const t = await dlg(); if (/Tell the girl/.test(t)) { await shot('2-coco-scarf'); console.log('  ', t.slice(0, 200)); chose = await clickText(/Tell the girl/); } }
if (!chose) await ev(() => __game.arcs.debug.choose('coco_scarf', 'tell'));
await wait(1500); await ev(() => __game.ui.close());
await ev(() => { const G = __game; G.skip(1440); G.arcs.debug.pass(); }); await wait(400);
console.log('  coco now', (await stages()).match(/coco:\S+/)[0], 'trust', await ev(() => __game.arcs.trust('coco')));

// ---- 5. Lola, helped: her own key (and her home moves)
console.log('lola (helped):', await ev(() => window.__drive('lola', 'help')), JSON.stringify(await ev(() => ({ home: __game.people.lola.def.home, grant: __game.world.lore.people.grant.opinions.lola.slice(0, 60) })))); await wait(2500); await ev(() => __game.ui.close());

// ---- 6. Harper: a secret kept (the talk), then helped to lose on Sunday
await ev(() => { const G = __game, h = G.people.harper, me = G.me(); G.ui.close(); G.jumpTo(22); G.social.rel('harper', me.id).f = 35; G.place(me, h.scene, Math.round(h.x / 16), Math.round(h.y / 16) + 1); G.arcs.debug.dilemma('harper_glass'); });
await wait(500); console.log('harper_glass:', (await dlg()).slice(0, 240)); await shot('3-harper-glass'); await clickText(/never saw/); await wait(600); console.log('  reply:', (await dlg()).slice(0, 120)); await ev(() => __game.ui.close());
const q = await ev(() => { const G = __game; G.skip(1440 * 2); G.arcs.debug.later(); return { queue: G.arcs.debug.queue().length, sit: !!G.state.arcs.sit.harper, invite: G.notes.box().find(n => n.from === 'harper')?.text?.slice(0, 80) || null, mem: G.memory.of('harper').map(m => m.k).join(',') }; });
console.log('  two days later:', JSON.stringify(q));
const harper = await ev(() => { const G = __game, r = window.__drive('harper', 'help', 4); return r + ' at stage ' + G.arcs.debug.state('harper').st + ' (waits for Sunday)'; });
await wait(2500); await ev(() => __game.ui.close());
await ev(() => { const G = __game; G.jumpTo(15); while (G.clock.weekday() !== 'sun') G.skip(1440); G.arcs.debug.state('harper').day = -9; G.arcs.debug.state('harper').pts = 9; G.arcs.debug.pass(); });
console.log('  harper stage', harper, '-> on Sunday', (await stages()).match(/harper:\S+/)[0], '| celeste thinks:', await ev(() => __game.world.lore.people.celeste.opinions.harper.slice(0, 70)));

// ---- 7. more dilemmas: Theo's secret told (and Celeste names the boat in a new chapter? no: the boat's done), Jules honest, Isla and Tatiana's shoes, the dress
const ch = await ev(() => { const G = __game, out = {}; G.arcs.debug.advance('jules');
  for (const [d, o] of [['jules_tuesday', 'honest'], ['alix_celeste_dress', 'laugh'], ['isla_tatiana_shoes', 'cake'], ['celeste_credit', 'give'], ['grant_spy', 'ask'], ['dev_tipoff', 'sign'], ['tatiana_cover', 'cover']]) out[d] = G.arcs.debug.choose(d, o);
  G.ui.close(); G.skip(1440 * 2); G.arcs.debug.later(); G.arcs.debug.later(); out.trust = { jules: G.arcs.trust('jules'), celeste: G.arcs.trust('celeste'), tatiana: G.arcs.trust('tatiana') }; out.flags = ['tat_isla', 'dev_seconded'].filter(f => G.state.flags[f]);
  out.told = Object.entries(G.state.arcs.g).map(([k, v]) => k + ':' + Object.keys(v).length).join(' '); out.notes = G.notes.box().filter(n => n.at > G.clock.time - 2 * 1440).map(n => n.from).join(','); out.rumours = G.state.rumours.slice(-4).map(r => r.text.slice(0, 60)); return out; });
console.log('dilemmas played:', JSON.stringify(ch, null, 0));
// what comes back: Celeste's next hello carries it
await ev(() => { const G = __game, c = G.people.celeste, me = G.me(); G.ui.close(); G.calm.reset(); G.jumpTo(12); G.place(me, c.scene, Math.round(c.x / 16), Math.round(c.y / 16) + 1); G.social.talk(c); }); await wait(400);
console.log('  Celeste, days later:', (await shot('4-celeste-later'), await dlgAll()).slice(0, 300)); await ev(() => __game.ui.close());

// ---- 9. the reputation, in words, and the People panel
await ev(() => { const G = __game; G.arcs.repAdd({ kind: 8, wild: 6 }, { who: ['remy'] }); G.arcs.repAdd({ snob: -6 }, { who: ['dot'] }); });
console.log('reputation:', JSON.stringify(await ev(() => __game.arcs.repWords())));
await ev(() => { const G = __game; G.ui.close(); G.ui.openPeople?.('all') || G.relations.open('all'); }); await wait(1200);
console.log('  People panel:', await ev(() => document.querySelector('.arcs-rep')?.textContent || 'MISSING')); await shot('6-people-rep'); await ev(() => __game.ui.close());
const gr = await ev(() => { const G = __game, me = G.me(), x = Object.values(G.people).find(q => !q.core && !q.extra && G.arcs.circleOf(q) === 'locals' && q.scene); G.social.rel(x.id, me.id).met = 1; G.social.rel(x.id, me.id).f = 5; G.state.arcs.k = {}; const r = Math.random; Math.random = () => 0; try { return [x.id, G.hooks.filter('greet', 'Hello.', x, {})]; } finally { Math.random = r; } });
console.log('  a local\'s hello:', JSON.stringify(gr));
await ev(() => { const G = __game; G.calm.reset(); G.jumpTo(14); G.arcs.debug.invite(); }); console.log('  invited because of what\'s said:', await ev(() => __game.notes.box()[0]?.kind + ': ' + __game.notes.box()[0]?.text?.slice(0, 90)));

// ---- 10. the rest of the summer, by itself
for (let d = 0; d < 10; d++) await ev(() => { const G = __game; G.skip(1440); G.arcs.debug.pass(); });
console.log('10 more days', await stages());
await ev(() => __game.saves?.save?.('auto') || __game.saveNow?.());
console.log(errs.length ? 'ERRORS:\n' + errs.slice(0, 12).join('\n') : 'no errors');
await b.close();
