// The paper side of skills and hosting: the Skills page (Notes → Skills), the card for hosting a party (what, when,
// who, food, drinks, music, the rooms), the verdict afterwards, the party's line in the diary, the host's menu
// item, and the cheats for skills. Plain DOM in the game's own panel style (ui.js .panel, .chips, .row).
import { esc, el, pick, fill } from '../core/util.js';

const CSS = `
.skl{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:2px 22px}
.skl .s{padding:8px 2px 7px;border-bottom:1px solid var(--line)}
.skl .s header{display:flex;align-items:baseline;justify-content:space-between;gap:8px}.skl .s b{font:600 15px var(--f-display)}.skl .s em{font:italic 14.5px var(--f-body);color:var(--rose);white-space:nowrap}
.skl .dots{display:flex;gap:3px;margin:5px 0 3px}.skl .dots u{flex:1;height:5px;border-radius:3px;background:rgba(59,42,46,.12)}.skl .dots u.on{background:var(--gold)}
.skl .dots u.part{background:linear-gradient(90deg,var(--gold) var(--p),rgba(59,42,46,.12) var(--p))}
.skl small{color:var(--ink2);font-style:italic;font-size:14px;line-height:1.2;display:block}
.hostrep{margin:14px 0 0;padding:12px 14px;border:1px solid var(--line);border-radius:12px;background:#fffdf8}.hostrep b{font:600 15px var(--f-display)}.hostrep small{display:block;color:var(--ink2);font-style:italic}
.hostrep .hbar{height:5px;border-radius:3px;background:rgba(59,42,46,.1);overflow:hidden;margin:7px 0 6px}.hostrep .hbar u{display:block;height:100%;background:var(--rose)}
.host .chips{margin-bottom:2px}.host .desc{font:italic 15px var(--f-body);color:var(--ink2);margin:5px 2px 0;min-height:18px}
.host .guests{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:5px}
.host .g{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:7px;padding:4px 8px 4px 4px;border:1px solid var(--line);border-radius:999px;background:#fff;cursor:pointer;font:14px var(--f-body);color:var(--ink);min-width:0}
.host .g canvas{width:28px;height:28px;border-radius:50%;flex:0 0 auto;border:1px solid var(--line)}.host .g span{display:flex;flex-direction:column;min-width:0;line-height:1.05}.host .g b{font:600 13px var(--f-display);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.host .g small{color:var(--ink2);font-size:12px;font-style:italic}
.host .g:hover,.host .g:focus-visible{border-color:var(--gold)}.host .g.on{background:var(--ink);color:var(--paper);border-color:var(--ink)}.host .g.on small{color:#d8c8c0}.host .g.on canvas{border-color:var(--gold)}
.host .foot{position:sticky;bottom:-20px;margin:16px -22px -20px;padding:12px 22px;background:linear-gradient(rgba(251,245,236,.85),var(--paper) 30%);display:flex;align-items:center;justify-content:space-between;gap:12px;border-top:1px solid var(--line);flex-wrap:wrap}
.host .foot span{font:italic 16px var(--f-body);color:var(--ink2)}.host .foot b{font:600 17px var(--f-display);color:var(--ink);font-style:normal}
.host .chip small{font:italic 12px var(--f-body);opacity:.75;margin-left:4px}
.verdict .card{font-size:21px}.verdict .who{display:flex;flex-wrap:wrap;gap:6px;margin:2px 0 8px}.verdict .who canvas{width:38px;height:38px;border-radius:50%;border:1px solid var(--gold)}.verdict .who canvas.no{opacity:.35;filter:grayscale(1)}
.verdict dl{display:grid;grid-template-columns:auto 1fr;gap:6px 16px;margin:6px 0 4px;font-size:17px}.verdict dt{font:600 14px var(--f-display);color:var(--ink2);padding-top:2px}.verdict dd{margin:0;font-style:italic}
.verdict .stars{font-size:20px;color:var(--gold);letter-spacing:3px}
`;

