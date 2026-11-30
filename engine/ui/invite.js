// INVITE (ui): "Invite someone here…" and "Ask someone to meet you there…". World-agnostic; words are world.invite.
// - The picker: everyone you know, best first, free above busy; who is free and who isn't (working until six, asleep,
//   out with someone), each one's likely answer in words ("probably yes", "busy until 6pm"), several at once (world.invite.max).
//   REACH: one person is a call (they answer on the line, and a yes sets off now), several a text each (answered when they
//   see it); without the phone, by telephone if there's one where you are, else by notes carried by hand.
// - Where it's offered: the place card (venue chip, ui/venue.js providers), the Now card when you're somewhere social and
//   alone or nearly so (and "On your way to …" while you walk somewhere), a long press on the floor (ui/calm-screen.js), a
//   person's page in People, the travel chooser (ui.goSheet's extra way) and today's diary.
// - Someone else's house: you ask the host first. Your own, with your party on: they're asked to the party; otherwise the
//   picker offers Host a party… for something bigger (sim/host.js).
import { esc, el, fill, pick, clamp } from '../core/util.js';

export const INVITE_CSS = `
.ivp{display:flex;flex-direction:column;gap:8px}
.ivp .ivs{width:100%;box-sizing:border-box;font:16px var(--f-body);padding:8px 12px;border:1px solid var(--line);border-radius:12px;background:#fff;color:var(--ink)}
.ivp .ivl{display:flex;flex-direction:column;gap:6px;max-height:min(54vh,520px);overflow:auto;padding:2px 2px 6px;overscroll-behavior:contain}
.ivp h4{margin:6px 2px 0;font:italic 600 12px var(--f-display);letter-spacing:.08em;text-transform:uppercase;color:var(--ink2)}
.ivp .ivr{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:10px;padding:6px 10px 6px 6px;border:1px solid var(--line2);border-radius:14px;background:var(--card,#fffaf3);cursor:pointer;min-height:54px;color:var(--ink);transition:border-color .2s,background .2s}
.ivp .ivr:hover,.ivp .ivr:focus-visible{border-color:var(--gold)}
.ivp .ivr canvas{width:40px;height:40px;border-radius:50%;border:1px solid var(--line);flex:0 0 auto}
.ivp .ivr .nm{flex:1;min-width:0;display:flex;flex-direction:column;line-height:1.15}
.ivp .ivr b{font:600 15.5px var(--f-display)}.ivp .ivr small{color:var(--ink2);font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ivp .ivr em{font:italic 14px var(--f-body);padding:3px 10px;border-radius:999px;white-space:nowrap;background:#efe8dc;color:#6a5a4a;flex:0 0 auto}
.ivp .ivr em.yes{background:#e3eedb;color:#3d5a2c}.ivp .ivr em.maybe{background:#f5ead0;color:#7a5a1e}.ivp .ivr em.no{background:#f1e2e2;color:#7a4646}.ivp .ivr em.busy{background:#e5e6ef;color:#4f5470}
.ivp .ivr i.tk{width:22px;height:22px;border-radius:50%;border:1.5px solid var(--line);flex:0 0 auto;display:grid;place-items:center;font:600 13px var(--f-body);font-style:normal;color:transparent}
.ivp .ivr.on{border-color:var(--gold);background:#fff6e4}.ivp .ivr.on i.tk{background:var(--gold);border-color:var(--gold);color:#fff}
.ivp .ivr.off{opacity:.5;cursor:default}
.ivp .ivf{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding-top:4px}
.ivp .ivf small{color:var(--ink2);font-style:italic;font-size:14px}.ivp .ivf .btn[disabled]{opacity:.5}
.ivp .ivh{font-size:14px;color:var(--ink2);font-style:italic;margin:0}.ivp .ivh button{all:unset;cursor:pointer;color:var(--rose,#a0526a);text-decoration:underline;font-style:normal}
@media (max-width:640px){.ivp .ivl{max-height:50vh}.ivp .ivr{min-height:58px}.ivp .ivr small{white-space:normal}}
`;

