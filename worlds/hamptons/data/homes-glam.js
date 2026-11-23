// GLAM: Mireille's, the hair salon at the corner of Main Street. Pink-and-cream, gilt mirrors, four chairs along the back
// wall, two backwash basins, a velvet banquette by the door and a counter of little bottles; Mireille lives in the back
// room, behind the shower room door. Tap one of the chairs (or Mireille) to sit down: engine/ui/glam.js opens the salon.
// The salon's chairs carry `salon: true` (the styling chairs) or `salon: 'wash'` (the basins); data/glam.js says the rest.
import { plan } from '../../../engine/world/plan.js';
import { F, Wd } from './homes-core.js';

const W = 14, H = 10, BX = 14, SX = 19;
const p = plan({ w: SX + 4, h: H,
  rooms: [
    { name: "Mireille's", x: 1, y: 2, w: W - 2, h: H - 3, wall: { paper: 'stripe', c: '#f8e8ea', c2: '#f2d4da' } },
    { name: 'The back room', owner: 'mireille', x: BX, y: 2, w: 4, h: H - 3, floor: 'pine', wall: { paper: 'floral', c: '#f6eee4', c2: '#e0a8b4' }, curtain: '#f8f2ea' },
    { name: 'The shower room', x: SX, y: 2, w: 3, h: 5, floor: 'tile', wall: { paper: 'tile', c: '#f4e8ea' } },
  ],
  doors: [[W - 1, 4], [SX - 1, 6]], windows: [[6, 1], [7, 1], [BX + 1, 1], [SX + 1, 1]], exits: { A: [[7, H - 1]] } });

const ROSE = '#e8b4bc', GILT = '#d8b04a', CREAM = '#fbf4ea';
const chair = (x, n, desc) => F('vanity', x, 2, 2, 1, { id: 'salon_chair_' + n, salon: true, mirror: 'gilt', wood: 'white', stoolC: '#c86a7c', skirt: '#fbeef0',
  things: [['brush', 'perfume', 'lipstick'], ['perfume', 'brush', 'earrings'], ['brush', 'lipstick', 'perfume'], ['perfume', 'brush', 'perfume']][n - 1],
  name: ['The first chair', 'The second chair', 'The window chair', 'The corner chair'][n - 1], desc });

