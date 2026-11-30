// The interface: a slim top bar, one context hint, one quiet text box at the bottom (talk, looks, choices), one notice
// at a time (the rest wait in the "new" chip), and four places: People, Things, Journal and the Map (plus the Menu). Built as plain DOM over the
// canvas so text stays crisp and every control is a real button (keyboard and touch alike).
import { esc, el, fill, pick } from '../core/util.js';
import { DAY_NAMES } from '../core/time.js';
// where a new game begins, in words ("a Monday at the start of summer"): the world's own, else the weekday and season
const startWords = w => w.calendar?.label || `a ${DAY_NAMES[((w.calendar?.startDay || 1) - 1) % 7]} in ${w.calendar?.startSeason || 'summer'}`;

export const CSS = `
:root{--ink:#4a3434;--ink2:#8a7270;--paper:#fcf6ec;--paper2:#f5ebdc;--card:#fffaf2;--line:#e4d1b2;--line2:#efe2cc;--gold:#c9a05a;--rose:#c46e80;--sea:#3d8fae;--stage:#17121a;--warm:#d4895e;
  --shadow:0 16px 44px rgba(70,38,28,.2),0 2px 8px rgba(70,38,28,.08);--soft:0 3px 14px rgba(70,38,28,.13);--r:22px;
  --f-display:'Playfair Display',Georgia,serif;--f-body:'Cormorant Garamond',Georgia,serif;color-scheme:light}
@media (prefers-color-scheme:dark){:root:not([data-theme=light]){--stage:#0f0b10}}
:root[data-theme=dark]{--stage:#0f0b10}
*{box-sizing:border-box}html,body{margin:0;height:100%;background:var(--stage);color:var(--ink);font-family:var(--f-body);overflow:hidden;-webkit-tap-highlight-color:transparent}
#stage{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:var(--stage)}
#view{display:block;width:100%;height:100%;object-fit:contain;touch-action:none;cursor:pointer}
.ui{position:fixed;inset:0;pointer-events:none;font-size:18px;color:var(--ink);color-scheme:light;-webkit-font-smoothing:antialiased}
.ui>*{pointer-events:auto}
.ui ::selection{background:rgba(201,160,90,.3)}
.bar{position:absolute;left:max(12px,env(safe-area-inset-left,0px));right:max(12px,env(safe-area-inset-right,0px));top:calc(10px + env(safe-area-inset-top,0px));display:flex;align-items:center;gap:10px;pointer-events:none;transition:opacity .6s}
.prestart .bar{opacity:0;pointer-events:none}
.bar>*{pointer-events:auto}
.me{display:flex;align-items:center;gap:8px;min-width:0;flex:0 1 auto;background:rgba(252,246,236,.9);border:1px solid rgba(228,209,178,.9);border-radius:999px;padding:3px 13px 3px 3px;box-shadow:var(--soft);cursor:pointer;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);transition:box-shadow .3s,border-color .3s}
.me:hover,.me:focus-visible{border-color:var(--gold);outline:none;box-shadow:0 4px 18px rgba(201,160,90,.28)}
.me>span{min-width:0}
.me canvas{width:30px;height:30px;border-radius:50%;object-fit:cover;border:1px solid var(--gold);flex:0 0 auto}
.me b{font-family:var(--f-display);font-weight:600;font-size:14px;display:block;line-height:1.05;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.me small{color:var(--ink2);font-size:12.5px;white-space:nowrap}
.clock{margin:0 auto;background:rgba(252,246,236,.86);border:1px solid rgba(228,209,178,.9);border-radius:999px;padding:4px 14px;font-family:var(--f-display);font-style:italic;font-size:13px;color:var(--ink);box-shadow:var(--soft);white-space:nowrap;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
.needs{position:absolute;left:max(12px,env(safe-area-inset-left,0px));top:calc(54px + env(safe-area-inset-top,0px));display:grid;grid-template-columns:auto auto;gap:4px 12px;background:rgba(252,246,236,.86);border:1px solid rgba(228,209,178,.9);border-radius:18px;padding:7px 12px;box-shadow:var(--soft);cursor:pointer;font:12px var(--f-body);color:var(--ink2);transition:opacity .6s,box-shadow .8s;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
.prestart .needs{opacity:0;pointer-events:none}
.needs span{display:flex;align-items:center;gap:6px}.needs i{font-style:normal;width:34px}.needs b{display:block;width:54px;height:5px;border-radius:3px;background:rgba(74,52,52,.1);overflow:hidden}.needs u{display:block;height:100%;border-radius:3px;background:linear-gradient(90deg,#d6ad66,var(--gold));transition:width .8s ease,background .8s}
.needs.cozy{box-shadow:0 0 0 1px rgba(232,180,110,.45),0 4px 22px rgba(232,160,90,.32)}.needs.cozy [data-n="joy"] u{background:linear-gradient(90deg,#e8b070,#e0906a)}
.dream h3{font:italic 600 26px var(--f-display);margin:6px 0 2px}.dream .bar{height:6px;border-radius:3px;background:rgba(74,52,52,.1);overflow:hidden;margin:10px 0 14px}.dream .bar u{display:block;height:100%;background:var(--gold)}
.dream ol{margin:0;padding-left:22px;display:flex;flex-direction:column;gap:9px;font-size:18px}.dream li.done span{text-decoration:line-through;color:var(--ink2)}.dream li.done::marker{color:var(--gold)}.dream li.next span{font-weight:600}.dream li small{display:block;color:var(--ink2);font-style:italic;font-size:15px}
.letterbox{position:absolute;inset:0;pointer-events:none;z-index:0}.letterbox i{position:absolute;left:0;right:0;height:0;background:#0d090b;transition:height .9s ease}.letterbox i:first-child{top:0}.letterbox i:last-child{bottom:0}.letterbox.on i{height:9vh}
.needs u.low{background:linear-gradient(90deg,#e0a27a,var(--warm));animation:lowglow 3.6s ease-in-out infinite}@keyframes lowglow{50%{opacity:.62}}
.needs .nnote{grid-column:1/-1;max-width:200px;font:italic 13.5px/1.28 var(--f-body);color:#9a6a62;padding-top:3px;animation:tin .8s ease}.needs.fold .nnote{display:none}.needs.fold{grid-template-columns:auto auto auto auto;gap:3px 6px}.needs.fold i{display:none}.needs.fold b{width:22px}
.btns{display:flex;flex:0 0 auto;gap:2px;background:rgba(252,246,236,.86);border:1px solid rgba(228,209,178,.9);border-radius:999px;padding:2px;box-shadow:var(--soft);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
.btns .btn{position:relative;background:transparent;border:0;box-shadow:none;min-height:28px;padding:4px 11px;font-size:12.5px;color:var(--ink)}.btns .btn:hover,.btns .btn:focus-visible{background:rgba(255,252,246,.95);box-shadow:0 1px 6px rgba(70,38,28,.1)}
.me,.row,.card,.chip,.hint{font-family:var(--f-body)}
.btn{font:600 14px var(--f-display);letter-spacing:.02em;color:var(--ink);background:var(--card);border:1px solid var(--line);border-radius:999px;padding:8px 16px;cursor:pointer;box-shadow:0 2px 10px rgba(70,38,28,.1);min-height:38px;transition:background .2s,border-color .2s,box-shadow .2s,transform .2s}
.btn:hover,.btn:focus-visible{border-color:var(--gold);outline:none;background:#fffdf8;box-shadow:0 4px 14px rgba(201,160,90,.22)}
.btn:active{transform:translateY(1px)}
.btn.primary{background:#5a3f3c;color:var(--paper);border-color:#5a3f3c}.btn.primary:hover,.btn.primary:focus-visible{background:#6a4a46;border-color:var(--gold)}
.hint{position:absolute;left:50%;bottom:calc(18px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);max-width:calc(100vw - 24px);overflow:hidden;text-overflow:ellipsis;background:rgba(72,50,46,.78);color:#fbf3e6;border:1px solid rgba(255,236,206,.14);border-radius:999px;padding:6px 16px;font:500 15.5px var(--f-body);white-space:nowrap;cursor:pointer;box-shadow:0 6px 22px rgba(30,14,10,.26);transition:opacity .35s;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
.hint kbd{font:600 11px var(--f-display);background:#fbf3e6;color:var(--ink);border-radius:6px;padding:1px 6px;margin-right:9px}
.hint.off,.off{opacity:0;pointer-events:none!important}
.inner{position:absolute;left:0;right:0;margin:0 auto;width:fit-content;top:60px;max-width:min(620px,86vw);text-align:center;font:italic 19.5px/1.38 var(--f-body);color:#fcf3e6;background:rgba(56,36,32,.56);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);border:1px solid rgba(255,232,200,.1);border-radius:20px;padding:8px 20px 9px;box-shadow:0 8px 28px rgba(30,14,10,.22);pointer-events:none;transition:opacity .8s ease}
.inner:empty{display:none}
.toasts{position:absolute;right:max(14px,env(safe-area-inset-right,0px));top:62px;display:flex;flex-direction:column;gap:8px;align-items:flex-end;pointer-events:none}
.toast{position:relative;background:linear-gradient(180deg,#fffaf2,var(--paper));border:1px solid var(--line2);border-radius:16px;padding:9px 16px 9px 26px;max-width:340px;box-shadow:var(--shadow);font-size:16px;line-height:1.25;color:var(--ink);animation:tin .55s cubic-bezier(.2,.7,.3,1),tout .7s ease-in 4.5s forwards}
.toast::before{content:'';position:absolute;left:12px;top:15px;width:6px;height:6px;border-radius:50%;background:var(--gold);box-shadow:0 0 0 3px rgba(201,160,90,.18)}
.toast b{font:600 15px var(--f-display);display:block;margin-bottom:1px}
.toast.out{animation:tout .5s ease forwards}
.toast.hi::before{background:var(--rose);box-shadow:0 0 0 3px rgba(196,110,128,.18)}.toast.lo{padding:6px 14px 6px 24px;font-size:14.5px;box-shadow:var(--soft);opacity:.96}.toast.lo b{font-size:13.5px}.toast.lo::before{top:12px;opacity:.6} /* EASE: important and routine notices */
.newchip{pointer-events:auto;align-self:flex-end;font:600 12.5px var(--f-display);letter-spacing:.02em;color:var(--ink);background:rgba(252,246,236,.92);border:1px solid rgba(228,209,178,.95);border-radius:999px;padding:3px 11px 3px 9px;box-shadow:var(--soft);cursor:pointer;display:flex;align-items:center;gap:6px;animation:tin .6s ease}
.newchip::before{content:'';width:7px;height:7px;border-radius:50%;background:var(--rose);box-shadow:0 0 0 3px rgba(196,110,128,.16)}
.newchip:hover,.newchip:focus-visible{border-color:var(--gold);outline:none}
.newchip[hidden]{display:none}
.lately .it{display:flex;gap:10px;align-items:baseline;justify-content:space-between;border-bottom:1px solid var(--line2);padding:8px 4px}.lately .it b{font:600 15px var(--f-display)}.lately .it small{color:var(--ink2);white-space:nowrap}.lately .it span{min-width:0}.lately .it.new b::after{content:" ●";color:var(--rose);font-size:10px}
.lately .it span>i{display:block;font-style:normal;color:var(--ink2);font-size:15px}.lately h3:first-child{margin-top:0}
.strip{display:flex;gap:6px;margin:-4px 0 14px;flex-wrap:wrap}.strip .chip{font-size:15px;padding:7px 16px}
@keyframes tin{from{opacity:0;transform:translateY(-6px)}}@keyframes tout{to{opacity:0;transform:translateY(-4px)}}
.banner{position:absolute;left:12px;right:12px;margin:0 auto;width:fit-content;max-width:min(760px,calc(100vw - 24px));top:18%;font:italic 600 26px var(--f-display);color:#fff8ee;text-shadow:0 3px 24px rgba(40,16,10,.55);pointer-events:none;transition:opacity 1.2s;text-align:center}
.banner small{display:block;font:italic 17px var(--f-body);opacity:.9}
.dlg{position:absolute;left:50%;bottom:calc(14px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);width:min(760px,95vw)}
.dlg .box{display:flex;gap:16px;align-items:flex-start;background:linear-gradient(180deg,rgba(255,251,244,.98),rgba(251,244,233,.98));border:1px solid var(--line2);border-radius:22px;padding:19px 18px 13px 22px;box-shadow:0 12px 36px rgba(70,38,28,.22),0 2px 6px rgba(70,38,28,.06);position:relative;min-height:0;animation:rise .3s ease-out}
@keyframes rise{from{opacity:.55;transform:translateY(3px)}}
.dlg .txt{flex:1;min-width:0}
.dlg .pic{flex:0 0 auto;order:2;width:118px;aspect-ratio:5/6;border-radius:14px;overflow:hidden;border:1px solid var(--line);background:#f2e6d8;box-shadow:inset 0 0 0 3px rgba(255,250,242,.6)}
.dlg .pic canvas{width:100%;height:100%;display:block}
.dlg .who{position:absolute;top:-12px;left:18px;background:var(--who,var(--ink));color:#fffaf2;font:600 13px var(--f-display);letter-spacing:.02em;padding:3px 13px;border-radius:999px;box-shadow:0 3px 10px rgba(70,38,28,.18)}
.dlg .heart{position:absolute;top:-11px;right:18px;font:italic 13px var(--f-body);color:var(--rose);background:var(--paper);border:1px solid var(--line2);border-radius:999px;padding:1px 10px}
.dlg p{margin:0 0 8px;font-size:19.5px;line-height:1.4;color:var(--ink)}
.dlg p.shown{font-style:italic;color:var(--ink2);font-size:19px}.dlg p.quote{margin:-2px 0 8px;font-size:18px;color:var(--ink);padding-left:12px;border-left:2px solid var(--who,var(--gold))}
.dlg .chg{display:flex;gap:6px;margin:-2px 0 8px}.dlg .chg i{font:italic 13px var(--f-body);padding:1px 10px;border-radius:999px;border:1px solid var(--line2);color:var(--ink2);background:rgba(255,250,242,.7)}.dlg .chg i.c-up,.dlg .chg i.c-spark{color:#8a5a2a;border-color:rgba(201,160,90,.55);background:rgba(201,160,90,.12)}.dlg .chg i.c-spark::before{content:'♥ ';color:var(--rose);font-style:normal}.dlg .chg i.c-up::before{content:'↑ ';font-style:normal}.dlg .chg i.c-down::before,.dlg .chg i.c-cold::before{content:'↓ ';font-style:normal}
.dlg .choices{display:grid;grid-template-columns:1fr;gap:1px 20px;margin-top:2px}
.dlg .choices.two{grid-template-columns:1fr 1fr}
.dlg .choices button{all:unset;box-sizing:border-box;position:relative;display:block;padding:4px 8px 4px 20px;border-radius:10px;font:500 17px/1.3 var(--f-body);color:var(--ink);cursor:pointer;transition:background .18s}
.dlg .choices button::before{content:'';position:absolute;left:7px;top:50%;width:5px;height:5px;margin-top:-2.5px;border-radius:50%;background:var(--gold);opacity:0;transition:opacity .18s}
.dlg .choices button:focus{background:rgba(201,160,90,.13)}
.dlg .choices button:focus::before{opacity:1}
.dlg .choices button.quiet{color:var(--ink2);font-style:italic}
/* ==== TALK ==== the main talk menu's few first, More… with the rest in groups, and the tone of what you say */
.dlg .choices button.tog{color:var(--ink2);font-style:italic}.dlg .choices button.tog::after{content:' ▾';font-style:normal;font-size:12px;opacity:.7}.dlg .box.open .choices button.tog::after{content:' ▴'}
.dlg .rest{display:none;grid-template-columns:repeat(auto-fit,minmax(124px,1fr));gap:4px 14px;margin:6px 0 2px;padding-top:7px;border-top:1px solid var(--line)}.dlg .box.open .rest{display:grid}
.dlg .rest .grp{display:flex;flex-direction:column;min-width:0}.dlg .rest small{font:600 11px var(--f-display);letter-spacing:.08em;text-transform:uppercase;color:var(--gold);padding:2px 8px 1px 20px}
.dlg .rest button{all:unset;box-sizing:border-box;position:relative;display:block;padding:3px 8px 3px 20px;border-radius:10px;font:500 16px/1.28 var(--f-body);color:var(--ink);cursor:pointer;transition:background .18s}
.dlg .rest button::before{content:'';position:absolute;left:7px;top:50%;width:5px;height:5px;margin-top:-2.5px;border-radius:50%;background:var(--gold);opacity:0;transition:opacity .18s}.dlg .rest button:focus{background:rgba(201,160,90,.13)}.dlg .rest button:focus::before{opacity:1}
.dlg .tone{display:inline-block;font:italic 600 11px/1 var(--f-display);letter-spacing:.04em;text-transform:lowercase;padding:3px 8px 3px;margin:0 8px 0 0;border-radius:999px;vertical-align:2px;border:1px solid currentColor;opacity:.85}
.dlg .tone.t-warm{color:#b4683e}.dlg .tone.t-tease{color:#a0487a}.dlg .tone.t-honest{color:#4d7a6a}.dlg .tone.t-cool{color:#56708f}
/* ==== /TALK ==== */
.dlg .more{all:unset;display:inline-block;font:italic 15px var(--f-body);color:var(--ink2);cursor:pointer;padding:2px 8px;border-radius:8px}.dlg .more:focus-visible{background:rgba(201,160,90,.13)}
@keyframes bob{50%{transform:translateY(2px)}}
.panel{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(900px,96vw);max-height:90vh;overflow:auto;background:linear-gradient(180deg,#fdf8f0,#f9f0e3);border:1px solid var(--line2);border-radius:var(--r);box-shadow:var(--shadow);padding:22px 24px;scrollbar-width:thin;scrollbar-color:#e0ccaa transparent}
.panel h2{font:600 26px var(--f-display);margin:0 0 4px;color:var(--ink)}
.panel h3{font:600 17px var(--f-display);margin:16px 0 7px;color:var(--ink2)}
.panel .sub{color:var(--ink2);font-style:italic;margin:0 0 14px}
.panel .x{position:absolute;right:16px;top:14px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px}
.card{background:var(--card);border:1px solid var(--line2);border-radius:16px;padding:8px;cursor:pointer;text-align:left;font:inherit;color:inherit;display:flex;flex-direction:column;gap:4px;box-shadow:0 2px 8px rgba(70,38,28,.05);transition:border-color .2s,box-shadow .2s,transform .2s}
.card:hover,.card:focus-visible,.card.on{border-color:var(--gold);outline:none;box-shadow:0 0 0 2px rgba(201,160,90,.25),0 6px 18px rgba(70,38,28,.1)}
.card:hover{transform:translateY(-1px)}
.card canvas{width:100%;border-radius:12px;aspect-ratio:5/6;object-fit:cover;background:#f2e6d8}
.card b{font:600 15px var(--f-display)}.card small{color:var(--ink2);font-size:14px;line-height:1.2}
.split{display:grid;grid-template-columns:minmax(200px,280px) 1fr;gap:18px}
.split .pic canvas{width:100%;border-radius:18px;border:1px solid var(--line)}
.split .mirror{position:sticky;top:0;align-self:start;display:flex;flex-direction:column;gap:10px}
.mirror .looks{display:flex;gap:8px;align-items:stretch}
.mirror .looks .face{flex:1 1 auto;width:auto;min-width:0}
.mirror .looks .full{flex:0 0 auto;width:auto;height:auto;max-height:280px;aspect-ratio:auto;border:0;border-radius:14px;background:linear-gradient(#f8eee2,#eddcc8);padding:8px 10px;object-fit:contain}
.mirror .what{margin:0;font:16px var(--f-body)}
.list .row.on{border-color:var(--gold);box-shadow:0 0 0 2px rgba(201,160,90,.3)}
.list{display:flex;flex-direction:column;gap:7px}
.row{display:flex;gap:10px;align-items:center;justify-content:space-between;background:var(--card);border:1px solid var(--line2);border-radius:14px;padding:9px 14px;cursor:pointer;text-align:left;font:inherit;color:inherit;width:100%;transition:border-color .2s,box-shadow .2s,background .2s}
.row:hover,.row.on,.row:focus-visible{border-color:var(--gold);outline:none;background:#fffdf8;box-shadow:0 3px 12px rgba(201,160,90,.16)}
.row b{font:600 16px var(--f-display)}.row small{color:var(--ink2)}
.chips{display:flex;flex-wrap:wrap;gap:6px}
.chip{font:600 14px var(--f-display);border:1px solid var(--line);background:var(--card);border-radius:999px;padding:6px 13px;cursor:pointer;color:var(--ink);transition:background .2s,border-color .2s}
.chip:hover,.chip:focus-visible{border-color:var(--gold);outline:none}
.chip.on{background:#5a3f3c;color:var(--paper);border-color:#5a3f3c}
.note{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) rotate(-1deg);width:min(420px,90vw);background:#fffcf3;border:1px solid #ecdcbc;border-radius:6px;box-shadow:var(--shadow);padding:26px 28px;font:italic 22px/1.42 var(--f-body)}
.note .from{font:600 14px var(--f-display);color:var(--ink2);font-style:normal;margin-bottom:10px;letter-spacing:.04em;text-transform:uppercase}
.paused{position:absolute;left:50%;top:40%;transform:translate(-50%,-50%);background:rgba(252,246,236,.95);border:1px solid var(--line2);border-radius:20px;padding:15px 24px;box-shadow:var(--shadow);text-align:center;cursor:pointer;font:16px var(--f-body);color:var(--ink);max-width:calc(100vw - 32px)}
.paused b{display:block;font:600 22px var(--f-display);margin-bottom:2px}.paused small{color:var(--ink2);font-size:15px}
.fade{position:absolute;inset:0;background:#140d10;opacity:0;pointer-events:none;transition:opacity .8s ease}
.fade.on{opacity:1}
.tip{position:absolute;pointer-events:none;background:rgba(252,246,236,.96);border:1px solid var(--line2);border-radius:14px;padding:7px 11px;max-width:280px;font-size:15px;box-shadow:0 6px 18px rgba(70,38,28,.18)}
.tip b{font:600 14px var(--f-display);display:block}
.map{position:relative;border-radius:16px;overflow:hidden;border:1px solid var(--line)}
.map canvas{width:100%;display:block}
.map .pin{position:absolute;transform:translate(-50%,-50%);width:14px;height:14px;padding:0;border-radius:50%;background:var(--paper);border:2px solid var(--ink);cursor:pointer;box-shadow:0 1px 3px rgba(0,0,0,.25)}
.map .dot-p{position:absolute;width:8px;height:8px;border-radius:50%;border:1.5px solid #fff;transform:translate(-50%,-50%);box-shadow:0 1px 3px rgba(0,0,0,.3);pointer-events:auto;cursor:default}
.map .pin.named span{opacity:1;font-size:11px;padding:2px 7px}.maptabs{margin:0 0 10px}
.map .pin.busy{background:var(--rose);border-color:#fff}
.map .face{position:absolute;transform:translate(-50%,-50%);padding:0;border:2px solid var(--gold);border-radius:50%;background:#fff;width:30px;height:30px;cursor:pointer;box-shadow:0 2px 6px rgba(0,0,0,.25);z-index:2}
.map .face canvas{width:100%;height:100%;border-radius:50%;display:block}.map .face span{position:absolute;left:50%;top:100%;transform:translateX(-50%);font:600 10px var(--f-display);background:rgba(252,246,236,.94);padding:0 5px;border-radius:6px;white-space:nowrap;color:var(--ink)}
.map.who .dot-p{cursor:pointer;border:1.5px solid #fff}.mapswitch{margin:0 0 8px}.row .pl{display:flex;flex-direction:column;gap:1px;flex:1;min-width:0;text-align:left}.row .pl small{color:var(--ink2);font-size:13px;white-space:normal;line-height:1.25}.maplist .row.person{align-items:center;height:auto;justify-content:flex-start}.maplist.wide{grid-template-columns:repeat(auto-fill,minmax(330px,1fr))}.map .pin.home span{font-size:10px;padding:1px 6px;background:rgba(252,246,236,.94);color:var(--ink);font-style:italic}.row.person{justify-content:flex-start;gap:10px}.row.person canvas{width:36px;height:36px;border-radius:50%;flex:0 0 auto}
.map .pin span,.map .you span{position:absolute;left:50%;bottom:150%;transform:translateX(-50%);font:600 12px var(--f-display);background:#5a3f3c;color:var(--paper);border-radius:999px;padding:3px 9px;white-space:nowrap;pointer-events:none;opacity:0;transition:opacity .15s}
.map .pin:hover,.map .pin:focus-visible{outline:none;z-index:3;transform:translate(-50%,-50%) scale(1.25)}
.map .pin:hover span,.map .pin:focus-visible span{opacity:1}
.map .you span{opacity:1;background:var(--rose);font-size:11px;padding:2px 7px}
.btns .dot{display:inline-block;min-width:18px;height:18px;line-height:18px;margin-left:6px;border-radius:9px;background:var(--rose);color:#fff;font:600 11px var(--f-display);text-align:center;vertical-align:1px;padding:0 4px}
.notes .tabs{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px}
.notes .chip.on{background:#5a3f3c;color:var(--paper);border-color:#5a3f3c}
.notes .msg,.notes .contact,.notes .person{display:flex;gap:12px;align-items:center;width:100%;text-align:left;background:none;border:0;border-bottom:1px solid var(--line2);padding:10px 6px;cursor:pointer;color:var(--ink);font:16px var(--f-body);border-radius:10px 10px 0 0}
.notes .msg:hover,.notes .contact:hover,.notes .msg:focus-visible,.notes .contact:focus-visible{background:rgba(201,160,90,.09);outline:none}
.notes .msg .who{display:flex;flex-direction:column;min-width:110px}.notes .msg .who small{color:var(--ink2);font-size:13px}
.notes .msg .first{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-style:italic;color:var(--ink2)}
.notes .msg.new .first{color:var(--ink);font-weight:600}.notes .msg.new .who b::after{content:" ●";color:var(--rose);font-size:11px}
.notes .wk{padding:6px 2px;border-bottom:1px solid var(--line2)}.notes .wk b{font:600 15px var(--f-display);display:block}.notes .wk div{font-size:16px}
.notes .tag{font-style:normal;font:600 11px var(--f-display);color:var(--gold);letter-spacing:.04em;text-transform:uppercase}
.notes .thumb{width:44px;height:44px;border-radius:50%;flex:0 0 auto;border:1px solid var(--gold);object-fit:cover}
.notes .contact .thumb{width:36px;height:36px}.notes .person{cursor:default;border:0}.notes .person .thumb{width:68px;height:68px}
.notes .contact span,.notes .person span{display:flex;flex-direction:column}.notes .contact small,.notes .person small{color:var(--ink2);font-size:13px}
.notes .groups{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:4px 22px}
.notes .group h4{margin:12px 0 2px;font:italic 600 17px var(--f-body);color:var(--rose)}
.notes .search{width:100%;box-sizing:border-box;font:16px var(--f-body);padding:8px 14px;border:1px solid var(--line);border-radius:999px;background:var(--card);color:var(--ink)}.notes .search:focus{outline:none;border-color:var(--gold);box-shadow:0 0 0 3px rgba(201,160,90,.18)}
.notes .card{background:#fffcf3;border:1px solid #ecdcbc;box-shadow:0 6px 18px rgba(70,38,28,.1);padding:22px 26px;transform:rotate(-.6deg);font:italic 22px/1.45 var(--f-body);color:var(--ink);margin:6px 2px 16px;border-radius:6px}
.notes .card .from{font:600 12px var(--f-display);font-style:normal;letter-spacing:.06em;text-transform:uppercase;color:var(--gold);margin-bottom:8px}
.notes .card.love{background:#fff8f5;border-color:#f0d2d4}.notes .card.cold{background:#f7f6f2;border-color:#dedcd4}
.notes .card p{margin:0}.notes .acts{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.notes .kinds{display:flex;flex-direction:column;margin:8px 0 14px}.notes .kinds .row{text-align:left;font:17px var(--f-body);padding:10px 8px}
.maplist{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px 18px;margin-top:14px}
.maplist h4{margin:6px 0 4px;font:italic 600 17px var(--f-body);color:var(--rose)}
.maplist .row{display:flex;justify-content:space-between;align-items:baseline;gap:8px;width:100%;text-align:left;background:none;border:0;border-bottom:1px solid var(--line2);border-radius:8px 8px 0 0;padding:5px 4px;cursor:pointer;font:15px var(--f-body);color:var(--ink);box-shadow:none}
.maplist .row:hover,.maplist .row:focus-visible{background:rgba(201,160,90,.09);outline:none;box-shadow:none}
.maplist .row small{color:var(--rose);font-style:italic;white-space:nowrap}
.maplist .row .pl small{color:var(--ink2);font-style:normal;white-space:normal}
.map .pin.home span{white-space:normal;width:max-content;max-width:68px;text-align:center;line-height:1.1}
.map .you{position:absolute;z-index:2;width:12px;height:12px;border-radius:50%;background:var(--rose);border:2px solid #fff;transform:translate(-50%,-50%);box-shadow:0 0 0 3px rgba(196,110,128,.32)}
.title{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:radial-gradient(ellipse at 50% 40%,rgba(255,232,200,.24),rgba(24,13,16,.74));color:#fffaf2;text-align:center;padding:0 16px}
.title h1{font:italic 600 clamp(44px,8vw,86px) var(--f-display);margin:0;text-shadow:0 4px 30px rgba(40,16,10,.5)}
.title p{font:italic 22px var(--f-body);margin:0 0 10px;opacity:.92}
.kbd{display:inline-block;font:600 12px var(--f-display);border:1px solid var(--line);border-bottom-width:2px;border-radius:6px;padding:1px 6px;background:var(--card)}
.ui input[type=range]{accent-color:var(--gold)}
@media (prefers-reduced-motion:reduce){.toast,.dlg .box,.needs .nnote{animation:none}.needs u.low{animation:none}}
/* the HUD buttons: words while there's room; below that, small drawn icons (the words stay for screen readers) */
.btns .btn::before{content:none;display:inline-block;width:18px;height:16px;vertical-align:-3px;background:no-repeat center/contain}
@media (max-width:1100px){
  .btns .btn[data-a]:not([data-a=pause]):not([data-a=full]){font-size:0;padding:5px 9px;min-width:34px}
  .btns .btn[data-a]:not([data-a=pause]):not([data-a=full])::before{content:''}
  .btns .btn[data-a=cast]::before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 18 16'%3E%3Cg fill='none' stroke='%234a3434' stroke-width='1.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cellipse cx='9' cy='8' rx='5.6' ry='6.6'/%3E%3Ccircle cx='9' cy='6.3' r='2'/%3E%3Cpath d='M5.9 12.2c.7-1.8 1.8-2.7 3.1-2.7s2.4.9 3.1 2.7'/%3E%3C/g%3E%3C/svg%3E")}.btns .btn[data-a=map]::before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 18 16'%3E%3Cg fill='none' stroke='%234a3434' stroke-width='1.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M1.8 3.6l4.7-1.9 5 1.9 4.7-1.9v10.7l-4.7 1.9-5-1.9-4.7 1.9z'/%3E%3Cpath d='M6.5 1.7v10.7M11.5 3.6v10.7'/%3E%3C/g%3E%3C/svg%3E")}.btns .btn[data-a=journal]::before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 18 16'%3E%3Cg fill='none' stroke='%234a3434' stroke-width='1.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M3.4 2.2h9.4a1.4 1.4 0 0 1 1.4 1.4v10.6H4.9a1.5 1.5 0 0 1-1.5-1.5z'/%3E%3Cpath d='M3.4 12.7a1.5 1.5 0 0 1 1.5-1.5h9.3'/%3E%3Cpath d='M10.2 2.4v4.8l1.2-.9 1.2.9V2.4'/%3E%3C/g%3E%3C/svg%3E")}
  .btns .btn[data-a=notes]::before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 18 16'%3E%3Cg fill='none' stroke='%234a3434' stroke-width='1.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='1.8' y='3.2' width='14.4' height='10' rx='1.6'/%3E%3Cpath d='M2.4 4.2L9 9l6.6-4.8'/%3E%3C/g%3E%3C/svg%3E")}.btns .btn[data-a=people]::before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 18 16'%3E%3Cg fill='none' stroke='%234a3434' stroke-width='1.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='6.6' cy='5' r='2.5'/%3E%3Cpath d='M2 13.6c.4-2.8 2.2-4.3 4.6-4.3s4.2 1.5 4.6 4.3'/%3E%3Ccircle cx='12.4' cy='5.6' r='2' opacity='.7'/%3E%3Cpath d='M12.6 9.4c1.9.2 3.1 1.5 3.4 3.7' opacity='.7'/%3E%3C/g%3E%3C/svg%3E")}.btns .btn[data-a=things]::before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 18 16'%3E%3Cg fill='none' stroke='%234a3434' stroke-width='1.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M3.2 6.2h11.6l-1 8H4.2z'/%3E%3Cpath d='M6.4 6.2V5a2.6 2.6 0 0 1 5.2 0v1.2'/%3E%3C/g%3E%3C/svg%3E")}.btns .btn[data-a=menu]::before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 18 16'%3E%3Cg fill='none' stroke='%234a3434' stroke-width='1.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M3.5 4.6h11M3.5 8.4h11M3.5 12.2h11'/%3E%3C/g%3E%3C/svg%3E")}
  .btns .btn[data-a=pause],.btns .btn[data-a=full]{padding:4px 8px;min-width:32px}
  .inner{top:auto;bottom:calc(66px + env(safe-area-inset-bottom,0px));max-width:min(620px,calc(100vw - 28px))} /* a subtitle, clear of the HUD */
  .ui:has(.dlg:not(.off)) .inner{opacity:0} /* the talk box speaks for itself */
  .ui:has(.vn-chip:not(.off)) .inner{bottom:calc(112px + env(safe-area-inset-bottom,0px))} /* clear of a place's corner card */
  .btns .dot{position:absolute;top:-3px;right:-3px;margin:0;min-width:15px;height:15px;line-height:15px;font-size:9.5px;border-radius:8px;padding:0 3px;box-shadow:0 0 0 2px rgba(252,246,236,.95)}
}
@media (max-width:860px){
  .clock{position:absolute;left:50%;top:44px;transform:translateX(-50%);max-width:calc(100vw - 24px);overflow:hidden;text-overflow:ellipsis;font-size:12.5px;padding:3px 12px}
  .bar .btns{margin-left:auto}
  .needs{top:calc(88px + env(safe-area-inset-top,0px))}
  .toasts{top:calc(88px + env(safe-area-inset-top,0px))}
}
@media (max-width:640px){
  .ui{font-size:16px}.me small{display:none}.me{padding-right:11px}
  .btns .btn[data-a]{padding:5px 7px;min-width:31px}
  .needs{gap:3px 9px;padding:6px 10px;border-radius:16px}.needs i{width:30px}.needs b{width:40px}.needs .nnote{max-width:168px;font-size:13px}
  .toasts{left:auto;right:10px;width:max(160px,calc(100vw - 222px));align-items:stretch}.toast{max-width:none;font-size:14.5px;padding:8px 12px 8px 22px;border-radius:14px}.toast::before{left:9px;top:13px}.toast b{font-size:13.5px}
  .inner{font-size:17px;padding:7px 16px 8px}
  .ui:has(.vn-chip:not(.off)) .inner{bottom:calc(200px + env(safe-area-inset-bottom,0px))} /* SENSE: clear of the corner card */
  .dlg .pic{width:84px}.dlg .box{padding:16px 13px 11px 15px;gap:10px;border-radius:20px}.dlg .choices.two{grid-template-columns:1fr}.dlg p{font-size:17.5px}
  .split{grid-template-columns:1fr}.panel{padding:18px 16px;border-radius:20px;max-height:86vh}.panel h2{font-size:23px;padding-right:72px}.panel .x{right:12px;top:12px}
  .grid{grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:9px}.maplist,.maplist.wide{grid-template-columns:1fr}
}
@media (max-width:380px){.me>span{display:none}.me{padding-right:3px}}
`;

