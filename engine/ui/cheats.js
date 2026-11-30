// The Cheats panel (Menu → Cheats, or the ` key). A little help; nothing is locked, and almost everything can be undone.
// Six tabs, in the game's paper style:
//  - You: money, needs, how you feel, skills (G.cheatsExtra, from ui/skills.js)
//  - People: anyone, by name (portraits): bring them, send them anywhere now, dress them, set their mood and every need,
//    how they stand with you, how any two people stand (friends, a crush, dating, engaged, rivals, a falling-out, a break-up,
//    making up), make them follow you, play as them
//  - World: time, season, weather, fireworks, go anywhere
//  - Story: any written scene, set piece or unsigned note now; where the hidden things are (only where: never what they
//    mean); start the summer's story over
//  - Unlocks: every outfit in your closet, everything free, any job at any rank, any business, any house as your home
//  - Rules: free shopping, needs never drop, no work needed, no consequences, instant travel, walk through walls
// Saved in state.cheats: { money, needs, noWork, comeAlways (REACH: everyone you call comes), quiet, quietAt, travel, walls, secrets, outfits: { personId: 'same'|'all' },
// homes: { personId: { scene, bed } } }. Old saves have none of it and lose nothing. World-agnostic: everything comes
// from the world data and the engine's own hooks (G.*).
import { esc, el, clamp, cap, strHash, TS, wornBy } from '../core/util.js';
import { centre } from '../world/path.js';

const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const TABS = [['you', 'You'], ['people', 'People'], ['world', 'World'], ['story', 'Story'], ['unlocks', 'Unlocks'], ['rules', 'Rules']];
const NEEDS = [['mood', 'Mood'], ['food', 'Food'], ['energy', 'Energy'], ['fresh', 'Fresh'], ['social', 'Company'], ['comfort', 'Comfort']];

const CSS = `
.cht{display:flex;flex-direction:column;gap:12px}
.cht-tabs{position:sticky;top:-20px;z-index:3;display:flex;gap:3px;flex-wrap:wrap;padding:5px;margin:0 0 2px;background:var(--paper2);border:1px solid var(--line);border-radius:999px;box-shadow:0 6px 14px -10px rgba(30,10,25,.35)}
.cht-tabs button{all:unset;cursor:pointer;font:600 14px var(--f-display);letter-spacing:.02em;padding:7px 16px;border-radius:999px;color:var(--ink2);transition:background .15s,color .15s}
.cht-tabs button:hover,.cht-tabs button:focus-visible{color:var(--ink);background:rgba(255,255,255,.55)}
.cht-tabs button.on{background:var(--paper);color:var(--ink);box-shadow:0 1px 6px rgba(30,10,25,.16)}
.cht-pane{columns:3 300px;column-gap:12px}.cht-pane>*{break-inside:avoid;margin:0 0 12px}
.cht-sec{background:#fffcf7;border:1px solid var(--line);border-radius:14px;padding:12px 16px 14px;box-shadow:0 1px 0 rgba(255,255,255,.8) inset}
.cht-sec.wide{column-span:all}
.cht-togs{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:0 10px}
.cht-sec h3{margin:0 0 8px;font:italic 600 18px var(--f-display);color:var(--ink)}
.cht-sec h4{margin:12px 0 6px;font:600 14px var(--f-display);color:var(--ink2);letter-spacing:.02em}
.cht-sub{margin:-3px 0 10px;color:var(--ink2);font-style:italic;font-size:15px;line-height:1.3}
.cht .chips{gap:6px;align-items:center}.cht .chip{font-size:13.5px;padding:5px 12px;transition:border-color .15s,background .15s}.cht .chip:hover,.cht .chip:focus-visible{border-color:var(--gold);outline:none}
.cht .chip.on{background:var(--ink);color:var(--paper);border-color:var(--ink)}
.cht .chip.go{background:var(--ink);color:var(--paper);border-color:var(--ink)}.cht .chip.go:hover{background:#5a4046}
.cht .chip.warn{border-color:#e2b8c0;color:#9a3a4e}
.cht select,.cht input[type=search],.cht input[type=number]{font:15px var(--f-body);padding:6px 12px;border:1px solid var(--line);border-radius:999px;background:#fff;color:var(--ink);max-width:100%;min-width:0}
.cht select{padding-right:26px}.cht input[type=search]::-webkit-search-cancel-button{-webkit-appearance:none}.cht .grow{flex:1 1 200px}
.cht-tog{display:flex;align-items:center;justify-content:space-between;gap:14px;width:100%;text-align:left;background:#fff;border:1px solid var(--line);border-radius:12px;padding:10px 14px;margin:0 0 8px;cursor:pointer;font:inherit;color:inherit;transition:border-color .15s,box-shadow .15s}
.cht-tog:hover,.cht-tog:focus-visible{border-color:var(--gold);outline:none}
.cht-tog b{display:block;font:600 15.5px var(--f-display)}.cht-tog small{display:block;color:var(--ink2);font-size:14.5px;line-height:1.25;margin-top:1px}
.cht-tog i{flex:0 0 auto;position:relative;width:42px;height:24px;border-radius:12px;background:rgba(59,42,46,.16);transition:background .2s}
.cht-tog i::after{content:'';position:absolute;left:3px;top:3px;width:18px;height:18px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(30,10,25,.3);transition:transform .2s}
.cht-tog.on{border-color:rgba(201,154,74,.7);box-shadow:0 0 0 2px rgba(201,154,74,.16)}.cht-tog.on i{background:var(--gold)}.cht-tog.on i::after{transform:translateX(18px)}
.cht-ppl{display:grid;grid-template-columns:minmax(230px,290px) 1fr;gap:14px;column-span:all;align-items:start}
.cht-list{display:flex;flex-direction:column;gap:2px;max-height:min(62vh,640px);overflow:auto;margin-top:8px;padding-right:2px}
.cht-list h5{margin:8px 4px 2px;font:italic 600 14px var(--f-body);color:var(--rose)}
.cht-p{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:10px;width:100%;padding:5px 8px;border-radius:10px;cursor:pointer;border:1px solid transparent}
.cht-p:hover,.cht-p:focus-visible{background:rgba(201,154,74,.1)}.cht-p.on{background:#fff;border-color:var(--gold);box-shadow:0 0 0 2px rgba(201,154,74,.18)}
.cht-p canvas{width:38px;height:38px;border-radius:50%;flex:0 0 auto;border:1px solid var(--line);background:#efe4d8}.cht-p.core canvas{border:1.5px solid var(--gold)}
.cht-p span{display:flex;flex-direction:column;min-width:0}.cht-p b{font:600 15px var(--f-display);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cht-p small{color:var(--ink2);font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cht-more{color:var(--ink2);font-style:italic;font-size:14px;padding:6px 8px}
.cht-who{display:flex;flex-direction:column;gap:12px;min-width:0}.cht-ppl>.cht-sec{position:sticky;top:44px}
.cht-head{display:flex;gap:14px;align-items:center}
.cht-head canvas{width:92px;height:110px;border-radius:12px;border:1px solid var(--line);background:#efe4d8;object-fit:cover;flex:0 0 auto}
.cht-head h3{margin:0;font:600 24px var(--f-display);font-style:normal}.cht-head p{margin:2px 0 0;color:var(--ink2);font-size:15.5px;line-height:1.3}.cht-head p i{color:var(--ink)}
.cht-need{display:grid;grid-template-columns:76px 1fr 30px;align-items:center;gap:10px;margin:3px 0}
.cht-need span{font:600 13.5px var(--f-display);color:var(--ink2)}.cht-need output{font:13px var(--f-body);color:var(--ink2);text-align:right}
.cht-need input{-webkit-appearance:none;appearance:none;width:100%;height:6px;border-radius:3px;margin:0;cursor:pointer;background:linear-gradient(90deg,var(--gold) var(--v,50%),rgba(59,42,46,.12) var(--v,50%))}
.cht-need input::-webkit-slider-thumb{-webkit-appearance:none;width:16px;height:16px;border-radius:50%;background:#fff;border:1.5px solid var(--gold);box-shadow:0 1px 4px rgba(30,10,25,.25)}
.cht-need input::-moz-range-thumb{width:16px;height:16px;border-radius:50%;background:#fff;border:1.5px solid var(--gold)}
.cht-need input:focus-visible{outline:2px solid rgba(201,154,74,.5);outline-offset:3px}
.cht-row{display:flex;align-items:center;justify-content:space-between;gap:8px 12px;flex-wrap:wrap;padding:8px 2px;border-bottom:1px solid rgba(216,195,160,.6)}
.cht-row:last-child{border-bottom:0}.cht-row>span{display:flex;flex-direction:column;min-width:0;flex:1 1 180px}
.cht-row b{font:600 15.5px var(--f-display)}.cht-row small{color:var(--ink2);font-size:14px;line-height:1.25}.cht-row .chips{flex:0 1 auto;justify-content:flex-end}
.cht-rows{max-height:min(46vh,420px);overflow:auto;margin:0 -4px;padding:0 4px}
.cht-st{font:italic 15px var(--f-body);color:var(--ink2);margin:8px 0 0}.cht-st b{font-style:normal;color:var(--ink)}
@media (max-width:720px){.cht-ppl{grid-template-columns:1fr}.cht-ppl>.cht-sec{position:static}.cht-list{max-height:34vh}.cht-tabs button{padding:6px 11px;font-size:13px}}
`;