export default [{
  id: 'salon', name: "Mireille's", floor: 'checker', cap: '#3a2e30', wall: { paper: 'stripe', c: '#f8e8ea', c2: '#f2d4da' }, curtain: '#fbf2f0', livedIn: false, ...p,
  furniture: [
    // four styling chairs along the back wall, each with its gilt mirror and its little army of bottles
    chair(1, 1, 'Mireille\'s own chair: the scissors laid out on a folded towel, the good brush, a bottle of something French with no label.'),
    chair(3, 2, 'A tufted pink stool, a hood dryer folded back like a sleeping bird, a jar of tortoiseshell pins.'),
    F('console', 6, 2, 2, 1, { things: ['flowers', 'invitations', 'flowers'], name: 'The appointments book', desc: 'Peonies in a silver bowl, and the book in Mireille\'s hand: who is coming, at what hour, and for which party. Half the summer is written here in pencil.',
      acts: [{ t: 'Read the week\'s appointments', say: ['Saturday is full from nine: a wedding party, two blow-dries "for the Linden Hill dance", and a name crossed out so hard the pencil went through.'] }] }),
    chair(9, 3, 'Under the window: the light here is honest, which Mireille says is the only kind worth paying for.'),
    // the backwash in the corner: two pink basins side by side
    F('basin', 11, 2, 1, 1, { id: 'salon_wash_1', salon: 'wash', things: ['brush'], name: 'The backwash basins', desc: 'Two pink porcelain basins, the water always just warm enough, and a towel rolled under your neck.' }),
    F('basin', 12, 2, 1, 1, { id: 'salon_wash_2', salon: 'wash', name: 'The backwash basins', desc: 'Lather that smells of almond and rosemary. Mireille talks the whole time and you hear none of it.' }),
    F('shelves', 12, 5, 1, 1, { goods: 'linens', name: 'Warm towels', desc: 'Rolled, in a cabinet that keeps them warm. The whole room smells of them.' }), F('plant', 12, 6, 1, 1, { kind: 'fern' }),
    // the left wall: towels and bottles, a palm, the coat stand
    F('shelves', 1, 4, 1, 1, { goods: 'linens', tall: true, name: 'Towels, folded', desc: 'Pink, cream and white, in that order, always.' }),
    F('shelves', 1, 5, 1, 1, { goods: 'paint', tall: true, name: 'The colours', desc: 'Little bottles of tint with French names: Miel, Châtaigne, Cuivre, Nuit. Mireille mixes them by eye, like a cook who has stopped measuring.' }),
    F('plant', 1, 6, 1, 1, { kind: 'palm' }),
    // a mirror on a stand for the back of your head, a dress form in a silk cape
    F('mirror_stand', 4, 5, 1, 1, { name: 'The hand mirror stand', desc: 'For the back of your head, which you will only ever see here.' }),
    F('rug', 3, 4, 7, 3, { pattern: 'persian', c: '#f2dadc', c2: '#c87a8a' }),
    F('chandelier', 6, 4, 2, 1),
    F('pendant', 2, 3, 1, 1, { c: GILT }), F('pendant', 10, 3, 1, 1, { c: GILT }),
    // by the door: the counter of little bottles, the velvet banquette, the magazines
    F('counter', 9, 7, 3, 1, { c: '#f4dce0', top: '#fbf4ea', things: ['perfume', 'lipstick', 'perfume', 'flowers', 'perfume'], name: 'The counter', desc: 'Lacquer the colour of a ballet slipper, a brass till, and a row of scents to try on your wrist on the way out.',
      acts: [{ t: 'Try a scent on your wrist', mood: 3, polish: 3, say: ['Tuberose and something green. Mireille says it is wasted on anyone under thirty. You are under thirty. You buy it anyway, in your head.'] }] }),
    F('sofa', 2, 7, 3, 1, { c: '#c86a7c', cushion: '#fbeef0', name: 'The banquette', desc: 'Rose velvet, a little bald at the arms from a thousand waiting elbows.' }),
    F('coffee_table', 5, 7, 1, 1, { things: ['book', 'coffee'], name: 'The magazines', desc: 'Vogue, Harper\'s Bazaar, the East End Star folded open at the party pages.',
      acts: [{ t: 'Leaf through Harper\'s Bazaar', mood: 2, say: ['Hemlines up, hair down, and a page of girls on a beach in Capri looking at nothing. You decide on a fringe and then, sensibly, against it.'] }] }),
    F('floor_lamp', 1, 8, 1, 1), F('plant', 12, 8, 1, 1, { kind: 'orchid' }), F('coat_stand', 6, 8, 1, 1, { coats: [ROSE, '#1d1a1c', CREAM] }),
    // Mireille's back room: a brass bed, a dressing table of her own, the photographs
    F('bed', BX + 2, 2, 2, 3, { id: 'mireille_bed', owner: 'mireille', frame: 'iron', wood: 'white', c: '#fbf2ec', c2: ROSE, pillow: '#ffffff', name: 'A brass bed', desc: 'Made with hospital corners and a rose silk throw folded at the foot.' }),
    F('nightstand', BX + 1, 2, 1, 1, { wood: 'white', things: ['photo', 'glass'] }),
    F('vanity', BX, 2, 1, 1, { mirror: 'gilt', wood: 'white', things: ['perfume', 'pearls'], name: 'Her own dressing table', desc: 'Photographs tucked round the mirror: a younger Mireille in Paris, a salon on the rue Cambon, a woman in a pillbox hat she won\'t name.' }),
    F('rug', BX, 5, 4, 2, { pattern: 'persian', c: '#e8c8cc', c2: '#8a4a5a' }),
    F('armchair', BX, 8, 1, 1, { c: ROSE, cushion: CREAM }),
    F('cot', BX + 2, 8, 2, 1, { id: 'salon_spare', spare: true, c: '#e8d0d4', name: 'A folding bed', desc: 'For a bride who has to be in the chair at six.' }),
    F('rail', BX + 1, 8, 1, 1, { clothes: ['#1d1a1c', '#fbf2ec', ROSE], shoes: false, name: 'A peg rail', desc: 'Two black work dresses, a silk blouse, and a smock with a hundred colours on it.' }),
    // the shower room
    F('toilet', SX, 2, 1, 1), F('basin', SX + 1, 2, 1, 1, { things: ['glass', 'brush'] }), F('towel', SX + 2, 2, 1, 1, { c: ROSE }),
    F('rug', SX, 3, 1, 3, { c: '#f2dadc', c2: '#c87a8a' }), F('plant', SX + 2, 3, 1, 1, { kind: 'orchid' }),
    F('tub', SX + 1, 5, 2, 2, { kind: 'shower', taps: 'brass', tile: '#f4e4e6', use: 'shower', name: 'The shower', desc: 'Pink tiles, a brass shower head, and every hair product in the world on the ledge.',
      acts: [{ t: 'Take a shower', time: 10, wet: true, fresh: 55, mood: 2, say: ['The water is perfect, of course. Mireille would not have it otherwise.'] }] }),
  ],
  decor: [
    Wd('neon', 3, 2, { w: 2, text: 'Coiffure', c: '#ff8aa8', name: 'A neon sign', desc: 'Pink script in the back wall\'s mirror, so from the chairs it reads backwards, which nobody minds.' }),
    Wd('painting', 9, 2, { w: 2, colors: ['#f2d4da', '#fbf2ec', '#e8b4bc'], pw: 12, ph: 9, frame: GILT, name: 'A fashion plate', desc: 'A girl in a 1957 Balenciaga, her hair in a perfect French twist. Mireille points at it when a client asks for "something classic".' }),
    Wd('sconce', 1, 2), Wd('sconce', 12, 2), Wd('sconce', BX + 3, 2),
    Wd('polaroids', BX + 2, 2, { name: 'Paris', desc: 'The rue Cambon in the rain, and a girl with a broom in a salon doorway. It is her.' }),
  ],
}];
