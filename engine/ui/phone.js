// REACH (ui): your phone. The HUD's Phone button (or L), the Journal's "Call or write" tab and a person's page all lead here.
// - People: everyone you know, the ones you love and the close ones first, rivals last, each with Call and Text; the name opens
//   the card for writing a note (the old way, carried by hand). "Ask someone here…" at the top when you're somewhere you can.
// - Messages: the texts that came (and the answers to your invitations), newest first; one opens to be answered (ui.openNote).
// Calls and texts themselves are sim/reach.js (G.reach); the words are world.reach.
import { esc, el } from '../core/util.js';

export const PHONE_CSS = `
.phn{display:flex;flex-direction:column;gap:10px}
.phn .ph-top{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.phn .ph-top .chip{min-height:34px}
.phn .ph-ask{margin-left:auto}
.phn input[type=search]{width:100%;box-sizing:border-box;font:16px var(--f-body);padding:8px 12px;border:1px solid var(--line);border-radius:12px;background:#fff;color:var(--ink)}
.phn .ph-list{display:flex;flex-direction:column;gap:2px;max-height:min(58vh,560px);overflow:auto;overscroll-behavior:contain;padding:0 2px 4px}
.phn h4{margin:10px 2px 2px;font:italic 600 13px var(--f-display);letter-spacing:.08em;text-transform:uppercase;color:var(--ink2)}
.phn .ph-row{display:flex;align-items:center;gap:10px;padding:6px 4px;border-bottom:1px solid var(--line2);min-height:52px}
.phn .ph-row canvas{width:40px;height:40px;border-radius:50%;flex:0 0 auto;box-shadow:0 0 0 1.5px rgba(201,160,90,.55)}
.phn .ph-nm{all:unset;flex:1;min-width:0;display:flex;flex-direction:column;line-height:1.2;cursor:pointer;color:var(--ink)}
.phn .ph-nm b{font:600 15.5px var(--f-display)}.phn .ph-nm small{color:var(--ink2);font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.phn .ph-nm:focus-visible b{text-decoration:underline}
.phn .ph-b{all:unset;box-sizing:border-box;width:42px;height:42px;border-radius:50%;display:grid;place-items:center;cursor:pointer;border:1px solid var(--line);background:#fffaf3;flex:0 0 auto;transition:background .2s,border-color .2s}
.phn .ph-b:hover,.phn .ph-b:focus-visible{border-color:var(--gold);background:#fff3dc}
.phn .ph-b.call{background:#eaf1e2;border-color:#b9cfa6}.phn .ph-b.call:hover,.phn .ph-b.call:focus-visible{background:#dde9d0;border-color:#7f9f66}
.phn .ph-b svg{width:19px;height:19px}
.phn .ph-msg{all:unset;box-sizing:border-box;display:flex;gap:10px;align-items:center;padding:8px 4px;border-bottom:1px solid var(--line2);cursor:pointer;color:var(--ink);width:100%}
.phn .ph-msg:hover,.phn .ph-msg:focus-visible{background:rgba(201,160,90,.09)}
.phn .ph-msg span{flex:1;min-width:0;display:flex;flex-direction:column}.phn .ph-msg b{font:600 15px var(--f-display)}
.phn .ph-msg i{font-style:italic;color:var(--ink2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.phn .ph-msg.new b::after{content:" ●";color:var(--rose);font-size:11px}
.phn .ph-msg small{color:var(--ink2);font-size:12.5px;flex:0 0 auto}
.phn .ph-none{color:var(--ink2);font-style:italic;margin:8px 2px}
.btns .btn[data-a=phone]::before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 18 16'%3E%3Cg fill='none' stroke='%234a3434' stroke-width='1.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='5.4' y='1.2' width='7.2' height='13.6' rx='1.8'/%3E%3Cpath d='M8 12.4h2'/%3E%3C/g%3E%3C/svg%3E")}
@media (max-width:640px){.phn .ph-list{max-height:56vh}.phn .ph-b{width:44px;height:44px}}
`;
const ICON = {
  call: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6.2 2.6l2.1 3.3-1.4 1.6c.8 1.9 2.2 3.4 4.1 4.3l1.6-1.4 3.3 2.1-.9 2.6c-.3.7-1 1.1-1.8 1-5.4-.8-9.4-4.8-10.2-10.2-.1-.8.3-1.5 1-1.8z" fill="#5d7a4a"/></svg>',
  text: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3.5 4.5h13a1.5 1.5 0 0 1 1.5 1.5v6.5a1.5 1.5 0 0 1-1.5 1.5H9l-3.6 2.6v-2.6H3.5A1.5 1.5 0 0 1 2 12.5V6a1.5 1.5 0 0 1 1.5-1.5z" fill="none" stroke="#7a5a4a" stroke-width="1.5" stroke-linejoin="round"/></svg>',
};

