// node tools/tests/duties.mjs [port] [outDir] : everyone's days (DUTIES, sim/own.js on everyone; data world.own.people[id].duties).
//  1. The sixteen, through a week with nobody played but a stranger (Henrietta, the woman reading the same novel all summer):
//     a weekday and a weekend, several hours each, where their duty says they are (a set piece of the calendar is allowed),
//     dressed for it (the outfit made for that occasion), doing it (the act, the look), and saying so ("At the law office
//     until 6pm" for Who's this, the People panel and the Now card)
//  2. Skipping (Alix's go-sees and shoots, Max's meeting), running late (Theo), a plan with you instead of a shift (Remy), and
//     what it costs: kept and missed, why, whoever expected them a little cooler, what they say about it when you talk
//  3. The tables that are obligations (kin.js): Margaret's Benefit committee, Grant's Wednesday dinner with Lola as hostess,
//     lunch with Maman, Dev's Linden Hill lunch; and Max in the booth at Saint
//  4. Screenshots: Harper at the law office, Remy in the lifeguard chair, Max in the booth, Celeste at the atelier, Isla at the
//     barre, Lola hosting Grant's dinner (`duties-*.png`)
//  5. Playing Harper for a day: the reminders (the Now card, a thought beforehand, the Journal's What's expected), a duty
//     kept (the tutor) and one skipped (Ellery & Pratt): Mr Ellery's note, the diary's words, the town's view of her
// Prints ok / FAIL per check and "no errors" (or the errors).
// The skips between samples top up everyone's needs: a long skip drains them (settle() feeds people by their routine, not by
// what they actually did), and a starving town says nothing about whether the day's duties hold.
import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/')('playwright');
const port = process.argv[2] || process.env.PORT || '8765', OUT = (process.argv[3] || process.env.OUT || '/tmp/claude-0/-home-user/6baf35b6-edd4-5081-b216-fd84a6495f4c/scratchpad/duties').replace(/\/$/, '');
const S = OUT + '/duties-';
import { mkdirSync } from 'fs'; mkdirSync(OUT, { recursive: true });
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' '))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); else if (m.type() === 'warning' && /own|kin|venue/.test(m.text())) errs.push('warn ' + m.text().slice(0, 300)); });
await p.goto(`http://127.0.0.1:${port}/dist/hamptons/#debug`); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(3500);
const ev = (f, a) => p.evaluate(f, a), wait = ms => p.waitForTimeout(ms);
const shot = async n => { await ev(() => document.querySelectorAll('.toast').forEach(e => e.remove())); await p.screenshot({ path: S + n + '.png' }); console.log('  shot ' + S + n + '.png'); };
const fails = []; let oks = 0; const check = (ok, what) => { if (ok) { oks++; console.log('ok   ' + what); } else { fails.push(what); console.log('FAIL ' + what); } };
const closeAll = () => ev(() => { const G = __game; for (let i = 0; i < 4; i++) { if (!G.ui.blocking()) break; G.ui.close?.(); document.querySelector('.layer .panel .x')?.click(); } });
const readAll = async () => { let out = []; for (let k = 0; k < 14; k++) { const t = await ev(() => { const d = document.querySelector('.dlg:not(.off)'); return d ? d.querySelector('.txt')?.innerText || d.innerText : ''; }); if (t && out.at(-1) !== t) out.push(t); const m = await p.$('.dlg:not(.off) .more'); if (!m) break; await m.click(); await wait(160); } return out.join(' / ').replace(/\n+/g, ' / '); };
await ev(() => { const G = __game; G.endMoment?.(); G.setSeason('summer'); G.state.weather = 'clear'; G.switchTo('henrietta'); window.__inner = []; G.on('innerShow', t => { if (t) window.__inner.push(`${G.clock.weekdayName().slice(0, 3)} ${G.clock.clockStr()} ${G.me().short}: ${t}`); }, { priority: -100 });
  window.__said = []; const s0 = G.say; G.say = (q, t) => { window.__said.push(`${G.clock.weekdayName().slice(0, 3)} ${G.clock.clockStr()} ${q.short}: ${t}`); return s0(q, t); }; });
