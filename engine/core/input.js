// Keyboard, pointer and touch, turned into a few plain intentions.
// Arrows/WASD walk, Shift runs, E/Space/Enter acts, Esc goes back. Click or tap to walk and use.
export function makeInput(canvas, toWorld) {
  const keys = {}, handlers = {};
  const on = (name, fn) => { (handlers[name] ||= []).push(fn); };
  const emit = (name, ...a) => (handlers[name] || []).some(fn => fn(...a) === true);
  const MAP = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ShiftLeft: 'run', ShiftRight: 'run' };
  addEventListener('keydown', e => {
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    const k = MAP[e.code];
    if (k) { keys[k] = true; if (k !== 'run') { e.preventDefault(); emit('move'); } return; }
    if (e.code === 'Backquote' && e.shiftKey) return; /* Shift+` is the debug panel; ` alone the cheats */
    const act = { KeyE: 'act', Space: 'act', Enter: 'act', Escape: 'back', KeyM: 'map', KeyC: 'cast', KeyN: 'diary', KeyP: 'pause', KeyF: 'fullscreen', KeyH: 'home', KeyU: 'unstick', Slash: 'help', Backquote: 'cheats', KeyT: 'wait' }[e.code];
    if (act) { e.preventDefault(); emit('key', act, e); }
    else if (/^Digit[1-9]$/.test(e.code)) emit('key', 'num' + e.code.slice(5), e);
  });
  addEventListener('keyup', e => { const k = MAP[e.code]; if (k) keys[k] = false; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
  // pointer
  let hoverPt = null;
  canvas.addEventListener('pointermove', e => { hoverPt = toWorld(e); emit('hover', hoverPt); });
  canvas.addEventListener('pointerleave', () => { hoverPt = null; emit('hover', null); });
  // a press is a tap if it doesn't travel; a press that travels is a drag (to look around), never also a tap
  const downs = new Map(); let drag = null;
  canvas.addEventListener('pointerdown', e => { e.preventDefault(); downs.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (downs.size === 1) drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, e }; else drag = null; });
  canvas.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id || downs.size !== 1) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 7) return; if (!drag.moved) { drag.moved = true; try { canvas.setPointerCapture(e.pointerId); } catch (err) { } emit('dragstart'); }
    emit('drag', dx, dy, e); drag.x = e.clientX; drag.y = e.clientY; });
  const up = e => { const d = drag; downs.delete(e.pointerId); if (d && e.pointerId === d.id) { drag = null; if (!d.moved && e.type === 'pointerup') emit('tap', toWorld(d.e), d.e); else if (d.moved) emit('dragend'); } };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  return { keys, on, emit, get hover() { return hoverPt; }, dir() { return [(keys.right ? 1 : 0) - (keys.left ? 1 : 0), (keys.down ? 1 : 0) - (keys.up ? 1 : 0)]; } };
}
