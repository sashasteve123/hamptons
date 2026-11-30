// COVER: who may stand in when nobody who is meant to be at a venue or shop is there (engine/sim/venues.js, COVER).
// Only people whose own life is working in town: never a summer resident, a socialite, a family of the big houses, an heir,
// a retiree or a guest. The shop's own people and the venue's own roles come first; then these. If nobody is free at an hour,
// give the place a night or a day person of its own in background.js rather than borrowing a resident.
export default {
  // by what the place is: someone who serves and pours for a restaurant, bar or counter; someone who keeps a shop for a shop
  menu: ['waitress', 'bartender', 'chef', 'staff_hotel', 'night_manager', 'refugee', 'surfer'],
  // the ones who run a place (or whose job is something else entirely) are never borrowed to stand a shift elsewhere
  never: ['dianev'],
  store: ['shopkeeper', 'staff_hotel', 'refugee', 'worker'],
};
// UNIFORM: what someone wears on shift at a venue when they own nothing for work this season (a surfer on the diner's night shift,
// a gap covered by a refugee who came with one bag): outfit ids from the kits in roles.js, the first that suits the season. A venue
// in menus.js may give its own (`uniform: { f, m }`); this is the rest: an apron over black, a white tee and dark trousers.
export const uniform = { f: ['ki_f_apron', 'ki_f_winter'], m: ['ki_m_apron', 'ki_m_winter'] };