// a stranger's corner to watch from (nobody's duty is in the hardware store)
const park = () => ev(() => { const G = __game; G.place(G.me(), 'hardware', 4, 6); G.me().pose = 'stand'; });
// to a day and an hour in half-hour steps (each settle() decides everyone again), needs kept comfortable, the sky clear
const goTo = (d, h) => ev(([d, h]) => { const G = __game, t = d * 1440 + Math.round(h * 60);
  const top = () => { for (const q of Object.values(G.people)) if (!q.playing) for (const k of ['food', 'energy', 'fresh', 'social', 'comfort']) q[k] = Math.max(q[k] ?? 70, 72); };
  while (G.state.time < t) { G.state.weather = 'clear'; top(); G.skip(Math.min(30, t - G.state.time)); } top(); G.calm.reset();
  return `${G.clock.weekdayName()} ${G.clock.clockStr()} (day ${G.clock.dayIndex()})`; }, [d, h]);
const look = ids => ev(ids => { const G = __game; return Object.fromEntries(ids.map(id => { const q = G.people[id], g = q.goal || {}, o = (G.wardrobe?.(q) || q.def.wardrobe || []).find(x => x.id === q.outfit) || {};
  const sp = (G.world.events.special || []).find(s => s.dayOfSeason === G.clock.dayOfSeason() && (!s.season || s.season === G.clock.season()) && G.clock.hour() >= (s.from || 19) - 1.5);
  return [id, { place: g.place, act: g.act, look: g.look || '', scene: q.scene, pose: q.pose, key: q.goalKey || '', hold: q.hold || '', occ: q.occasion, outfit: q.outfit, for: o.for || [], at: o.at || [], doing: G.wants.wants(q) || '', why: q.mind?.why?.kind || '', sick: !!G.wants.sick?.(q), plan: !!G.planFor?.(id), night: /^night:/.test(q.goalKey || '') || !!(sp && (g.place === sp.place || g.place === 'party' || q.mind?.why?.kind === 'party')) }]; })); }, ids);

const pass = async (mins, step = 20) => { for (let t = 0; t < mins; t += step) { await ev(s => { const G = __game; for (const k of ['food', 'energy', 'fresh']) G.me()[k] = Math.max(G.me()[k], 60); G.state.weather = 'clear'; G.skip(s); G.calm.reset(); }, Math.min(step, mins - t)); await wait(2300); await ev(() => document.querySelectorAll('.toast').forEach(e => e.remove())); await closeAll(); } };

