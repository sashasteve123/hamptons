// A calm screen: one interruption at a time, and a pace the player chooses. World-agnostic.
//  - The interruption gate. Anything that would break in on the player (a knock, the telephone, someone dropping by,
//    a note under the door, flowers on the step, a scene starting near you, a neighbour in a storm) asks first:
//    `G.calm.ok(kind)`. It says no while you're in a dialog or a panel, on a journey, on a date, in a moment (the
//    camera leaning in), in another interruption, or when one came less than `gap()` game minutes ago; the caller
//    postpones or tries again later. A yes is recorded, so the next one waits its turn.
//    Soft kinds (overheard talk, an admirer's look, a needs nudge) only need the screen to be free and a shorter gap,
//    and don't hold back the hard ones. `G.calm.free()` asks without recording; `G.calm.why()` says what's in the way.
//  - Pace (Settings → Pace): 'calm' (the default: longer gaps, fewer scenes in town, fewer letters) or 'lively' (as it
//    was). `G.calm.scale(n)` stretches a system's own gap by the pace; `G.calm.fewer(p)` thins a chance.
// Saved: state.calm = { last, soft } (game minutes of the last interruption of each weight). Settings: state.settings.pace.
const SOFT = new Set(['overheard', 'glance', 'needs', 'chatter']);

export function makeCalm(G) {
  const S = () => (G.state.calm ||= { last: -1e9, soft: -1e9 });
  const now = () => G.state.time, perf = () => performance.now();
  const pace = () => (G.state.settings.pace === 'lively' ? 'lively' : 'calm');
  // game minutes between two interruptions (hard), and after any interruption before a soft one
  const PACE = { calm: { gap: 75, soft: 25, scale: 1.7, fewer: .6 }, lively: { gap: 15, soft: 8, scale: 1, fewer: 1 } };
  const P = () => PACE[pace()];
  let cur = null; // the interruption on screen now: { kind, until (ms) }
  function why(kind) {
    const ui = G.ui, me = G.me?.();
    if (!me) return 'no one';
    if (ui?.blocking?.()) return 'dialog';
    if (G.journey?.()) return 'journey';
    if (G.romance?.live?.()) return 'date';
    if (G.momentView?.()) return 'moment';
    if (G.feel?.sailing?.() || G.feel?.driving?.() || G.feel?.car?.pending?.()) return 'away'; // DRIVE (fixes): out to the kerb for the car is on the way too
    if (cur && cur.until > perf()) return 'interruption';
    if (G.drama?.live?.()) return 'scene';
    if (G.town?.guest?.()) return 'guest';
    const s = S(), soft = SOFT.has(kind);
    if (soft ? now() - Math.max(s.soft, s.last) < P().soft : now() - s.last < P().gap) return 'recent';
    return '';
  }
  const calm = {
    pace, gap: () => P().gap,
    // may this interrupt now? yes records it (hold: real ms it's taken to last when it doesn't open a dialog)
    ok(kind = 'knock', hold = 12000) { if (calm.forced) { calm.did(kind, hold); return true; } if (why(kind)) return false; calm.did(kind, hold); return true; },
    free: kind => calm.forced || !why(kind), why,
    did(kind = 'knock', hold = 12000) { const s = S(); if (SOFT.has(kind)) s.soft = now(); else s.last = now(); cur = { kind, until: perf() + hold }; },
    busy: () => !!(cur && cur.until > perf()),
    scale: n => n * P().scale,
    fewer: p => p * P().fewer,
    // tests and the cheats: let the next one through
    reset() { const s = S(); s.last = s.soft = -1e9; cur = null; },
    forced: false,
  };
  return calm;
}
