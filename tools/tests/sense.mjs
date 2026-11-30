// node tools/tests/sense.mjs [port] [outDir] [who,who:days,...]   "does this make sense?": plays a few days as several people
// (Alix, Lola, Harper, Max, Luke, a background girl), stopping at the hours of the day where they would be and where the
// crowd is, and checks what a player would see for nonsense:
//   - people standing inside furniture or walls, two people on one seat, one bed's sleepers on one pillow, asleep on the floor;
//   - swimwear away from the water, night things out of the house, a coat in a heatwave, formal wear on the sand at noon;
//   - awake crowds in shops and venues at 4am, a venue open with nobody serving;
//   - every line said, thought or shown: unfilled {placeholders}, undefined/NaN, the wrong hour ("good morning" at night,
//     "lunch" at midnight), the same line again and again, "X is here" when X isn't;
// and saves a screenshot at each stop (sense-<who>-d<day>-<hh>[-crowd].png). FAIL lines are clear nonsense; WARN lines are worth
// a look. Ends with "no errors" or the console errors.
import { createRequire } from 'module'; const { chromium } = createRequire('/home/user/three-cities/tools/')('playwright');
import fs from 'fs';
const PORT = process.argv[2] || '8765', DIR = (process.argv[3] || '/tmp/claude-0/-home-user/6baf35b6-edd4-5081-b216-fd84a6495f4c/scratchpad/sense').replace(/\/$/, '');
const WHO = (process.argv[4] || 'alix:2,lola,harper,max,luke,lacey').split(',').map(s => { const [id, d] = s.split(':'); return { id, days: +(d || 1) }; });
const HOURS = (process.env.HOURS || '1,4,7.5,10,12.5,15.5,18,20.5,23').split(',').map(Number);
fs.mkdirSync(DIR, { recursive: true });
const b = await chromium.launch(); const errs = []; let fails = 0, warns = 0; const seen = new Set();
const FAIL = (s) => { if (seen.has(s)) return; seen.add(s); fails++; console.log('FAIL ' + s); }, WARN = (s) => { if (seen.has(s)) return; seen.add(s); warns++; console.log('WARN ' + s); };