// ============================================================== 1. the sixteen through a week (week two: Monday is day 7)
console.log('\n== 1. the sixteen, a weekday and a weekend, at their duties ==');
const W = { mon: 7, tue: 8, wed: 9, thu: 10, fri: 11, sat: 12, sun: 13 };
// [who, day, hour, places (any), act (regex), occasions the outfit should be for, a duty's words expected ("until")]
const SAMPLES = [
  ['harper', 'mon', 5.5, ['marina'], /train/, ['sport'], 1], ['harper', 'mon', 8, ['home'], /study|write/, ['work', 'day'], 1], ['harper', 'mon', 11, ['law_office'], /work/, ['work'], 1], ['harper', 'mon', 20, ['dune_club_bar'], /study/, ['work', 'day'], 1], ['harper', 'sat', 9, ['linden_tennis'], /play/, ['sport'], 1],
  ['remy', 'mon', 6, ['beach_swim'], /swim/, ['swim'], 1], ['remy', 'mon', 12, ['lifeguard_chair'], /lifeguard/, ['swim', 'work'], 1], ['remy', 'mon', 17, ['swim_lessons'], /work/, ['work', 'swim'], 1], ['remy', 'mon', 18.75, ['home'], /cook|eat/, ['day'], 1], ['remy', 'sat', 12, ['lifeguard_chair'], /lifeguard/, ['swim', 'work'], 1], ['remy', 'sun', 9.5, ['church'], /sit/, ['day', 'formal'], 1],
  ['celeste', 'mon', 10, ['atelier'], /work/, ['work'], 1], ['celeste', 'mon', 15, ['atelier_fittings'], /work/, ['work'], 1], ['celeste', 'wed', 16.5, ['boutique'], /shop/, ['day', 'work'], 1], ['celeste', 'sun', 10.5, ['home'], /write|sit/, ['day'], 1],
  ['theo', 'mon', 11.5, ['family_office'], /work/, ['work'], 1], ['theo', 'wed', 15.5, ['marina'], /sail/, ['sport'], 1], ['theo', 'sat', 10, ['marina'], /sail/, ['sport'], 1], ['theo', 'sun', 10.75, ['church'], /sit/, ['day', 'formal'], 1],
  ['jules', 'mon', 7, ['home'], /work|write/, ['work'], 1], ['jules', 'tue', 13, ['ondine'], /eat/, ['day', 'work', 'beach'], 1], ['jules', 'sat', 14, ['le_bleu'], /drink|eat|lounge/, ['beach', 'day'], 0],
  ['luke', 'mon', 10, ['bookshop'], /work/, ['work'], 1], ['luke', 'wed', 9, ['dunn_farm'], /work/, ['work'], 1], ['luke', 'fri', 14, ['star_office'], /work/, ['work'], 1], ['luke', 'sat', 10, ['dunn_farm', 'main_street'], /work|chat/, ['work', 'day'], 1], ['luke', 'sun', 14, ['farm_stand'], /work/, ['work'], 1],
  ['isla', 'mon', 9, ['barn_studio'], /train|barre/, ['sport'], 1], ['isla', 'mon', 14, ['home', 'visit'], /./, ['day'], 1], ['isla', 'tue', 14, ['cafe_lila'], /sketch|read/, ['day'], 1], ['isla', 'tue', 18, ['village_theatre'], /train/, ['sport'], 1], ['isla', 'sat', 10.25, ['barn_studio'], /train|barre/, ['sport'], 1],
  ['coco', 'mon', 10.5, ['model_studio'], /shoot/, ['work'], 1], ['coco', 'tue', 15, ['model_studio'], /shoot/, ['work'], 1], ['coco', 'mon', 18, ['dune_spa'], /train/, ['sport'], 1], ['coco', 'sat', 12.5, ['le_bleu'], /lounge/, ['beach', 'swim'], 0],
  ['charlie', 'mon', 9, ['home'], /work|write/, ['work'], 1], ['charlie', 'mon', 12, ['polo_field'], /play/, ['sport'], 1], ['charlie', 'tue', 12, ['linden_club'], /work/, ['work', 'day'], 1], ['charlie', 'sat', 10, ['polo_field'], /play/, ['sport'], 0],
  ['dev', 'mon', 9, ['home'], /work|write/, ['work'], 1], ['dev', 'mon', 12.5, ['glass_house_pool'], /swim|laps/, ['swim'], 1], ['dev', 'mon', 16, ['home'], /work|write/, ['work'], 1], ['dev', 'sun', 11, ['glass_house_pool'], /swim|laps/, ['swim'], 0],
  ['max', 'mon', 16, ['garage_studio'], /work/, ['work'], 1], ['max', 'tue', 17, ['beach'], /lounge/, ['beach', 'swim'], 0],
  ['lola', 'mon', 11, ['post_office'], /shop/, ['day'], 1], ['lola', 'mon', 15.5, ['dune_spa'], /train/, ['sport'], 1], ['lola', 'tue', 13, ['salon'], /sit/, ['day'], 1], ['lola', 'thu', 17, ['motel'], /stroll/, ['day'], 1], ['lola', 'mon', 20.6, ['kin'], /eat/, ['night', 'formal'], 1], ['lola', 'sat', 14, ['dune_club_pool'], /lounge/, ['beach', 'swim'], 0],
  ['grant', 'mon', 9, ['home'], /work|write/, ['work'], 1], ['grant', 'mon', 16, ['home'], /work|write/, ['work'], 1], ['grant', 'mon', 20.6, ['kin'], /eat/, ['night', 'formal'], 0], ['grant', 'sat', 10, ['linden_tennis'], /play/, ['sport'], 1],
  ['tatiana', 'mon', 8, ['barn_studio'], /train/, ['sport'], 1], ['tatiana', 'mon', 12, ['village_theatre'], /train/, ['sport'], 1], ['tatiana', 'mon', 15.25, ['home'], /bath/, ['swim'], 1], ['tatiana', 'tue', 21, ['home'], /sleep/, ['sleep'], 1], ['tatiana', 'sat', 8, ['barn_studio'], /train/, ['sport'], 1], ['tatiana', 'sun', 14, ['grand_dune_lawn', 'grand_dune_hall'], /sit/, ['day', 'formal', 'night'], 1],
  ['saskia', 'mon', 10, ['model_studio'], /shoot/, ['work'], 1], ['saskia', 'tue', 15, ['le_bleu_bar'], /work/, ['work', 'day', 'beach'], 1], ['saskia', 'sat', 15, ['le_bleu_bar'], /work/, ['work', 'day', 'beach'], 1],
  ['alix', 'tue', 16, ['beach'], /lounge/, ['beach', 'swim'], 0], ['alix', 'sat', 15, ['visit', 'home'], /./, ['day', 'beach', 'night'], 0], ['alix', 'sun', 9, ['home'], /sleep/, ['sleep'], 0],
];
const byTime = new Map(); for (const s of SAMPLES) { const k = W[s[1]] * 100 + s[2]; (byTime.get(k) || byTime.set(k, []).get(k)).push(s); }
const tally = {};
await park();
for (const k of [...byTime.keys()].sort((a, b) => a - b)) {
  const list = byTime.get(k), when = await goTo(Math.floor(k / 100), k % 100); await wait(350);
  const L = await look(list.map(s => s[0]));
  for (const [id, , , places, act, occs, words] of list) { const x = L[id], T = (tally[id] ||= { n: 0, ok: 0 });
    const night = x.night, placeOk = places.includes(x.place) || night, actOk = act.test(x.act || '') || night, dressOk = night || (occs.includes(x.occ) && x.for.includes(x.occ)) || x.at.includes(x.place), wordsOk = !words || /until|On the way/.test(x.doing) || night;
    const sick = x.sick && !placeOk; // a sick day (needs.js: the lazy get more of them) is allowed: missed, and Who's this says so
    const dayOut = !words && !placeOk && /^day:/.test(x.key); // a leisure slot (no duty on it) may be given up for a day out (DAYS: the spa, a ride, a paddle): it is dressed for it
    const plan = (x.plan || dayOut) && !placeOk; // a plan made with someone takes them first (the duty's miss is the cost)
    const good = (placeOk && actOk && dressOk && wordsOk) || sick || plan; T.n++; if (good) T.ok++;
    check(good, `${when.padEnd(24)} ${id.padEnd(8)} ${String(x.place).padEnd(16)} ${String(x.act).padEnd(9)} ${x.outfit} [${x.occ}${x.look ? ' · ' + x.look : ''}]${night ? ' (a set piece)' : ''}${sick ? ' (called in sick: allowed, and missed)' : ''}${plan ? (x.plan ? ' (a plan with someone: allowed, and missed)' : ' (a day out: allowed)') : ''} · ${x.doing} {${x.why}}`); } }
