// Hooks: how one feature extends another without wrapping its functions. World-agnostic.
// A feature registers a handler on a named event; the owner of the event runs them in a known order.
//   G.on(name, fn, { priority })  higher priority runs first; equal priorities run in the order they were added.
//                                 Returns a function that removes the handler.
//   emit(name, ...args)           every handler, in order (an error in one is logged and the rest still run)
//   claim(name, ...args)          handlers in order until one returns true: it has claimed the event
//   filter(name, value, ...args)  each handler may return a new value (undefined leaves it as it was)
//   passage(name, trip, done)     a trip goes past each handler in turn; a handler may hold it (return true) and call
//                                 trip.go() later to carry on from the next handler; done(trip) runs at the end
// The events the game uses (see engine/README.md, "Hooks"): act, hint, tick, draw, overlay, beforeTravel, talk,
// talkMenu, decide, menu, sound, diary.
export function makeHooks() {
  const H = {}; let seq = 0;
  const list = n => H[n] || [];
  function on(name, fn, opts = {}) {
    const L = (H[name] ||= []), h = { fn, p: opts.priority ?? 0, s: seq++, name: opts.name || '' };
    L.push(h); L.sort((a, b) => b.p - a.p || a.s - b.s);
    return () => { const i = L.indexOf(h); if (i >= 0) L.splice(i, 1); };
  }
  function emit(name, ...a) { for (const h of list(name)) { try { h.fn(...a); } catch (e) { console.error(`[${name}]`, e); } } }
  function claim(name, ...a) { for (const h of list(name)) if (h.fn(...a) === true) return true; return false; }
  function filter(name, v, ...a) { for (const h of list(name)) { const r = h.fn(v, ...a); if (r !== undefined) v = r; } return v; }
  function passage(name, t, done) {
    const L = list(name).slice(); let i = 0;
    const go = () => { while (i < L.length) { if (L[i++].fn(t, go) === true) return true; } return done(t); };
    t.go = go; return go();
  }
  // what is listening (debug)
  const names = () => Object.fromEntries(Object.entries(H).map(([k, L]) => [k, L.map(h => (h.name || '?') + (h.p ? `(${h.p})` : ''))]));
  return { on, emit, claim, filter, passage, names };
}