for (const { id: who, days } of WHO) {
  const p = await b.newPage({ viewport: { width: 1280, height: 760 } });
  p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' '))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
  await p.goto(`http://127.0.0.1:${PORT}/dist/hamptons/#debug`); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(1500); await p.click('[data-s]', { timeout: 90000, noWaitAfter: true }); await p.waitForTimeout(3000);
  await p.evaluate(who => { const G = window.__game; G.endMoment?.(); if (G.me().id !== who) G.switchTo(who); G.state.settings.dayMinutes = 20; G.state.settings.names = 'near';
    const L = window.__lines = [], stamp = () => ({ t: Math.round(G.state.time), h: G.clock.hour(), scene: G.here() });
    G.on('bubble', b0 => { if (b0?.text) L.push({ k: 'say', who: b0.p?.id, to: G.me().id, text: String(b0.text), ...stamp() }); return undefined; }, { priority: -99, name: 'sense' });
    G.on('innerShow', t => { if (t) L.push({ k: 'inner', who: G.me().id, text: String(t), ...stamp() }); return undefined; }, { priority: -99, name: 'sense' });
    for (const o of [G.ui, G]) { const t0 = o.toast; o.toast = (...a) => { L.push({ k: 'toast', who: null, text: String(a[0] ?? '').replace(/<[^>]+>/g, ''), ...stamp() }); return t0.apply(o, a); }; }
    const b0 = G.ui.banner; G.ui.banner = (t, s) => { const m = String(s || '').match(/(?:^| · )([^·]*) (?:is|are) here$/), names = m ? m[1].split(/, | and /).filter(n => n !== 'others') : []; window.__banner = { names, scene: G.here(), text: [t, s].filter(Boolean).join(' · ') }; L.push({ k: 'banner', who: null, text: [t, s].filter(Boolean).join(' · '), ...stamp() }); return b0(t, s); };
  }, who);
  const start = await p.evaluate(() => window.__game.clock.dayIndex());
  for (let d = 0; d < days; d++) for (const h of HOURS) {
    for (const crowd of [false, true]) {
      if (crowd && ![10, 12.5, 18, 20.5, 23, 1].includes(h)) continue;
      const at = await p.evaluate(({ h, crowd, d, start }) => { const G = window.__game, m = G.me();
        if (!crowd) { while (G.clock.dayIndex() < start + d) G.skip(1440); G.jumpTo(h); }
        G.ui.close?.(); document.querySelectorAll('.toast').forEach(e => e.remove());
        let sc, x, y;
        if (crowd) { const n = {}; for (const q of Object.values(G.people)) if (q.scene && !q.playing && q.pose !== 'sleep' && q.scene !== m.scene) n[q.scene] = (n[q.scene] || 0) + 1; sc = Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0]; if (!sc) return null;
          const qs = Object.values(G.people).filter(q => q.scene === sc && q.pose !== 'sleep'); const q = qs[Math.floor(qs.length / 2)]; x = Math.floor(q.x / 16); y = Math.floor(q.y / 16) + 2; }
        else { const r = G.routineNow(m), g = G.life.spotFor(m, r.place, r.act); if (!g) return null; sc = g.scene; x = g.x; y = g.y + (g.pose === 'sleep' ? 2 : 1); }
        const S = G.scene(sc); if (S) { const ok = (a, b) => S.solid[b]?.[a] === false; if (!ok(x, y)) { outer: for (let r = 1; r < 8; r++) for (const [dx, dy] of [[0, r], [r, 0], [-r, 0], [0, -r], [r, r], [-r, r]]) if (ok(x + dx, y + dy)) { x += dx; y += dy; break outer; } } }
        G.place(m, sc, x, y); m.pose = 'stand'; return { sc, x, y, clock: G.clock.clockStr?.() + ' ' + G.clock.weekday() }; }, { h, crowd, d, start });
      if (!at) continue;
      await p.waitForTimeout(5200);
      const rep = await p.evaluate(({ h }) => { const G = window.__game, m = G.me(), out = { fail: [], warn: [] }, F = s => out.fail.push(s), W = s => out.warn.push(s);
        const tile = q => [Math.floor(q.x / 16), Math.floor((q.y - 4) / 16)], name = q => q.id + (q.core ? '' : `(${q.def.role || 'bg'})`);
        const SWIMK = new Set(['swimsuit']), SWIMT = new Set(['bikini', 'bandeau', 'swim_shorts']);
        const swimOnly = o => { const L = o?.layers || []; const swim = L.some(l => SWIMK.has(l.k) || ((l.k === 'top' || l.k === 'bottom') && SWIMT.has(l.type))); const cover = L.some(l => l.k === 'dress' || l.k === 'outer' || (l.k === 'top' && !SWIMT.has(l.type)) || (l.k === 'bottom' && !SWIMT.has(l.type))); return swim && !cover; };
        const WET = new Set(['sand', 'ocean', 'sea', 'shallows', 'water', 'pool', 'dune', 'boardwalk', 'dock', 'surf', 'bay', 'pond', 'terrace']);
        const COAT = new Set(['coat', 'overcoat', 'fur', 'shearling', 'puffer', 'quilted', 'peacoat', 'polo_coat']);
        const heat = G.state.weather === 'heat' || (G.weatherNow?.heat || 0) > .6, hour = G.clock.hour();
        const homeOf = q => { const s = q.def.home?.scene, sc = G.scene(s); return new Set([s, sc?.home?.building, ...(Object.values(G.people).filter(o => o.def.home?.scene && G.scene(o.def.home.scene)?.home?.building && G.scene(o.def.home.scene).home.building === sc?.home?.building).map(o => o.def.home.scene))].filter(Boolean)); };
        const seats = {};
        for (const q of Object.values(G.people)) { if (!q.scene || q.playing) continue; const sc = G.scene(q.scene); if (!sc) continue; const [tx, ty] = tile(q), o = G.outfitOf(q), g = q.goal || {}, where = `${q.scene} ${tx},${ty}`;
          if (!q.moving && ['stand', 'dance'].includes(q.pose) && sc.solid[ty]?.[tx] && !q.hold && !q.extra) W(`${name(q)} stands inside something at ${where} (${q.pose}, ${g.act || '-'})`);
          if (!q.moving && q.pose === 'sleep' && !sc.outdoor && sc.solid[ty]?.[tx] === false) F(`${name(q)} asleep on the floor at ${where} (not on a bed)`);
          if (!q.moving && ['sit', 'lie', 'sleep'].includes(q.pose)) { const k = q.scene + ':' + Math.round(q.x / 4) + ':' + Math.round(q.y / 4); (seats[k] ||= []).push(q); }
          if (swimOnly(o)) { const gr = sc.outdoor ? sc.ground?.[ty]?.[tx] : null, ok = sc.outdoor ? WET.has(gr) || /beach|pool|swim|sea|surf/.test(g.place || '') : (homeOf(q).has(q.scene) || /pool|bath|spa|swim/.test((g.place || '') + (g.act || '')) || sc.objects?.some(x => x.t === 'pool' || x.t === 'tub') && /bath|swim/.test(g.act || ''));
            if (!ok) F(`${name(q)} in swimwear only (${o.id}) at ${where} (${g.place || '-'}, ${g.act || '-'}${sc.outdoor ? ', on ' + gr : ''})`); }
          if ((o?.for || []).length === 1 && o.for[0] === 'sleep' && q.pose !== 'sleep' && !homeOf(q).has(q.scene) && !(q.def.home?.spareIn && q.scene === q.def.home.spareIn)) F(`${name(q)} in night things (${o.id}) out at ${where} (${g.place || '-'}, ${g.act || '-'})`);
          if (heat && (o?.layers || []).some(l => l.k === 'outer' && COAT.has(l.type))) W(`${name(q)} in a coat (${o.id}) in the heat at ${where}`);
          if (sc.outdoor && hour >= 10.5 && hour < 16 && (o?.for || []).includes('formal') && !(o.for || []).includes('day') && WET.has(sc.ground?.[ty]?.[tx]) && !G.nights?.live?.()) W(`${name(q)} in formal wear (${o.id}) on the ${sc.ground[ty][tx]} at noon`);
          if ((hour >= 3 && hour < 5.5) && !q.moving && q.pose !== 'sleep' && !sc.outdoor && !homeOf(q).has(q.scene) && !/work|cook|night|sleep/.test(g.act || '') && !/sleep/.test(G.routineNow(q).act)) W(`${name(q)} up at ${G.clock.clockStr?.()} in ${q.scene} (${g.place || '-'}, ${g.act || '-'})`);
        }
        for (const L of Object.values(seats)) { if (L.length < 2) continue; const sl = L.filter(q => q.pose === 'sleep'); if (sl.length === L.length && sl.length === 2 && sl[0].def.home?.scene === sl[1].def.home?.scene) { F(`${L.map(name).join(' + ')} asleep on one pillow in ${L[0].scene}`); continue; }
          F(`${L.map(name).join(' + ')} on one seat in ${L[0].scene} at ${tile(L[0]).join(',')} (${L.map(q => q.pose).join('/')})`); }
        // the banner said who is here: are they?
        const B = window.__banner; if (B && B.scene === G.here()) { for (const n of B.names) { const q = Object.values(G.people).find(o => o.short === n && o.scene === G.here()); if (!q) W(`the banner said "${B.text}" but ${n} isn't here`); } window.__banner = null; }
        // venues open with nobody serving (in the scene you're in)
        for (const d of G.venues?.defs || []) { if (d.scene !== G.here() || !G.venues.openAt(d) || !(d.staff?.length || d.roles?.length)) continue; if (!G.venues.staffOf(d).length && !G.venues.keeperOf?.(d)) W(`${d.name || d.id} is open at ${G.clock.clockStr?.()} and nobody is serving (${d.scene})`); }
        return out; }, { h });
      for (const s of rep.fail) FAIL(`[${who} ${at.clock}] ${s}`); for (const s of rep.warn) WARN(`[${who} ${at.clock}] ${s}`);
      const f = `${DIR}/sense-${who}-d${d + 1}-${String(Math.floor(h)).padStart(2, '0')}${crowd ? '-crowd' : ''}.png`; await p.screenshot({ path: f });
      console.log(`  ${who} ${at.clock} at ${at.sc} ${at.x},${at.y}${crowd ? ' (the crowd)' : ''}  ${f}`);
    }
  }
  // ---- every line: placeholders, broken values, the hour, repeats, "is here" ----
  const L = await p.evaluate(() => window.__lines);
  const TIME = [
    [/\bgood morning\b/i, h => h >= 4 && h < 12.5], [/\bgood afternoon\b/i, h => h >= 12 && h < 18.5], [/\bgood evening\b/i, h => h >= 16.5 || h < 2], [/\bgood ?night\b/i, h => h >= 19 || h < 6],
    [/\b(this morning)\b/i, h => h >= 4 && h < 14], [/\b(this afternoon)\b/i, h => h < 19 && h >= 6], [/\b(tonight)\b/i, h => h >= 10 || h < 4],
    [/\b(breakfast)\b/i, h => h >= 5 && h < 13], [/\b(lunch|lunching)\b/i, h => h >= 9 && h < 17], [/\bmidnight\b/i, () => true], [/\b(sunrise|dawn)\b/i, () => true],
    [/\b(noon|midday)\b/i, h => h >= 7 && h < 18], [/\bsunset\b/i, h => h >= 12 || h < 1], [/\bsunburn|sun cream|suncream|tan line/i, h => h >= 6 && h < 21],
  ];
  const count = {}; let prev = {};
  for (const l of L) { const tag = `[${who} ${String(Math.floor(l.h)).padStart(2, '0')}:${String(Math.round(l.h % 1 * 60)).padStart(2, '0')} ${l.k}${l.who ? ' ' + l.who : ''}]`, t = l.text;
    if (/\{[a-zA-Z_]+\}/.test(t)) FAIL(`${tag} unfilled placeholder: "${t}"`);
    if (/\bundefined\b|\bNaN\b|\[object|\bnull\b/.test(t)) FAIL(`${tag} broken value: "${t}"`);
    if (/ {2,}\S|\s[,.](?!\.)|(?<!\.)\.\.(?!\.)|,,/.test(t.replace(/\n/g, ' '))) WARN(`${tag} punctuation: "${t}"`);
    for (const [re, ok] of TIME) if (re.test(t) && !ok(l.h) && !/\b(yesterday|last night|tomorrow|again|every|always|never|usually|until|till|since|before|after)\b/i.test(t)) WARN(`${tag} "${t.match(re)[0]}" at the wrong hour: "${t}"`);
    if (l.k !== 'banner') { const k = (l.who || l.k) + '|' + t; count[k] = (count[k] || 0) + 1; if (count[k] === 4) WARN(`${tag} said 4+ times in ${days} day(s): "${t}"`); if (prev[l.who || l.k] === t && l.k === 'say') WARN(`${tag} the same line twice in a row: "${t}"`); prev[l.who || l.k] = t; } }
  fs.writeFileSync(`${DIR}/sense-${who}-lines.txt`, L.map(l => `${String(Math.floor(l.h)).padStart(2, '0')}:${String(Math.round(l.h % 1 * 60)).padStart(2, '0')} ${l.scene} ${l.k}${l.who ? ' ' + l.who : ''}: ${l.text.replace(/\n/g, ' / ')}`).join('\n'));
  console.log(`  ${who}: ${L.length} lines heard (${DIR}/sense-${who}-lines.txt)`);
  await p.close();
}
console.log(`\n${fails} FAIL, ${warns} WARN`);
console.log(errs.length ? 'ERRORS:\n' + [...new Set(errs)].slice(0, 20).join('\n') : 'no errors');
await b.close();