export function makeCheats(G, ui) {
  const { world, clock } = G;
  const C = () => (G.state.cheats ||= {});
  const me = () => G.me();
  const css = document.createElement('style'); css.textContent = CSS; document.head.appendChild(css);
  const done = (t, s = '') => ui.toast(t, s);
  const save = () => G.saveNow?.();
  let tab = 'you', sel = null, other = null, query = '';

  // ---------------- little builders ----------------
  const btn = (label, f, cls = 'chip', title) => { const b = el('button', cls, esc(label)); b.type = 'button'; if (title) b.title = title; b.addEventListener('click', e => { e.stopPropagation(); f(b); }); return b; };
  const chips = (...kids) => { const d = el('div', 'chips'); for (const k of kids.flat()) if (k) d.appendChild(k); return d; };
  const section = (title, sub, wide) => el('section', 'cht-sec' + (wide ? ' wide' : ''), `<h3>${esc(title)}</h3>${sub ? `<p class="cht-sub">${esc(sub)}</p>` : ''}`);
  const select = (opts, value, label) => { const s = el('select', 'grow'); s.setAttribute('aria-label', label); s.innerHTML = opts.map(([v, t]) => `<option value="${esc(v)}"${v === value ? ' selected' : ''}>${esc(t)}</option>`).join(''); s.addEventListener('keydown', e => e.stopPropagation()); return s; };
  const stopKeys = i => { i.addEventListener('keydown', e => e.stopPropagation()); return i; };
  // a switch saved in state.cheats
  function toggle(key, title, desc, onChange) {
    const b = el('button', 'cht-tog' + (C()[key] ? ' on' : ''), `<span><b>${esc(title)}</b><small>${esc(desc)}</small></span><i aria-hidden="true"></i>`); b.type = 'button'; b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', String(!!C()[key]));
    b.addEventListener('click', () => { const on = !C()[key]; if (on) C()[key] = 1; else delete C()[key]; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); onChange?.(on); save(); done(title, on ? 'On.' : 'Off.'); });
    return b;
  }
  const thumb = (p, size = 38) => { const c = document.createElement('canvas'); c.width = c.height = size * 2; c._p = p; return c; };
  // portraits drawn a few at a time, so a long list never stalls a frame
  function paintThumbs(root) { const todo = [...root.querySelectorAll('canvas')].filter(c => c._p && !c._done); let i = 0;
    const step = () => { const t0 = performance.now(); while (i < todo.length && performance.now() - t0 < 6) { const c = todo[i++]; if (!c.isConnected) continue; const pc = G.portrait(c._p, 'neutral', 2); if (!pc) continue; const g = c.getContext('2d'), s = Math.min(pc.width, pc.height * .84);
        g.imageSmoothingQuality = 'high'; g.clearRect(0, 0, c.width, c.height); g.drawImage(pc, (pc.width - s) / 2, pc.height * .04, s, s, 0, 0, c.width, c.height); c._done = 1; }
      if (i < todo.length) requestAnimationFrame(step); };
    requestAnimationFrame(step); }
  const peopleSorted = () => { const m = me(), met = p => G.social.rel(p.id, m.id).met || G.social.rel(m.id, p.id).met;
    return Object.values(G.people).filter(p => p !== m).sort((a, b) => (b.def.core ? 1 : 0) - (a.def.core ? 1 : 0) || (met(b) ? 1 : 0) - (met(a) ? 1 : 0) || a.name.localeCompare(b.name)); };
  const sceneLabel = id => { const sc = G.scene(id); if (!sc) return id; const hh = sc.home && G.isHouse?.(sc.home) !== false ? G.household?.(id) : null; return hh && hh.title && !sc.name.includes(hh.title) ? `${sc.name} (${hh.title})` : sc.name; };
  const sceneIds = () => [world.map.id, ...world.homes.map(h => h.id)].filter(id => G.scene(id));
  // somewhere free to stand near a tile
  function freeNear(sceneId, x, y) { const sc = G.scene(sceneId); if (!sc) return [x, y]; const ok = (a, b) => a >= 0 && b >= 0 && a < sc.w && b < sc.h && sc.solid[b]?.[a] === false;
    for (let r = 0; r < 9; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r && ok(x + dx, y + dy)) return [x + dx, y + dy]; return [x, y]; }

  // ---------------- the panel ----------------
  function open(t) {
    if (typeof t === 'string' && TABS.some(([id]) => id === t)) tab = t; const body = el('div', 'cht'), bar = el('div', 'cht-tabs'), pane = el('div', 'cht-pane'); bar.setAttribute('role', 'tablist');
    for (const [id, name] of TABS) { const b = el('button', id === tab ? 'on' : '', name); b.type = 'button'; b.setAttribute('role', 'tab'); b.dataset.tab = id; b.setAttribute('aria-selected', String(id === tab));
      b.addEventListener('click', () => { tab = id; bar.querySelectorAll('button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', String(x === b)); }); render(pane); pane.closest('.panel')?.scrollTo({ top: 0 }); }); bar.appendChild(b); }
    body.appendChild(bar); body.appendChild(pane); render(pane);
    ui.panel('Cheats', 'A little help. Nothing is locked, and almost everything can be undone.', body, true);
  }
  function render(pane) { pane.innerHTML = ''; ({ you, people, world: worldTab, story, unlocks, rules })[tab](pane); paintThumbs(pane); }

  // ================= You =================
  function you(pane) {
    const m = me();
    const money = section('Money', `You have ${G.money(m)}.`);
    const amt = stopKeys(el('input')); amt.type = 'number'; amt.inputMode = 'numeric'; amt.placeholder = 'e.g. 5000, or -500'; amt.setAttribute('aria-label', 'Dollars to add'); amt.style.maxWidth = '190px';
    const all = el('label', '', '<input type="checkbox"> everyone in the cast'); all.style.cssText = 'display:flex;gap:6px;align-items:center;font-size:15px';
    const refresh = () => { money.querySelector('.cht-sub').textContent = `You have ${G.money(me())}.`; };
    money.appendChild(chips(btn('+$1,000', () => { G.give(1000); refresh(); done('Money', '+$1,000'); }), btn('+$25,000', () => { G.give(25000); refresh(); done('Money', '+$25,000'); }), btn('+$1,000,000', () => { G.give(1e6); refresh(); done('Money', 'A million.'); })));
    const exact = chips(amt, all, btn('Add it', () => { const v = Math.round(+amt.value || 0); if (!v) return; const who = all.querySelector('input').checked ? Object.values(G.people).filter(p => p.def.core) : [me()]; for (const p of who) p.money = Math.max(0, (p.money || 0) + v); refresh(); done('Money', `${v > 0 ? '+' : ''}${G.price(v)}${who.length > 1 ? ' for the whole cast' : ''}`); }, 'chip go'));
    exact.style.marginTop = '8px'; money.appendChild(exact);
    const nr = toggle('money', 'Never run out', 'Nothing costs you a thing: shops, the catalogue, taxis, the bill.', refresh); nr.style.marginTop = '10px'; money.appendChild(nr);
    const needs = section('Your needs', 'Food, fresh, sleep and joy.');
    needs.appendChild(chips(btn('Refill everything', () => { const p = me(); p.food = p.fresh = p.energy = 100; p.mood = 95; done('Refilled', 'Fed, fresh, rested and happy.'); }), btn('Starving', () => { me().food = 5; done('Starving', ''); }), btn('Fresh from the bath', () => { me().fresh = 100; done('Fresh', ''); }), btn('Exhausted', () => { me().energy = 8; done('Exhausted', ''); })));
    const nd = toggle('needs', 'Needs never drop', 'They stay where they are, however long the day.'); nd.style.marginTop = '10px'; needs.appendChild(nd);
    const feel = section('How you feel');
    feel.appendChild(chips([['Sober', () => G.setDrunk(0)], ['Tipsy', () => G.setDrunk(35)], ['Drunk', () => G.setDrunk(65)], ['No hangover', () => { me().hangover = 0; }], ['Rested', () => { me().energy = 100; }], ['Happy', () => { me().mood = 95; }], ['Low', () => { me().mood = 20; }], ['Looking perfect', () => { me().polish = 95; }], ['Dry off', () => { me().wet = false; G.pcacheClear?.(); }]].map(([l, f]) => btn(l, () => { f(); done(l, ''); }))));
    pane.append(money, needs, feel);
    // skills and hosting (ui/skills.js adds them through G.cheatsExtra)
    const sk = section('Skills & reputation', 'Any skill at any level, for whoever you are playing.'), holder = el('div', ''); sk.appendChild(holder); G.cheatsExtra?.(holder);
    holder.querySelectorAll('h3').forEach(h => { const h4 = el('h4', '', h.innerHTML); h.replaceWith(h4); }); const first = holder.querySelector('h4'); if (first && /^skills$/i.test(first.textContent.trim())) first.remove();
    if (holder.childNodes.length) pane.appendChild(sk);
  }

  // ================= People =================
  function people(pane) {
    const wrap = el('div', 'cht-ppl'), left = section('Anyone', 'Search by name.'), right = el('div', 'cht-who');
    const q = stopKeys(el('input')); q.type = 'search'; q.placeholder = 'Search by name…'; q.value = query; q.setAttribute('aria-label', 'Search people'); q.style.width = '100%';
    const list = el('div', 'cht-list'); left.appendChild(q); left.appendChild(list);
    left.appendChild(chips(btn('Everyone adores me', () => { const m = me(); for (const p of Object.values(G.people)) if (p !== m) { const R = G.social.rel(p.id, m.id); R.f = Math.max(R.f, 60); R.met = 1; G.social.rel(m.id, p.id).met = 1; } done('Everyone adores you', ''); if (sel) showWho(right); })));
    left.lastChild.style.marginTop = '10px';
    const fillList = () => { list.innerHTML = ''; const all = peopleSorted(), t = query.trim().toLowerCase(), hit = t ? all.filter(p => p.name.toLowerCase().includes(t) || (p.short || '').toLowerCase().includes(t)) : all;
      const cast = hit.filter(p => p.def.core), rest = hit.filter(p => !p.def.core), MAX = t ? 60 : 30;
      const row = p => { const b = el('button', 'cht-p' + (p.def.core ? ' core' : '') + (p.id === sel ? ' on' : '')); b.type = 'button'; b.appendChild(thumb(p)); b.insertAdjacentHTML('beforeend', `<span><b>${esc(p.name)}</b><small>${esc(G.whereIs(p))}</small></span>`);
        b.addEventListener('click', () => { sel = p.id; list.querySelectorAll('.cht-p').forEach(x => x.classList.toggle('on', x === b)); showWho(right); }); return b; };
      if (cast.length) { list.appendChild(el('h5', '', 'The cast')); cast.forEach(p => list.appendChild(row(p))); }
      if (rest.length) { list.appendChild(el('h5', '', t ? 'Everyone else' : 'Everyone else, people you know first')); rest.slice(0, MAX).forEach(p => list.appendChild(row(p))); if (rest.length > MAX) list.appendChild(el('div', 'cht-more', `and ${rest.length - MAX} more: search by name`)); }
      if (!hit.length) list.appendChild(el('div', 'cht-more', 'Nobody by that name.'));
      paintThumbs(list); };
    let qt; q.addEventListener('input', () => { query = q.value; clearTimeout(qt); qt = setTimeout(fillList, 120); });
    fillList(); if (!sel || !G.people[sel] || G.people[sel] === me()) sel = peopleSorted()[0]?.id; showWho(right);
    wrap.append(left, right); pane.appendChild(wrap);
  }
  function showWho(right) {
    right.innerHTML = ''; const p = G.people[sel], m = me(); if (!p) return;
    // who they are, where, what they're up to
    const head = section(''), h = el('div', 'cht-head'), pc = document.createElement('canvas'); head.querySelector('h3').remove();
    pc.width = 184; pc.height = 220; const src = G.portrait(p, 'smile', 3); if (src) { const g = pc.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, pc.width, pc.height); }
    const what = G.mindOf?.(p)?.now, role = p.def.core ? (p.def.role || '') : (p.def.title || world.roleNames?.[p.def.role] || '');
    h.appendChild(pc); h.insertAdjacentHTML('beforeend', `<div><h3>${esc(p.name)}</h3><p>${esc(cap(role))}</p><p>Now: <i>${esc(G.whereIs(p))}</i>${what ? `<br>${esc(cap(what))}` : ''}</p><p>With you: <i>${esc(G.social.status(p.id, m.id))}</i>${p.follow === m.id ? ' · following you' : ''}</p></div>`);
    head.appendChild(h); right.appendChild(head);
    const again = () => showWho(right);
    // move them about
    const mv = section('Where they are', 'Bring them, go to them, or send them anywhere now.');
    mv.appendChild(chips(
      btn('Bring them to me', () => { bring(p); done(p.short, 'is here.'); again(); }, 'chip go'),
      btn('Go to them', () => { if (!p.scene) return done(p.short, 'is on the way somewhere. Try again in a moment.'); ui.close(); const [x, y] = freeNear(p.scene, Math.round(p.x / TS) + 1, Math.round(p.y / TS)); G.place(m, p.scene, x, y); }),
      p.follow === m.id ? btn('Stop following me', () => { p.follow = null; p.goalKey = null; done(p.short, 'heads off.'); again(); }) : btn('Follow me', () => { follow(p); done(p.short, 'will follow you everywhere until you part ways.'); again(); }),
      p.def.core && G.switchTo ? btn(`Play as ${p.short}`, () => { ui.close(); G.switchTo(p.id); }) : null));
    const places = [['home', `${p.short}'s home`], [`visit:${m.id}`, 'Round at yours'], ...world.places.filter(pl => pl.name && G.scene(pl.scene)).map(pl => [pl.id, pl.name]).sort((a, b) => a[1].localeCompare(b[1]))];
    const where = select(places, 'home', 'Send them where'), long = select([['60', 'for an hour'], ['180', 'for three hours'], ['480', 'for the rest of the day']], '180', 'For how long');
    const sendRow = chips(where, long, btn('Walk there', () => { send(p, where.value, +long.value, false); done(p.short, `is on the way: ${where.selectedOptions[0].text}.`); again(); }), btn('Be there now', () => { send(p, where.value, +long.value, true); done(p.short, `is there now: ${where.selectedOptions[0].text}.`); again(); }, 'chip go'));
    sendRow.style.marginTop = '8px'; mv.appendChild(sendRow); right.appendChild(mv);
    // their clothes
    const ward = G.wardrobe(p), cur = G.outfitOf(p);
    const dr = section('What they wear', p.dressedByPlayer && !p.playing ? 'Dressed by you: they keep it on until you let them choose.' : 'Their own closet. Choose, and they keep it on.');
    dr.appendChild(chips(ward.map(o => { const b = btn(cap(wornBy(o.name || o.id, false)), () => { p.outfit = o.id; p.dressedByPlayer = true; p.wet = false; G.pcacheClear?.(); done(p.short, `in ${wornBy(o.name || o.id, false)}.`); again(); }); if (o === cur) b.classList.add('on'); return b; }),
      p.dressedByPlayer ? btn('Let them dress themselves', () => { p.dressedByPlayer = false; p.occasion = null; p.goalKey = null; G.life?.decide?.(p, true); G.pcacheClear?.(); done(p.short, 'dresses as they like again.'); again(); }, 'chip warn') : null));
    right.appendChild(dr);
    // mood and needs
    const nd = section('Mood & needs', 'Drag to set. They act on it at once.');
    for (const [k, label] of NEEDS) { const r = el('label', 'cht-need', `<span>${label}</span><input type="range" min="0" max="100" step="1" value="${Math.round(p[k] ?? 60)}"><output>${Math.round(p[k] ?? 60)}</output>`), i = r.querySelector('input'), o = r.querySelector('output');
      stopKeys(i); i.style.setProperty('--v', i.value + '%'); i.addEventListener('input', () => { p[k] = +i.value; o.textContent = i.value; i.style.setProperty('--v', i.value + '%'); }); i.addEventListener('change', () => { p.mind = null; p.goalKey = null; }); nd.appendChild(r); }
    nd.appendChild(chips(btn('All full', () => { for (const [k] of NEEDS) p[k] = 100; p.mood = 95; again(); }), btn('Radiant', () => { p.mood = 96; again(); }), btn('Miserable', () => { p.mood = 8; again(); }), btn('Sober', () => { p.drunk = 0; again(); }), btn('Tipsy', () => { p.drunk = 35; p.peak = Math.max(p.peak || 0, 35); again(); }), btn('Drunk', () => { p.drunk = 65; p.peak = Math.max(p.peak || 0, 65); again(); })));
    nd.lastChild.style.marginTop = '8px'; right.appendChild(nd);
    // with you
    const wy = section(`${p.short} and you`, `${cap(G.social.status(p.id, m.id))}${G.social.tie?.(p.id, m.id) ? ' · ' + G.social.tie(p.id, m.id) : ''}.`);
    wy.appendChild(chips([['Rivals', -40], ['Strangers', 0], ['Acquaintances', 15], ['Friends', 40], ['Close friends', 60], ['Best friends', 85]].map(([l, f]) => btn(l, () => { withYou(p, f, null); done(p.short, l); again(); }))));
    const rom = chips([['No romance', 0], ['A crush', 30], ['Sweethearts', 55], ['Together', 70, 'dating'], ['In love', 75, 'lovers']].map(([l, r, flag]) => btn(l, () => { withYou(p, null, r, flag); done(p.short, l); again(); }))); rom.style.marginTop = '6px'; wy.appendChild(rom);
    right.appendChild(wy);
    // between any two people
    const two = section('Between two people', 'Set how any two people stand. Everything else they feel stays as it was.');
    const opts = [[m.id, `You (${m.short})`], ...peopleSorted().filter(q => q !== p).map(q => [q.id, q.name + (q.def.core ? ' ★' : '')])];
    if (!other || other === p.id || !G.people[other]) other = m.id;
    const who2 = select(opts, other, 'And whom'), st = el('p', 'cht-st');
    const showSt = () => { const b = G.people[who2.value]; if (!b) return; other = b.id; st.innerHTML = `${esc(p.short)} on ${esc(b === m ? 'you' : b.short)}: <b>${esc(G.social.status(p.id, b.id))}</b> · ${esc(b === m ? 'you' : b.short)} on ${esc(p.short)}: <b>${esc(G.social.status(b.id, p.id))}</b>`; };
    who2.addEventListener('change', showSt);
    const row1 = chips(el('span', '', `<b style="font:600 15px var(--f-display)">${esc(p.short)} &amp;</b>`), who2); two.appendChild(row1);
    const kinds = [['friends', 'Friends'], ['best', 'Best friends'], ['crush', `${p.short} has a crush`], ['dating', 'Dating'], ['rivals', 'Rivals'], ['fallout', 'Fall out'], ['breakup', 'Break up'], ['makeup', 'Make up'], ['strangers', 'Strangers']];
    const row2 = chips(kinds.map(([k, l]) => btn(l, () => { const b = G.people[who2.value]; if (!b) return; pair(k, p, b); showSt(); done(`${p.short} & ${b === m ? 'you' : b.short}`, l); }, ['breakup', 'fallout', 'rivals'].includes(k) ? 'chip warn' : 'chip'))); row2.style.marginTop = '8px';
    two.append(row2, st); showSt();
    const feuds = feudsOf(p); two.appendChild(el('h4', '', 'Feuds'));
    two.appendChild(chips(feuds.length ? feuds.map(b => btn(`End it with ${b === m ? 'you' : b.short}`, () => { pair('makeup', p, b); done('Made up', `${p.short} and ${b === m ? 'you' : b.short}`); again(); })) : [el('span', 'cht-sub', 'No feuds. Start one above with Rivals or Fall out.')],
      feuds.length > 1 ? btn('End every feud', () => { for (const b of feuds) pair('makeup', p, b); done('Made up', `${p.short} is at peace with everyone.`); again(); }, 'chip go') : null));
    right.appendChild(two);
    paintThumbs(right);
  }
  // ---- what the People tab does ----
  function bring(p) { const m = me(); if (p.hold && G.venues?.release && !G.drama?.live()?.cast?.includes(p)) G.venues.release(p); p.follow = null; p.hold = null; const [x, y] = freeNear(m.scene, Math.round(m.x / TS) + 1, Math.round(m.y / TS)); G.place(p, m.scene, x, y); p.face = p.x < m.x ? 'right' : 'left';
    p.goal = { scene: m.scene, x, y, pose: 'stand', place: m.goal?.place || 'with', act: 'chat', face: p.face }; p.goalKey = 'here'; p.approach = performance.now() + 90000; p.greeted = false; } // they stay a while, and say hello
  function follow(p) { const m = me(); if (p.hold && G.venues?.release && !G.drama?.live()?.cast?.includes(p)) G.venues.release(p); if (p.scene !== m.scene) bring(p); p.follow = m.id; p.goalKey = null; }
  function send(p, place, mins, now) { const m = me(); if (p.follow) p.follow = null; if (p.hold && G.venues?.release && !G.drama?.live()?.cast?.includes(p)) G.venues.release(p);
    const pl = G.places[place], act = place === 'home' ? 'sit' : place.startsWith('visit:') ? 'chat' : pl?.swim ? 'swim' : 'stroll';
    if (G.wants?.force) G.wants.force(p, place, act, mins, { kind: 'pastime' }); else { p.goalKey = null; G.life?.decide?.(p, true); }
    const g = p.goal; if (now && g && G.scene(g.scene)) { p.scene = g.scene; p.x = centre(g.x); p.y = centre(g.y) + 4; p.pose = g.pose || 'stand'; p.face = g.face || p.face; p.path = null; p.route = null; p.moving = false; if (p.scene === m.scene) G.unstick?.(p, true); } }
  // how p stands with you, set for real: the feelings both ways, and the history the stages are read from (FRIENDS: shared
  // things and best friends; ROMANCE: dates and where the arc is), so the label in People says what the cheat said
  function withYou(p, f, r, flag) { const m = me(), key = p.id < m.id ? p.id + '|' + m.id : m.id + '|' + p.id;
    for (const [a, b] of [[p.id, m.id], [m.id, p.id]]) { const R = G.social.rel(a, b); R.met = 1; if (f != null) R.f = f;
      if (r != null) { R.r = r; R.lovers = flag === 'lovers' || flag === 'engaged' ? 1 : 0; R.dating = flag === 'dating' || flag === 'lovers' || flag === 'engaged' ? 1 : 0; R.engaged = flag === 'engaged' ? 1 : 0; R.kissed = r >= 55 ? 1 : 0; } }
    if (f != null) { const FS = (G.state.friends ||= {}), A = ((FS.arc ||= {})[key] ||= { n: 0, k: {}, jokes: [] }); A.hurt = null; A.ended = 0;
      if (f >= 85) { A.best = A.best > 0 ? A.best : clock.dayIndex() + 1; A.n = Math.max(A.n || 0, 6); A.k = { ...A.k, summer: 1, years: 1, secrets: 1, night: 1 }; }
      else { A.best = 0; A.n = f >= 60 ? Math.max(A.n || 0, 3) : Math.min(A.n || 0, f >= 30 ? 1 : 0); } }
    if (r != null) { const RS = (G.state.romance ||= {}), A = ((RS.arc ||= {})[key] ||= { d: 0, g: 0 });
      if (r <= 0) { A.d = 0; A.g = 0; A.st = 0; } else if (r < 50) { A.g = 0; A.st = 1; } else if (!flag) { A.d = Math.max(A.d || 0, 2); A.g = Math.max(A.g || 0, 2); A.st = 3; } else { A.d = Math.max(A.d || 0, 3); A.g = Math.max(A.g || 0, 3); A.st = 5; } }
  }
  const fk = (a, b) => (a < b ? a + '_' + b : b + '_' + a);
  // how any two people stand, both ways (G.social.rel) and the flags other people's lives use (sim/lives.js)
  function pair(kind, a, b) {
    const R = G.social.rel(a.id, b.id), Q = G.social.rel(b.id, a.id), mine = a.playing || b.playing, fl = G.state.flags ||= {}, key = fk(a.id, b.id), day = clock.dayIndex() + 1;
    R.met = Q.met = 1; const both = fn => { fn(R); fn(Q); };
    const unRomance = () => both(X => { X.dating = X.lovers = X.engaged = 0; X.lc = 0; }), clearFeud = () => { both(X => { X.lx = 0; }); delete fl['life_fallout_' + key]; };
    if (kind === 'friends') { both(X => { X.f = Math.max(X.f, 45); X.lf = 1; }); clearFeud(); }
    if (kind === 'best') { both(X => { X.f = Math.max(X.f, 88); X.lf = 1; }); clearFeud(); }
    if (kind === 'crush') { R.r = Math.max(R.r, 35); R.f = Math.max(R.f, 10); R.lcr = 1; }
    if (kind === 'dating' || kind === 'engaged') { const hi = kind === 'engaged'; R.r = Math.max(R.r, hi ? 88 : 62); Q.r = Math.max(Q.r, hi ? 85 : 56); both(X => { X.f = Math.max(X.f, hi ? 50 : 30); X.dating = 1; X.kissed = 1; X.lcr = 1; if (hi) { X.lovers = 1; X.engaged = 1; } if (!mine) { X.lc = 1; X.since ??= clock.dayIndex(); } });
      clearFeud(); if (!mine) fl['life_dating_' + key] = fl['life_dating_' + key] || day; }
    if (kind === 'rivals') { unRomance(); both(X => { X.f = Math.min(X.f, -45); X.r = 0; X.lx = 1; X.wasRival = 1; }); if (!mine) fl['life_fallout_' + key] = day; }
    if (kind === 'fallout') { both(X => { X.f = Math.min(X.f, -25); X.lx = 1; X.wasRival = 1; }); if (!mine) fl['life_fallout_' + key] = day; }
    if (kind === 'breakup') { unRomance(); both(X => { X.r = Math.min(X.r, 20); X.f = Math.min(X.f, 0); }); delete fl['life_dating_' + key]; delete fl['life_movein_' + key]; for (const p of [a, b]) moveOut(p); }
    if (kind === 'makeup') { both(X => { X.f = Math.max(X.f, 20); }); clearFeud(); }
    if (kind === 'strangers') { unRomance(); both(X => { X.f = 0; X.r = 0; X.lf = X.lcr = X.lx = X.kissed = 0; }); clearFeud(); delete fl['life_dating_' + key]; }
    if (a.scene && a.scene === G.here() && a.scene === b.scene) { const e = { friends: 'note', best: 'heart', crush: 'heart', dating: 'heart', engaged: 'heart', rivals: 'cross', fallout: 'cross', breakup: 'tear', makeup: 'heart' }[kind]; if (e) { if (!a.playing) G.emote?.(a, e, 2400); if (!b.playing && kind !== 'crush') G.emote?.(b, e, 2400); } }
  }
  function moveOut(p) { const mv = G.state.life?.moved; if (!mv?.[p.id]) return; delete mv[p.id]; if (p._home0) p.def.home = p._home0; p.mind = null; p.goalKey = null; }
  const feudsOf = p => { const out = [], A = G.state.rel?.[p.id] || {}; for (const id in A) { const q = G.people[id]; if (!q || q === p) continue; const R = A[id], Q = G.state.rel?.[id]?.[p.id]; if (R.lx || R.f <= -20 || Q?.lx || (Q?.f ?? 0) <= -20) out.push(q); } return out.slice(0, 8); };

  // ================= World =================
  function worldTab(pane) {
    const t = section('Time', `${G.clock.weekdayName?.() || ''} ${G.clock.clockStr?.() || ''}`.trim());
    t.appendChild(chips([['+1 hour', () => G.skip(60)], ['+6 hours', () => G.skip(360)], ['Tomorrow', () => G.skip(1440)], ['Morning (8am)', () => G.jumpTo(8)], ['Noon', () => G.jumpTo(12)], ['Golden hour', () => G.jumpTo(19)], ['Midnight', () => G.jumpTo(24)]].map(([l, f]) => btn(l, () => { f(); t.querySelector('.cht-sub').textContent = `${G.clock.weekdayName?.() || ''} ${G.clock.clockStr?.() || ''}`; done(l, ''); }))));
    // time relativity (the Sims 3 name): how long a whole day lasts, in real minutes (Settings has the same choice)
    const tr = section('Time relativity', 'How long a whole day lasts, in real minutes. Longer days, more time for everything.');
    tr.appendChild(chips([20, 30, 45, 60, 90, 120].map(m => { const b = btn(m + ' min', () => { G.state.settings.dayMinutes = m; G.saveNow?.(); done('A day', 'now lasts ' + m + ' minutes.'); render(pane); }); if ((G.state.settings.dayMinutes || 30) === m) b.classList.add('on'); return b; })));
    tr.appendChild(chips([['Normal speed', 1], ['Faster', 2], ['Fastest', 3]].map(([l, s]) => { const b = btn(l, () => { ui.cycleSpeed?.(s); render(pane); }); if ((G.speed || 1) === s) b.classList.add('on'); return b; }))); tr.lastChild.style.marginTop = '6px';
    const se = section('Season', G.state.seasonOverride ? `Held at ${G.state.seasonOverride}.` : `As the calendar says: ${clock.season()}.`);
    se.appendChild(chips(['spring', 'summer', 'autumn', 'winter', null].map(s => { const b = btn(s ? cap(s) : 'As the calendar says', () => { G.setSeason(s); done('Season', s ? cap(s) : 'as the calendar says'); render(pane); }); if ((G.state.seasonOverride || null) === s) b.classList.add('on'); return b; })));
    const wx = section('Weather', `Now: ${G.state.weather}. It holds for the rest of the day.`);
    wx.appendChild(chips([['clear', 'Clear'], ['rain', 'Rain'], ['storm', 'A storm'], ['fog', 'Fog'], ['snow', 'Snow'], ['heat', 'A heatwave'], ['wind', 'Wind']].map(([w, l]) => { const b = btn(l, () => { if (G.setWeather) G.setWeather(w, w === 'clear' ? 0 : .9); else G.state.weather = w; G.state.weather = w; done('Weather', l); render(pane); }); if (G.state.weather === w) b.classList.add('on'); return b; })));
    wx.appendChild(el('h4', '', 'In the sky')); wx.appendChild(chips(btn('Fireworks', () => { G.fx.fireworks = performance.now() + 60000; done('Fireworks', 'Best seen outdoors after dark.'); })));
    const go = section('Go anywhere', 'In a moment, no time passing.', true);
    const mp = G.mapPlaces(), s1 = select(mp.map((p, i) => [String(i), (p.label ? `${p.label} · ${p.name}` : p.name)]), '0', 'A place on the map');
    go.appendChild(el('h4', '', 'A place on the map')); go.appendChild(chips(s1, btn('Go', () => { const p = mp[+s1.value]; if (!p) return; ui.close(); G.travelTo(p, true); }, 'chip go')));
    const ids = sceneIds(), s2 = select(ids.map(id => [id, sceneLabel(id)]).sort((a, b) => a[1].localeCompare(b[1])), G.here(), 'Any room');
    go.appendChild(el('h4', '', 'Any room, any house')); go.appendChild(chips(s2, btn('Go', () => goScene(s2.value), 'chip go')));
    pane.append(t, tr, se, wx, go);
  }
  function goScene(id, near) { const sc = G.scene(id), m = me(); if (!sc) return; ui.close(); const e = (G.edges?.[id] || [])[0], s0 = Object.values(sc.spots || {}).find(Array.isArray);
    let t = near || e?.arrive || e?.tile || s0 || [Math.floor(sc.w / 2), Math.floor(sc.h / 2)]; if (!near && e?.tile && !e.arrive) t = [e.tile[0], e.tile[1] - 1]; const [x, y] = freeNear(id, t[0], t[1]); G.place(m, id, x, y); G.unstick?.(m, true); }

  // ================= Story =================
  function story(pane) {
    const D = world.drama || {}, nm = id => G.people[id]?.short || id, placeName = v => G.places[v.at]?.name || G.scene(v.scene)?.name || '';
    const sc = section('Make it happen', 'Any written scene, set piece or unsigned note, now. Time moves to when it can happen.', true);
    const vig = select((D.vignettes || []).map(v => [v.id, `${v.who.map(nm).join(' & ')} · ${placeName(v)}${v.season ? ' · ' + v.season : ''}`]), D.vignettes?.[0]?.id, 'A written scene');
    sc.appendChild(el('h4', '', 'A scene between people')); sc.appendChild(chips(vig, btn('Go and watch it', () => playVignette((D.vignettes || []).find(v => v.id === vig.value)), 'chip go')));
    const evs = select((D.calendar || []).map(e => [e.id, `${e.name}${e.season ? ' · ' + e.season + ', day ' + e.day : ''}`]), D.calendar?.[0]?.id, 'A set piece');
    sc.appendChild(el('h4', '', 'A set piece')); sc.appendChild(chips(evs, btn('Go to it', () => goEvent((D.calendar || []).find(e => e.id === evs.value)), 'chip go')));
    const wh = select((D.whispers || []).map((w, i) => [String(i), `An unsigned note · ${w.season || 'any season'}, day ${w.day || '?'}`]), '0', 'A whisper');
    sc.appendChild(el('h4', '', 'A whisper')); sc.appendChild(chips(wh, btn('Send it now', () => { const w = (D.whispers || [])[+wh.value], m = me(); if (!w) return; G.notes.deliver(m.id, { from: w.from || null, kind: 'note', text: String(w.text).replace(/\{name\}/g, m.short), anon: !w.from }); if (w.sets) G.state.flags[w.sets] = 1; done('A note', 'It is waiting in your Notes (N).'); }, 'chip go')));
    sc.appendChild(el('h4', '', 'Or')); sc.appendChild(chips(btn('A scene that writes itself, here', () => { if (G.state.drama) G.state.drama.lastT = -1e9; done('A scene', 'One will start between two people near you who are standing about (give it a few seconds).'); }),
      btn('Tonight’s party', () => { const pl = G.places[G.partyPlace?.()]; if (!pl) return; ui.close(); G.jumpTo(Math.max(clock.hour(), 22)); G.goQuietly(pl.scene, pl.id); }), btn('Replay the opening', () => { if (!G.state.drama) return; G.state.drama.opened = 0; ui.close(); G.drama.opening(); })));
    // hidden things: where, never what
    const sec = section('Hidden things', 'Where they are, never what they mean. That part is yours to find.', true);
    sec.appendChild(toggle('secrets', 'Show where things are hidden', 'A soft gold light on anything not yet found, in the room you are in.'));
    const where = secretScenes(), box = el('div', 'cht-rows');
    if (!where.length) box.appendChild(el('p', 'cht-sub', 'You have found everything there is to find.'));
    for (const w of where) { const r = el('div', 'cht-row', `<span><b>${esc(sceneLabel(w.id))}</b><small>${w.n === 1 ? 'One thing' : w.n + ' things'} not yet found${w.rooms.length ? ' · ' + esc(w.rooms.join(', ')) : ''}</small></span>`);
      r.appendChild(chips(w.id === G.here() ? el('small', '', 'You are here') : btn('Go there', () => { C().secrets = 1; goScene(w.id, w.at); }))); box.appendChild(r); }
    sec.appendChild(box);
    // the summer, over
    const rs = section('Start the summer’s story over', 'Every scene can be stumbled on again, every invitation and note comes again, every set piece plays again. Your friends, loves, money and things stay.', true);
    rs.appendChild(chips(btn('Start the story over…', () => ui.choose('Start the story over?', 'The scenes you have watched, the notes and invitations, the set pieces and what they set in motion are forgotten. Everything else stays.', [
      { t: 'Start it over', f: () => { resetStory(false); done('The story starts over', 'It will find you again.'); } },
      { t: 'Start it over, and replay the opening', f: () => { resetStory(true); } },
      { t: 'Keep it as it is', f: () => {} }]), 'chip warn')));
    pane.append(sc, sec, rs);
  }
  function playVignette(v) { if (!v) return; const m = me(); ui.close();
    if (v.season) G.setSeason(v.season); for (let i = 0; i < 7 && v.days && !v.days.includes(G.clock.weekday()); i++) G.skip(1440);
    if (v.hours) G.jumpTo(v.hours[0] + .2); for (const f of [].concat(v.after || [])) G.state.flags[f] = 1; if (G.state.drama) { delete G.state.drama.seen?.[v.id]; G.state.drama.lastT = -1e9; }
    const scId = v.scene || G.places[v.at]?.scene, pl = G.places[v.at], sp = pl?.spots?.map(s => Array.isArray(s) ? s : G.scene(scId)?.spots?.[s]).find(Boolean) || v.tile;
    if (scId && sp) { const [x, y] = freeNear(scId, sp[0] + 3, sp[1] + 1); G.place(m, scId, x, y); } }
  function goEvent(ev) { if (!ev) return; ui.close(); if (ev.season) G.setSeason(ev.season);
    for (let i = 0; i < 7 && G.clock.dayOfSeason() !== ev.day; i++) G.skip(1440); G.jumpTo((ev.from || 19) + .3); const pl = G.places[ev.place]; if (pl) G.goQuietly(pl.scene, pl.id); }
  const unfound = o => o.kind === 'furniture' && o.secret && !G.state.found?.includes(o.secret.id) && !o.found;
  function secretScenes() { const out = []; for (const id of sceneIds()) { const sc = G.scene(id), list = (sc.objects || []).filter(unfound); if (!list.length) continue;
      const rooms = [...new Set(list.map(o => sc.roomOf?.(o.f.x, o.f.y)?.name).filter(n => n && n !== sc.name))];
      out.push({ id, n: list.length, rooms, at: [list[0].f.x, list[0].f.y + (list[0].f.d || 1)] }); }
    return out.sort((a, b) => sceneLabel(a.id).localeCompare(sceneLabel(b.id))); }
  function resetStory(opening) { const D = world.drama || {}, S = (G.state.drama ||= { seen: {}, sent: {}, beats: {}, steps: {}, last: 0, coded: {} }), fl = G.state.flags ||= {};
    S.seen = {}; S.sent = {}; S.beats = {}; S.coded = {}; S.lastT = -1e9;
    for (const v of D.vignettes || []) { for (const f of [].concat(v.sets || [])) delete fl[f]; delete fl['saw_' + v.id]; }
    for (const e of D.calendar || []) delete fl['event_' + e.id];
    for (const w of D.whispers || []) for (const f of [].concat(w.sets || [])) delete fl[f];
    save(); if (opening) { S.opened = 0; ui.close(); G.drama.opening(); } }

  // ================= Unlocks =================
  function unlocks(pane) {
    const m = me();
    // clothes
    const cl = section('Every outfit', 'From every closet and every rail, into yours. Put them back whenever you like.');
    const st = () => { const n = G.wardrobe(m).filter(o => o.cheat).length; return n ? `Your closet has <b>${n}</b> extra outfits in it.` : 'Your closet is your own.'; };
    const line = el('p', 'cht-st', st()), sex = m.def.look?.sex || 'f';
    cl.appendChild(chips(btn(`Everything that suits you (${allOutfits(m, sex).length})`, () => { setOutfits(m, 'same'); line.innerHTML = st(); done('Your closet', 'Open it to choose.'); }, 'chip go'), btn(`Everything there is (${allOutfits(m, null).length})`, () => { setOutfits(m, 'all'); line.innerHTML = st(); done('Your closet', 'Everything, whoever it was cut for.'); }), btn('Put them back', () => { setOutfits(m, null); line.innerHTML = st(); done('Your closet', 'Your own things again.'); }, 'chip warn')));
    cl.appendChild(line);
    // free things
    const fr = section('Everything free', 'Shops, the catalogue in build mode, taxis, the bill at dinner, a party you throw.');
    fr.appendChild(toggle('money', 'Nothing costs a thing', 'Every price is on the house. Your money shows ∞ while this is on.'));
    // jobs
    const jb = section('Any job, any rank', 'Take any job at any step. Turn on No work needed (Rules) to be paid without the shifts.', true), jr = el('div', 'cht-rows');
    const W = G.work; if (!W) jr.appendChild(el('p', 'cht-sub', 'There is no work in this world.'));
    for (const [id, j] of Object.entries(W?.jobs || {})) { const J = W.mine()[id], r = el('div', 'cht-row', `<span><b>${esc(j.name)}</b><small>${esc(G.places[j.place]?.name || '')}${J ? ' · now: ' + esc(W.rankOf(id)[0]) : ''}</small></span>`);
      r.appendChild(chips(j.ranks.map(([title], k) => { const b = btn(title, () => { if (!W.mine()[id]) W.hire(id); const JJ = W.mine()[id]; if (JJ) { JJ.rank = k; JJ.good = Math.max(JJ.good || 0, (j.up || 4) * k); } done(title, j.name); render(pane); }); if (J && (J.rank || 0) === k) b.classList.add('on'); return b; }),
        J ? btn('Leave', () => { W.quit(id); render(pane); }, 'chip warn') : null)); jr.appendChild(r); }
    jb.appendChild(jr);
    // businesses
    const bz = section('Any business', 'Yours this minute, staff and all. Give it up and it goes back on the market.'), br = el('div', 'cht-rows'), B = G.business;
    if (!B) br.appendChild(el('p', 'cht-sub', 'Nothing here is for sale.'));
    for (const [id, f] of Object.entries(B?.forSale || {})) { const b = B.owned(id), mineB = b && b.by === m.id, r = el('div', 'cht-row', `<span><b>${esc(b?.name || f.name)}</b><small>${mineB ? 'Yours' : b ? `${esc(G.people[b.by]?.short || 'Someone')}'s` : 'For sale · ' + G.price(f.price)}</small></span>`);
      r.appendChild(chips(mineB ? [btn('Run it', () => { ui.close(); B.manage(id); }, 'chip go'), btn('Give it up', () => { delete G.state.biz[id]; delete G.state.flags['owns_' + id]; done('Given up', f.name); render(pane); }, 'chip warn')] : [btn('Make it mine', () => { own(id, f); done('It\'s yours', f.name); render(pane); }, 'chip go')]));
      br.appendChild(r); }
    bz.appendChild(br);
    // a home anywhere
    const hm = section('Live anywhere', 'Make any house your home: you sleep there, H takes you there, and you can redecorate it. Go back to your own whenever you like.', true), hr = el('div', 'cht-rows');
    const curHome = m.def.home?.scene, own0 = m._homeC0?.scene || curHome;
    hm.querySelector('.cht-sub').insertAdjacentHTML('afterend', `<p class="cht-st">You live at <b>${esc(curHome ? sceneLabel(curHome) : 'nowhere yet')}</b>${m._homeC0 && curHome !== own0 ? ` · your own home is ${esc(sceneLabel(own0))}` : ''}.</p>`);
    const back = chips(m._homeC0 ? btn('Back to my own home', () => { setHome(m, null); done('Home', sceneLabel(me().def.home?.scene)); render(pane); }, 'chip warn') : null, curHome ? btn('Go home now', () => goScene(curHome)) : null); if (back.childNodes.length) { back.style.margin = '0 0 8px'; hm.appendChild(back); }
    for (const id of homeScenes()) { if (id === curHome) continue; const r = el('div', 'cht-row', `<span><b>${esc(sceneLabel(id))}</b><small>${esc(G.household?.(id)?.sub || (G.household?.(id) ? '' : 'Nobody lives here'))}</small></span>`);
      r.appendChild(chips(btn('Live here', () => { setHome(m, id); done('Home', `You live at ${sceneLabel(id)} now.`); render(pane); }, 'chip go'), btn('Visit', () => goScene(id)))); hr.appendChild(r); }
    hm.appendChild(hr);
    pane.append(cl, fr, jb, bz, hm);
  }
  function own(id, f) { const m = me(); (G.state.biz ||= {})[id] = { by: m.id, name: f.name, price: 'fair', hours: f.hours || 'day', staff: (f.keep || []).filter(p => G.people[p]), lines: (f.lines || []).slice(0, 4).map(l => l[0]), rep: 30, ledger: [], lastDay: clock.dayIndex(), bought: clock.dayIndex(), paid: 0, days: {} };
    G.state.flags['owns_' + id] = 1; }
  // ---- outfits: built from the world at load (never saved: only which kind you chose, per person) ----
  function allOutfits(p, sex) {
    const out = [], seen = new Set(G.wardrobe(p).filter(o => !o.cheat).map(o => JSON.stringify(o.layers || [])));
    const add = (o, from) => { if (!o?.layers?.length || o.cheat || o.id === 'white_dress' || /white silk dress/i.test(o.name || '')) return; const key = JSON.stringify(o.layers); if (seen.has(key)) return; seen.add(key);
      out.push({ ...o, id: 'cx_' + strHash(key).toString(36), name: wornBy(o.name || 'something', false), desc: `${from ? from + '. ' : ''}${o.desc || ''}`.trim(), cheat: 1 }); };
    for (const q of Object.values(G.people)) { if (q === p || (sex && (q.def.look?.sex || 'f') !== sex)) continue; for (const o of q.def.wardrobe || []) if (!/^(own_|uniform_|cx_)/.test(String(o.id))) add(o, q.def.core ? `From ${q.short}'s closet` : ''); }
    for (const [sid, st] of Object.entries(world.venues?.stores || {})) for (const s of st.sections || []) for (const it of s.items || []) if (it.k === 'outfit' && (!sex || !it.sex || it.sex === sex)) add({ ...it.outfit, id: it.n }, `From ${G.places[sid]?.name || st.name || 'the shops'}`);
    for (const j of Object.values(world.venues?.jobs || {})) if (j.uniform) add(j.uniform, j.name);
    return out;
  }
  function setOutfits(p, kind) { const map = (C().outfits ||= {}); if (kind) map[p.id] = kind; else delete map[p.id]; if (!Object.keys(map).length) delete C().outfits; applyOutfits(p); save(); }
  function applyOutfits(p) { const kind = C().outfits?.[p.id]; const base = (p.def.wardrobe || []).filter(o => !o.cheat);
    p.def.wardrobe = kind ? [...base, ...allOutfits(p, kind === 'all' ? null : (p.def.look?.sex || 'f'))] : base;
    if (!p.def.wardrobe.some(o => o.id === p.outfit) && base[0]) p.outfit = base[0].id; G.pcacheClear?.(); }
  // ---- a home anywhere: def.home moves (and back); saved as state.cheats.homes[personId] ----
  function bedsIn(id) { const sc = G.scene(id); return (sc?.objects || []).filter(o => o.kind === 'furniture' && o.use === 'bed' && o.id && sc.spots?.[o.id]).map(o => o.id); }
  function homeScenes() { return world.homes.map(h => h.id).filter(id => bedsIn(id).length).sort((a, b) => sceneLabel(a).localeCompare(sceneLabel(b))); }
  function setHome(p, id) { const map = (C().homes ||= {});
    if (!id) { if (p._homeC0) p.def.home = p._homeC0; delete p._homeC0; delete map[p.id]; }
    else { const beds = bedsIn(id), taken = new Set(Object.values(G.people).filter(q => q !== p && q.def.home?.scene === id).map(q => q.def.home.bed)), bed = beds.find(b => !taken.has(b)) || beds[0];
      p._homeC0 ||= p.def.home; const h = { ...p._homeC0, scene: id, bed }; delete h.shared; p.def.home = h; map[p.id] = { scene: id, bed }; }
    if (!Object.keys(map).length) delete C().homes; p.mind = null; p.goalKey = null; save(); }
  function applyHomes() { for (const [id, h] of Object.entries(C().homes || {})) { const p = G.people[id]; if (!p || !G.scene(h.scene)) { delete C().homes[id]; continue; } p._homeC0 ||= p.def.home; p.def.home = { ...p._homeC0, scene: h.scene, bed: h.bed }; delete p.def.home.shared; } }

  // ================= Rules =================
  function rules(pane) {
    const s0 = section('House rules, suspended', 'Switch any of these on or off; they are saved with your game.', true), s = el('div', 'cht-togs'); s0.appendChild(s);
    s.appendChild(toggle('money', 'Free shopping', 'Shops, restaurants, the catalogue, taxis and parties charge nothing (your money shows ∞).'));
    s.appendChild(toggle('needs', 'Needs never drop', 'Food, fresh, sleep and joy stay where they are.'));
    s.appendChild(toggle('comeAlways', 'People always come when called', 'Whoever you call or text picks up and comes, now: no work, no sleep, no grudge in the way, and no cost.')); // REACH
    s.appendChild(toggle('noWork', 'No work needed', 'Your jobs pay every shift without you turning up. No warnings, nobody lets you go.'));
    s.appendChild(toggle('quiet', 'No consequences', 'Nothing you do becomes a rumour, and nobody keeps a memory of it. What they already know stays.', on => { if (on) C().quietAt = Math.round(clock.time); else delete C().quietAt; }));
    s.appendChild(toggle('travel', 'Instant travel', 'Anywhere on the map, in a moment: no time passes and no fare.'));
    s.appendChild(toggle('walls', 'Walk through walls', 'Walls, furniture, hedges and the sea no longer stop you.'));
    pane.appendChild(s0);
  }

  // ================= the rules at work: hooks (G.on), and three wrapped functions (rumour, memory, work.tick) =================
  // instant travel: every trip arrives at once (the map offers it first)
  G.on('beforeTravel', t => { if (t.kind === 'travel' && C().travel) { t.instant = true; t.trip = undefined; } }, { priority: 10, name: 'cheats:travel' });
  G.on('trip', pl => { if (!C().travel) return false; if (ui.goSheet) { ui.goSheet(pl, [{ k: 'now', t: 'Be there now', sub: 'instant travel is on', c: 'Be there now · instant travel', primary: true, f: () => G.travelTo(pl, true) }], { back: () => ui.openMap?.() }); return true; } /* EASE: the same sheet */ ui.choose(pl.label || pl.name, 'Instant travel is on: no time passes, no fare.', [{ t: 'Be there now', f: () => G.travelTo(pl, true) }, { t: 'Walk there and watch', f: () => G.journeyTo(pl, 'walk') }, { t: 'Back to the map', f: () => ui.openMap?.() }]); return true; }, { priority: 10, name: 'cheats:travel' });
  // walk through walls: game.js blocked() asks G.noclip
  Object.defineProperty(G, 'noclip', { get: () => !!G.state.cheats?.walls, configurable: true });
  // no consequences: no rumours about you, no memories of you
  const quietAbout = about => C().quiet && Array.isArray(about) && about.includes(me()?.id);
  { const r0 = G.social.rumour; G.social.rumour = (text, about = [], seen = []) => (quietAbout(about) ? { id: 0, text, about, knows: [], t: clock.time } : r0(text, about, seen)); }
  if (G.memory) { const n0 = G.memory.note; G.memory.note = (...a) => (C().quiet ? undefined : n0(...a)); }
  function hush() { const L = G.state.rumours, m = me(); if (!C().quiet || !L?.length || !m) return; const at = C().quietAt ?? 0; for (let i = L.length - 1; i >= 0; i--) if (L[i].about?.includes(m.id) && L[i].t >= at) L.splice(i, 1); }
  // no work needed: each shift that passes is paid as worked (and never counts as missed)
  function autoWork() { const W = G.work, m = me(); if (!W || !m) return; const cur = W.current?.(); let paid = 0, n = 0, up = null;
    for (const [id, J] of Object.entries(W.mine())) { const j = W.jobs[id]; if (!j) continue; const from = Math.max(J.checked ?? clock.time, clock.time - 1440 * 14), to = clock.time;
      for (let dd = Math.floor(from / 1440) - 1; dd <= Math.floor(to / 1440); dd++) { if (!j.days.includes(DAYS[((dd % 7) + 7) % 7]) || dd < (J.since ?? -1e9) || J.last === dd || (cur && cur.id === id && cur.day === dd)) continue;
        const b = dd * 1440 + j.hours[1] * 60; if (b <= from || b > to) continue; J.last = dd; J.shifts = (J.shifts || 0) + 1; J.good = (J.good || 0) + 1; paid += W.rankOf(id)[1]; n++;
        if (J.good >= (j.up || 4) * ((J.rank || 0) + 1) && (J.rank || 0) < j.ranks.length - 1) { J.rank = (J.rank || 0) + 1; up = j.ranks[J.rank][0]; } }
      J.strikes = 0; J.checked = to; }
    if (paid) { m.money += paid; done(n > 1 ? `${n} shifts, paid` : 'A shift, paid', `${G.price(paid)}, and you weren't even there.`); }
    if (up) setTimeout(() => done(`Promoted: ${up}`, ''), 1200); }
  if (G.work) { const w0 = G.work.tick; G.work.tick = dt => { if (C().noWork) autoWork(); w0(dt); }; }
  // the hidden things, softly lit (only where: the overlay never says what a thing is)
  G.on('overlay', (ctx, time, sc) => { if (!C().secrets || !sc?.objects || G.build?.active?.()) return; const t = performance.now() / 1000;
    for (const o of sc.objects) { if (!unfound(o)) continue; const w = (o.f.w || 1) * TS, d = (o.f.d || 1) * TS, x = o.x + w / 2, y = o.y - d / 2 - 3, r = Math.max(w, d) * .62 + 4 + Math.sin(t * 2.4) * 1.2;
      ctx.save(); const g = ctx.createRadialGradient(x, y, r * .2, x, y, r * 1.5); g.addColorStop(0, 'rgba(255,214,140,.38)'); g.addColorStop(1, 'rgba(255,214,140,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 1.5, 0, 7); ctx.fill();
      ctx.strokeStyle = `rgba(232,186,96,${.65 + Math.sin(t * 2.4) * .25})`; ctx.lineWidth = .9; ctx.setLineDash([2.2, 1.6]); ctx.lineDashOffset = -t * 4; ctx.beginPath(); ctx.ellipse(x, y, r, r * .78, 0, 0, 7); ctx.stroke();
      ctx.setLineDash([]); ctx.fillStyle = 'rgba(255,244,214,.95)'; for (let k = 0; k < 3; k++) { const a = t * 1.3 + k * 2.1; ctx.beginPath(); ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r * .78, .9, 0, 7); ctx.fill(); } ctx.restore(); } }, { name: 'cheats:secrets' });
  // what runs with the game: quiet rumours away
  { let acc = 0; G.on('tick', dt => { if ((acc += dt) < .5) return; acc = 0; hush(); }, { name: 'cheats:quiet' }); }

  // ---------------- at load: what was chosen before ----------------
  applyHomes();
  for (const id of Object.keys(C().outfits || {})) { if (G.people[id]) applyOutfits(G.people[id]); else delete C().outfits[id]; }

  return { open, pair, setHome, setOutfits, allOutfits, resetStory, secretScenes };
}
