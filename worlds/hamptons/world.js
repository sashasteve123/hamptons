// The Hamptons: the world pack. Everything the engine needs to run this game, as data.
import characters from './data/characters/index.js';
import background from './data/background.js';
import roles from './data/roles.js';
import relations from './data/relations.js';
import places from './data/places.js';
import map from './data/map.js';
import ambient from './data/ambient.js';
import drama from './data/drama.js';
import homes from './data/homes.js';
import lines from './data/lines.js';
import events from './data/events.js';
import shop from './data/shop.js';
import plans from './data/plans.js';
import where from './data/where.js';
import catalogue from './data/catalogue.js';
import { SHELVES, INGREDIENTS, MADE, RECIPES } from './data/recipes.js';
import palette from './art/palette.js';
import cast from './art/cast.json';
import sound from './data/sound.js';
import weather from './data/weather.js'; // WILD
import wildlife from './data/wildlife.js'; // WILD
import skills from './data/skills.js'; import hosting from './data/hosting.js'; // SKILLS
import menus, { memory as tableMemory } from './data/menus.js'; import jobs from './data/jobs.js'; import business from './data/business.js'; import { stores } from './data/shop.js'; import cover, { uniform } from './data/cover.js'; // VENUES
import cozy from './data/cozy.js'; // COZY
import town from './data/town.js'; // TOWN
import romance from './data/romance.js'; // ROMANCE
import glam from './data/glam.js'; // GLAM
import feel from './data/feel.js'; // FEEL
import hobbies from './data/hobbies.js'; // LOOPS
import nature from './data/nature.js'; // NATURE: living off the land, and the cabin at Cedar Pond
import lore from './data/lore.js'; // LORE: life stories, opinions of each other, memories, background lives (its objects are merged in data/homes.js)
import minds from './data/minds.js'; // MINDS
import outings from './data/outings.js'; import moods from './data/moods.js'; // LIVES: the cast's own plans with each other; moods you can read
import arcs from './data/arcs.js'; // ARCS: their own summers, choices that come back, the town's view of you
import nights from './data/nights.js'; import friends from './data/friends.js'; // NIGHTS: big summer nights, best friends
import bloom from './data/bloom.js'; // BLOOM: gardens through the week, mown lawns, laundry, the far sea, the town dressed for its nights
import games from './data/games.js'; // GAMES: things to actually play (tennis, croquet, dancing, cocktails, the helm, plating) and setting the table
import chill from './data/chill.js'; // CHILL: conversations shown, not spoken
import converse from './data/converse.js'; // TALK: a shorter talk menu, and conversations that branch
import tidy from './data/tidy.js'; // TIDY: rooms that get messy, and putting things away
import invite from './data/invite.js'; // INVITE: asking people to join you, here or where you're going
import reach from './data/reach.js'; // REACH: the phone in your pocket, and answering notes
import days from './data/days.js'; // DAYS: things to do by day, day trips, the daytime calendar
import kin from './data/kin.js'; import own from './data/own.js'; import undercurrent from './data/undercurrent.js'; // DEEP: families and the people back home, a private life when you play someone, the undercurrent

