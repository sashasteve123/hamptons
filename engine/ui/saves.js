// Several saves (Menu → Saves): six named slots besides the automatic one. Each keeps a little card (who you
// were playing, the day and season, your money, when it was saved) so they can be told apart without opening
// them. Loading a slot makes it the current game. World-agnostic.
export function makeSaves(G, store) {
  const N = 6, ui = G.ui, slot = i => 'slot' + i, metaOf = i => store.get('meta:' + slot(i), null);
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const card = () => { const me = G.me(), c = G.clock; return { name: '', who: me?.name || '', when: Date.now(), day: `${c.weekdayName()} ${c.clockStr()}`, season: c.season(), year: Math.floor(c.dayIndex() / (c.seasonLength * 4)) + 1, place: G.placeName?.() || '', money: me ? G.money(me) : '' }; };
  function saveTo(i, name) { G.save(); const s = G.state; if (!store.save(slot(i), s)) { ui.toast('Couldn\'t save', 'This browser isn\'t letting the game store anything.'); return false; } store.set('meta:' + slot(i), { ...card(), name: name || `Save ${i}` }); return true; }
  function loadFrom(i) { const s = store.load(slot(i)); if (!s) { ui.toast('That save is empty', ''); return; } store.save('auto', s); location.reload(); }
  function wipe(i) { store.clear(slot(i)); store.set('meta:' + slot(i), null); }
  const ago = t => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : new Date(t).toLocaleDateString(); };
  function open() {
    const body = document.createElement('div'); body.className = 'saves';
    const draw = () => { body.innerHTML = Array.from({ length: N }, (_, k) => { const i = k + 1, m = metaOf(i);
      return `<div class="slot${m ? '' : ' empty'}"><div class="sl"><b>${m ? esc(m.name) : `Slot ${i}`}</b><small>${m ? `${esc(m.who)} · ${esc(m.day)}, ${esc(m.season)}${m.year > 1 ? `, year ${m.year}` : ''} · ${esc(m.place)} · ${esc(m.money)}<br>saved ${ago(m.when)}` : 'Empty'}</small></div>
        <div class="sb"><button class="chip" data-a="save" data-i="${i}" type="button">${m ? 'Save over' : 'Save here'}</button>${m ? `<button class="chip" data-a="load" data-i="${i}" type="button">Load</button><button class="chip" data-a="rename" data-i="${i}" type="button">Rename</button><button class="chip" data-a="del" data-i="${i}" type="button">Delete</button>` : ''}</div></div>`; }).join('')
        + '<p class="sub" style="margin-top:12px">The game also saves itself every few minutes. Loading a slot makes it your current game.</p>'; };
    draw();
    body.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; const i = +b.dataset.i, m = metaOf(i);
      if (b.dataset.a === 'save') { const name = m?.name || `${G.me()?.short || 'My'}'s ${G.clock.season()}, ${G.clock.weekdayName()}`; if (saveTo(i, name)) { ui.toast('Saved', name); draw(); } }
      if (b.dataset.a === 'load') ui.choose(`Load “${m.name}”?`, 'Anything since your last save in this game will be lost unless you save it first.', [{ t: 'Load it', f: () => loadFrom(i) }, { t: 'Save this game first', f: () => open() }, { t: 'Cancel', f: () => open() }]);
      if (b.dataset.a === 'rename') { const row = b.closest('.slot').querySelector('.sl b'); row.innerHTML = `<input class="search" value="${esc(m.name)}" aria-label="Save name" style="max-width:240px">`; const inp = row.querySelector('input'); inp.focus(); inp.select();
        const done = () => { const v = inp.value.trim(); if (v) store.set('meta:' + slot(i), { ...metaOf(i), name: v }); draw(); }; inp.addEventListener('keydown', ev => { ev.stopPropagation(); if (ev.key === 'Enter') done(); if (ev.key === 'Escape') draw(); }); inp.addEventListener('blur', done); }
      if (b.dataset.a === 'del') ui.choose(`Delete “${m.name}”?`, 'This can\'t be undone.', [{ t: 'Delete', f: () => { wipe(i); open(); } }, { t: 'Keep it', f: () => open() }]); });
    ui.panel('Saves', 'Six slots of your own, as well as the one the game keeps for you.', body, true);
  }
  const css = document.createElement('style'); css.textContent = `.saves{display:flex;flex-direction:column;gap:8px}.saves .slot{display:flex;gap:12px;align-items:center;justify-content:space-between;background:#fff;border:1px solid var(--line);border-radius:12px;padding:10px 12px;flex-wrap:wrap}
.saves .slot.empty{background:transparent;border-style:dashed}.saves .sl{display:flex;flex-direction:column;gap:2px;min-width:200px;flex:1}.saves .sl b{font:600 16px var(--f-display)}.saves .sl small{color:var(--ink2);font-size:14px;line-height:1.3}.saves .sb{display:flex;gap:6px;flex-wrap:wrap}`;
  document.head.appendChild(css);
  return { open, saveTo, loadFrom };
}