export function makePhoneUI(G, ui) {
  { const st = document.createElement('style'); st.textContent = PHONE_CSS; document.head.appendChild(st); }
  const R = () => G.reach, me = () => G.me(), rel = (a, b) => G.social.rel(a, b);
  const ago = at => { const m = Math.max(0, Math.round(G.clock.time - at)); return m < 2 ? 'just now' : m < 60 ? `${m} min` : m < 1440 ? `${Math.round(m / 60)} h` : `${Math.round(m / 1440)} d`; };
  function thumb(p) { const c = document.createElement('canvas'); c.width = c.height = 80; const g = c.getContext('2d'); let pc = null;
    try { pc = p.core || rel(me().id, p.id).met ? G.portrait(p, 'smile', 1) : null; } catch (e) { pc = null; }
    if (pc) g.drawImage(pc, pc.width * .2, pc.height * .08, pc.width * .6, pc.width * .6, 0, 0, 80, 80); else { g.fillStyle = p.def.color || '#c9b49a'; g.fillRect(0, 0, 80, 80); g.fillStyle = '#fff'; g.font = '600 38px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(p.short[0], 40, 43); }
    return c; }
  // how you stand, in a word (what the phone's list says under a name)
  const word = p => { const m = me(), Rr = rel(p.id, m.id), M = rel(m.id, p.id); return Rr.dating || M.dating || Rr.lovers || Rr.engaged ? 'together' : Rr.r >= 45 || M.r >= 45 ? 'something there' : Rr.f >= 50 ? 'close' : Rr.f >= 20 ? 'a friend' : Rr.f <= -25 ? 'not a friend' : Rr.f < 0 ? 'cool with you' : 'you know each other'; };
  const known = () => { const m = me(); return Object.values(G.people).filter(p => R().reachable(p) && (rel(m.id, p.id).met || rel(p.id, m.id).met) && (p.def.age || 30) >= 14); };
  // the contacts: a search, then groups, each row with Call and Text
  function contacts(pane, after) {
    const m = me(), people = known(), Rr = p => rel(p.id, m.id), M = p => rel(m.id, p.id), last = {};
    for (const n of G.notes.box()) if (n.from && last[n.from] == null && n.at <= G.clock.time) last[n.from] = n;
    const groups = [['Love', p => Rr(p).dating || M(p).dating || Rr(p).lovers || Rr(p).r >= 40 || M(p).r >= 40], ['Close', p => Rr(p).f >= 45], ['Friends', p => Rr(p).f >= 10], ['Everyone else', p => Rr(p).f > -25], ['Rivals', () => true]];
    const wrap = el('div', 'phn'); pane.appendChild(wrap);
    const I = G.inviteUI, d = G.invite?.canHere?.();
    if (I && d && !d.closed && (d.kind !== 'home' || d.mine || d.host)) { const top = el('div', 'ph-top'); const b = el('button', 'btn primary ph-ask', esc(d.kind === 'home' && d.mine ? 'Ask someone over…' : `Ask someone to ${d.name}…`)); b.type = 'button'; b.addEventListener('click', () => I.openHere()); top.appendChild(b); wrap.appendChild(top); }
    if (people.length > 8) wrap.insertAdjacentHTML('beforeend', '<input type="search" placeholder="Search names" aria-label="Search names">');
    const list = el('div', 'ph-list'); wrap.appendChild(list);
    const draw = q => { list.innerHTML = ''; const seen = new Set(); let any = false;
      for (const [name, test] of groups) { const ps = people.filter(p => !seen.has(p.id) && test(p) && (!q || p.name.toLowerCase().includes(q) || p.short.toLowerCase().includes(q))).sort((a, b) => (b.core - a.core) || (Rr(b).f - Rr(a).f) || a.short.localeCompare(b.short)); if (!ps.length) continue; ps.forEach(p => seen.add(p.id)); any = true;
        list.appendChild(el('h4', '', esc(name)));
        for (const p of ps) { const row = el('div', 'ph-row'), n = last[p.id], sub = n && G.clock.time - n.at < 1440 * 2 ? `${n.kind === 'text' ? 'Texted' : 'Wrote'} ${ago(n.at)} ago: ${String(n.text).split('\n')[0]}` : word(p);
          row.appendChild(thumb(p)); const nm = el('button', 'ph-nm', `<b>${esc(p.name)}</b><small>${esc(sub)}</small>`); nm.type = 'button'; nm.title = `Write to ${p.short}`; nm.addEventListener('click', () => ui.openContact(p)); row.appendChild(nm);
          const tx = el('button', 'ph-b', ICON.text); tx.type = 'button'; tx.setAttribute('aria-label', `Text ${p.short}`); tx.title = `Text ${p.short}`; tx.addEventListener('click', () => { ui.close(); R().textMenu(p); after?.(); });
          const cl = el('button', 'ph-b call', ICON.call); cl.type = 'button'; cl.setAttribute('aria-label', `Call ${p.short}`); cl.title = `Call ${p.short}`; cl.addEventListener('click', () => { ui.close(); R().call(p); after?.(); });
          row.append(tx, cl); list.appendChild(row); } }
      if (!any) list.appendChild(el('p', 'ph-none', people.length ? 'No one by that name.' : 'Nobody in your phone yet. Go and meet people.')); };
    draw(''); const inp = wrap.querySelector('input'); inp?.addEventListener('keydown', e => e.stopPropagation()); inp?.addEventListener('input', () => draw(inp.value.trim().toLowerCase()));
  }
  // the texts that came, newest first
  function messages(pane) {
    const wrap = el('div', 'phn'), list = el('div', 'ph-list'); wrap.appendChild(list); pane.appendChild(wrap);
    const ms = G.notes.visible().filter(n => n.kind === 'text' || n.phone).slice(0, 30);
    if (!ms.length) list.appendChild(el('p', 'ph-none', 'No texts yet.'));
    for (const n of ms) { const p = G.people[n.from]; if (!p) continue; const b = el('button', 'ph-msg' + (n.read ? '' : ' new'), `<span><b>${esc(p.short)}</b><i>${esc(String(n.text).split('\n')[0])}</i></span><small>${esc(ago(n.at))}</small>`); b.type = 'button'; b.prepend(thumb(p)); b.querySelector('canvas').style.cssText = 'width:36px;height:36px;border-radius:50%';
      b.addEventListener('click', () => ui.openNote(n)); list.appendChild(b); }
  }
  function open(tab = 'people') {
    if (!R() || !me()) return ui.openNotes('write');
    const body = el('div', ''), unread = G.notes.visible().filter(n => (n.kind === 'text' || n.phone) && !n.read).length;
    body.innerHTML = `<div class="chips" style="margin:0 0 8px"><button class="chip${tab === 'people' ? ' on' : ''}" data-t="people" type="button">People</button><button class="chip${tab === 'msgs' ? ' on' : ''}" data-t="msgs" type="button">Messages${unread ? ` · ${unread}` : ''}</button></div>`;
    body.querySelectorAll('[data-t]').forEach(b => b.addEventListener('click', () => open(b.dataset.t)));
    const pane = el('div', ''); body.appendChild(pane);
    if (tab === 'msgs') messages(pane); else contacts(pane);
    ui.panel('Your phone', tab === 'msgs' ? 'Texts, and the answers to your invitations. Open one to answer it.' : 'Call anyone you know and hear the answer now; text, and they answer when they see it.', body);
  }
  return { open, contacts, messages };
}
