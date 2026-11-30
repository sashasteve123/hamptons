import background from './background.js'; // the town's faces, by role
// Starting feelings between people. Nothing locked in. f = friendship -100..100, r = romance 0..100.
// Pairs apply both ways unless oneWay (a feels it toward b). See SCHEMA.md.
export default {
  // the life sim (engine/sim/lives.js): who never starts a romance on their own, which ties mean family or a
  // promise, how rare chemistry is (percent of pairs), how many changes a week at most, days before moving in
  lives: { noRomance: ['robert', 'elise', 'hunter'], kinTies: ['family', 'stepsisters', 'sisters', 'brother and sister'], spokenTies: ['married', 'engaged', 'the intended'], spark: 20, perWeek: 4, moveInAfter: 10 },
  // the East End is small: everyone in these lists has met everyone else in them (for years: the same parties, the same
  // beach, the same night five summers ago). Only fills in pairs nothing above has set; set once per list, old saves too.
  // the East End is small, and this crowd has shared it for years: the same parties, the same beach, the same night five
  // summers ago. Every pair in a list has met; with `years` they have known each other for years (People: "known for years",
  // "old friends"), and they are at least as warm as `f`. A pair written in `pairs` below keeps its own feelings (Coco and
  // Alix on the same castings, Luke and Celeste). `and`: the members with each of these. Applied once per id, old saves too.
  acquainted: [
    { id: 'cast', f: 8, members: ['alix', 'celeste', 'theo', 'jules', 'luke', 'isla', 'harper', 'coco', 'remy', 'charlie', 'dev', 'max', 'lola', 'grant', 'tatiana'] },
    { id: 'old_families', f: 5, members: ['alix', 'celeste', 'harper', 'theo', 'charlie', 'jules', 'margaret', 'caroline', 'bianca', 'peter', 'robert', 'elise', 'hunter', 'delphine', 'diana'] },
    // the two circles that orbited each other at the club (the bible: Sloane's four girls; Alix's Summer Set; the bachelors at every party)
    { id: 'crowd_years', f: 20, years: true, members: ['alix', 'celeste', 'theo', 'jules', 'luke', 'isla', 'harper', 'coco', 'remy', 'charlie', 'dev', 'max'] },
    { id: 'summer_set_years', f: 36, years: true, members: ['alix', 'celeste', 'theo', 'jules', 'luke'] },
    { id: 'four_girls_years', f: 42, years: true, members: ['isla', 'harper', 'coco', 'remy'] },
    { id: 'bachelors_years', f: 28, years: true, members: ['charlie', 'dev', 'max'] },
    // the old-money children who have summered side by side since they were small
    { id: 'grew_up_years', f: 30, years: true, members: ['alix', 'celeste', 'theo', 'jules', 'charlie'] },
    // Max: the doomed bad boy everyone loves anyway
    { id: 'max_years', f: 32, years: true, members: ['max'], and: ['alix', 'celeste', 'theo', 'jules', 'luke', 'isla', 'harper', 'coco', 'remy', 'charlie', 'dev', 'max', 'lola', 'grant', 'tatiana'] },
    // on the edges for a few summers: Lola (five years ago, before Grant), Grant (the year after), Tatiana (Margaret's favourite)
    { id: 'edges_years', f: 12, years: true, members: ['lola', 'grant', 'tatiana'], and: ['alix', 'celeste', 'theo', 'jules', 'luke', 'isla', 'harper', 'coco', 'remy', 'charlie', 'dev', 'max'] },
    { id: 'edges_each_years', f: 10, years: true, members: ['lola', 'grant', 'tatiana'] },
    { id: 'old_families_years', f: 14, years: true, members: ['alix', 'celeste', 'harper', 'theo', 'charlie', 'jules'], and: ['margaret', 'caroline', 'bianca', 'peter', 'robert', 'elise', 'hunter', 'delphine', 'diana'] },
    // the town's faces (the CEO: "alix and these people have been in the same circle for years"): the summer people of many years
    // and the people who keep the town (shops, the diner, the hotel, the bar, the farms, the beach) know each other by sight and
    // name; nobody greets Alix at Dot's as a newcomer. Newer arrivals (Lola, Grant, Tatiana, the new families) aren't in it.
    { id: 'town_faces_years', f: 3, years: true, members: ['alix', 'celeste', 'theo', 'jules', 'luke', 'isla', 'harper', 'coco', 'remy', 'charlie', 'dev', 'max', 'margaret', 'caroline', 'bianca', 'peter', 'robert', 'elise', 'hunter', 'delphine', 'diana'],
      and: background.filter(p => ['shopkeeper', 'local', 'farmer', 'waitress', 'housekeeper', 'chef', 'staff_hotel', 'night_manager', 'bartender', 'surfer'].includes(p.role)).map(p => p.id) },
  ],
  groups: [
    { members: ['isla', 'harper', 'coco', 'remy'], f: 40, tie: 'the four girls', note: 'bound by the barn fire and the sleepover; they cannot walk away from each other' },
    { members: ['alix', 'celeste', 'theo', 'jules', 'luke'], f: 20, tie: 'the Summer Set', note: 'the Summer Set: one table, one long habit' },
    { members: ['charlie', 'dev', 'max'], f: 5, tie: 'bachelors', note: 'bachelors, circling the same parties' },
    { members: ['bianca', 'caroline', 'margaret', 'simon', 'peter', 'tessa', 'lydia', 'harper', 'theo'], f: 15, tie: 'the Vanderhaltes', kin: true, note: 'Vanderhaltes: dinners, money and politeness' },
    { members: ['robert', 'elise', 'hunter'], f: 10, tie: 'family', kin: true, note: 'a house frozen in grief' },
    { members: ['walt', 'ellen', 'ada', 'luke', 'lacey'], f: 70, tie: 'the Dunns', kin: true, note: 'the Dunns: broke, loving, loud' },
    { members: ['raj', 'sunita', 'kamala', 'dev'], f: 65, tie: 'the Malhotras', kin: true, note: 'the Malhotras in a glass house' },
    { members: ['frank', 'grace', 'remy'], f: 55, tie: 'family', kin: true, note: 'a strict, loving, watchful household' },
    { members: ['hector', 'dmitri', 'marisol', 'dex', 'ruth', 'dot'], f: 35, tie: 'the Springs crowd', note: 'the Springs: the people who keep the parties running' },
    { members: ['delia', 'tomasz', 'kenji', 'alma'], f: 45, tie: 'the motel', note: 'the motel: refugees looking out for each other' },
  ],
  pairs: [
    // Summer Set
    { a: 'alix', b: 'celeste', tie: 'best friends since six', f: 55, r: 0, note: 'best friends since six; each other\'s biggest rival' },
    { a: 'celeste', b: 'theo', tie: 'the intended', f: 40, r: 55, note: 'the intended; she has the plan, he has the drift' },
    { a: 'theo', b: 'alix', f: 30, r: 45, oneWay: true, note: 'never quite got over one night' },
    { a: 'alix', b: 'theo', f: 40, r: 5, oneWay: true, note: 'old friend; one night she has never mentioned' },
    { a: 'jules', b: 'celeste', f: 50, r: 80, oneWay: true, note: 'would do anything for her; she lets him' },
    { a: 'celeste', b: 'jules', f: 25, r: 5, oneWay: true, note: 'useful, a little frightening, forever underestimated' },
    { a: 'luke', b: 'alix', f: 25, r: 65, oneWay: true, note: 'in love with her; wrote the poem' },
    { a: 'alix', b: 'luke', f: 35, r: 10, oneWay: true, note: 'likes him; has no idea how much' },
    { a: 'luke', b: 'celeste', f: -20, r: 0, note: 'she thinks he is a typo; he thinks she is a film' },
    { a: 'jules', b: 'luke', f: -15, r: 0, note: 'condescension with a smile on one side, contempt on the other' },
    { a: 'jules', b: 'theo', tie: 'old friends', f: 35, r: 0, note: 'old friends; one of them keeps the other\'s secrets' },
    { a: 'jules', b: 'alix', f: 30, r: 15, note: 'fond, wary, entertained' },
    // The four girls
    { a: 'isla', b: 'harper', f: 35, r: 0, note: 'the quiet one and the one who snoops' },
    { a: 'coco', b: 'remy', f: 50, r: 0, note: 'Coco is fierce for her; Remy is gentle back' },
    { a: 'harper', b: 'coco', f: 42, r: 0, note: 'allies in the way sisters are' },
    { a: 'harper', b: 'bianca', tie: 'sisters', f: -65, r: 0, note: 'the war of the lawn: pool house versus main house' },
    { a: 'harper', b: 'charlie', f: 15, r: 25, note: 'she kissed him; he has never known what to do with it' },
    { a: 'charlie', b: 'bianca', tie: 'engaged', with: 'engaged', f: 30, r: 45, note: 'engaged: the third fiance, a very good match' },
    { a: 'remy', b: 'saskia', f: 55, r: 70, note: 'the swimmer and the model; secret and sweet' },
    { a: 'coco', b: 'madison', tie: 'stepsisters', f: -60, r: 0, note: 'the perfect stepsister and her trophies' },
    { a: 'isla', b: 'simon', f: 50, r: 70, note: 'the secret affair; she keeps his letters in her ballet bag' },
    { a: 'isla', b: 'tatiana', tie: 'the same barre', f: -25, r: 0, note: 'rivals at the same barre; perfectly polite' },
    { a: 'tatiana', b: 'margaret', f: 60, r: 0, oneWay: true, note: 'Margaret\'s favourite; she goes when summoned' },
    { a: 'isla', b: 'henri', f: -30, r: 0, note: 'she caught him with his grad student and never told her mother' },
    { a: 'isla', b: 'annika', f: 55, r: 0, note: 'a daughter keeping a secret for her mother\'s sake' },
    { a: 'isla', b: 'milo', tie: 'family', f: 60, r: 0, note: 'her loud little brother; she adores him' },
    { a: 'tatiana', b: 'irina', tie: 'family', f: 70, r: 0, note: 'mother and daughter: love, drills, and a count of eight' },
    { a: 'remy', b: 'frank', tie: 'family', f: 50, r: 0, note: 'dutiful daughter; terrified of disappointing him' },
    { a: 'remy', b: 'grace', tie: 'family', f: 55, r: 0, note: 'hymns, curfew, and a mother who suspects' },
    { a: 'harper', b: 'theo', tie: 'brother and sister', f: 40, r: 0, note: 'Caroline\'s two youngest: she covers for him, he never asks her to' },
    { a: 'harper', b: 'caroline', f: 35, r: 0, note: 'craves her approval, never gets it out loud' },
    { a: 'harper', b: 'nick', f: 10, r: 0, note: 'she suspects he might be her father; neither says so' },
    // Sloane's family and the town's story
    { a: 'hunter', b: 'robert', f: -15, r: 0, note: 'the son who was meant to watch her' },
    { a: 'hunter', b: 'elise', f: 20, r: 0, note: 'he sits with her at dusk; neither speaks' },
    { a: 'margaret', b: 'dev', f: -70, r: 0, oneWay: true, note: 'calls his house "the aquarium"; Linden Hill turned him down twice' },
    { a: 'dev', b: 'margaret', f: -35, r: 0, oneWay: true, note: 'wants her approval and her defeat in the same breath' },
    { a: 'dev', b: 'charlie', f: 10, r: 0, note: 'Charlie would have voted him in' },
    { a: 'max', b: 'dev', f: 60, r: 0, note: 'crashing in his cabana; Dev never asks why' },
    { a: 'max', b: 'delacroix', f: -40, r: 0, note: 'thrown out by the man who owns the club and pays for the meetings' },
    { a: 'jules', b: 'margaret', f: -40, r: 0, note: 'thrown out of Linden Hill; she has not forgotten' },
    { a: 'celeste', b: 'diana', tie: 'family', f: 25, r: 0, note: 'moved out "for a week" after a fight; six weeks now' },
    { a: 'celeste', b: 'kowalski', tie: 'family', f: -55, r: 0, note: 'the stepfather nobody likes; he calls her "kiddo"' },
    { a: 'alix', b: 'richard', tie: 'family', f: 35, r: 0, note: 'her father; warm, absent, and a bar full of hunting prints' },
    { a: 'alix', b: 'delphine', tie: 'family', f: 45, r: 0, note: 'her mother; candles and silences' },
    { a: 'theo', b: 'peter', tie: 'family', f: 20, r: 0, note: 'uncle Peter\'s arrest is coming; Theo knows and smiles' },
    { a: 'theo', b: 'bianca', tie: 'family', f: 35, r: 0, note: 'older sister, kind and not meaning it' },
    { a: 'coco', b: 'saskia', tie: 'roommates', f: 25, r: 0, note: 'roommates; Coco hates her a little in a nice way' },
    { a: 'coco', b: 'alix', tie: 'the same castings', f: -10, r: 0, note: 'always on the same castings' },
    { a: 'luke', b: 'lacey', tie: 'family', f: 75, r: 0, note: 'sister who sews; brother who writes about people who wear what she copies' },
    { a: 'luke', b: 'walt', tie: 'family', f: 55, r: 0, note: 'poet father, poet son, tomatoes between them' },
    // Lola, Grant, the older men
    { a: 'grant', b: 'lola', with: 'dating', f: 25, r: 40, note: 'kept; she is trying to keep him wanting her' },
    { a: 'lola', b: 'grant', f: 20, r: 35, oneWay: true, note: 'depends on him; the suitcase waits under the bed' },
    { a: 'lola', b: 'max', f: 25, r: 15, note: 'two people who understand running' },
    { a: 'lola', b: 'julian', f: 20, r: 0, note: 'grew up on his films; he knows every line' },
    { a: 'noor', b: 'gabriel', f: 40, r: 55, oneWay: true, note: 'her vice: the wrong men; he cooks her midnight meals' },
    { a: 'noor', b: 'nick', f: 30, r: 35, oneWay: true, note: 'a heartbreaker with a boathouse loft' },
    { a: 'noor', b: 'julian', f: 20, r: 30, oneWay: true, note: 'another man with a story and a drawer of letters' },
    { a: 'gabriel', b: 'ruth', f: 45, r: 0, note: 'kitchen and night shift: the two who see everything' },
    { a: 'julian', b: 'max', f: 20, r: 0, note: 'two charming wrecks who recognise each other' },
    { a: 'nick', b: 'charlie', tie: 'family', f: 35, r: 0, note: 'uncle and nephew; one tries to loosen the other' },
    { a: 'nick', b: 'bianca', f: 15, r: 10, oneWay: true, note: 'a little too fond of his nephew\'s fiancee' },
    { a: 'anton', b: 'saskia', tie: 'photographer and model', f: 30, r: 25, note: 'photographer and favourite; the light does the rest' },
    { a: 'anton', b: 'coco', f: 20, r: 25, note: 'he can make or break her; she knows it' },
    { a: 'anton', b: 'alix', f: 35, r: 20, note: 'the only camera she lets look' },
    { a: 'marisol', b: 'margaret', tie: 'thirty years at Grand Dune', f: 40, r: 0, note: 'she has cleaned Grand Dune for thirty years; the one who keeps the keys' },
    { a: 'dex', b: 'max', f: 45, r: 0, note: 'the sacrament and the sin: Dex sells, Max plays' },
    { a: 'dex', b: 'mimi', with: 'dating', f: 30, r: 40, note: 'the DJ and the girl who dances alone' },
    { a: 'bianca', b: 'cordelia', f: 30, r: 0, note: 'a mentor in charm and undisclosed ages' },
    { a: 'simon', b: 'tessa', tie: 'married', f: 25, r: 20, note: 'married; a long, courteous silence' },
  ],
};
