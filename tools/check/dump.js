import world from '../../worlds/hamptons/world.js';
const f = process.env.DUMP; if (f) { const fn = new Function('world', f); const r = fn(world); if (r !== undefined) console.log(typeof r === 'string' ? r : JSON.stringify(r, null, 1)); }
