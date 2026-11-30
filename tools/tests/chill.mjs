// CHILL sample: Theo talks to Alix at the beach, then Alix to Celeste by Le Bleu; a shot per beat (deviceScaleFactor 2).
// Serve the repo on :8765, then: node tools/tests/chill.mjs <outdir> <tag> [shown|spoken]
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
const [, , OUT, TAG = 'x', MODE = ''] = process.argv;
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('http://127.0.0.1:8765/dist/hamptons/#debug'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(1500); await p.click('[data-s]'); await p.waitForTimeout(3000);
const ev = (f, a) => p.evaluate(f, a), wait = ms => p.waitForTimeout(ms);
await ev(m => { const G = __game; G.endMoment?.(); G.ui.close(); G.setSeason?.('summer'); if (m) { G.state.settings ||= {}; G.state.settings.talk = m; } }, MODE);
const box = () => ev(() => { const d = document.querySelector('.dlg'); if (!d || d.classList.contains('off')) return null; return d.innerText.replace(/\s+/g, ' ').slice(0, 400); });
const click = l => ev(l => { const b = [...document.querySelectorAll('.dlg [data-k]')].find(b => b.textContent.startsWith(l) || b.textContent.includes(l)); if (!b) return false; b.click(); return true; }, l);
async function setup(meId, npcId, o) {
  await ev(([meId, npcId, o]) => { const G = __game; G.ui.close(); if (G.me().id !== meId) G.switchTo(meId); }, [meId, npcId, o]); await wait(1500);
  await ev(([meId, npcId, o]) => { const G = __game; G.endMoment?.(); G.ui.close(); const me = G.me(), n = G.people[npcId]; G.jumpTo(o.hour);
    const pl = G.places[o.place], sc = G.scene(pl.scene), s0 = pl.spots?.[0], t = Array.isArray(s0) ? s0 : sc.spots?.[s0]; G.place(me, pl.scene, t[0] + (o.dx ?? 3), t[1] + (o.dy ?? 2)); G.ui.inner && (G.ui._q = 0);
    n.scene = me.scene; n.x = me.x + 22; n.y = me.y; n.pose = 'stand'; n.follow = null; n.hold = 'shot'; n.face = 'left'; n.drunk = 0; n.mood = 75; n.goal = null; n.path = null; me.dir = 'right';
    const R = G.social.rel(npcId, me.id), M = G.social.rel(me.id, npcId); R.f = M.f = o.f; R.r = M.r = o.r || 0; R.met = M.met = 1; delete (G.state.converse || {}).top?.[npcId]; delete (G.state.converse || {}).last;
    G.state.converse && (G.state.converse.last = {}); }, [meId, npcId, o]);
  await wait(1200);
}
const advance = async () => { for (let k = 0; k < 6; k++) { const m = await ev(() => { const b = document.querySelector('.dlg .more'); if (b) { b.click(); return 1; } return 0; }); if (!m) break; await wait(250); } };
async function step(name, label) {
  if (label) { await advance(); const ok = await click(label); if (!ok) console.log('  no choice', label); }
  await wait(900); await ev(() => document.querySelector('.inner')?.classList.add('off')); /* the switch's own opening thought, not part of the talk */ let t = await box(), k = 0; console.log(`${name}: ${t}`); await p.screenshot({ path: `${OUT}/${TAG}-${name}.png` });
  while (await ev(() => !!document.querySelector('.dlg .more'))) { await ev(() => document.querySelector('.dlg .more').click()); await wait(300); k++; t = await box(); console.log(`  ${name}+${k}: ${t}`); if (k > 5) break; }
}
const talk = id => ev(id => { const G = __game; G.social.talk(G.people[id]); }, id);
const back = id => ev(id => { const G = __game, n = G.people[id]; G.ui.close(); G.social.talk(n); }, id);
// 1. Theo talks to Alix, the beach, late afternoon
await setup('theo', 'alix', { place: 'beach', hour: 17.5, f: 45, r: 20 });
await talk('alix'); await step('alix-0-story');
await advance(); await click('Not now'); await wait(300); await back('alix'); await step('alix-1-hello');
await step('alix-2-chat', 'Chat');
await back('alix'); await step('alix-3-compliment', 'Compliment');
await back('alix'); await step('alix-4-life', 'Ask about their life');
await back('alix'); await step('alix-5-joke', 'Tell a joke');
await back('alix'); await advance(); await click('More…'); await wait(200); await click('Romance…'); await wait(400); await advance(); await click('Flirt'); await wait(400); await step('alix-6-flirt', 'Make her laugh');
// 2. Alix talks to Celeste, Le Bleu at lunch
await setup('alix', 'celeste', { place: 'le_bleu', hour: 13, f: 60 });
await talk('celeste'); await step('celeste-1-hello');
await step('celeste-2-chat', 'Chat');
await back('celeste'); await step('celeste-3-compliment', 'Compliment');
await back('celeste'); await step('celeste-4-life', 'Ask about their life');
await back('celeste'); await step('celeste-5-joke', 'Tell a joke');
console.log(errs.length ? 'ERRORS:\n' + [...new Set(errs)].slice(0, 10).join('\n') : 'no errors');
await b.close();
