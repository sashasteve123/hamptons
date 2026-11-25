// Lore play-test: raise closeness with a few people (cheats), ask about their lives day after day, screenshot the
// chapters, check they're told in order and once; the gossip menu's "What do you think of…"; a background life;
// a memory while playing someone. Serve the repo root on 8765 (README.md here).
import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/')('playwright');
const S = '/tmp/claude-0/-home-user/6baf35b6-edd4-5081-b216-fd84a6495f4c/scratchpad/lore/';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('http://127.0.0.1:8765/dist/hamptons/index.html#debug'); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(3000); await p.evaluate(() => __game.moment?.(0, 0, 1, 1));
let fails = 0; const bad = m => { fails++; console.log('FAIL', m); };
// every line of the box, clicking "more" until the choices show
async function read() { const out = []; for (let k = 0; k < 12; k++) { const t = await p.evaluate(() => { const d = document.querySelector('.dlg'); if (!d || d.classList.contains('off')) return null; return { who: d.querySelector('.who')?.textContent, text: d.querySelector('.txt p')?.textContent, more: !!d.querySelector('.more'), choices: [...d.querySelectorAll('[data-k]')].map(b => b.textContent) }; });
  if (!t) break; out.push(t); if (!t.more) break; await p.evaluate(() => document.querySelector('.dlg .more').click()); await p.waitForTimeout(120); } return out; }
const click = label => p.evaluate(l => { const b = [...document.querySelectorAll('.dlg [data-k]')].find(b => b.textContent === l || b.textContent.startsWith(l)); if (!b) return false; b.click(); return true; }, label);
// put someone beside you, make you close, open the talk
async function talkTo(id, f = 85, r = 0) {
  await p.evaluate(([id, f, r]) => { const G = __game, me = G.me(), n = G.people[id]; G.ui.close(); G.state.callWith = null;
    n.scene = me.scene; n.x = me.x + 20; n.y = me.y; n.pose = 'stand'; n.follow = null; n.drunk = 0; n.mood = 70;
    const R = G.social.rel(id, me.id), M = G.social.rel(me.id, id); R.f = Math.max(R.f, f); M.f = Math.max(M.f, f); R.r = Math.max(R.r, r); R.met = M.met = 1;
    G.town?.debug && (G.state.town ||= {}); G.social.talk(n); }, [id, f, r]);
  await p.waitForTimeout(250); await read(); // past the greeting
  // a dilemma may come up first (ARCS): put it off ("Not now"), and the talk goes on; anything else (the town's news), the menu as Back gives it
  await p.evaluate(id => { const G = __game, n = G.people[id], bs = [...document.querySelectorAll('.dlg [data-k]')]; const nn = bs.find(b => b.textContent === 'Not now'); if (nn) { nn.click(); return; } if (!bs.some(b => b.textContent === 'Chat')) G.ui.converse(n, 'smile', [n.name], G.social.menu(n)); }, id); await p.waitForTimeout(150); await read();
}
const nextOf = id => p.evaluate(id => __game.lore.debug.next(id), id);
const heard = id => p.evaluate(id => __game.lore.debug.heard(id), id);
const tellers = ['celeste', 'luke', 'harper', 'remy', 'dev', 'tatiana'];
const log = {};
for (const id of tellers) log[id] = [];
// day by day: each asks once (twice if the chapter is told best elsewhere: the hint, then the story)
for (let day = 0; day < 8; day++) {
  for (const id of tellers) {
    await talkTo(id, 85, 50); const before = await heard(id), due = await nextOf(id);
    if (!(await click('Ask about their life'))) { bad(id + ' no Ask choice: ' + await p.evaluate(() => document.querySelector('.dlg').textContent.slice(0, 200))); continue; }
    await p.waitForTimeout(200); let said = await read();
    if (due && due.where && (await heard(id)) === before) { // they said where it's told best; ask again, anywhere
      log[id].push('(hint) ' + said.map(x => x.text).join(' / ')); await talkTo(id, 85, 50); await click('Ask about their life'); await p.waitForTimeout(200); said = await read(); }
    const after = await heard(id);
    if (due && after !== due.i + 1) bad(`${id} day ${day}: expected chapter ${due.id} (#${due.i}) told, heard=${after}`);
    if (!due && after !== before) bad(`${id} day ${day}: told something with nothing due`);
    if (due) { log[id].push(`#${due.i} ${due.id}: ` + said.map(x => x.text).join(' / ').slice(0, 160));
      if (day < 2 || id === 'celeste') await p.screenshot({ path: `${S}lore-${id}-${due.i}.png` });
      const last = said.at(-1); if (last?.choices?.length && !last.choices.includes('Goodbye')) { await click(last.choices[0]); await p.waitForTimeout(200); const ans = await read(); log[id].push('  reply: ' + ans.map(x => x.text).join(' / ').slice(0, 140)); } }
    // asking again the same day: no new chapter
    await talkTo(id, 85, 50); await click('Ask about their life'); await p.waitForTimeout(150); await read();
    if ((await heard(id)) !== after) bad(`${id} day ${day}: a second chapter the same day`);
  }
  await p.evaluate(() => { const G = __game; G.state.time += 1440; G.ui.close(); });
}
for (const id of tellers) { console.log('==', id, 'heard', await heard(id)); for (const l of log[id]) console.log('  ', l); }
// order: heard counts only ever went up by one (checked above); all told by the end for the patient ones
// what do you think of…
await talkTo('celeste', 60); await click('Gossip'); await p.waitForTimeout(150); await read();
if (!(await click('What do you think of'))) bad('no What do you think of'); await p.waitForTimeout(150); await read();
await click('Theo Vanderhalte'); await p.waitForTimeout(150); const op = await read(); console.log('opinion:', op.map(x => x.text).join(' / '));
await p.screenshot({ path: S + 'lore-opinion.png' });
if (!op.some(x => /Theo/.test(x.text || ''))) bad('opinion did not show');
// a background life
await talkTo('dot', 40); await click('Ask about their life'); await p.waitForTimeout(150); const bg1 = await read(); console.log('dot:', bg1.map(x => x.text).join(' / '));
await talkTo('vincent', 40); await click('Ask about their life'); await p.waitForTimeout(150); const bg2 = await read(); console.log('vincent:', bg2.map(x => x.text).join(' / '));
await p.screenshot({ path: S + 'lore-bg.png' });
// old saves: no lore state is fine
const fresh = await p.evaluate(() => { const G = __game; const keep = G.state.lore; delete G.state.lore; const n = G.lore.debug.heard('celeste'); G.state.lore = keep; return n; });
if (fresh !== 0) bad('no state should mean nothing heard');
// playing as: a memory comes back (Luke, alone in his room)
await p.evaluate(() => { const G = __game; G.ui.close(); G.switchTo('luke'); });
await p.waitForTimeout(800);
const mem = await p.evaluate(() => { const G = __game, me = G.me(); G.moment?.(0, 0, 1, 1); for (const q of Object.values(G.people)) if (q !== me && q.scene === me.def.home.scene) q.scene = 'east_end'; G.place(me, me.def.home.scene, 5, 4); G.ui.close();
  const L = []; const o = G.inner; G.inner = t => { L.push(t); o(t); }; G.lore.debug.recall(); G.inner = o; return L; });
console.log('luke remembers:', mem); await p.waitForTimeout(600); await p.screenshot({ path: S + 'lore-recall.png' });
if (!mem.length) bad('no memory while playing Luke at home');
console.log(fails ? fails + ' FAILS' : 'all checks passed');
console.log(errs.length ? 'ERRORS ' + [...new Set(errs)].join('\n') : 'no errors'); await b.close();