console.log('  per person:', Object.entries(tally).map(([id, t]) => `${id} ${t.ok}/${t.n}`).join(', '));

// ============================================================== 2. skipping, running late, a plan instead, and what it costs
console.log('\n== 2. skipping, late, a plan with you instead of a shift ==');
const sk = await ev(() => { const G = __game, D = G.own.debug; return { alix: [['gosee', 7], ['shoot', 8], ['shoot_thu', 10], ['gosee', 14], ['shoot', 15], ['shoot_thu', 17]].map(([id, d]) => [id, d, D.skips('alix', id, d)]), max: [7, 9, 11, 14, 16, 18].map(d => ['meeting', d, D.skips('max', 'meeting', d)]), theo: [14, 15, 17].map(d => ['office', d, D.late('theo', 'office', d)]) }; });
console.log('  skips:', JSON.stringify(sk));
const aSk = sk.alix.filter(x => x[2]).length + sk.max.filter(x => x[2]).length; check(aSk > 0 && aSk < sk.alix.length + sk.max.length, `some go-sees, shoots and meetings skipped, most kept (${aSk} of ${sk.alix.length + sk.max.length})`);
// Theo's family office on Monday of week three: late or not, he gets there
const tLate = sk.theo[0][2];
await goTo(14, 10.25); let th = (await look(['theo'])).theo; console.log(`  Mon 10:15 Theo (late today: ${tLate}): ${th.place} ${th.act} · ${th.doing}`);
check(tLate ? th.place === 'home' && /Late for the family office/.test(th.doing) : th.place === 'family_office', 'Theo, the family office at ten: there, or still at the boathouse when he runs late');
// a skipped morning, seen and talked about
const first = [...sk.alix.filter(x => x[2]).map(x => ['alix', ...x]), ...sk.max.filter(x => x[2]).map(x => ['max', ...x])].sort((a, b) => a[2] - b[2])[0];
if (first) { const [who, did, d] = first, at = { gosee: 12, shoot: 11.5, shoot_thu: 12, meeting: 12.4 }[did], end = { gosee: 13.25, shoot: 13.25, shoot_thu: 13.75, meeting: 13.25 }[did];
  if (d * 1440 + at * 60 > await ev(() => __game.state.time)) { await goTo(d, at); const x = (await look([who]))[who]; console.log(`  day ${d} ${at}h ${who} skipping ${did}: ${x.place} ${x.act} · ${x.doing}`);
    check(x.place === (who === 'max' ? 'home' : 'beach') && /Meant to be|waiting|goes on without/.test(x.doing), `${who} skips the ${did}: elsewhere, and Who's this says so`);
    const from = await ev(([w, did]) => __game.own.duties(w).find(q => q.id === did).miss.from, [who, did]); const f0 = await ev(([a, b]) => __game.social.rel(a, b).f, [from, who]);
    await goTo(d, end); await ev(() => __game.own.debug.npcTick());
    const st = await ev(([w, did, d]) => __game.state.own.npc[`${w}:${did}:${d}`], [who, did, d]); const f1 = await ev(([a, b]) => __game.social.rel(a, b).f, [from, who]);
    console.log(`  ${who}:${did}:${d} ->`, JSON.stringify(st), `${from}'s feeling ${f0.toFixed(1)} -> ${f1.toFixed(1)}`);
    check(st?.miss === 'skip' && f1 < f0, `missed (skipped), and ${from} thinks a little less of ${who} for it`);
    const line = await ev(w => { const G = __game; return G.own.dutyLine(G.people[w], G.me()); }, who); console.log(`  ${who} says: ${line}`); check(!!line && /skip|Slept|missed|meeting|Marguerite|Anton/i.test(line), `${who} talks about the missed ${did}`); } }
