// Background characters of the Hamptons: families, older men, staff, townsfolk. See SCHEMA.md.
export default [
 {
  id: "margaret",
  name: "Margaret Vanderhalte",
  short: "Margaret",
  age: 74,
  role: "family_elder",
  title: "the matriarch who holds the trust",
  personality: ["snob", "early_riser", "homebody"],
  home: {
   scene: "grand_dune_up",
   bed: "margaret_bed"
  },
  look: {
   sex: "f",
   skin: "#f0d6c0",
   hair: "#e8e6e0",
   hairStyle: "high_bun",
   eyes: "#6a8fb0",
   build: "slight"
  },
  style: "elder",
  lines: [
   "The lawn is mine. Everyone else is a guest, however long they stay.",
   "Sloane's room stays as it is. Do not ask me why."
  ]
 },
 {
  id: "caroline",
  name: "Caroline Vanderhalte",
  short: "Caroline",
  age: 52,
  role: "family_parent",
  title: "the widowed daughter-in-law",
  personality: ["snob", "homebody"],
  home: {
   scene: "grand_dune_up",
   bed: "caroline_bed"
  },
  look: {
   sex: "f",
   skin: "#f0d6c0",
   hair: "#b09a70",
   hairStyle: "bob",
   eyes: "#5a8a6a",
   build: "tall"
  },
  style: "old_money",
  lines: [
   "I raised three children in this house. I'm still raising them.",
   "One doesn't talk about the dead at the table. One sets a place and says nothing."
  ]
 },
 {
  id: "bianca",
  name: "Bianca Vanderhalte",
  short: "Bianca",
  age: 27,
  role: "socialite",
  title: "the perfect older sister",
  personality: ["vain", "ambitious", "social_butterfly"],
  home: {
   scene: "grand_dune_up",
   bed: "bianca_bed"
  },
  look: {
   sex: "f",
   skin: "#f0d6c0",
   hair: "#d4b070",
   hairStyle: "blowout",
   eyes: "#5a8a6a",
   build: "tall"
  },
  style: "old_money",
  lines: [
   "Charlie and I are going to be very happy. I've written it down.",
   "Harper's watching again. She does it so badly. It's almost touching."
  ]
 },
 {
  id: "simon",
  name: "Simon Vanderhalte",
  short: "Simon",
  age: 36,
  role: "family_parent",
  title: "the art dealer with a wife",
  personality: ["artistic", "romantic", "workaholic"],
  home: {
   scene: "grand_dune_up",
   bed: "simon_bed"
  },
  look: {
   sex: "m",
   skin: "#f0d6c0",
   hair: "#6a4a30",
   hairStyle: "short_neat",
   eyes: "#6a8fb0",
   build: "lean"
  },
  style: "old_money",
  lines: [
   "A good painting hides more than it shows. I'd know.",
   "I keep a Picasso sketch I can't afford to insure. And a drawer I can't afford to open."
  ]
 },
 {
  id: "tessa",
  name: "Tessa Vanderhalte",
  short: "Tessa",
  age: 34,
  role: "socialite",
  title: "Simon's wife, who always smiles",
  personality: ["gossip", "kind"],
  home: {
   scene: "grand_dune_up",
   bed: "tessa_bed"
  },
  look: {
   sex: "f",
   skin: "#f0d6c0",
   hair: "#a8502e",
   hairStyle: "low_bun",
   eyes: "#5a8a6a",
   build: "slight"
  },
  style: "old_money",
  lines: [
   "Simon works so late. Galleries are very demanding.",
   "I notice more than people think. I simply choose which things to say."
  ]
 },
 {
  id: "peter",
  name: "Peter Vanderhalte",
  short: "Peter",
  age: 40,
  role: "family_parent",
  title: "the brother who wants Grand Dune sold",
  personality: ["ambitious", "hothead"],
  home: {
   scene: "grand_dune_up",
   bed: "peter_bed"
  },
  look: {
   sex: "m",
   skin: "#dcb48e",
   hair: "#6a4a30",
   hairStyle: "short_neat",
   eyes: "#6a8fb0",
   build: "broad"
  },
  style: "old_money",
  lines: [
   "Margaret's roses cost more than a yacht. Sell the lot, I say.",
   "Don't ask about the family office. It's all in order. Perfectly in order."
  ]
 },
 {
  id: "lydia",
  name: "Lydia Vanderhalte",
  short: "Lydia",
  age: 39,
  role: "socialite",
  title: "Peter's wife and a very good golfer",
  personality: ["sporty", "social_butterfly"],
  home: {
   scene: "grand_dune_up",
   bed: "lydia_bed"
  },
  look: {
   sex: "f",
   skin: "#f0d6c0",
   hair: "#d4b070",
   hairStyle: "ponytail",
   eyes: "#8a6a3a",
   build: "athletic"
  },
  style: "old_money",
  lines: [
   "Peter says the accounts are fine. I smile and don't check.",
   "My handicap is lovely. Nothing else is."
  ]
 },
 {
  id: "robert",
  name: "Robert Vanderhalte",
  short: "Robert",
  age: 52,
  role: "investigator_parent",
  title: "Sloane's father, still paying the investigator",
  personality: ["workaholic", "homebody", "loner"],
  home: {
   scene: "seawatch",
   bed: "robert_bed"
  },
  look: {
   sex: "m",
   skin: "#f0d6c0",
   hair: "#a8a6a4",
   hairStyle: "short_neat",
   eyes: "#8a9aa4",
   build: "tall"
  },
  style: "elder",
  lines: [
   "The investigator sends a report on the first of every month. It's always a very good report. It says nothing.",
   "Come in. I never have anyone in anymore."
  ]
 },
 {
  id: "elise",
  name: "Elise Vanderhalte",
  short: "Elise",
  age: 49,
  role: "investigator_parent",
  title: "Sloane's mother, who only goes out at dusk",
  personality: ["night_owl", "homebody", "loner"],
  home: {
   scene: "seawatch",
   bed: "elise_bed"
  },
  look: {
   sex: "f",
   skin: "#f5e6da",
   hair: "#d4b070",
   hairStyle: "low_bun",
   eyes: "#6a8fb0",
   build: "slight"
  },
  style: "elder",
  lines: [
   "I write to her every Sunday. I post nothing. The letters go in her room.",
   "I only go out when the light is going. It's kinder."
  ]
 },
 {
  id: "hunter",
  name: "Hunter Vanderhalte",
  short: "Hunter",
  age: 26,
  role: "heir",
  title: "Sloane's brother, golden, bitter, drinking",
  personality: ["night_owl", "loner", "hothead"],
  home: {
   scene: "seawatch",
   bed: "hunter_bed"
  },
  look: {
   sex: "m",
   skin: "#f0d6c0",
   hair: "#d4b070",
   hairStyle: "short_messy",
   eyes: "#6a8fb0",
   build: "broad"
  },
  style: "old_money",
  lines: [
   "I was supposed to be watching her. Everyone's reminded me. I'd like to be left alone with the pool.",
   "The leaves in the pool are mine. Don't clean them.",
   "Simon found her shoes on the sand that morning. Everybody asked him where. Nobody ever asked him how. I did, once. He got up and left the table."
  ]
 },
 {
  id: "richard",
  name: "Richard Hart",
  short: "Richard",
  age: 56,
  role: "family_parent",
  title: "Alix's father, in the family estate with a bar",
  personality: ["homebody", "foodie"],
  home: {
   scene: "hart_estate",
   bed: "richard_bed"
  },
  look: {
   sex: "m",
   skin: "#dcb48e",
   hair: "#cfcfcf",
   hairStyle: "silver_temples",
   eyes: "#6a8fb0",
   build: "broad"
  },
  style: "old_money",
  lines: [
   "Hunting prints and a well-stocked bar. A man needs very little.",
   "I don't speak to Delphine. We're perfectly civil. We simply don't speak."
  ]
 },
 {
  id: "delphine",
  name: "Delphine Hart",
  short: "Delphine",
  age: 52,
  role: "family_parent",
  title: "Alix's mother, in a rented saltbox full of candles",
  personality: ["homebody", "romantic"],
  home: {
   scene: "delphine_saltbox",
   bed: "delphine_bed"
  },
  look: {
   sex: "f",
   skin: "#f0d6c0",
   hair: "#d4b070",
   hairStyle: "blowout",
   eyes: "#6a8fb0",
   build: "tall"
  },
  style: "old_money",
  lines: [
   "Too many candles, I know. It's the only way I can see the house.",
   "Richard and I are perfectly well. We just live in different houses. On the same road."
  ]
 },
 {
  id: "diana",
  name: "Diana Arden",
  short: "Diana",
  age: 54,
  role: "family_parent",
  title: "Celeste's mother, running a media empire from the pool house",
  personality: ["workaholic", "ambitious", "snob"],
  home: {
   scene: "arden_house",
   bed: "diana_bed"
  },
  look: {
   sex: "f",
   skin: "#f0d6c0",
   hair: "#3a2418",
   hairStyle: "bob",
   eyes: "#4a3022",
   build: "petite"
  },
  style: "old_money",
  lines: [
   "I have three telephones. One for business, one for emergencies, one for my daughter. The third rings least.",
   "Celeste doesn't need advice. She has opinions, and a mother."
  ]
 },
 {
  id: "kowalski",
  name: "Buzz Kowalski",
  short: "Buzz",
  age: 58,
  role: "family_parent",
  title: "Diana's loud new-money fiance, nobody likes him",
  personality: ["social_butterfly", "foodie"],
  home: {
   scene: "arden_house",
   bed: "kowalski_bed"
  },
  look: {
   sex: "m",
   skin: "#dcb48e",
   hair: "#6a4a30",
   hairStyle: "short_neat",
   eyes: "#4a3022",
   build: "broad"
  },
  style: "new_money",
  lines: [
   "Folks, I just want everyone to feel at home!",
   "Celeste calls me Mr Kowalski. I'm gonna marry her mother. I'll take it."
  ]
 },
 {
  id: "henri",
  name: "Professor Henri Moreau",
  short: "Professor Moreau",
  age: 55,
  role: "family_parent",
  title: "Isla's professor father, with a locked drawer",
  personality: ["musical", "flirt", "bookworm"],
  home: {
   scene: "moreau_rental",
   bed: "henri_bed"
  },
  look: {
   sex: "m",
   skin: "#f0d6c0",
   hair: "#a8a6a4",
   hairStyle: "silver_temples",
   eyes: "#8a9aa4",
   build: "lean"
  },
  style: "old_money",
  lines: [
   "I have a piano and a locked drawer. One of them plays.",
   "Students adore me. My daughter has the sense to be less impressed."
  ]
 },
 {
  id: "annika",
  name: "Annika Moreau",
  short: "Annika",
  age: 50,
  role: "family_parent",
  title: "Isla's mother, who knows nothing",
  personality: ["kind", "homebody"],
  home: {
   scene: "moreau_rental",
   bed: "annika_bed"
  },
  look: {
   sex: "f",
   skin: "#f5e6da",
   hair: "#d4b070",
   hairStyle: "low_bun",
   eyes: "#6a8fb0",
   build: "slight"
  },
  style: "old_money",
  lines: [
   "My husband is a saint, I always say. Isla frowns when I say it.",
   "Isla's so thin. So talented. So far away."
  ]
 },
 {
  id: "milo",
  name: "Milo Moreau",
  short: "Milo",
  age: 19,
  role: "heir",
  title: "Isla's little brother, lacrosse and loud",
  personality: ["party_animal", "sporty", "flirt"],
  home: {
   scene: "moreau_rental",
   bed: "milo_bed"
  },
  look: {
   sex: "m",
   skin: "#f0d6c0",
   hair: "#17110e",
   hairStyle: "short_messy",
   eyes: "#6a8fb0",
   build: "athletic"
  },
  style: "old_money",
  lines: [
   "Lacrosse, girls, repeat! My sister's a swan. I'm the other thing. The loud one.",
   "Is there a party? There's always a party. Take me."
  ]
 },
 {
  id: "dlin",
  name: "David Lin",
  short: "Mr Lin",
  age: 52,
  role: "family_parent",
  title: "Coco's father, remarried",
  personality: ["workaholic", "homebody"],
  home: {
   scene: "lin_rental",
   bed: "dlin_bed"
  },
  look: {
   sex: "m",
   skin: "#dcb48e",
   hair: "#17110e",
   hairStyle: "short_neat",
   eyes: "#4a3022",
   build: "lean"
  },
  style: "new_money",
  lines: [
   "Coco's very busy. Her stepsister's very busy too. It's a busy household.",
   "I pay for everything. It's the only way I know how to be a father."
  ]
 },
 {
  id: "pamela",
  name: "Pamela Lin",
  short: "Pamela",
  age: 46,
  role: "socialite",
  title: "Coco's stepmother",
  personality: ["snob", "gossip"],
  home: {
   scene: "lin_rental",
   bed: "pamela_bed"
  },
  look: {
   sex: "f",
   skin: "#f0d6c0",
   hair: "#d4b070",
   hairStyle: "blowout",
   eyes: "#8a6a3a",
   build: "tall"
  },
  style: "new_money",
  lines: [
   "I do so adore Coco. She's a project.",
   "Madison has a trophy for everything. Coco has other qualities."
  ]
 },
 {
  id: "madison",
  name: "Madison Lin",
  short: "Madison",
  age: 21,
  role: "heir",
  title: "Coco's perfect stepsister",
  personality: ["sporty", "ambitious", "early_riser"],
  home: {
   scene: "lin_rental",
   bed: "madison_bed"
  },
  look: {
   sex: "f",
   skin: "#f0d6c0",
   hair: "#d4b070",
   hairStyle: "ponytail",
   eyes: "#6a8fb0",
   build: "athletic"
  },
  style: "new_money",
  lines: [
   "Coco says I'm perfect. It isn't a compliment, but I'll take it.",
   "I'm training for Nationals. I don't mind her at all. Isn't that annoying?"
  ]
 },
 {
  id: "frank",
  name: "Frank Calloway",
  short: "Mr Calloway",
  age: 55,
  role: "shopkeeper",
  title: "Remy's father, runs the hardware store",
  workAt: "hardware_store", // SENSE: where they work
  personality: ["workaholic", "devout", "early_riser"],
  routine: { // DUTIES: the hardware store, eight to six, every day of the season (every open place has someone at work in it for its whole day)
   weekday: [[0, "home", "sleep"], [7, "home", "dress"], [7.75, "hardware_store", "work"], [18.25, "home", "eat"], [21.5, "home", "sleep"]],
   weekend: [[0, "home", "sleep"], [7, "home", "dress"], [7.75, "hardware_store", "work"], [18, "home", "eat"], [21.5, "home", "sleep"]],
  },
  home: {
   scene: "calloway_cottage",
   bed: "frank_bed"
  },
  look: {
   sex: "m",
   skin: "#f0d6c0",
   hair: "#a8a6a4",
   hairStyle: "short_neat",
   eyes: "#6a8fb0",
   build: "broad"
  },
  style: "local",
  lines: [
   "Nails, paint, scripture. In that order.",
   "Remy's a good girl. We want her to stay one."
  ]
 },
 {
  id: "grace",
  name: "Grace Calloway",
  short: "Mrs Calloway",
  age: 53,
  role: "local",
  title: "Remy's mother, the hymn-piano",
  workAt: "hardware_store", // SENSE: where they work
  personality: ["devout", "musical", "homebody"],
  routine: { // DUTIES: the hardware store's till in the morning; supper at six with Remy helping, hymns on the piano (every open place has someone at work in it for its whole day)
   weekday: [[0, "home", "sleep"], [7, "home", "dress"], [8.5, "hardware_store", "work"], [12.5, "dots_diner", "eat"], [13.5, "hardware_store", "work"], [17.5, "home", "cook"], [19.5, "home", "eat"], [20.5, "home", "music"], [22, "home", "sleep"]],
   weekend: [[0, "home", "sleep"], [8, "home", "dress"], [9, "church", "sit"], [11, "main_street", "stroll"], [15, "wharf", "sit"], [17.5, "home", "cook"], [19.5, "home", "eat"], [22, "home", "sleep"]],
  },
  home: {
   scene: "calloway_cottage",
   bed: "grace_bed"
  },
  look: {
   sex: "f",
   skin: "#f0d6c0",
   hair: "#b09a70",
   hairStyle: "low_bun",
   eyes: "#6a8fb0",
   build: "petite"
  },
  style: "local",
  lines: [
   "Plastic on the good sofa, hymns on the piano. That's how you keep a home.",
   "I worry about Remy. She's wet all the time. Girls shouldn't be so wet."
  ]
 },
 {
  id: "irina",
  name: "Irina Belova",
  short: "Mrs Belova",
  age: 52,
  role: "local",
  title: "Tatiana's mother, a former Bolshoi dancer who drills her at dawn",
  workAt: "barn_studio", // SENSE: where they work
  personality: ["early_riser", "ambitious", "hothead"],
  routine: { // DUTIES: at the barre before Tatiana, counting; then the theatre's back row, watching
   weekday: [[0, "home", "sleep"], [6, "home", "dress"], [6.75, "barn_studio", "work"], [10.25, "village_theatre", "sit"], [13, "dots_diner", "eat"], [14, "home", "sit"], [17, "barn_studio", "work"], [19, "home", "eat"], [22, "home", "sleep"]],
   sat: [[0, "home", "sleep"], [6, "home", "dress"], [6.75, "barn_studio", "work"], [10, "village_theatre", "sit"], [13, "home", "eat"], [15, "wharf", "sit"], [19, "home", "eat"], [22, "home", "sleep"]],
   sun: [[0, "home", "sleep"], [7.5, "home", "dress"], [8, "church", "sit"], [10, "barn_studio", "work"], [12.5, "home", "eat"], [15, "wharf", "sit"], [19, "home", "eat"], [22, "home", "sleep"]],
  },
  home: {
   scene: "ballet_cottage",
   bed: "irina_bed"
  },
  look: {
   sex: "f",
   skin: "#f0d6c0",
   hair: "#e8e6e0",
   hairStyle: "high_bun",
   eyes: "#8a9aa4",
   build: "slight"
  },
  style: "artsy",
  lines: [
   "One, two, three. My daughter hears it in her sleep. So do I.",
   "I was a star once. Now she is the star. It is my life's work."
  ]
 },
 {
  id: "walt",
  name: "Walt Dunn",
  short: "Walt",
  age: 58,
  role: "farmer",
  title: "Luke's father, a former beat poet turned farmer",
  personality: ["outdoorsy", "bookworm", "kind"],
  home: {
   scene: "dunn_farm",
   bed: "walt_bed"
  },
  look: {
   sex: "m",
   skin: "#dcb48e",
   hair: "#a8a6a4",
   hairStyle: "tousled",
   eyes: "#4a3022",
   build: "lean"
  },
  style: "farm",
  lines: [
   "I read Ginsberg to the tomatoes. They're the best on the East End.",
   "The roof leaks. The poems don't. That's an even trade."
  ]
 },
 {
  id: "ellen",
  name: "Ellen Dunn",
  short: "Mrs Dunn",
  age: 55,
  role: "farmer",
  title: "Luke's mother",
  personality: ["kind", "workaholic", "early_riser"],
  routine: { // DUTIES: the farm stand, eight to seven (every open place has someone at work in it for its whole day)
   weekday: [[0, "home", "sleep"], [6, "home", "dress"], [7.75, "farm_stand", "work"], [19.25, "home", "eat"], [21.5, "home", "sleep"]],
   weekend: [[0, "home", "sleep"], [6, "home", "dress"], [7.75, "farm_stand", "work"], [19.25, "home", "eat"], [21.5, "home", "sleep"]],
  },
  home: {
   scene: "dunn_farm",
   bed: "ellen_bed"
  },
  look: {
   sex: "f",
   skin: "#dcb48e",
   hair: "#6a4a30",
   hairStyle: "low_bun",
   eyes: "#4a3022",
   build: "petite"
  },
  style: "farm",
  lines: [
   "Bills on the table, tomatoes on the sill. We manage.",
   "Luke thinks he's the only poet in the house. His father would laugh."
  ]
 },
 {
  id: "ada",
  name: "Ada Dunn",
  short: "Gran Dunn",
  age: 79,
  role: "farmer",
  title: "Luke's grandmother",
  // SENSE: the farm is her whole world: the yard, the stand, church on Sunday (not Margaret's lawn and the Linden Hill Club)
  routine: {
   weekday: [[0, "home", "sleep"], [5.5, "home", "dress"], [6.5, "dunn_farm", "sit"], [10, "farm_stand", "sit"], [12.5, "home", "eat"], [14, "home", "read"], [16.5, "dunn_farm", "sit"], [18.5, "home", "eat"], [20.5, "home", "sleep"]],
   weekend: [[0, "home", "sleep"], [6, "home", "dress"], [9, "church", "sit"], [11, "farm_stand", "sit"], [13, "home", "eat"], [15, "dunn_farm", "sit"], [18.5, "home", "eat"], [20.5, "home", "sleep"]]
  },
  personality: ["early_riser", "homebody", "hothead"],
  home: {
   scene: "dunn_farm",
   bed: "ada_bed"
  },
  look: {
   sex: "f",
   skin: "#f5e6da",
   hair: "#e8e6e0",
   hairStyle: "low_bun",
   eyes: "#6a8fb0",
   build: "slight"
  },
  style: "farm",
  lines: [
   "I've seen four hurricanes and three bankers. The hurricanes were politer.",
   "Sell the land? Over my body. Over my dead, buried, tomato-fed body."
  ]
 },
 {
  id: "lacey",
  name: "Lacey Dunn",
  short: "Lacey",
  age: 20,
  role: "waitress",
  title: "Luke's sister, who sews her own copies of the rich girls' dresses",
  personality: ["artistic", "workaholic", "romantic"],
  routine: { // DUTIES: Dot's at lunch, Ondine from half five (every open place has someone at work in it for its whole day)
   weekday: [[0, "home", "sleep"], [9, "home", "dress"], [10, "dots_diner", "work"], [16.25, "home", "sit"], [17.25, "ondine", "work"], [23.98, "home", "sleep"]],
   weekend: [[0, "home", "sleep"], [9, "home", "dress"], [10, "dots_diner", "work"], [16.25, "home", "dress"], [17.25, "ondine", "work"], [23.98, "home", "sleep"]],
  },
  home: {
   scene: "dunn_farm",
   bed: "lacey_bed"
  },
  look: {
   sex: "f",
   skin: "#dcb48e",
   hair: "#6a4a30",
   hairStyle: "braid",
   eyes: "#4a3022",
   build: "lean"
  },
  style: "local",
  lines: [
   "I copy their dresses from memory. Nobody can tell. Don't tell them.",
   "I wait tables at the Dune Club. I watch what they wear and I steal the line."
  ]
 },
 {
  id: "marisol",
  name: "Marisol Reyes",
  short: "Marisol",
  age: 50,
  role: "housekeeper",
  title: "housekeeper at Grand Dune and the model house",
  personality: ["gossip", "workaholic", "kind"],
  home: {
   scene: "springs_house",
   bed: "marisol_bed"
  },
  look: {
   sex: "f",
   skin: "#d1a97f",
   hair: "#17110e",
   hairStyle: "low_bun",
   eyes: "#4a3022",
   build: "petite"
  },
  style: "housekeeping",
  lines: [
   "I carry the gossip between houses. It's the only post that doesn't get lost.",
   "I cleaned a room once. I found something. I keep it. That's all I say."
  ]
 },
 {
  id: "noor",
  name: "Noor Hadid-Laurent",
  short: "Noor",
  age: 25,
  role: "socialite",
  title: "the jewellery heiress",
  personality: ["romantic", "vain", "night_owl"],
  routine: { // DUTIES: the family's jewellers in the Dune Club, ten to six, then the evening (every open place has someone at work in it for its whole day)
   weekday: [[0, "home", "sleep"], [9, "home", "dress"], [9.75, "jewellers", "work"], [18.25, "dune_club_bar", "drink"], [20, "ondine", "eat"], [22, "party", "dance"]],
   weekend: [[0, "home", "sleep"], [9, "home", "dress"], [9.75, "jewellers", "work"], [18.25, "dune_club_bar", "drink"], [20, "ondine", "eat"], [22, "party", "dance"]],
  },
  home: {
   scene: "dune_penthouse",
   bed: "noor_bed"
  },
  look: {
   sex: "f",
   skin: "#d1a97f",
   hair: "#17110e",
   hairStyle: "long_waves",
   eyes: "#4a3022",
   build: "slight"
  },
  style: "old_money",
  lines: [
   "Everyone wants the stones. Few ask the girl wearing them.",
   "A family house, a safe in the wall, a penthouse like a jewel box. I live inside a very pretty lock.",
   "Someone is stealing from us. I know who I want it not to be.",
   "I do have a weakness for the wrong men. I collect them, like a very sad charm bracelet."
  ],
  wardrobe: [
   {
    id: "noor_kaftan",
    name: "a gold-threaded silk kaftan and stacked cuffs",
    desc: "Ivory silk shot with gold thread, three gold cuffs stacked on one wrist, a silk scarf knotted in her dark hair.",
    for: [
     "day",
     "night"
    ],
    season: "summer",
    layers: [
     {
      k: "dress",
      cut: "kaftan",
      len: "long",
      c: "#efe3d2",
      sheen: 1
     },
     {
      k: "wrist",
      type: "cuffs",
      c: "#d9b25a"
     },
     {
      k: "head",
      type: "scarf",
      c: "#c9a85a"
     },
     {
      k: "shoes",
      type: "sandals",
      c: "#d9b25a"
     }
    ]
   },
   {
    id: "noor_white_linen",
    name: "white linen and the sapphire necklace",
    desc: "Crisp white linen shirt and trousers, a diamond tennis bracelet, and the sapphire from the boutique safe at her throat.",
    for: [
     "day",
     "work"
    ],
    season: "summer",
    layers: [
     {
      k: "top",
      type: "shirt",
      c: "#f7f3ec",
      open: 1
     },
     {
      k: "bottom",
      type: "trousers",
      c: "#f7f3ec"
     },
     {
      k: "neck",
      type: "sapphire"
     },
     {
      k: "wrist",
      type: "tennis_bracelet"
     },
     {
      k: "shoes",
      type: "sandals",
      c: "#e8dcc8"
     }
    ]
   },
   {
    id: "noor_swim",
    name: "a gold-trimmed maillot and a silk sarong",
    desc: "A midnight-blue maillot with a gold buckle, a silk sarong, her rings left in the dish.",
    for: [
     "swim",
     "beach"
    ],
    season: "summer",
    layers: [
     {
      k: "swimsuit",
      c: "#1f2a4a"
     },
     {
      k: "shoes",
      type: "sandals",
      c: "#d9b25a"
     },
     {
      k: "face",
      type: "sunglasses",
      c: "#2a2220"
     }
    ]
   },
   {
    id: "noor_evening",
    name: "an emerald silk gown, her family's stones",
    desc: "Emerald silk, a diamond collar from the Paris house, a scarf of gold chiffon, a very quiet smile.",
    for: [
     "night",
     "formal"
    ],
    season: "all",
    layers: [
     {
      k: "dress",
      cut: "gown",
      len: "long",
      c: "#1f6a56",
      sheen: 1
     },
     {
      k: "neck",
      type: "sapphire"
     },
     {
      k: "earrings",
      type: "diamond"
     },
     {
      k: "shoes",
      type: "heels",
      c: "#d9b25a"
     }
    ]
   },
   {
    id: "noor_winter_coat",
    name: "a cream cashmere coat and a gold scarf",
    desc: "A cream cashmere coat to the ankle, a gold silk scarf, gloves, the penthouse lit like a jewel box behind her.",
    for: [
     "day"
    ],
    season: "winter",
    layers: [
     {
      k: "top",
      type: "turtleneck",
      c: "#f2ebe0"
     },
     {
      k: "bottom",
      type: "cigarette",
      c: "#2c2a2e"
     },
     {
      k: "outer",
      type: "coat",
      c: "#e8dcc8",
      len: "long"
     },
     {
      k: "head",
      type: "scarf",
      c: "#c9a85a"
     },
     {
      k: "shoes",
      type: "boots",
      c: "#3a2a20"
     }
    ]
   },
   {
    id: "noor_sleep",
    name: "a silk wrap robe over nothing, rings on the nightstand",
    desc: "Ivory silk, a gold cord, rings in a jade tray, scarves draped over the lamps.",
    for: [
     "sleep"
    ],
    season: "all",
    layers: [
     {
      k: "outer",
      type: "robe",
      c: "#efe3d2",
      open: 1
     },
     {
      k: "dress",
      cut: "slip",
      len: "midi",
      c: "#e8d8b8"
     },
     {
      k: "shoes",
      type: "barefoot"
     }
    ]
   }
  ]
 },
 {
  id: "anton",
  name: "Anton Rhee",
  short: "Anton",
  age: 38,
  role: "photographer",
  title: "the photographer who makes and breaks girls",
  personality: ["artistic", "flirt", "night_owl"],
  routine: { // DUTIES: the living-room studio at the model house all day on weekdays (Alix, Coco, Saskia, the agency's girls), then the town
   weekday: [[0, "home", "sleep"], [8, "home", "dress"], [9, "model_studio", "shoot"], [16.75, "beach", "shoot"], [19, "main_street", "shoot"], [20, "party", "shoot"], [23.5, "home", "sleep"]],
   weekend: [[0, "home", "sleep"], [10, "home", "dress"], [11, "le_bleu", "shoot"], [16, "beach", "shoot"], [20, "party", "shoot"]],
  },
  home: {
   scene: "anton_barn",
   bed: "anton_bed"
  },
  look: {
   sex: "m",
   skin: "#f0d6c0",
   hair: "#cfcfcf",
   hairStyle: "tousled",
   eyes: "#8a9aa4",
   build: "tall"
  },
  style: "artsy",
  lines: [
   "I see people. Truly see them. It's very tiring, and very profitable.",
   "Come and sit. The light on your face is nearly right. Nearly."
  ]
 },
 {
  id: "julian",
  name: "Julian Cole",
  short: "Julian",
  age: 39,
  role: "older_man",
  title: "a washed-up movie star",
  looks: "a film star", // SENSE: everyone grew up on his films: a stranger knows what he is at a glance
  personality: ["night_owl", "flirt", "vain"],
  home: {
   scene: "montauk_house",
   bed: "julian_bed"
  },
  look: {
   sex: "m",
   skin: "#dcb48e",
   hair: "#a8a6a4",
   hairStyle: "silver_temples",
   eyes: "#6a8fb0",
   build: "tall"
  },
  style: "old_money",
  lines: [
   "You've seen my films? Then you've seen what I was. Come here and see what's left.",
   "I keep every fan letter in a locked drawer. They're the only thing that still loves me."
  ]
 },
 {
  id: "gabriel",
  name: "Gabriel Laurent",
  short: "Gabriel",
  age: 34,
  role: "chef",
  title: "the brooding Parisian chef",
  personality: ["foodie", "night_owl", "hothead"],
  home: {
   scene: "gabriel_flat",
   bed: "gabriel_bed"
  },
  look: {
   sex: "m",
   skin: "#d1a97f",
   hair: "#17110e",
   hairStyle: "tousled",
   eyes: "#4a3022",
   build: "lean"
  },
  style: "kitchen",
  lines: [
   "I cook for whoever walks into the kitchen after midnight. It's a cheaper therapy than the other kind.",
   "There is a photograph of my ex-wife. It's face down. It is staying that way."
  ]
 },
 {
  id: "nick",
  name: "Nick Ashby",
  short: "Nick",
  age: 37,
  role: "older_man",
  title: "Charlie's playboy uncle",
  personality: ["flirt", "sporty", "party_animal"],
  home: {
   scene: "ashby_estate",
   bed: "nick_bed"
  },
  look: {
   sex: "m",
   skin: "#dcb48e",
   hair: "#b09a70",
   hairStyle: "sun_streaked",
   eyes: "#6a8fb0",
   build: "athletic"
  },
  style: "old_money",
  lines: [
   "Twice divorced, once ruined, perfectly content. Sit. I'll tell you about it.",
   "I own Ondine, a speedboat and a drawer of earrings women left behind. All lovely. All sad."
  ]
 },
 {
  id: "winthrop",
  name: "Winthrop Ashby",
  short: "Mr Ashby",
  age: 58,
  role: "family_parent",
  title: "Charlie's father, banker",
  personality: ["snob", "workaholic"],
  home: {
   scene: "ashby_estate",
   bed: "winthrop_bed"
  },
  look: {
   sex: "m",
   skin: "#f0d6c0",
   hair: "#a8a6a4",
   hairStyle: "silver_temples",
   eyes: "#6a8fb0",
   build: "broad"
  },
  style: "old_money",
  lines: [
   "A bank is a family, with fewer arguments.",
   "My son will do well. He's very thoroughly raised."
  ]
 },
 {
  id: "eleanor",
  name: "Eleanor Ashby",
  short: "Mrs Ashby",
  age: 56,
  role: "family_parent",
  title: "Charlie's mother",
  personality: ["snob", "homebody", "gossip"],
  home: {
   scene: "ashby_estate",
   bed: "eleanor_bed"
  },
  look: {
   sex: "f",
   skin: "#f0d6c0",
   hair: "#b09a70",
   hairStyle: "bob",
   eyes: "#8a9aa4",
   build: "tall"
  },
  style: "old_money",
  lines: [
   "We've portraits up every stair. I curtsey to my own ancestors.",
   "Charlie and Bianca. Such a good match. The families agree on everything."
  ]
 },
 {
  id: "raj",
  name: "Raj Malhotra",
  short: "Mr Malhotra",
  age: 56,
  role: "family_parent",
  title: "Dev's father",
  personality: ["kind", "workaholic"],
  home: {
   scene: "glass_house",
   bed: "raj_bed"
  },
  look: {
   sex: "m",
   skin: "#d1a97f",
   hair: "#a8a6a4",
   hairStyle: "short_neat",
   eyes: "#4a3022",
   build: "lean"
  },
  style: "new_money",
  lines: [
   "My son bought a house with no walls. I miss my walls.",
   "I'm proud of him. I don't know how to say it. I say it in cars."
  ]
 },
 {
  id: "sunita",
  name: "Sunita Malhotra",
  short: "Mrs Malhotra",
  age: 54,
  role: "family_parent",
  title: "Dev's mother",
  personality: ["foodie", "kind", "homebody"],
  home: {
   scene: "glass_house",
   bed: "sunita_bed"
  },
  look: {
   sex: "f",
   skin: "#d1a97f",
   hair: "#17110e",
   hairStyle: "low_bun",
   eyes: "#4a3022",
   build: "petite"
  },
  style: "new_money",
  lines: [
   "I cook in his glass kitchen. It's very clean. It doesn't know what to do with lentils.",
   "The old families have never invited us to dinner. We bring the dinner."
  ]
 },
 {
  id: "kamala",
  name: "Kamala Malhotra",
  short: "Nani",
  age: 78,
  role: "family_elder",
  title: "Dev's grandmother",
  // SENSE: new money: never on Margaret's lawn, never at the Linden Hill Club (they turned Dev down twice)
  routine: {
   weekday: [[0, "home", "sleep"], [7, "home", "dress"], [8, "home", "sit"], [10, "home", "read"], [12.5, "home", "eat"], [15, "main_street", "stroll"], [17, "home", "sit"], [19, "home", "eat"], [21.5, "home", "sleep"]],
   weekend: [[0, "home", "sleep"], [8, "home", "dress"], [10.5, "cafe_lila", "eat"], [12.5, "home", "sit"], [16, "wharf", "sit"], [19, "home", "eat"], [21.5, "home", "sleep"]]
  },
  personality: ["early_riser", "foodie", "homebody"],
  home: {
   scene: "glass_house",
   bed: "kamala_bed"
  },
  look: {
   sex: "f",
   skin: "#d1a97f",
   hair: "#e8e6e0",
   hairStyle: "low_bun",
   eyes: "#4a3022",
   build: "slight"
  },
  style: "elder",
  lines: [
   "The shelf is mine. I have a pestle on it. They say it's art. It's lunch.",
   "Dev works too hard. He thinks I don't know why."
  ]
 },
 {
  id: "delacroix",
  name: "Philippe Delacroix",
  short: "Mr Delacroix",
  age: 60,
  role: "older_man",
  title: "Max's father, who owns the Dune Club and keeps a suite there",
  personality: ["workaholic", "snob", "hothead"],
  home: {
   scene: "dune_club",
   bed: "delacroix_bed"
  },
  look: {
   sex: "m",
   skin: "#dcb48e",
   hair: "#cfcfcf",
   hairStyle: "slick_back",
   eyes: "#4a3022",
   build: "lean"
  },
  style: "new_money",
  lines: [
   "The Dune Club has a suite for me, and a suite for my son. He stays in a cabana. We're both very comfortable.",
   "I pay for the recovery. I don't pay for the bad news. That one's free."
  ]
 },
 {
  id: "dianev",
  name: "Diane Voss",
  short: "Mrs Voss",
  age: 50,
  role: "staff_hotel",
  title: "the Dune Club manager",
  personality: ["workaholic", "early_riser"],
  home: {
   scene: "dune_club",
   bed: "dianev_bed"
  },
  look: {
   sex: "f",
   skin: "#f0d6c0",
   hair: "#b09a70",
   hairStyle: "low_bun",
   eyes: "#8a6a3a",
   build: "tall"
  },
  style: "hotel_staff",
  lines: [
   "The Dune Club runs on a very short list of rules. The first is: nobody tells me what happens upstairs.",
   "Suite 4B is not a suite. It's a weather system."
  ]
 },
 {
  id: "harold",
  name: "Harold Voss",
  short: "Mr Voss",
  age: 54,
  role: "local",
  title: "the manager's husband",
  personality: ["outdoorsy", "kind", "homebody"],
  routine: { // DUTIES: the steward at Linden Hill, nine to four (every open place has someone at work in it for its whole day)
   weekday: [[0, "home", "sleep"], [7.5, "home", "dress"], [8.5, "linden_club", "work"], [16.25, "wharf", "sit"], [18.5, "home", "eat"], [22, "home", "sleep"]],
   weekend: [[0, "home", "sleep"], [7.5, "home", "dress"], [8.5, "linden_club", "work"], [16.25, "wharf", "sit"], [18.5, "home", "eat"], [22, "home", "sleep"]],
  },
  home: {
   scene: "dune_club",
   bed: "harold_bed"
  },
  look: {
   sex: "m",
   skin: "#f0d6c0",
   hair: "#a8a6a4",
   hairStyle: "short_neat",
   eyes: "#6a8fb0",
   build: "broad"
  },
  style: "hotel_staff",
  lines: [
   "My wife runs the hotel. I run my wife's errands. It's a perfect division of labour.",
   "I tend the roses by the entrance. They're the only guests who never complain."
  ]
 },
 {
  id: "dex",
  name: "Dex Ruiz",
  short: "Dex",
  age: 30,
  role: "dj",
  title: "the DJ who never sleeps",
  personality: ["night_owl", "party_animal", "musical"],
  home: {
   scene: "springs_cottage",
   bed: "dex_bed"
  },
  look: {
   sex: "m",
   skin: "#dcb48e",
   hair: "#17110e",
   hairStyle: "tousled",
   eyes: "#4a3022",
   build: "lean"
  },
  style: "nightlife",
  lines: [
   "I don't sleep. I nap between songs. I sell the rest.",
   "Don't ask what's in the bag. Ask what's in the song."
  ]
 },
 {
  id: "ruth",
  name: "Ruth Okafor",
  short: "Ruth",
  age: 45,
  role: "night_manager",
  title: "the Dune Club night manager",
  personality: ["night_owl", "workaholic", "kind"],
  home: {
   scene: "dune_club",
   bed: "ruth_bed"
  },
  look: {
   sex: "f",
   skin: "#7a523a",
   hair: "#17110e",
   hairStyle: "pixie",
   eyes: "#4a3022",
   build: "tall"
  },
  style: "hotel_staff",
  lines: [
   "I see everyone at their worst. I know them at their best. The best one's rarer.",
   "The radio tells me who's hungry. The key tells me who's lost."
  ]
 },
 {
  id: "dot",
  name: "Dot Pruitt",
  short: "Dot",
  age: 62,
  role: "waitress",
  title: "owner of Dot's Diner",
  personality: ["workaholic", "kind"],
  routine: { // DUTIES: her own diner, from before six until eleven; Lacey covers lunch, Jonah the night (every open place has someone at work in it for its whole day)
   weekday: [[0, "home", "sleep"], [5, "home", "dress"], [5.75, "dots_diner", "work"], [13.5, "home", "sit"], [15, "dots_diner", "work"], [23, "home", "sleep"]],
   weekend: [[0, "home", "sleep"], [5, "home", "dress"], [5.75, "dots_diner", "work"], [13.5, "home", "sit"], [15, "dots_diner", "work"], [23, "home", "sleep"]],
  },
  home: {
   scene: "dots_diner",
   bed: "dot_bed"
  },
  look: {
   sex: "f",
   skin: "#f0d6c0",
   hair: "#a8a6a4",
   hairStyle: "low_bun",
   eyes: "#6a8fb0",
   build: "petite"
  },
  style: "kitchen",
  lines: [
   "I never ask questions. I just pour coffee and wait.",
   "Everybody eats here eventually. Everybody cries here eventually. Both on the house."
  ]
 },
 {
  id: "ambrose",
  name: "Ambrose Pike",
  short: "Mr Pike",
  age: 70,
  role: "shopkeeper",
  title: "the bookshop's elderly owner",
  workAt: "bookshop", // SENSE: where they work
  personality: ["bookworm", "homebody", "kind"],
  routine: { // DUTIES: his own shop, in the dark, reading, from before nine until seven (every open place has someone at work in it for its whole day)
   weekday: [[0, "home", "sleep"], [7.5, "home", "dress"], [8.5, "bookshop", "work"], [19.25, "home", "eat"], [21.5, "home", "sleep"]],
   weekend: [[0, "home", "sleep"], [7.5, "home", "dress"], [8.5, "bookshop", "work"], [19.25, "home", "eat"], [21.5, "home", "sleep"]],
  },
  home: {
   scene: "bookshop",
   bed: "ambrose_bed"
  },
  look: {
   sex: "m",
   skin: "#f0d6c0",
   hair: "#e8e6e0",
   hairStyle: "short_neat",
   eyes: "#8a9aa4",
   build: "slight"
  },
  style: "elder",
  lines: [
   "I've sold every kind of book to every kind of heartbreak. Luke's the best I've had. He's also the worst.",
   "Poetry's on the left. Love's on the right. The two shelves don't speak."
  ]
 },
 {
  id: "bonnie",
  name: "Bonnie Pruitt",
  short: "Bonnie",
  age: 19,
  role: "shopkeeper",
  title: "the ice cream girl",
  workAt: "ice_cream", // SENSE: where they work
  personality: ["social_butterfly", "foodie", "kind"],
  routine: { // DUTIES: the ice cream stand by day (every open place has someone at work in it for its whole day)
   weekday: [[0, "home", "sleep"], [9.5, "home", "dress"], [10.75, "ice_cream", "work"], [17.25, "dots_diner", "eat"], [19, "wharf", "sit"], [22, "home", "sleep"]],
   weekend: [[0, "home", "sleep"], [9.5, "home", "dress"], [10.75, "ice_cream", "work"], [17.25, "dots_diner", "eat"], [19, "wharf", "sit"], [22, "home", "sleep"]],
  },
  home: {
   scene: "dots_diner",
   bed: "bonnie_bed"
  },
  look: {
   sex: "f",
   skin: "#f0d6c0",
   hair: "#a8502e",
   hairStyle: "ponytail",
   eyes: "#5a8a6a",
   build: "lean"
  },
  style: "local",
  lines: [
   "Two scoops, a flake, and a cone that never drips. Almost never.",
   "Everyone's sadder in July. I give them extra sprinkles."
  ]
 },
 {
  id: "rosalind",
  name: "Rosalind Finch",
  short: "Rosalind",
  age: 44,
  role: "shopkeeper",
  title: "the florist",
  workAt: "florist", // SENSE: where they work
  personality: ["early_riser", "artistic"],
  routine: { // DUTIES: the florist's, eight to six (every open place has someone at work in it for its whole day)
   weekday: [[0, "home", "sleep"], [6.5, "home", "dress"], [7.75, "florist", "work"], [18.25, "home", "eat"], [21.5, "home", "sleep"]],
   weekend: [[0, "home", "sleep"], [6.5, "home", "dress"], [7.75, "florist", "work"], [18.25, "home", "eat"], [21.5, "home", "sleep"]],
  },
  home: {
   scene: "florist",
   bed: "rosalind_bed"
  },
  look: {
   sex: "f",
   skin: "#f0d6c0",
   hair: "#6a4a30",
   hairStyle: "braid",
   eyes: "#5a8a6a",
   build: "petite"
  },
  style: "local",
  lines: [
   "Peonies at seven, roses by noon, funeral lilies on Fridays.",
   "I deliver to Seawatch every Sunday. Nobody ever signs."
  ]
 },
 {
  id: "eli",
  name: "Eli Rosen",
  short: "Mr Rosen",
  age: 62,
  role: "shopkeeper",
  title: "the pharmacist who knows everyone's prescriptions",
  workAt: "pharmacy", // SENSE: where they work
  personality: ["early_riser", "kind"],
  routine: { // DUTIES: the pharmacy, eight to eight (every open place has someone at work in it for its whole day)
   weekday: [[0, "home", "sleep"], [7, "home", "dress"], [7.75, "pharmacy", "work"], [20.25, "home", "eat"], [22, "home", "sleep"]],
   weekend: [[0, "home", "sleep"], [7, "home", "dress"], [7.75, "pharmacy", "work"], [20.25, "home", "eat"], [22, "home", "sleep"]],
  },
  home: {
   scene: "pharmacy",
   bed: "eli_bed"
  },
  look: {
   sex: "m",
   skin: "#f0d6c0",
   hair: "#a8a6a4",
   hairStyle: "short_neat",
   eyes: "#4a3022",
   build: "lean"
  },
  style: "local",
  lines: [
   "I know who's sleeping badly. I know who's sleeping too well. I never say.",
   "The soda fountain is the only honest part of the shop."
  ]
 },
 {
  id: "walter",
  name: "Walter Voight",
  short: "Walter",
  age: 66,
  role: "local",
  title: "the cinema projectionist",
  workAt: "cinema", // SENSE: where they work
  personality: ["loner", "night_owl"],
  home: {
   scene: "cinema",
   bed: "walter_bed"
  },
  look: {
   sex: "m",
   skin: "#f0d6c0",
   hair: "#cfcfcf",
   hairStyle: "short_neat",
   eyes: "#8a9aa4",
   build: "lean"
  },
  style: "local",
  lines: [
   "I've watched every film a hundred times. They still surprise me.",
   "Back row, the girls cry. Front row, the boys pretend not to."
  ]
 },
 {
  id: "gus",
  name: "Gus Moretti",
  short: "Gus",
  age: 48,
  role: "local",
  title: "the postman",
  personality: ["gossip", "early_riser", "outdoorsy"],
  routine: { // DUTIES: the post office window and the General Store's mornings (every open place has someone at work in it for its whole day)
   weekday: [[0, "home", "sleep"], [5.5, "home", "dress"], [6.75, "general_store", "work"], [13.25, "main_street", "stroll"], [15, "wharf", "sit"], [18.5, "home", "eat"], [21.5, "home", "sleep"]],
   weekend: [[0, "home", "sleep"], [5.5, "home", "dress"], [6.75, "general_store", "work"], [13.25, "main_street", "stroll"], [15, "wharf", "sit"], [18.5, "home", "eat"], [21.5, "home", "sleep"]],
  },
  home: {
   scene: "springs_house",
   bed: "gus_bed"
  },
  look: {
   sex: "m",
   skin: "#dcb48e",
   hair: "#17110e",
   hairStyle: "short_neat",
   eyes: "#4a3022",
   build: "broad"
  },
  style: "local",
  lines: [
   "I know who gets letters. And who stopped getting them.",
   "Seawatch gets a letter every Sunday. From nobody. I deliver it. Don't ask."
  ]
 },
 {
  id: "vincent",
  name: "Vincent Alba",
  short: "Vincent",
  age: 51,
  role: "bartender",
  title: "the man who makes the best martini on the East End",
  personality: ["night_owl", "workaholic", "kind"],
  routine: { // DUTIES: the library bar from four until it closes (every open place has someone at work in it for its whole day)
   weekday: [[0, "dune_club_bar", "work"], [2.25, "home", "sleep"], [12, "home", "dress"], [13, "dots_diner", "eat"], [14, "wharf", "sit"], [15.75, "dune_club_bar", "work"]],
   weekend: [[0, "dune_club_bar", "work"], [2.25, "home", "sleep"], [12, "home", "dress"], [13, "dots_diner", "eat"], [14, "wharf", "sit"], [15.75, "dune_club_bar", "work"]],
  },
  home: {
   scene: "dune_club",
   bed: "vincent_bed"
  },
  look: {
   sex: "m",
   skin: "#d1a97f",
   hair: "#a8a6a4",
   hairStyle: "slick_back",
   eyes: "#4a3022",
   build: "lean"
  },
  style: "hotel_staff",
  lines: [
   "Three things: cold, dry, honest. The olive is a courtesy.",
   "Sit. I've heard every secret in this town. You're the first to sit."
  ]
 },
 {
  id: "teddy",
  name: "Teddy Marsh",
  short: "Teddy",
  age: 19,
  role: "staff_hotel",
  title: "a Dune Club bellhop",
  personality: ["gossip", "social_butterfly"],
  routine: { // DUTIES: the lunch shift at Ondine, noon to six (every open place has someone at work in it for its whole day)
   weekday: [[0, "home", "sleep"], [9.5, "home", "dress"], [10.5, "dune_club_lobby", "work"], [11.75, "ondine", "work"], [18, "dots_diner", "eat"], [19.5, "wharf", "sit"], [22.5, "home", "sleep"]],
   weekend: [[0, "home", "sleep"], [9.5, "home", "dress"], [10.5, "dune_club_lobby", "work"], [11.75, "ondine", "work"], [18, "dots_diner", "eat"], [19.5, "wharf", "sit"], [22.5, "home", "sleep"]],
  },
  home: {
   scene: "dune_club",
   bed: "teddy_bed"
  },
  look: {
   sex: "m",
   skin: "#f0d6c0",
   hair: "#a8502e",
   hairStyle: "short_messy",
   eyes: "#5a8a6a",
   build: "lean"
  },
  style: "hotel_staff",
  lines: [
   "Every bag weighs a story. I'm a very good packer of stories.",
   "I once carried a suitcase with a hat in it. The hat had a secret."
  ]
 },
 {
  id: "calvin",
  name: "Calvin Reed",
  short: "Calvin",
  age: 22,
  role: "staff_hotel",
  title: "a Dune Club bellhop",
  personality: ["gossip", "flirt"],
  routine: { // DUTIES: the dinner shift at Ondine, half five to midnight (every open place has someone at work in it for its whole day)
   weekday: [[0, "ondine", "work"], [0.5, "home", "sleep"], [9.5, "home", "dress"], [10.5, "dune_club_lobby", "work"], [14.5, "beach", "lounge"], [17.25, "ondine", "work"]],
   weekend: [[0, "ondine", "work"], [0.5, "home", "sleep"], [9.5, "home", "dress"], [10.5, "dune_club_lobby", "work"], [14.5, "beach", "lounge"], [17.25, "ondine", "work"]],
  },
  home: {
   scene: "dune_club",
   bed: "calvin_bed"
  },
  look: {
   sex: "m",
   skin: "#a97b57",
   hair: "#17110e",
   hairStyle: "cropped",
   eyes: "#4a3022",
   build: "athletic"
  },
  style: "hotel_staff",
  lines: [
   "They tip in coins and advice. The advice is worse.",
   "I know which suites are lonely. It's always the ones with the most flowers."
  ]
 },
 {
  id: "mateo",
  name: "Mateo Cruz",
  short: "Mateo",
  age: 25,
  role: "staff_hotel",
  title: "the pool attendant",
  personality: ["sporty", "flirt", "outdoorsy"],
  routine: { // DUTIES: the library bar at noon, the pool after (every open place has someone at work in it for its whole day)
   weekday: [[0, "home", "sleep"], [8, "home", "dress"], [8.5, "dune_club_pool", "work"], [11.75, "dune_club_bar", "work"], [16.25, "dune_club_pool", "work"], [20.5, "dots_diner", "eat"], [22.5, "home", "sleep"]],
   weekend: [[0, "home", "sleep"], [8, "home", "dress"], [8.5, "dune_club_pool", "work"], [11.75, "dune_club_bar", "work"], [16.25, "dune_club_pool", "work"], [20.5, "dots_diner", "eat"], [22.5, "home", "sleep"]],
  },
  home: {
   scene: "dune_club",
   bed: "mateo_bed"
  },
  look: {
   sex: "m",
   skin: "#dcb48e",
   hair: "#17110e",
   hairStyle: "short_messy",
   eyes: "#4a3022",
   build: "athletic"
  },
  style: "hotel_staff",
  lines: [
   "Towels, umbrellas, lemonade. I'm a philosopher in white shorts.",
   "The rich leave their sunscreen and their secrets on the loungers."
  ]
 },
 {
  id: "imogen",
  name: "Imogen Hale",
  short: "Imogen",
  age: 28,
  role: "staff_hotel",
  title: "the spa receptionist",
  personality: ["gossip", "vain"],
  home: {
   scene: "dune_club",
   bed: "imogen_bed"
  },
  look: {
   sex: "f",
   skin: "#f0d6c0",
   hair: "#d4b070",
   hairStyle: "low_bun",
   eyes: "#6a8fb0",
   build: "slight"
  },
  style: "hotel_staff",
  lines: [
   "Everyone lies on a table and tells the truth. I take messages.",
   "Seaweed wraps are the confessional of the rich."
  ]
 },
 {
  id: "poppy",
  name: "Poppy Sinclair",
  short: "Poppy",
  age: 24,
  role: "socialite",
  title: "one of the Sinclair twins",
  personality: ["party_animal", "flirt"],
  home: {
   scene: "grand_dune_up",
   bed: "poppy_bed"
  },
  look: {
   sex: "f",
   skin: "#f0d6c0",
   hair: "#d4b070",
   hairStyle: "long_waves",
   eyes: "#5a8a6a",
   build: "slight"
  },
  style: "old_money",
  lines: [
   "Piper and I arrive together. We leave with different people. It's the family tradition.",
   "We're identical, except where it matters."
  ]
 },
 {
  id: "piper",
  name: "Piper Sinclair",
  short: "Piper",
  age: 24,
  role: "socialite",
  title: "one of the Sinclair twins",
  personality: ["party_animal", "flirt", "vain"],
  home: {
   scene: "grand_dune_up",
   bed: "piper_bed"
  },
  look: {
   sex: "f",
   skin: "#f0d6c0",
   hair: "#d4b070",
   hairStyle: "blowout",
   eyes: "#5a8a6a",
   build: "slight"
  },
  style: "old_money",
  lines: [
   "Poppy has the better laugh. I have the better shoes. We split it fairly.",
   "If you see someone who looks like me, kissing someone she shouldn't, it's me. Or it's her."
  ]
 },
 {
  id: "cordelia",
  name: "Cordelia Wynn",
  short: "Cordelia",
  age: 39,
  role: "socialite",
  title: "the socialite who has been 39 for six years",
  personality: ["vain", "social_butterfly", "snob"],
  home: {
   scene: "grand_dune_up",
   bed: "cordelia_bed"
  },
  look: {
   sex: "f",
   skin: "#f0d6c0",
   hair: "#d4b070",
   hairStyle: "blowout",
   eyes: "#6a8fb0",
   build: "tall"
  },
  style: "old_money",
  lines: [
   "I'm thirty-nine. I've been thirty-nine for a very long time. It suits me.",
   "Don't count. Nobody counts. The sea doesn't."
  ]
 },
 {
  id: "brad",
  name: "Brad Kessler",
  short: "Brad",
  age: 34,
  role: "socialite",
  title: "the hedge-fund trio, loud one",
  personality: ["party_animal", "hothead", "ambitious"],
  home: {
   scene: "villa_sole",
   bed: "brad_bed"
  },
  look: {
   sex: "m",
   skin: "#dcb48e",
   hair: "#6a4a30",
   hairStyle: "short_neat",
   eyes: "#6a8fb0",
   build: "broad"
  },
  style: "new_money",
  lines: [
   "The flood's terrible for margins. Wonderful for property.",
   "We only talk about the flood. It's good for the conversation. It's terrible for the soul."
  ]
 },
 {
  id: "chip",
  name: "Chip Morrow",
  short: "Chip",
  age: 33,
  role: "socialite",
  title: "the hedge-fund trio, nervous one",
  personality: ["homebody", "kind"],
  home: {
   scene: "villa_sole",
   bed: "chip_bed"
  },
  look: {
   sex: "m",
   skin: "#f0d6c0",
   hair: "#d4b070",
   hairStyle: "short_neat",
   eyes: "#6a8fb0",
   build: "lean"
  },
  style: "new_money",
  lines: [
   "Brad says we're fine. Brad says that every day.",
   "I keep my shoes on at parties. In case I have to run."
  ]
 },
 {
  id: "tuck",
  name: "Tuck Hadley",
  short: "Tuck",
  age: 35,
  role: "socialite",
  title: "the hedge-fund trio, quiet one",
  personality: ["loner", "gossip"],
  home: {
   scene: "villa_sole",
   bed: "tuck_bed"
  },
  look: {
   sex: "m",
   skin: "#f0d6c0",
   hair: "#6a4a30",
   hairStyle: "slick_back",
   eyes: "#8a9aa4",
   build: "lean"
  },
  style: "new_money",
  lines: [
   "The flood. The flood. The flood. We have a rotation.",
   "My hobby is watching the other two. It's a good hobby."
  ]
 },
 {
  id: "blythe",
  name: "Blythe Carraway",
  short: "Blythe",
  age: 23,
  role: "socialite",
  title: "the heiress always crying in a bathroom",
  personality: ["romantic", "loner", "party_animal"],
  home: {
   scene: "grand_dune_up",
   bed: "blythe_bed"
  },
  look: {
   sex: "f",
   skin: "#f0d6c0",
   hair: "#a8502e",
   hairStyle: "messy_bun",
   eyes: "#5a8a6a",
   build: "slight"
  },
  style: "old_money",
  lines: [
   "I'm perfectly fine. I just like the tiles. They're very cold.",
   "If someone asks, I'm touching up my face. For hours. Don't ask."
  ]
 },
 {
  id: "mimi",
  name: "Mimi Vasquez",
  short: "Mimi",
  age: 24,
  role: "socialite",
  title: "the DJ's girlfriend who dances alone",
  personality: ["party_animal", "night_owl", "romantic"],
  routine: { // DUTIES: the ice cream stand in the evening, then dancing alone at Saint (every open place has someone at work in it for its whole day)
   weekday: [[0, "saint", "dance"], [3, "home", "sleep"], [12, "home", "dress"], [13, "beach", "lounge"], [16.75, "ice_cream", "work"], [23.25, "saint", "dance"]],
   weekend: [[0, "saint", "dance"], [3, "home", "sleep"], [12, "home", "dress"], [13, "beach", "lounge"], [16.75, "ice_cream", "work"], [23.25, "saint", "dance"]],
  },
  home: {
   scene: "springs_cottage",
   bed: "mimi_bed"
  },
  look: {
   sex: "f",
   skin: "#dcb48e",
   hair: "#17110e",
   hairStyle: "long_waves",
   eyes: "#4a3022",
   build: "lean"
  },
  style: "nightlife",
  lines: [
   "I dance alone because Dex plays for the whole room. I dance for the one person. Me.",
   "He'll never look. I'd keep dancing if he did."
  ]
 },
 {
  id: "kai",
  name: "Kai Brennan",
  short: "Kai",
  age: 24,
  role: "surfer",
  title: "a dawn surfer",
  personality: ["early_riser", "sporty", "outdoorsy"],
  routine: { // DUTIES: the surf at dawn, the bar at Le Bleu at night (every open place has someone at work in it for its whole day)
   weekday: [[0, "le_bleu", "work"], [0.5, "home", "sleep"], [6, "beach_swim", "swim"], [9, "home", "sleep"], [14, "home", "dress"], [15, "beach", "lounge"], [16.75, "le_bleu", "work"]],
   weekend: [[0, "le_bleu", "work"], [0.5, "home", "sleep"], [6, "beach_swim", "swim"], [9, "home", "sleep"], [14, "home", "dress"], [15, "beach", "lounge"], [16.75, "le_bleu", "work"]],
  },
  home: {
   scene: "springs_trailer",
   bed: "kai_bed"
  },
  look: {
   sex: "m",
   skin: "#dcb48e",
   hair: "#d4b070",
   hairStyle: "sun_streaked",
   eyes: "#6a8fb0",
   build: "athletic"
  },
  style: "beach",
  lines: [
   "Dawn's the only honest hour. The sea doesn't know your last name.",
   "I surf to forget my last name. Which is Brennan. Which is why."
  ]
 },
 {
  id: "jonah",
  name: "Jonah Pell",
  short: "Jonah",
  age: 26,
  role: "surfer",
  title: "a dawn surfer",
  personality: ["early_riser", "outdoorsy", "loner"],
  routine: { // DUTIES: the night cook at Dot's, then the surf at dawn (every open place has someone at work in it for its whole day)
   weekday: [[0, "dots_diner", "work"], [6.25, "beach_swim", "swim"], [8.5, "home", "sleep"], [17, "home", "dress"], [18, "wharf", "sit"], [22.5, "dots_diner", "work"]],
   weekend: [[0, "dots_diner", "work"], [6.25, "beach_swim", "swim"], [8.5, "home", "sleep"], [17, "home", "dress"], [18, "wharf", "sit"], [22.5, "dots_diner", "work"]],
  },
  home: {
   scene: "springs_trailer",
   bed: "jonah_bed"
  },
  look: {
   sex: "m",
   skin: "#dcb48e",
   hair: "#6a4a30",
   hairStyle: "tousled",
   eyes: "#5a8a6a",
   build: "lean"
  },
  style: "beach",
  lines: [
   "The best wave I ever caught was at five a.m. in November. Nobody saw.",
   "Waves don't care about the flood. I find that very comforting."
  ]
 },
 {
  id: "henrietta",
  name: "Henrietta Bloom",
  short: "Mrs Bloom",
  age: 58,
  role: "beachgoer",
  title: "the woman reading the same novel all summer",
  personality: ["bookworm", "romantic"],
  home: {
   scene: "dune_club",
   bed: "henrietta_bed"
  },
  look: {
   sex: "f",
   skin: "#f0d6c0",
   hair: "#a8a6a4",
   hairStyle: "bob",
   eyes: "#6a8fb0",
   build: "petite"
  },
  style: "beach",
  lines: [
   "It's the same novel. It's always the same novel. It never ends the same way.",
   "Don't tell me how it ends. I've read it forty times and I still hope."
  ]
 },
 {
  id: "silas",
  name: "Silas Greer",
  short: "Silas",
  age: 70,
  role: "beachgoer",
  title: "the old man with the metal detector",
  personality: ["early_riser", "outdoorsy", "loner"],
  home: {
   scene: "springs_cottage",
   bed: "silas_bed"
  },
  look: {
   sex: "m",
   skin: "#f0d6c0",
   hair: "#e8e6e0",
   hairStyle: "short_messy",
   eyes: "#8a9aa4",
   build: "lean"
  },
  style: "beach",
  lines: [
   "I find rings. Keys. Coins. Once a very small, very old locket. I put it back.",
   "The beach gives things back, if you wait. It also keeps things. Mostly it keeps."
  ]
 },
 {
  id: "marguerite",
  name: "Marguerite Oshiro",
  short: "Marguerite",
  age: 45,
  role: "local",
  title: "the casting director",
  workAt: "model_studio", // SENSE: where they work
  personality: ["snob", "workaholic", "gossip"],
  routine: { // DUTIES: the castings at the model house every weekday morning, from her desk in the agency room
   weekday: [[0, "home", "sleep"], [7.5, "home", "dress"], [9, "model_studio", "work"], [13, "dots_diner", "eat"], [14, "home", "work"], [17.5, "wharf", "sit"], [19, "home", "eat"], [22, "home", "sleep"]],
   weekend: [[0, "home", "sleep"], [8, "home", "dress"], [9, "church", "sit"], [11, "main_street", "stroll"], [15, "wharf", "sit"], [18, "dots_diner", "eat"], [22, "home", "sleep"]],
  },
  home: {
   scene: "model_house",
   bed: "marguerite_bed"
  },
  look: {
   sex: "f",
   skin: "#f0d6c0",
   hair: "#17110e",
   hairStyle: "bob",
   eyes: "#4a3022",
   build: "slight"
  },
  style: "model",
  lines: [
   "I decide who the East End looks at. I do it with one eyebrow.",
   "Alix walks in and I forget why I'm hard on everyone else."
  ]
 },
 {
  id: "felix",
  name: "Felix Abara",
  short: "Felix",
  age: 31,
  role: "artist",
  title: "the stylist",
  personality: ["artistic", "gossip", "vain"],
  routine: { // DUTIES: the stylist, lent to Maison Blanche: the shop floor, ten to seven (every open place has someone at work in it for its whole day)
   weekday: [[0, "home", "sleep"], [8, "home", "dress"], [9.75, "boutique", "work"], [19.25, "dune_club_bar", "drink"], [21, "party", "drink"], [23.5, "home", "sleep"]],
   weekend: [[0, "home", "sleep"], [8, "home", "dress"], [9.75, "boutique", "work"], [19.25, "dune_club_bar", "drink"], [21, "party", "drink"], [23.5, "home", "sleep"]],
  },
  home: {
   scene: "model_house",
   bed: "felix_bed"
  },
  look: {
   sex: "m",
   skin: "#7a523a",
   hair: "#17110e",
   hairStyle: "cropped",
   eyes: "#4a3022",
   build: "lean"
  },
  style: "artsy",
  lines: [
   "Every girl is a canvas. Every dress is a lie she wants to believe.",
   "I dressed three of your friends this week. I'll never say who."
  ]
 },
 {
  id: "juno",
  name: "Juno Ferris",
  short: "Juno",
  age: 25,
  role: "artist",
  title: "a gallery assistant",
  personality: ["artistic", "social_butterfly"],
  routine: { // DUTIES: the gallery, ten to seven (every open place has someone at work in it for its whole day)
   weekday: [[0, "home", "sleep"], [8, "home", "dress"], [9.75, "gallery", "work"], [19.25, "dune_club_bar", "drink"], [21.5, "party", "drink"], [23.5, "home", "sleep"]],
   weekend: [[0, "home", "sleep"], [8, "home", "dress"], [9.75, "gallery", "work"], [19.25, "dune_club_bar", "drink"], [21.5, "party", "drink"], [23.5, "home", "sleep"]],
  },
  home: {
   scene: "gallery",
   bed: "juno_bed"
  },
  look: {
   sex: "f",
   skin: "#f0d6c0",
   hair: "#17110e",
   hairStyle: "pixie",
   eyes: "#4a3022",
   build: "slight"
  },
  style: "artsy",
  lines: [
   "I pour wine and nod at things I don't understand. It's a career.",
   "Simon Vanderhalte's very kind to the new girls. Be careful. I mean that kindly."
  ]
 },
 {
  id: "reggie",
  name: "Reggie Blount",
  short: "Reggie",
  age: 49,
  role: "photographer",
  title: "the society photographer at every party",
  personality: ["party_animal", "gossip", "night_owl"],
  home: {
   scene: "dune_club",
   bed: "reggie_bed"
  },
  look: {
   sex: "m",
   skin: "#f0d6c0",
   hair: "#a8a6a4",
   hairStyle: "short_messy",
   eyes: "#6a8fb0",
   build: "broad"
  },
  style: "artsy",
  lines: [
   "I'm at every party. I'm in none of the pictures. It's perfectly arranged.",
   "I shot the Labor Day party that year. I keep the negatives somewhere very safe."
  ]
 },
 {
  id: "delia",
  name: "Delia Marlowe",
  short: "Delia",
  age: 58,
  role: "refugee",
  title: "a former Broadway dancer teaching at the church hall",
  personality: ["artistic", "kind", "early_riser"],
  routine: { // DUTIES: her class at the church hall, then the afternoon at Café Lila (every open place has someone at work in it for its whole day)
   weekday: [[0, "home", "sleep"], [7, "home", "dress"], [9, "church", "work"], [11.5, "motel", "eat"], [12.75, "cafe_lila", "work"], [18.25, "motel", "eat"], [21, "motel", "smoke"], [23, "home", "sleep"]],
   weekend: [[0, "home", "sleep"], [7, "home", "dress"], [9, "church", "work"], [11.5, "motel", "eat"], [12.75, "cafe_lila", "work"], [18.25, "motel", "eat"], [21, "motel", "smoke"], [23, "home", "sleep"]],
  },
  home: {
   scene: "motel",
   bed: "delia_bed"
  },
  look: {
   sex: "f",
   skin: "#a97b57",
   hair: "#cfcfcf",
   hairStyle: "low_bun",
   eyes: "#4a3022",
   build: "slight"
  },
  style: "local",
  lines: [
   "I danced eight shows a week on Forty-Fourth Street. The theatre's under water. The shoes aren't.",
   "I teach the church hall girls to point their toes. It's the most I can do. It's enough."
  ]
 },
 {
  id: "tomasz",
  name: "Tomasz Wolak",
  short: "Tomasz",
  age: 43,
  role: "refugee",
  title: "a chef cooking out of a food truck",
  personality: ["foodie", "workaholic", "kind"],
  routine: { // DUTIES: the food truck by day, the Linden Hill dinners at night (every open place has someone at work in it for its whole day)
   weekday: [[0, "home", "sleep"], [5, "home", "dress"], [6, "main_street", "work"], [14, "motel", "sit"], [15.75, "linden_club", "work"], [23.25, "home", "sleep"]],
   weekend: [[0, "home", "sleep"], [5, "home", "dress"], [6, "main_street", "work"], [14, "motel", "sit"], [15.75, "linden_club", "work"], [23.25, "home", "sleep"]],
  },
  home: {
   scene: "motel",
   bed: "tomasz_bed"
  },
  look: {
   sex: "m",
   skin: "#f0d6c0",
   hair: "#6a4a30",
   hairStyle: "short_neat",
   eyes: "#6a8fb0",
   build: "broad"
  },
  style: "kitchen",
  lines: [
   "I had a restaurant on Mulberry. Now I have a truck and a view of the motel.",
   "Try the pierogi. They're the last honest thing in the zip code."
  ]
 },
 {
  id: "kenji",
  name: "Kenji Park",
  short: "Kenji",
  age: 22,
  role: "refugee",
  title: "from the refugee motel, waiting tables at Le Bleu",
  workAt: "le_bleu", // SENSE: where he works
  personality: ["workaholic", "romantic"],
  routine: { // DUTIES: Le Bleu by day (every open place has someone at work in it for its whole day)
   weekday: [[0, "home", "sleep"], [7.5, "home", "dress"], [9.75, "le_bleu", "work"], [17.25, "motel", "eat"], [19, "main_street", "stroll"], [22, "home", "sleep"]],
   weekend: [[0, "home", "sleep"], [7.5, "home", "dress"], [9.75, "le_bleu", "work"], [17.25, "motel", "eat"], [19, "main_street", "stroll"], [22, "home", "sleep"]],
  },
  home: {
   scene: "motel",
   bed: "kenji_bed"
  },
  look: {
   sex: "m",
   skin: "#dcb48e",
   hair: "#17110e",
   hairStyle: "short_messy",
   eyes: "#4a3022",
   build: "lean"
  },
  style: "local",
  lines: [
   "We left with two suitcases and a cat. The cat was a lie. We left with two suitcases.",
   "I wait tables at the hotel. I'm learning how rich people lose things."
  ]
 },
 {
  id: "alma",
  name: "Alma Nowak",
  short: "Alma",
  age: 21,
  role: "refugee",
  title: "from the refugee motel, behind the counter at Café Lila",
  workAt: "cafe_lila", // SENSE: where she works
  personality: ["kind", "homebody"],
  routine: { // DUTIES: the morning at Café Lila (every open place has someone at work in it for its whole day)
   weekday: [[0, "home", "sleep"], [5.5, "home", "dress"], [6.75, "cafe_lila", "work"], [13, "motel", "eat"], [15, "dune_club_lobby", "work"], [19, "motel", "eat"], [22, "home", "sleep"]],
   weekend: [[0, "home", "sleep"], [5.5, "home", "dress"], [6.75, "cafe_lila", "work"], [13, "motel", "eat"], [15, "dune_club_lobby", "work"], [19, "motel", "eat"], [22, "home", "sleep"]],
  },
  home: {
   scene: "motel",
   bed: "alma_bed"
  },
  look: {
   sex: "f",
   skin: "#f0d6c0",
   hair: "#6a4a30",
   hairStyle: "ponytail",
   eyes: "#8a6a3a",
   build: "lean"
  },
  style: "local",
  lines: [
   "I clean rooms at the Dune Club. They leave the nicest things. Not for me. For the bin.",
   "I take the soaps. Don't tell. They're the only luxury I've ever had."
  ]
 },
 {
  id: "hector",
  name: "Hector Salas",
  short: "Hector",
  age: 34,
  role: "worker",
  title: "a landscaper",
  personality: ["outdoorsy", "workaholic"],
  routine: { // DUTIES: a landscaper in the morning, the General Store's afternoons (every open place has someone at work in it for its whole day)
   weekday: [[0, "home", "sleep"], [5.5, "home", "dress"], [6.5, "grand_dune_lawn", "work"], [12, "springs", "eat"], [13, "general_store", "work"], [20.25, "home", "eat"], [22, "home", "sleep"]],
   weekend: [[0, "home", "sleep"], [5.5, "home", "dress"], [6.5, "grand_dune_lawn", "work"], [12, "springs", "eat"], [13, "general_store", "work"], [20.25, "home", "eat"], [22, "home", "sleep"]],
  },
  home: {
   scene: "springs_trailer",
   bed: "hector_bed"
  },
  look: {
   sex: "m",
   skin: "#d1a97f",
   hair: "#17110e",
   hairStyle: "short_neat",
   eyes: "#4a3022",
   build: "broad"
  },
  style: "farm",
  lines: [
   "I've cut every lawn on Dune Road. They're all the same. They're all green. They're all lonely.",
   "I trimmed the hedge at Seawatch last week. It had grown back overnight."
  ]
 },
 {
  id: "dmitri",
  name: "Dmitri Volkov",
  short: "Dmitri",
  age: 29,
  role: "worker",
  title: "a landscaper",
  personality: ["ambitious", "gossip"],
  routine: { // DUTIES: a landscaper by afternoon, the bar at Saint at night (every open place has someone at work in it for its whole day)
   weekday: [[0, "saint", "work"], [4.25, "home", "sleep"], [12, "home", "dress"], [13, "grand_dune_lawn", "work"], [18, "home", "eat"], [20.75, "saint", "work"]],
   weekend: [[0, "saint", "work"], [4.25, "home", "sleep"], [12, "home", "dress"], [13, "grand_dune_lawn", "work"], [18, "home", "eat"], [20.75, "saint", "work"]],
  },
  home: {
   scene: "springs_trailer",
   bed: "dmitri_bed"
  },
  look: {
   sex: "m",
   skin: "#f0d6c0",
   hair: "#d4b070",
   hairStyle: "short_messy",
   eyes: "#6a8fb0",
   build: "athletic"
  },
  style: "farm",
  lines: [
   "I came here for the money. The money's in the lawns, apparently.",
   "I keep a list of what the rich throw away. It's a good list."
  ]
 },
 {
  id: "ines",
  name: "Ines Vidal",
  short: "Ines",
  age: 31,
  role: "bartender",
  title: "the night bartender at Saint",
  workAt: "saint", // COVER: Saint is open until four, and its bar needs a second pair of hands when Dmitri is not there
  personality: ["night_owl", "workaholic", "kind"],
  routine: { // the bar at Saint from nine until four, the day asleep (a room at the Sea Breeze, the made-up bed in Room 5)
   weekday: [[0, "saint", "work"], [4.25, "home", "sleep"], [13, "home", "dress"], [14, "main_street", "stroll"], [17, "home", "eat"], [20.75, "saint", "work"]],
   weekend: [[0, "saint", "work"], [4.25, "home", "sleep"], [13, "home", "dress"], [14, "beach", "lounge"], [17, "home", "eat"], [20.75, "saint", "work"]],
  },
  home: {
   scene: "motel",
   bed: "motel_spare"
  },
  look: {
   sex: "f",
   skin: "#d8ac88",
   hair: "#2a1e1a",
   hairStyle: "bob",
   eyes: "#4a3426",
   build: "slim"
  },
  style: "nightlife",
  lines: [
   "Nobody tips at four in the morning like they do at midnight. I've stopped taking it personally.",
   "I know what everyone drinks. I know what they drink when they're sad. It's not the same drink."
  ]
 }
];