export function makeUI(G, root) {
  const $ = s => root.querySelector(s);
  root.innerHTML = `
    <div class="bar"><button class="me" type="button" data-a="cast" aria-label="Who you are"><canvas width="80" height="80"></canvas><span><b></b><small></small></span></button>
      <div class="clock" role="status"></div>
      <div class="btns"><button class="btn" data-a="map" type="button" title="Map (M)">Map</button><button class="btn" data-a="people" type="button" title="People (K)">People</button><button class="btn" data-a="things" type="button" title="Things: your bag and pastimes (I)">Things</button><button class="btn" data-a="journal" type="button" title="Journal: notes, diary, skills (N)">Journal</button><button class="btn" data-a="phone" type="button" title="Your phone: call or text (L)">Phone</button><button class="btn" data-a="pause" type="button" aria-label="Pause (P)" title="Pause (P)">❙❙</button><button class="btn" data-a="speed" type="button" aria-label="Play speed (])" title="Play speed: normal, faster, fastest (])">▶</button><button class="btn" data-a="full" type="button" aria-label="Full screen (F)" title="Full screen (F)">⛶</button><button class="btn" data-a="menu" type="button">Menu</button></div></div>
    <button class="needs" type="button" aria-label="Your needs (click to fold)"><span data-n="food"><i>Food</i><b><u></u></b></span><span data-n="fresh"><i>Fresh</i><b><u></u></b></span><span data-n="sleep"><i>Sleep</i><b><u></u></b></span><span data-n="joy"><i>Joy</i><b><u></u></b></span></button>
    <div class="inner off"></div><div class="banner off"></div><div class="toasts"></div>
    <button class="hint off" type="button"></button>
    <div class="dlg off" role="dialog" aria-live="polite"></div>
    <div class="tip off"></div>
    <div class="layer"></div>
    <div class="fade"></div>`;
  $('.needs').addEventListener('click', () => $('.needs').classList.toggle('fold'));
  root.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a; if (a === 'cast') openCast(); if (a === 'people') openPeople(); if (a === 'things') openThings(); if (a === 'journal') openNotes(); if (a === 'phone') (G.phoneUI ? G.phoneUI.open() : openNotes('write')); if (a === 'notices') openNotices(); if (a === 'map') openMap(); if (a === 'menu') openMenu(); if (a === 'pause') ui.togglePause(); if (a === 'speed') ui.cycleSpeed(); if (a === 'full') ui.fullscreen(); });
  root.addEventListener('click', e => { if (e.target.closest?.('button,.chip,.row,[data-a],[data-k]')) G.sound?.ui('click'); }, true); // a soft click for every button (one listener)
  const layer = $('.layer'), dlg = $('.dlg'), hint = $('.hint'), inner = $('.inner'), banner = $('.banner'), toasts = $('.toasts'), tip = $('.tip'), fadeEl = $('.fade');
  hint.addEventListener('click', () => G.act());
  const ui = { open: false, blocking: skip => !dlg.classList.contains('off') || !!layer.firstChild || !!G.hooks?.claim('blocking', skip) }; // HOOKS: anything else that holds the screen (cooking, build mode, fishing) says so
  const closeLayer = () => { layer.innerHTML = ''; };
  const pauseEl = el('button', 'paused off', '<b>Paused</b><small>The clock has stopped. Press P, or here, to carry on.</small>'); pauseEl.type = 'button'; root.appendChild(pauseEl); pauseEl.addEventListener('click', () => ui.togglePause(false));
  // SPEED: normal, faster, fastest (the Sims' three speeds); a dialogue or a panel still holds the clock as before
  ui.cycleSpeed = s => { G.speed = s ?? ({ 1: 2, 2: 3, 3: 1 }[G.speed || 1]); const b = $('.btns [data-a="speed"]'); if (b) { b.textContent = ['▶', '▶▶', '▶▶▶'][G.speed - 1]; b.classList.toggle('on', G.speed > 1); } if (G.paused && s == null) ui.togglePause(false); };
  ui.togglePause = on => { G.paused = on ?? !G.paused; pauseEl.classList.toggle('off', !G.paused); const b = $('.btns [data-a="pause"]'); if (b) b.textContent = G.paused ? '▶' : '❙❙'; };
  ui.fullscreen = () => { const d = document, no = () => ui.toast('Full screen is blocked here', 'Open the game in its own tab (the ↗ button on the page) and try again, or use your browser\'s full screen (F11, or ⌃⌘F on a Mac).');
    try { if (d.fullscreenElement || d.webkitFullscreenElement) { (d.exitFullscreen || d.webkitExitFullscreen).call(d); return; } const e = d.documentElement, f = e.requestFullscreen || e.webkitRequestFullscreen; if (!f || d.fullscreenEnabled === false) return no(); const r = f.call(e, { navigationUI: 'hide' }); if (r?.catch) r.catch(no); } catch (e) { no(); } };
  ui.close = () => { dlg.classList.add('off'); dlg.innerHTML = ''; closeLayer(); G.onClose?.(); };
  ui.back = () => { if (G.hooks?.claim('back')) return true; if (layer.firstChild) { closeLayer(); return true; } if (!dlg.classList.contains('off')) { ui.close(); return true; } return false; };

  // ---- HUD ----
  ui.hud = () => { hud(); G.hooks?.emit('hud'); }; // HOOKS: others add to the HUD (the forecast under the clock)
  const hud = () => {
    ui.badge?.();
    const me = G.me(); if (!me) return;
    const N = G.needs(me); for (const k in N) { const u = $(`.needs [data-n="${k}"] u`); if (u) { u.style.width = Math.round(N[k]) + '%'; u.classList.toggle('low', N[k] < 20); } }
    $('.me b').textContent = me.short; $('.me small').textContent = `${G.money(me)} · ${G.feeling(me)}`;
    $('.clock').textContent = `${G.clock.weekdayName()} ${G.clock.clockStr()} · ${cap(G.clock.season())} · ${G.placeName()}`;
    const c = $('.me canvas'); if (c._who !== me.id + me.outfit) { const pc = G.portrait(me, 'smile', 1); if (pc) { c.getContext('2d').clearRect(0, 0, 80, 80); c.getContext('2d').drawImage(pc, pc.width * .2, pc.height * .08, pc.width * .6, pc.width * .6, 0, 0, 80, 80); c._who = me.id + me.outfit; } }
  };
  ui.hint = (text, key = 'E') => { if (G.hooks) text = G.hooks.filter('hint', text, { key, orig: text }); /* HOOKS: the word for E: a place's own (LOOPS, VENUES), your party or a dance (SKILLS), the car or the boat (FEEL, last) */ if (!text) { hint.classList.add('off'); return; } hint.innerHTML = `<kbd>${key}</kbd>${esc(text)}`; hint.classList.remove('off'); };
  // a need running low: a quiet line inside the needs card (no toast), until it's seen to
  let nnT; ui.needNote = text => { text = G.hooks ? G.hooks.filter('needNote', text) : text; if (!text) return; let n = $('.needs .nnote'); if (!n) { n = document.createElement('div'); n.className = 'nnote'; $('.needs').appendChild(n); } n.textContent = text; clearTimeout(nnT); nnT = setTimeout(() => n.remove(), 14000); };
  // the inner voice: one line at a time, in turn, never over people talking near you (it waits for their bubbles, a few seconds at most)
  // CALM SCREEN: one text at the top at a time: a line waits while a place's banner is up (and the banner cuts a line short),
  // and a notice that isn't about people or plans waits while either is showing
  const innerQ = []; let innerOn = false, innerWait = false, innerT = 0, bannerOn = false;
  function innerNext() { if (innerOn || innerWait || !innerQ.length) return; const it = innerQ[0];
    if ((G.bubbling?.() && performance.now() - it.at < 6000) || (bannerOn && performance.now() - it.at < 9000)) { innerWait = true; setTimeout(() => { innerWait = false; innerNext(); }, 250); return; }
    innerQ.shift(); if (it.valid && !it.valid()) return innerNext(); /* DRIVE (fixes): a line whose moment has passed while it waited (o.valid) */ if (G.hooks && !G.hooks.filter('innerShow', it.text, it)) return innerNext(); /* HOOKS: MINDS drops a line gone stale in the queue (another place, another hour) */ innerOn = true; inner.textContent = it.text; inner.classList.remove('off');
    const ms = Math.min(7200, 2800 + it.text.length * 38) * (innerQ.length ? .8 : 1);
    innerT = setTimeout(innerEnd, ms); if (it.valid) { const iv = setInterval(() => { if (!innerOn || inner.textContent !== it.text) return clearInterval(iv); if (!it.valid()) { clearInterval(iv); innerEnd(); } }, 300); } } // (DRIVE fixes: a line whose moment ends while it's up goes at once)
  const innerEnd = () => { clearTimeout(innerT); inner.classList.add('off'); setTimeout(() => { innerOn = false; innerNext(); toastNext(); }, 500); };
  ui.inner = (text, o) => { if (!text) return; text = String(text); const it = { ...o, text, at: performance.now() }; if (G.hooks) text = it.text = G.hooks.filter('inner', text, it); /* HOOKS: MINDS (sim/voice.js) notes the place and hour, and may say no */ if (!text) return; if (innerQ.some(q => q.text === text) || (innerOn && inner.textContent === text)) return;
    innerQ.push(it); if (innerQ.length > 5) innerQ.shift(); innerNext(); };
  ui.innerBusy = () => innerOn || innerQ.length > 0;
  let bannerT; ui.banner = (t, s) => { if (innerOn && !inner.classList.contains('off')) innerEnd(); bannerOn = true; banner.innerHTML = `${esc(t)}${s ? `<small>${esc(s)}</small>` : ''}`; banner.classList.remove('off'); clearTimeout(bannerT);
    bannerT = setTimeout(() => { banner.classList.add('off'); bannerT = setTimeout(() => { bannerOn = false; innerNext(); toastNext(); }, 700); }, s ? 3800 : 2600); };
  ui.topBusy = () => bannerOn || innerOn; // CALM SCREEN
  // notices: one at a time, each shown briefly; a few wait their turn, and anything that never got its turn (or a note not
  // yet read) waits in the little chip under the buttons ("3 new"), which opens the list
  const log = [], tq = []; let tOn = null;
  const chip = el('button', 'newchip', ''); chip.type = 'button'; chip.dataset.a = 'notices'; chip.hidden = true; toasts.appendChild(chip);
  let tWait = false;
  // ==== EASE ==== notices that don't pile up: each has a priority (o.pri: 2 about people and plans, 1 the default, 0 routine,
  // e.g. "12 minutes by taxi"), a key (o.key: a newer one with the same key replaces the one still waiting: two arrival
  // cards become one) and may go stale (o.stale(): a reminder for a plan you're already at is dropped when its turn comes).
  // Important ones go first and cut a routine one short; routine ones are brief, and wait in the chip if anything else is
  // waiting. The same notice twice is shown once and counted ("×2" in Lately). Everything stays in Lately.
  let tShown = 0;
  const cut = () => { if (!tOn || tOn._cut) return; tOn._cut = 1; clearTimeout(tOn._t); const d = tOn; d._t = setTimeout(() => { d.classList.add('out'); d._t = setTimeout(() => { d.remove(); if (tOn === d) tOn = null; ui.badge(); setTimeout(toastNext, 200); }, 420); }, Math.max(0, 900 - (performance.now() - tShown))); };
  function toastNext() { if (tOn || tWait || !tq.length) return; if (G.momentView?.() && !tq[0].now) { tWait = true; setTimeout(() => { tWait = false; toastNext(); }, 600); return; } // not over a moment (the camera leaning in)
    if (!tq[0].now && (bannerOn || (innerOn && tq[0].pri < 2)) && performance.now() - tq[0].ms < 8000) { tWait = true; setTimeout(() => { tWait = false; toastNext(); }, 400); return; } // CALM SCREEN: one text at the top at a time (people and plans wait only for the banner)
    let n = tq.shift(); while (n && n.stale?.()) { n.dropped = true; n.seen = true; n = tq.shift(); } if (!n) { ui.badge(); return; } // gone stale while it waited: in Lately, never shown
    if (n.pri === 0 && tq.length) { setTimeout(toastNext, 0); ui.badge(); return; } // routine, and something else is waiting: the chip has it
    n.seen = true;
    const d = el('div', 'toast' + (n.pri >= 2 ? ' hi' : n.pri === 0 ? ' lo' : ''), `<b>${esc(n.t)}</b>${n.s ? esc(n.s) : ''}`); d._n = n; toasts.appendChild(d); tOn = d; tShown = performance.now();
    const ms = Math.min(5000, 2400 + (n.t.length + n.s.length) * 28) * (tq.length ? .7 : 1) * (n.pri === 0 ? .6 : 1);
    d._t = setTimeout(() => { d.classList.add('out'); d._t = setTimeout(() => { d.remove(); if (tOn === d) tOn = null; ui.badge(); setTimeout(toastNext, 260); }, 480); }, ms); }
  ui.toast = (t, s, o = {}) => { if (!t && !s) return; const n = { t: String(t || ''), s: s ? String(s) : '', at: G.clock?.time ?? 0, ms: performance.now(), seen: false, open: o.open, pri: o.pri ?? 1, key: o.key, stale: o.stale };
    const last = log[0]; if (last && last.t === n.t && last.s === n.s && n.ms - last.ms < 2000) return; // the same thing twice at once
    const twin = log.slice(0, 6).find(x => x.t === n.t && x.s === n.s && !x.note && n.at - x.at < 15); // the same thing again: counted, not repeated
    if (twin && (tq.includes(twin) || tOn?._n === twin || n.ms - twin.ms < 20000)) { twin.times = (twin.times || 1) + 1; twin.at = n.at; twin.ms = n.ms; log.splice(log.indexOf(twin), 1); log.unshift(twin); ui.badge(); return; }
    log.unshift(n); if (log.length > 40) log.length = 40;
    if (o.now) { n.now = true; tq.length = 0; if (tOn) { clearTimeout(tOn._t); tOn.remove(); tOn = null; } } // a countdown: this one, now
    if (n.key) for (let i = tq.length - 1; i >= 0; i--) if (tq[i].key === n.key) { tq[i].seen = true; tq[i].merged = true; tq.splice(i, 1); } // the newer one says it
    if (n.key && tOn?._n?.key === n.key) cut();
    let at = tq.length; while (at > 0 && tq[at - 1].pri < n.pri) at--; tq.splice(at, 0, n); // important first, in order of arrival within a priority
    while (tq.length > 3) { let lo = 0; for (let i = 1; i < tq.length; i++) if (tq[i].pri < tq[lo].pri) lo = i; tq.splice(lo, 1); } // too many: the least important (oldest of them) goes to the chip, unseen
    if (tOn && n.pri > (tOn._n?.pri ?? 1) && (n.pri >= 2 || tOn._n?.pri === 0)) cut(); // something that matters more cuts a routine one short
    toastNext(); ui.badge(); };
  // ==== /EASE ====
  ui.notices = () => log;
  ui.fade = (mid, after, ms = 700) => { fadeEl.classList.add('on'); setTimeout(() => { try { mid && mid(); } finally { setTimeout(() => { fadeEl.classList.remove('on'); after && setTimeout(after, 500); }, 250); } }, ms); };
  ui.tip = (x, y, title, text) => { if (!title) { tip.classList.add('off'); return; } tip.innerHTML = `<b>${esc(title)}</b>${text ? esc(text) : ''}`; tip.style.left = Math.min(x + 16, innerWidth - 300) + 'px'; tip.style.top = (y + 16) + 'px'; tip.classList.remove('off'); };

  // ---- conversations ----
  function portraitInto(box, p, mood) { const pc = G.portrait(p, mood, 3); if (pc) { const c = document.createElement('canvas'); c.width = pc.width; c.height = pc.height; c.getContext('2d').drawImage(pc, 0, 0); box.appendChild(c); } }
  // one quiet box at the bottom for everything said or chosen: a name tag, the words, the choices as a list, a portrait at the side
  const QUIET = /^(Leave it|Put it back|Never mind|Goodbye|Bye|Hang up|Let it ring|Not now|Not this time|Walk away)/;
  const tidy = t => { t = t.replace(/^"([^"]*)"$/, '$1'); return t.charAt(0).toUpperCase() + t.slice(1); }; // a whole line in quotes is just speech here
  let boxNpc = null; // CHILL: who the talk box is with (the labels' pronouns)
  function box({ who, color, heart, text, choices, pic, mood, more, onMore, beat }) {
    closeLayer(); const labs = G.chill?.labels?.(boxNpc, choices) || []; // CHILL: your words as actions, one rule for every feature
    // ==== TALK ==== a choice may carry a tone (a small chip before your words); choices marked `_more` (a group's name) wait
    // behind the `_toggle` choice ("More…") in groups, in the same box (sim/converse.js shapes the main talk menu)
    const btn = (c, k) => `<button type="button" data-k="${k}"${QUIET.test(c.t) ? ' class="quiet"' : c._toggle ? ' class="tog" aria-expanded="false"' : ''}>${c.tone ? `<i class="tone t-${esc(c.tone)}">${esc(G.world.converse?.tones?.[c.tone] || c.tone)}</i>` : ''}${esc(labs[k] || c.t)}</button>`; // CHILL: a choice's action label (`act`, or made from your sentence) in place of your words
    const shown = choices.filter(c => !c._more), groups = []; choices.forEach((c, k) => { if (!c._more && c._more !== '') return; let g = groups.find(x => x.n === c._more); if (!g) groups.push(g = { n: c._more, h: [] }); g.h.push(btn(c, k)); });
    if (choices.some(c => c._more != null)) { const pre = choices.map((c, k) => (c._more == null ? btn(c, k) : '')).join(''); choices._html = `<div class="choices">${pre}</div><div class="rest">${groups.map(g => `<div class="grp">${g.n ? `<small>${esc(g.n)}</small>` : ''}${g.h.join('')}</div>`).join('')}</div>`; }
    // ==== /TALK ====
    dlg.innerHTML = `<div class="box" style="--who:${color || 'var(--ink)'}">${who ? `<span class="who">${esc(who)}</span>` : ''}${heart ? `<span class="heart">${heart}</span>` : ''}${pic ? '<div class="pic"></div>' : ''}<div class="txt">${beat ? shownHtml(beat) : `<p>${esc(text ? tidy(text) : '…')}</p>`}${more ? '<button class="more" type="button">▾ more</button>' : choices._html || `<div class="choices${shown.length > 5 ? ' two' : ''}${choices.some(c => c.tone) ? ' tones' : ''}">${choices.map(btn).join('')}</div>`}</div></div>`;
    if (pic) portraitInto(dlg.querySelector('.pic'), pic, mood || 'neutral');
    dlg.classList.remove('off');
    const bs = [...dlg.querySelectorAll('[data-k]')];
    bs.forEach(b => b.addEventListener('click', () => { const c = choices[+b.dataset.k]; if (c._toggle) { const open = dlg.querySelector('.box').classList.toggle('open'); b.setAttribute('aria-expanded', open); G.sound?.ui?.('open'); if (open) dlg.querySelector('.rest button')?.focus({ preventScroll: true }); return; } c.f(); })); // TALK: More… opens the rest in place
    bs.forEach(b => b.addEventListener('pointerenter', () => b.focus({ preventScroll: true }))); // one highlight: the mouse and the keys share it
    bs.forEach(b => b.addEventListener('keydown', e => { const d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); e.stopPropagation(); const vs = bs.filter(x => x.offsetParent), k = vs.indexOf(b); vs[(k + d + vs.length) % vs.length]?.focus({ preventScroll: true }); } })); // TALK: only the choices you can see
    if (more) { const m = dlg.querySelector('.more'); dlg.querySelector('.box').addEventListener('click', onMore); m.focus({ preventScroll: true }); }
    else bs[0]?.focus({ preventScroll: true });
  }
  // ==== CHILL ==== a beat shown, not spoken: what happens, in quiet italics; a few of their own words now and then; a chip if
  // how you stand changed (sim/chill.js)
  const shownHtml = b => `${b.shown || !b.quote ? `<p class="shown">${esc(tidy(b.shown || '…'))}</p>` : ''}${b.quote ? `<p class="quote">“${esc(b.quote)}”</p>` : ''}${b.chips?.length ? `<div class="chg">${b.chips.map(([k, t]) => `<i class="c-${esc(k)}">${esc(t)}</i>`).join('')}</div>` : ''}`;
  // ==== /CHILL ====
  ui.converse = (npc, mood, lines, choices) => { // lines: their words, or [1, your words] / [0, theirs] for a back-and-forth
    if (G.hooks) { const c = { npc, mood, lines, choices, open: !!lines?.open, spare: lines?.spare }; G.hooks.emit('talkMenu', c); ({ mood, lines, choices } = c); } // HOOKS: a recipe to ask for (LOOPS), then charm (SKILLS); SPEECH: `open` (a hello: G.voice.room says whether a feature may add a beat to it) and `spare` (the hello's own next beat)
    boxNpc = npc; // CHILL
    if (G.converse) choices = G.converse.shape(npc, choices); // TALK: the few that fit first, the rest under More… (sim/converse.js)
    const me = G.me(), heart = G.social.header ? G.social.header(npc, me) : '';
    let i = 0; const ls = lines.filter(l => Array.isArray(l) ? l[1] : l);
    const show = () => { const l = ls[i], mine = Array.isArray(l) && l[0] === 1, text = Array.isArray(l) ? l[1] : l;
      box({ who: mine ? me.name : npc.name, color: mine ? (me.def.color || 'var(--ink)') : npc.def.color, heart: mine ? '' : heart, text, beat: l?.shown != null ? l : null, pic: mine ? me : npc, mood: mine ? 'smile' : mood, choices, more: i < ls.length - 1, onMore: () => { i++; show(); } }); };
    show();
  };
  ui.say = (who, text, then) => { // a line from you, or the world, with a single "go on"
    const p = typeof who === 'object' ? who : null; boxNpc = p && !p.playing ? p : null;
    box({ who: p ? p.name : who, color: p?.def?.color, text, pic: p, choices: [{ t: 'Go on', f: () => { ui.close(); then && then(); } }] });
  };
  ui.choose = (title, text, options) => (boxNpc = null, box)({ who: title, text, choices: options.map(o => ({ t: o.t, f: () => { ui.close(); o.f(); } })) }); // a quiet choice (the blackout, the end of a night)
  ui.kiss = (npc, then) => { ui.fade(() => {}, then, 500); };
  // ==== TALK ==== 1 to 9 pick the choices you can see in the talk box, in order (More… counts as one)
  addEventListener('keydown', e => { if (!/^(Digit|Numpad)[1-9]$/.test(e.code) || e.ctrlKey || e.metaKey || e.altKey || dlg.classList.contains('off') || e.target?.closest?.('input,textarea,select')) return; const vs = [...dlg.querySelectorAll('[data-k]')].filter(b => b.offsetParent), b = vs[+e.code.slice(-1) - 1]; if (b) { e.preventDefault(); e.stopPropagation(); b.click(); } });

  // ---- panels ----
  function panel(title, sub, body, wide) { if (!layer.firstChild) G.sound?.ui('open'); closeLayer(); dlg.classList.add('off'); const p = el('div', 'panel', `<button class="btn x" type="button" aria-label="Close">Close</button><h2>${esc(title)}</h2>${sub ? `<p class="sub">${esc(sub)}</p>` : ''}`); if (wide) p.style.width = 'min(1100px,96vw)'; p.appendChild(body); layer.appendChild(p); p.querySelector('.x').addEventListener('click', ui.close); p.querySelector('.x').focus({ preventScroll: true }); return p; }
  const div = (cls, html) => el('div', cls, html);

  // Play as…: the cast with their portraits and the parts they play, and everyone else (People → Play as…)
  function castGrid(body) {
    const tabs = div('chips'); tabs.innerHTML = `<button class="chip on" data-t="core" type="button">The cast</button><button class="chip" data-t="all" type="button">Everyone else</button>`; body.appendChild(tabs);
    const grid = div('grid'); grid.style.marginTop = '12px'; body.appendChild(grid);
    const fillGrid = which => { grid.innerHTML = ''; const list = Object.values(G.people).filter(p => which === 'core' ? p.core : !p.core);
      for (const p of list) { const b = el('button', 'card' + (p.playing ? ' on' : '')); b.type = 'button'; b.innerHTML = `<canvas width="250" height="300"></canvas><b>${esc(p.name)}</b><small>${esc(p.def.core ? (p.def.role || p.def.title || '') : (p.def.title || G.world.roleNames?.[p.def.role] || ''))}</small>`;
        const pc = G.portrait(p, 'smile', 2.5); if (pc) b.querySelector('canvas').getContext('2d').drawImage(pc, 0, 0, 250, 300); b.addEventListener('click', () => { ui.close(); G.switchTo(p.id); }); grid.appendChild(b); } };
    tabs.addEventListener('click', e => { const c = e.target.closest('[data-t]'); if (!c) return; tabs.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === c)); fillGrid(c.dataset.t); });
    fillGrid('core');
  }
  function openCast() { if (G.relations?.open) return G.relations.open('play'); const body = div(''); castGrid(body); panel('Who will you be?', 'Step into anyone\'s life. The rest of the East End keeps living.', body, true); }
  // the four places: People (everyone you know, the web, Play as…), Things (your bag, your pastimes), Journal (notes,
  // diary, ambition, skills) and the Map. Old keys still work: C and K people, I and O things, N journal, M map.
  function openPeople(tab) { if (G.relations?.open) G.relations.open(tab); else openCast(); }
  let thingsTab = 'bag';
  function openThings(tab = thingsTab) { thingsTab = tab === 'field' && G.nature?.book ? 'field' : tab === 'pastimes' && G.hobbies?.book ? 'pastimes' : 'bag'; if (thingsTab === 'field') G.nature.book(); else if (thingsTab === 'pastimes') G.hobbies.book(); else G.inventory?.open(); } // NATURE: the field book
  // the tabs across the top of Things
  ui.thingsStrip = on => { if (!G.hobbies?.book) return null; thingsTab = on; const d = div('strip'); d.innerHTML = [['bag', 'Bag'], ['pastimes', 'Pastimes'], ...(G.nature?.book ? [['field', 'Field book']] : [])].map(([k, t]) => `<button class="chip${k === on ? ' on' : ''}" data-th="${k}" type="button">${t}</button>`).join('');
    d.addEventListener('click', e => { const b = e.target.closest('[data-th]'); if (b && b.dataset.th !== on) openThings(b.dataset.th); }); return d; };
  ui.castGrid = castGrid;

  // The map: tap a pin (or a name in the list) to go there. Pins name themselves on hover or focus;
  // the list below groups everything by area, with who you'd find there right now.
  // ---- the map, Uptown Downtown's way: one kind of place at a time, everyone you know as a dot, and "Where to?" ----
  let mapCat = 'all';
  // the map's two faces: where to go (places), and who's where (people)
  const mapSwitch = on => { const d = div('chips mapswitch'); d.innerHTML = `<button class="chip${on === 'places' ? ' on' : ''}" data-v="places" type="button">Places</button><button class="chip${on === 'people' ? ' on' : ''}" data-v="people" type="button">Who's where</button>`;
    d.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b) return; b.dataset.v === 'people' ? openWho() : openMap(); }); return d; };
  function openMap() {
    const me = G.me(), body = div(''), wrap = div('map'), mc = G.mapCanvas(), c = document.createElement('canvas'), cats = G.world.where?.cats || [];
    c.width = mc.width; c.height = mc.height; c.getContext('2d').drawImage(mc, 0, 0); wrap.appendChild(c);
    const out = G.outdoor, W = out.w, H = out.h, places = G.mapPlaces(), inCat = pl => mapCat === 'all' || G.placeCats(pl).includes(mapCat);
    const here = {}; for (const p of Object.values(G.people)) { if (!p.core || p === me || !p.scene) continue; const pos = G.outdoorPos(p); if (!pos) continue; const pl = places.reduce((b, x) => { const d = Math.hypot(x.x - pos[0], x.y - pos[1]); return d < b.d ? { d, x } : b; }, { d: 1e9 }); if (pl.d < 7) (here[pl.x.name] ||= []).push(p.short); }
    const tabs = div('chips maptabs'); tabs.innerHTML = [['all', 'All'], ...cats].map(([k, l]) => `<button class="chip${k === mapCat ? ' on' : ''}" data-cat="${k}" type="button">${esc(l)}</button>`).join('');
    tabs.querySelectorAll('[data-cat]').forEach(b => b.addEventListener('click', () => { mapCat = b.dataset.cat; openMap(); }));
    body.appendChild(mapSwitch('places')); body.appendChild(tabs); body.appendChild(wrap);
    for (const pl of places) { if (!inCat(pl)) continue; const b = el('button', 'pin' + (here[pl.name] ? ' busy' : '') + (mapCat !== 'all' || pl.label ? ' named' : '') + (pl.label ? ' home' : ''), `<span>${esc(pl.label || pl.name)}</span>`); b.type = 'button'; b.title = pl.label ? `${pl.label} · ${pl.name}` : pl.name; b.style.left = (pl.x / W * 100) + '%'; b.style.top = (pl.y / H * 100) + '%'; b.addEventListener('click', () => whereTo(pl, wrap)); pl._pin = b; wrap.appendChild(b); }
    // everyone you've met, as a coloured dot where they are now
    for (const p of Object.values(G.people)) { if (p === me || !p.scene || !(G.social.rel(me.id, p.id).met || G.social.rel(p.id, me.id).met)) continue; const pos = G.outdoorPos(p); if (!pos) continue;
      const d = el('span', 'dot-p'); d.title = `${p.name} · ${G.whereIs(p)}`; d.style.left = (pos[0] / W * 100) + '%'; d.style.top = (pos[1] / H * 100) + '%'; d.style.background = p.def.color || '#9a8a7a'; wrap.appendChild(d); }
    const pos = G.outdoorPos(me); if (pos) { const y = el('div', 'you', '<span>You</span>'); y.style.left = (pos[0] / W * 100) + '%'; y.style.top = (pos[1] / H * 100) + '%'; wrap.appendChild(y); }
    // SENSE: a label by the map's edge is kept inside it (centred over its pin it would be cut off: "Ellery & Pratt, Attorneys")
    const fitLabels = () => { if (!wrap.isConnected) return; const R = wrap.getBoundingClientRect(); if (!R.width) return;
      for (const sp of wrap.querySelectorAll('.pin span, .you span')) { sp.style.transform = ''; const r = sp.getBoundingClientRect(), P = sp.parentElement.getBoundingClientRect(), c = P.left + P.width / 2, k = sp.parentElement.classList.contains('pin') ? 1.25 : 1, pad = 4; // a pin grows a quarter under the pointer, its label with it
        const l = c + (r.left - c) * k, rr = c + (r.right - c) * k, dx = l < R.left + pad ? (R.left + pad - l) / k : rr > R.right - pad ? (R.right - pad - rr) / k : 0;
        if (dx) sp.style.transform = `translateX(calc(-50% + ${Math.round(dx)}px))`; } };
    requestAnimationFrame(() => requestAnimationFrame(fitLabels));
    // Where to? by kind of place
    const list = div('maplist'), groups = mapCat === 'all' ? cats : cats.filter(([k]) => k === mapCat);
    const row = pl => { const b = el('button', 'row', `<span class="pl"><b>${esc(pl.label || pl.name)}</b>${pl.label ? `<small>${esc(pl.name)}${pl.sub ? ' · ' + esc(pl.sub) : ''}</small>` : ''}</span>${here[pl.name] ? `<small>${esc(here[pl.name].slice(0, 3).join(', '))}${here[pl.name].length > 3 ? '…' : ''}</small>` : ''}`); b.type = 'button'; b.addEventListener('click', () => whereTo(pl, wrap)); return b; };
    // EASE: the places you go most, first (counted when you stay a while, G.ease.usual)
    const U = mapCat === 'all' && G.ease ? G.ease.usual(places) : [];
    if (U.length) { const sec = div('area usual', '<h4>Your usual places</h4><div class="rows"></div>'); for (const { pl, home } of U) { const b = row(pl); if (home) b.querySelector('b').textContent = 'Home'; sec.querySelector('.rows').appendChild(b); } list.appendChild(sec); }
    for (const [k, l] of groups) { const ps = places.filter(pl => G.placeCats(pl).includes(k)).sort((a, b) => (a.label || a.name).localeCompare(b.label || b.name)); if (!ps.length) continue;
      const sec = div('area', `<h4>${esc(l)}</h4>`);
      for (const pl of ps) sec.appendChild(row(pl));
      list.appendChild(sec); }
    body.appendChild(list);
    panel('Where to?', 'Choose a kind of place, or tap a pin. The dots are people you know.', body, true);
  }
  // Who's where: everyone on the map where they are right now (the cast as portraits, everyone else as dots),
  // and a list of where each of them is and where they can usually be found
  let whoFilter = 'cast';
  function openWho() {
    const me = G.me(), body = div(''), wrap = div('map who'), mc = G.mapCanvas(), c = document.createElement('canvas'), out = G.outdoor, W = out.w, H = out.h;
    c.width = mc.width; c.height = mc.height; c.getContext('2d').drawImage(mc, 0, 0); wrap.appendChild(c);
    const known = p => G.social.rel(me.id, p.id).met || G.social.rel(p.id, me.id).met;
    const all = Object.values(G.people).filter(p => p !== me && (whoFilter === 'everyone' || (whoFilter === 'cast' ? p.core : known(p))));
    const tabs = div('chips maptabs'); tabs.innerHTML = [['cast', 'The cast'], ['known', 'People I know'], ['everyone', 'Everyone']].map(([k, l]) => `<button class="chip${k === whoFilter ? ' on' : ''}" data-f="${k}" type="button">${l}</button>`).join('');
    tabs.querySelectorAll('[data-f]').forEach(b => b.addEventListener('click', () => { whoFilter = b.dataset.f; openWho(); }));
    body.appendChild(mapSwitch('people')); body.appendChild(tabs); body.appendChild(wrap);
    // pins: people in the same house fan out round its door instead of piling up
    const at = {}; for (const p of all) { const pos = G.outdoorPos(p); if (!pos) continue; const k = Math.round(pos[0] / 2) + ',' + Math.round(pos[1] / 2); (at[k] ||= { pos, list: [] }).list.push(p); }
    for (const { pos, list } of Object.values(at)) list.forEach((p, i) => { const n = list.length, a = i / Math.max(1, n) * Math.PI * 2 - Math.PI / 2, r = n > 1 ? 1.2 + n * .25 : 0, x = pos[0] + Math.cos(a) * r, y = pos[1] + Math.sin(a) * r * .8;
      const b = el('button', p.core ? 'face' : 'dot-p'); b.type = 'button'; b.title = `${p.name} · ${G.whereIs(p)}`; b.style.left = (x / W * 100) + '%'; b.style.top = (y / H * 100) + '%';
      if (p.core) { b.appendChild(thumb(p, 16)); b.insertAdjacentHTML('beforeend', `<span>${esc(p.short)}</span>`); b.style.borderColor = p.def.color || 'var(--gold)'; } else b.style.background = p.def.color || '#9a8a7a';
      b.addEventListener('click', () => findThem(p)); wrap.appendChild(b); });
    const mp = G.outdoorPos(me); if (mp) { const y = el('div', 'you', '<span>You</span>'); y.style.left = (mp[0] / W * 100) + '%'; y.style.top = (mp[1] / H * 100) + '%'; wrap.appendChild(y); }
    // the list: grouped by where they are now
    const groups = {}; for (const p of all) (groups[G.whereIs(p)] ||= []).push(p);
    const list = div('maplist wide');
    for (const [where, ps] of Object.entries(groups).sort((a, b) => b[1].filter(p => p.core).length - a[1].filter(p => p.core).length || a[0].localeCompare(b[0]))) {
      const sec = div('area', `<h4>${esc(where)}</h4>`);
      for (const p of ps.sort((a, b) => (b.core ? 1 : 0) - (a.core ? 1 : 0) || a.name.localeCompare(b.name))) { const wk = G.weekOf(p), usual = wk.usual.map(([w, x]) => `${w}: ${x}`).join(' · ') + (wk.odd.length ? ` — ${wk.odd.slice(0, 3).map(([d, w]) => `${d}: ${w.join(', ')}`).join(' · ')}${wk.odd.length > 3 ? ' …' : ''}` : '');
        const b = el('button', 'row person'); b.type = 'button'; b.appendChild(thumb(p, 18)); b.insertAdjacentHTML('beforeend', `<span class="pl"><b>${esc(p.name)}</b><small>${esc(usual)}</small></span><span>›</span>`); b.addEventListener('click', () => findThem(p)); sec.appendChild(b); }
      list.appendChild(sec); }
    if (!all.length) list.innerHTML = '<p class="sub">Nobody yet. Talk to people and they will appear here.</p>';
    body.appendChild(list);
    panel("Who's where", 'Where everyone is right now, and where they can usually be found. Tap someone to go to them.', body, true);
  }
  function findThem(p) {
    const wk = G.weekOf(p), now = G.whereIs(p), usual = wk.usual.map(([w, x]) => `${w.toLowerCase()} ${x}`).join(', ') + (wk.odd.length ? `. ${wk.odd.map(([d, w]) => `${d}: ${w.join(', ')}`).join('. ')}` : ''), home = G.household(p.def.home?.scene), others = home ? home.main.filter(q => q !== p).map(q => q.short) : [];
    const text = `Now: ${now}. Usually ${usual}.${home ? others.length ? ` Lives with ${others.length > 3 ? others.slice(0, 3).join(', ') + ' and others' : others.length > 1 ? others.slice(0, -1).join(', ') + ' & ' + others[others.length - 1] : others[0]}.` : ' Lives alone.' : ''}`;
    if (ui.goSheet && G.ease) { const pl = G.ease.placeOf(p); // EASE: the sheet under the map: who they are, and one clear Go
      if (p.scene === G.here()) return ui.goSheet(pl || {}, [{ k: 'talk', t: `Walk over to ${p.short}`, sub: 'here, now', keep: 1, f: () => G.ease.tapOn(p) }], { title: p.name, text, only: true });
      return ui.goSheet(pl || {}, [], { title: p.name, text, only: !pl }); }
    box({ who: p.name, color: p.def.color || 'var(--ink)', text,
      choices: [...(p.scene ? [{ t: `Go to ${p.short}`, f: () => { ui.close(); if (p.scene === G.world.map.id) G.travelTo({ name: p.short, x: p.x / 16, y: p.y / 16 + .6, tile: [Math.floor(p.x / 16), Math.floor(p.y / 16) + 1] }); else G.goTo(p.scene); } }] : []), { t: 'Back to the map', f: () => { ui.close(); openWho(); } }] });
  }
  function whereTo(pl, wrap) { // how to get there: on foot, your own wheels, or a taxi
    if (wrap) { wrap.querySelectorAll('.pin.on').forEach(x => x.classList.remove('on')); pl._pin?.classList.add('on'); G.ease?.routeOnMap?.(wrap, pl); wrap.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' }); } // EASE: the pin you chose, and a dotted line to it
    if (G.cheatTrip?.(pl)) return; // CHEATS: instant travel
    if (ui.goSheet) return ui.goSheet(pl, [], { back: openMap }); // EASE: a sheet under the map with one clear Go (the box below is the fallback)
    const trips = G.tripsTo(pl);
    box({ who: pl.label || pl.name, color: 'var(--gold)', text: [pl.label ? pl.name + (pl.sub ? ` (${pl.sub})` : '') : '', G.placeCats(pl).map(k => (G.world.where.cats.find(c => c[0] === k) || [])[1]).filter(Boolean).join(' · ')].filter(Boolean).join('. ') || 'How would you like to go?',
      choices: [...trips.flatMap(t => t.mode === 'walk' ? [{ t: `Walk there and watch · about ${t.mins} min`, f: () => G.journeyTo(pl, 'walk') }, { t: `Walk there, skip ahead · arrive in ${t.mins} min`, f: () => { ui.close(); G.travelTo(pl, false, t); } }]
        : [{ t: `${t.label}${t.mode === 'taxi' ? '' : ''}, skip ahead · arrive in ${t.mins} min${t.fare ? ` · ${G.price(t.fare)}` : ''}`, f: () => { ui.close(); G.travelTo(pl, false, t); } }]), { t: 'Back to the map', f: () => { ui.close(); openMap(); } }] });
  }

  // ---- notes, invitations, the telephone, and the diary: one place for everything between people ----
  const ago = at => { const m = Math.max(0, Math.round(G.clock.time - at)); return m < 2 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`; };
  const relWord = (p) => { const R = G.social.rel(p.id, G.me().id), Rm = G.social.rel(G.me().id, p.id); return R.dating ? 'together' : R.r >= 45 || Rm.r >= 45 ? 'something there' : R.f >= 50 ? 'close' : R.f >= 20 ? 'friendly' : R.f <= -30 ? 'at war' : R.f < 0 ? 'cool' : 'acquaintance'; };
  const ANON = { anon: true, id: null, short: 'Unsigned', name: 'Unsigned', def: { color: '#5a4a4e' } }; // a note nobody signed
  const sender = n => G.people[n.from] || G.kin?.sender?.(n) || ANON; // DEEP: a letter from away has a name, not a person
  const thumb = (p, size = 40) => { const c = document.createElement('canvas'); c.width = c.height = size * 2; c.className = 'thumb'; const pc = p.core ? G.portrait(p, 'smile', 1) : null;
    const g = c.getContext('2d'); if (pc) g.drawImage(pc, pc.width * .2, pc.height * .1, pc.width * .6, pc.width * .6, 0, 0, size * 2, size * 2); else { g.fillStyle = p.def.color || '#c9b49a'; g.fillRect(0, 0, size * 2, size * 2); g.fillStyle = '#fff'; g.font = `600 ${size}px Georgia`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(p.short[0], size, size * 1.05); } return c; };
  function openNotes(tab = 'received', arg) {
    const N = G.notes, me = G.me(), body = div('notes');
    const more = G.hooks ? G.hooks.filter('journal', []) || [] : []; // DEEP: tabs of the features' own (the diary of whoever you play)
    const tabs = [['received', `Notes${N.unread() ? ` · ${N.unread()}` : ''}`], ['write', G.phoneUI ? 'Call or write' : 'Write or call'], ['plans', 'Diary'], ...(G.ambition?.() ? [['dream', 'Ambition']] : []), ...(G.skillsPane ? [['skills', 'Skills']] : []), ...more.map(x => [x.k, x.t])]; // SKILLS: the Skills tab
    body.innerHTML = `<div class="tabs">${tabs.map(([k, t]) => `<button class="chip${k === tab ? ' on' : ''}" data-tab="${k}" type="button">${t}</button>`).join('')}</div><div class="pane"></div>`;
    body.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => openNotes(b.dataset.tab)));
    const pane = body.querySelector('.pane');
    if (tab === 'received') {
      const list = N.visible();
      if (!list.length) pane.innerHTML = `<p class="sub">Nothing yet. Notes find you wherever you are: a waiter brings them to your table, the housekeeper leaves them on the hall stand.${G.reach ? ' Texts come to your phone.' : ''}</p>`;
      for (const n of list) { const p = sender(n); /* DEEP */ const b = el('button', 'msg' + (n.read ? '' : ' new'), `<span class="who"><b>${esc(p.short)}</b>${n.kind === 'invite' ? '<i class="tag">Invitation</i>' : n.kind === 'text' ? '<i class="tag">Text</i>' : ''}${n.replied ? '<i class="tag">Answered</i>' : ''}<small>${esc(ago(n.at))}</small></span><span class="first">${esc(n.text.split('\n')[0])}</span>`); b.type = 'button'; b.prepend(thumb(p, 22)); b.addEventListener('click', () => openNote(n)); pane.appendChild(b); }
      panel('Journal', G.reach ? 'Cards, invitations, texts and messages. Open one to answer it.' : 'Cards, invitations and messages left for you.', body, true);
    } else if (tab === 'write' && G.phoneUI) { G.phoneUI.contacts(pane); panel('Journal', 'Call, text or write: choose someone.', body, true); // REACH: the phone's contacts
    } else if (tab === 'write') {
      const people = Object.values(G.people).filter(p => p !== me && (G.social.rel(me.id, p.id).met || G.social.rel(p.id, me.id).met));
      const R = p => G.social.rel(p.id, me.id), Rm = p => G.social.rel(me.id, p.id);
      const groups = [['Love', p => R(p).dating || R(p).r >= 40 || Rm(p).r >= 40], ['Close', p => R(p).f >= 40], ['Friends', p => R(p).f >= 10], ['Rivals', p => R(p).f <= -25], ['Everyone else', () => true]];
      pane.innerHTML = `<input class="search" id="note-search" type="search" placeholder="Search names" aria-label="Search names"><p class="sub">${N.canCall() ? 'There\'s a telephone here.' : 'To telephone someone, find a telephone indoors: any house, shop, the club, the diner.'}</p><div class="groups"></div>`;
      const gEl = pane.querySelector('.groups');
      const draw = q => { gEl.innerHTML = ''; const seen = new Set();
        for (const [name, test] of groups) { const ps = people.filter(p => !seen.has(p.id) && test(p) && (!q || p.name.toLowerCase().includes(q))).sort((a, b) => (b.core - a.core) || a.short.localeCompare(b.short)); if (!ps.length) continue; ps.forEach(p => seen.add(p.id));
          const sec = el('div', 'group', `<h4>${name}</h4>`); for (const p of ps) { const b = el('button', 'contact', `<span><b>${esc(p.name)}</b><small>${esc(relWord(p))}</small></span>`); b.type = 'button'; b.prepend(thumb(p, 18)); b.addEventListener('click', () => openContact(p)); sec.appendChild(b); } gEl.appendChild(sec); } };
      draw(''); const inp = pane.querySelector('input'); inp.addEventListener('keydown', e => e.stopPropagation()); inp.addEventListener('input', () => draw(inp.value.trim().toLowerCase()));
      panel('Journal', 'Write or call: choose someone. A note always arrives; a call needs a telephone.', body, true);
    } else if (tab === 'skills' && G.skillsPane) { G.skillsPane(pane); panel('Journal', `What ${G.me().short} is good at. Skills grow by doing.`, body, true); // SKILLS
    } else if (more.some(x => x.k === tab)) { const x = more.find(y => y.k === tab); x.draw(pane, arg); panel('Journal', x.sub || '', body, true); // DEEP: a tab of a feature's own
    } else if (tab === 'dream') { // what they want this year, and how far along they are
      const A = G.ambition(), done = A.steps.filter(s => s.done).length;
      pane.innerHTML = `<div class="dream"><h3>${esc(A.dream)}</h3>${A.why ? `<p class="sub">${esc(A.why)}</p>` : ''}<div class="bar"><u style="width:${Math.round(done / A.steps.length * 100)}%"></u></div><ol>${A.steps.map((s, i) => `<li class="${s.done ? 'done' : i === done ? 'next' : ''}"><span>${esc(s.text)}</span>${!s.done && i === done && s.hint ? `<small>${esc(s.hint)}</small>` : ''}</li>`).join('')}</ol></div>`;
      panel('Journal', `${G.me().short}'s summer: what ${G.me().sex === 'm' ? 'he' : 'she'} wants, step by step.`, body, true);
    } else { // the diary: today by the hour, the week ahead, invitations waiting
      const tags = G.world.lines.planTags || {}, dayOf = at => Math.floor(at / 1440), today = G.clock.dayIndex(), parties = G.world.events.parties || {}, specials = G.world.events.special || [];
      const plans = G.state.plans.filter(p => !p.done && (p.by === me.id || p.with === me.id)).sort((a, b) => a.at - b.at);
      const hh = h => `${((Math.floor(h) + 11) % 12) + 1}${h % 1 ? ':30' : ''}${h < 12 ? 'am' : 'pm'}`, wd = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
      const entriesFor = d => { const L = plans.filter(p => dayOf(p.at) === d).map(p => { const o = G.people[p.by === me.id ? p.with : p.by], dest = G.planDest(p); return { h: (p.at % 1440) / 60, t: `${capi(G.label(p.what))} with ${o?.short || ''}`, s: [dest?.place?.name || (dest?.scene ? G.scene(dest.scene)?.name : ''), tags[p.tag] || ''].filter(Boolean).join(' · '), plan: p, dest }; });
        const dow = wd[(d % 7 + 7) % 7], pp = G.places[parties[dow]]; if (pp) L.push({ h: 22, t: /party/i.test(pp.name) ? pp.name : `The party: ${pp.name}`, s: 'Everyone will be there', dest: { scene: pp.scene, place: pp } });
        const dos = ((d % (G.world.calendar?.seasonLength || 7)) + 1); for (const sp of specials) if (sp.dayOfSeason === dos && (!sp.season || sp.season === G.clock.seasonOn?.(d))) { const p2 = G.places[sp.place]; L.push({ h: sp.from || 19, t: sp.name, s: p2?.name || '', dest: p2 ? { scene: p2.scene, place: p2 } : null }); }
        return L.sort((a, b) => a.h - b.h); };
      const row = (e, d) => `<div class="row"><span><b>${esc(e.t)}</b><br><small>${esc(e.s)}</small></span><span style="display:flex;gap:8px;align-items:center"><small>${esc(hh(e.h))}</small>${d === today && e.dest?.scene ? `<button class="btn" data-go="${esc(e.dest.scene)}|${esc(e.dest.place?.id || '')}" type="button">Go</button>` : ''}</span></div>`;
      const waiting = N.visible().filter(n => n.invite?.state === 'open');
      let html = `<p style="margin:0 0 10px"><button class="btn primary" data-make type="button">Make a plan…</button></p>`;
      if (waiting.length) html += `<h3>Invitations waiting</h3><div class="list">${waiting.map((n, k) => `<div class="row"><span><b>${esc(G.people[n.from]?.short || '')}</b><br><small>${esc(n.invite.text || '')}${G.planKind?.(n.invite.what)?.price ? ` · ${esc(G.price(G.planKind(n.invite.what).price))}, ${esc(G.people[n.from]?.short || 'their')}'s treat` : ''}</small></span><span style="display:flex;gap:6px"><button class="btn primary" data-yes="${k}" type="button">Accept</button><button class="btn" data-no="${k}" type="button">Decline</button></span></div>`).join('')}</div>`;
      if (G.forecast) html += `<h3>The weather</h3><p class="sub" style="margin:0 0 6px">${esc(G.forecast())}</p><p class="sub" style="margin:0 0 10px"><small>Tomorrow: ${esc(G.forecast(today + 1))}</small></p>`; // WILD: the forecast
      const T = entriesFor(today); html += `<h3>Today, by the hour</h3>${T.length ? `<div class="list">${T.map(e => row(e, today)).join('')}</div>` : '<p class="sub">Nothing yet. A quiet day, or make one.</p>'}`;
      html += '<h3>The week ahead</h3>'; for (let d = today + 1; d <= today + 6; d++) { const L = entriesFor(d); html += `<div class="wk"><b>${['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][(d % 7 + 7) % 7]}</b>${L.length ? L.map(e => `<div><small>${esc(hh(e.h))}</small> ${esc(e.t)}${e.s ? ` <small>· ${esc(e.s)}</small>` : ''}</div>`).join('') : '<div><small>A quiet day.</small></div>'}</div>`; }
      pane.innerHTML = html; G.hooks?.emit('diary', pane); // HOOKS: your parties and Host a party… (SKILLS), shifts (VENUES), the fair (LOOPS)
      pane.querySelector('[data-make]').addEventListener('click', () => { closeLayer(); ui.makePlan(); });
      pane.querySelectorAll('[data-yes]').forEach(b => b.addEventListener('click', () => { if (G.ease) return G.ease.acceptInvite(waiting[+b.dataset.yes], () => openNotes('plans')); G.notes.answer(waiting[+b.dataset.yes], true); openNotes('plans'); })); // EASE: a gentle word first if it costs more than you have
      pane.querySelectorAll('[data-no]').forEach(b => b.addEventListener('click', () => { G.notes.answer(waiting[+b.dataset.no], false); openNotes('plans'); }));
      pane.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => { const [sc, pl] = b.dataset.go.split('|'); closeLayer(); G.goTo(sc, pl); }));
      panel('Journal', 'Your diary: your plans, the parties, and the week ahead.', body, true);
    }
  }
  function openNote(n) {
    n.read = true; ui.badge(); const p = sender(n) /* DEEP */, body = div('notes'), inv = n.invite;
    body.innerHTML = `<div class="card ${n.mood || ''}"><div class="from">${n.kind === 'invite' ? 'An invitation' : n.kind === 'text' ? 'A text' : n.phone ? 'A telephone message' : n.away ? 'A letter' /* DEEP */ : 'A note'} ·${esc(ago(n.at))}</div><p>${esc(n.text).replace(/\n/g, '<br>')}</p></div><div class="acts"></div>`;
    const acts = body.querySelector('.acts'), btn = (t, f, primary) => { const b = el('button', 'btn' + (primary ? ' primary' : ''), esc(t)); b.type = 'button'; b.addEventListener('click', f); acts.appendChild(b); };
    if (inv?.state === 'open') { btn('I\'ll be there', () => { if (G.ease) return G.ease.acceptInvite(n, () => openNotes()); G.notes.answer(n, true); openNotes(); }, true); // EASE: can you afford it?
      btn('Not this time', () => { G.notes.answer(n, false); openNotes(); }); { const k = G.planKind?.(inv.what); if (k?.price && !p.anon) acts.appendChild(el('span', 'sub', `About ${esc(G.price(k.price))}. ${esc(p.short)} asked you, and means to pay.`)); } }
    else if (inv) acts.appendChild(el('span', 'sub', inv.state === 'yes' ? 'You said yes. It\'s in your diary.' : 'You declined.'));
    const away = n.kin && G.kin ? G.kin.replyButtons(n, btn, () => openNotes()) : false; // DEEP: a letter from home, answered its own way (a letter from away has nobody to telephone)
    if (G.reach && !p.anon && !away && !p.away && G.reach.reachable(p)) { // REACH: answer it with what fits, or ring them
      const rs = G.reach.replies(n); if (rs.length) { acts.appendChild(el('span', 'sub', 'Answer:')); for (const r of rs) btn(r.t, () => { G.reach.reply(n, r.k); openNote(n); }, r === rs[0]); }
      else if (n.replied) acts.appendChild(el('span', 'sub', `You answered: ${esc((G.reach.data.reply?.labels?.[n.replied] || n.replied).replace(/\{\w+\}/g, p.short).toLowerCase())}.`));
      btn(`Call ${p.short}`, () => { closeLayer(); G.reach.call(p); }); btn(`Text ${p.short}`, () => { closeLayer(); G.reach.textMenu(p); }); }
    else if (!p.anon && !away && !p.away) { btn('Write back', () => openContact(p)); if (G.notes.canCall()) btn(`Call ${p.short}`, () => { closeLayer(); G.notes.call(p); }); }
    btn('All notes', () => openNotes());
    panel(p.anon ? 'Unsigned' : `From ${p.name}`, p.anon ? 'No name. No one saw who left it.' : '', body);
  }
  function openContact(p) {
    const N = G.notes, body = div('notes'), head = el('div', 'person', `<span><b>${esc(p.name)}</b><small>${esc(p.def.title || p.def.role || '')} · ${esc(relWord(p))}</small></span>`); head.prepend(thumb(p, 34)); body.appendChild(head);
    const acts = div('kinds'); body.appendChild(acts);
    for (const k of N.kinds(p)) { const b = el('button', 'row', `<b>${esc(k.t)}</b>`); b.type = 'button'; acts.appendChild(b);
      b.addEventListener('click', () => {
        if (k.k === 'invite') return ui.planWith(p, { byNote: true });
        if (k.k === 'gossip') { const r = G.state.rumours.find(x => x.knows.includes(G.me().id) && !x.knows.includes(p.id) && !x.about.includes(p.id)); N.write(p, 'gossip', r); }
        else N.write(p, k.k);
        closeLayer(); }); }
    const call = el('button', 'btn' + (N.canCall() ? ' primary' : ''), N.canCall() ? `${G.reach ? 'Call' : 'Telephone'} ${esc(p.short)}` : 'Find a telephone indoors to call'); call.type = 'button'; call.disabled = !N.canCall();
    call.addEventListener('click', () => { closeLayer(); N.call(p); }); const wrap = div('acts'); wrap.appendChild(call); body.appendChild(wrap);
    if (G.reach) { const tx = el('button', 'btn', `Text ${esc(p.short)}`); tx.type = 'button'; tx.addEventListener('click', () => { closeLayer(); G.reach.textMenu(p); }); wrap.appendChild(tx); body.insertBefore(wrap, acts); acts.before(el('p', 'sub', 'Or write a note, carried by hand:')); } // REACH: the phone first, a note as well
    panel(`To ${p.short}`, G.reach ? 'Call, text, or write.' : 'What will you say?', body);
  }
  // a note arrives: a small toast and the badge; a telephone rings if you're at home
  ui.noteArrived = n => { const p = G.people[n.from] || G.kin?.sender?.(n); /* DEEP */ G.sound?.ui('note'); ui.toast(!p ? (n.kind === 'invite' ? 'An invitation' : 'A note, unsigned') : n.kind === 'invite' ? `An invitation from ${p.short}` : n.kind === 'text' ? `A text from ${p.short}` : `A note from ${p.short}`, n.kind === 'text' ? `“${String(n.text).split('\n')[0].slice(0, 90)}”` : 'In your journal (N).', { pri: 2 }); /* REACH: a text says itself */ if (log[0]) log[0].note = n; ui.badge(); };
  // the camera leaning in: black bars top and bottom
  ui.letterbox = on => { let L = $('.letterbox'); if (!L) { L = document.createElement('div'); L.className = 'letterbox'; L.innerHTML = '<i></i><i></i>'; root.prepend(L); } /* under the HUD and every panel */ L.classList.toggle('on', !!on); };
  // the chip: notices you never saw, and notes not yet read
  ui.badge = () => { const nowMs = performance.now(), gt = G.clock?.time ?? 0;
    for (const x of log) if (!x.seen && !x.note && !tq.includes(x) && ((x.pri === 0 && nowMs - x.ms > 45000) || (x.pri === 1 && gt - x.at > 240))) { x.seen = true; x.faded = true; } // CALM SCREEN: routine news fades from the chip (it stays in Lately)
    const n = (G.notes?.unread() || 0) + log.filter(x => !x.seen && !x.note && !tq.includes(x)).length; // (those still waiting their turn will be shown)
    if (chip._n === n) return; chip._n = n; chip.hidden = !n; chip.textContent = `${n} new`; chip.title = 'Notes and news you haven\'t seen yet'; };
  // the list behind the chip: notes waiting to be read, then everything lately, newest first
  function openNotices() {
    const body = div('lately'), unread = (G.notes?.visible() || []).filter(n => !n.read);
    let html = '';
    if (unread.length) html += `<h3>Waiting for you</h3>${unread.map((n, k) => { const p = sender(n); /* DEEP */ return `<button class="row" type="button" data-n="${k}"><span><b>${esc(n.kind === 'invite' ? 'An invitation' : n.phone ? 'A telephone message' : 'A note')} · ${esc(p.short)}</b><br><small>${esc(n.text.split('\n')[0].slice(0, 80))}</small></span><small>${esc(ago(n.at))}</small></button>`; }).join('')}`;
    const L = log.filter(x => !x.note);
    html += `<h3>Notices</h3>${L.length ? L.map(x => `<div class="it${x.seen ? '' : ' new'}"><span><b>${esc(x.t)}</b>${x.times > 1 ? ` <small>×${x.times}</small>` : ''}${x.s ? `<i>${esc(x.s)}</i>` : ''}</span><small>${esc(ago(x.at))}</small></div>`).join('') : '<p class="sub">Nothing lately. A quiet day.</p>'}`;
    html += `<p style="margin:14px 0 0"><button class="btn" type="button" data-j>The journal</button></p>`;
    body.innerHTML = html; for (const x of log) x.seen = true;
    body.querySelectorAll('[data-n]').forEach(b => b.addEventListener('click', () => openNote(unread[+b.dataset.n])));
    body.querySelector('[data-j]').addEventListener('click', () => openNotes());
    panel('Lately', 'What came while you were busy, and what is waiting to be read.', body); ui.badge();
  }
  ui.ring = (who, kind, text, invite) => {
    G.sound?.ui('ring');
    ui.choose(G.reach ? 'Your phone rings' : 'The telephone rings', `It's ${who.short}.`, [
      { t: 'Pick up', f: () => { if (invite) { const note = G.notes.deliver(G.me().id, { from: who.id, kind: 'invite', text: `${text}\n— ${who.short}`, invite, phone: true, mood: kind }); note.read = true; ui.converse(who, 'smile', [text], [{ t: 'I\'ll be there', f: () => { ui.close(); if (G.ease) G.ease.acceptInvite(note); else G.notes.answer(note, true); } }, { t: 'Not this time', f: () => { G.notes.answer(note, false); ui.close(); } }]); }
        else { G.state.callWith = who.id; ui.converse(who, kind === 'cold' ? 'neutral' : 'smile', [text], G.social.menu(who)); } } },
      { t: 'Let it ring', f: () => G.notes.deliver(G.me().id, { from: who.id, kind: invite ? 'invite' : G.reach ? 'text' : 'note', phone: true, text: G.reach ? `${text}\n— ${who.short}` : `${who.short} telephoned. "${text}"`, invite, mood: kind }) },
    ]);
  };

  function openMenu() {
    const body = div('list');
    const items = [...(G.build && G.atHome() ? [['Redecorate', () => { ui.close(); G.build.open(); }]] : []), ...(G.hostMenuItem?.() || []), ['I\'m stuck', () => { ui.close(); G.unstick(); }], ['Saves', () => G.saves?.open()], ['Full screen', () => { ui.close(); ui.fullscreen(); }], ['Settings', openSettings], ['Cheats', openCheats], ['Debug', () => G.debug?.open()], ['How to play', openHelp], ['Save now', () => { G.saveNow(); ui.toast('Saved', '', { pri: 0 }); ui.close(); }], ['Start a new game', () => { ui.close(); ui.choose('Start again?', `Back to ${startWords(G.world)}. This replaces your saved game.`, [{ t: 'Start again', f: () => G.newGame() }, { t: 'Keep playing', f: () => {} }]); }]];
    for (const [t, f] of items) { const b = el('button', 'row', `<b>${t}</b><span>›</span>`); b.type = 'button'; b.addEventListener('click', f); body.appendChild(b); }
    panel('Menu', '', body);
  }
  function openSettings() {
    const s = G.state.settings, body = div('');
    body.innerHTML = `<h3>How long a day lasts</h3><div class="chips" data-s="day">${[20, 30, 45, 60, 90, 120].map(m => `<button class="chip${s.dayMinutes === m ? ' on' : ''}" data-v="${m}">${m} minutes</button>`).join('')}</div>
      <h3>Pace</h3><div class="chips" data-s="pace"><button class="chip${s.pace !== 'lively' ? ' on' : ''}" data-v="calm">Calm</button><button class="chip${s.pace === 'lively' ? ' on' : ''}" data-v="lively">Lively</button></div><p class="sub" style="margin:6px 0 0">Calm: one thing at a time, with long, slow gaps between knocks, calls and scenes in town. Lively: the town comes to you more often.</p>
      <h3>Blackouts</h3><div class="chips" data-s="blackouts"><button class="chip${s.blackouts === 'ask' ? ' on' : ''}" data-v="ask">Ask me when it happens</button><button class="chip${s.blackouts === 'off' ? ' on' : ''}" data-v="off">Never: I'll keep going</button></div>
      <h3>People</h3><p class="sub" style="margin:0 0 6px">A gold ring and a little diamond: one of the cast. A faint ring: someone you can talk to. No ring: a passer-by.</p><div class="chips" data-s="names">${[['off', 'No names'], ['near', 'Names near me'], ['always', 'Names always']].map(([v, l]) => `<button class="chip${(s.names || 'near') === v ? ' on' : ''}" data-v="${v}">${l}</button>`).join('')}</div><div class="chips" data-s="rings" style="margin-top:6px"><button class="chip${s.rings !== false ? ' on' : ''}" data-v="1">Rings on</button><button class="chip${s.rings === false ? ' on' : ''}" data-v="0">Rings off</button></div>
      ${G.chill ? `<h3>Conversations</h3><div class="chips" data-s="talk"><button class="chip${(s.talk || 'shown') === 'shown' ? ' on' : ''}" data-v="shown">Shown: what happens, a few words now and then</button><button class="chip${s.talk === 'spoken' ? ' on' : ''}" data-v="spoken">Spoken: every word</button></div>` : ''}
      <h3>Rooms</h3><div class="chips" data-s="focus"><button class="chip${!s.roomFocus ? ' on' : ''}" data-v="0">Show the whole house</button><button class="chip${s.roomFocus ? ' on' : ''}" data-v="1">Darken the other rooms</button></div>
      <h3>Moving</h3><div class="chips" data-s="run"><button class="chip${!s.alwaysRun ? ' on' : ''}" data-v="0">Walk (hold Shift to run)</button><button class="chip${s.alwaysRun ? ' on' : ''}" data-v="1">Run (hold Shift to walk)</button></div>
      <h3>Screen</h3><div class="chips"><button class="chip" data-fs type="button">Full screen</button></div>
      <p class="sub" style="margin:10px 0 4px">Graphics${G.view?.quality ? ` <small>(now: ${['full detail', 'lighter effects', 'lighter effects, a little softer', 'smoothest'][G.view.quality.level]})</small>` : ''}</p><div class="chips" data-s="quality">${[['auto', 'Auto: smooth first'], ['best', 'Best looking'], ['smooth', 'Smoothest']].map(([v, t]) => `<button class="chip${(s.quality || 'auto') === v ? ' on' : ''}" data-v="${v}" type="button">${t}</button>`).join('')}</div>
      <h3>Look</h3><div class="chips" data-s="bloom"><button class="chip${s.bloom !== false ? ' on' : ''}" data-v="1">Hazy and glowing</button><button class="chip${s.bloom === false ? ' on' : ''}" data-v="0">Plain (faster)</button></div>
      ${soundChips(s.sound || { music: .7, ambience: .8, muted: false })}`;
    body.addEventListener('click', e => { if (e.target.closest('[data-fs]')) { ui.fullscreen(); return; } const c = e.target.closest('[data-v]'); if (!c) return; const k = c.parentElement.dataset.s; if (k === 'day') s.dayMinutes = +c.dataset.v; if (k === 'blackouts') s.blackouts = c.dataset.v; if (k === 'pace') s.pace = c.dataset.v; if (k === 'bloom') s.bloom = c.dataset.v === '1'; if (k === 'focus') s.roomFocus = c.dataset.v === '1'; if (k === 'names') s.names = c.dataset.v; if (k === 'talk') s.talk = c.dataset.v; /* CHILL */ if (k === 'rings') s.rings = c.dataset.v === '1'; if (k === 'run') s.alwaysRun = c.dataset.v === '1'; if (k === 'quality') s.quality = c.dataset.v; c.parentElement.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === c)); G.saveNow(); });
    body.addEventListener('click', e => { const c = e.target.closest('[data-v]'), k = c?.parentElement.dataset.s; if (!k || !k.startsWith('snd-')) return; const so = s.sound ||= { music: .7, ambience: .8, muted: false };
      if (k === 'snd-on') so.muted = c.dataset.v === '0'; else so[k.slice(4)] = +c.dataset.v; G.sound?.setLevels(so); G.sound?.mute(so.muted); G.saveNow(); });
    G.glam?.settings?.(body); // ==== GLAM ==== Clothes: dress for where I'm going
    panel('Settings', '', body);
  }
  // sound: on or off, and how loud the music and the world around you are
  function soundChips(so) {
    const row = (k, opts, cur) => `<div class="chips" data-s="snd-${k}">${opts.map(([v, l]) => `<button class="chip${Math.abs(cur - v) < .01 ? ' on' : ''}" data-v="${v}">${l}</button>`).join('')}</div>`;
    const near = (v, vs) => vs.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a));
    return `<h3>Sound</h3>${row('on', [[1, 'Sound on'], [0, 'Silence']], so.muted ? 0 : 1)}
      <h3>Music</h3>${row('music', [[0, 'None'], [.35, 'Soft'], [.7, 'As it should be'], [1, 'Full']], near(so.music ?? .7, [0, .35, .7, 1]))}
      <h3>The world around you</h3>${row('ambience', [[0, 'None'], [.4, 'Soft'], [.8, 'As it should be'], [1, 'Full']], near(so.ambience ?? .8, [0, .4, .8, 1]))}`;
  }
  function openCheats(tab) { G.cheats?.open(tab); } // CHEATS: the panel lives in engine/ui/cheats.js
  function openHelp() {
    const body = div(''); body.innerHTML = `<p><span class="kbd">←↑↓→</span> or <span class="kbd">WASD</span> walk, <span class="kbd">Shift</span> run. Or tap where you want to go.</p>
      <p><span class="kbd">E</span> or <span class="kbd">Space</span> talk or use what's in front of you. Tap a person or a thing to walk over and use it; tap a seat to sit down. Right-click anything, or hold a finger on it, for everything it offers. Rest the mouse on someone to see who they are. Tap the clock to let time pass.</p>
      <p><span class="kbd">M</span> map · <span class="kbd">K</span> people (or <span class="kbd">C</span>) · <span class="kbd">I</span> things: your bag and pastimes (or <span class="kbd">O</span>) · <span class="kbd">N</span> journal: notes, diary, skills · <span class="kbd">L</span> your phone: call or text · <span class="kbd">T</span> let time pass · <span class="kbd">H</span> go home · <span class="kbd">P</span> pause · <span class="kbd">F</span> full screen · <span class="kbd">U</span> unstuck · drag to look around (two fingers on a phone, where one finger steers; <span class="kbd">R</span> back to you) · <span class="kbd">?</span> help · <span class="kbd">Esc</span> back · <span class="kbd">\`</span> cheats · <span class="kbd">Shift</span>+<span class="kbd">\`</span> debug</p>
      <p>Every home is open. Try someone's closet, sit at their vanity, put on a record, lie on the bed. Things in a room sometimes catch the light: look closer. Nothing is written down for you; you remember, the way a reader does.</p>
      <p>Four places hold everything: <b>People</b> (everyone you know, the web between them, and Play as… to step into someone else's life), <b>Things</b> (your bag and your pastimes), the <b>Journal</b> (notes, your diary, your ambition and skills) and the <b>Map</b>, and your <b>Phone</b> to call or text anyone you know (they can come right away). News you missed waits in the little chip under the buttons. The small <b>Now</b> card under your needs says what's worth doing next, with a Go.</p>
      <p>People keep their own days. Notes and invitations find you wherever you are; to telephone someone, find a telephone indoors. Plans go in your diary. Drink and the night gets looser; the morning after, it's quieter.</p>`;
    panel('How to play', '', body);
  }

  // ---- closet and vanity: the dressing room and the vanity live in engine/ui/glam.js (GLAM) ----
  ui.closet = (owner, onWear) => G.glam.closet(owner, onWear); // ==== GLAM ====
  ui.vanity = onDone => G.glam.vanity(onDone); // ==== GLAM ====
  // ---- a plan: what, where, when ----
  // ---- plans, step by step in the box: what, (with whom), when ----
  const capi = t => t.charAt(0).toUpperCase() + t.slice(1);
  ui.planWith = (npc, opts = {}) => planWhat(npc, opts.byNote); // in person, or by note
  ui.makePlan = () => planWhat(null, true);                       // from the diary: you choose who, and a note goes
  let planTreat = false; // EASE: you asked them to treat you
  function planWhat(npc, byNote) {
    const me = G.me(), kinds = G.planKinds(); planTreat = false;
    box({ who: 'Make a plan', color: 'var(--gold)', text: npc ? `What would you like to do with ${npc.short}?` : 'What would you like to arrange?',
      choices: [...kinds.map(k => ({ t: capi(k.n) + (k.price ? ` · ${G.price(k.price)}` : ''), f: () => { const go = treat => { planTreat = treat; return npc ? planWhen(npc, k, byNote) : planWho(k); }; return G.ease ? G.ease.afford(k, npc, go, () => planWhat(npc, byNote)) : go(false); } })), /* EASE: a gentle word if you can't afford it */ { t: 'Never mind', f: () => npc && !byNote ? G.social.talk(npc) : ui.close() }] });
  }
  function planWho(kind) {
    const me = G.me(), R = p => G.social.rel(p.id, me.id);
    const people = Object.values(G.people).filter(p => p !== me && (R(p).met || G.social.rel(me.id, p.id).met)).sort((a, b) => (R(b).f + R(b).r) - (R(a).f + R(a).r)).slice(0, 16);
    box({ who: 'Make a plan', color: 'var(--gold)', text: `${capi(kind.n)}: with whom?`, choices: [...people.map(p => ({ t: `${p.name} · ${G.social.status(p.id, me.id)}`, f: () => planWhen(p, kind, true) })), { t: 'Back', f: () => planWhat(null, true) }] });
  }
  function planWhen(npc, kind, byNote) {
    const me = G.me(), tag = G.planTag(npc, me, kind), tags = G.world.lines.planTags || {};
    box({ who: 'Make a plan', color: 'var(--gold)', text: `${capi(kind.n)} with ${npc.short}${tags[tag] ? ` (${tags[tag].toLowerCase()})` : ''}. When?`,
      choices: [...G.planTimes(kind).map(w => ({ t: w.label, f: () => { const place = G.planPlace(kind, me), n0 = G.state.plans.length; if (planTreat) setTimeout(() => { const pl = G.state.plans.at(-1); if (G.state.plans.length > n0 && pl?.with === npc.id) pl.treat = npc.id; }); // EASE: the plan remembers they're paying
        if (byNote) { ui.close(); G.notes.write(npc, 'invite', { res: G.social.propose(npc, kind.id, place, w.at, kind.act, { quiet: true }) }); }
        else G.social.propose(npc, kind.id, place, w.at, kind.act); } })), { t: 'Back', f: () => byNote && !G.peopleHere().includes(npc) ? planWho(kind) : planWhat(npc, byNote) }] });
  }
  ui.giftTo = npc => {
    const body = div('list'); const bag = G.bag();
    body.innerHTML = bag.map((it, k) => `<button class="row" type="button" data-k="${k}"><b>${esc(it.name)}</b><small>${esc(it.desc || '')}</small></button>`).join('');
    body.querySelectorAll('[data-k]').forEach(b => b.addEventListener('click', () => { const it = bag[+b.dataset.k]; G.takeFromBag(it); closeLayer(); G.social.giveGift(npc, it); }));
    panel(`A gift for ${npc.short}`, 'From your bag.', body);
  };
  ui.shop = (place, items) => {
    const me = G.me(), body = div('list');
    body.innerHTML = items.map((it, k) => `<button class="row" type="button" data-k="${k}"><span><b>${esc(it.name)}</b><br><small>${esc(it.desc || '')}</small></span><small>${G.price(it.price)}</small></button>`).join('');
    body.querySelectorAll('[data-k]').forEach(b => b.addEventListener('click', () => { const it = items[+b.dataset.k]; if (G.buy(it)) { closeLayer(); } }));
    panel(place.name, `You have ${G.money(me)}.`, body);
  };
  ui.look = (title, text, acts = []) => box({ who: title, color: 'var(--gold)', text, choices: [...acts.map(a => ({ t: a.t, f: () => { ui.close(); a.f(); } })), { t: acts.length ? 'Leave it' : 'Put it back', f: () => ui.close() }] }); // a closer look at a thing, and what you could do with it
  ui.title = (onStart) => {
    root.classList.add('prestart');
    const d = el('div', 'title', `<h1>${esc(G.world.title)}</h1><p>${esc(G.world.subtitle)}</p><button class="btn primary" data-s type="button">${G.hasSave ? 'Continue' : `Begin: ${esc(startWords(G.world))}`}</button>${G.hasSave ? '<button class="btn" data-n type="button">Start again</button>' : ''}<p style="font-size:16px;opacity:.8;margin-top:14px">Arrows or tap to walk · E to talk and use · M map · C cast</p>`);
    layer.appendChild(d); d.querySelector('[data-s]').focus(); d.querySelector('[data-s]').addEventListener('click', () => { closeLayer(); root.classList.remove('prestart'); onStart(false); }); d.querySelector('[data-n]')?.addEventListener('click', () => { closeLayer(); onStart(true); });
  };
  ui.openCast = openCast; ui.openPeople = openPeople; ui.openThings = openThings; ui.openJournal = openNotes; ui.openNotices = openNotices; ui.openMap = openMap; ui.openDiary = () => openNotes('plans'); ui.openNotes = openNotes; ui.openCheats = openCheats; ui.openHelp = openHelp;
  ui.openNote = openNote; // EASE: the Now card's Answer
  ui.openContact = openContact; // RELATIONS: the note-writing card, from the People panel
  ui.panel = (title, sub, body, wide) => panel(title, sub, body, wide); // ==== SHARED: panels for other UI files ====
  return ui;
}
const cap = s => (s ? s[0].toUpperCase() + s.slice(1) : s);