else check(false, 'a skipped duty in weeks two and three');
// a plan with you during Remy's shift: she comes, and the shift is the cost
const d2 = await ev(() => __game.clock.dayIndex() + 1);
await goTo(d2, 9); await ev(d => { const G = __game, at = d * 1440 + 11 * 60; G.state.plans.push({ id: (G.state.plans.at(-1)?.id || 0) + 1, with: 'remy', by: G.me().id, what: 'ice_cream', place: 'ice_cream', act: 'sit', at, until: at + 240, comes: true }); }, d2);
const fV0 = await ev(() => __game.social.rel('dianev', 'remy').f);
await goTo(d2, 12); const rp = (await look(['remy'])).remy; console.log(`  ${await ev(() => __game.clock.clockStr())} Remy with a plan with you: ${rp.place} ${rp.act} · ${rp.doing}`);
check(rp.place === 'ice_cream', 'a plan made with you beats the lifeguard chair');
await goTo(d2, 16.2); await ev(() => __game.own.debug.npcTick());
const rs = await ev(d => __game.state.own.npc[`remy:guard:${d}`], d2), fV1 = await ev(() => __game.social.rel('dianev', 'remy').f);
console.log('  remy:guard ->', JSON.stringify(rs), `Mrs Voss ${fV0.toFixed(1)} -> ${fV1.toFixed(1)}`); check(rs?.miss === 'plan' && fV1 < fV0, 'the shift is missed for the plan, and Mrs Voss notices');
await ev(() => { const G = __game; G.social.rel('remy', G.me().id).met = true; G.social.rel(G.me().id, 'remy').met = true; G.state.own.said['dt:remy'] = -1e9; });
const rl = await ev(() => { const G = __game; return G.own.dutyLine(G.people.remy, G.me()); }); console.log('  Remy says:', rl); check(/for you|Mrs Voss/.test(rl || ''), 'she says she missed her shift for you');

