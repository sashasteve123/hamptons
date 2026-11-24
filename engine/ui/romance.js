// Romance on paper: asking someone on a date (a card for each kind, with a little painted picture, then when), how it
// went (both your faces, the verdict, the line that stayed with you, where you are on the arc, and goodnight), a love
// letter to write, something from your bag to send round, and the postcard a drive becomes when there's no car to
// watch. Plain DOM in the game's paper style; the pictures are drawn once on small canvases. World-agnostic.
import { esc, el, cap, pick, fill } from '../core/util.js';

const CSS = `
.rm-pick{display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:12px;margin-top:6px}
.rm-card{display:flex;flex-direction:column;text-align:left;padding:0;border:1px solid var(--line2);border-radius:16px;background:var(--card);cursor:pointer;overflow:hidden;box-shadow:0 2px 10px rgba(70,38,28,.08);transition:transform .2s,box-shadow .2s,border-color .2s;font:inherit;color:var(--ink)}
.rm-card:hover,.rm-card:focus-visible{transform:translateY(-2px);border-color:var(--gold);box-shadow:0 8px 22px rgba(201,160,90,.22);outline:none}
.rm-card.on{border-color:var(--rose);box-shadow:0 0 0 2px rgba(196,110,128,.35),0 8px 22px rgba(196,110,128,.18)}
.rm-card canvas{width:100%;aspect-ratio:16/9;display:block}
.rm-card b{font:600 15px/1.2 var(--f-display);padding:9px 12px 0}
.rm-card small{color:var(--ink2);font-size:14px;padding:2px 12px 10px}
.rm-when{margin-top:14px;padding-top:12px;border-top:1px solid var(--line2)}
.rm-when h3{font:italic 600 18px var(--f-display);margin:0 0 8px}
.rm-when .chips{display:flex;flex-wrap:wrap;gap:8px}
.rm-when .chip{font:600 13px var(--f-display);border:1px solid var(--line);background:var(--card);border-radius:999px;padding:7px 13px;cursor:pointer;color:var(--ink)}
.rm-when .chip:hover,.rm-when .chip:focus-visible{border-color:var(--rose);outline:none}
.rm-tag{display:inline-block;font:italic 14px var(--f-body);color:var(--rose);margin-left:6px}
.rm-after{text-align:center}
.rm-pair{display:flex;align-items:center;justify-content:center;gap:14px;margin:2px 0 6px}
.rm-pair canvas{width:118px;height:142px;border-radius:60px 60px 18px 18px;border:1px solid var(--line);background:linear-gradient(180deg,#f8efe4,#e8d3be);box-shadow:0 6px 20px rgba(70,38,28,.14)}
.rm-pair i{font-style:normal;color:var(--rose);font-size:26px;animation:rmbeat 1.6s ease-in-out infinite}
@keyframes rmbeat{0%,100%{transform:scale(1)}20%{transform:scale(1.22)}40%{transform:scale(1)}}
.rm-v{font:italic 600 34px/1.1 var(--f-display);margin:6px 0 2px;letter-spacing:.01em}
.rm-v.wonderful{color:#b04a66}.rm-v.sweet{color:#c46e80}.rm-v.flat{color:var(--ink2)}.rm-v.awkward{color:#8a7270}
.rm-line{font:italic 19px/1.35 var(--f-body);color:var(--ink);margin:2px auto 8px;max-width:520px}
.rm-quote{font:italic 18px/1.4 var(--f-body);color:var(--ink2);margin:6px auto 12px;max-width:500px;padding:8px 16px;border-left:2px solid var(--rose);text-align:left;background:rgba(196,110,128,.05);border-radius:0 12px 12px 0}
.rm-quote b{display:block;font:600 12px var(--f-display);letter-spacing:.08em;text-transform:uppercase;color:var(--rose);font-style:normal;margin-bottom:2px}
.rm-arc{display:flex;justify-content:center;gap:0;margin:12px auto 4px;max-width:560px}
.rm-arc span{flex:1;position:relative;font:13px/1.2 var(--f-display);color:var(--ink2);padding-top:20px}
.rm-arc span::before{content:'';position:absolute;top:4px;left:50%;width:11px;height:11px;margin-left:-6px;border-radius:50%;border:1.5px solid var(--line);background:var(--paper);z-index:1}
.rm-arc span::after{content:'';position:absolute;top:9px;left:-50%;width:100%;height:1.5px;background:var(--line)}
.rm-arc span:first-child::after{display:none}
.rm-arc span.on{color:var(--ink)}.rm-arc span.on::before{background:var(--rose);border-color:var(--rose)}.rm-arc span.on::after{background:var(--rose)}
.rm-arc span.now{font-weight:600;color:#b04a66}.rm-arc span.now::before{box-shadow:0 0 0 4px rgba(196,110,128,.2)}
.rm-arc span.new::before{animation:rmnew 1.4s ease-out 2}
@keyframes rmnew{0%{box-shadow:0 0 0 0 rgba(196,110,128,.7)}100%{box-shadow:0 0 0 12px rgba(196,110,128,0)}}
.rm-next{font:italic 16px var(--f-body);color:var(--ink2);margin:4px 0 14px}
.rm-acts{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
.rm-acts .btn.primary{background:#8c4458;border-color:#8c4458}
.rm-letters{display:flex;flex-direction:column;gap:10px}
.rm-letter{text-align:left;border:1px solid var(--line2);border-radius:14px;background:linear-gradient(180deg,#fffdf8,#fbf3e6);padding:12px 16px;cursor:pointer;font:inherit;color:var(--ink);box-shadow:0 2px 8px rgba(70,38,28,.06)}
.rm-letter:hover,.rm-letter:focus-visible{border-color:var(--rose);outline:none}
.rm-letter b{font:600 14px var(--f-display);color:var(--rose);display:block;margin-bottom:3px}
.rm-letter span{font:italic 19px/1.35 var(--f-body)}
.rm-post{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity 1.2s ease;z-index:0;overflow:hidden}
.rm-post.on{opacity:1}
.rm-post canvas{width:100%;height:100%;display:block;animation:rmdrift 60s linear infinite alternate;transform-origin:60% 55%}
@keyframes rmdrift{from{transform:scale(1)}to{transform:scale(1.08)}}
@media (max-width:600px){.rm-pick{grid-template-columns:1fr 1fr;gap:9px}.rm-card b{font-size:14px;padding:7px 9px 0}.rm-card small{font-size:12.5px;padding:2px 9px 8px}.rm-pair canvas{width:96px;height:116px}.rm-v{font-size:28px}.rm-arc span{font-size:11px}}
`;