export function makeSkillsUI(G, ui, root) {
  if (!document.getElementById('skills-css')) { const st = document.createElement('style'); st.id = 'skills-css'; st.textContent = CSS; document.head.appendChild(st); }
  const W = G.world, D = W.hosting || {}, L = D.lines || {};
  const layer = () => root.querySelector('.layer'), dlg = () => root.querySelector('.dlg');
  function panel(title, sub, body, wide) {
    const ly = layer(); if (!ly) return; if (!ly.firstChild) G.sound?.ui('open'); ly.innerHTML = ''; dlg()?.classList.add('off');
    const p = el('div', 'panel', `<button class="btn x" type="button" aria-label="Close">Close</button><h2>${esc(title)}</h2>${sub ? `<p class="sub">${esc(sub)}</p>` : ''}`); if (wide) p.style.width = 'min(1000px,96vw)';
    p.appendChild(body); ly.appendChild(p); p.querySelector('.x').addEventListener('click', ui.close); p.querySelector('.x').focus({ preventScroll: true }); return p;
  }
  function thumb(p, px = 28) { const c = document.createElement('canvas'); c.width = c.height = px * 2; const pc = G.portrait(p, 'smile', 1); if (pc) c.getContext('2d').drawImage(pc, pc.width * .2, pc.height * .08, pc.width * .6, pc.width * .6, 0, 0, px * 2, px * 2); return c; }
  const relWord = p => { const m = G.me(), R = G.social.rel(p.id, m.id); return R.dating ? 'together' : R.r >= 45 ? 'something there' : R.f >= 50 ? 'close' : R.f >= 20 ? 'a friend' : R.f <= -25 ? 'a rival' : R.f < 0 ? 'cool' : 'acquaintance'; };

  // ---- the Skills page ----
  function skillsPane(pane) {
    const S = G.skills, m = G.me(); if (!S || !m) return;
    pane.innerHTML = `<div class="skl">${S.list.map(s => { const L2 = S.level(m, s.id), pr = S.progress(m, s.id);
      return `<div class="s"><header><b>${esc(s.n)}</b><em>${esc(S.band(m, s.id))}</em></header><div class="dots" aria-label="${esc(s.n)}: level ${L2} of 10">${Array.from({ length: 10 }, (_, k) => k < L2 ? '<u class="on"></u>' : k === L2 && pr > .02 ? `<u class="part" style="--p:${Math.round(pr * 100)}%"></u>` : '<u></u>').join('')}</div><small>${esc(s.what)}</small></div>`; }).join('')}</div>`;
    const H = G.host; if (!H) return;
    const past = H.past().slice(-3).reverse(), band = { flop: 'a flop', fine: 'nice enough', lovely: 'lovely', triumph: 'a triumph' };
    pane.appendChild(el('div', 'hostrep', `<b>As a host</b> <small>${esc(H.repWord(m))}</small><div class="hbar"><u style="width:${Math.round(H.rep())}%"></u></div>${past.length ? past.map(p => `<small>${esc(p.n)}, ${esc(dayName(p.at))}: ${esc(band[p.band] || p.band)} · ${p.came} of ${p.asked} came</small>`).join('') : '<small>You haven\'t given a party yet. Host one from your diary when you\'re at home.</small>'}`));
  }
  const dayName = at => ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][Math.floor(at / 1440) % 7];

  // ---- the card for hosting a party ----
  let pick0 = null;
  function openHost() {
    const H = G.host, m = G.me(); if (!H || !m) return;
    if (H.live()?.host === m.id) { ui.close(); return H.hostMenu(); }
    const kinds = H.kinds(m); if (!kinds.length) return ui.toast('Not here', 'You can only host at your own house.');
    const o = pick0 && pick0.who === m.id ? pick0 : (pick0 = { who: m.id, kind: kinds[0].id, at: null, guests: [], food: null, drinks: 'cart', music: null, decor: ['candles'], forWho: m.id });
    if (!kinds.some(k => k.id === o.kind)) o.kind = kinds[0].id;
    const body = el('div', 'host'), people = H.invitable(m).slice(0, 40);
    const draw = () => {
      const k = H.kindOf(o.kind), ts = H.times(k); if (!ts.some(t => t.at === o.at)) o.at = ts[0]?.at ?? null;
      o.music ||= k.music; if (!o.food || (o.food === 'none' && k.food)) o.food = k.food ? 'cook' : 'none';
      o.guests = o.guests.filter(id => people.some(p => p.id === id));
      const n = o.guests.length, [lo, hi] = k.guests || [2, 16], price = H.cost(o, n), money = G.state.cheats.money ? '' : ` of ${G.money(m)}`;
      const chip = (grp, v, label, on, extra = '') => `<button class="chip${on ? ' on' : ''}" type="button" data-g="${grp}" data-v="${esc(String(v))}">${esc(label)}${extra}</button>`;
      body.innerHTML = `<h3>What</h3><div class="chips">${kinds.map(x => chip('kind', x.id, x.n, x.id === o.kind)).join('')}</div><p class="desc">${esc(k.desc || '')}</p>
        <h3>When</h3><div class="chips">${ts.length ? ts.map(t => chip('at', t.at, t.label, t.at === o.at)).join('') : '<span class="sub">No time soon enough.</span>'}</div>
        <h3>Who <small style="font:italic 14px var(--f-body)">· ${n} asked${n < lo ? `, ${lo} or more is best` : n > hi ? `, ${hi} is plenty` : ''}</small></h3><div class="guests"></div>
        ${k.cake ? `<h3>Whose birthday</h3><div class="chips">${[m.id, ...o.guests].map(id => chip('forWho', id, id === m.id ? 'Yours' : G.people[id].short, o.forWho === id)).join('')}</div>` : ''}
        <h3>The food</h3><div class="chips">${chip('food', 'cook', D.food?.cook || 'I\'ll cook', o.food === 'cook', '<small>anything you make that day</small>')}${chip('food', 'caterers', D.food?.caterers || 'Caterers', o.food === 'caterers', `<small>${G.price((D.catererPerGuest || 85) * Math.max(4, n + 1) * (1 - (G.skills?.level(m, 'business') || 0) * .03))}</small>`)}${k.food ? '' : chip('food', 'none', D.food?.none || 'Nothing to eat', o.food === 'none')}</div>
        <h3>The drinks</h3><div class="chips">${(D.drinks || []).map(([id, nm, pr]) => chip('drinks', id, nm, o.drinks === id, pr ? `<small>${G.price(pr)}</small>` : '')).join('')}</div>
        <h3>The music</h3><div class="chips">${(D.music || []).map(([id, nm]) => chip('music', id, nm, o.music === id, id === k.music ? '<small>suits it</small>' : '')).join('')}</div>
        <h3>The rooms</h3><div class="chips">${(D.decor || []).map(([id, nm, pr]) => chip('decor', id, nm, o.decor.includes(id), `<small>${G.price(pr)}</small>`)).join('')}</div>
        <div class="foot"><span>It comes to <b>${G.price(price)}</b>${esc(money)}</span><button class="btn primary" type="button" data-send ${n && o.at ? '' : 'disabled'}>${n ? `Send ${n} invitation${n > 1 ? 's' : ''}` : 'Choose your guests'}</button></div>`;
      const gl = body.querySelector('.guests');
      for (const p of people) { const b = el('button', 'g' + (o.guests.includes(p.id) ? ' on' : ''), `<span><b>${esc(p.short || p.name)}</b><small>${esc(relWord(p))}</small></span>`); b.type = 'button'; b.prepend(thumb(p, 14)); b.title = p.name;
        b.addEventListener('click', () => { const i = o.guests.indexOf(p.id); if (i >= 0) o.guests.splice(i, 1); else if (o.guests.length < (k.guests?.[1] || 16)) o.guests.push(p.id); draw(); }); gl.appendChild(b); }
      if (!people.length) gl.innerHTML = '<span class="sub">You don\'t know anyone yet. Go and meet people.</span>';
      body.querySelectorAll('[data-g]').forEach(b => b.addEventListener('click', () => { const g = b.dataset.g, v = b.dataset.v;
        if (g === 'decor') { const i = o.decor.indexOf(v); if (i >= 0) o.decor.splice(i, 1); else o.decor.push(v); } else if (g === 'at') o.at = +v; else { o[g] = v; if (g === 'kind') { o.music = null; o.food = null; } } draw(); }));
      body.querySelector('[data-send]')?.addEventListener('click', () => { const ev = H.plan(o); if (ev) { pick0 = null; ui.close(); } });
    };
    draw();
    panel('Host a party', `At ${G.scene(H.homeOf(m)?.main)?.name || 'home'}. The cards go out today; the answers come back by note.`, body, true);
  }

  // ---- the verdict, afterwards ----
  G.hostVerdict = ev => {
    if (ui.blocking()) { setTimeout(() => G.hostVerdict(ev), 1500); return; }
    const r = ev.result || {}, Lv = L.verdict || {}, body = el('div', 'notes verdict'), m = G.me(), H = G.host, stars = { flop: 1, fine: 2, lovely: 3, triumph: 4 }[r.band] || 1;
    const line = ev.noshow ? (L.hostGone || 'Nobody was home.') : pick(Lv[r.band] || ['It happened.']);
    const fq = r.food, food = ev.food === 'none' ? 'Nothing to eat' : ev.food === 'caterers' ? 'Caterers: silver trays, nobody complained' : !ev.dishes.length ? 'Nothing came out of the kitchen' : `${ev.dishes.map(d => d.name).slice(0, 3).join(', ')}${fq > .7 ? ': talked about all night' : fq > .45 ? ': eaten, enjoyed' : ': mostly pushed round the plate'}`;
    const drinks = { cart: 'The bar cart', champagne: 'Champagne, case after case', bartender: 'A bartender from the Dune Club' }[ev.drinks] + (ev.mixed ? ', and your own cocktails' : '');
    const music = (D.music || []).find(x => x[0] === ev.music)?.[1] || ev.music, rooms = ev.decor.length ? ev.decor.map(k => (D.decor || []).find(x => x[0] === k)?.[1]).join(', ') : 'As they are';
    const moment = [ev.toast === 'good' ? 'Your toast, which made someone cry' : ev.toast === 'ok' ? 'A toast, of sorts' : '', ev.moments.includes('piano') ? 'the piano' : '', ev.moments.includes('dance') ? 'you, on the dance floor' : '', ev.scenes.length ? (ev.scenes.includes('quarrel') ? 'a quarrel in the corner' : 'a scene everyone pretended not to see') : ''].filter(Boolean).join('; ');
    body.innerHTML = `<div class="card"><div class="from">${esc(ev.n)} · <span class="stars">${'★'.repeat(stars)}${'☆'.repeat(4 - stars)}</span></div><p>${esc(line)}</p></div>
      <div class="who"></div><dl><dt>Came</dt><dd>${r.came?.length || 0} of ${r.asked || ev.guests.length}</dd><dt>The food</dt><dd>${esc(food)}</dd><dt>The drinks</dt><dd>${esc(drinks)}</dd><dt>The music</dt><dd>${esc(music)}</dd><dt>The rooms</dt><dd>${esc(rooms)}</dd>${G.games?.verdictRows?.(ev) || '' /* GAMES: the table and the seating */}${moment ? `<dt>The moment</dt><dd>${esc(moment.charAt(0).toUpperCase() + moment.slice(1))}</dd>` : ''}</dl>
      <div class="hostrep"><b>As a host</b> <small>${esc(H.repWord(m))}</small><div class="hbar"><u style="width:${Math.round(H.rep())}%"></u></div></div>`;
    const who = body.querySelector('.who'); for (const g of ev.guests) { const p = G.people[g.id]; if (!p) continue; const c = thumb(p, 19); c.title = p.name + (g.came ? '' : g.yes ? ' (said yes, never came)' : ' (said no)'); if (!g.came) c.classList.add('no'); who.appendChild(c); }
    panel('After the party', 'The last car down the drive. The glasses, the candle ends, the quiet.', body);
  };

  // ---- the party in the diary, and the button to host one ----
  G.on('diary', pane => { // HOOKS: your parties and Host a party… in the diary
    const H = G.host, m = G.me(); if (!H || !m) return; const evs = H.H().events.filter(e => e.host === m.id && e.state !== 'done').sort((a, b) => a.at - b.at);
    const mk = pane.querySelector('[data-make]'); if (mk && G.atHome()) { const b = el('button', 'btn', 'Host a party…'); b.type = 'button'; b.style.marginLeft = '8px'; b.addEventListener('click', () => openHost()); mk.after(b); }
    if (!evs.length) return; const box = el('div', 'list'); box.style.marginBottom = '8px';
    for (const ev of evs) { const yes = ev.guests.filter(g => g.yes && g.replyAt <= G.clock.time).length, heard = ev.guests.filter(g => g.replyAt <= G.clock.time).length, wait = ev.guests.length - heard;
      const row = el('div', 'row', `<span><b>Your ${esc(ev.n.replace(/^an? /i, '').toLowerCase())}</b><br><small>${esc(ev.state === 'live' ? 'Now' : cap(G.when(ev.at)))} · at home · ${yes} said yes${wait ? `, ${wait} still to answer` : ''}</small></span>`);
      if (ev.state === 'live' && G.host.atVenue(ev)) { const b = el('button', 'btn primary', 'Host…'); b.type = 'button'; b.addEventListener('click', () => { ui.close(); G.host.hostMenu(); }); row.appendChild(b); }
      box.appendChild(row); }
    const h3 = el('h3', '', 'Your parties'); const first = pane.querySelector('h3'); if (first) { first.before(h3); first.before(box); } else { pane.appendChild(h3); pane.appendChild(box); }
  }, { name: 'skills' });
  G.hostMenuItem = () => { const H = G.host, m = G.me(); if (!H || !m) return []; if (H.live()?.host === m.id && H.atVenue(H.live())) return [['Your party…', () => { ui.close(); H.hostMenu(); }]]; return G.atHome() ? [['Host a party…', () => openHost()]] : []; };
  G.skillsPane = skillsPane;

  // ---- cheats: any skill, any level, for whoever you are ----
  G.cheatsExtra = body => {
    const S = G.skills; if (!S) return; const sec = el('div', '');
    sec.innerHTML = `<h3>Skills</h3><div class="chips"><select class="search" data-sk aria-label="Skill" style="max-width:240px">${S.list.map(s => `<option value="${s.id}">${esc(s.n)}</option>`).join('')}<option value="*">Every skill</option></select>${[0, 2, 4, 6, 8, 10].map(v => `<button class="chip" type="button" data-lv="${v}">${v}</button>`).join('')}</div>`
      + (G.host ? `<h3>Hosting</h3><div class="chips">${[['Unknown as a host', 0], ['A good host', 40], ['Legendary', 95]].map(([t, v]) => `<button class="chip" type="button" data-rep="${v}">${t}</button>`).join('')}</div>` : '');
    sec.querySelector('[data-sk]').addEventListener('keydown', e => e.stopPropagation());
    sec.querySelectorAll('[data-lv]').forEach(b => b.addEventListener('click', () => { const id = sec.querySelector('[data-sk]').value, m = G.me(); for (const s of id === '*' ? S.list : [S.by[id]]) S.set(m, s.id, +b.dataset.lv); ui.toast('Done', `${id === '*' ? 'Every skill' : S.by[id].n}: ${b.dataset.lv}`); }));
    sec.querySelectorAll('[data-rep]').forEach(b => b.addEventListener('click', () => { G.host.H().rep = +b.dataset.rep; ui.toast('Done', b.textContent); }));
    const go = body.querySelector('h3:last-of-type'); if (go) go.before(sec); else body.appendChild(sec);
  };
  return { openHost, skillsPane };
}
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