// ============================================================== 3. tables that are obligations, the booth, and the photographs
console.log('\n== 3. the committee, Grant\'s Wednesday dinner, lunch with Maman, the booth at Saint ==');
// the calendar's nights take the evenings of a summer week: the tables and the booth are photographed in a quiet week (spring)
await ev(() => { __game.setSeason('spring'); }); const dW = await ev(() => Math.ceil((__game.clock.dayIndex() + 1) / 7) * 7); // the next Monday
const at = (n, h) => dW + n + h / 24;
// lunch with Maman (Wednesday at half twelve, the window table at Ondine), Dev at Linden Hill (one)
await goTo(dW + 2, 13.3); let k = await look(['alix', 'delphine', 'dev', 'nick']); console.log(`  Wed 1:20pm alix ${k.alix.place}/${k.alix.scene} · ${k.alix.doing} | delphine ${k.delphine.place}/${k.delphine.scene} | dev ${k.dev.place}/${k.dev.scene} · ${k.dev.doing} | nick ${k.nick.place}/${k.nick.scene}`);
check(k.alix.place === 'kin' && k.delphine.place === 'kin' && k.alix.scene === 'dune_club', 'Alix and Maman at the window table at Ondine on Wednesday');
check(k.dev.place === 'kin' && k.nick.place === 'kin' && k.dev.scene === 'linden_club', 'Dev at Linden Hill with Nick Ashby on Wednesday');
// Grant's Wednesday dinner, Lola at the foot of the table
await goTo(dW + 2, 20.4); k = await look(['grant', 'lola']); const guests = await ev(() => __game.kin.debug.diners('grant_business'));
console.log(`  Wed 8:25pm grant ${k.grant.place} (${k.grant.occ}) · ${k.grant.doing} | lola ${k.lola.place} (${k.lola.outfit}) · ${k.lola.doing} | at the table: ${guests.join(', ')}`);
check(k.grant.place === 'kin' && k.lola.place === 'kin' && guests.length >= 4, 'Grant\'s business dinner: Grant, Lola as hostess, and his guests at the table');
check(/Hostess/.test(k.lola.doing) && /night|formal/.test(k.lola.occ), 'Lola dressed for the evening, and Who\'s this says: hostess at Grant\'s dinner');
await ev(() => { const G = __game; G.place(G.me(), 'halloway_house', 24, 15); }); await wait(2500);
for (let i = 0; i < 6; i++) { const bs = await ev(() => [...document.querySelectorAll('.dlg:not(.off) .choices button, .dlg:not(.off) [data-k]')].map(b => b.textContent)); if (bs.some(t => /Stay where you are/.test(t))) { await ev(() => [...document.querySelectorAll('.dlg:not(.off) .choices button, .dlg:not(.off) [data-k]')].find(b => /Stay where you are/.test(b.textContent))?.click()); break; } await wait(1000); }
await wait(4500); await shot('lola-hosting'); await wait(3000); await closeAll();
// Max in the booth at Saint (Thursday, eleven at night)
await goTo(dW + 3, 23); k = await look(['max', 'dex']); console.log(`  Thu 11pm max ${k.max.place} ${k.max.act} ${k.max.outfit} [${k.max.occ} · ${k.max.look}] · ${k.max.doing} | dex ${k.dex.place}`);
check((k.max.place === 'saint_booth' && k.max.look === 'decks' && /DJ booth|booth at Saint/.test(k.max.doing) && k.max.for.includes('work')) || (k.max.sick && k.dex.place === 'saint_booth'), `Max in the booth at Saint, headphones on, dressed for the booth${k.max.sick ? ' (off sick tonight: Dex has the booth)' : ''}`);
await ev(() => { const G = __game; G.place(G.me(), 'saint', 11, 6); G.me().face = 'up'; }); await wait(4500); await shot('max-booth'); await wait(5000);
await p.screenshot({ path: S + 'max-booth-close.png', clip: { x: 340, y: 40, width: 600, height: 380 } }); console.log('  shot ' + S + 'max-booth-close.png');
// the Benefit committee (Thursday at four): Alix and Margaret at the dining table
await goTo(dW + 10, 16.4); k = await look(['alix', 'margaret', 'cordelia']); const cm = await ev(() => __game.kin.debug.diners('benefit'));
console.log(`  Thu 4:25pm alix ${k.alix.place}/${k.alix.scene} · ${k.alix.doing} | margaret ${k.margaret.place} · ${k.margaret.doing} | the committee: ${cm.join(', ')}`);
check(k.alix.place === 'kin' && k.margaret.place === 'kin' && k.alix.scene === 'grand_dune', 'Margaret\'s Benefit committee at the dining table at Grand Dune, Alix on it');
check(/Benefit committee/.test(k.alix.doing) && /Benefit committee/.test(k.margaret.doing), 'Who\'s this: "On the Benefit committee"');
await ev(() => __game.setSeason('summer'));

