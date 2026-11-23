// Where people lay their towels on Main Beach: little camps every few yards along the sand, a busy row near the water
// and a looser row behind it (nobody sits up by the dunes), leaving Le Bleu's deck (x 40-60), The Shack (x 97-105), the
// lifeguard chairs and the cove at the east end their room. Shared by the map (to draw them) and places (to lie on them).
const out = [];
const rnd = i => Math.abs((Math.sin(i * 12.9898) * 43758.5453) % 1);
const guards = [22, 88, 136], skip = x => (x > 38 && x < 62) || (x > 96 && x < 106) || x > 154;
let x = 4, i = 0;
while (x < 156) {
  if (skip(x)) { x++; continue; }
  const r = rnd(i);
  if (!guards.some(g => Math.abs(g - x) < 3)) out.push({ x, y: 102 + (i % 3 === 1 ? 1 : 0), towel: i % 5, umbrella: r > .3, lounger: r > .72, cooler: r < .2, two: r > .5 });
  x += 5 + Math.floor(r * 5); i++;
}
// the row behind: fewer, further apart, more umbrellas (the families who come at ten and stay till six)
x = 7;
while (x < 154) {
  const r = rnd(i + 101);
  if (skip(x) || skip(x + 3)) { x++; continue; }
  if (!guards.some(g => Math.abs(g - x) < 3 || Math.abs(g - (x + 3)) < 2)) out.push({ x, y: 99 + (i % 2), towel: (i + 2) % 7 % 5, umbrella: r > .2, lounger: r > .65, cooler: r < .3, two: r > .45 });
  x += 9 + Math.floor(r * 8); i++;
}
export default out;