export function makeInviteUI(G, ui, root) {
  { const st = document.createElement('style'); st.textContent = INVITE_CSS; document.head.appendChild(st); }
  const I = G.invite, D = I.data || {}, L = D.lines || {}, me = () => G.me(), clock = G.clock, rel = (a, b) => G.social.rel(a, b);
  const cap = t => (t ? t.charAt(0).toUpperCase() + t.slice(1) : t), names = list => list.length <= 1 ? (list[0] || '') : list.slice(0, -1).join(', ') + ' and ' + list.at(-1);
  const S = () => (G.state.inviteUI ||= { hostOk: {} });
  const placeWord = d => d.kind === 'home' ? (d.mine ? 'yours' : d.name) : d.name;
  function thumb(p) { const c = document.createElement('canvas'); c.width = c.height = 80; const g = c.getContext('2d'); let pc = null;
    try { pc = p.core || rel(me().id, p.id).met ? G.portrait(p, 'smile', 1) : null; } catch (e) { pc = null; }
    if (pc) g.drawImage(pc, pc.width * .2, pc.height * .08, pc.width * .6, pc.width * .6, 0, 0, 80, 80); else { g.fillStyle = p.def.color || '#c9b49a'; g.fillRect(0, 0, 80, 80); g.fillStyle = '#fff'; g.font = '600 38px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(p.short[0], 40, 43); }
    return c; }
  const likeCls = a => /^probably yes|might wake/.test(a.word) ? 'yes' : /^maybe|^after/.test(a.word) ? 'maybe' : /^busy|^asleep|late for/.test(a.word) ? 'busy' : 'no';

  // ======================= the picker =======================
  // mode 'here' (come to where I am) or 'meet' (meet me there); o: { pre: [ids], at (when you'll get there), then }
  function open(mode, dest, o = {}) {
    const m = me(); if (!m || !dest) return; const party = I.hostFor(dest), how = G.reach ? 'phone' : G.notes?.canCall?.() ? 'call' : 'note', max = I.MAX;
    const list = I.candidates(dest, mode), chosen = new Set((o.pre || []).filter(id => list.some(x => x.p.id === id && !x.pend && !x.recent)).slice(0, max));
    const title = mode === 'meet' ? `Meet you at ${dest.kind === 'home' ? 'home' : dest.name}` : party ? `Ask someone to ${party.n.replace(/^(a|an) /i, 'your ')}` : dest.kind === 'home' && dest.mine ? 'Have someone over' : `Invite someone to ${dest.name}`;
    const mins = o.at ? Math.max(1, Math.round(o.at - clock.time)) : 0;
    const sub = [mode === 'meet' ? `You'll be there in about ${mins} minutes; they'll aim to arrive when you do.` : '', how === 'phone' ? 'Call one and hear the answer now, or text a few.' : how === 'call' ? 'There\'s a telephone here: a few quick calls.' : 'No telephone here: notes go by hand.', `Up to ${max} at once.`].filter(Boolean).join(' ');
    const body = el('div', 'ivp');
    if (list.length > 10) body.insertAdjacentHTML('beforeend', '<input class="ivs" type="search" placeholder="Search names" aria-label="Search names">');
    const ls = el('div', 'ivl'); body.appendChild(ls);
    if (dest.kind === 'home' && dest.mine && !party && G.hostMenuItem) { const it = G.hostMenuItem()?.[0]; if (it) { const hp = el('p', 'ivh', `Something bigger, with food and music? <button type="button">${esc(it[0])}</button>`); hp.querySelector('button').addEventListener('click', () => { ui.close(); it[1](); }); body.appendChild(hp); } }
    const foot = el('div', 'ivf', `<small></small><span style="display:flex;gap:8px;flex-wrap:wrap">${how === 'phone' ? '<button class="btn" type="button" data-text hidden>Text instead</button>' : ''}<button class="btn primary" type="button" data-send disabled>Ask</button></span>`); body.appendChild(foot);
    const send = foot.querySelector('[data-send]'), count = foot.querySelector('small'), alt = foot.querySelector('[data-text]');
    const rows = [];
    const draw = (q = '') => { ls.innerHTML = ''; const ql = q.trim().toLowerCase(); let head = null;
      const show = list.filter(x => !ql || x.p.name.toLowerCase().includes(ql) || x.p.short.toLowerCase().includes(ql));
      if (!show.length) ls.appendChild(el('p', 'ivh', list.length ? 'No one by that name.' : 'You don\'t know anyone to ask yet. Go and meet people.'));
      const grpOf = x => x.pend || x.recent ? 'Asked already' : x.a.free && !x.a.rival && x.a.p >= .22 && !x.a.why ? 'Free now' : 'Busy, asleep or not keen', ORDER = ['Free now', 'Busy, asleep or not keen', 'Asked already'];
      show.sort((x, y) => ORDER.indexOf(grpOf(x)) - ORDER.indexOf(grpOf(y))); // best first within each group (the list's own order)
      for (const x of show) { const grp = grpOf(x);
        if (grp !== head) { head = grp; ls.appendChild(el('h4', '', esc(grp))); }
        const st = G.relations?.standing ? G.relations.standing(x.p)[0] : '', off = x.pend || x.recent;
        const word = x.pend ? (I.live(x.p.id)?.stage === 'with' ? 'with you' : I.live(x.p.id)?.stage === 'asked' ? 'asked' : 'on the way') : x.recent ? 'asked a moment ago' : x.a.word;
        const b = el('button', 'ivr' + (chosen.has(x.p.id) ? ' on' : '') + (off ? ' off' : ''), `<i class="tk">✓</i><span class="nm"><b>${esc(x.p.short === x.p.name ? x.p.name : x.p.name)}</b><small>${esc([cap(st), x.a.status].filter(Boolean).join(' · '))}</small></span><em class="${off ? 'busy' : likeCls(x.a)}">${esc(word)}</em>`);
        b.type = 'button'; b.dataset.id = x.p.id; b.querySelector('.tk').after(thumb(x.p)); if (off) b.setAttribute('aria-disabled', 'true');
        b.setAttribute('aria-pressed', String(chosen.has(x.p.id)));
        b.addEventListener('click', () => { if (off) return; if (chosen.has(x.p.id)) chosen.delete(x.p.id); else if (chosen.size < max) chosen.add(x.p.id); else return G.toast(`${max} at once`, 'Send these first, or let one go.', { pri: 0 }); b.classList.toggle('on', chosen.has(x.p.id)); b.setAttribute('aria-pressed', String(chosen.has(x.p.id))); sync(); });
        ls.appendChild(b); rows.push(b); } };
    const sync = () => { const n = chosen.size, who = [...chosen].map(id => G.people[id].short); send.disabled = !n;
      send.textContent = !n ? (how === 'phone' ? 'Call' : how === 'call' ? 'Telephone' : 'Send a note') : how === 'phone' ? (n === 1 ? `Call ${who[0]}` : `Text ${n > 2 ? n : names(who)}`) : how === 'call' ? `Telephone ${n > 2 ? n : names(who)}` : `Send ${n > 1 ? n + ' notes' : 'a note to ' + who[0]}`;
      if (alt) alt.hidden = n !== 1; // REACH: one person: a call, or a text instead
      count.textContent = n ? `${n} of ${max}` : `Choose up to ${max}`; };
    draw(); sync();
    body.querySelector('.ivs')?.addEventListener('input', e => draw(e.target.value));
    const go = asText => { const ids = [...chosen]; if (!ids.length) return;
      if (how === 'phone' && ids.length === 1 && !asText) { ui.close(); return G.reach.call(G.people[ids[0]], { dest, kind: mode, at: o.at, then: o.then }); } // REACH: ring them; the answer on the line
      const sent = I.send(ids, dest, mode, { at: o.at, how: how === 'phone' ? 'text' : undefined }); ui.close();
      if (sent.length) G.toast(`${how === 'phone' ? (sent.length > 1 ? 'Texts to' : 'A text to') : how === 'call' ? 'Telephoned' : 'Notes to'} ${names(sent.map(g => G.people[g.who].short))}`, fill(pick(D.how?.[how === 'phone' ? 'text' : how] || ['']) || '', { place: (() => { const w = I.where(); return !w ? 'here' : w.kind === 'home' ? (w.mine ? 'home' : w.name) : w.name; })() }) + ' They\'ll answer soon.', { pri: 2, key: 'inv-sent' });
      o.then?.(); };
    send.addEventListener('click', () => go(false)); alt?.addEventListener('click', () => go(true));
    ui.panel(title, sub, body);
  }
  // here and now: the place, a word if it's shut, the host asked first in someone else's house
  function openHere(o = {}) {
    const m = me(), w = I.canHere(m); if (!m) return;
    if (!w) return G.toast('Not here', 'Somewhere with a little life: a club, a restaurant, the beach, or home.', { pri: 0 });
    if (w.closed) return G.toast(`${w.name} is closed`, 'Ask people somewhere that\'s open.', { pri: 0 });
    if (w.kind === 'home' && !w.mine) {
      const sc = m.scene, ok = S().hostOk[sc]; if (ok && clock.time - ok < 180) return open('here', w, o);
      const host = G.peopleHere().find(p => p !== m && !p.extra && p.pose !== 'sleep' && w.host && (p.id === w.host || G.household?.(sc)?.main?.includes?.(p)) && !p.playing);
      if (!host) return G.toast('You\'re a guest here', 'Ask whoever lives here first.', { pri: 0 });
      const R = rel(host.id, m.id), M = rel(m.id, host.id), yes = R.dating || R.lovers || R.engaged || M.dating || R.f >= 20 || (R.f >= 5 && (host.mood ?? 60) > 65);
      const said = I.say(host, yes ? 'hostYes' : 'hostNo');
      if (yes) S().hostOk[sc] = clock.time; else G.social.bump(host.id, m.id, 0);
      return ui.converse(host, yes ? 'smile' : 'neutral', [[1, L.hostAsk || 'Do you mind if I ask someone over?'], said], yes ? [{ t: 'Ask someone…', f: () => { ui.close(); open('here', w, o); } }, { t: 'Never mind', f: () => ui.close() }] : [{ t: 'Of course', f: () => ui.close() }]);
    }
    open('here', w, o);
  }
  // the travel chooser's extra way: ask people to meet you where you're going
  function meetWay(pl) { try { const d = I.destOf(pl); if (!d) return null; const here = I.where(); if (here && I.sameDest(here, d)) return null; // you're there already
      const w0 = G.ease?.ways?.(pl), mins = w0?.best?.mins || G.tripsTo(pl)[0]?.mins || 10; if (d.kind === 'place' && !openSoon(d.place, mins)) return null; const again = I.pending().some(g => g.kind === 'meet' && I.sameDest(g.dest, d));
      return { k: 'meet', t: again ? 'Ask someone else to meet you there…' : 'Ask someone to meet you there…', sub: 'they\'ll aim to arrive when you do', c: again ? 'Ask someone else to meet you…' : 'Ask someone to meet you there…', keep: 1, f: () => open('meet', d, { at: clock.time + mins + 2, then: () => ui.goSheet?.(pl) }) };
    } catch (e) { console.warn('invite meetWay', e); return null; } }
  const openSoon = (id, mins = 30) => { const o = G.places[id]?.open; if (!o) return true; const h = (clock.hour() + mins / 60) % 24; return (h >= o[0] && h < o[1]) || (o[1] > 24 && h < o[1] - 24); };
  // a long press on the floor
  const floor = () => { const w = I.canHere(); return w && !w.closed && (w.kind !== 'home' || w.mine || w.host) ? [{ t: w.kind === 'home' && w.mine ? 'Invite someone over…' : 'Invite someone here…', f: () => openHere() }] : []; };
  // a person's page: ask them here
  function personBtn(p, btn) { const w = I.canHere(); if (!w || w.closed || (w.kind === 'home' && !w.mine) || p.scene === me()?.scene || I.live(p.id)) return; btn(w.kind === 'home' ? `Ask ${p.short} over` : `Ask ${p.short} to ${w.name}`, () => { ui.close(); openHere({ pre: [p.id] }); }); }

  // ======================= the place card =======================
  G.venueUI?.providers.push(d => { const m = me(); if (!m || G.work?.current?.()) return null; const w = I.canHere(m); if (!w || w.closed) return null; if (w.kind === 'home' && !w.mine && !w.host) return null;
    const ow = I.onWay().length, wm = I.withMe().length, t = w.kind === 'home' && w.mine ? (I.hostFor(w) ? 'Ask someone to the party…' : 'Invite someone over…') : 'Invite someone here…';
    const title = w.kind === 'home' ? (w.mine ? (G.household?.(m.scene)?.title || 'Home') : w.name) : w.name;
    const nm = list => list.length === 1 ? G.people[list[0].who]?.short : `${list.length}`;
    return { title: d ? '' : title, sub: ow ? `${nm(I.onWay())} on the way` : wm ? `${nm(I.withMe())} ${wm === 1 ? 'is ' : ''}with you` : '', replace: !!(ow || wm), acts: [{ t, keep: 1, f: () => openHere() }] }; });

  // ======================= the Now card =======================
  let candT = -1e9, candN = 0, candFor = '';
  const freeFriends = w => { const k = (w.place || w.scene) + ':' + Math.floor(clock.time / 20); if (k === candFor) return candN; candFor = k; candN = I.candidates(w, 'here').filter(x => x.a.free && !x.a.rival && x.a.p >= .45 && !x.pend).length; return candN; };
  const alone = m => { const hereP = G.peopleHere().filter(p => p !== m && !p.extra && p.pose !== 'sleep' && (p.core || rel(m.id, p.id).met || rel(p.id, m.id).met) && !/work/.test(p.goal?.act || ''));
    const close = hereP.filter(p => Math.hypot(p.x - m.x, p.y - m.y) < 4 * 16 || p.follow === m.id); return close.length === 0 && hereP.filter(p => Math.hypot(p.x - m.x, p.y - m.y) < 10 * 16).length <= 1; };
  G.on('now', x => { try { const m = x.me, h = clock.hour(), ow = I.onWay();
    if (ow.length) { const ps = ow.map(g => G.people[g.who]).filter(Boolean), soonest = Math.min(...ow.map(g => g.arriveAt)), mins = Math.round(soonest - clock.time), d = ow[0].dest;
      x.add(58, { k: 'inv-way', cls: ow.some(g => G.social.rel(g.who, m.id).dating) ? 'love' : '', t: ps.length > 1 ? `${names(ps.map(p => p.short))} are on their way` : `${ps[0].short} is on the way`, s: `${d.kind === 'home' ? (d.mine ? 'To yours' : d.name) : d.name} · ${mins <= 2 ? 'any minute' : mins < 60 ? `about ${Math.round(mins / 5) * 5 || mins} min` : `by ${G.when(soonest).replace(/^today at /, '')}`}`, a: '' }); }
    else { const wt = I.waiting(); if (wt.length) x.add(30, { k: 'inv-wait', t: `Waiting to hear from ${names(wt.map(g => G.people[g.who]?.short).filter(Boolean))}`, s: wt[0].how === 'call' ? 'You telephoned' : wt[0].how === 'text' ? 'Your texts are out' : 'Your notes are out', a: '' }); }
    const j = G.journey?.(); if (j) { const d = I.destOf(j.pl); if (d && !I.pending().some(g => I.sameDest(g.dest, d))) { const mins = G.tripsTo?.(j.pl)?.[0]?.mins || 8;
        x.add(52, { k: 'inv-j', t: `On your way to ${d.kind === 'home' ? 'home' : d.name}`, s: 'Ask someone to meet you there', a: 'Ask', f: () => open('meet', d, { at: clock.time + mins }) }); } return; }
    if (I.pending().length || !(h >= 10 || h < 1.5)) return;
    const w = I.canHere(m); if (!w || w.closed || (w.kind === 'home' && !w.mine)) return; if (w.kind === 'home' && !(h >= 17 || h < 1)) return;
    if (!alone(m)) return; const n = freeFriends(w); if (!n) return;
    x.add(33, { k: 'inv-here', t: w.kind === 'home' ? 'A quiet evening in' : 'On your own here', s: `${n} ${n > 1 ? 'friends are' : 'friend is'} free`, a: w.kind === 'home' ? 'Ask over' : 'Invite', f: () => openHere() });
  } catch (e) { console.warn('invite now', e); } }, { name: 'invite' });

  // ======================= the diary: today's plans and parties =======================
  G.on('diary', pane => { try { pane.querySelectorAll('[data-go]').forEach(b => { const [sc, pid] = b.dataset.go.split('|'), d = pid && G.places[pid] ? I.destOf({ id: pid, ...(G.scene(sc)?.outdoor ? { tile: G.places[pid].spots.find(Array.isArray) } : { door: (() => { const dd = G.outdoor.doors.find(x => x.to === sc); return dd ? [dd.x, dd.y] : null; })() }) }) : null;
      if (!d) return; const a = el('button', 'btn', 'Ask someone'); a.type = 'button'; a.title = 'Ask someone to meet you there';
      a.addEventListener('click', () => { const mins = (() => { const dd = G.outdoor.doors.find(x => x.to === sc); return dd ? G.tripsTo({ x: dd.x, y: dd.y })[0].mins : 10; })(); ui.close(); open('meet', d, { at: clock.time + mins }); });
      b.before(a); }); } catch (e) { console.warn('invite diary', e); } }, { name: 'invite' });

  return { open, openHere, meetWay, floor, personBtn };
}
