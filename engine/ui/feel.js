// FEEL, the paper side: the car radio (a little walnut-and-chrome dial while you drive: the stations, a needle, the name lit
// amber; 1-4 or a click to change, the last button off) and the drive to the end of the island (a painted card: the sky as
// it is now, the bluff, the lighthouse, the car on the grass with whoever came, and what you can do there).
import { drawConvertible } from '../render/vehicles.js';
import { drawBust } from '../sim/people.js';
import { fill, pick, clamp } from '../core/util.js';

const CSS = `
.feel-radio{position:absolute;right:max(14px,env(safe-area-inset-right,0px));bottom:calc(16px + env(safe-area-inset-bottom,0px));width:248px;padding:9px 11px 10px;border-radius:16px;
  background:linear-gradient(180deg,#5a3a2a,#3e2619);border:1px solid rgba(255,226,180,.25);box-shadow:0 10px 30px rgba(30,14,10,.35),inset 0 1px 0 rgba(255,220,170,.18);color:#fbeed6;font-family:var(--f-body);transition:opacity .4s,transform .4s;z-index:3}
.layer:not(:empty)~.feel-radio{opacity:0;pointer-events:none}
.feel-radio.off{opacity:0;transform:translateY(10px);pointer-events:none}
.feel-radio .dial{position:relative;height:30px;border-radius:9px;background:linear-gradient(180deg,#f6e6c2,#e6cf9e);box-shadow:inset 0 2px 6px rgba(60,30,10,.45);overflow:hidden}
.feel-radio .dial i{position:absolute;bottom:3px;width:1px;background:rgba(80,50,30,.55)}
.feel-radio .dial em{position:absolute;top:3px;font:600 8px var(--f-display);font-style:normal;color:rgba(80,50,30,.75);transform:translateX(-50%)}
.feel-radio .needle{position:absolute;top:2px;bottom:2px;width:2px;background:#c8283a;box-shadow:0 0 6px rgba(255,80,60,.8);transition:left .5s cubic-bezier(.3,1.4,.5,1)}
.feel-radio .name{display:flex;align-items:baseline;gap:8px;margin:7px 2px 6px;min-height:20px}
.feel-radio .name b{font:italic 600 15px var(--f-display);color:#ffd79a;text-shadow:0 0 10px rgba(255,170,80,.55);white-space:nowrap}
.feel-radio .name small{font-size:13px;opacity:.8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.feel-radio .keys{display:flex;gap:5px}
.feel-radio .keys button{flex:1;height:24px;border-radius:7px;border:1px solid rgba(255,230,190,.25);background:linear-gradient(180deg,#efe8dc,#c9c0b0);color:#3a2a22;font:600 11px var(--f-display);cursor:pointer;box-shadow:0 2px 0 #2a1a10}
.feel-radio .keys button.on{background:linear-gradient(180deg,#ffd79a,#e8a85a);transform:translateY(1px);box-shadow:0 1px 0 #2a1a10}
.feel-radio .keys button:last-child{flex:.8}
@media (max-width:640px){.feel-radio{right:max(10px,env(safe-area-inset-right,0px));bottom:auto;top:calc(178px + env(safe-area-inset-top,0px));width:150px;padding:6px 7px 7px}.feel-radio .dial{height:20px}.feel-radio .dial em{display:none}.feel-radio .name{margin:5px 1px 5px}.feel-radio .name small{display:none}.feel-radio .name b{font-size:13px}.feel-radio .keys button{height:21px;font-size:10px}}
/* DRIVE: the bar while you drive: out, arrive (skip the rest), the car's menu; the keys, softly */
.feel-drive{position:absolute;left:50%;bottom:calc(62px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);display:flex;align-items:center;gap:6px;padding:6px;border-radius:999px;background:rgba(40,26,20,.72);backdrop-filter:blur(6px);color:#fbeed6;font-family:var(--f-body);z-index:3;transition:opacity .35s,transform .35s;box-shadow:0 8px 24px rgba(30,14,10,.3)}
.feel-drive.off{opacity:0;transform:translate(-50%,10px);pointer-events:none}
.feel-drive.hush,.feel-radio.hush{opacity:0!important;pointer-events:none!important} /* DRIVE (fixes): a dialog open (a moment, a choice): the bar and the radio step back, never over it */
.layer:not(:empty)~.feel-drive{opacity:0;pointer-events:none}
.feel-drive button{min-height:36px;padding:0 14px;border-radius:999px;border:1px solid rgba(255,230,190,.3);background:rgba(255,245,228,.12);color:#fbeed6;font:600 14px var(--f-body);cursor:pointer;white-space:nowrap}
.feel-drive button.go{background:#fbeed6;color:#3a2a22}
.feel-drive small{font-size:12px;opacity:.75;padding:0 8px 0 4px;white-space:nowrap}
@media (max-width:640px){.feel-drive{left:max(10px,env(safe-area-inset-left,0px));transform:none;bottom:calc(132px + env(safe-area-inset-bottom,0px));gap:5px;padding:5px}.feel-drive.off{transform:translateY(10px)}.feel-drive small{display:none}.feel-drive button{min-height:44px;padding:0 16px}}
@media (pointer:coarse){.feel-drive small{display:none}}
.ui:has(.feel-drive:not(.off)) .vn-chip{opacity:0!important;pointer-events:none!important} /* DRIVE (fixes 2): a place's corner card means nothing from the car (it sat under the bar on a phone) */
@media (max-width:1100px){.ui:has(.feel-drive:not(.off)) .inner{bottom:calc(124px + env(safe-area-inset-bottom,0px))}} /* DRIVE (fixes): the line above the drive bar, never on it */
@media (max-width:640px){.ui:has(.feel-drive:not(.off)) .toasts{top:calc(352px + env(safe-area-inset-top,0px))!important}} /* DRIVE (fixes 2): notices below the radio on a phone, not under it (fixes 3: and below the line) */
@media (max-width:640px){.ui:has(.feel-drive:not(.off)) .inner{top:calc(272px + env(safe-area-inset-top,0px));bottom:auto}} /* DRIVE (fixes 3): on a phone the line goes up top, under the radio: the lower half is the thumb's (the stick lands wherever it touches) */
.feel-card canvas{width:100%;height:auto;border-radius:14px;display:block;box-shadow:0 8px 24px rgba(60,30,20,.25)}
.feel-card p{font:italic 18px/1.4 var(--f-body);margin:12px 4px 10px;min-height:2.8em}
.feel-card .acts{display:flex;flex-wrap:wrap;gap:8px}
.feel-card .acts button{font:600 14px var(--f-body);border-radius:999px;border:1px solid var(--line);background:var(--card);padding:7px 14px;cursor:pointer;color:var(--ink)}
.feel-card .acts button.go{background:var(--ink);color:#fbf3e6}
.feel-card .acts button[disabled]{opacity:.45;cursor:default}
`;

