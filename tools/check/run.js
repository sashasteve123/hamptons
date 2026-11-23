// Data check for a world pack (bundled and run by tools/check-data.mjs). It asks the questions a
// careful reader would: does every routine lead somewhere real, does everyone have a bed, does every
// door open onto a room, does every home keep a spare bed, can everyone dress for a summer's day?
import world from '../../worlds/hamptons/world.js';

const errors = [], warns = [];
const err = m => errors.push(m), warn = m => warns.push(m);
const placeIds = new Set(world.places.map(p => p.id)), homes = Object.fromEntries(world.homes.map(h => [h.id, h]));
const special = new Set(['home', 'spare', 'party']);
const furnIds = h => new Set([...(h?.furniture || []).flatMap(f => [f.id, ...(f.alias || [])]), ...Object.keys(h?.spots || {})].filter(Boolean));
const people = [...world.characters.map(c => ({ ...c, core: true })), ...world.background];
const ids = new Set(people.map(p => p.id));

// routines lead to real places
const checkRoutine = (who, R) => { for (const k in R || {}) for (const [h, place, act] of R[k]) { if (!special.has(place) && !placeIds.has(place)) err(`${who}: routine ${k} ${h}h goes to unknown place "${place}"`); if (typeof h !== 'number' || h < 0 || h > 28) err(`${who}: routine ${k} has a strange hour ${h}`); if (!act) warn(`${who}: routine ${k} ${h}h has no act`); } };
for (const p of people) if (p.routine) checkRoutine(p.id, p.routine);
for (const [id, r] of Object.entries(world.roles.roles || {})) checkRoutine('role ' + id, r.routine);
for (const [from, alts] of Object.entries(world.routineVariety || {})) for (const a of alts) if (!special.has(a) && !placeIds.has(a)) err(`routineVariety ${from}: unknown place "${a}"`);

// everyone lives somewhere, with a bed
for (const p of people) {
  const h = p.home?.scene; if (!h) { warn(`${p.id}: no home`); continue; }
  if (!homes[h]) { err(`${p.id}: home scene "${h}" does not exist`); continue; }
  if (p.home.bed && !furnIds(homes[h]).has(p.home.bed)) err(`${p.id}: bed "${p.home.bed}" is not in ${h}`);
  if (!p.home.bed) warn(`${p.id}: no bed named in ${h}`);
}
// places point at real scenes and real furniture
for (const pl of world.places) {
  if (pl.scene !== world.map.id && !homes[pl.scene]) { err(`place ${pl.id}: scene "${pl.scene}" does not exist`); continue; }
  const f = furnIds(homes[pl.scene]);
  for (const s of pl.spots || []) if (typeof s === 'string' && pl.scene !== world.map.id && !f.has(s)) err(`place ${pl.id}: spot "${s}" is not furniture in ${pl.scene}`);
  if (!(pl.spots || []).length) err(`place ${pl.id}: no spots`);
}
// every door on the map opens into a home, every home has a way in
const lived = new Set(people.map(p => p.home?.scene));
const doorTo = new Set(world.map.buildings.flatMap(b => [b.home, ...(b.doors || []).map(d => d.to).filter(Boolean)]));
for (const b of world.map.buildings) if (!homes[b.home]) err(`building ${b.id}: home "${b.home}" does not exist`);
for (const h of world.homes) {
  const linked = world.homes.some(o => Object.values(o.links || {}).some(L => L.to === h.id));
  if (!doorTo.has(h.id) && !linked) warn(`home ${h.id}: no door on the map and no stairs lead to it`);
  if (lived.has(h.id) && !(h.furniture || []).some(f => f.spare) && !homes[h.spareIn]) warn(`home ${h.id}: no spare bed (every home should have one)`);
}
// relations name real people
for (const g of world.relations.groups || []) for (const m of g.members) if (!ids.has(m)) err(`relations group: unknown person "${m}"`);
for (const p of world.relations.pairs || []) for (const m of [p.a, p.b]) if (!ids.has(m)) err(`relations pair: unknown person "${m}"`);
// the core cast can dress for a summer day, a night out, bed and the beach
for (const c of world.characters) { const fors = new Set((c.wardrobe || []).flatMap(o => o.for || [])); for (const need of ['day', 'night', 'sleep']) if (!fors.has(need)) err(`${c.id}: nothing to wear for ${need}`); if (!fors.has('beach') && !fors.has('swim')) warn(`${c.id}: nothing for the beach`); }
// secrets are unique
const seen = new Map(); for (const h of world.homes) for (const f of h.furniture || []) if (f.secret) { const id = f.secret.id; if (seen.has(id)) err(`secret "${id}" appears in ${seen.get(id)} and ${h.id}`); seen.set(id, h.id); }

console.log(`${world.title}: ${people.length} people (${world.characters.length} core), ${world.homes.length} homes, ${world.places.length} places, ${seen.size} secrets`);
for (const w of warns) console.log('  warn  ' + w);
for (const e of errors) console.log('  ERROR ' + e);
console.log(errors.length ? `${errors.length} errors, ${warns.length} warnings` : `ok (${warns.length} warnings)`);
if (errors.length) process.exitCode = 1;
