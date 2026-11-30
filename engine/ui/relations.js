// People: everyone you know and how you stand, the web of who's who, and a page for each person (their nature, their
// week, your history together, what you've heard, who they love and who they can't stand, their ambition and skills),
// with ways to reach them from there: go to them, telephone, invite, write. Opened with K or the People button.
// Plain DOM in the game's paper style, plus one canvas for the web. Works for whoever you are playing.
//
// Only what you could know is shown: friendships, families and rivalries are plain to see; a romance between two other
// people shows only when it's public (together, engaged, an understood match), when you've heard the rumour, or when
// one of them confides in you. Designers' notes are never shown. Exes are remembered here (state.relx.ex, pruned).
import { esc, el, clamp, strHash } from '../core/util.js';

const CSS = `
.rel{--k-friends:#c99a4a;--k-love:#c9617a;--k-crush:#e08ea4;--k-rivals:#94402f;--k-family:#3d8fae;--k-ex:#9b8fb4;--k-none:#b9a58a}
.rel .rtabs{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 14px}
.rel .chip{min-height:40px;display:inline-flex;align-items:center;gap:6px}
.rel .chip small{font:italic 13px var(--f-body);opacity:.75}
.rel .tool{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:0 0 10px}
.rel .tool .search{flex:1 1 220px;min-width:0;max-width:340px;min-height:40px;font:16px var(--f-body);padding:8px 14px;border:1px solid var(--line);border-radius:999px;background:#fff;color:var(--ink)}
.rel .legend{font:italic 14px/1.3 var(--f-body);color:var(--ink2);margin:0 2px 12px;display:flex;gap:14px;flex-wrap:wrap;align-items:center}
.rel .legend i{display:inline-block;width:2px;height:11px;background:var(--ink);vertical-align:-1px;margin-right:4px;border-radius:1px}
.rel .cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px}
.rel h4.grp{grid-column:1/-1;margin:8px 0 -2px;font:italic 600 18px var(--f-body);color:var(--rose);display:flex;align-items:center;gap:8px}
.rel h4.grp small{font:13px var(--f-body);color:var(--ink2);font-style:normal}
.rel .rc{display:flex;gap:12px;align-items:stretch;background:#fff;border:1px solid var(--line);border-radius:14px;padding:10px;cursor:pointer;text-align:left;color:var(--ink);font:inherit;position:relative;transition:border-color .15s,box-shadow .15s,transform .15s;min-width:0}
.rel .rc:hover,.rel .rc:focus-visible{border-color:var(--gold);outline:none;box-shadow:0 6px 18px rgba(60,30,20,.12);transform:translateY(-1px)}
.rel .rc .bust{width:82px;height:99px;flex:0 0 auto;border-radius:10px;background:linear-gradient(#f6ece0,#ead8c6);border:1px solid var(--line)}
.rel .rc .rb{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}
.rel .rn{display:flex;align-items:center;gap:8px;min-width:0}.rel .rt{display:flex;align-items:center;gap:7px;min-width:0}
.rel .rn b{font:600 16.5px var(--f-display);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.rel .lab{flex:0 0 auto;font:600 11px var(--f-display);letter-spacing:.05em;text-transform:uppercase;color:#fff;background:var(--k,var(--k-none));border-radius:999px;padding:3px 9px;white-space:nowrap}
.rel .lab.soft{background:transparent;color:var(--k,var(--ink2));border:1px solid var(--k,var(--line))}
.rel .tie{font:italic 14px/1.2 var(--f-body);color:var(--ink2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rel .rbars{display:flex;flex-direction:column;gap:4px;margin:3px 0 2px}
.rel .rbar{display:flex;align-items:center;gap:8px;font:italic 13px var(--f-body);color:var(--ink2)}
.rel .rbar>i{width:62px;flex:0 0 auto;font-style:italic}
.rel .trk{position:relative;flex:1;height:6px;border-radius:3px;background:rgba(59,42,46,.1)}
.rel .trk u{position:absolute;top:0;bottom:0;border-radius:3px;background:var(--gold)}
.rel .trk u.neg{background:var(--k-rivals)}.rel .rbar.r .trk u{background:var(--rose)}
.rel .trk.mid::before{content:'';position:absolute;left:50%;top:-2px;bottom:-2px;width:1px;background:rgba(59,42,46,.25)}
.rel .trk em{position:absolute;top:-3px;width:2px;height:12px;margin-left:-1px;background:var(--ink);border-radius:1px}
.rel .loc{display:flex;gap:8px;align-items:center;margin-top:auto;padding-top:4px;min-width:0}
.rel .loc canvas{width:36px;height:36px;flex:0 0 auto;border-radius:50%;border:1.5px solid #fff;box-shadow:0 0 0 1px var(--line),0 2px 5px rgba(40,20,20,.18)}
.rel .loc span{display:flex;flex-direction:column;min-width:0;line-height:1.15}
.rel .loc b{font:600 13.5px var(--f-display);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rel .loc small{font:italic 13.5px var(--f-body);color:var(--ink2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rel .md{display:inline-block;width:7px;height:7px;border-radius:50%;margin-right:5px;vertical-align:1px}
.rel .empty{font:italic 18px var(--f-body);color:var(--ink2);text-align:center;padding:30px 10px;grid-column:1/-1}
/* the web */
.rel .rw{display:grid;grid-template-columns:minmax(0,1fr) 290px;gap:18px;align-items:start}
.rel .stage{position:relative;border-radius:18px;border:1px solid var(--line);background:radial-gradient(ellipse at 50% 45%,#fffaf2 0%,#f8efe2 60%,#f1e4d1 100%);overflow:hidden}
.rel .stage canvas{display:block;width:100%;touch-action:manipulation;cursor:default}
.rel .stage .hintw{position:absolute;left:12px;bottom:10px;font:italic 14px var(--f-body);color:var(--ink2);pointer-events:none}
.rel .wtool{display:flex;flex-wrap:wrap;gap:0 12px;align-items:center;margin:0 0 10px}.rel .kinds{display:flex;gap:6px;flex-wrap:wrap;margin:0}
.rel .kinds .chip{background:#fff;color:var(--ink)}.rel .kinds .chip.dim{opacity:.42}
.rel .kinds .chip .sw{display:inline-block;width:18px;height:0;border-top:3px solid var(--k);border-radius:2px}
.rel .kinds .chip .sw.dash{border-top-style:dashed}.rel .kinds .chip .sw.dot{border-top-style:dotted}
.rel .add{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:6px 0 0}
.rel .add select{min-height:40px;font:15px var(--f-body);padding:6px 12px;border:1px solid var(--line);border-radius:999px;background:#fff;color:var(--ink);max-width:240px}
.rel .add .chip{padding:4px 6px 4px 4px}.rel .add .chip canvas{width:30px;height:30px;border-radius:50%}
.rel aside{background:#fff;border:1px solid var(--line);border-radius:16px;padding:12px 12px 8px;min-width:0}
.rel aside header{display:flex;gap:10px;align-items:center;margin:0 0 6px}
.rel aside header canvas{width:52px;height:52px;border-radius:50%;border:2px solid var(--gold);flex:0 0 auto}
.rel aside header b{font:600 18px var(--f-display);display:block}.rel aside header small{font:italic 14px var(--f-body);color:var(--ink2)}
.rel aside p{font:italic 15px/1.35 var(--f-body);color:var(--ink2);margin:4px 2px 8px}
.rel .ln{all:unset;box-sizing:border-box;display:flex;gap:9px;align-items:center;width:100%;padding:6px 4px;border-top:1px solid rgba(216,195,160,.55);cursor:pointer;min-height:44px;font:15px/1.2 var(--f-body);color:var(--ink)}
.rel .ln:hover,.rel .ln:focus-visible{background:rgba(201,154,74,.09)}
.rel .ln canvas{width:30px;height:30px;border-radius:50%;flex:0 0 auto}
.rel .ln span{min-width:0;flex:1}.rel .ln b{font:600 14px var(--f-display)}.rel .ln small{display:block;color:var(--ink2);font-style:italic}
.rel .ln i.k{width:16px;height:0;border-top:3px solid var(--k);flex:0 0 auto;border-radius:2px}.rel .ln i.k.dash{border-top-style:dashed}.rel .ln i.k.dot{border-top-style:dotted}
.rel aside .btn{width:100%;margin:8px 0 4px;min-height:42px}
/* one person */
.rel .back{margin:0 0 12px}
.rel .rd{display:grid;grid-template-columns:290px minmax(0,1fr);gap:26px;align-items:start}
.rel .rd .side{position:sticky;top:0;display:flex;flex-direction:column;gap:10px}
.rel .rd .hero{width:100%;aspect-ratio:5/6;border-radius:16px;border:1px solid var(--line);display:block;background:linear-gradient(#f6ece0,#e9d6c2)}
.rel .rd h3.nm{font:italic 600 28px/1.05 var(--f-display);margin:2px 0 0;color:var(--ink)}
.rel .rd .ttl{font:italic 16px var(--f-body);color:var(--ink2);margin:0}
.rel .rd .where{display:flex;flex-direction:column;gap:6px;background:#fff;border:1px solid var(--line);border-radius:14px;padding:8px}
.rel .rd .where canvas{width:100%;height:118px;border-radius:10px;display:block}
.rel .rd .where div{font:15px/1.25 var(--f-body);padding:0 4px 2px}.rel .rd .where b{font:600 14px var(--f-display)}
.rel .acts{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.rel .acts .btn{min-height:44px;font-size:14px;padding:8px 10px}
.rel .acts small{grid-column:1/-1;font:italic 13.5px var(--f-body);color:var(--ink2);text-align:center;margin-top:-2px}
.rel .sec{margin:0 0 18px}
.rel .sec h3{font:600 17px var(--f-display);color:var(--ink);margin:0 0 8px;display:flex;align-items:center;gap:10px}
.rel .sec h3::after{content:'';flex:1;height:1px;background:linear-gradient(90deg,var(--line),transparent)}
.rel .sec p{margin:0 0 6px;font:17px/1.4 var(--f-body)}
.rel .sec .q{font-style:italic;color:var(--ink2)}
.rel .traits{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 8px}
.rel .traits span{font:600 12.5px var(--f-display);letter-spacing:.03em;background:var(--paper2,#f3e9da);border:1px solid var(--line);border-radius:999px;padding:4px 11px}
.rel ul.tl{list-style:none;margin:0 0 0 4px;padding:0;border-left:2px solid rgba(201,154,74,.35)}
.rel ul.tl li{position:relative;padding:3px 0 7px 16px;font:16.5px/1.3 var(--f-body)}
.rel ul.tl li::before{content:'';position:absolute;left:-8px;top:9px;width:10px;height:10px;border-radius:50%;background:var(--c,var(--gold));border:2px solid var(--paper)}
.rel ul.tl li small{display:block;color:var(--ink2);font-style:italic;font-size:14px}
.rel .ppl{display:flex;flex-wrap:wrap;gap:6px}
.rel .pp{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;gap:7px;padding:3px 12px 3px 3px;min-height:40px;border:1px solid var(--line);border-radius:999px;background:#fff;cursor:pointer;font:15px var(--f-body);color:var(--ink)}
.rel .pp:hover,.rel .pp:focus-visible{border-color:var(--gold)}
.rel .pp canvas{width:32px;height:32px;border-radius:50%}.rel .pp b{font:600 13.5px var(--f-display)}.rel .pp small{color:var(--ink2);font-style:italic;font-size:13px}
.rel .heart dt{font:600 13px var(--f-display);color:var(--ink2);letter-spacing:.04em;text-transform:uppercase;margin:6px 0 4px}
.rel .heart dd{margin:0 0 6px}
.rel .wk{display:grid;grid-template-columns:auto 1fr;gap:3px 14px;font:16px/1.3 var(--f-body)}.rel .wk b{font:600 13.5px var(--f-display);color:var(--ink2);padding-top:2px}
.rel .amb h4{font:italic 600 20px var(--f-display);margin:0 0 2px}.rel .amb .pg{height:5px;border-radius:3px;background:rgba(59,42,46,.1);overflow:hidden;margin:8px 0}.rel .amb .pg u{display:block;height:100%;background:var(--gold)}
.rel .amb ol{margin:0;padding-left:22px;font:16px/1.35 var(--f-body)}.rel .amb li.done{color:var(--ink2);text-decoration:line-through}.rel .amb li.done::marker{color:var(--gold)}
.rel .sk{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:6px 18px}
.rel .sk div{display:flex;flex-direction:column;gap:3px;padding:4px 0}
.rel .sk header{display:flex;justify-content:space-between;gap:8px;font:600 13.5px var(--f-display)}.rel .sk header em{font:italic 13.5px var(--f-body);color:var(--rose)}
.rel .sk .dots{display:flex;gap:3px}.rel .sk .dots u{flex:1;height:5px;border-radius:3px;background:rgba(59,42,46,.12)}.rel .sk .dots u.on{background:var(--gold)}
@media (max-width:900px){.btns .btn[data-a="people"]{font-size:0;padding-left:9px;padding-right:9px}.btns .btn[data-a="people"]::before{content:'';display:inline-block;width:17px;height:14px;vertical-align:-2px;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 17 14'%3E%3Cg fill='none' stroke='%233b2a2e' stroke-width='1.5'%3E%3Ccircle cx='6' cy='4.2' r='2.7'/%3E%3Cpath d='M1 13c.4-3 2.4-4.6 5-4.6S10.6 10 11 13'/%3E%3Ccircle cx='12.2' cy='5' r='2.2' opacity='.7'/%3E%3Cpath d='M12.4 9.1c2 .2 3.3 1.5 3.6 3.9' opacity='.7'/%3E%3C/g%3E%3C/svg%3E") no-repeat center/contain}}
@media (max-width:760px){.rel .rw{grid-template-columns:1fr}.rel .rd{grid-template-columns:1fr}.rel .rd .side{position:static}.rel .rd .hero{max-width:260px;margin:0 auto}.rel .rd h3.nm{text-align:center}.rel .rd .ttl{text-align:center}}
@media (max-width:420px){.rel .cards{grid-template-columns:1fr}.rel .rc .bust{width:72px;height:87px}.rel .tool .search{max-width:none;flex-basis:100%}}
`;