export function makeFeelUI(G, ui, root) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const R = document.createElement('div'); R.className = 'feel-radio off'; root.appendChild(R);
  const stations = () => G.feel?.stations?.() || [];
  function drawRadio() { const L = stations(), cur = G.state.feel?.radio ?? -1, pos = i => 10 + i * (80 / Math.max(1, L.length - 1));
    R.innerHTML = `<div class="dial">${Array.from({ length: 21 }, (_, k) => `<i style="left:${5 + k * 4.5}%;height:${k % 5 ? 5 : 9}px"></i>`).join('')}${L.map((s, i) => `<em style="left:${pos(i)}%">${(s.name.match(/[\d.]+/) || [s.name.split(' ').pop()])[0]}</em>`).join('')}<span class="needle" style="left:${cur >= 0 ? pos(cur) : 96}%"></span></div>
      <div class="name"><b>${cur >= 0 ? L[cur]?.name : 'Radio off'}</b><small>${cur >= 0 ? L[cur]?.tag || '' : 'just the wind'}</small></div>
      <div class="keys">${L.map((s, i) => `<button type="button" data-i="${i}" class="${i === cur ? 'on' : ''}" title="${s.name}: ${s.tag}">${i + 1}</button>`).join('')}<button type="button" data-i="-1" class="${cur < 0 ? 'on' : ''}" title="Off">Off</button></div>`; }
  R.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (!b) return; G.feel?.setStation(+b.dataset.i); });
  R.addEventListener('pointerdown', e => e.stopPropagation());
  // DRIVE: the bar (sim/drive.js shows it while you're in the car)
  const B = document.createElement('div'); B.className = 'feel-drive off'; root.appendChild(B); let bT = null, bSig = '';
  function drawBar() { const Cr = G.feel?.driving?.(); if (!Cr) return; const arrive = Cr.mode === 'cruise' && Cr.dest?.pl && !Cr.dest.pl.pt, wheel = Cr.mode === 'cruise' && !Cr.chauffeur, sig = `${arrive}|${wheel}|${!!Cr.chauffeur}`; if (sig === bSig) return; bSig = sig;
    B.innerHTML = `${arrive ? '<button type="button" class="go" data-d="arrive">Arrive ⏩</button>' : ''}${wheel ? '<button type="button" data-d="wheel">Take the wheel</button>' : ''}<button type="button" data-d="out">Get out</button><button type="button" data-d="menu" aria-label="The car">Car…</button>${Cr.chauffeur ? '' : '<small>↑ go · ↓ brake · ←→ steer · E out</small>'}`; }
  B.addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (!b) return; const a = b.dataset.d; if (a === 'arrive') G.feel?.arrive?.(); else if (a === 'out') G.feel?.getOut?.(); else if (a === 'wheel') G.feel?.takeWheel?.(); else if (a === 'menu') G.feel?.carMenu?.(); bSig = ''; drawBar(); });
  B.addEventListener('pointerdown', e => e.stopPropagation());
  const hush = () => { const h = !!ui.blocking?.(); B.classList.toggle('hush', h); R.classList.toggle('hush', h); };
  function drivebar(show) { B.classList.toggle('off', !show); clearInterval(bT); bT = null; bSig = ''; hush(); if (show) { drawBar(); bT = setInterval(() => { if (!G.feel?.driving?.()) { B.classList.add('off'); B.classList.remove('hush'); R.classList.remove('hush'); clearInterval(bT); bT = null; return; } hush(); drawBar(); }, 150); } }

  // ---- the end of the island ----
  function paint(c, M, crew, color) {
    const g = c.getContext('2d'), W = c.width, H = c.height, h = G.clock.hour(), [, set] = G.clock.sun(), dk = G.clock.darkness(), gold = G.clock.golden(), t = performance.now() / 1000;
    const night = clamp(dk / .55, 0, 1), sky = g.createLinearGradient(0, 0, 0, H * .62);
    if (night > .6) { sky.addColorStop(0, '#0e1430'); sky.addColorStop(1, '#2a2e5a'); } else if (gold > .2 || (h > set - .3 && h < set + .8)) { sky.addColorStop(0, '#5a5a9a'); sky.addColorStop(.45, '#e88a8a'); sky.addColorStop(.8, '#ffc48a'); sky.addColorStop(1, '#ffe2a8'); } else { sky.addColorStop(0, '#6aa8d8'); sky.addColorStop(1, '#d8ecf4'); }
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    if (night > .6) { g.fillStyle = 'rgba(255,255,240,.8)'; for (let i = 0; i < 70; i++) g.fillRect((i * 97.3) % W, (i * 41.7) % (H * .55), 1.2, 1.2); }
    else if (gold > .15 || (h > set - .3 && h < set + .3)) { const sx = W * .78, sy = H * (.5 + clamp((h - (set - 1)) / 1.4, 0, 1) * .14), R2 = g.createRadialGradient(sx, sy, 0, sx, sy, 140); R2.addColorStop(0, 'rgba(255,236,180,.95)'); R2.addColorStop(.12, 'rgba(255,200,120,.8)'); R2.addColorStop(1, 'rgba(255,160,100,0)'); g.fillStyle = R2; g.fillRect(0, 0, W, H); }
    // the sea, with a path of light on it
    const hz = H * .6, sea = g.createLinearGradient(0, hz, 0, H); sea.addColorStop(0, night > .6 ? '#1a2a4a' : gold > .15 ? '#8a6a8a' : '#3d7fa8'); sea.addColorStop(1, night > .6 ? '#0a1424' : gold > .15 ? '#4a4a72' : '#1f4e74'); g.fillStyle = sea; g.fillRect(0, hz, W, H - hz);
    g.fillStyle = `rgba(255,${night > .6 ? 250 : 220},${night > .6 ? 230 : 160},.55)`; for (let i = 0; i < 40; i++) { const y = hz + 4 + i * i * .14, w = 6 + i * 1.6, x = W * .78 + Math.sin(t * 1.3 + i) * (4 + i * .8) - w / 2; g.fillRect(x, y, w, 1.2); }
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1; for (let i = 0; i < 6; i++) { const y = hz + 20 + i * 18 + Math.sin(t + i) * 2; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= W; x += 20) g.lineTo(x, y + Math.sin(x * .03 + t * 1.5 + i) * 1.5); g.stroke(); }
    // the bluff: grass on top, the clay face, rocks and surf at its foot
    g.fillStyle = night > .6 ? '#2a2a26' : '#8a6a4a'; g.beginPath(); g.moveTo(0, H * .52); g.bezierCurveTo(W * .25, H * .5, W * .4, H * .55, W * .5, H * .7); g.lineTo(W * .58, H); g.lineTo(0, H); g.fill();
    g.fillStyle = night > .6 ? '#1e2a1e' : '#6a8a4a'; g.beginPath(); g.moveTo(0, H * .5); g.bezierCurveTo(W * .25, H * .47, W * .38, H * .52, W * .48, H * .62); g.lineTo(W * .44, H * .64); g.bezierCurveTo(W * .3, H * .58, W * .2, H * .58, 0, H * .6); g.fill();
    g.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 8; i++) { const x = W * .5 + i * 10, y = H * .72 + i * 12 + Math.sin(t * 2 + i) * 2; g.beginPath(); g.ellipse(x, y, 10 + Math.sin(t * 3 + i) * 4, 2.5, 0, 0, 7); g.fill(); }
    // the lighthouse: white, the brown band, the lantern
    const lx = W * .17, ly = H * .5; g.fillStyle = '#f2ece0'; g.beginPath(); g.moveTo(lx - 13, ly); g.lineTo(lx - 8, ly - 120); g.lineTo(lx + 8, ly - 120); g.lineTo(lx + 13, ly); g.fill();
    g.fillStyle = '#7a4a2a'; g.beginPath(); g.moveTo(lx - 10.8, ly - 52); g.lineTo(lx - 9.6, ly - 76); g.lineTo(lx + 9.6, ly - 76); g.lineTo(lx + 10.8, ly - 52); g.fill();
    g.fillStyle = '#2a2224'; g.fillRect(lx - 11, ly - 124, 22, 4); g.fillRect(lx - 7, ly - 140, 14, 16); g.beginPath(); g.moveTo(lx - 8, ly - 140); g.lineTo(lx, ly - 150); g.lineTo(lx + 8, ly - 140); g.fill();
    g.fillStyle = night > .3 ? '#fff2c0' : 'rgba(200,220,230,.8)'; g.fillRect(lx - 5, ly - 138, 10, 12);
    if (night > .3) { const a = t * .6, R3 = g.createRadialGradient(lx, ly - 132, 0, lx, ly - 132, 40); R3.addColorStop(0, 'rgba(255,240,190,.9)'); R3.addColorStop(1, 'rgba(255,240,190,0)'); g.fillStyle = R3; g.fillRect(lx - 40, ly - 172, 80, 80);
      g.fillStyle = `rgba(255,240,190,${.22 * night})`; g.beginPath(); g.moveTo(lx, ly - 132); g.lineTo(lx + Math.cos(a) * W, ly - 132 + Math.sin(a) * 60 - 30); g.lineTo(lx + Math.cos(a) * W, ly - 132 + Math.sin(a) * 60 + 30); g.fill(); }
    g.fillStyle = '#e8e0d0'; g.fillRect(lx + 14, ly - 18, 30, 18); g.fillStyle = '#8a3a2a'; g.beginPath(); g.moveTo(lx + 12, ly - 18); g.lineTo(lx + 29, ly - 30); g.lineTo(lx + 46, ly - 18); g.fill(); // the keeper's house
    if (night < .7) { g.strokeStyle = 'rgba(60,60,70,.7)'; g.lineWidth = 1.3; for (let i = 0; i < 3; i++) { const x = W * (.4 + i * .12) + Math.sin(t * .4 + i) * 30, y = H * (.18 + i * .05), f = Math.sin(t * 6 + i) * 3; g.beginPath(); g.moveTo(x - 7, y + f); g.quadraticCurveTo(x - 3, y - 3, x, y); g.quadraticCurveTo(x + 3, y - 3, x + 7, y + f); g.stroke(); } }
    // the car on the grass, whoever came
    g.save(); g.translate(W * .3, H * .6); g.scale(2.6, 2.6); const me = G.me(), people = [me, ...crew], seats = [[-5, -4.8], [-5, 4.8], [-15.5, -4.8], [-15.5, 4.8]];
    drawConvertible(g, { x: 0, y: 0, h: Math.PI * .97, color, crew: people.map((p, i) => ({ p, fx: seats[i][0], fy: seats[i][1] })), v: 0, night: night > .5 }, t, (p, x, y, hh) => drawBust(G, g, p, x, y, hh, performance.now(), { wind: .25 })); g.restore();
    if (night > .3) { g.fillStyle = `rgba(20,24,50,${.35 * night})`; g.fillRect(0, 0, W, H); }
  }
  function montauk(M, crew, color, done) {
    const body = document.createElement('div'); body.className = 'feel-card'; const c = document.createElement('canvas'); c.width = 760; c.height = 360; body.appendChild(c);
    const p = document.createElement('p'); p.textContent = M.caption || ''; body.appendChild(p); const acts = document.createElement('div'); acts.className = 'acts'; body.appendChild(acts);
    const used = new Set(), me = G.me(), who = crew[0];
    let fin = false; const loop = () => { if (!c.isConnected) { if (!fin) { fin = true; done(res); } return; } paint(c, M, crew, color); requestAnimationFrame(loop); }; // closed any way at all: drive back
    const res = { did: [], sunset: false };
    const draw = () => { acts.innerHTML = ''; for (const [i, a] of (M.acts || []).entries()) { const b = document.createElement('button'); b.type = 'button'; b.textContent = a.t; if (used.has(i)) b.disabled = true;
        b.addEventListener('click', () => { used.add(i); res.did.push(a.t); const go = () => { const st = G.state; if (a.price && !st.cheats?.money) { if (me.money < a.price) { p.textContent = 'Not enough money for that.'; return; } me.money -= a.price; }
          if (a.sunset) { const [, set] = G.clock.sun(), h = G.clock.hour(); if (h < set - .7) st.time = G.clock.at(G.clock.day(), set - .5); else st.time += 30; res.sunset = true; } else st.time += a.mins || 30;
          me.mood = clamp(me.mood + (a.mood || 0), 0, 100); if (a.food) G.feed?.(me, a.food);
          for (const q of crew) { const R2 = G.social?.rel(q.id, me.id) || {}; G.social?.bump?.(q.id, me.id, 3, (R2.r || 0) >= 15 ? 3 : 0); if (a.sunset && (R2.r || 0) >= 35) G.pair?.(q, me, 'hug', 6000); }
          p.textContent = fill(who ? a.sayWith || a.say : a.say, { who: who?.short || '', name: me.short }); draw(); };
          go(); });
        acts.appendChild(b); }
      const back = document.createElement('button'); back.type = 'button'; back.className = 'go'; back.textContent = 'Drive back'; back.addEventListener('click', () => { fin = true; ui.close(); done(res); }); acts.appendChild(back); };
    draw(); ui.panel(M.name || 'The end of the road', crew.length ? `With ${crew.map(q => q.short).join(' and ')}.` : 'Just you, and the end of the land.', body, true); loop();
  }
  return { radio(show) { if (show) drawRadio(); R.classList.toggle('off', !show); }, drivebar, montauk, _pick: pick };
}