export function makeRomanceUI(G, ui, root) {
  if (!document.getElementById('rm-css')) { const st = document.createElement('style'); st.id = 'rm-css'; st.textContent = CSS; document.head.appendChild(st); }
  const me = () => G.me(), R = () => G.romance, D = () => G.world?.romance || G.romance?.data || {};

  // ---- little painted pictures for each kind of date ----
  const MOTIF = { dinner: 'candle', lunch: 'lunch', club_lunch: 'lunch', drinks: 'martini', diner: 'neon', coffee: 'cup', soda: 'soda', ice_cream: 'cone', picnic: 'blanket', walk: 'sunset', night_walk: 'moon', film: 'film', sail: 'sail', sunset_sail: 'sail', montauk: 'lighthouse' };
  function sky(g, w, h, top, mid, low, sea) { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, top); gr.addColorStop(.55, mid); gr.addColorStop(1, low); g.fillStyle = gr; g.fillRect(0, 0, w, h); if (sea) { const s = g.createLinearGradient(0, h * .62, 0, h); s.addColorStop(0, sea[0]); s.addColorStop(1, sea[1]); g.fillStyle = s; g.fillRect(0, h * .62, w, h * .38); g.strokeStyle = 'rgba(255,240,220,.35)'; g.lineWidth = 1; for (let i = 0; i < 7; i++) { const y = h * .66 + i * h * .045, x = (i * 37) % w; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 18 + i * 3, y); g.stroke(); } } }
  const room = (g, w, h, a, b) => { const gr = g.createRadialGradient(w * .5, h * .55, 4, w * .5, h * .55, w * .7); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, 0, w, h); };
  const circle = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  function paint(c, motif) {
    const g = c.getContext('2d'), w = c.width, h = c.height;
    switch (motif) {
      case 'candle': room(g, w, h, '#6a3c34', '#22141a'); g.fillStyle = '#f3e9da'; g.fillRect(0, h * .72, w, h * .28); for (const x of [w * .38, w * .62]) { g.fillStyle = '#efe6d8'; g.fillRect(x - 3, h * .42, 6, h * .3); const gl = g.createRadialGradient(x, h * .38, 1, x, h * .38, 36); gl.addColorStop(0, 'rgba(255,214,140,.9)'); gl.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = gl; g.fillRect(x - 40, h * .38 - 40, 80, 80); g.fillStyle = '#ffd98a'; g.beginPath(); g.ellipse(x, h * .38, 2.6, 6, 0, 0, 7); g.fill(); }
        g.strokeStyle = 'rgba(240,230,220,.75)'; g.lineWidth = 2; for (const x of [w * .2, w * .8]) { g.beginPath(); g.moveTo(x - 7, h * .5); g.quadraticCurveTo(x, h * .62, x + 7, h * .5); g.moveTo(x, h * .6); g.lineTo(x, h * .72); g.stroke(); } break;
      case 'martini': room(g, w, h, '#3d5a4c', '#141c1a'); for (const x of [w * .4, w * .6]) { g.strokeStyle = 'rgba(235,240,236,.85)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 16, h * .3); g.lineTo(x, h * .55); g.lineTo(x + 16, h * .3); g.closePath(); g.stroke(); g.fillStyle = 'rgba(230,236,220,.45)'; g.beginPath(); g.moveTo(x - 12, h * .35); g.lineTo(x, h * .52); g.lineTo(x + 12, h * .35); g.fill(); g.beginPath(); g.moveTo(x, h * .55); g.lineTo(x, h * .78); g.moveTo(x - 9, h * .78); g.lineTo(x + 9, h * .78); g.stroke(); circle(g, x + 4, h * .4, 3, '#7a9a4a'); } break;
      case 'neon': room(g, w, h, '#4a2030', '#170c12'); g.save(); g.shadowColor = '#ff6a8a'; g.shadowBlur = 14; g.strokeStyle = '#ff9ab0'; g.lineWidth = 2.5; g.font = 'italic 600 22px Georgia'; g.fillStyle = '#ffc0cc'; g.textAlign = 'center'; g.fillText("Dot's", w / 2, h * .42); g.restore(); g.fillStyle = '#c0303a'; g.fillRect(w * .15, h * .62, w * .7, h * .2); g.fillStyle = '#f2e6d0'; g.fillRect(w * .44, h * .5, 12, h * .14); circle(g, w * .44 + 6, h * .49, 5, '#f4c8d0'); break;
      case 'cup': room(g, w, h, '#e8d6bc', '#b89a78'); g.fillStyle = '#f8f2e8'; g.beginPath(); g.ellipse(w / 2, h * .7, 34, 9, 0, 0, 7); g.fill(); g.fillStyle = '#fffaf2'; g.beginPath(); g.moveTo(w / 2 - 20, h * .38); g.lineTo(w / 2 + 20, h * .38); g.lineTo(w / 2 + 15, h * .66); g.lineTo(w / 2 - 15, h * .66); g.fill(); g.fillStyle = '#b07a4a'; g.beginPath(); g.ellipse(w / 2, h * .38, 20, 5, 0, 0, 7); g.fill(); g.fillStyle = '#f0e0c8'; g.beginPath(); g.ellipse(w / 2, h * .38, 9, 2.6, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.5; for (const dx of [-6, 4]) { g.beginPath(); g.moveTo(w / 2 + dx, h * .3); g.bezierCurveTo(w / 2 + dx - 6, h * .22, w / 2 + dx + 6, h * .16, w / 2 + dx, h * .08); g.stroke(); } break;
      case 'soda': room(g, w, h, '#f4dfe4', '#c88f9e'); g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.moveTo(w / 2 - 15, h * .3); g.lineTo(w / 2 + 15, h * .3); g.lineTo(w / 2 + 9, h * .8); g.lineTo(w / 2 - 9, h * .8); g.fill(); g.fillStyle = '#f0b0c0'; g.beginPath(); g.moveTo(w / 2 - 13, h * .42); g.lineTo(w / 2 + 13, h * .42); g.lineTo(w / 2 + 9, h * .78); g.lineTo(w / 2 - 9, h * .78); g.fill(); circle(g, w / 2, h * .3, 13, '#fbf4ea'); circle(g, w / 2 + 4, h * .2, 4, '#c8203a');
        g.strokeStyle = '#d8405a'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(w / 2 - 5, h * .35); g.lineTo(w / 2 - 14, h * .06); g.moveTo(w / 2 + 5, h * .35); g.lineTo(w / 2 + 12, h * .06); g.stroke(); break;
      case 'cone': sky(g, w, h, '#a8d0e6', '#e8eef0', '#f6efe2', ['#5a9ab8', '#2d6a8c']); g.fillStyle = '#d8a860'; g.beginPath(); g.moveTo(w / 2 - 12, h * .5); g.lineTo(w / 2 + 12, h * .5); g.lineTo(w / 2, h * .92); g.fill(); circle(g, w / 2 - 5, h * .44, 11, '#f4ead8'); circle(g, w / 2 + 6, h * .42, 10, '#a8d8a0'); circle(g, w / 2, h * .32, 9, '#f4b8c4'); break;
      case 'blanket': sky(g, w, h, '#8ec2e0', '#cfe4ec', '#f0e2c4'); g.fillStyle = '#e6cf9c'; g.beginPath(); g.moveTo(0, h * .55); g.quadraticCurveTo(w * .3, h * .42, w * .55, h * .55); g.quadraticCurveTo(w * .8, h * .66, w, h * .5); g.lineTo(w, h); g.lineTo(0, h); g.fill();
        g.strokeStyle = '#8aa060'; g.lineWidth = 1.2; for (let i = 0; i < 14; i++) { const x = (i * 23) % w, y = h * .5 + (i % 3) * 4; g.beginPath(); g.moveTo(x, y + 10); g.quadraticCurveTo(x + 3, y, x + 6, y - 4); g.stroke(); }
        g.fillStyle = '#f8f0e2'; g.beginPath(); g.moveTo(w * .25, h * .72); g.lineTo(w * .75, h * .7); g.lineTo(w * .82, h * .92); g.lineTo(w * .18, h * .94); g.fill(); g.fillStyle = 'rgba(196,92,96,.45)'; for (let i = 0; i < 8; i++) g.fillRect(w * .22 + i * w * .075, h * .71, 4, h * .22); g.fillStyle = '#b8874f'; g.fillRect(w * .62, h * .62, 22, 14); circle(g, w * .36, h * .8, 4, '#f0a040'); circle(g, w * .42, h * .82, 4, '#f4b050'); break;
      case 'sunset': sky(g, w, h, '#f2b08a', '#f6cfa0', '#f8e2c0', ['#d88a7a', '#6a6a8e']); circle(g, w * .62, h * .6, 16, 'rgba(255,236,190,.95)'); g.fillStyle = '#e8d2a8'; g.fillRect(0, h * .86, w, h * .14); for (const [x, s] of [[w * .38, 1], [w * .46, .95]]) { g.fillStyle = '#3a2a30'; g.fillRect(x - 3 * s, h * .64, 6 * s, h * .22); circle(g, x, h * .61, 4 * s, '#3a2a30'); } break;
      case 'moon': sky(g, w, h, '#14182e', '#2a3150', '#3a3c58', ['#1e2a48', '#0e1424']); circle(g, w * .74, h * .26, 11, '#f6f0dc'); g.fillStyle = 'rgba(246,240,220,.12)'; g.beginPath(); g.arc(w * .74, h * .26, 22, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 18; i++) g.fillRect((i * 53) % w, (i * 29) % (h * .5), 1.2, 1.2); g.fillStyle = 'rgba(246,240,220,.35)'; for (let i = 0; i < 6; i++) g.fillRect(w * .66 + (i % 2) * 8, h * .66 + i * 5, 20 - i * 2, 1.4);
        const fl = g.createRadialGradient(w * .14, h * .84, 1, w * .14, h * .84, 18); fl.addColorStop(0, 'rgba(255,170,80,.9)'); fl.addColorStop(1, 'rgba(255,140,60,0)'); g.fillStyle = fl; g.fillRect(0, h * .6, w * .3, h * .4); break;
      case 'film': room(g, w, h, '#6a2a30', '#1a0c10'); g.fillStyle = '#e8e4f0'; g.fillRect(w * .12, h * .12, w * .76, h * .44); const lg = g.createLinearGradient(0, h * .12, 0, h * .56); lg.addColorStop(0, '#a8c0e0'); lg.addColorStop(1, '#f0d8c0'); g.fillStyle = lg; g.fillRect(w * .14, h * .15, w * .72, h * .38);
        g.fillStyle = '#2a1418'; for (let i = 0; i < 2; i++) { circle(g, w * (.44 + i * .12), h * .78, 9, '#2a1418'); g.fillRect(w * (.44 + i * .12) - 10, h * .8, 20, h * .2); } break;
      case 'sail': sky(g, w, h, '#f0a88a', '#f6c9a2', '#f8dcc0', ['#c88a8a', '#4a5a7e']); circle(g, w * .2, h * .58, 13, 'rgba(255,230,180,.9)'); g.fillStyle = '#f8f0e4'; g.beginPath(); g.moveTo(w * .56, h * .12); g.lineTo(w * .56, h * .6); g.lineTo(w * .36, h * .6); g.fill(); g.beginPath(); g.moveTo(w * .58, h * .2); g.lineTo(w * .58, h * .6); g.lineTo(w * .72, h * .6); g.fill(); g.fillStyle = '#2e3a56'; g.beginPath(); g.moveTo(w * .32, h * .62); g.lineTo(w * .76, h * .62); g.lineTo(w * .7, h * .7); g.lineTo(w * .38, h * .7); g.fill(); break;
      case 'lighthouse': lighthouse(g, w, h, .5); break;
      case 'lunch': sky(g, w, h, '#9cc8e4', '#dcebf0', '#f4efe4', ['#6aa6c4', '#3a7a9c']); g.fillStyle = '#f8f4ec'; g.beginPath(); g.ellipse(w / 2, h * .82, w * .3, h * .1, 0, 0, 7); g.fill(); g.strokeStyle = '#c9b48a'; g.lineWidth = 2; g.beginPath(); g.moveTo(w / 2, h * .82); g.lineTo(w / 2, h * .2); g.stroke();
        g.fillStyle = '#f2e8d8'; g.beginPath(); g.moveTo(w * .22, h * .3); g.quadraticCurveTo(w / 2, h * .02, w * .78, h * .3); g.fill(); g.fillStyle = 'rgba(196,110,128,.55)'; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(w / 2, h * .1); g.lineTo(w * (.24 + i * .14), h * .3); g.lineTo(w * (.31 + i * .14), h * .3); g.fill(); }
        circle(g, w * .4, h * .8, 7, '#fffaf2'); circle(g, w * .6, h * .8, 7, '#fffaf2'); circle(g, w * .4, h * .8, 3.5, '#e8a87a'); circle(g, w * .6, h * .8, 3.5, '#9ac08a'); break;
      default: sky(g, w, h, '#a8cce4', '#e2ecf0', '#f6efe2', ['#5a9ab8', '#2d6a8c']);
    }
    const v = g.createRadialGradient(w / 2, h / 2, h * .3, w / 2, h / 2, w * .75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(40,20,20,.28)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
  }
  // Montauk Point at the golden hour: the bluff, the lighthouse and its red band, the road and a car; k is the detail
  function lighthouse(g, w, h, k = 1) {
    sky(g, w, h, '#e9a98e', '#f4c9a0', '#fbe2c0', null); circle(g, w * .3, h * .5, h * .07, 'rgba(255,238,196,.95)'); { const gl = g.createRadialGradient(w * .3, h * .5, 2, w * .3, h * .5, h * .4); gl.addColorStop(0, 'rgba(255,220,170,.55)'); gl.addColorStop(1, 'rgba(255,220,170,0)'); g.fillStyle = gl; g.fillRect(0, 0, w, h); }
    const sea = g.createLinearGradient(0, h * .55, 0, h); sea.addColorStop(0, '#d9a08e'); sea.addColorStop(.4, '#8a8aa4'); sea.addColorStop(1, '#3e4c6e'); g.fillStyle = sea; g.fillRect(0, h * .55, w, h * .45);
    g.strokeStyle = 'rgba(255,236,206,.5)'; g.lineWidth = Math.max(1, h * .004); for (let i = 0; i < 26 * k + 6; i++) { const y = h * .57 + (i % 13) * h * .03, x = ((i * 97) % 100) / 100 * w * .7; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w * (.02 + (i % 4) * .01), y); g.stroke(); }
    g.fillStyle = '#6e7a52'; g.beginPath(); g.moveTo(w * .52, h * .6); g.quadraticCurveTo(w * .64, h * .44, w * .78, h * .43); g.lineTo(w, h * .42); g.lineTo(w, h); g.lineTo(w * .5, h); g.fill();
    g.fillStyle = '#a88a64'; g.beginPath(); g.moveTo(w * .5, h * .62); g.quadraticCurveTo(w * .56, h * .58, w * .6, h * .6); g.lineTo(w * .66, h * .8); g.lineTo(w * .5, h * .82); g.fill();
    const lx = w * .76, ly = h * .43, lw = h * .05, lh = h * .26; g.fillStyle = '#f6efe4'; g.beginPath(); g.moveTo(lx - lw * .55, ly); g.lineTo(lx - lw * .38, ly - lh); g.lineTo(lx + lw * .38, ly - lh); g.lineTo(lx + lw * .55, ly); g.fill();
    g.fillStyle = '#8a3a34'; g.beginPath(); g.moveTo(lx - lw * .47, ly - lh * .42); g.lineTo(lx - lw * .43, ly - lh * .62); g.lineTo(lx + lw * .43, ly - lh * .62); g.lineTo(lx + lw * .47, ly - lh * .42); g.fill();
    g.fillStyle = '#2e2a2e'; g.fillRect(lx - lw * .34, ly - lh - lw * .55, lw * .68, lw * .55); circle(g, lx, ly - lh - lw * .6, lw * .32, '#2e2a2e'); circle(g, lx, ly - lh - lw * .28, lw * .2, '#ffe6a0');
    const bm = g.createRadialGradient(lx, ly - lh - lw * .28, 1, lx, ly - lh - lw * .28, h * .2); bm.addColorStop(0, 'rgba(255,236,170,.7)'); bm.addColorStop(1, 'rgba(255,236,170,0)'); g.fillStyle = bm; g.fillRect(lx - h * .2, ly - lh - h * .2, h * .4, h * .4);
    // the gravel at the end of the road on the bluff, and the car parked on it with the two of you beside it
    g.fillStyle = '#b8a58a'; g.beginPath(); g.ellipse(w * .63, h * .565, h * .16, h * .022, -.05, 0, 7); g.fill();
    const cx = w * .6, cy = h * .56, cw = h * .15; g.fillStyle = 'rgba(30,30,20,.25)'; g.beginPath(); g.ellipse(cx, cy + cw * .02, cw * .56, cw * .06, 0, 0, 7); g.fill();
    g.fillStyle = '#efe6d4'; g.beginPath(); g.moveTo(cx - cw * .5, cy); g.quadraticCurveTo(cx - cw * .48, cy - cw * .16, cx - cw * .2, cy - cw * .18); g.lineTo(cx + cw * .3, cy - cw * .17); g.quadraticCurveTo(cx + cw * .5, cy - cw * .13, cx + cw * .52, cy); g.fill();
    g.fillStyle = 'rgba(120,150,170,.6)'; g.beginPath(); g.moveTo(cx - cw * .14, cy - cw * .18); g.lineTo(cx - cw * .06, cy - cw * .3); g.lineTo(cx + cw * .02, cy - cw * .18); g.fill();
    circle(g, cx - cw * .3, cy, cw * .08, '#2a2226'); circle(g, cx + cw * .3, cy, cw * .08, '#2a2226');
    const fig = (x, hair, coat) => { g.fillStyle = coat; g.fillRect(x - cw * .035, cy - cw * .34, cw * .07, cw * .34); circle(g, x, cy - cw * .38, cw * .045, '#e8c4a4'); g.fillStyle = hair; g.beginPath(); g.arc(x, cy - cw * .4, cw * .05, Math.PI, 0); g.fill(); };
    fig(cx + cw * .66, '#3a2a2a', '#2e3a56'); fig(cx + cw * .76, '#d8b070', '#f2e6d8');
    g.strokeStyle = '#e0607a'; g.lineWidth = cw * .025; g.beginPath(); g.moveTo(cx + cw * .78, cy - cw * .32); g.quadraticCurveTo(cx + cw * .9, cy - cw * .36, cx + cw * .98, cy - cw * .3); g.stroke();
    g.fillStyle = '#4e5a3a'; for (let i = 0; i < 40; i++) { const x = (i / 40) * w, hh = h * (.05 + ((i * 37) % 7) * .01); g.beginPath(); g.moveTo(x - w * .012, h); g.quadraticCurveTo(x, h - hh, x + w * .01, h - hh * 1.1); g.lineTo(x + w * .004, h); g.fill(); }
    const v = g.createRadialGradient(w / 2, h / 2, h * .35, w / 2, h / 2, w * .72); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(50,24,24,.4)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
  }
  // the bay at sunset from a little way off: the sloop heeled over, two people in the cockpit, the sun going into the sea
  function sailing(g, w, h) {
    const sk = g.createLinearGradient(0, 0, 0, h * .58); sk.addColorStop(0, '#7a6a9a'); sk.addColorStop(.35, '#d98a8e'); sk.addColorStop(.75, '#f4b98a'); sk.addColorStop(1, '#fbdcae'); g.fillStyle = sk; g.fillRect(0, 0, w, h * .58);
    g.fillStyle = 'rgba(255,214,190,.35)'; for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(w * (.15 + i * .2), h * (.14 + (i % 2) * .08), w * .12, h * .018, 0, 0, 7); g.fill(); }
    const sx = w * .36, hz = h * .58; { const gl = g.createRadialGradient(sx, hz, 2, sx, hz, h * .5); gl.addColorStop(0, 'rgba(255,226,170,.75)'); gl.addColorStop(1, 'rgba(255,200,150,0)'); g.fillStyle = gl; g.fillRect(0, 0, w, h); }
    circle(g, sx, hz, h * .055, '#ffe6b0');
    const sea = g.createLinearGradient(0, hz, 0, h); sea.addColorStop(0, '#e9a68c'); sea.addColorStop(.3, '#9a7e98'); sea.addColorStop(1, '#33406a'); g.fillStyle = sea; g.fillRect(0, hz, w, h - hz);
    g.fillStyle = '#4a3a4e'; g.beginPath(); g.moveTo(w * .62, hz); for (let i = 0; i <= 12; i++) g.lineTo(w * (.62 + i * .032), hz - h * (.012 + ((i * 7) % 5) * .004)); g.lineTo(w, hz); g.fill();
    g.fillStyle = 'rgba(255,230,180,.6)'; for (let i = 0; i < 30; i++) { const y = hz + 4 + i * i * h * .0005, ww = w * (.05 - i * .001) + 4; g.fillRect(sx - ww / 2 + Math.sin(i * 2.3) * w * .01, y, ww, Math.max(1, h * .003)); }
    g.strokeStyle = 'rgba(255,226,206,.28)'; g.lineWidth = Math.max(1, h * .003); for (let i = 0; i < 40; i++) { const y = hz + h * .03 + (i % 20) * h * .02, x = ((i * 61) % 100) / 100 * w; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w * .03, y); g.stroke(); }
    const bx = w * .64, by = h * .78, s = h * .0042; g.save(); g.translate(bx, by); g.rotate(-.08);
    g.strokeStyle = 'rgba(255,240,226,.55)'; g.lineWidth = 2 * s; g.beginPath(); g.moveTo(-60 * s, 6 * s); g.quadraticCurveTo(-120 * s, 10 * s, -200 * s, 4 * s); g.moveTo(-60 * s, 9 * s); g.quadraticCurveTo(-110 * s, 18 * s, -170 * s, 20 * s); g.stroke();
    g.fillStyle = '#1f2a48'; g.beginPath(); g.moveTo(-62 * s, 0); g.lineTo(66 * s, 0); g.quadraticCurveTo(60 * s, 14 * s, 40 * s, 16 * s); g.lineTo(-48 * s, 16 * s); g.quadraticCurveTo(-60 * s, 12 * s, -62 * s, 0); g.fill();
    g.fillStyle = '#e8d6c2'; g.fillRect(-58 * s, -2 * s, 120 * s, 3 * s);
    g.strokeStyle = '#3a3030'; g.lineWidth = 1.6 * s; g.beginPath(); g.moveTo(4 * s, 0); g.lineTo(4 * s, -150 * s); g.stroke();
    const ms = g.createLinearGradient(-50 * s, -140 * s, 4 * s, 0); ms.addColorStop(0, '#fff2e4'); ms.addColorStop(1, '#f2c4b0'); g.fillStyle = ms; g.beginPath(); g.moveTo(2 * s, -146 * s); g.quadraticCurveTo(-34 * s, -70 * s, -52 * s, -8 * s); g.lineTo(2 * s, -8 * s); g.fill();
    g.fillStyle = '#fbe4d2'; g.beginPath(); g.moveTo(6 * s, -138 * s); g.quadraticCurveTo(38 * s, -70 * s, 60 * s, -4 * s); g.lineTo(8 * s, -4 * s); g.fill();
    circle(g, -26 * s, -10 * s, 5 * s, '#e6c27a'); g.fillStyle = '#f2ece2'; g.fillRect(-31 * s, -6 * s, 10 * s, 7 * s); circle(g, -14 * s, -10 * s, 5 * s, '#b88a5a'); g.fillStyle = '#6a8ab8'; g.fillRect(-19 * s, -6 * s, 10 * s, 7 * s);
    g.restore();
    const v = g.createRadialGradient(w / 2, h / 2, h * .35, w / 2, h / 2, w * .72); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(40,24,40,.42)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
  }
  const pic = (motif, w = 336, h = 189) => { const c = document.createElement('canvas'); c.width = w; c.height = h; try { paint(c, motif); } catch (e) { /* a blank card is fine */ } return c; };

  // ---- ask someone on a date: what, then when ----
  function picker(npc, byNote) {
    const m = me(); if (!m || !npc) return; const here = G.peopleHere().includes(npc), note = byNote || !here, dates = D().dates || {};
    const order = Object.keys(dates), kinds = (G.planKinds?.() || []).filter(k => dates[k.id] || k.romantic).sort((a, b) => (order.indexOf(a.id) + 1 || 99) - (order.indexOf(b.id) + 1 || 99));
    const tag = k => (G.world.lines.planTags || {})[G.planTag?.(npc, m, k)] || '';
    const body = el('div', 'rm-pickwrap'), grid = el('div', 'rm-pick'), when = el('div', 'rm-when'); body.append(grid, when);
    const part = h => (h >= 20.5 || h < 4 ? 'late' : h >= 17.5 ? 'evenings' : h >= 12 ? 'afternoons' : 'mornings'), hrs = k => [...new Set(k.hours.map(h => part(h % 24)))].join(' or ');
    for (const k of kinds) { const b = el('button', 'rm-card'); b.type = 'button'; b.appendChild(pic(MOTIF[k.id] || 'sea')); b.insertAdjacentHTML('beforeend', `<b>${esc(cap(k.n))}</b><small>${esc(hrs(k))}${k.price ? ` · ${esc(G.price(k.price))}` : ''}</small>`);
      b.addEventListener('click', () => { grid.querySelectorAll('.on').forEach(x => x.classList.remove('on')); b.classList.add('on'); times(k); }); grid.appendChild(b); }
    const mark = (k, n0) => setTimeout(() => { const pl = G.state.plans.at(-1); if (G.state.plans.length > n0 && pl?.with === npc.id) pl.treat = npc.id; }); // EASE: they agreed to treat you
    if (!kinds.length) grid.innerHTML = '<p class="rm-next">Nothing to ask them to just now.</p>';
    function times(k, ok) { const ts = G.planTimes?.(k) || []; const t = tag(k);
      const short = !ok && G.ease?.shortOf?.(k); if (short) { when.innerHTML = `<h3>${esc(cap(k.n))}</h3><p class="rm-next">${esc(short)}</p><div class="chips"><button class="chip" type="button" data-ok="any">Ask anyway</button><button class="chip" type="button" data-ok="treat">Ask if ${esc(npc.short)} would treat you</button></div>`; when.querySelectorAll('[data-ok]').forEach(c => c.addEventListener('click', () => times(k, c.dataset.ok))); return; } // EASE: a gentle word first
      when.innerHTML = `<h3>${esc(cap(k.n))}${t ? `<span class="rm-tag">${esc(t.toLowerCase())}</span>` : ''}: when?</h3><div class="chips">${ts.map((w, i) => `<button class="chip" type="button" data-i="${i}">${esc(w.label)}</button>`).join('') || '<span class="rm-next">Not in the next few days.</span>'}</div>`;
      when.querySelectorAll('[data-i]').forEach(c => c.addEventListener('click', () => { const w = ts[+c.dataset.i], place = G.planPlace(k, m);
        if (ok === 'treat') mark(k, G.state.plans.length);
        if (note) { ui.close(); G.notes.write(npc, 'invite', { res: G.social.propose(npc, k.id, place, w.at, k.act, { quiet: true }) }); }
        else { ui.close(); G.social.propose(npc, k.id, place, w.at, k.act); } }));
      when.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' }); }
    ui.panel(`Ask ${npc.short} out`, note ? 'Your invitation goes by note; the answer comes back later.' : 'Somewhere, and a time. They\'ll answer now.', body, true);
  }

  // ---- how it went ----
  function after(L, choices) {
    const m = me(), npc = L.npc, V = (D().verdicts || {})[L.v] || { t: cap(L.v || ''), lines: [] }, st = D().stages || [], cur = L.after ?? 0;
    const body = el('div', 'rm-after'), pair = el('div', 'rm-pair'), a = document.createElement('canvas'), b = document.createElement('canvas'); a.width = b.width = 236; a.height = b.height = 284;
    pair.append(a, el('i', '', L.v === 'awkward' ? '·' : '♥'), b); body.appendChild(pair);
    const face = (c, p, mood, n = 0) => { if (!c.isConnected && n > 2) return; let pc = null; try { pc = G.portrait(p, mood, 3); } catch (e) { /* not yet */ } if (pc) { const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); const s = Math.max(c.width / pc.width, c.height / pc.height); g.drawImage(pc, (c.width - pc.width * s) / 2, 0, pc.width * s, pc.height * s); } else if (n < 40) setTimeout(() => face(c, p, mood, n + 1), 120); };
    face(a, m, 'smile'); face(b, npc, L.v === 'awkward' || L.v === 'flat' ? 'neutral' : 'flirt');
    body.insertAdjacentHTML('beforeend', `<h3 class="rm-v ${esc(L.v)}">${esc(V.t)}</h3><p class="rm-line">${esc(pick(V.lines) || '')}</p>${L.best ? `<div class="rm-quote"><b>What stays with you</b>“${esc(L.best)}”</div>` : ''}`);
    if (st.length > 1) { const arc = el('div', 'rm-arc'); arc.innerHTML = st.slice(1).map((s, i) => `<span class="${i + 1 <= cur ? 'on' : ''}${i + 1 === cur ? ' now' : ''}${i + 1 === cur && cur > (L.before ?? 0) ? ' new' : ''}">${esc(s)}</span>`).join(''); body.appendChild(arc);
      const nx = (D().stageNext || [])[cur]; if (nx) body.insertAdjacentHTML('beforeend', `<p class="rm-next">${esc(nx)}</p>`); }
    const acts = el('div', 'rm-acts'); for (const c of choices) { const bt = el('button', 'btn' + (c.primary ? ' primary' : ''), esc(c.t)); bt.type = 'button'; bt.addEventListener('click', () => { ui.close(); c.f(); }); acts.appendChild(bt); } body.appendChild(acts);
    ui.panel(L.title, `With ${npc.name}`, body);
    G.sound?.ui?.(L.v === 'wonderful' || L.v === 'sweet' ? 'chime' : 'note');
  }

  // ---- a letter, and something sent round ----
  function letter(npc) {
    const L = D().letters || [], body = el('div', 'rm-letters'), picks = L.map(l => ({ ...l, one: pick(l.text) }));
    for (const l of picks) { const b = el('button', 'rm-letter', `<b>${esc(l.t)}</b><span>“${esc(l.one)}”</span>`); b.type = 'button'; b.addEventListener('click', () => { ui.close(); R().letter(npc, { k: l.k, text: [l.one] }); }); body.appendChild(b); }
    ui.panel(`To ${npc.short}`, 'A love letter, carried round by hand. Choose your words.', body);
  }
  function send(npc) {
    const items = G.bag().filter(it => it.kind === 'gift' || it.flowers), body = el('div', 'rm-letters');
    if (!items.length) body.innerHTML = '<p class="rm-next">Nothing in your bag to send. Flowers from Rosa\'s, something from the jeweller, a book: they travel well.</p>';
    for (const it of items) { const b = el('button', 'rm-letter', `<b>${esc(it.flowers ? 'Left on their step' : 'Sent round')}</b><span>${esc(it.name)}</span>${it.desc ? `<small style="display:block;color:var(--ink2)">${esc(it.desc)}</small>` : ''}`); b.type = 'button'; b.addEventListener('click', () => { ui.close(); R().sendGift(npc, it); }); body.appendChild(b); }
    ui.panel(`For ${npc.short}`, 'From your bag, with a note in your hand.', body);
  }

  // ---- the postcard: a drive told as a picture, under the words ----
  let postEl = null;
  function postcard(kind, on) {
    if (!on) { if (postEl) { const p = postEl; p.classList.remove('on'); setTimeout(() => { if (!p.classList.contains('on')) p.remove(); }, 1300); postEl = null; } return; }
    postEl?.remove(); postEl = el('div', 'rm-post'); const c = document.createElement('canvas'), r = root.getBoundingClientRect(), k = Math.min(1.5, devicePixelRatio || 1);
    c.width = Math.round(Math.max(320, r.width) * k); c.height = Math.round(Math.max(320, r.height) * k); const g = c.getContext('2d');
    try { if (kind === 'montauk' || MOTIF[kind] === 'lighthouse') lighthouse(g, c.width, c.height, 1); else if (kind === 'sail') sailing(g, c.width, c.height); else paint(c, MOTIF[kind] || kind); } catch (e) { /* plain */ }
    postEl.appendChild(c); root.prepend(postEl); requestAnimationFrame(() => postEl?.classList.add('on'));
  }

  return { picker, after, letter, send, postcard, paint: pic };
}
