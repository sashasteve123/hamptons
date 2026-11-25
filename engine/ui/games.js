// The paper side of things to play (GAMES): the frame (ui/play/frame.js) and the games in it (tennis, croquet, dance,
// cocktail, plate), the helm card while sailing (ui/play/helm.js), and setting the table (ui/play/table.js). The sim
// side (engine/sim/games.js) decides where they're offered and what they give; this only draws and listens.
import { el } from '../core/util.js';
import { makeFrame } from './play/frame.js';
import { tennis } from './play/tennis.js';
import { croquet } from './play/croquet.js';
import { dance } from './play/dance.js';
import { cocktail, lastRecipe } from './play/cocktail.js';
import { plate } from './play/plate.js';
import { makeHelm } from './play/helm.js';
import { makeTable } from './play/table.js';

export function makeGamesUI(G, ui, root) {
  const frame = makeFrame(G, ui, root), helm = makeHelm(G, root), table = makeTable(G, ui, root);
  const games = { tennis: tennis(G), croquet: croquet(G), dance: dance(G), cocktail: cocktail(G), plate: plate(G) };
  // an end card on its own (the helm, after a sail): a painted sea behind the words
  const seaCard = { id: 'card', W: 760, H: 420, portrait: [420, 520], title: '', draw(g, S) { const s = g.createLinearGradient(0, 0, 0, S.H); s.addColorStop(0, '#f6d8b0'); s.addColorStop(.42, '#f2c4a8'); s.addColorStop(.44, '#5a8aa8'); s.addColorStop(1, '#2e5a7a'); g.fillStyle = s; g.fillRect(0, 0, S.W, S.H);
    for (let k = 0; k < 40; k++) { g.fillStyle = 'rgba(255,240,220,.25)'; g.fillRect((k * 97) % S.W, S.H * .46 + (k * 37) % (S.H * .5), 18 + (k % 5) * 6, 1.4); } }, score: () => 0 };
  function card(title, c, reward) { frame.open({ ...seaCard, title }, { skipText: 'Close' }, () => ({ ...(reward() || {}), ...c })); frame.finish(false); }
  G.on('blocking', () => frame.isOpen() || table.isOpen(), { name: 'games' });
  G.on('back', () => { if (table.isOpen()) { table.close(); return true; } if (frame.isOpen()) { frame.close(); return true; } return false; }, { priority: 12, name: 'games' });
  return { open: frame.open, close: frame.close, frame, card, games, helm, table: ev => table.open(ev), lastRecipe, isOpen: () => frame.isOpen() || table.isOpen() };
}