const KIND = { friends: 'Friends', love: 'Lovers', crush: 'Crushes', rivals: 'Rivals', family: 'Family', ex: 'Exes' };
const KCOL = { friends: '#c99a4a', love: '#c9617a', crush: '#e08ea4', rivals: '#94402f', family: '#3d8fae', ex: '#9b8fb4', none: '#b9a58a' };
const DASH = { crush: [7, 5], ex: [2, 5] };

export function makeRelations(G, ui, root) {
  if (!document.getElementById('rel-css')) { const st = document.createElement('style'); st.id = 'rel-css'; st.textContent = CSS; document.head.appendChild(st); }
  const W = G.world, RD = W.relations || {}, cfg = RD.lives || {};
  const S = () => { const s = (G.state.relx ||= {}); s.tog ||= {}; s.ex ||= {}; s.web ||= []; return s; };
  const Z = { f: 0, r: 0, met: 0 };
  const peek = (a, b) => G.state.rel?.[a]?.[b] || Z; // read without creating an entry
  const pk = (a, b) => (a < b ? a + '|' + b : b + '|' + a);
  const P = id => G.people[id];
  const day = () => G.clock.dayIndex();

  // ---- what the story settles: families, circles, public ties ----
  const KIN = new Set(), CIRCLE = {}, SPOKEN_TIES = new Set(cfg.spokenTies || ['married', 'engaged', 'the intended']);
  for (const g of RD.groups || []) for (const a of g.members) { (CIRCLE[a] ||= []).push(g); for (const b of g.members) if (a !== b && g.kin) KIN.add(pk(a, b)); }
  for (const p of RD.pairs || []) if ((cfg.kinTies || ['family']).includes(p.tie)) KIN.add(pk(p.a, p.b));
  const surname = p => p.name.trim().split(/\s+/).slice(-1)[0];
  const kin = (a, b) => KIN.has(pk(a.id, b.id)) || (a.name.includes(' ') && b.name.includes(' ') && surname(a) === surname(b));
  const tie = (a, b) => G.social.tie?.(a, b) || G.social.tie?.(b, a) || '';

  // ---- exes: a couple that was together and isn't any more ----
  const together = R => !!(R.dating || R.lovers || R.engaged);
  function scanCouples() {
    const s = S(), now = {}, rel = G.state.rel || {};
    for (const a in rel) for (const b in rel[a]) if (together(rel[a][b])) now[pk(a, b)] = 1;
    for (const k in s.tog) if (!now[k]) { s.ex[k] = day(); delete s.tog[k]; }
    for (const k in now) { s.tog[k] ||= day(); delete s.ex[k]; }
    for (const e of G.lives?.recent?.() || []) if (e.k === 'breakup' && !now[pk(e.a, e.b)]) s.ex[pk(e.a, e.b)] ||= Math.floor(e.t / 1440);
    const ks = Object.keys(s.ex); if (ks.length > 40) ks.sort((x, y) => s.ex[x] - s.ex[y]).slice(0, ks.length - 40).forEach(k => delete s.ex[k]);
    s.web = s.web.filter(id => P(id)).slice(0, 14);
  }
  setInterval(() => { try { if (G.me()) scanCouples(); } catch (e) { /* never break the game over a bookkeeping pass */ } }, 5000);

  // ---- what you could know about a romance between two other people ----
  const partnered = id => G.social.partnerOf?.(id);
  function knownRomance(a, b) {
    const me = G.me().id; if (a === me || b === me) return true;
    const A = peek(a, b), B = peek(b, a);
    if (together(A) && together(B) && !(partnered(a) && partnered(a) !== b) && !(partnered(b) && partnered(b) !== a)) return true; // a public couple
    if (SPOKEN_TIES.has(tie(a, b))) return true;
    if ((G.state.rumours || []).some(r => r.knows.includes(me) && r.about.includes(a) && r.about.includes(b))) return true; // you heard it
    return peek(a, me).f >= 50 || peek(b, me).f >= 50; // one of them confides in you
  }

  // ---- how two people stand: one line between them, its kind, strength and words ----
  function link(a, b) {
    const A = peek(a.id, b.id), B = peek(b.id, a.id), has = A !== Z || B !== Z;
    const f = A !== Z && B !== Z ? (A.f + B.f) / 2 : (A !== Z ? A.f : B.f), lo = Math.min(A.f, B.f), fam = kin(a, b), t = tie(a.id, b.id);
    const known = (A.r >= 20 || B.r >= 20 || together(A) || together(B) || S().ex[pk(a.id, b.id)] != null) && knownRomance(a.id, b.id);
    let kind = null, w = 0, dir = null;
    if (known && (together(A) || together(B) || (SPOKEN_TIES.has(t) && (A.r >= 30 || B.r >= 30)) || (!fam && A.r >= 40 && B.r >= 40))) { kind = 'love'; w = Math.max(A.r, B.r, 50) / 100; }
    else if (known && S().ex[pk(a.id, b.id)] != null) { kind = 'ex'; w = .45; }
    else if (known && !fam && (A.r >= 22 || B.r >= 22)) { kind = 'crush'; w = Math.max(A.r, B.r) / 100; dir = A.r >= 22 && B.r >= 22 ? 'both' : A.r >= 22 ? 'ab' : 'ba'; }
    else if (fam && lo > -20) { kind = 'family'; w = clamp(.35 + Math.max(0, f) / 120, .35, 1); }
    else if (lo <= -20 && has) { kind = 'rivals'; w = clamp(-lo / 100, .25, 1); }
    else if (f >= 30) { kind = 'friends'; w = clamp(f / 100, .3, 1); }
    if (!kind) return null;
    return { a, b, kind, w, dir, f, lo, fam, tie: t, A, B };
  }
  // in words, for the person on one end (x) about the other (y); "you" when y or x is the player
  const nameOf = (p, me) => (p === me ? 'you' : p.short);
  function linkWords(L, x) {
    const me = G.me(), y = L.a === x ? L.b : L.a, X = L.a === x ? L.A : L.B, Y = L.a === x ? L.B : L.A, yn = nameOf(y, me), xs = x === me;
    let s;
    if (L.kind === 'love') s = (X.engaged || Y.engaged) ? `engaged${xs ? '' : ''}` : (X.dating || Y.dating) ? 'together' : (X.lovers || Y.lovers) ? 'in love' : SPOKEN_TIES.has(L.tie) ? L.tie : 'sweethearts';
    else if (L.kind === 'ex') s = 'they used to be together';
    else if (L.kind === 'crush') s = L.dir === 'both' ? 'a crush, both ways' : (L.dir === 'ab') === (L.a === x) ? (xs ? `you have a crush on ${y.short}` : `has a crush on ${yn}`) : (y === me ? `you have a crush on ${x.short}` : `${y.short} has a crush on ${xs ? 'you' : x.sex === 'm' ? 'him' : 'her'}`);
    else if (L.kind === 'family') s = L.lo <= -5 ? 'family, and not easy' : 'family';
    else if (L.kind === 'rivals') s = L.lo <= -50 ? (L.fam ? 'family, and at war' : "can't stand each other") : L.fam ? 'family, and at odds' : 'rivals';
    else s = L.f >= 70 ? 'dearest friends' : L.f >= 50 ? 'close friends' : 'friends';
    const extra = L.tie && !s.includes(L.tie) && !(L.kind === 'family' && L.tie === 'family') ? L.tie : '';
    const ev = (G.lives?.recent?.() || []).filter(e => pk(e.a, e.b) === pk(L.a.id, L.b.id)).pop(), evw = ev ? { dating: 'started seeing each other this week', crush: 'a new crush this week', friends: 'became friends this week', fallout: 'fell out this week', breakup: 'broke up this week', makeup: 'made up this week', movein: 'moved in together' }[ev.k] : '';
    return [s, extra, evw].filter(Boolean).join(' · ');
  }

  // ---- where you stand with someone, as a label ----
  function standing(p) {
    const me = G.me(), R = peek(p.id, me.id), M = peek(me.id, p.id), lo = Math.min(R.f, M.f), f = (R.f + M.f) / 2;
    if (R.engaged || M.engaged) return ['engaged', 'love'];
    { const rs = G.romance?.standing?.(p); if (rs) return rs; } // ROMANCE: the slow arc's stage (seeing each other, together...)
    if (R.dating || M.dating) return ['dating', 'love'];
    if (R.lovers || M.lovers) return ['in love', 'love'];
    if (S().ex[pk(p.id, me.id)] != null) return ['ex', 'ex'];
    if (R.r >= 50 && M.r >= 35 || M.r >= 50 && R.r >= 35) return ['sweethearts', 'love'];
    if (R.r >= 20 && M.r >= 20) return ['a crush, both ways', 'crush'];
    if (M.r >= 20) return ['your crush', 'crush'];
    if (R.r >= 20) return ['has a crush on you', 'crush'];
    if (lo <= -50) return ['enemies', 'rivals'];
    if (lo <= -20) return ['rivals', 'rivals'];
    if (kin(p, me) && f < 80) return [f >= 55 ? 'close family' : 'family', 'family'];
    { const fs = !kin(p, me) && G.friends?.standing?.(p); if (fs) return fs; } // FRIENDS: friends, close friends, best friends (", but hurt")
    if (f >= 80) return ['best friends', 'friends'];
    if (f >= 55) return ['close friends', 'friends'];
    if (f >= 30) return ['friends', 'friends'];
    return R.met || M.met ? ['acquaintances', 'none'] : ['not met yet', 'none'];
  }
  const closeness = p => { const me = G.me(), R = peek(p.id, me.id), M = peek(me.id, p.id); return (R.f + M.f) / 2 + Math.max(R.r, M.r) * .8 + (together(R) ? 60 : 0); };
  const knows = p => { const me = G.me(); return p !== me && (peek(me.id, p.id).met || peek(p.id, me.id).met); };
  function moodOf(p) {
    if (p.pose === 'sleep') return ['asleep', '#8c9bb8'];
    const f = G.feeling(p);
    if (f !== 'fine') return [f, /drunk|tipsy/.test(f) ? '#c9617a' : /hungover|exhausted|tired|low/.test(f) ? '#8c9bb8' : '#c99a4a'];
    if (p.mood < 35) return ['a little low', '#8c9bb8']; if (p.playing) return [p.mood > 70 ? 'in high spirits' : 'fine', '#9fb48a'];
    const d = dayMood(p); return d ? [d.id, d.k >= 1.2 ? '#c99a4a' : d.k <= .8 ? '#8c9bb8' : '#9fb48a', d.line] : ['fine', '#9fb48a'];
  }
  const dayMood = p => { const M = W.lines?.moods || []; return M.length ? M[strHash(p.id + ':' + day()) % M.length] : null; }; // the same mood the day gives them when you talk
  const doing = p => (p.playing ? '' : G.wants?.wants?.(p) || '');

  // ---- portraits: rendered once (they're slow), a few per frame, kept here ----
  const faces = new Map(), waiting = new Map(); let pumping = false;
  const fkey = p => [p.outfit, G.srcs?.get(p.src)?.ready ? 1 : 0, p.wet ? 1 : 0].join('|');
  const faceNow = p => { const f = faces.get(p.id); return f && f.k === fkey(p) ? f.c : null; };
  function withFace(p, fn) { const c = faceNow(p); fn(c); if (c) return; let w = waiting.get(p.id); if (!w) waiting.set(p.id, w = { p, fns: [] }); w.fns.push(fn); if (!pumping) { pumping = true; requestAnimationFrame(pump); } }
  function pump() {
    const t0 = performance.now();
    while (waiting.size && performance.now() - t0 < 9) {
      const [id, w] = waiting.entries().next().value; waiting.delete(id);
      const live = w.fns.filter(f => !f.alive || f.alive()); if (!live.length) continue;
      let c = faceNow(w.p); if (!c) { try { c = G.portrait(w.p, 'smile', 2); } catch (e) { c = null; } if (c) faces.set(id, { k: fkey(w.p), c }); }
      for (const f of live) f(c);
      if (c && !G.srcs?.get(w.p.src)?.ready) setTimeout(() => { if (live.some(f => !f.alive || f.alive())) for (const f of live) withFace(w.p, f); }, 1500); // the painted art is still on its way
    }
    if (waiting.size) requestAnimationFrame(pump); else pumping = false;
  }
  const initial = (g, p, x, y, w, h) => { const gr = g.createLinearGradient(x, y, x, y + h); gr.addColorStop(0, '#f6ece0'); gr.addColorStop(1, p.def.color || '#d8c3a0'); g.fillStyle = gr; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(255,255,255,.92)'; g.font = `italic 600 ${Math.round(Math.min(w, h) * .45)}px 'Playfair Display',Georgia,serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(p.short[0], x + w / 2, y + h / 2 + h * .03); };
  // a bust (5:6) filling a canvas
  function bust(c, p) { const g = c.getContext('2d'); const fn = f => { g.clearRect(0, 0, c.width, c.height); const gr = g.createLinearGradient(0, 0, 0, c.height); gr.addColorStop(0, '#f8efe4'); gr.addColorStop(1, '#ead7c3'); g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
    if (!f) return initial(g, p, 0, 0, c.width, c.height); const k = Math.max(c.width / f.width, c.height / f.height), w = f.width * k, h = f.height * k; g.drawImage(f, (c.width - w) / 2, (c.height - h) / 2, w, h); }; fn.alive = () => c.isConnected || !c._placed; c._placed = 0; withFace(p, fn); requestAnimationFrame(() => { c._placed = 1; }); }
  // a round face, cropped to the head
  function headInto(g, f, p, cx, cy, r) { g.save(); g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.clip(); if (f) { g.fillStyle = '#f3e6d6'; g.fillRect(cx - r, cy - r, r * 2, r * 2); const s = f.width * .62; g.drawImage(f, f.width * .19, f.height * .07, s, s, cx - r, cy - r, r * 2, r * 2); } else initial(g, p, cx - r, cy - r, r * 2, r * 2); g.restore(); }
  function head(p, size) { const c = document.createElement('canvas'); c.width = c.height = size * 2; const fn = f => { const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); headInto(g, f, p, size, size, size); }; fn.alive = () => c.isConnected || !c._placed; withFace(p, fn); requestAnimationFrame(() => { c._placed = 1; }); return c; }

  // ---- the little map: a crop of the painted map round where someone is, with a pin ----
  function pinAt(g, x, y, r, col) { g.save(); g.fillStyle = 'rgba(40,20,20,.25)'; g.beginPath(); g.ellipse(x, y + 1, r * .55, r * .22, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x - r * .9, y - r * 1.1, x - r, y - r * 2.2, x, y - r * 2.2); g.bezierCurveTo(x + r, y - r * 2.2, x + r * .9, y - r * 1.1, x, y); g.closePath();
    g.fillStyle = col; g.fill(); g.lineWidth = Math.max(1.5, r * .18); g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y - r * 1.5, r * .36, 0, Math.PI * 2); g.fill(); g.restore(); }
  function miniMap(c, p, tiles = 34) {
    const g = c.getContext('2d'), W2 = c.width, H2 = c.height, pos = G.outdoorPos(p); g.clearRect(0, 0, W2, H2);
    if (!pos) { g.fillStyle = '#efe4d4'; g.fillRect(0, 0, W2, H2); g.strokeStyle = 'rgba(59,42,46,.25)'; g.setLineDash([3, 4]); g.lineWidth = 2; g.beginPath(); g.moveTo(W2 * .15, H2 * .7); g.quadraticCurveTo(W2 * .5, H2 * .2, W2 * .85, H2 * .45); g.stroke(); g.setLineDash([]); return; }
    const mc = G.mapCanvas(), k = mc.width / G.outdoor.w, sw = tiles * k, sh = sw * H2 / W2, sx = clamp(pos[0] * k - sw / 2, 0, mc.width - sw), sy = clamp(pos[1] * k - sh / 2, 0, mc.height - sh);
    g.drawImage(mc, sx, sy, sw, sh, 0, 0, W2, H2); g.fillStyle = 'rgba(255,240,220,.12)'; g.fillRect(0, 0, W2, H2);
    const mp = G.outdoorPos(G.me()); if (mp && p !== G.me()) { const mx = (mp[0] * k - sx) / sw * W2, my = (mp[1] * k - sy) / sh * H2; if (mx > 0 && mx < W2 && my > 0 && my < H2) { g.fillStyle = '#c9617a'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(mx, my, Math.max(3, W2 * .04), 0, 7); g.fill(); g.stroke(); } }
    const x = (pos[0] * k - sx) / sw * W2, y = (pos[1] * k - sy) / sh * H2; pinAt(g, x, y + H2 * .02 + Math.min(W2, H2) * .14, Math.min(W2, H2) * .14, p.def.color || '#c9617a');
  }
  // indoors: which house, by who lives there, else the scene's own name
  const whereNow = p => { if (!p.scene) return 'On the way somewhere'; const w = G.whereIs(p), sc = G.scene(p.scene); if (!sc || sc.outdoor) return w; const hh = G.household?.(p.scene), nm = hh && G.isHouse?.({ name: sc.name, id: p.scene }) !== false && hh.title !== p.name && !/ more$/.test(hh.title) ? hh.title : sc.name; return w && w !== sc.name && nm && !w.includes(nm) ? `${w}, ${nm}` : w || nm; };

  // ---- the panel ----
  let panelEl = null, body = null, tab = 'all', sortBy = 'close', query = '', detailOf = null, webSel = null, kindsOn = new Set(Object.keys(KIND));
  const isOpen = () => !!panelEl?.isConnected;
  function open(t = 'all', id) {
    const me = G.me(); if (!me) return; scanCouples();
    body = el('div', 'rel'); panelEl = ui.panel('People', `Everyone ${me.short} knows, and how they stand.`, body, true);
    if (id && P(id)) showDetail(P(id), t); else show(t);
  }
  function tabsBar(on) { const n = Object.values(G.people).filter(knows).length, d = el('div', 'rtabs');
    d.innerHTML = `<button class="chip${on === 'all' ? ' on' : ''}" data-t="all" type="button">Everyone you know <small>${n}</small></button><button class="chip${on === 'web' ? ' on' : ''}" data-t="web" type="button">The web</button>${ui.castGrid ? `<button class="chip${on === 'play' ? ' on' : ''}" data-t="play" type="button">Play as…</button>` : ''}`;
    d.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) show(b.dataset.t); }); return d; }
  function show(t) { tab = t; detailOf = null; body.innerHTML = ''; body.appendChild(tabsBar(t)); if (panelEl) panelEl.scrollTop = 0; if (t === 'web') renderWeb(); else if (t === 'play' && ui.castGrid) renderPlay(); else renderAll(); }
  // ---- Play as…: step into anyone's life (the cast with their portraits and parts, and everyone else) ----
  function renderPlay() { body.appendChild(el('p', 'legend', `<span>Step into anyone's life. The rest of the town keeps living.</span>`)); const box = el('div', 'play'); body.appendChild(box); ui.castGrid(box); }

  // ---- 1. everyone you know ----
  function renderAll() {
    const me = G.me(), tool = el('div', 'tool');
    tool.innerHTML = `<input class="search" type="search" placeholder="Search names" aria-label="Search names" value="${esc(query)}">` + [['close', 'Closest'], ['romance', 'Romance'], ['rivals', 'Rivals'], ['cast', 'The cast'], ['place', 'By place']].map(([k, l]) => `<button class="chip${sortBy === k ? ' on' : ''}" data-s="${k}" type="button">${l}</button>`).join('');
    body.appendChild(tool);
    body.appendChild(el('p', 'legend', `<span>The bars: how they feel about you.</span><span><i></i>how you feel about them.</span>`));
    const grid = el('div', 'cards'); body.appendChild(grid);
    const inp = tool.querySelector('input'); inp.addEventListener('keydown', e => e.stopPropagation()); inp.addEventListener('input', () => { query = inp.value.trim().toLowerCase(); fill(); });
    tool.addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (!b) return; sortBy = b.dataset.s; tool.querySelectorAll('[data-s]').forEach(x => x.classList.toggle('on', x === b)); fill(); });
    function fill() {
      grid.innerHTML = ''; let list = Object.values(G.people).filter(knows).filter(p => !query || p.name.toLowerCase().includes(query) || (p.def.title || '').toLowerCase().includes(query));
      if (sortBy === 'romance') list = list.filter(p => { const R = peek(p.id, me.id), M = peek(me.id, p.id); return R.r >= 12 || M.r >= 12 || together(R) || S().ex[pk(p.id, me.id)] != null; });
      if (sortBy === 'rivals') list = list.filter(p => Math.min(peek(p.id, me.id).f, peek(me.id, p.id).f) <= -10);
      if (sortBy === 'cast') list = list.filter(p => p.core);
      list.sort((a, b) => sortBy === 'rivals' ? Math.min(peek(a.id, me.id).f, peek(me.id, a.id).f) - Math.min(peek(b.id, me.id).f, peek(me.id, b.id).f) : sortBy === 'romance' ? Math.max(peek(b.id, me.id).r, peek(me.id, b.id).r) + (together(peek(b.id, me.id)) ? 100 : 0) - Math.max(peek(a.id, me.id).r, peek(me.id, a.id).r) - (together(peek(a.id, me.id)) ? 100 : 0) : closeness(b) - closeness(a));
      if (!list.length) { grid.appendChild(el('p', 'empty', query ? 'Nobody by that name.' : sortBy === 'romance' ? 'No romance yet. Give it a summer.' : sortBy === 'rivals' ? 'Not an enemy in the world. Yet.' : 'Nobody yet. Talk to people and they will appear here.')); return; }
      if (sortBy === 'place') { const by = {}; for (const p of list) (by[p.scene ? whereNow(p) : 'On the way somewhere'] ||= []).push(p);
        for (const [w, ps] of Object.entries(by).sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))) { grid.appendChild(el('h4', 'grp', `${esc(w)} <small>${ps.length}</small>`)); ps.forEach(p => grid.appendChild(card(p))); } }
      else list.forEach(p => grid.appendChild(card(p)));
    }
    fill();
  }
  function bars(p) { const me = G.me(), R = peek(p.id, me.id), M = peek(me.id, p.id), fpos = v => 50 + clamp(v, -100, 100) / 2;
    const fu = R.f >= 0 ? `left:50%;width:${fpos(R.f) - 50}%` : `left:${fpos(R.f)}%;width:${50 - fpos(R.f)}%`;
    const mf = Math.abs(M.f - R.f) >= 8 ? `<em style="left:${fpos(M.f)}%" title="How you feel"></em>` : '', mr = Math.abs(M.r - R.r) >= 8 ? `<em style="left:${clamp(M.r, 0, 100)}%" title="How you feel"></em>` : '';
    return `<div class="rbars"><div class="rbar f"><i>friendship</i><span class="trk mid"><u class="${R.f < 0 ? 'neg' : ''}" style="${fu}"></u>${mf}</span></div><div class="rbar r"><i>romance</i><span class="trk"><u style="left:0;width:${clamp(R.r, 0, 100)}%"></u>${mr}</span></div></div>`; }
  function card(p) {
    const me = G.me(), [lab, k] = standing(p), t = tie(p.id, me.id), [md, mc] = moodOf(p), d = doing(p), sub = p.def.core ? p.def.role || '' : p.def.title || W.roleNames?.[p.def.role] || '';
    const b = el('div', 'rc'); b.tabIndex = 0; b.setAttribute('role', 'button'); b.setAttribute('aria-label', `${p.name}, ${lab}`);
    b.innerHTML = `<canvas class="bust" width="164" height="198"></canvas><div class="rb"><div class="rn"><b>${esc(p.name)}</b></div>
      <div class="rt"><span class="lab${k === 'none' ? ' soft' : ''}" style="--k:${KCOL[k]}">${esc(lab)}</span><span class="tie">${esc(t || sub)}</span></div>${bars(p)}
      <div class="loc"><canvas width="72" height="72"></canvas><span><b>${esc(whereNow(p))}</b><small><i class="md" style="background:${mc}"></i>${esc(md)}${d ? ' · ' + esc(d) : ''}</small></span></div></div>`;
    bust(b.querySelector('.bust'), p); miniMap(b.querySelector('.loc canvas'), p, 30);
    b.title = d ? `${p.short}: ${d}` : p.name;
    const go = () => showDetail(p, tab); b.addEventListener('click', go); b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); go(); } });
    return b;
  }

  // ---- 2. the web ----
  function webPeople() { const me = G.me(), ids = new Set([me.id, ...Object.values(G.people).filter(p => p.core).map(p => p.id), ...S().web]); return [...ids].map(P).filter(Boolean); }
  function ringOrder(list, me) { // circles together, so most lines are short
    const gi = p => { const gs = CIRCLE[p.id] || []; const i = (RD.groups || []).indexOf(gs[0]); return i < 0 ? 50 + (strHash(p.def.group || p.id) % 40) : i; };
    return list.filter(p => p !== me).sort((a, b) => gi(a) - gi(b) || (a.def.group || '').localeCompare(b.def.group || '') || a.short.localeCompare(b.short)); }
  function renderWeb() {
    const me = G.me(), wrap = el('div', 'rw'), left = el('div', ''), aside = el('aside', '');
    const kinds = el('div', 'kinds'); kinds.innerHTML = Object.entries(KIND).map(([k, l]) => `<button class="chip${kindsOn.has(k) ? '' : ' dim'}" data-k="${k}" type="button" aria-pressed="${kindsOn.has(k)}"><span class="sw${k === 'crush' ? ' dash' : k === 'ex' ? ' dot' : ''}" style="--k:${KCOL[k]}"></span>${l}</button>`).join('');
    const add = el('div', 'add'); const stage = el('div', 'stage'), cv = document.createElement('canvas'); stage.appendChild(cv); stage.appendChild(el('span', 'hintw', 'Tap someone to see their lines.'));
    const wt = el('div', 'wtool'); wt.append(kinds, add); left.append(wt, stage); wrap.append(left, aside); body.appendChild(wrap);
    const fillAdd = () => { const inWeb = new Set(webPeople().map(p => p.id)), cand = Object.values(G.people).filter(p => !inWeb.has(p.id) && knows(p)).sort((a, b) => a.name.localeCompare(b.name));
      add.innerHTML = `<select aria-label="Add someone to the web"><option value="">Add someone to the web…</option>${cand.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select>`;
      for (const id of S().web) { const p = P(id); if (!p) continue; const c = el('button', 'chip', `<span>${esc(p.short)}</span><span aria-hidden="true">×</span>`); c.type = 'button'; c.title = `Take ${p.short} off the web`; c.prepend(head(p, 15)); c.addEventListener('click', () => { S().web = S().web.filter(x => x !== id); if (webSel === p) webSel = null; build(); fillAdd(); }); add.appendChild(c); }
      const s = add.querySelector('select'); s.addEventListener('keydown', e => e.stopPropagation()); s.addEventListener('change', () => { if (!s.value) return; S().web = [...S().web.filter(x => x !== s.value), s.value].slice(-14); webSel = P(s.value); build(); fillAdd(); }); };
    kinds.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k; kindsOn.has(k) ? kindsOn.delete(k) : kindsOn.add(k); b.classList.toggle('dim', !kindsOn.has(k)); b.setAttribute('aria-pressed', kindsOn.has(k)); draw(); side(); });
    let nodes = [], links = [], byId = {}, Wc = 0, Hc = 0, dpr = 1, hover = null, fadeT = 0, fadeFrom = null;
    function build() {
      const ps = webPeople(), ring = ringOrder(ps, me); Wc = Math.max(280, Math.round(stage.clientWidth || 600)); Hc = Math.round(Wc < 500 ? clamp(Wc * 1.08, 300, 520) : clamp(Math.min(Wc * .78, innerHeight * .9 - 300), 360, 640)); dpr = Math.min(2, devicePixelRatio || 1);
      cv.width = Wc * dpr; cv.height = Hc * dpr; cv.style.height = Hc + 'px';
      const cx = Wc / 2, cy = Hc / 2 - 8, Ry = Hc / 2 - 44, Rx = clamp(Wc / 2 - 44, Ry * .8, Ry * 1.45), R = Math.min(Rx, Ry), n = ring.length, nr = clamp(Math.PI * (Rx + Ry) / 2 / Math.max(n, 6) * .56, 14, 27);
      nodes = [{ p: me, x: cx, y: cy, r: nr * 1.35, me: true, a: 0 }, ...ring.map((p, i) => { const a = -Math.PI / 2 + i / n * Math.PI * 2; return { p, a, x: cx + Math.cos(a) * Rx, y: cy + Math.sin(a) * Ry, r: nr }; })];
      byId = {}; for (const N of nodes) byId[N.p.id] = N;
      links = []; for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) { const L = link(nodes[i].p, nodes[j].p); if (L) links.push(L); }
      Object.assign(build, { cx, cy, R, Rx, Ry });
      for (const N of nodes) withFace(N.p, Object.assign(f => { N.f = f; draw(); }, { alive: () => cv.isConnected }));
      draw(); side();
    }
    const shown = () => links.filter(L => kindsOn.has(L.kind));
    const ctrl = (A, B) => { const { cx, cy, Rx, Ry } = build; if (A.me || B.me) return null; let d = Math.abs(A.a - B.a); if (d > Math.PI) d = Math.PI * 2 - d; let m = (A.a + B.a) / 2; if (Math.abs(A.a - B.a) > Math.PI) m += Math.PI; const rc = .78 * Math.max(.5, Math.cos(d / 2)); return [cx + Math.cos(m) * rc * Rx, cy + Math.sin(m) * rc * Ry]; };
    const along = (A, B, c, t) => c ? [(1 - t) * (1 - t) * A.x + 2 * (1 - t) * t * c[0] + t * t * B.x, (1 - t) * (1 - t) * A.y + 2 * (1 - t) * t * c[1] + t * t * B.y] : [A.x + (B.x - A.x) * t, A.y + (B.y - A.y) * t];
    function heart(g, x, y, s, col) { g.save(); g.translate(x, y); g.scale(s / 10, s / 10); g.beginPath(); g.moveTo(0, 3); g.bezierCurveTo(-7, -2, -4, -8, 0, -4); g.bezierCurveTo(4, -8, 7, -2, 0, 3); g.closePath(); g.fillStyle = col; g.strokeStyle = 'rgba(255,250,242,.95)'; g.lineWidth = 2.4; g.stroke(); g.fill(); g.restore(); }
    function draw() {
      if (!cv.isConnected && nodes.length) return; const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, Wc, Hc);
      const sel = hover || webSel, rel = sel ? new Set([sel.id]) : null, Ls = shown(), t = clamp((performance.now() - fadeT) / 200, 0, 1);
      if (sel) for (const L of Ls) if (L.a === sel || L.b === sel) { rel.add(L.a.id); rel.add(L.b.id); }
      // the ring, faint
      const { cx, cy, Rx, Ry } = build; g.save(); g.strokeStyle = 'rgba(201,154,74,.28)'; g.setLineDash([2, 6]); g.lineWidth = 1; g.beginPath(); g.ellipse(cx, cy, Rx, Ry, 0, 0, Math.PI * 2); g.stroke(); g.restore();
      // the lines: quiet ones first, the selected person's on top
      const ord = [...Ls].sort((x, y) => (sel ? ((x.a === sel || x.b === sel) ? 1 : 0) - ((y.a === sel || y.b === sel) ? 1 : 0) : 0) || x.w - y.w);
      for (const L of ord) { const A = byId[L.a.id], B = byId[L.b.id], on = !sel || L.a === sel || L.b === sel, c = ctrl(A, B);
        g.save(); g.globalAlpha = sel ? (on ? .95 : .06 + .1 * (1 - t)) : .62; g.strokeStyle = KCOL[L.kind]; g.lineWidth = (1 + L.w * 4) * (on && sel ? 1.25 : 1); g.lineCap = 'round'; g.setLineDash(DASH[L.kind] || []);
        g.beginPath(); g.moveTo(A.x, A.y); if (c) g.quadraticCurveTo(c[0], c[1], B.x, B.y); else g.lineTo(B.x, B.y); g.stroke(); g.setLineDash([]);
        if (L.kind === 'love') { const [hx, hy] = along(A, B, c, .5); heart(g, hx, hy, 11, KCOL.love); }
        if (L.kind === 'crush') { const ends = L.dir === 'both' ? [.3, .7] : [L.dir === 'ab' ? .74 : .26]; for (const e of ends) { const [hx, hy] = along(A, B, c, e); heart(g, hx, hy, 8.5, KCOL.crush); } }
        g.restore(); }
      // the people
      for (const N of nodes) { const on = !sel || rel.has(N.p.id), r = N.r * (N.p === sel ? 1.12 : 1); g.save(); g.globalAlpha = on ? 1 : .28;
        g.shadowColor = 'rgba(50,25,20,.28)'; g.shadowBlur = 8; g.shadowOffsetY = 2; g.fillStyle = '#fff'; g.beginPath(); g.arc(N.x, N.y, r + 3, 0, 7); g.fill(); g.restore();
        g.save(); g.globalAlpha = on ? 1 : .28; headInto(g, N.f, N.p, N.x, N.y, r); g.lineWidth = N.me ? 3 : 2.2; g.strokeStyle = N.me ? '#c99a4a' : (N.p.def.color || '#c99a4a'); g.beginPath(); g.arc(N.x, N.y, r + 1.5, 0, 7); g.stroke();
        if (N.me) { g.strokeStyle = 'rgba(201,154,74,.45)'; g.lineWidth = 1.2; g.beginPath(); g.arc(N.x, N.y, r + 6, 0, 7); g.stroke(); }
        const fs = clamp(r * .5, 10.5, 13.5), label = N.me ? `You · ${N.p.short}` : N.p.short; g.font = `600 ${fs}px 'Playfair Display',Georgia,serif`; g.textAlign = 'center'; g.textBaseline = 'top';
        g.lineWidth = 3.5; g.strokeStyle = 'rgba(253,248,240,.95)'; g.lineJoin = 'round'; g.strokeText(label, N.x, N.y + r + 5); g.fillStyle = N.p === sel ? '#c9617a' : '#3b2a2e'; g.fillText(label, N.x, N.y + r + 5); g.restore(); }
      if (t < 1) requestAnimationFrame(draw);
    }
    const hit = e => { const b = cv.getBoundingClientRect(), x = (e.clientX - b.left) * Wc / b.width, y = (e.clientY - b.top) * Hc / b.height; let best = null, bd = 1e9; for (const N of nodes) { const d = Math.hypot(N.x - x, N.y - y); if (d < N.r + 8 && d < bd) { bd = d; best = N; } } return best; };
    const setHover = h => { if (h === hover) return; hover = h; fadeT = performance.now(); cv.style.cursor = h ? 'pointer' : 'default'; draw(); };
    cv.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') setHover(hit(e)?.p || null); });
    cv.addEventListener('pointerleave', () => setHover(null));
    cv.addEventListener('click', e => { const N = hit(e); const p = N?.p || null; if (p && p === webSel && !N.me) return showDetail(p, 'web'); webSel = p; hover = null; fadeT = performance.now(); draw(); side();
      if (p && panelEl && getComputedStyle(wrap).gridTemplateColumns.split(' ').length < 2) { const pr = panelEl.getBoundingClientRect(), ar = aside.getBoundingClientRect(); if (ar.top > pr.bottom - 140) panelEl.scrollBy({ top: ar.top - pr.bottom + 200, behavior: 'smooth' }); } }); // one column: bring their lines up into view
    function side() {
      aside.innerHTML = ''; const Ls = shown(), sel = webSel;
      if (!sel) { aside.innerHTML = `<header><span><b>The web</b><small>${nodes.length} people · ${Ls.length} lines</small></span></header><p>The cast, you in the middle, and anyone you add. Friendships, families and rivalries are plain to see; a romance shows once you know of it. Tap someone to see their lines; tap again for more.</p>`;
        const top = [...Ls].sort((a, b) => b.w - a.w).slice(0, 7); for (const L of top) aside.appendChild(lineRow(L, L.a, true)); return; }
      const mine = Ls.filter(L => L.a === sel || L.b === sel).sort((a, b) => (Object.keys(KIND).indexOf(a.kind) - Object.keys(KIND).indexOf(b.kind)) || b.w - a.w), [lab] = sel === G.me() ? ['you'] : standing(sel);
      const h = el('header', '', `<span><b>${esc(sel === G.me() ? 'You' : sel.name)}</b><small>${esc(sel === G.me() ? `${mine.length} lines in the web` : lab)}</small></span>`); h.prepend(head(sel, 26)); aside.appendChild(h);
      if (!mine.length) aside.appendChild(el('p', '', `No lines to anyone here${kindsOn.size < 6 ? ' (with these kinds shown)' : ''}.`));
      for (const L of mine) aside.appendChild(lineRow(L, sel));
      if (sel !== G.me()) { const m = el('button', 'btn primary', `More about ${esc(sel.short)} ›`); m.type = 'button'; m.addEventListener('click', () => showDetail(sel, 'web')); aside.appendChild(m); }
      const x = el('button', 'btn', 'Show everyone'); x.type = 'button'; x.addEventListener('click', () => { webSel = null; draw(); side(); }); aside.appendChild(x);
    }
    function lineRow(L, x, both) { const y = L.a === x ? L.b : L.a, r = el('button', 'ln'); r.type = 'button';
      r.innerHTML = `<i class="k${L.kind === 'crush' ? ' dash' : L.kind === 'ex' ? ' dot' : ''}" style="--k:${KCOL[L.kind]}"></i><span><b>${esc(both ? `${L.a === G.me() ? 'You' : L.a.short} & ${L.b === G.me() ? 'you' : L.b.short}` : y === G.me() ? 'You' : y.name)}</b><small>${esc(linkWords(L, x))}</small></span>`;
      if (!both) r.prepend(head(y, 15)); r.addEventListener('click', () => { webSel = both ? L.a : y; fadeT = performance.now(); draw(); side(); }); return r; }
    fillAdd(); requestAnimationFrame(build);
    const ro = new ResizeObserver(() => { if (!cv.isConnected) return ro.disconnect(); const w = Math.round(stage.clientWidth); if (w && Math.abs(w - Wc) > 4) build(); }); ro.observe(stage);
  }

  // ---- 3. one person ----
  const MEM = { // what you did, in plain words; {o} is the other person, {at} the place
    date: 'You went out together{at}.', date_flat: 'A date that never quite caught{at}.', are_we: 'You asked "are we...?"{at}.', mended: 'You made it up{at}.', jealous: 'They saw you with {o}{at}.', letter: 'You wrote them a love letter.', // ROMANCE
    sided_with: 'You took their side{vs}{at}.', sided_against: 'You took {o}\'s side against them{at}.', kept: 'You kept their secret{at}.', told: 'You told on them{at}.', cut_in: 'You cut in{at}.',
    kiss: 'You kissed{at}.', gift: 'You gave them a gift{at}.', stood_up: 'You stood them up{at}.', came: 'They came to {place}.', outfit_yes: 'They loved what you wore{at}.', outfit_no: 'They didn\'t care for what you wore{at}.',
    dined: 'You ate together{at}.', treated: 'You treated them{at}.', they_paid: 'They paid for dinner{at}.', went_dutch: 'You split the bill{at}.', tipped: 'You tipped them well{at}.', stiffed: 'You walked out without paying{at}.' };
  const COOL = new Set(['told', 'sided_against', 'stood_up', 'cut_in', 'outfit_no', 'stiffed', 'jealous', 'date_flat', 'outbid']);
  const WD = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const whenWas = t => { const d0 = Math.floor(t / 1440), d = day() - d0, h = (t % 1440) / 60, part = h < 12 ? 'morning' : h < 17.5 ? 'afternoon' : h < 21.5 ? 'evening' : 'night';
    if (d <= 0) return part === 'night' ? 'tonight' : `this ${part}`; if (d === 1) return part === 'night' ? 'last night' : `yesterday ${part}`; if (d < 7) return `${WD[(d0 % 7 + 7) % 7]} ${part}`;
    const se = G.clock.seasonOn?.(d0) || ''; return d < 28 && se === G.clock.season() ? `earlier this ${se}` : se ? `last ${se}` : `${d} days ago`; };
  function memLine(m) { const o = m.other ? P(m.other) : null, place = (m.place || '').replace(/^The /, 'the ');
    return (MEM[m.k] || W.friends?.memWords?.[m.k] || W.nights?.memWords?.[m.k] /* NIGHTS, FRIENDS: their memories in plain words */ || 'Something passed between you{at}.').replace('{vs}', o ? ` against ${o.short}` : '').replace('{o}', o ? o.short : 'someone').replace('{place}', place || 'your party').replace('{at}', place && m.k !== 'came' ? ` at ${place}` : ''); }
  function goToThem(p) {
    const me = G.me(); if (!p.scene) return ui.toast(`${p.short} is on the way somewhere`, 'Look again in a few minutes.');
    if (p.scene === me.scene) { ui.close(); if (G.ease?.tapOn(p)) return; ui.toast(`${p.short} is right here`, whereNow(p)); G.emote?.(p, 'note', 1800); return; } // EASE: walk over to them
    let pl = null; const sc = G.scene(p.scene);
    if (sc?.outdoor) pl = { name: p.short, x: p.x / 16, y: p.y / 16 + .6, tile: [Math.floor(p.x / 16), Math.floor(p.y / 16) + 1] };
    else { const d = G.outdoor.doors.find(d => d.to === p.scene) || G.outdoor.doors.find(d => G.scene(d.to)?.home?.links && Object.values(G.scene(d.to).home.links).some(l => l.to === p.scene)); if (d) pl = { name: whereNow(p), x: d.x, y: d.y, door: [d.x, d.y] }; }
    if (!pl) { ui.close(); return G.goTo(p.scene); }
    if (ui.goSheet) return ui.goSheet(pl, [], { title: `To ${p.short}`, text: `${p.short} is ${sc?.outdoor ? 'at' : 'in'} ${whereNow(p)}.${sc?.outdoor ? ' People move; they may have wandered by the time you arrive.' : ''}`, back: () => open(tab, p.id) }); // EASE: one clear Go, the page left open
    const trips = G.tripsTo(pl);
    ui.choose(`To ${p.short}`, `${p.short} is ${sc?.outdoor ? 'at' : 'in'} ${whereNow(p)}. ${sc?.outdoor ? 'People move; they may have wandered by the time you arrive.' : ''}`.trim(), [
      ...trips.flatMap(t => t.mode === 'walk' ? [{ t: `Walk there and watch · about ${t.mins} min`, f: () => G.journeyTo(pl, 'walk') }, { t: `Walk, skip ahead · arrive in ${t.mins} min`, f: () => G.travelTo(pl, false, t) }]
        : [{ t: `${t.label}, skip ahead · ${t.mins} min${t.fare ? ` · ${G.price(t.fare)}` : ''}`, f: () => G.travelTo(pl, false, t) }]), { t: 'Not now', f: () => open(tab, p.id) }]);
  }
  function showDetail(p, from = tab) {
    tab = from; detailOf = p; body.innerHTML = ''; if (panelEl) panelEl.scrollTop = 0;
    const me = G.me(), R = peek(p.id, me.id), M = peek(me.id, p.id), [lab, k] = standing(p), [md, mc] = moodOf(p), sub = p.def.core ? p.def.role || '' : p.def.title || W.roleNames?.[p.def.role] || '';
    const back = el('button', 'chip back', `‹ ${from === 'web' ? 'The web' : 'Everyone you know'}`); back.type = 'button'; back.addEventListener('click', () => show(from)); body.appendChild(back);
    const rd = el('div', 'rd'), side = el('div', 'side'), main = el('div', ''); rd.append(side, main); body.appendChild(rd);
    // the side: their face, where you stand, where they are, what you can do
    const hero = document.createElement('canvas'); hero.className = 'hero'; hero.width = 300; hero.height = 360; side.appendChild(hero);
    { const g = hero.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 360); gr.addColorStop(0, '#f8efe4'); gr.addColorStop(1, '#e8d3be'); g.fillStyle = gr; g.fillRect(0, 0, 300, 360); initial(g, p, 0, 0, 300, 360);
      requestAnimationFrame(() => { if (!hero.isConnected) return; let pc = null; try { pc = G.portrait(p, R.r >= 45 ? 'flirt' : R.f <= -20 ? 'neutral' : 'smile', 3); } catch (e) { /* keep the initial */ } if (pc) { g.fillStyle = gr; g.fillRect(0, 0, 300, 360); g.drawImage(pc, 0, 0, 300, 360); } }); }
    side.appendChild(el('div', '', `<h3 class="nm">${esc(p.name)}</h3><p class="ttl">${esc(sub)}${p.def.age ? ` · ${p.def.age}` : ''}</p>`));
    const t = tie(p.id, me.id); side.appendChild(el('div', '', `<span class="lab${k === 'none' ? ' soft' : ''}" style="--k:${KCOL[k]}">${esc(lab)}</span>${t ? ` <span class="tie" style="margin-left:6px">${esc(t)}</span>` : ''}${bars(p)}`));
    const wh = el('div', 'where', `<canvas width="560" height="236"></canvas><div><b>${esc(whereNow(p))}</b><br><i class="md" style="background:${mc}"></i><i>${esc(md)}</i></div>`); miniMap(wh.querySelector('canvas'), p, 40); side.appendChild(wh);
    const acts = el('div', 'acts'), btn = (txt, f, primary) => { const b = el('button', 'btn' + (primary ? ' primary' : ''), esc(txt)); b.type = 'button'; b.addEventListener('click', f); acts.appendChild(b); return b; };
    if (p.scene && p.scene !== me.scene) btn(`Go to ${p.short}`, () => goToThem(p), true); else if (p.scene) btn(`${p.short} is here`, () => goToThem(p), true); else btn('On the way…', () => goToThem(p), true).disabled = true;
    const here = p.scene && p.scene === me.scene;
    btn(here ? 'Make a plan' : 'Invite…', () => { ui.close(); ui.planWith(p, { byNote: !here }); });
    G.inviteUI?.personBtn?.(p, btn); // INVITE: ask them to where you are
    if (G.notes.canCall()) btn(G.reach ? 'Call' : 'Telephone', () => { ui.close(); G.notes.call(p); });
    if (G.reach && !here) btn('Text', () => { ui.close(); G.reach.textMenu(p); }); // REACH
    btn('Send a note', () => (ui.openContact ? ui.openContact(p) : (ui.close(), G.notes.write(p, 'hello'))));
    if (!G.notes.canCall()) acts.appendChild(el('small', '', 'To telephone, find a telephone indoors.'));
    side.appendChild(acts);
    // the main column
    const sec = (title, html) => { const s = el('div', 'sec', `<h3>${esc(title)}</h3>`); if (html != null) s.insertAdjacentHTML('beforeend', html); main.appendChild(s); return s; };
    const traits = G.wants?.traitsOf?.(p) || [], want = doing(p);
    sec('Their nature', `${traits.length ? `<div class="traits">${traits.map(x => `<span>${esc(x)}</span>`).join('')}</div>` : ''}${want ? `<p class="q">${esc(want)}</p>` : ''}`);
    // between you
    const mem = (G.memory?.of(p.id) || []).filter(m => m.by === me.id).slice(0, 10), facts = [];
    if (R.engaged || M.engaged) facts.push(['You are engaged.', 'love']); else if (R.dating || M.dating) facts.push(['You are together.', 'love']); else if (S().ex[pk(p.id, me.id)] != null) facts.push(['You were together, once.', 'ex']);
    if (R.kissed) facts.push(['You have kissed.', 'love']); if (R.nights) facts.push([R.nights > 1 ? `${R.nights} nights together.` : 'One night together.', 'love']); if (R.gift) facts.push([`They still have the ${R.gift.name || R.gift} you gave them.`, 'friends']);
    const between = sec('Between you');
    if (!mem.length && !facts.length) between.insertAdjacentHTML('beforeend', `<p class="q">${R.met || M.met ? 'Nothing much between you yet. A gift, a dance, taking their side: it all counts, and it\'s remembered.' : 'You haven\'t met. Say hello.'}</p>`);
    else between.insertAdjacentHTML('beforeend', `<ul class="tl">${facts.map(([x, kk]) => `<li style="--c:${KCOL[kk]}">${esc(x)}</li>`).join('')}${mem.map(m => `<li style="--c:${COOL.has(m.k) ? KCOL.rivals : m.k === 'kiss' ? KCOL.love : KCOL.friends}">${esc(memLine(m))}<small>${esc(whenWas(m.t))}</small></li>`).join('')}</ul>`);
    G.friends?.section?.(p, sec); // FRIENDS: your friendship, in words (what you've done together, your joke, a hurt)
    // what you've heard
    const rum = (G.state.rumours || []).filter(r => r.about.includes(p.id) && r.knows.includes(me.id)).slice(-6).reverse();
    if (rum.length) sec("What you've heard", `<ul class="tl">${rum.map(r => `<li style="--c:${KCOL.crush}">“${esc(r.text)}”<small>${esc(whenWas(r.t))}</small></li>`).join('')}</ul>`);
    // their heart: who they love, who they're fond of, who they can't stand (only what you'd know)
    const others = Object.values(G.people).filter(q => q !== p), mine = q => q === me;
    const loves = others.filter(q => { const A = peek(p.id, q.id); return (A.r >= 25 || together(A)) && knownRomance(p.id, q.id); }).sort((a, b) => peek(p.id, b.id).r - peek(p.id, a.id).r).slice(0, 3);
    const fond = others.filter(q => peek(p.id, q.id).f >= 40 && !loves.includes(q) && !kin(p, q)).sort((a, b) => peek(p.id, b.id).f - peek(p.id, a.id).f).slice(0, 5);
    const hate = others.filter(q => peek(p.id, q.id).f <= -20).sort((a, b) => peek(p.id, a.id).f - peek(p.id, b.id).f).slice(0, 4);
    const chips = (list, word) => `<div class="ppl">${list.map(q => `<button class="pp" type="button" data-id="${q.id}"><canvas width="64" height="64" data-h="${q.id}"></canvas><span><b>${esc(mine(q) ? 'You' : q.short)}</b>${word(q) ? ` <small>${esc(word(q))}</small>` : ''}</span></button>`).join('')}</div>`;
    const loveWord = q => { const A = peek(p.id, q.id); return A.engaged ? 'engaged' : A.dating ? 'together' : A.lovers ? 'in love' : SPOKEN_TIES.has(tie(p.id, q.id)) ? tie(p.id, q.id) : 'a crush'; };
    const fondWord = q => tie(p.id, q.id) || (peek(p.id, q.id).f >= 70 ? 'dearest' : peek(p.id, q.id).f >= 55 ? 'close' : '');
    const hateWord = q => peek(p.id, q.id).f <= -50 ? "can't stand" : 'cool';
    if (loves.length || fond.length || hate.length) { const h = sec('Their heart', `<dl class="heart">${loves.length ? `<dt>Loves</dt><dd>${chips(loves, loveWord)}</dd>` : ''}${fond.length ? `<dt>Fond of</dt><dd>${chips(fond, fondWord)}</dd>` : ''}${hate.length ? `<dt>Can't stand</dt><dd>${chips(hate, hateWord)}</dd>` : ''}</dl>`); wireChips(h); }
    // their people: family and circles
    const fam = others.filter(q => kin(p, q) && q.def).sort((a, b) => (b.core ? 1 : 0) - (a.core ? 1 : 0)).slice(0, 8), circles = (CIRCLE[p.id] || []).filter(g => !g.kin && g.tie);
    if (fam.length || circles.length) { const h = sec('Their people', `${fam.length ? `<p class="q" style="margin-bottom:6px">Family</p>${chips(fam, q => tie(p.id, q.id) && tie(p.id, q.id) !== 'family' ? tie(p.id, q.id) : '')}` : ''}${circles.map(g => `<p class="q" style="margin:10px 0 6px">${esc(g.tie[0].toUpperCase() + g.tie.slice(1))}</p>${chips(g.members.map(P).filter(q => q && q !== p), () => '')}`).join('')}`); wireChips(h); }
    // their week
    const wk = G.weekOf(p); if (wk.usual.length) sec('Their week', `<div class="wk">${wk.usual.map(([w, x]) => `<b>${esc(w)}</b><span>${esc(x)}</span>`).join('')}${wk.odd.slice(0, 4).map(([d, w]) => `<b>${esc(d)}</b><span>${esc(w.join(', '))}</span>`).join('')}</div>`);
    // what they're after (the cast)
    const A = p.core ? G.ambition?.(p) : null; if (A) { const done = A.steps.filter(s => s.done).length; sec("What they're after", `<div class="amb"><h4>${esc(A.dream)}</h4>${A.why ? `<p class="q">${esc(A.why)}</p>` : ''}<div class="pg"><u style="width:${Math.round(done / A.steps.length * 100)}%"></u></div><ol>${A.steps.map(s => `<li class="${s.done ? 'done' : ''}">${esc(s.text)}</li>`).join('')}</ol></div>`); }
    // what they're good at
    if (G.skills?.list) { const top = G.skills.list.map(s => ({ s, L: G.skills.level(p, s.id) })).filter(x => x.L > 0).sort((a, b) => b.L - a.L).slice(0, 6);
      if (top.length) sec("What they're good at", `<div class="sk">${top.map(({ s, L }) => `<div><header><span>${esc(s.n)}</span><em>${esc(G.skills.band(p, s.id))}</em></header><span class="dots">${Array.from({ length: 10 }, (_, i) => `<u class="${i < L ? 'on' : ''}"></u>`).join('')}</span></div>`).join('')}</div>`); }
    function wireChips(h) { h.querySelectorAll('canvas[data-h]').forEach(c => { const q = P(c.dataset.h); const fn = f => { const g = c.getContext('2d'); g.clearRect(0, 0, 64, 64); headInto(g, f, q, 32, 32, 32); }; fn.alive = () => c.isConnected || !c._placed; withFace(q, fn); requestAnimationFrame(() => { c._placed = 1; }); });
      h.querySelectorAll('[data-id]').forEach(b => b.addEventListener('click', () => { const q = P(b.dataset.id); if (q === G.me()) return; showDetail(q, from); })); }
  }

  // ---- K, the People button, and Esc from a person back to the list ----
  addEventListener('keydown', e => { if (e.code !== 'KeyK' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target?.closest?.('input,textarea,select')) return; if (root.classList.contains('prestart') || !G.me()) return;
    if (isOpen()) { e.preventDefault(); ui.close(); return; } if (G.paused || ui.blocking()) return; e.preventDefault(); open(); });
  root.addEventListener('click', e => { if (e.target.closest('[data-a="people"]')) open(); });
  G.on('back', () => { if (isOpen() && detailOf) { show(tab); return true; } return false; }, { priority: 30, name: 'relations' }); // Esc on a person's page: back to the list
  return { open, isOpen, standing, link, scan: scanCouples };
}
