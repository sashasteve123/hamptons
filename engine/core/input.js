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
    const act = { KeyE: 'act', Space: 'act', Enter: 'act', Escape: 'back', KeyM: 'map', KeyC: 'cast', KeyN: 'diary', KeyP: 'pause', KeyF: 'fullscreen', KeyH: 'home', KeyU: 'unstick', Slash: 'help', Backquote: 'cheats', KeyT: 'wait', KeyL: 'phone' }[e.code];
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
  // CALM SCREEN: on a touch screen a one-finger drag steers you instead (`stick`: a joystick under the thumb, drawn by
  // ui/calm-screen.js, which sets input.stickOn and input.analog); a second tap in the same place at once is not a second action
  const downs = new Map(); let drag = null, lastTap = null;
  canvas.addEventListener('pointerdown', e => { e.preventDefault(); if (e.pointerType === 'mouse' && e.button !== 0) return; /* CALM SCREEN: a right-click asks what a thing offers; it never walks you there */ downs.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (downs.size === 1) drag = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, moved: false, e }; else { if (drag?.stick) emit('stickend'); drag = null; } });
  canvas.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id || downs.size !== 1) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 7) return;
    if (!drag.moved) { drag.moved = true; try { canvas.setPointerCapture(e.pointerId); } catch (err) { } if (e.pointerType === 'touch' && input.stickOn?.()) { drag.stick = true; emit('stickstart', drag.x0, drag.y0); } else emit('dragstart'); }
    if (drag.stick) emit('stick', e.clientX - drag.x0, e.clientY - drag.y0); else emit('drag', dx, dy, e); drag.x = e.clientX; drag.y = e.clientY; });
  const up = e => { const d = drag; downs.delete(e.pointerId); if (!d || e.pointerId !== d.id) return; drag = null;
    if (d.stick) { emit('stickend'); return; }
    if (d.moved) { emit('dragend'); return; }
    if (e.type !== 'pointerup') return;
    if (e.pointerType === 'touch' && lastTap && e.timeStamp - lastTap.t < 320 && Math.hypot(d.x0 - lastTap.x, d.y0 - lastTap.y) < 18) return; // CALM SCREEN: a double tap is one tap
    lastTap = { t: e.timeStamp, x: d.x0, y: d.y0 }; emit('tap', toWorld(d.e), d.e); };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  const input = { keys, on, emit, analog: null, stickOn: null, get hover() { return hoverPt; }, dir() { return input.analog || [(keys.right ? 1 : 0) - (keys.left ? 1 : 0), (keys.down ? 1 : 0) - (keys.up ? 1 : 0)]; } };
  return input;
}