// ============================================================== 4. photographs of the day's work
console.log('\n== 4. at work, photographed ==');
const dP = await ev(() => { const G = __game, st = G.state, save = st.time; let d = Math.ceil((G.clock.dayIndex() + 1) / 7) * 7; // a Monday when nobody photographed is off sick
  for (let k = 0; k < 8; k++, d += 7) { st.time = d * 1440 + 600; const ok = ['isla', 'celeste', 'coco', 'harper', 'remy'].every(id => !G.wants.sick(G.people[id])); if (ok) break; } st.time = save; return d; });
const photo = async (name, d, h, scene, x, y, who, face = 'up') => { await goTo(d, h); await wait(300); const q = (await look([who]))[who]; await ev(([s, x, y, f]) => { const G = __game; G.place(G.me(), s, x, y); G.me().face = f; G.me().pose = 'stand'; }, [scene, x, y, face]); await wait(2600); await closeAll(); console.log(`  ${name}: ${who} ${q.place} ${q.act} ${q.pose}/${q.outfit} [${q.occ}${q.look ? ' · ' + q.look : ''}] · ${q.doing}`); await shot(name); return q; };
let q = await photo('isla-barre', dP, 8.75, 'barn_studio', 8, 7, 'isla'); check(q.place === 'barn_studio' && /barre|train/.test(q.act) && q.occ === 'sport', 'Isla at the barre, in her practice clothes');
q = await photo('celeste-atelier', dP, 10, 'atelier', 7, 7, 'celeste'); check(q.place === 'atelier' && q.outfit === 'atelier_smock', 'Celeste at the atelier in her smock');
q = await photo('coco-casting', dP, 10.5, 'model_house', 16, 15, 'coco'); check(q.place === 'model_studio' && q.occ === 'work', 'Coco at a casting at the model house');
q = await photo('harper-law-office', dP, 11, 'law_office', 5, 8, 'harper'); check(q.place === 'law_office' && /work|write/.test(q.act) && q.occ === 'work', 'Harper at the clerk\'s desk at Ellery & Pratt, dressed for the office');
// talk to her there: the duty in her words
await ev(() => { const G = __game, h = G.people.harper, m = G.me(); G.social.rel('harper', m.id).f = 45; G.social.rel('harper', m.id).met = true; G.social.rel(m.id, 'harper').met = true; G.state.own.said['dt:harper'] = -1e9; G.ui.close(); G.social.talk(h); }); await wait(900);
const ht = await readAll(); console.log('  Harper at the office:', ht.slice(0, 300)); check(/office until six|take a number|forty feet of sand/i.test(ht), 'Harper talks about the office when you talk to her there'); await shot('harper-talk'); await closeAll();
// the Now card (someone you like, where they are) and the People panel's words
await ev(() => { const G = __game; G.social.rel('harper', G.me().id).f = 70; G.social.rel(G.me().id, 'harper').f = 70; G.place(G.me(), 'hardware', 4, 6); }); await wait(1500);
const nl = await ev(() => __game.ease.lines().map(l => `${l.k}: ${l.t} · ${l.s}`)); console.log('  Now card:', nl.join(' | ')); check(nl.some(l => /^farharper/.test(l) && /At the law office until 6pm|Clerking at Ellery & Pratt until 6pm/.test(l)), 'the Now card: "Harper: … · At the law office until 6pm"');
await ev(() => { const G = __game; G.relations?.open ? G.relations.open('all', 'harper') : G.ui.openPeople(); }); await wait(900);
const pp = await ev(() => document.querySelector('.layer .panel')?.innerText || ''); console.log('  People panel:', pp.replace(/\n+/g, ' / ').slice(0, 260)); check(/until 6pm/.test(pp), 'the People panel says what she is doing, and until when'); await shot('people-harper'); await closeAll();
q = await photo('remy-lifeguard-chair', dP, 12, 'east_end', 85, 100, 'remy'); check(q.place === 'lifeguard_chair' && q.pose === 'sit' && q.occ === 'swim', 'Remy up in the lifeguard chair, in her reds');

