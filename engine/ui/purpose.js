// PURPOSE, on the screen: the "Today" list folded into the Now card (two or three wishes, ticked as they come true; a tap on
// the little header folds it, remembered in settings.todayFold; on a phone it starts folded), quiet and never in the way: it
// hides with the Now card (a conversation, a panel, a scene), and once everything is done it says so and then goes. World-
// agnostic: words from world.today.words.
import { esc, el } from '../core/util.js';

const CSS = `
.now .today{border-top:1px solid rgba(228,209,178,.55);margin-top:1px;padding:3px 0 2px}
.now .today .th{all:unset;box-sizing:border-box;display:flex;width:100%;align-items:center;justify-content:space-between;gap:8px;cursor:pointer;font:italic 600 11px var(--f-display);letter-spacing:.08em;text-transform:uppercase;color:var(--ink2);padding:3px 2px 2px 0}
.now .today .th em{font:inherit;font-style:normal;letter-spacing:0;opacity:.8;transition:transform .3s}.now .today.fold .th em{transform:rotate(-90deg)}
.now .today .th small{font:italic 12px var(--f-body);letter-spacing:0;text-transform:none;margin-left:auto;margin-right:6px;opacity:.85}
.now .today.fold ul{display:none}
.now .today ul{list-style:none;margin:0;padding:0 0 2px}
.now .today li{display:flex;gap:8px;align-items:flex-start;padding:3px 0;font:13.5px/1.2 var(--f-body);color:var(--ink);animation:nowin .6s ease}
.now .today li i{flex:0 0 auto;width:11px;height:11px;margin-top:2px;border-radius:50%;border:1.4px solid rgba(201,160,90,.75);box-sizing:border-box;transition:background .4s,border-color .4s}
.now .today li.done{color:var(--ink2)}.now .today li.done span{text-decoration:line-through;text-decoration-color:rgba(201,160,90,.7)}
.now .today li.done i{background:var(--gold);border-color:var(--gold);box-shadow:0 0 0 3px rgba(201,160,90,.16)}
.now .today li.just i{animation:tdone 1.2s ease}
@keyframes tdone{0%{transform:scale(.6)}40%{transform:scale(1.5)}100%{transform:scale(1)}}
.now.fold .today{display:none}
@media (max-width:520px){.now .today li{font-size:13px}}
`;

export function makePurposeUI(G, ui, root) {
  if (!document.getElementById('purpose-css')) { const st = document.createElement('style'); st.id = 'purpose-css'; st.textContent = CSS; document.head.appendChild(st); }
  const W = () => G.world.today?.words || {};
  let box = null, sig = '', justDone = new Set();
  const nowEl = () => root.querySelector('.now');
  function mount() { const n = nowEl(); if (!n) return null; if (box && box.parentNode === n) return box;
    box = el('div', 'today', `<button class="th" type="button" aria-expanded="true"><span></span><small></small><em>▾</em></button><ul></ul>`); n.appendChild(box);
    const s = G.state.settings; if (s.todayFold == null && innerWidth <= 640) s.todayFold = true; setFold(!!s.todayFold);
    box.querySelector('.th').addEventListener('click', e => { e.stopPropagation(); s.todayFold = !s.todayFold; setFold(s.todayFold); G.saveNow?.(); });
    return box; }
  const setFold = f => { box?.classList.toggle('fold', f); box?.querySelector('.th')?.setAttribute('aria-expanded', String(!f)); };
  // shown while there's something on the list, and for a little while after the last one comes true
  let allDoneAt = 0;
  function has() { const L = G.today?.list?.() || []; if (!L.length) return false; if (L.every(t => t.done)) { if (!allDoneAt) allDoneAt = G.clock.time; return G.clock.time - allDoneAt < 90; } allDoneAt = 0; return true; }
  function render() { if (!G.today) return; const b = mount(); if (!b) return; const L = G.today.list() || [], show = has();
    b.hidden = !show; if (!show) return; const done = L.filter(t => t.done).length;
    const s2 = L.map(t => t.id + (t.done ? '+' : '') + t.t).join('|') + done; if (s2 === sig) return;
    for (const t of L) if (t.done && !sig.includes(t.id + '+')) justDone.add(t.id); sig = s2;
    b.querySelector('.th span').textContent = W().head || 'Today'; b.querySelector('.th small').textContent = done === L.length ? (W().allDone || 'All done') : `${done} / ${L.length}`;
    b.querySelector('ul').innerHTML = L.map(t => `<li class="${t.done ? 'done' : ''}${justDone.has(t.id) ? ' just' : ''}"><i></i><span>${esc(t.t)}</span></li>`).join(''); justDone.clear(); }
  setInterval(() => { try { render(); } catch (e) { console.warn('[today]', e); } }, 1000);
  return { has, render };
}
