import { createRequire } from 'module';
const { chromium } = createRequire('/home/user/three-cities/tools/play.mjs')('playwright');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; p.on('pageerror', e => errs.push('PAGE: ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE: ' + m.text()); });
await p.goto('http://127.0.0.1:8765/dist/hamptons/#debug'); await p.waitForTimeout(2000);
await p.locator('[data-s]').first().click(); await p.waitForTimeout(1200);
const ids = 'gd_pool_house gd_boathouse dune_penthouse gabriel_flat seawatch model_house calloway_cottage glass_house dev_cabana villa_sole ashby_carriage bookshop luke_room halloway_house dots_diner arden_house delphine_saltbox moreau_rental lin_rental dunn_farm montauk_house springs_house springs_cottage pharmacy florist gallery cinema anton_barn motel'.split(' ');
for (const id of ids) {
  const r = await p.evaluate(id => { const G = window.__game, sc = G.scene(id); const tub = sc.objects.find(o => o.t === 'tub'); const f = tub.f; G.place(G.me(), id, f.x, f.y + (f.d || 1)); return [f.x, f.y]; }, id);
  await p.waitForTimeout(350);
}
// let the world run a while so NPCs take baths
const n = await p.evaluate(() => { const G = window.__game; return Object.keys(G).length; });
await p.waitForTimeout(4000);
console.log(errs.length ? 'ERRORS:\n' + [...new Set(errs)].join('\n') : 'no errors, visited ' + ids.length);
await b.close();
