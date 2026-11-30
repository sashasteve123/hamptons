// CHILL sweep: every talk action, several people, places and stances, in Shown mode; prints each box and flags slips
// (a placeholder left in, an empty box, "undefined", a box with no shown line and no quote, a page you'd have to page through).
// Serve the repo on :8765, then: node tools/tests/chill-sweep.mjs [shown|spoken] [outdir for a few shots]
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
const MODE = process.argv[2] || 'shown', OUT = process.argv[3];
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: OUT ? 2 : 1 });
const errs = []; p.on('pageerror', e => errs.push(e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 4).join(' | '))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('http://127.0.0.1:8765/dist/hamptons/#debug'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(3000);
const ev = (f, a) => p.evaluate(f, a), wait = ms => p.waitForTimeout(ms);
await ev(m => { const G = __game; G.endMoment?.(); G.ui.close(); G.setSeason?.('summer'); G.state.settings.talk = m; G.state.cheats.money = true; }, MODE);
const box = () => ev(() => { const d = document.querySelector('.dlg'); if (!d || d.classList.contains('off')) return null;
  return { shown: d.querySelector('.shown')?.textContent || '', quote: d.querySelector('.quote')?.textContent || '', p: d.querySelector('.txt > p:not(.shown):not(.quote)')?.textContent || '', chips: [...d.querySelectorAll('.chg i')].map(i => i.textContent).join(','), more: !!d.querySelector('.more'), ch: [...d.querySelectorAll('[data-k]')].map(b => b.textContent) }; });
const click = l => ev(l => { const b = [...document.querySelectorAll('.dlg [data-k]')].find(b => b.textContent === l || b.textContent.startsWith(l)); if (!b) return false; b.click(); return true; }, l);
let slips = 0, n = 0;
const show = (who, act, t) => { n++; if (!t) { console.log(`  ${who} ${act}: (no box)`); return; }
  const all = t.shown + ' ' + t.quote + ' ' + t.p, bad = [];
  if (/\{|\}|undefined|null|\[object/.test(all)) bad.push('placeholder'); if (!t.shown && !t.quote && !t.p) bad.push('empty'); if (t.more && MODE === 'shown') bad.push('pages');
  if (bad.length) slips++;
  console.log(`  ${bad.length ? '!! ' + bad.join(',') + ' ' : ''}${who} · ${act}: ${t.shown ? '<' + t.shown + '>' : ''}${t.quote ? ' “' + t.quote + '”' : ''}${t.p ? ' ' + t.p : ''}${t.chips ? ' [' + t.chips + ']' : ''}`); };
async function setup(meId, npcId, o) {
  if (await ev(() => __game.me().id) !== meId) { await ev(id => { __game.ui.close(); __game.switchTo(id); }, meId); await wait(1200); }
  await ev(([npcId, o]) => { const G = __game; G.endMoment?.(); G.ui.close(); const me = G.me(), n = G.people[npcId]; if (o.hour != null) G.jumpTo(o.hour);
    const pl = G.places[o.place], sc = G.scene(pl.scene), s0 = pl.spots?.[0], t = Array.isArray(s0) ? s0 : sc.spots?.[s0]; G.place(me, pl.scene, t[0] + (o.dx ?? 2), t[1] + (o.dy ?? 1));
    n.scene = me.scene; n.x = me.x + 22; n.y = me.y; n.pose = 'stand'; n.sitting = false; n.follow = null; n.drunk = 0; n.mood = o.mood ?? 70; n.goal = null; n.path = null; n.hold = 'sweep'; n.face = 'left'; me.dir = 'right';
    const R = G.social.rel(npcId, me.id), M = G.social.rel(me.id, npcId); R.f = M.f = o.f; R.r = M.r = o.r || 0; R.met = M.met = o.met ?? 1; if (o.dating) R.dating = M.dating = 1;
    G.state.converse && (G.state.converse.last = {}); G.state.chill && (G.state.chill.q = {}); }, [npcId, o]);
  await wait(500);
}
const talk = id => ev(id => { const G = __game; G.ui.close(); G.social.talk(G.people[id]); }, id);
async function act(who, path, label) { await talk(who); await wait(250); for (let k = 0; k < 3; k++) { const t = await box(); if (t?.ch.some(c => c === 'Goodbye' || c === 'Hang up')) break; if (t?.more) await ev(() => document.querySelector('.dlg .more').click()); else { const nv = t?.ch.find(c => /^(Not now|Never mind|Go on|Later)/.test(c)); if (nv) await click(nv); await talk(who); } await wait(200); }
  for (const l of path) { const ok = await click(l); if (!ok) { console.log(`  -- ${who}: no "${l}" (${((await box())?.ch || []).join(' | ').slice(0, 160)})`); return; } await wait(350); }
  show(who, label || path.join(' > '), await box()); }
const shot = async name => { if (!OUT) return; await ev(() => document.querySelector('.inner')?.classList.add('off')); /* a switch's opening thought isn't talk */ await p.screenshot({ path: `${OUT}/${MODE}-${name.replace(/\W+/g, '_').replace(/_$/, '')}.png` }); };
const hello = async (who, label) => { await talk(who); await wait(300); show(who, label || 'hello', await box()); await shot(`${who}-hello`); };
const CASES = [
  ['theo', 'alix', { place: 'beach', hour: 17.5, f: 45, r: 30 }],
  ['alix', 'celeste', { place: 'le_bleu', hour: 13, f: 60 }],
  ['alix', 'grant', { place: 'dune_club_bar', hour: 22, f: 20 }],
  ['alix', 'lola', { place: 'beach', hour: 10, f: -30 }],
  ['celeste', 'max', { place: 'main_street', hour: 11, f: 5, met: 0 }],
  ['alix', 'dot', { place: 'dots_diner', hour: 21, f: 5 }], // a background person: the diner's owner, a face Alix has known for years
];
for (const [meId, id, o] of CASES) {
  console.log(`== ${meId} with ${id} (${o.place}, ${o.hour}h, f ${o.f}${o.r ? ', r ' + o.r : ''}${o.met === 0 ? ', never met' : ''})`);
  await setup(meId, id, o); await hello(id);
  for (const path of [['Chat'], ['Chat'], ['Ask about their life'], ['Compliment them'], ['Tell a joke'], ['Gossip…', 'Ask for the latest'], ['Gossip…', 'Talk about someone…'], ['Buy them a drink'], ['Come along with me'], ['Part ways for now'], ['Romance…', 'Take a walk together'], ['Romance…', 'Hold hands'], ['Romance…', 'Flirt…', 'Make'], ['Quarrel…', 'Argue with them'], ['Quarrel…', 'Apologise'], ['Quarrel…', 'Call a truce'], ['Mention Sloane']]) {
    if (path[1] === 'Talk about someone…') { await act(id, path, 'Gossip > about'); const t = await box(); if (t) { const nm = t.ch.find(c => c !== 'Back'); if (nm) { await click(nm); await wait(300); show(id, 'Gossip > about ' + nm, await box()); await shot(`${id}-about`); } } continue; }
    await ev(([id, o]) => { const G = __game, m = G.me(), R = G.social.rel(id, m.id), M = G.social.rel(m.id, id); R.f = M.f = o.f; R.r = M.r = o.r || 0; G.people[id].mood = o.mood ?? 70; G.people[id].follow = /Part ways/.test(o._p) ? m.id : null; }, [id, { ...o, _p: path.join() }]); // the same footing for every action
    await act(id, path);
    await shot(`${id}-${path.at(-1)}`);
  }
}
console.log(`${n} boxes, ${slips} slips`); console.log(errs.length ? 'ERRORS:\n' + [...new Set(errs)].slice(0, 10).join('\n') : 'no errors');
await b.close();