export default {
  id: 'hamptons',
  title: 'The Hamptons',
  subtitle: 'An East End summer that never ends',
  savePrefix: 'hamptons-v1',
  fonts: { display: "'Playfair Display', Georgia, serif", body: "'Cormorant Garamond', Georgia, serif" },
  palette, cast, peopleArt: 'art/people', weather, wildlife, // weather, wildlife: WILD
  // a new game: the Monday of the summer's big week, late in the afternoon (the light going gold), so the first summer has
  // every set piece in it (the Benefit tomorrow ... Labor Day on Sunday). Old saves keep their own clock.
  calendar: { seasonLength: 7, startSeason: 'summer', startDay: 1, startHour: 17.5, label: 'a Monday at the start of summer' },
  start: { who: 'alix' },
  money: { currency: '$', start: { rich: 25000, comfortable: 3000, modest: 400, broke: 60 } },
  // a role's day, varied per person: where else they might shop, play, lunch or drink at that hour
  routineVariety: {
    boutique: ['boutique', 'gallery', 'florist', 'pharmacy', 'main_street', 'atelier', 'bookshop', 'ice_cream'],
    linden_tennis: ['linden_tennis', 'linden_croquet', 'linden_club', 'dune_club_pool', 'beach', 'polo_field'],
    le_bleu: ['le_bleu', 'linden_club', 'cafe_lila', 'dune_club_pool', 'wharf'],
    dune_club_bar: ['dune_club_bar', 'le_bleu', 'linden_club', 'marina', 'dune_club_pool'],
    main_street: ['main_street', 'wharf', 'ice_cream', 'bookshop', 'boutique', 'marina'],
    beach: ['beach', 'beach', 'beach', 'beach_swim', 'le_bleu'],
    // not everyone goes to the same party: Saint is full every night, and Dot's catches the rest
    party: ['party', 'party', 'saint', 'saint', 'dots_diner', 'dune_club_bar'],
  },
  // a night out instead of a night in, now and then (background people)
  eveningOut: [['cinema', 'sit'], ['village_theatre', 'sit'], ['ondine', 'eat'], ['dots_diner', 'eat'], ['wharf', 'stroll'], ['ice_cream', 'sit'], ['dune_club_bar', 'drink'], ['linden_club', 'eat']],
  // staff on their day off: a lie-in, the town, the beach, an evening out
  dayOff: [[0, 'home', 'sleep'], [9.5, 'home', 'dress'], [11, 'main_street', 'stroll'], [13, 'cafe_lila', 'eat'], [14.5, 'beach', 'lounge'], [18, 'home', 'eat'], [20, 'party', 'drink'], [23.5, 'home', 'sleep']],
  sound, // music and ambience: where and when (data/sound.js)
  venues: { menus, stores, jobs, business, cover, uniform, memory: tableMemory }, // VENUES: restaurants, shops, jobs, a business of your own
  cozy, // COZY: lived-in homes, slow evenings, cozy acts, kinder needs (data/cozy.js)
  romance, // ROMANCE: dates, flirting, notes and flowers, the slow arc, jealousy (data/romance.js)
  glam, // GLAM: the dressing room, the vanity, Mireille's salon, dressing for where you're going (data/glam.js)
  town, // TOWN: the town's own stories, people who come to you, overheard talk, scenes at parties (data/town.js)
  skills, hosting, // SKILLS: skills that grow by doing, parties you throw (data/skills.js, data/hosting.js)
  // what someone you haven't met looks like they are, over their head ("a lifeguard")
  roleNames: { family_elder: 'a grande dame', family_parent: 'a summer resident', socialite: 'a socialite', investigator_parent: 'a worried parent', heir: 'an heir', shopkeeper: 'a shopkeeper', local: 'a local',
    farmer: 'a farmer', waitress: 'a waitress', housekeeper: 'a housekeeper', photographer: 'a photographer', older_man: 'a man about town', chef: 'a chef', staff_hotel: 'club staff', dj: 'a DJ', night_manager: 'the night manager',
    bartender: 'a bartender', surfer: 'a surfer', beachgoer: 'a beachgoer', artist: 'an artist', refugee: 'a newcomer', worker: 'a worker' },
  feel, // FEEL: the sea, a sailboat, a convertible with a radio, hurricane week (data/feel.js)
  lore, // LORE: what they tell you about their lives as you grow closer (data/lore.js, engine/sim/lore.js)
  hobbies, // LOOPS: the garden, shells and sea glass, fishing, the recipe box, the Summer Fair (data/hobbies.js)
  nature, // NATURE: foraging, the water, birds, the cabin's land, preserves, crafts, selling, the field book, the cabin (data/nature.js)
  bloom, // BLOOM (data/bloom.js, engine/render/bloom.js)
  nights, friends, // NIGHTS: the set pieces as events with a build-up and their own play; friendship stages and what friends do (data/nights.js, data/friends.js)
  minds, // MINDS: an inner voice that fits the moment, people who remember the evening and notice you, crowds (data/minds.js)
  outings, moods, // LIVES: the cast's own plans with each other (data/outings.js); moods that show, and kind words (data/moods.js)
  games, // GAMES: things to actually play, and the table and seating for a party at home (data/games.js)
  chill, // CHILL: social actions shown, the words left to you; a quote now and then (data/chill.js)
  converse, // TALK: the talk menu's few first and More…, their questions, your tone, what they remember (data/converse.js)
  tidy, // TIDY: how tidy everyone is, what they leave about, housekeepers, and what they say when you do their room (data/tidy.js)
  arcs, // ARCS: each of the cast's own summer, dilemmas that come back days later, a reputation in words (data/arcs.js)
  invite, // INVITE: who you can ask where, how they answer and come (data/invite.js)
  reach, // REACH: calling and texting (who picks up, and why not), answering notes, in their own voices (data/reach.js)
  days, // DAYS: surfing, riding, golf, kayaks, bikes, volleyball, picnics, the spa, the salon, brunch; day trips; the daytime calendar (data/days.js)
  kin, own, undercurrent, // DEEP: families (visits, dinners, letters, opinions), private lives (a diary, secrets, money, duties), the anniversary's quiet (data/kin.js, data/own.js, data/undercurrent.js)
  characters, background, roles, relations, places, map, ambient, drama, homes, lines, events, shop, plans, where, catalogue, cooking: { shelves: SHELVES, ingredients: INGREDIENTS, made: MADE, recipes: RECIPES },
};
