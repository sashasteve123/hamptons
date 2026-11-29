// Every enterable home and venue on the East End.
import core from './homes-core.js';
import town from './homes-town.js';
import shops from './homes-shops.js';
import houses from './homes-houses.js';
import glam from './homes-glam.js'; // GLAM: the hair salon
import cabin from './homes-cabin.js'; // NATURE: the cabin at Cedar Pond
import lore from './lore.js'; // LORE: the things in their homes that go with their stories
const homes = [...core, ...town, ...shops, ...houses, ...glam, ...cabin];
for (const h of homes) { const add = lore.objects?.[h.id]; if (add) { h.furniture = [...h.furniture, ...(add.furniture || [])]; h.decor = [...(h.decor || []), ...(add.decor || [])]; } }
export default homes;