// ============================================================== 5. playing Harper for a day
console.log('\n== 5. Harper for a day: the reminders, a duty kept, one skipped ==');
const dH = await ev(() => Math.ceil((__game.clock.dayIndex() + 1) / 7) * 7 + 1); // a Tuesday
await goTo(dH, 6.6); await ev(() => { const G = __game; G.switchTo('harper'); const sc = G.scene('gd_pool_house'), bd = sc.spots[G.me().def.home.bed]; G.place(G.me(), 'gd_pool_house', bd[0], bd[1] + 2); G.calm.reset(); }); await wait(4000); await closeAll();
let now = await ev(() => __game.ease.lines().map(l => `${l.t} · ${l.s}`)); console.log('  6:36am Now:', now.join(' | ')); check(now.some(l => /Professor Adler/.test(l) && /7am/.test(l)), 'the Now card: law with Professor Adler at seven (you\'re here)');
await pass(40, 20); now = await ev(() => __game.ease.lines().map(l => `${l.t} · ${l.s} · ${l.a || ''}`)); console.log('  7:16am Now:', now.join(' | ')); check(now.some(l => /Professor Adler/.test(l) && /until 9:30am/.test(l)), 'the Now card: law with Professor Adler until half nine, Stay to the end');
// stay home for the tutor (the hour's bookkeeping needs her there)
await pass(140, 20);
const tut = await ev(d => __game.state.own.duty[`harper:tutor:${d}`], dH); console.log('  the tutor:', JSON.stringify(tut)); check(tut?.end && tut.min >= 70, 'law with the tutor, kept (she was at her desk at home)');
now = await ev(() => __game.ease.lines().map(l => `${l.t} · ${l.s} · ${l.a || ''}`)); console.log('  9:36am Now:', now.join(' | ')); check(now.some(l => /Clerking at Ellery & Pratt/.test(l) && /Go/.test(l)), 'the Now card: clerking at Ellery & Pratt at ten, with Go');
await ev(() => __game.ui.openJournal('own')); await wait(800); const jr = await ev(() => document.querySelector('.layer .panel')?.innerText || ''); await shot('harper-expected'); await closeAll();
console.log('  What\'s expected:', jr.replace(/\n+/g, ' / ').slice(0, 360)); check(/What.s expected/.test(jr) && /Clerking at Ellery & Pratt/.test(jr) && /kept/.test(jr), 'the Journal: what\'s expected today, the tutor kept');
// the beach instead of the office
const rel0 = await ev(() => (() => { const r = __game.arcs?.repOf?.('harper'); return r ? Object.values(r.c).reduce((a, c) => a + (c.reliable || 0), 0) : null; })());
await ev(() => { const G = __game; G.place(G.me(), 'east_end', 70, 103); }); await wait(1500);
await pass(510, 30);
const clk = await ev(d => __game.state.own.duty[`harper:clerk:${d}`], dH); console.log('  the law office:', JSON.stringify(clk)); check(clk?.end && clk.min < 60, 'Ellery & Pratt, skipped');
await wait(2500); const note = await ev(() => { const G = __game, n = G.notes.box().find(n => n.away === 'ellery'); return n ? n.text : ''; }); console.log('  a note:', note.replace(/\n+/g, ' / '));
check(/Miss Vanderhalte/.test(note) && /J\.E\./.test(note), 'a note from Mr Ellery about the empty desk');
const inner = await ev(() => window.__inner.filter(t => / Harper: /.test(t))); console.log('  Harper thought:\n    ' + inner.slice(-8).join('\n    ')); check(inner.some(t => /law office at ten|Professor Adler|Ellery/.test(t)) || clk?.nudged, 'a gentle thought beforehand (once, in her voice, when the moment is free)');
const page = await ev(() => __game.own.debug.page('harper')); console.log('  diary so far:', page); check(/Missed the law office/.test(page), 'the diary: the missed office in her words');
const rel1 = await ev(() => (() => { const r = __game.arcs?.repOf?.('harper'); return r ? Object.values(r.c).reduce((a, c) => a + (c.reliable || 0), 0) : null; })()); console.log('  reliable:', rel0, '->', rel1); if (rel0 != null && rel1 != null) check(rel1 < rel0, 'the town\'s view of her as reliable dips');
await ev(() => __game.ui.openJournal('own')); await wait(800); await shot('harper-diary'); await closeAll();

console.log(`\n${oks} ok, ${fails.length} FAIL${fails.length ? ':\n  ' + fails.join('\n  ') : ''}`);
const said = await ev(() => window.__said.filter(t => /Right\. The hem|Morning|Hello, bar|Bonjour, barre|Good morning/.test(t))); if (said.length) console.log('  arriving words overheard:', said.slice(0, 6).join(' | '));
console.log(errs.length ? 'ERRORS:\n  ' + [...new Set(errs)].slice(0, 20).join('\n  ') : 'no errors');
await b.close();
