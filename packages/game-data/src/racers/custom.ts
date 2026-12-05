import type { VerificationStatus } from "@magical-athlete/shared";
import { RACERS } from "./registry";
import { RACER_IDS } from "./types";
import { SECOND_WIND_RACER_IDS } from "./types";
import type { RacerCardText } from "./card-text";
import type { AbilityImplementationStatus, RacerDefinition } from "./types";
import {
  ALT_CUSTOM_RACER_IDS,
  ALT_CUSTOM_RACERS,
  ALT_CUSTOM_RACER_LIST,
  getAltDraftRacerIds,
  isAltCustomRacerId,
  type AltCustomRacerDefinition,
} from "./alt-custom";

/**
 * Fan-made cards from the four supplied page batches.
 *
 * Baba Yaga is intentionally absent: an official Baba Yaga card already exists.
 * Pages 1–42 (367 cards) are implemented by the custom handler module; racers
 * with more than one trigger use additional ability slots on the same racer id.
 * Full printed card text is kept for every card, including the two cards that
 * are cut off in the pages 31-42 source scan.
 *
 * User ruling 2026-12-04: a "marked space" is any track space whose index is a
 * multiple of 5 (5, 10, 15, 20, 25, and 30). The effect triggers when a racer
 * ends its move on that space.
 */
export const CUSTOM_RACER_IDS = [
  "achilles",
  "acrobat",
  "adventurer",
  "ahool",
  "air_elemental",
  "alien",
  "alligator",
  "allosaurus",
  "amazon",
  "amphisbaena",
  "android",
  "angel",
  "ant",
  "apparition",
  "archer",
  "archivist",
  "argus",
  "aristocrat",
  "armadillo",
  "assassin",
  "astronaut",
  "atlas",
  "baker",
  "banshee",
  "bard",
  "baron",
  "baronet",
  "basilisk",
  "bear",
  "bed_bug",
  "bee",
  "beetle",
  "behemoth",
  "beipiaosaurus",
  "bigfoot",
  "birds_of_paradise",
  "blob",
  "bouncer",
  "bounty_hunter",
  "bride",
  "brownie",
  "bunny",
  "bunyip",
  "burning_man",
  "butcher",
  "butterfly",
  "canary",
  "caterpillar",
  "cecaelia",
  "centipede",
  "chameleon",
  "chaos",
  "chef",
  "chicken",
  "chief",
  "chihuahua",
  "chimera",
  "chinese_dragon",
  "chupacabra",
  "cicada",
  "cleric",
  "clone",
  "clown",
  "clownfish",
  "cobra",
  "cockroach",
  "cocoon",
  "conch",
  "conjurer",
  "cop",
  "cowgirl",
  "coyote",
  "cricket",
  "crocodile",
  "crusader",
  "cthulhu",
  "cultist",
  "cupid",
  "cyborg",
  "cyclops",
  "dalmatian",
  "dame",
  "dancing_hut",
  "daredevil",
  "dark_elf",
  "dealer",
  "death_worm",
  "delivery_woman",
  "demon",
  "detective",
  "devil",
  "djinn",
  "doctor",
  "doomsayer",
  "doppleganger",
  "dr_jeckyll",
  "dragon",
  "druid",
  "duchess",
  "dude",
  "dudette",
  "duke",
  "eagle",
  "earth_elemental",
  "easter_bunny",
  "echo",
  "elf",
  "elpis",
  "emperor",
  "ettin",
  "executioner",
  "fairy",
  "familiar",
  "famine",
  "farm_girl",
  "farmer",
  "father_time",
  "faun",
  "fire_elemental",
  "flea",
  "fly",
  "frankenstein",
  "franklin",
  "frog",
  "frost_giant",
  "gaia",
  "gangster",
  "gargoyle",
  "geek",
  "geisha",
  "general",
  "genghis_khan",
  "genie",
  "ghost",
  "ghoul",
  "giant",
  "gilgamesh",
  "gladiator",
  "gnome",
  "goblin",
  "golem",
  "gorilla",
  "grandma",
  "grandpa",
  "grasshopper",
  "greek",
  "gremlin",
  "grenadier",
  "griffin",
  "groom",
  "gunslinger",
  "gymnast",
  "haetae",
  "harpy",
  "headless_horseman",
  "helen_of_troy",
  "hercules",
  "hermes",
  "hippie",
  "historian",
  "honey_badger",
  "horse",
  "horsefly",
  "hydra",
  "imp",
  "invisible_man",
  "it_guy",
  "jabberwock",
  "jack_frost",
  "jester",
  "joker",
  "juggernaut",
  "kappa",
  "king",
  "king_henry",
  "knight",
  "kobold",
  "kraken_2",
  "lady",
  "ladybug",
  "lamia",
  "leech",
  "leprechaun",
  "leviathan",
  "lich",
  "lincoln",
  "lion",
  "loki",
  "mad_scientist",
  "maggot",
  "mammoth",
  "man_eating_plant",
  "mania",
  "manticore",
  "martial_artist",
  "martian",
  "mathematician",
  "maverick",
  "mecha",
  "medic",
  "medusa",
  "merchant",
  "mermaid",
  "midas",
  "mindflayer",
  "miner",
  "monk",
  "monkey",
  "monster",
  "montezuma",
  "mora",
  "morpheus",
  "mother_nature",
  "mothman",
  "mummy",
  "muse",
  "napoleon",
  "necromancer",
  "necromancer_2",
  "nightmare",
  "nike",
  "ninja",
  "ninja_2",
  "noble",
  "nostradamus",
  "nuckelavee",
  "nun",
  "nymph",
  "nyx",
  "odin",
  "odysseus",
  "ogre",
  "oni",
  "oracle",
  "orangutan",
  "orc",
  "orcus",
  "outlaw",
  "pandora",
  "paratrooper",
  "pestilence",
  "phantom",
  "pharaoh",
  "philosopher",
  "pilgrim",
  "pilot",
  "piranha",
  "pirate",
  "plumber",
  "pollution",
  "poltergeist",
  "porcupine",
  "poseidon",
  "postman",
  "priest",
  "prince",
  "princess",
  "prisoner",
  "professor",
  "prometheus",
  "prophet",
  "pteranodon",
  "puppeteer",
  "queen",
  "quetzalcoatl",
  "ra",
  "rabbi",
  "ranger",
  "reaper",
  "rebel",
  "rhinoceros",
  "robber",
  "robinhood",
  "robot",
  "robot_zombie",
  "roc",
  "rogue",
  "samurai",
  "sand_worm",
  "santa",
  "scarecrow",
  "scholar",
  "scientist",
  "scorpion",
  "scout",
  "security_guard",
  "seer",
  "sergeant",
  "shade",
  "shaman",
  "shapeshifter",
  "shark",
  "shogun",
  "silverback",
  "siren",
  "skeleton_t_rex",
  "sloth",
  "snail",
  "snake_charmer",
  "snek",
  "sniper",
  "snowman",
  "soldier",
  "sorcerer",
  "sorceress",
  "spectre",
  "sphinx",
  "spider",
  "spirit",
  "sports_fan",
  "sprite",
  "spy",
  "squirrel",
  "stegosaurus",
  "student",
  "sultan",
  "sultana",
  "summoner",
  "sumo",
  "superhero",
  "surfer",
  "swashbuckler",
  "tank",
  "tarantula",
  "tarasque",
  "tengu",
  "thief",
  "tiger",
  "titan",
  "treant",
  "trebuchet",
  "tree_frog",
  "t_rex",
  "triceratops",
  "troll",
  "turtle",
  "tutankhamun",
  "twinsies",
  "unicorn",
  "valkyrie",
  "vampire",
  "vampiress",
  "velociraptor",
  "viceroy",
  "viking",
  "vulture",
  "wacky_wavy_inflatable",
  "war",
  "warrior",
  "washington",
  "water_elemental",
  "weevil",
  "wendigo",
  "werewolf_2",
  "will_o_the_wisp",
  "witch",
  "wizard",
  "wolf",
  "wraith",
  "wrestler",
  "yama",
  "yeti",
  "zartan",
  "zebra",
  "zephyrus",
  "zombie",
  "zeus",
] as const;

export type CustomRacerId = (typeof CUSTOM_RACER_IDS)[number];

export interface CustomCardSource {
  document:
    | "magicalAthleteRacers.pdf"
    | "magicalAthleteRacers11-20.pdf"
    | "magicalAthleteRacers21-30.pdf"
    | "magicalAthleteRacers31-42.pdf";
  page:
    | 1
    | 2
    | 3
    | 4
    | 5
    | 6
    | 7
    | 8
    | 9
    | 10
    | 11
    | 12
    | 13
    | 14
    | 15
    | 16
    | 17
    | 18
    | 19
    | 20
    | 21
    | 22
    | 23
    | 24
    | 25
    | 26
    | 27
    | 28
    | 29
    | 30
    | 31
    | 32
    | 33
    | 34
    | 35
    | 36
    | 37
    | 38
    | 39
    | 40
    | 41
    | 42;
  cardPosition?: string;
}

export interface CustomRacerDefinition {
  id: CustomRacerId;
  name: string;
  abilityId: string | null;
  abilityName: string | null;
  summary: string;
  source: CustomCardSource;
  verificationStatus: VerificationStatus;
  implementationStatus: AbilityImplementationStatus;
  enabled: boolean;
  custom: true;
  notes?: string[];
}

export function customAbilityId(id: CustomRacerId, slot = "main"): string {
  return `custom_${id}_${slot}`;
}

const custom = (
  id: CustomRacerId,
  name: string,
  page: CustomCardSource["page"],
  abilityName: string,
  summary: string,
): CustomRacerDefinition => ({
  id,
  name,
  abilityId: customAbilityId(id),
  abilityName,
  summary,
  source: { document: "magicalAthleteRacers.pdf", page },
  verificationStatus: "VERIFIED",
  implementationStatus: "IMPLEMENTED",
  enabled: false,
  custom: true,
  notes: ["Fan-made card; ability implemented by the custom handler module."],
});

/** Fan cards from the second supplied batch (pages 6–10). */
const newCard = (
  id: CustomRacerId,
  name: string,
  page: CustomCardSource["page"],
  abilityName: string,
  summary: string,
): CustomRacerDefinition => ({
  id,
  name,
  abilityId: customAbilityId(id),
  abilityName,
  summary,
  source: { document: "magicalAthleteRacers.pdf", page },
  verificationStatus: "VERIFIED",
  implementationStatus: "IMPLEMENTED",
  enabled: false,
  custom: true,
  notes: ["Fan-made card; ability implemented by the custom handler module."],
});

/** Fan cards from the pages 11–20 batch. */
const laterCard = (
  id: CustomRacerId,
  name: string,
  page: CustomCardSource["page"],
  abilityName: string,
  summary: string,
): CustomRacerDefinition => ({
  id,
  name,
  abilityId: customAbilityId(id),
  abilityName,
  summary,
  source: { document: "magicalAthleteRacers11-20.pdf", page },
  verificationStatus: "VERIFIED",
  implementationStatus: "IMPLEMENTED",
  enabled: false,
  custom: true,
  notes: ["Fan-made card; ability implemented by the custom handler module."],
});

/** Fan cards from the pages 21–30 batch. */
const nextCard = (
  id: CustomRacerId,
  name: string,
  page: CustomCardSource["page"],
  abilityName: string,
  summary: string,
): CustomRacerDefinition => ({
  id,
  name,
  abilityId: customAbilityId(id),
  abilityName,
  summary,
  source: { document: "magicalAthleteRacers21-30.pdf", page },
  verificationStatus: "VERIFIED",
  implementationStatus: "IMPLEMENTED",
  enabled: false,
  custom: true,
  notes: ["Fan-made card; ability implemented by the custom handler module."],
});

/** Fan cards from the pages 31-42 batch. */
const latestCard = (
  id: CustomRacerId,
  name: string,
  page: CustomCardSource["page"],
  abilityName: string,
  summary: string,
  notes: string[] = ["Fan-made card; ability implemented by the custom handler module."],
): CustomRacerDefinition => ({
  id,
  name,
  abilityId: customAbilityId(id),
  abilityName,
  summary,
  source: { document: "magicalAthleteRacers31-42.pdf", page },
  verificationStatus: "VERIFIED",
  implementationStatus: "IMPLEMENTED",
  enabled: false,
  custom: true,
  notes,
});

export const CUSTOM_RACERS: Record<CustomRacerId, CustomRacerDefinition> = {
  achilles: custom(
    "achilles",
    "Achilles",
    1,
    "Mandatory",
    "Adds 2 to all of your die rolls. On a marked space, move back 6.",
  ),
  acrobat: custom(
    "acrobat",
    "Acrobat",
    1,
    "Mandatory",
    "At the start of your turn, may move to the closest space ahead containing a racer, token, counter, or point.",
  ),
  adventurer: custom(
    "adventurer",
    "Adventurer",
    1,
    "Mandatory",
    "Instead of your turn, roll 1d12. A 1 moves you to the finish; otherwise advance 1.",
  ),
  ahool: custom(
    "ahool",
    "Ahool",
    1,
    "Marked Space",
    "May swap with a racer that ends its turn on a marked space. On a marked space, may swap with any racer.",
  ),
  air_elemental: custom(
    "air_elemental",
    "Air Elemental",
    1,
    "Race Start",
    "Places two air counters at race start. Racers landing on the first return to start; the second sends them to space 15.",
  ),
  alien: custom(
    "alien",
    "Alien",
    1,
    "Mandatory · Marked Space",
    "On a marked space, move all racers to the space directly in front of you.",
  ),
  alligator: custom(
    "alligator",
    "Alligator",
    1,
    "Share Space",
    "On a shared space, may destroy the other racer, then roll 1d4 and advance that many spaces.",
  ),
  allosaurus: custom(
    "allosaurus",
    "Allosaurus",
    1,
    "Passive",
    "Whenever another racer moves 4 spaces forward or back for any reason, you move 4 spaces the same way.",
  ),
  amazon: custom(
    "amazon",
    "Amazon",
    1,
    "Instead of Turn",
    "Instead of your turn, advance 5 spaces.",
  ),
  amphisbaena: custom(
    "amphisbaena",
    "Amphisbaena",
    2,
    "Passive",
    "May destroy a racer directly in front of or behind your space.",
  ),
  android: custom(
    "android",
    "Android",
    2,
    "Mandatory",
    "Instead of your turn, advance 1, then 2, 3, 4, and 5 spaces on successive turns; afterwards always advance 5.",
  ),
  angel: custom(
    "angel",
    "Angel",
    2,
    "Race Start",
    "Places five aura counters at race start. Landing on one advances you 2 spaces or another racer 1 space.",
  ),
  ant: custom(
    "ant",
    "Ant",
    2,
    "Instead of Turn",
    "Instead of your turn, roll 1d4 plus 1 and advance the result.",
  ),
  apparition: custom(
    "apparition",
    "Apparition",
    2,
    "Start of Turn",
    "At the start of your turn, may advance 1 space for each racer in front of you.",
  ),
  archer: custom(
    "archer",
    "Archer",
    2,
    "Passive",
    "May destroy a racer exactly 3 spaces ahead, then advance 1 space.",
  ),
  archivist: custom(
    "archivist",
    "Archivist",
    2,
    "Instead of Turn",
    "Instead of your turn, roll 1d10. A 9 or 10 does not advance; otherwise advance the number rolled.",
  ),
  argus: custom(
    "argus",
    "Argus",
    2,
    "Mandatory",
    "Racers cannot move past Argus unless they start on his space or use a non-roll ability. Sharing with two or more racers at turn start loses the turn.",
  ),
  aristocrat: custom(
    "aristocrat",
    "Aristocrat",
    2,
    "Mandatory · Share Space",
    "Starts the race with 5 points. On a shared space, lose 1 point and move back 1 space.",
  ),
  armadillo: custom(
    "armadillo",
    "Armadillo",
    3,
    "Mandatory · Share Space",
    "Cannot be destroyed. On a shared space, advance 2 spaces.",
  ),
  assassin: custom(
    "assassin",
    "Assassin",
    3,
    "Pre-Race",
    "After the draft and before the first race, may destroy one racer without a replacement.",
  ),
  astronaut: custom(
    "astronaut",
    "Astronaut",
    3,
    "Mandatory",
    "Instead of your turn, roll 3d20 and advance the total. Finishing on the first or second turn does not place.",
  ),
  atlas: custom(
    "atlas",
    "Atlas",
    3,
    "Mandatory",
    "Starts at space 22, advances 1 instead of rolling, can never go behind 22, and is never considered the leader.",
  ),
  baker: custom(
    "baker",
    "Baker",
    3,
    "Mandatory · Share Space · Marked Space",
    "Starts with 10 food counters. A shared space spends one to advance 1; a marked space gives one to another player.",
  ),
  banshee: custom(
    "banshee",
    "Banshee",
    3,
    "Start of Turn",
    "At the start of your turn, may move any racer to the space directly behind Banshee.",
  ),
  bard: custom(
    "bard",
    "Bard",
    3,
    "Passive",
    "Whenever any player rolls a 6, may advance 1 space.",
  ),
  baron: custom(
    "baron",
    "Baron",
    3,
    "Mandatory · Marked Space · Share Space",
    "On a marked space, gain 1 point and advance 1. On a shared space, lose 1 point and move back 1.",
  ),
  baronet: custom(
    "baronet",
    "Baronet",
    4,
    "Mandatory · Marked Space · Share Space",
    "On a marked space, lose 1 point and move back 1. On a shared space, gain 1 point and advance 1.",
  ),
  basilisk: custom(
    "basilisk",
    "Basilisk",
    4,
    "Share Space",
    "On a shared space, may destroy every other racer there and advance 5 spaces per racer destroyed.",
  ),
  bear: custom(
    "bear",
    "Bear",
    4,
    "Mandatory",
    "Places 12 food counters on the board at race start. Landing on one collects it; another player landing on one removes it.",
  ),
  beetle: custom(
    "beetle",
    "Beetle",
    4,
    "Share Space",
    "On a shared space, may roll 1d4 and advance that many spaces.",
  ),
  behemoth: custom(
    "behemoth",
    "Behemoth",
    4,
    "Mandatory",
    "Instead of your turn, roll 1d10 minus 1 and advance the result. Battles use the same 1d10 minus 1.",
  ),
  beipiaosaurus: custom(
    "beipiaosaurus",
    "Beipiaosaurus",
    4,
    "Passive",
    "Whenever another racer moves 2 spaces forward or back for any reason, you move 2 spaces the same way.",
  ),
  bigfoot: custom(
    "bigfoot",
    "Bigfoot",
    4,
    "Mandatory",
    "All other racers start at space 15 if they are not already elsewhere. You add 6 to all of your die rolls.",
  ),
  birds_of_paradise: custom(
    "birds_of_paradise",
    "Birds of Paradise",
    4,
    "Race Start",
    "At race start, roll 1d12 and start on the space equal to the roll.",
  ),
  blob: custom(
    "blob",
    "Blob",
    4,
    "Mandatory · Share Space",
    "On a shared space, place a Blob counter two spaces ahead of that racer; placing all five moves you to the finish.",
  ),
  bouncer: custom(
    "bouncer",
    "Bouncer",
    5,
    "Share Space",
    "On a shared space, the other racer moves back 3 spaces or rolls 1d6 and moves back that much.",
  ),
  bounty_hunter: custom(
    "bounty_hunter",
    "Bounty Hunter",
    5,
    "Race Start",
    "At race start, choose a player. Sharing with their racer moves you to the finish and them to start.",
  ),
  bride: custom(
    "bride",
    "Bride",
    5,
    "Share Space",
    "On a shared space with a male racer, move to space 15; otherwise advance 2 spaces.",
  ),
  brownie: custom(
    "brownie",
    "Brownie",
    5,
    "Mandatory",
    "Instead of your turn, advance 1 space. Reaching or passing space 8 moves you to the finish.",
  ),
  bunny: custom(
    "bunny",
    "Bunny",
    5,
    "Instead of Turn",
    "Instead of your turn, advance 3 spaces.",
  ),
  bunyip: custom(
    "bunyip",
    "Bunyip",
    5,
    "Marked Space",
    "On a marked space, may move all other racers back 3 spaces.",
  ),
  burning_man: custom(
    "burning_man",
    "Burning Man",
    5,
    "Mandatory",
    "Starts on space 8. If any racer passes Burning Man, you lose the race and leave the board for the rest of the race.",
  ),
  butcher: custom(
    "butcher",
    "Butcher",
    5,
    "Mandatory · Share Space",
    "On a shared space, destroy the other racer, advance 1 space, and gain a food counter.",
  ),
  butterfly: custom(
    "butterfly",
    "Butterfly",
    5,
    "Instead of Turn",
    "Instead of your turn, roll 1d4 plus 3 and advance the result.",
  ),
  canary: newCard(
    "canary",
    "Canary",
    6,
    "Passive",
    "Canary has the ability of the racer currently in the lead.",
  ),
  caterpillar: newCard(
    "caterpillar",
    "Caterpillar",
    6,
    "Conditional",
    "On or past space 15, may roll 1d4 plus 3 instead of taking a turn.",
  ),
  cecaelia: newCard(
    "cecaelia",
    "Cecaelia",
    6,
    "Mandatory",
    "When any player rolls a 3, advance 4; when any player rolls a 5, move back 4.",
  ),
  centipede: newCard(
    "centipede",
    "Centipede",
    6,
    "Instead of Turn",
    "Roll 1d20 and advance half the total; on a 1, lose the race.",
  ),
  chameleon: newCard(
    "chameleon",
    "Chameleon",
    6,
    "Race Start",
    "Draw two racer cards, keep one ability, and discard the other.",
  ),
  chaos: newCard(
    "chaos",
    "Chaos",
    6,
    "Marked Space",
    "On a marked space, may have every player pass their racer card to the right.",
  ),
  chef: newCard(
    "chef",
    "Chef",
    7,
    "Mandatory · Share Space · Marked Space",
    "Starts with 10 food counters; gives one to a sharer and loses one on a marked space.",
  ),
  chief: newCard(
    "chief",
    "Chief",
    7,
    "Passive",
    "Whenever you roll a 2, you may reroll that die.",
  ),
  chicken: newCard(
    "chicken",
    "Chicken",
    7,
    "Mandatory · Share Space",
    "Instead of your turn, roll 1d8; on a shared space, move back 1.",
  ),
  chihuahua: newCard(
    "chihuahua",
    "Chihuahua",
    7,
    "Race Start · Share Space",
    "Gives each player an ankle counter; destroys sharing racers that still have one.",
  ),
  chimera: newCard(
    "chimera",
    "Chimera",
    7,
    "Battle",
    "Always battles with 1d10; win to advance 3, lose to go back 3 while the opponent advances 3.",
  ),
  chinese_dragon: newCard(
    "chinese_dragon",
    "Chinese Dragon",
    7,
    "Instead of Turn",
    "May move any other racer to space 12.",
  ),
  chupacabra: newCard(
    "chupacabra",
    "Chupacabra",
    7,
    "Start of Turn · Share Space",
    "Advances 1 per capture counter; sharing places a capture counter and moves it back 1.",
  ),
  cicada: newCard(
    "cicada",
    "Cicada",
    7,
    "Instead of Turn",
    "If at least 16 spaces from the finish, may advance 15 but loses the next 4 turns.",
  ),
  cleric: newCard(
    "cleric",
    "Cleric",
    7,
    "Passive",
    "When 3 or more racers share a space, may advance 10 and move one of them back 3.",
  ),
  clone: newCard(
    "clone",
    "Clone",
    8,
    "Mandatory",
    "Starts with two clone tokens and rolls for each; only the token that finishes is removed.",
  ),
  clown: newCard(
    "clown",
    "Clown",
    8,
    "End of Turn",
    "At end of turn, switch cards with any opponent other than the player who gave you Clown.",
  ),
  clownfish: newCard(
    "clownfish",
    "Clownfish",
    8,
    "End of Turn · Share Space",
    "At end of turn, switch cards with a racer sharing your space, then advance 1.",
  ),
  cobra: newCard(
    "cobra",
    "Cobra",
    8,
    "Mandatory",
    "Destroys any racer exactly two spaces ahead and advances by that racer's replacement cost.",
  ),
  cockroach: newCard(
    "cockroach",
    "Cockroach",
    8,
    "Share Space",
    "May roll 1d10 and advance; if that puts you in the lead, lose your next turn.",
  ),
  cocoon: newCard(
    "cocoon",
    "Cocoon",
    8,
    "Passive",
    "Starts on space 15, never advances on its turn, and advances 4 whenever passed.",
  ),
  conch: newCard(
    "conch",
    "Conch",
    8,
    "Race Start",
    "Rolls 1d8 at race start and begins on the rolled space.",
  ),
  conjurer: newCard(
    "conjurer",
    "Conjurer",
    8,
    "Passive",
    "May reroll the first roll of your turn, but must keep the new roll.",
  ),
  cop: newCard(
    "cop",
    "Cop",
    9,
    "Mandatory",
    "Gives speeding tickets to players who pass, follows behind them, and may be paid to clear tickets.",
  ),
  cowgirl: newCard(
    "cowgirl",
    "Cowgirl",
    9,
    "Passive",
    "Whenever any player rolls a 2, may advance 1 space.",
  ),
  coyote: newCard(
    "coyote",
    "Coyote",
    9,
    "Mandatory · Share Space · Marked Space",
    "Gains food on a share when at 5 or less; loses food on a marked space.",
  ),
  cricket: newCard(
    "cricket",
    "Cricket",
    9,
    "Instead of Turn",
    "May roll 1d4 plus 2 and advance the result.",
  ),
  crocodile: newCard(
    "crocodile",
    "Crocodile",
    9,
    "Share Space",
    "May destroy a sharing racer, then roll 1d6 and advance.",
  ),
  crusader: newCard(
    "crusader",
    "Crusader",
    9,
    "Battle",
    "Wins a point in battle; loses a point to the opponent on a loss.",
  ),
  cthulhu: newCard(
    "cthulhu",
    "Cthulhu",
    9,
    "Mandatory",
    "Every player must finish an extra time; after another racer finishes, may advance 6 instead of taking a turn.",
  ),
  cultist: newCard(
    "cultist",
    "Cultist",
    9,
    "Mandatory",
    "Other racers must land on the finish exactly or overshoot and move backward for the rest of their movement.",
  ),
  cupid: newCard(
    "cupid",
    "Cupid",
    9,
    "Passive",
    "Whenever a male and female racer share a space, may advance 5 spaces.",
  ),
  cyborg: newCard(
    "cyborg",
    "Cyborg",
    10,
    "Mandatory",
    "Alternates rolling 1d6 minus 1 with advancing 4 on the following turn.",
  ),
  cyclops: newCard(
    "cyclops",
    "Cyclops",
    10,
    "Mandatory",
    "Advances 7 whenever a 1 is rolled; on its turn it only advances after rolling a 1.",
  ),
  dalmatian: newCard(
    "dalmatian",
    "Dalmatian",
    10,
    "Mandatory",
    "Never advances normally; adds 2d20 to its race total and finishes at 101.",
  ),
  dame: newCard(
    "dame",
    "Dame",
    10,
    "Mandatory · Share Space",
    "On a share with a male racer, advances to the closest marked space ahead; otherwise advances 1.",
  ),
  dancing_hut: newCard(
    "dancing_hut",
    "Dancing Hut",
    10,
    "Mandatory · Share Space",
    "On a share, a chosen player guesses a number; a correct guess advances them, otherwise the Hut advances.",
  ),
  daredevil: newCard(
    "daredevil",
    "Daredevil",
    10,
    "Mandatory",
    "Instead of your turn, roll 1d4 and advance; placing scores triple points.",
  ),
  dark_elf: newCard(
    "dark_elf",
    "Dark Elf",
    10,
    "Mandatory",
    "Instead of your turn, roll 1d12 and advance only if the result is odd.",
  ),
  dealer: newCard(
    "dealer",
    "Dealer",
    10,
    "Mandatory",
    "Instead of your turn, discard the top racer card and advance twice its cost.",
  ),
  death_worm: newCard(
    "death_worm",
    "Death Worm",
    10,
    "Battle",
    "Wins by destroying the opponent and advancing their cost; loses by letting them advance their cost.",
  ),

  // Fan cards from pages 11-20 (scaffolded, abilities not implemented yet)
  delivery_woman: laterCard(
    "delivery_woman",
    "Delivery Woman",
    11,
    "Marked Space",
    "MARKED SPACE: Remove one of your 4 package counters from the game. At end of race, if you have no package counters left, gain 4 points.",
  ),
  demon: laterCard(
    "demon",
    "Demon",
    11,
    "Passive",
    "Choose any player. During that player's next turn, their die rolls are reduced by '1'.",
  ),
  detective: laterCard(
    "detective",
    "Detective",
    11,
    "Race Start",
    "RACE START: Instead of your turn, you may advance 1 or 2 spaces. At the start of the race place the three clue counters onto the board at least 5 spaces apart. When you share a space with a clue token, remove it from the board. If there are no clue tokens left on the board, move to finish.",
  ),
  devil: laterCard(
    "devil",
    "Devil",
    11,
    "Start Of Turn",
    "START OF TURN: You may choose a racer. Until the start of your next turn, that racer subtracts 2 from all of their die rolls. The racer moves backwards if their roll goes below zero.",
  ),
  djinn: laterCard(
    "djinn",
    "Djinn",
    11,
    "Race Start",
    "RACE START: Give each player a wish counter. Each player may spend their counter to advance 4 spaces at the start of their turn and you advance 2 spaces. You gain 1 point at the end of the race for each wish not spent.",
  ),
  doctor: laterCard(
    "doctor",
    "Doctor",
    11,
    "Passive",
    "You may prevent any racer from being destroyed. If you do, advance 7 spaces. SHARE SPACE: Advance 2 spaces.",
  ),
  doomsayer: laterCard(
    "doomsayer",
    "Doomsayer",
    11,
    "Start Of Turn",
    "START OF TURN: You may choose a racer and number. If that racer rolls that number on their next turn, they are destroyed and you advance 5 spaces.",
  ),
  doppleganger: laterCard(
    "doppleganger",
    "Doppleganger",
    11,
    "Mandatory",
    "MANDATORY: At the start of your turn, choose any racer. You gain that racer's ability and sex until the start of your next turn.",
  ),
  dragon: laterCard(
    "dragon",
    "Dragon",
    11,
    "Start Of Turn",
    "START OF TURN: You may move the leading racer back 3 spaces. If there is a tie, all tied players move back.",
  ),
  dr_jeckyll: laterCard(
    "dr_jeckyll",
    "Dr. Jeckyll",
    12,
    "Passive",
    'Whenever Dr. Jeckyll is past or is on space 15, he has the ability: "Instead of your turn, you may advance 4 spaces. If you\'re ever behind space 15, you lose this ability."',
  ),
  druid: laterCard(
    "druid",
    "Druid",
    12,
    "Passive",
    "Whenever another racer uses a non-mandatory ability, you may advance 1 space.",
  ),
  duchess: laterCard(
    "duchess",
    "Duchess",
    12,
    "Race Start",
    "RACE START: Place 6 points on this racer. Whenever a racer ends a turn on a marked space, give them a point from this card. At the end of the race, you keep all points left on this card.",
  ),
  dude: laterCard(
    "dude",
    "Dude",
    12,
    "Passive",
    'Whenever a player rolls a "5," you may advance 1 space.',
  ),
  dudette: laterCard(
    "dudette",
    "Dudette",
    12,
    "Passive",
    'Whenever a player rolls a "1," you may advance 1 space.',
  ),
  duke: laterCard(
    "duke",
    "Duke",
    12,
    "Race Start",
    "RACE START: Place 6 points onto the board. If you share a space with a point, gain that point. If another player shares a space with a point, remove it from the board.",
  ),
  eagle: laterCard(
    "eagle",
    "Eagle",
    12,
    "Mandatory",
    "MANDATORY: Instead of your turn, you roll the 1d20 and advance that many spaces. On your next turn, roll the 1d20 and move backwards that many spaces.",
  ),
  earth_elemental: laterCard(
    "earth_elemental",
    "Earth Elemental",
    12,
    "Race Start",
    "RACE START: Place the two earth counters at least 6 spaces apart. If you share a space with an earth counter, move to finish.",
  ),
  easter_bunny: laterCard(
    "easter_bunny",
    "Easter Bunny",
    12,
    "Race Start",
    "RACE START: At the start of the race, place an egg counter onto the board. If you share a space with the egg counter, roll 1d6 and gain that many points. If another player shares a space with the egg counter, they gain 1 point.",
  ),
  echo: laterCard(
    "echo",
    "Echo",
    13,
    "Mandatory",
    "MANDATORY: Whenever the player to your right moves, you move as well (forward and backward).",
  ),
  elf: laterCard(
    "elf",
    "Elf",
    13,
    "Mandatory",
    "MANDATORY: Instead of your turn, roll 1d12 and advance the result if it is even. Otherwise, you do not advance.",
  ),
  elpis: laterCard(
    "elpis",
    "Elpis",
    13,
    "Start Of Turn",
    "START OF TURN: At the start of your turn, if Elpis is in last place, you may advance 2 spaces.",
  ),
  emperor: laterCard(
    "emperor",
    "Emperor",
    13,
    "Battle",
    "BATTLE: You battle with the 1d10. WIN: Advance a number of spaces equal to the difference between your battle roll and the opponent's battle roll. LOSE: Opponent advances 2 spaces.",
  ),
  ettin: laterCard(
    "ettin",
    "Ettin",
    13,
    "Mandatory",
    "MANDATORY: Instead of your turn, you alternate turns rolling 1d10 minus 1 and 1d6 plus 1. You start your movement with 1d10 minus 1.",
  ),
  executioner: laterCard(
    "executioner",
    "Executioner",
    13,
    "Mandatory",
    "MANDATORY SHARE SPACE: The race or racers sharing a space with Executioner lose all their abilities until the start of your next turn and then each of them move back 1 space.",
  ),
  fairy: laterCard(
    "fairy",
    "Fairy",
    13,
    "Share Space",
    "SHARE SPACE: You may advance 3 spaces.",
  ),
  familiar: laterCard(
    "familiar",
    "Familiar",
    13,
    "Passive",
    "As long as Familiar hasn't raced alone, she participates in all of your races with your other chosen racer. Use the Familiar token until Familiar races alone. You can only place once.",
  ),
  famine: laterCard(
    "famine",
    "Famine",
    13,
    "Race Start",
    "RACE START: At the start of the race, each other player loses 2 points.",
  ),
  bed_bug: laterCard(
    "bed_bug",
    "Bed Bug",
    14,
    "Passive",
    "Whenever another racer shares a space with a bed bug counter, you advance 1 space. SHARE SPACE: Place a bed bug counter directly in front of you and advance 2 spaces.",
  ),
  bee: laterCard(
    "bee",
    "Bee",
    14,
    "Share Space",
    "SHARE SPACE: The player you share a space with rolls 1d6. On an even result, destroy Bee and the racer you share a space with and then advance 5 spaces. On an odd roll, advance the result.",
  ),
  farmer: laterCard(
    "farmer",
    "Farmer",
    14,
    "Race Start",
    "RACE START: At the start of the race, place two crops counters at least 8 spaces apart. If you share a space with a crop counter, you may advance 7 spaces. If another racer shares a space with a crop counter, they advance 1 space.",
  ),
  farm_girl: laterCard(
    "farm_girl",
    "Farm Girl",
    14,
    "Race Start",
    "RACE START: At the start of the race, place two crops counters at least 5 spaces apart. If you share a space with a crop counter, you may advance 4 spaces. If another racer shares a space with a crop counter, they advance 1 space.",
  ),
  father_time: laterCard(
    "father_time",
    "Father Time",
    14,
    "Mandatory",
    "MANDATORY: At the start of your turn remove one of your seven time tokens from the game. When you remove the last time token, move to finish.",
  ),
  faun: laterCard(
    "faun",
    "Faun",
    14,
    "Passive",
    "Whenever a racer passes Faun, you may have them move back 1 space. If that racer then shares a space with Faun, you may have them move back 3 spaces.",
  ),
  fire_elemental: laterCard(
    "fire_elemental",
    "Fire Elemental",
    14,
    "Passive",
    "At the start of the race place 5 fire counters onto the board. If another racer shares a space with a fire counter, destroy that racer and you advance 2 spaces.",
  ),
  flea: laterCard(
    "flea",
    "Flea",
    14,
    "Mandatory",
    "MANDATORY: Instead of your turn, roll 1d4 minus 1. MARKED SPACE: Advance 14 spaces.",
  ),
  fly: laterCard(
    "fly",
    "Fly",
    14,
    "Mandatory",
    "MANDATORY: Instead of your turn, roll 1d10 and advance the result if it is odd. Otherwise, you do not advance.",
  ),
  frankenstein: laterCard(
    "frankenstein",
    "Frankenstein",
    15,
    "Mandatory",
    "MANDATORY: Frankenstein starts at finish and moves toward start. You are never considered to be in the lead. As soon as a racer passes you or you pass a racer, roll a 1d6 and move towards finish, then you lose this power.",
  ),
  franklin: laterCard(
    "franklin",
    "Franklin",
    15,
    "Mandatory",
    "MANDATORY: At the start of race, place the kite token on space 2. On your turn, advance the kite token 2 spaces. If you share a space with the kite token, move the kite token back 4 spaces. When the kite token reaches finish, move to finish.",
  ),
  frog: laterCard(
    "frog",
    "Frog",
    15,
    "Mandatory",
    "MANDATORY: Instead of your turn, roll 1d12 and advance the result if it is even. Otherwise, you advance 1 space.",
  ),
  frost_giant: laterCard(
    "frost_giant",
    "Frost Giant",
    15,
    "Mandatory",
    "MANDATORY: All racers behind you must subtract 1 from all of their die rolls.",
  ),
  gaia: laterCard(
    "gaia",
    "Gaia",
    15,
    "Instead Of Turn",
    "INSTEAD OF TURN: You may move to the space directly in front of the current leader's space.",
  ),
  gangster: laterCard(
    "gangster",
    "Gangster",
    15,
    "Passive",
    "Instead of your turn you may, roll 1d6 and 1d8 and advance the result of the lowest roll (only that die triggers abilities).",
  ),
  gargoyle: laterCard(
    "gargoyle",
    "Gargoyle",
    15,
    "Start Of Turn",
    "START OF TURN: If Gargoyle is in the lead, you lose your turn. Otherwise, instead of your turn you may roll 1d6 and double the result.",
  ),
  geek: laterCard(
    "geek",
    "Geek",
    15,
    "Mandatory",
    "MANDATORY: Instead of your turn. roll 1d20. On a 20, move to finish and get double the points for placing. Otherwise, advance 3 spaces.",
  ),
  geisha: laterCard(
    "geisha",
    "Geisha",
    15,
    "Mandatory",
    "MANDATORY: No male racer may pass you unless they roll a 5 or 6 or use a non-die rolling ability. If they do not roll a 5 or 6, they move until they are directly behind you instead.",
  ),
  general: laterCard(
    "general",
    "General",
    16,
    "Passive",
    "As long as General has not raced, each of your racers begin their race on space 3 instead of their normal starting space.",
  ),
  genghis_khan: laterCard(
    "genghis_khan",
    "Genghis Khan",
    16,
    "Passive",
    "Instead of your turn, you may roll 3d12 and advance the result of the lowest roll (only that die triggers abilities).",
  ),
  genie: laterCard(
    "genie",
    "Genie",
    16,
    "Race Start",
    "RACE START: Give each player a wish counter. Each player may spend their wish to advance 6 spaces at the start of their turn and you advance 4 spaces. You gain 1 point at the end of the race for each wish not spent.",
  ),
  ghost: laterCard(
    "ghost",
    "Ghost",
    16,
    "Passive",
    "Whenever Ghost is directly behind a racer, you may advance to the space directly in front of that racer.",
  ),
  ghoul: laterCard(
    "ghoul",
    "Ghoul",
    16,
    "Passive",
    'Whenever a player rolls a "1," you may advance 1 space and that player does not advance for their turn.',
  ),
  giant: laterCard(
    "giant",
    "Giant",
    16,
    "Instead Of Turn",
    "INSTEAD OF TURN: You may advance 8 spaces. Afterwards, if you're in first place, you lose your next turn.",
  ),
  gilgamesh: laterCard(
    "gilgamesh",
    "Gilgamesh",
    16,
    "Instead Of Turn",
    "INSTEAD OF TURN: You may advance 12 spaces as long as you're at least 13 spaces away from finish. If you do, on Gilgamesh's next turn, you must roll 1d6 and move back that many spaces.",
  ),
  gladiator: laterCard(
    "gladiator",
    "Gladiator",
    16,
    "Battle",
    "BATTLE: WIN: You advance 2 spaces. LOSE: The opponent advances 2 spaces.",
  ),
  gnome: laterCard(
    "gnome",
    "Gnome",
    17,
    "Mandatory",
    "MANDATORY: Gnome advances at half of your die roll (rounded up). SHARE SPACE: Advance 7 spaces.",
  ),
  goblin: laterCard(
    "goblin",
    "Goblin",
    17,
    "Passive",
    "Goblin halves all of his battle rolls. WIN: Advance 8 spaces. LOSE: Opponent advances 1 space.",
  ),
  golem: laterCard(
    "golem",
    "Golem",
    17,
    "Instead Of Turn",
    "INSTEAD OF TURN: Instead of your turn, you may have each other player roll a die. You advance the highest number rolled and the player that rolled the highest number does nothing (on a tie you only advance once and neither player advances). All other players that rolled advance the number that they rolled.",
  ),
  gorilla: laterCard(
    "gorilla",
    "Gorilla",
    17,
    "Mandatory",
    'MANDATORY: Instead of your turn, roll 2d6 and advance the total unless you roll doubles or both numbers are "5" or more.',
  ),
  grandma: laterCard(
    "grandma",
    "Grandma",
    17,
    "Race Start",
    "RACE START: At the start of the race, give each player a cookie counter. Any player may spend their cookie counter to reroll a die roll, if they do you advance 4 spaces.",
  ),
  grandpa: laterCard(
    "grandpa",
    "Grandpa",
    17,
    "Passive",
    "If a racer begins their turn, sharing a space with Grandpa, their next die roll for their turn is at minus 5.",
  ),
  grasshopper: laterCard(
    "grasshopper",
    "Grasshopper",
    17,
    "Share Space",
    "SHARE SPACE: Move to the space directly in front of the next racer or racers ahead of you. If there are none, instead advance 1 space.",
  ),
  greek: laterCard(
    "greek",
    "Greek",
    17,
    "Race Start",
    "RACE START: At the start of the race, pick which racer you believe will lose the race (including yourself). If you are correct, gain 3 points.",
  ),
  gremlin: laterCard(
    "gremlin",
    "Gremlin",
    17,
    "Passive",
    "If Gremlin is in the lead or in second place after the first racer places, you move to finish.",
  ),
  grenadier: laterCard(
    "grenadier",
    "Grenadier",
    18,
    "Passive",
    "At the start of your turn, you may roll a die. If you do, place one of the three grenade tokens on the space that many spaces in front of you. Then each racer sharing a space with the token or racer that is within 1 space of the token is destroyed. Then remove the token from the game.",
  ),
  griffin: laterCard(
    "griffin",
    "Griffin",
    18,
    "Passive",
    "Whenever Griffin reaches finish, the female racer closest to the finish, moves to finish. Whenever a female racer reaches finish, you move to finish.",
  ),
  groom: laterCard(
    "groom",
    "Groom",
    18,
    "Share Space",
    "SHARE SPACE: If the racer you share a space with is female, move to space 18. Otherwise, advance 1 spaces.",
  ),
  gunslinger: laterCard(
    "gunslinger",
    "Gunslinger",
    18,
    "Mandatory",
    "MANDATORY: WIN: Destroy the opposing racer and advance to the next space ahead of you with a racer. If there is none, instead advance 5 spaces. LOSE: Destroy this racer and advance 1 space.",
  ),
  gymnast: laterCard(
    "gymnast",
    "Gymnast",
    18,
    "Instead Of Turn",
    "INSTEAD OF TURN: Instead of your turn, you may move to the closest space ahead of you containing another racer, token, counter, or point.",
  ),
  haetae: laterCard(
    "haetae",
    "Haetae",
    18,
    "Start Of Turn",
    "START OF TURN: Choose a player and number. If that player rolls that number on their next turn, they do not advance and you advance 1 space.",
  ),
  harpy: laterCard(
    "harpy",
    "Harpy",
    18,
    "Mandatory",
    "MANDATORY: Whenever any male racers share a space with you, move each of them back 4 spaces and you advance 2 spaces for each racer moved back this way.",
  ),
  headless_horseman: laterCard(
    "headless_horseman",
    "Headless Horseman",
    18,
    "Passive",
    "Instead of your turn, you may advance 6 spaces. If you do, next turn you only advance 2 spaces.",
  ),
  helen_of_troy: laterCard(
    "helen_of_troy",
    "Helen of Troy",
    18,
    "Mandatory",
    "MANDATORY: At the start of the race, choose two racers. Whenever those two racers share a space they must battle. The winner moves to your space. On a tie, you choose the winner. Whenever you share a space with either of those racers, you advance 2 spaces.",
  ),
  hercules: laterCard(
    "hercules",
    "Hercules",
    19,
    "Instead Of Turn",
    "INSTEAD OF TURN: You may roll 3d10 and advance the total. If you do, you lose your next 2 turns, unless you roll 5 or less.",
  ),
  hermes: laterCard(
    "hermes",
    "Hermes",
    19,
    "Start Of Turn",
    "START OF TURN: As long as Hermes in not in second place, you may move to the next racer's space.",
  ),
  hippie: laterCard(
    "hippie",
    "Hippie",
    19,
    "Race Start",
    "RACE START: At the start of the race place 5 flower tokens onto the board each at least 2 spaces apart. Whenever any racer shares a space with a flower token, you advance 1 space.",
  ),
  historian: laterCard(
    "historian",
    "Historian",
    19,
    "Race Start",
    "RACE START: At the start of the race, take the top three racers from the discard pile and put them in any order. In order, you alternate turns having the selected ability.",
  ),
  honey_badger: laterCard(
    "honey_badger",
    "Honey Badger",
    19,
    "Passive",
    "Honey Badger is unaffected by all racer abilities. He cannot be targeted and he is never considered to be sharing a space with another racer.",
  ),
  horse: laterCard(
    "horse",
    "Horse",
    19,
    "Mandatory",
    "MANDATORY: Instead of your turn, roll 1d20 and advance the result if it is even. Otherwise, you do not advance.",
  ),
  horsefly: laterCard(
    "horsefly",
    "Horsefly",
    19,
    "Mandatory",
    "MANDATORY: Instead of your turn, roll 1d10 and advance the result if it is even. Otherwise, you do not advance.",
  ),
  hydra: laterCard(
    "hydra",
    "Hydra",
    19,
    "Mandatory",
    "MANDATORY SHARE SPACE: Place a Hydra token directly in front of that racer (maximum 4). After moving your token, from first to last, move all Hydra tokens. You may only place once.",
  ),
  imp: laterCard(
    "imp",
    "Imp",
    20,
    "Passive",
    "At the start of your turn, you may take the top card of the racer deck and give it to any player (including yourself). That player gains that racer's ability, and loses their current racer ability, until the start of your next turn. Discard the racer card at the start of your next turn.",
  ),
  invisible_man: laterCard(
    "invisible_man",
    "Invisible Man",
    20,
    "Mandatory",
    "MANDATORY: Do not put your racer on the board. On your turn roll 1d6 and write it down. You finish when your numbers total the current number of spaces required to place minus 4. If you did not start the race with Invisible Man, ignore this ability.",
  ),
  it_guy: laterCard(
    "it_guy",
    "IT Guy",
    20,
    "Race Start",
    "RACE START: At the start of the race or when you gain IT Guy, take the on/off counter and place it on the onto its side. SHARE SPACE: Turn the on/off counter to it's other side. At the end of the race if the counter is at the 'ON' position, gain 5 points.",
  ),
  jabberwock: laterCard(
    "jabberwock",
    "Jabberwock",
    20,
    "Passive",
    "Whenever a number above 6 or below 1 is rolled, move to finish.",
  ),
  jack_frost: laterCard(
    "jack_frost",
    "Jack Frost",
    20,
    "Mandatory",
    "MANDATORY: All racers in front of you must subtract 1 from all of their die rolls.",
  ),
  jester: laterCard(
    "jester",
    "Jester",
    20,
    "Mandatory",
    "MANDATORY: Instead of your turn, roll 3d6. Advance 2 different racers for two of the die rolls and another racer backwards for the third die roll (this may include you). If you roll trips, you advance the total instead.",
  ),
  joker: laterCard(
    "joker",
    "Joker",
    20,
    "Mandatory",
    "MANDATORY: Instead of your turn, roll 3d6. Advance 1 racer for one of the die rolls and two racers backward for the other two dice (this may include you). If you roll trips, move three racers backwards for each die instead.",
  ),
  juggernaut: laterCard(
    "juggernaut",
    "Juggernaut",
    20,
    "Passive",
    "Whenever Juggernaut triggers an ability he may cancel that ability and advance 2 spaces instead.",
  ),

  // Fan cards from pages 21-30
  kappa: nextCard(
    "kappa",
    "Kappa",
    21,
    "Mandatory",
    "When Kappa flips in the draft, discard face-up racers and flip five new cards; gaining Kappa mid-game advances 5.",
  ),
  king: nextCard(
    "king",
    "King",
    21,
    "Mandatory",
    "Instead of your turn, advance 1 space; when any player rolls a 1 or 2, advance 5 spaces.",
  ),
  king_henry: nextCard(
    "king_henry",
    "King Henry",
    21,
    "Share Space",
    "If the racer you share a space with is female, destroy that racer and advance 2; otherwise advance 1.",
  ),
  knight: nextCard(
    "knight",
    "Knight",
    21,
    "Mandatory",
    "Wins all battles without rolling, advances 1 whenever a battle occurs, and forces racers who share a space to battle.",
  ),
  kobold: nextCard(
    "kobold",
    "Kobold",
    21,
    "Battle",
    "Instead of your turn, roll 1d6 and move half (rounded up); win to advance 10, lose to advance 1 and let the opponent advance 2.",
  ),
  kraken_2: nextCard(
    "kraken_2",
    "Kraken",
    21,
    "Mandatory",
    "When racers are exactly 5 or 6 spaces ahead, may move them to Kraken's space and advance 2.",
  ),
  lady: nextCard(
    "lady",
    "Lady",
    21,
    "Passive",
    "When a male racer passes Lady, she moves to the closest marked space ahead of him; when she passes a male, he moves to the closest marked space behind her.",
  ),
  ladybug: nextCard(
    "ladybug",
    "Ladybug",
    21,
    "Share Space",
    "When sharing a space, may roll 1d8 and advance that many spaces.",
  ),
  lamia: nextCard(
    "lamia",
    "Lamia",
    21,
    "Race Start",
    "At race start, steal 1 point from each player; return it when sharing their space, or advance 3 if already returned.",
  ),
  leech: nextCard(
    "leech",
    "Leech",
    22,
    "Race Start",
    "At race start or when gained mid-game, select a player; Leech advances the same number of spaces that player advances on their turn instead of moving normally.",
  ),
  leprechaun: nextCard(
    "leprechaun",
    "Leprechaun",
    22,
    "Mandatory",
    "Starts with the pot of gold; can give it away on a shared space, take it back on a marked space, and any player may trade it for 3 points at race end.",
  ),
  leviathan: nextCard(
    "leviathan",
    "Leviathan",
    22,
    "Start Of Turn",
    "May move all racers within 3 spaces to Leviathan's space.",
  ),
  lich: nextCard(
    "lich",
    "Lich",
    22,
    "Mandatory",
    "Racers that start their turn on Lich's space move at half for their entire turn (rounded up), including non-die abilities.",
  ),
  lincoln: nextCard(
    "lincoln",
    "Lincoln",
    22,
    "Mandatory",
    "Instead of your turn, roll 4d20 and advance the lowest roll; only that die triggers abilities.",
  ),
  lion: nextCard(
    "lion",
    "Lion",
    22,
    "Mandatory",
    "At race start, place 4 food counters on separate spaces; gain one by sharing its space, and remove one when another player shares it.",
  ),
  loki: nextCard(
    "loki",
    "Loki",
    22,
    "Battle",
    "When two racers share a space, may have them battle; chooses the winner on a tie. Winner advances 1, loser is destroyed, then Loki advances 2.",
  ),
  mad_scientist: nextCard(
    "mad_scientist",
    "Mad Scientist",
    22,
    "Mandatory",
    "Instead of your turn, roll 1d100 and advance only if the result is 25 or lower.",
  ),
  maggot: nextCard(
    "maggot",
    "Maggot",
    22,
    "Race Start",
    "At race start, return a racer from the discard pile to use as your racer, then discard this race.",
  ),
  mammoth: nextCard(
    "mammoth",
    "Mammoth",
    23,
    "Mandatory",
    "Instead of your turn, roll 3d6 and advance the total; Mammoth must reach the finish twice to place.",
  ),
  man_eating_plant: nextCard(
    "man_eating_plant",
    "Man Eating Plant",
    23,
    "Mandatory",
    "Destroy racers in the space directly ahead and advance 2 for each racer destroyed.",
  ),
  mania: nextCard(
    "mania",
    "Mania",
    23,
    "Mandatory",
    "Mania's start is the finish and her finish is the start; racers passing her move back 1, and she advances 1 when passing a racer.",
  ),
  manticore: nextCard(
    "manticore",
    "Manticore",
    23,
    "Battle",
    "Win to gain a point and advance 1; lose to let the opponent gain a point and advance 1.",
  ),
  martial_artist: nextCard(
    "martial_artist",
    "Martial Artist",
    23,
    "Passive",
    "During your turn, spaces occupied by racers do not count as spaces.",
  ),
  martian: nextCard(
    "martian",
    "Martian",
    23,
    "Marked Space",
    "On a marked space, move all racers to the space directly behind you.",
  ),
  mathematician: nextCard(
    "mathematician",
    "Mathematician",
    23,
    "Mandatory",
    "Instead of your turn, roll 1d20, 1d10, and 1d6; advance 1d20 minus 1d10 plus 1d6.",
  ),
  maverick: nextCard(
    "maverick",
    "Maverick",
    23,
    "Start Of Turn",
    "Predict your roll; a correct prediction moves triple the number, an incorrect one moves half (rounded up).",
  ),
  mecha: nextCard(
    "mecha",
    "Mecha",
    23,
    "Mandatory",
    "Instead of your turn, roll 1d100; advance 1 on 50 or lower, otherwise advance 6.",
  ),
  medic: nextCard(
    "medic",
    "Medic",
    24,
    "Passive",
    "May prevent any racer from being destroyed and advance 5 when doing so; sharing a space advances 1.",
  ),
  medusa: nextCard(
    "medusa",
    "Medusa",
    24,
    "Share Space",
    "Racers sharing a space with Medusa lose their next turn.",
  ),
  merchant: nextCard(
    "merchant",
    "Merchant",
    24,
    "Instead Of Turn",
    "Instead of your turn, may switch spaces with any racer.",
  ),
  mermaid: nextCard(
    "mermaid",
    "Mermaid",
    24,
    "Start Of Turn",
    "May move all male racers back 2 spaces and advance 1.",
  ),
  midas: nextCard(
    "midas",
    "Midas",
    24,
    "Mandatory",
    "Sharing a space gives each racer a gold counter; Midas adds 1 to his rolls per opponent gold counter, and opponents add 1 per gold counter they have.",
  ),
  mindflayer: nextCard(
    "mindflayer",
    "Mindflayer",
    24,
    "Battle",
    "Win to advance 1, destroy the opponent, and gain their ability (losing any previous one); lose to let the opponent advance 1.",
  ),
  miner: nextCard(
    "miner",
    "Miner",
    24,
    "Race Start",
    "At race start, place 5 gold nugget counters on separate spaces; collected nuggets are worth 2 points for Miner and 1 for opponents.",
  ),
  monk: nextCard(
    "monk",
    "Monk",
    24,
    "Mandatory",
    "Instead of your turn, advance 3; Monk is unaffected by racer abilities, cannot be targeted, and never shares a space.",
  ),
  monkey: nextCard(
    "monkey",
    "Monkey",
    24,
    "Mandatory",
    "Skip each of your turns; whenever a player rolls below a 6, advance 1.",
  ),
  monster: nextCard(
    "monster",
    "Monster",
    25,
    "Mandatory",
    "When sharing a space, each racer chooses to go back 3 or let Monster advance 3; resolve from the left if multiple.",
  ),
  montezuma: nextCard(
    "montezuma",
    "Montezuma",
    25,
    "Battle",
    "Battle with 1d8; win to advance the difference between rolls, lose to let the opponent advance 2.",
  ),
  mora: nextCard(
    "mora",
    "Mora",
    25,
    "Mandatory",
    "Racers sharing Mora's space go back to the last-place racer's space; if Mora is last, they advance 2 and Mora advances 6.",
  ),
  morpheus: nextCard(
    "morpheus",
    "Morpheus",
    25,
    "Start Of Turn",
    "Choose two different numbers; if both are rolled before your next turn, advance 10 spaces at that turn's start.",
  ),
  mother_nature: nextCard(
    "mother_nature",
    "Mother Nature",
    25,
    "Start Of Turn",
    "May advance 1 per male racer ahead or 2 per female racer ahead.",
  ),
  mothman: nextCard(
    "mothman",
    "Mothman",
    25,
    "Passive",
    "Whenever two other racers share a space, may move to that space.",
  ),
  mummy: nextCard(
    "mummy",
    "Mummy",
    25,
    "Race Start",
    "Give each opponent a curse counter; sharing a space removes one, and each remaining curse costs 1 point at race end.",
  ),
  muse: nextCard(
    "muse",
    "Muse",
    25,
    "Race Start",
    "Choose another player; at the start of your turn, advance 4 if that player is in the lead.",
  ),
  napoleon: nextCard(
    "napoleon",
    "Napoleon",
    25,
    "Passive",
    "If you pass any racer, you may destroy that racer.",
  ),
  necromancer: nextCard(
    "necromancer",
    "Necromancer",
    26,
    "Race Start",
    "At race start, return a racer from the discard pile as an additional racer; move Necromancer first each turn, then the returned racer.",
  ),
  necromancer_2: nextCard(
    "necromancer_2",
    "Necromancer",
    26,
    "Instead Of Turn",
    "Instead of your turn, choose any racer, roll 1d6, move that racer back that many spaces, then advance 1.",
  ),
  nightmare: nextCard(
    "nightmare",
    "Nightmare",
    26,
    "Instead Of Turn",
    "May advance 1, 2, or 3 spaces; if Nightmare ever shares a space with 2 or more racers, move to the finish.",
  ),
  nike: nextCard(
    "nike",
    "Nike",
    26,
    "Instead Of Turn",
    "May move to the leader's space, then move all other racers 6 spaces behind you; doing so loses your next turn.",
  ),
  ninja: nextCard(
    "ninja",
    "Ninja",
    26,
    "Mandatory",
    "During your turn, spaces occupied by racers, tokens, counters, or points do not count as spaces.",
  ),
  ninja_2: nextCard(
    "ninja_2",
    "Ninja",
    26,
    "Passive",
    "Whenever a player starts their turn sharing a space with Ninja, may move the same number of spaces they move for their turn.",
  ),
  noble: nextCard(
    "noble",
    "Noble",
    26,
    "Mandatory",
    "At race start, place 3 points on Noble; may spend 1 point to advance 6, and keeps any points left at race end.",
  ),
  nostradamus: nextCard(
    "nostradamus",
    "Nostradamus",
    26,
    "Race Start",
    "Pick a player; if that player places, gain the same points they do in addition to your own placement points.",
  ),
  nuckelavee: nextCard(
    "nuckelavee",
    "Nuckelavee",
    26,
    "Mandatory",
    "Destroy each racer sharing a space with Nuckelavee; they get no replacement racer and race without an ability.",
  ),
  nun: nextCard(
    "nun",
    "Nun",
    27,
    "Share Space",
    "Sharing a space with a male racer advances 3; otherwise advance 1.",
  ),
  nymph: nextCard(
    "nymph",
    "Nymph",
    27,
    "Start Of Turn",
    "May move all male racers ahead of Nymph back 4 spaces.",
  ),
  nyx: nextCard(
    "nyx",
    "Nyx",
    27,
    "Passive",
    "If you pass all opposing racers on your turn, move to the finish; already-finished racers do not count.",
  ),
  odin: nextCard(
    "odin",
    "Odin",
    27,
    "Instead Of Turn",
    "May roll 2d6 and advance the total; doubles or a 7 mean no movement.",
  ),
  odysseus: nextCard(
    "odysseus",
    "Odysseus",
    27,
    "Mandatory",
    "Place the Trojan Horse token at race start; advance it 5 at each of your turn starts. When it finishes, the next player to place skips placing unless it is Odysseus.",
  ),
  ogre: nextCard(
    "ogre",
    "Ogre",
    27,
    "Battle",
    "May battle racers directly ahead; win to advance 3, lose to let the opponent advance 3.",
  ),
  oni: nextCard(
    "oni",
    "Oni",
    27,
    "Battle",
    "May battle racers directly behind; win to advance 3, lose to let the opponent advance 3.",
  ),
  oracle: nextCard(
    "oracle",
    "Oracle",
    27,
    "Passive",
    "Before any player rolls a die, may guess the number; a correct guess advances 1.",
  ),
  orangutan: nextCard(
    "orangutan",
    "Orangutan",
    27,
    "Mandatory",
    "Instead of your turn, roll 2d4 and advance the total unless you roll doubles.",
  ),
  orc: nextCard(
    "orc",
    "Orc",
    28,
    "Battle",
    "Win to move to the closest marked space ahead; lose to let the opponent advance 1.",
  ),
  orcus: nextCard(
    "orcus",
    "Orcus",
    28,
    "Passive",
    "If Orcus places, gain twice the normal points.",
  ),
  outlaw: nextCard(
    "outlaw",
    "Outlaw",
    28,
    "Mandatory",
    "Instead of your turn, roll 2d10 and advance the lowest roll; only that die triggers abilities.",
  ),
  pandora: nextCard(
    "pandora",
    "Pandora",
    28,
    "Race Start",
    "Place the box counter on an empty space; when another racer shares it, all racers return to start except Pandora.",
  ),
  paratrooper: nextCard(
    "paratrooper",
    "Paratrooper",
    28,
    "Race Start",
    "At race start, roll 1d20 and start on that space.",
  ),
  pestilence: nextCard(
    "pestilence",
    "Pestilence",
    28,
    "Race Start",
    "At race start, destroy each opposing racer; any player may give Pestilence 1 point to prevent the effect.",
  ),
  phantom: nextCard(
    "phantom",
    "Phantom",
    28,
    "Instead Of Turn",
    "May advance 3 and move all other racers back 2.",
  ),
  pharaoh: nextCard(
    "pharaoh",
    "Pharaoh",
    28,
    "Marked Space",
    "May move to the space directly in front of the next marked space.",
  ),
  philosopher: nextCard(
    "philosopher",
    "Philosopher",
    28,
    "Passive",
    "Whenever a player attempts a non-mandatory ability, may cancel it and advance 1.",
  ),
  pilgrim: nextCard(
    "pilgrim",
    "Pilgrim",
    29,
    "Passive",
    "Whenever you roll a 1, may reroll that die.",
  ),
  pilot: nextCard(
    "pilot",
    "Pilot",
    29,
    "Race Start",
    "Place the airplane token on space 4; advance it 3 at each of your turn starts, and move to the finish if you share its space.",
  ),
  piranha: nextCard(
    "piranha",
    "Piranha",
    29,
    "Mandatory",
    "Sharing a space destroys the other racer and advances 1; that player replaces it with the first racer of cost 1 or less from the deck.",
  ),
  pirate: nextCard(
    "pirate",
    "Pirate",
    29,
    "Start Of Turn",
    "At the start of your turn, may move any racer to your space.",
  ),
  plumber: nextCard(
    "plumber",
    "Plumber",
    29,
    "Race Start",
    "Place 6 waste counters at least 3 spaces apart; other players move back 2 when sharing one, while Plumber removes it.",
  ),
  pollution: nextCard(
    "pollution",
    "Pollution",
    29,
    "Race Start",
    "Place 5 pollution counters; a player sharing one loses 1 point, then the counter is removed.",
  ),
  poltergeist: nextCard(
    "poltergeist",
    "Poltergeist",
    29,
    "Instead Of Turn",
    "May move all racers to the leader's space, then advance 3.",
  ),
  porcupine: nextCard(
    "porcupine",
    "Porcupine",
    29,
    "Share Space",
    "The racer sharing a space with Porcupine rolls 1d6 and moves back that many spaces.",
  ),
  poseidon: nextCard(
    "poseidon",
    "Poseidon",
    29,
    "Mandatory",
    "At the start of your turn, place two water counters; other racers treat their spaces as 2 spaces and cannot move onto them without enough movement.",
  ),
  postman: nextCard(
    "postman",
    "Postman",
    30,
    "Share Space",
    "Give a sharing racer one of 6 mail counters; at race end, gaining all mail counters awards 6 points and each other racer 1 point per counter.",
  ),
  priest: nextCard(
    "priest",
    "Priest",
    30,
    "Start Of Turn",
    "At the start of your turn, may advance the last-place racer 2 and then advance 1.",
  ),
  prince: nextCard(
    "prince",
    "Prince",
    30,
    "Passive",
    "Whenever a player rolls a 4, may advance 1.",
  ),
  princess: nextCard(
    "princess",
    "Princess",
    30,
    "Passive",
    "Whenever a player rolls a 3, may advance 1.",
  ),
  prisoner: nextCard(
    "prisoner",
    "Prisoner",
    30,
    "Passive",
    "At race start, may choose a racer you previously raced with to race instead of Prisoner.",
  ),
  professor: nextCard(
    "professor",
    "Professor",
    30,
    "Instead Of Turn",
    "Roll 1d12 and 1d6; advance the difference, doubled if the d6 is higher.",
  ),
  prometheus: nextCard(
    "prometheus",
    "Prometheus",
    30,
    "Mandatory",
    "Whenever another racer advances or moves back exactly 1 space for any reason, advance 1.",
  ),
  prophet: nextCard(
    "prophet",
    "Prophet",
    30,
    "Passive",
    "At race start, secretly predict the winner; if correct, move to the finish.",
  ),
  pteranodon: nextCard(
    "pteranodon",
    "Pteranodon",
    30,
    "Passive",
    "Whenever another racer advances or moves back exactly 6 spaces for any reason, advance 6.",
  ),

  // Fan cards from pages 31-42
  puppeteer: latestCard(
    "puppeteer",
    "Puppeteer",
    31,
    "Passive",
    "Until Puppeteer finishes, the first racer to finish scores no points and is removed unless it is Puppeteer.",
  ),
  queen: latestCard(
    "queen",
    "Queen",
    31,
    "Mandatory",
    "Instead of your turn advance 6; whenever any player rolls a 6, move back 4.",
  ),
  quetzalcoatl: latestCard(
    "quetzalcoatl",
    "Quetzalcoatl",
    31,
    "Instead Of Turn",
    "Instead of your turn, move to the closest marked space ahead of the leader.",
  ),
  ra: latestCard(
    "ra",
    "Ra",
    31,
    "Race Start",
    "At race start, draw until two non-mandatory abilities appear and gain both.",
  ),
  rabbi: latestCard(
    "rabbi",
    "Rabbi",
    31,
    "Passive",
    "At the start of your turn, may advance the last-place racer 3 to advance yourself 2.",
  ),
  ranger: latestCard(
    "ranger",
    "Ranger",
    31,
    "Passive",
    "A main-move roll of 1 or 2 becomes 4.",
  ),
  reaper: latestCard(
    "reaper",
    "Reaper",
    31,
    "Instead Of Turn",
    "Instead of your turn, join the leader and roll 1d6; both move back that many.",
  ),
  rebel: latestCard(
    "rebel",
    "Rebel",
    31,
    "Race Start",
    "At race start each player gains a cause counter that cancels one finish.",
  ),
  rhinoceros: latestCard(
    "rhinoceros",
    "Rhinoceros",
    31,
    "Passive",
    "Keep rolling main-move 1s and advance the sum once a non-1 appears.",
  ),
  robber: latestCard(
    "robber",
    "Robber",
    32,
    "Race Start",
    "At race start, steal 2 points from any player.",
  ),
  robinhood: latestCard(
    "robinhood",
    "Robinhood",
    32,
    "Race Start",
    "At race start, steal 2 from the score leader; give 1 away and keep 1.",
  ),
  robot: latestCard(
    "robot",
    "Robot",
    32,
    "Race Start",
    "Roll 3d6 at race start and cycle through them as fixed main-move distances.",
  ),
  robot_zombie: latestCard(
    "robot_zombie",
    "Robot Zombie",
    32,
    "Race Start",
    "Roll 2d6 at race start and alternate using the two results instead of rolling.",
  ),
  roc: latestCard(
    "roc",
    "Roc",
    32,
    "Start Of Turn",
    "In last place, may move to the second-place racer's space; ignores marked and shared spaces.",
  ),
  rogue: latestCard(
    "rogue",
    "Rogue",
    32,
    "Start Of Turn",
    "At turn start, place two trap counters that send sharers back 4.",
  ),
  samurai: latestCard(
    "samurai",
    "Samurai",
    32,
    "Battle",
    "Battle: win to advance 6, lose to let the opponent advance 6.",
  ),
  sand_worm: latestCard(
    "sand_worm",
    "Sand Worm",
    32,
    "Battle",
    "Battle: win to destroy the opponent and advance by their replacement's cost.",
  ),
  santa: latestCard(
    "santa",
    "Santa",
    32,
    "Race Start",
    "Each player stakes a point; when racers share, the later one in turn order gives their point and advances 1.",
  ),
  scarecrow: latestCard(
    "scarecrow",
    "Scarecrow",
    33,
    "Mandatory",
    "-1 to all your rolls; when the first racer finishes, the back three racers take the podium.",
  ),
  scholar: latestCard(
    "scholar",
    "Scholar",
    33,
    "Instead Of Turn",
    "Instead of your turn, roll 1d6 and 1d10, advance the difference, doubled when the d6 is higher.",
  ),
  scientist: latestCard(
    "scientist",
    "Scientist",
    33,
    "Passive",
    "When two players share a space, may make them swap racer cards.",
  ),
  scorpion: latestCard(
    "scorpion",
    "Scorpion",
    33,
    "Passive",
    "A racer directly ahead of you moves back 3.",
  ),
  scout: latestCard(
    "scout",
    "Scout",
    33,
    "Passive",
    "On draft, take one of the top two racer cards free; if gained mid-game, discard the top card and advance its cost.",
  ),
  security_guard: latestCard(
    "security_guard",
    "Security Guard",
    33,
    "Mandatory",
    "Racers cannot pass you unless they roll 3 or 4 or use a non-die ability.",
  ),
  seer: latestCard(
    "seer",
    "Seer",
    33,
    "Passive",
    "Before rolling a die, may guess the result to advance 3 on a correct guess.",
  ),
  sergeant: latestCard(
    "sergeant",
    "Sergeant",
    33,
    "Passive",
    "Until Sergeant has raced, all your racers add 1 to their rolls.",
  ),
  shade: latestCard(
    "shade",
    "Shade",
    33,
    "Instead Of Turn",
    "Instead of your turn, move directly behind the leader.",
  ),
  shaman: latestCard(
    "shaman",
    "Shaman",
    34,
    "Start Of Turn",
    "At turn start, if not last, may pull everyone behind you to your space and advance 3.",
  ),
  shapeshifter: latestCard(
    "shapeshifter",
    "Shapeshifter",
    34,
    "Race Start",
    "At race start build a five-card pile; each turn become its top card until the pile is exhausted.",
  ),
  shark: latestCard(
    "shark",
    "Shark",
    34,
    "Instead Of Turn · Share Space",
    "Instead of your turn, move behind the racer ahead; on a share, may destroy them and advance 1.",
  ),
  shogun: latestCard(
    "shogun",
    "Shogun",
    34,
    "Instead Of Turn",
    "Instead of your turn, roll 1d12 and advance half, rounded down; a 12 advances fully.",
  ),
  silverback: latestCard(
    "silverback",
    "Silverback",
    34,
    "Mandatory",
    "Instead of your turn, roll 2d8 and advance the total unless doubles or both dice are 7+.",
  ),
  siren: latestCard(
    "siren",
    "Siren",
    34,
    "Mandatory",
    "At turn start, move every racer 1 space closer to you.",
  ),
  skeleton_t_rex: latestCard(
    "skeleton_t_rex",
    "Skeleton T-Rex",
    34,
    "Instead Of Turn · Share Space",
    "Instead of your turn, advance 6 once, then only 2 next turn; sharing destroys others and advances 1.",
  ),
  sloth: latestCard(
    "sloth",
    "Sloth",
    34,
    "Instead Of Turn · Share Space",
    "Instead of your turn advance 1; sharing a space advances 12.",
  ),
  snail: latestCard(
    "snail",
    "Snail",
    34,
    "Mandatory",
    "Instead of your turn advance 1; whenever any player rolls a 1, may advance 3.",
  ),
  snake_charmer: latestCard(
    "snake_charmer",
    "Snake Charmer",
    35,
    "Mandatory",
    "Always races one track lower than the current track.",
  ),
  snek: latestCard(
    "snek",
    "Snek",
    35,
    "Mandatory",
    "Halve all die rolls rounded up and race on the inside track; never leads or shares across tracks.",
  ),
  sniper: latestCard(
    "sniper",
    "Sniper",
    35,
    "Passive",
    "At turn start place a target counter that destroys the first racer to share it.",
  ),
  snowman: latestCard(
    "snowman",
    "Snowman",
    35,
    "Passive",
    "Starts with 8 points, loses 1 at each turn start, and keeps the remainder at race end.",
  ),
  soldier: latestCard(
    "soldier",
    "Soldier",
    35,
    "Passive",
    "At turn start, may roll a die to push racers within that range back 1, spending one of six ammo counters.",
  ),
  sorcerer: latestCard(
    "sorcerer",
    "Sorcerer",
    35,
    "Instead Of Turn",
    "Instead of your turn, roll 2d10 and choose one; doubles or both above 7 mean no move.",
  ),
  sorceress: latestCard(
    "sorceress",
    "Sorceress",
    35,
    "Instead Of Turn",
    "Instead of your turn, roll 2d6 and choose one; doubles mean no move.",
  ),
  spectre: latestCard(
    "spectre",
    "Spectre",
    35,
    "Race Start",
    "Places five numbered counters; sharing one warps you behind the next.",
  ),
  sphinx: latestCard(
    "sphinx",
    "Sphinx",
    35,
    "Share Space",
    "On a share, secretly pick 1-6 and let the opponent guess high or low; text is cut off in the source.",
    [
      "Fan-made card; ability implemented by the custom handler module.",
      'Card text is cut off in the source PDF after "the opponent advances".',
    ],
  ),
  spider: latestCard(
    "spider",
    "Spider",
    36,
    "Instead Of Turn",
    "Instead of your turn, roll 1d8 minus 1 and advance.",
  ),
  spirit: latestCard(
    "spirit",
    "Spirit",
    36,
    "Instead Of Turn",
    "Instead of your turn, move any racer back 4 and advance 4.",
  ),
  sports_fan: latestCard(
    "sports_fan",
    "Sports Fan",
    36,
    "Mandatory",
    "Racers behind you add 2 to their rolls; you add 1 per racer behind you.",
  ),
  sprite: latestCard(
    "sprite",
    "Sprite",
    36,
    "Instead Of Turn",
    "Instead of your turn, advance 1-5 but not the same amount as last turn.",
  ),
  spy: latestCard(
    "spy",
    "Spy",
    36,
    "Passive",
    "Until Spy races, may choose your racer after everyone else has selected and revealed.",
  ),
  squirrel: latestCard(
    "squirrel",
    "Squirrel",
    36,
    "Race Start",
    "Places seven acorn counters; sharing one advances 1 and removes it.",
  ),
  stegosaurus: latestCard(
    "stegosaurus",
    "Stegosaurus",
    36,
    "Passive",
    "Whenever another racer moves 5 forward or back, you move 5 the same way.",
  ),
  student: latestCard(
    "student",
    "Student",
    36,
    "Instead Of Turn",
    "Instead of your turn, roll 1d20 and 1d12 and advance the difference.",
  ),
  sultan: latestCard(
    "sultan",
    "Sultan",
    36,
    "Race Start",
    "Places four points at race start; you collect them by sharing, opponents remove them.",
  ),
  sultana: latestCard(
    "sultana",
    "Sultana",
    37,
    "Race Start",
    "Starts with 4 points and pays 1 to each racer that ends a turn on a marked space; keeps the rest.",
  ),
  summoner: latestCard(
    "summoner",
    "Summoner",
    37,
    "Race Start",
    "At race start summons a second racer that also moves on your turn.",
  ),
  sumo: latestCard(
    "sumo",
    "Sumo",
    37,
    "Battle",
    "Battle: win or lose, the winner advances to the closest marked space.",
  ),
  superhero: latestCard(
    "superhero",
    "Superhero",
    37,
    "Mandatory",
    "Instead of your turn, roll 1d20 minus 6.",
  ),
  surfer: latestCard(
    "surfer",
    "Surfer",
    37,
    "Race Start",
    "Places seven wave counters; sharing one advances 1 until no wave is shared.",
  ),
  swashbuckler: latestCard(
    "swashbuckler",
    "Swashbuckler",
    37,
    "Start Of Turn",
    "At turn start, may move any racer directly in front of Swashbuckler.",
  ),
  tank: latestCard(
    "tank",
    "Tank",
    37,
    "Share Space",
    "On a share, may destroy the other racer and advance 1; may also destroy racers 1-2 spaces ahead.",
  ),
  tarantula: latestCard(
    "tarantula",
    "Tarantula",
    37,
    "Instead Of Turn",
    "Instead of your turn, roll 1d8 and advance.",
  ),
  tarasque: latestCard(
    "tarasque",
    "Tarasque",
    37,
    "Marked Space",
    "On a marked space, may destroy all other racers and advance 1 per destruction.",
  ),
  tengu: latestCard(
    "tengu",
    "Tengu",
    38,
    "Marked Space",
    "On a marked space, may move directly behind the next marked space.",
  ),
  thief: latestCard(
    "thief",
    "Thief",
    38,
    "Race Start",
    "At race start, steal 1 point from any player.",
  ),
  tiger: latestCard(
    "tiger",
    "Tiger",
    38,
    "Mandatory",
    "Places eight food counters; you collect them by sharing, opponents remove them.",
  ),
  titan: latestCard(
    "titan",
    "Titan",
    38,
    "Mandatory · Share Space",
    "Instead of your turn, roll 1d10 and advance; sharing moves you back 3.",
  ),
  treant: latestCard(
    "treant",
    "Treant",
    38,
    "Start Of Turn",
    "At turn start advance 1, repeating while sharing a space or on a marked space.",
  ),
  trebuchet: latestCard(
    "trebuchet",
    "Trebuchet",
    38,
    "Passive",
    "Destroys any racer that lands on a marked space ahead of you and takes the space before it.",
  ),
  tree_frog: latestCard(
    "tree_frog",
    "Tree Frog",
    38,
    "Mandatory",
    "Instead of your turn, roll 1d12 and advance only on an odd result.",
  ),
  t_rex: latestCard(
    "t_rex",
    "T-Rex",
    38,
    "Instead Of Turn · Share Space",
    "Instead of your turn, advance 5 once every other turn; sharing destroys others and advances 1.",
  ),
  triceratops: latestCard(
    "triceratops",
    "Triceratops",
    38,
    "Passive",
    "Whenever another racer moves 3 forward or back, you move 3 the same way.",
  ),
  troll: latestCard(
    "troll",
    "Troll",
    39,
    "Share Space",
    "On a share, every racer sharing your space moves back 1.",
  ),
  turtle: latestCard(
    "turtle",
    "Turtle",
    39,
    "Passive",
    "If any racer ends a turn on space 15, move to the finish.",
  ),
  tutankhamun: latestCard(
    "tutankhamun",
    "Tutankhamun",
    39,
    "Share Space",
    "On a share, move to the finish if the space is marked; otherwise advance 2.",
  ),
  twinsies: latestCard(
    "twinsies",
    "Twinsies!",
    39,
    "Race Start",
    "At race start or when gained, copy any racer's ability and sex.",
  ),
  unicorn: latestCard(
    "unicorn",
    "Unicorn",
    39,
    "Start Of Turn",
    "In last place, may advance 2 and copy the last-place racer's ability.",
  ),
  valkyrie: latestCard(
    "valkyrie",
    "Valkyrie",
    39,
    "Mandatory",
    "When two racers share, choose one to destroy; you and the survivor advance 2.",
  ),
  vampire: latestCard(
    "vampire",
    "Vampire",
    39,
    "Passive · Share Space",
    "May reroll any die and keep the new result; sharing strips abilities and grants Vampire's.",
  ),
  vampiress: latestCard(
    "vampiress",
    "Vampiress",
    39,
    "Instead Of Turn · Share Space",
    "Instead of your turn, roll 2d6 and advance the higher; sharing strips abilities and grants Vampiress's.",
  ),
  velociraptor: latestCard(
    "velociraptor",
    "Velociraptor",
    39,
    "Share Space",
    "On a share, give each sharer a hunt counter and advance 1; sharers that already have one are destroyed.",
  ),
  viceroy: latestCard(
    "viceroy",
    "Viceroy",
    40,
    "Mandatory",
    "Pick a number at race start; roll it to add points up to 6, then remove them, and keep the remainder.",
  ),
  viking: latestCard(
    "viking",
    "Viking",
    40,
    "Battle",
    "Battle: win to advance 2 and push the opponent back 1; lose to let them advance 1.",
  ),
  vulture: latestCard(
    "vulture",
    "Vulture",
    40,
    "Mandatory",
    "Instead of your turn, may remove the top discard from the game and advance twice its cost.",
  ),
  wacky_wavy_inflatable: latestCard(
    "wacky_wavy_inflatable",
    "Wacky Wavy Inflatable",
    40,
    "Mandatory",
    "The racer directly ahead advances 1; the racer directly behind moves back 1.",
  ),
  war: latestCard(
    "war",
    "War",
    40,
    "Race Start · Marked Space",
    "At race start and on marked spaces, battle every other racer and advance 1 per win.",
  ),
  warrior: latestCard(
    "warrior",
    "Warrior",
    40,
    "Battle",
    "Battle: win to advance 5, lose to move back 3.",
  ),
  washington: latestCard(
    "washington",
    "Washington",
    40,
    "Passive",
    "Starting a turn on a space marked 1 allows +1 to all rolls that turn.",
  ),
  water_elemental: latestCard(
    "water_elemental",
    "Water Elemental",
    40,
    "Passive",
    "Places six water tokens; you do not count their spaces when moving.",
  ),
  weevil: latestCard(
    "weevil",
    "Weevil",
    40,
    "Share Space",
    "On a share, may roll 1d6 and advance that many.",
  ),
  wendigo: latestCard(
    "wendigo",
    "Wendigo",
    41,
    "Battle",
    "Battle: win to steal a point and push the opponent back 1; lose to let them advance 8.",
  ),
  werewolf_2: latestCard(
    "werewolf_2",
    "Werewolf",
    41,
    "Mandatory",
    "From space 15 onward, adds 2 to all rolls until it falls behind space 15.",
  ),
  will_o_the_wisp: latestCard(
    "will_o_the_wisp",
    "Will-o'-the-Wisp",
    41,
    "Passive",
    "During your turn all racers lose their abilities; after you finish they lose them for the race.",
  ),
  witch: latestCard(
    "witch",
    "Witch",
    41,
    "Passive",
    "When another racer passes you, may make them lose their next turn at the cost of moving back 1.",
  ),
  wizard: latestCard(
    "wizard",
    "Wizard",
    41,
    "Start Of Turn",
    "At turn start, may roll a die to push racers that far ahead back 3.",
  ),
  wolf: latestCard(
    "wolf",
    "Wolf",
    41,
    "Mandatory",
    "Gains a food counter at turn start; at ten counters it starts losing one instead.",
  ),
  wraith: latestCard(
    "wraith",
    "Wraith",
    41,
    "Instead Of Turn",
    "Instead of your turn, move to the leader's space.",
  ),
  wrestler: latestCard(
    "wrestler",
    "Wrestler",
    41,
    "Battle",
    "Battle: may spend one of five chair tokens for +1; win to advance 2, lose to move back 2.",
  ),
  yama: latestCard(
    "yama",
    "Yama",
    41,
    "Share Space",
    "On a share, destroys the sharers and advances them 1; text is cut off in the source.",
    [
      "Fan-made card; ability implemented by the custom handler module.",
      'Card text is cut off in the source PDF after "and giving".',
    ],
  ),
  yeti: latestCard(
    "yeti",
    "Yeti",
    42,
    "Mandatory",
    "Instead of your turn, roll 1d8, 1d10, and 1d12 and advance the lowest.",
  ),
  zartan: latestCard(
    "zartan",
    "Zartan",
    42,
    "Marked Space",
    "On a marked space, move all other racers to the closest marked space behind Zartan.",
  ),
  zebra: latestCard(
    "zebra",
    "Zebra",
    42,
    "Mandatory",
    "Instead of your turn, roll 1d20 and advance only on an odd result.",
  ),
  zephyrus: latestCard(
    "zephyrus",
    "Zephyrus",
    42,
    "Instead Of Turn",
    "Instead of your turn, roll 2d6 and advance only on doubles, 7, or 12; otherwise advance 1.",
  ),
  zombie: latestCard(
    "zombie",
    "Zombie",
    42,
    "Instead Of Turn · Share Space",
    "Instead of your turn advance 3; sharing strips abilities and grants Zombie's.",
  ),
  zeus: latestCard(
    "zeus",
    "Zeus",
    42,
    "Race Start",
    "Places four lightning counters; racers sharing one are destroyed and you advance 4.",
  ),
};

export const CUSTOM_RACER_LIST = Object.values(CUSTOM_RACERS);

/** Base fan batch plus the third supplied batch, for catalog/UI counts. */
export const ALL_CUSTOM_RACER_LIST = [
  ...CUSTOM_RACER_LIST,
  ...ALT_CUSTOM_RACER_LIST,
];

/** Cards that can join the draft because their abilities are implemented. */
export const CUSTOM_IMPLEMENTED_RACER_LIST = CUSTOM_RACER_LIST.filter(
  (racer) => racer.implementationStatus === "IMPLEMENTED",
);

export const CUSTOM_IMPLEMENTED_RACER_IDS = CUSTOM_IMPLEMENTED_RACER_LIST.map(
  (racer) => racer.id,
);

export const CUSTOM_RACER_CARD_TEXT: Record<CustomRacerId, RacerCardText> = {
  achilles: {
    originalRules:
      "Achilles adds 2 to all of your die rolls (including battles). MARKED SPACE: Back 6 spaces.",
  },
  acrobat: {
    originalRules:
      "At the start of your turn, you may move to the closest space ahead of you containing another racer, token, counter, or point.",
  },
  adventurer: {
    originalRules:
      'Instead of your turn, roll 1d12. If you roll a "1," move to finish. Otherwise, advance 1 space.',
  },
  ahool: {
    originalRules:
      "Whenever another racer ends a turn on a marked space, you may switch spaces with that racer. MARKED SPACE: You may switch spaces with any racer.",
  },
  air_elemental: {
    originalRules:
      "At the start of the race, place an air counter on any space between space 5 and 10 and another air counter on any space between space 20 and 25. If another character shares a space with the first air counter, they move back to start. If another character shares a space with the second air counter, that character moves back to space 15.",
  },
  alien: {
    originalRules:
      "MANDATORY MARKED SPACE: Move all racers to the space directly in front of you.",
  },
  alligator: {
    originalRules:
      "SHARE SPACE: You may destroy the racer sharing a space with Alligator and then roll 1d4 and advance that many spaces.",
  },
  allosaurus: {
    originalRules:
      "Whenever another racer advances 4 spaces for any reason, you also advance 4 spaces. The same is true for moving back 4 spaces.",
  },
  amazon: {
    originalRules:
      "INSTEAD OF TURN: Instead of your turn, you may advance 5 spaces.",
  },
  amphisbaena: {
    originalRules:
      "If any racer is in the space directly in front or behind your space, you may destroy that racer.",
  },
  android: {
    originalRules:
      'MANDATORY: Instead of your turn, advance 1, 2, 3, 4, then 5 spaces for Android\'s 1st, 2nd, 3rd, 4th, and 5th turn of the race respectively. After that, Android gains the ability "Instead of your turn, advance 5 spaces."',
  },
  angel: {
    originalRules:
      "RACE START: Place 5 aura counters onto five empty spaces, each at least three spaces apart. If you share a space with an aura counter, you advance 2 spaces. If another racer does, they advance 1 space.",
  },
  ant: {
    originalRules:
      "Instead of you turn, you may roll 1d4 plus 1 and advance the result.",
  },
  apparition: {
    originalRules:
      "START OF TURN: At the start of your turn, you may advance 1 space for each racer in front of you.",
  },
  archer: {
    originalRules:
      "If any racer is exactly 3 spaces ahead of you, you may destroy that racer and then advance 1 space.",
  },
  archivist: {
    originalRules:
      "INSTEAD OF TURN: You may roll 1d10. If you roll a 9 or 10, you do not advance. Otherwise, advance the number of spaces rolled.",
  },
  argus: {
    originalRules:
      "MANDATORY: Racers cannot move past Argus unless they start on the same space as him or use a non-die rolling ability. If a character would move past Argus, they move to his space instead. At the start of your turn, if you share a space with two or more racers, you lose your turn.",
  },
  aristocrat: {
    originalRules:
      "MANDATORY: At race start, gain 5 points. SHARE SPACE: Lose a point and move back 1 space. After the race, keep all the points you did not lose.",
  },
  armadillo: {
    originalRules:
      "Armadillo cannot be destroyed. Ignore any effects that do so. SHARE SPACE: Advance 2 spaces.",
  },
  assassin: {
    originalRules:
      "Between the draft and the start of the first race, you may destroy one racer. They do not get a replacement.",
  },
  astronaut: {
    originalRules:
      "MANDATORY: Instead of your turn, roll 3d20 and advance the total. If you reach finish on your first or second turn, you do not place.",
  },
  atlas: {
    originalRules:
      "MANDATORY: Atlas starts the race at space 22. Instead of your turn, you advance 1 space. Atlas may never go behind space 22, ignore any abilities that force him to do so. Atlas is never considered to be in the lead.",
  },
  baker: {
    originalRules:
      "MANDATORY: At the start of the race place 10 food counters on this card. SHARE SPACE: Remove a food counter from this card and then you advance 1 space. MARKED SPACE: Give a food counter to another player of your choice. Keep all food counters left on this card at the end of the race.",
  },
  banshee: {
    originalRules:
      "START OF TURN: You may move any racer to the space directly behind Banshee.",
  },
  bard: {
    originalRules: 'Whenever a player rolls a "6," you may advance 1 space.',
  },
  baron: {
    originalRules:
      "MANDATORY: MARKED SPACE: Gain a point and advance 1 space. SHARE SPACE: Lose a point and move back 1 space.",
  },
  baronet: {
    originalRules:
      "MANDATORY: MARKED SPACE: Lose a point and move back 1 space. SHARE SPACE: Gain a point and advance 1 space.",
  },
  basilisk: {
    originalRules:
      "SHARE SPACE: You may destroy each racer that shares a space with you. If you do, you advance 5 spaces for each racer destroyed.",
  },
  bear: {
    originalRules:
      "MANDATORY: At the start of the race, place 12 food counters onto the board on separate spaces. If you share a space with a food counter, gain that counter. If another player shares a space with a food counter, remove it from the board.",
  },
  beetle: {
    originalRules:
      "SHARE SPACE: You may roll 1d4 and advance that many spaces.",
  },
  behemoth: {
    originalRules:
      "MANDATORY: Instead of your turn, roll 1d10 and subtract 1 from the roll, then advance that many spaces. Behemoth battles with the 1d10 minus 1.",
  },
  beipiaosaurus: {
    originalRules:
      "Whenever another racer advances 2 spaces for any reason, you also advance 2 spaces. The same is true for moving back 2 spaces.",
  },
  bigfoot: {
    originalRules:
      "MANDATORY: All other racers start at space 15 if they do not already start on a different space (share space abilities will trigger in turn order). You add 6 to all of your die rolls.",
  },
  birds_of_paradise: {
    originalRules:
      "RACE START: At the start of the race, roll 1d12. You start the race on the space equal to the number rolled.",
  },
  blob: {
    originalRules:
      "MANDATORY: SHARE SPACE: Place a Blob counter two spaces in front of that racer, this applies to blob counters as well. If you place all five Blob counters, move to finish.",
  },
  bouncer: {
    originalRules:
      "SHARE SPACE: The racer sharing a space with you must choose to either move back 3 spaces or roll 1d6 and move back that many spaces.",
  },
  bounty_hunter: {
    originalRules:
      "RACE START: Choose a player. If you share a space with that player's racer, move to finish and that player's racer moves to start.",
  },
  bride: {
    originalRules:
      "SHARE SPACE: If the racer you share a space with is male, move to space 15. Otherwise, advance 2 spaces.",
  },
  brownie: {
    originalRules:
      "MANDATORY: Instead of your turn, you advance 1 space. Move to finish once you reach or pass space 8.",
  },
  bunny: {
    originalRules:
      "INSTEAD OF TURN: Instead of your turn, you advance 3 spaces.",
  },
  bunyip: {
    originalRules: "MARKED SPACE: You may move all other racers back 3 spaces.",
  },
  burning_man: {
    originalRules:
      "MANDATORY: You start on space 8. If a racer passes Burning Man, you lose the race. Remove your token or tokens from the board for the remainder of the current race.",
  },
  butcher: {
    originalRules:
      "MANDATORY: SHARE SPACE: Destroy the racer sharing a space with you, advance 1 space, and gain a food counter.",
  },
  butterfly: {
    originalRules:
      "Instead of your turn, you may roll 1d4 plus 3 and advance the result.",
  },
  canary: {
    originalRules: "Canary has the ability of the racer currently in the lead.",
  },
  caterpillar: {
    originalRules:
      'If Caterpillar is past or is on space 15, he has the ability: "Instead of your turn, you may roll 1d4 plus 3 and advance the result."',
  },
  cecaelia: {
    originalRules:
      "MANDATORY: Whenever a player rolls a 3, advance 4 spaces. Whenever player rolls a 5, move back 4 spaces.",
  },
  centipede: {
    originalRules:
      'INSTEAD OF TURN: Instead of your turn, roll 1d20 and advance half the total. If you roll a "1", you lose the race. Remove your token from the board.',
  },
  chameleon: {
    originalRules:
      "RACE START: At the start of the race, draw two racer cards from the top of the racer deck. Choose one and discard the other. Chameleon has the ability of the selected racer (Chameleon is still considered a female racer).",
  },
  chaos: {
    originalRules:
      "MARKED SPACE: You may have all players pass their racer card to the player to the right (including you).",
  },
  chef: {
    originalRules:
      "MANDATORY: At the start of the race place 10 food counters onto this card. SHARE SPACE: Give a food counter to the player sharing your space and then you advance 1 space. MARKED SPACE: Remove a food counter from this card. Keep all food counters left on this card at the end of the race.",
  },
  chief: {
    originalRules: 'Whenever you roll a "2," you may reroll that die roll.',
  },
  chicken: {
    originalRules:
      "MANDATORY: Instead of your turn, roll 1d8. SHARE SPACE: Move back 1 space.",
  },
  chihuahua: {
    originalRules:
      "RACE START: At the start of the race give each player an ankle counter. SHARE SPACE: If the racer you share a space with has an ankle token, they are destroyed and lose the token, and then you advance 6 spaces.",
  },
  chimera: {
    originalRules:
      "BATTLE: You always battle with a 1d10. WIN: Advance 3 spaces. LOSE: Go back 3 spaces and the opponent advances 3 spaces.",
  },
  chinese_dragon: {
    originalRules:
      "INSTEAD OF TURN: Instead of your turn, you may move any other racer to space 12.",
  },
  chupacabra: {
    originalRules:
      "START OF TURN: You may advance 1 space for each capture counter on Chupacabra. SHARE SPACE: Place a capture token on Chupacabra and move back 1 space.",
  },
  cicada: {
    originalRules:
      "INSTEAD OF TURN: Instead of your turn if you're at least 16 spaces away from finish, you may advance 15 spaces, if you do you lose your next 4 turns.",
  },
  cleric: {
    originalRules:
      "If 3 or more racers ever share the same space, you may advance 10 spaces. Then move one of those racers back 3 spaces.",
  },
  clone: {
    originalRules:
      "MANDATORY: At start of the race place both clone tokens on start. On your turn roll for each from first to last. You may place multiple times. If you or a clone token finishes, only remove the token that finished and no other tokens.",
  },
  clown: {
    originalRules:
      "END OF TURN: Switch this racer card with any opponent's racer card other than the player who gave you Clown.",
  },
  clownfish: {
    originalRules:
      "END OF TURN SHARE SPACE: Switch this racer card with the racer card of the racer you share a space with and then advance 1 space.",
  },
  cobra: {
    originalRules:
      "Whenever any racer is exactly two spaces in front of you, destroy that racer and then you advance a number of spaces equal to the cost of their replacement racer.",
  },
  cockroach: {
    originalRules:
      "SHARE SPACE: You may roll 1d10 and advance that many spaces then if you're in the lead you lose your next turn.",
  },
  cocoon: {
    originalRules:
      "You start on space 15. You do not advance on your turn. Whenever a racer passes you, you advance 4 spaces.",
  },
  conch: {
    originalRules:
      "RACE START: At the start of the race, roll 1d8. You start the race on the space equal to the number rolled.",
  },
  conjurer: {
    originalRules:
      "You may reroll the first roll for your turn. You must keep the new roll.",
  },
  cop: {
    originalRules:
      "MANDATORY: Whenever a player passes you, give that player a speeding ticket counter and move to the space directly behind that racer. Each player subtracts 1 from all of their die rolls for each speeding ticket they have. Any player may give you 1 point to lose all of their tickets.",
  },
  cowgirl: {
    originalRules: 'Whenever a player rolls a "2," you may advance 1 space.',
  },
  coyote: {
    originalRules:
      "MANDATORY SHARE SPACE: Gain a food counter if you have 5 or less food counters. MARKED SPACE: Lose a food counter.",
  },
  cricket: {
    originalRules:
      "INSTEAD OF TURN: Instead of your turn, you may roll 1d4 plus 2 and advance the result.",
  },
  crocodile: {
    originalRules:
      "SHARE SPACE: You may destroy the racer sharing a space with Crocodile and then roll 1d6 and advance that many spaces.",
  },
  crusader: {
    originalRules: "BATTLE: WIN: Gain a point. LOSE: Opponent gains a point.",
  },
  cthulhu: {
    originalRules:
      'MANDATORY: All players must reach finish an additional time before placing. After another racer reaches finish for the first time, you gain the ability: "Instead of your turn, you may advance 6 spaces."',
  },
  cultist: {
    originalRules:
      "MANDATORY: All other racers must land on finish by exact count. If they do not land by exact count, they advance to finish and then for the remainder of their movement they move backward.",
  },
  cupid: {
    originalRules:
      "Whenever a male and female racer share a space, you may advance 5 spaces.",
  },
  cyborg: {
    originalRules:
      "MANDATORY: Each turn, instead of your turn, alternate turns by first rolling 1d6 minus 1 and advancing the total. Then on your next turn advance 4 spaces.",
  },
  cyclops: {
    originalRules:
      'MANDATORY: Cyclops advances 7 spaces whenever a "1" is rolled. On your turn, you do not advance unless you roll a "1."',
  },
  dalmatian: {
    originalRules:
      "MANDATORY: You do not advance on your turn. Instead of your turn, roll 2d20 and add it to your previous rolls this race. As soon as you reach 101, move to finish.",
  },
  dame: {
    originalRules:
      "MANDATORY SHARE SPACE: If the racer you share a space with is male, advance to the closest marked space in front of you. Otherwise, advance 1 space.",
  },
  dancing_hut: {
    originalRules:
      "MANDATORY SHARE SPACE: Choose a player to guess a number. Roll 1d6. If the number guessed is rolled, the chosen player advances the number rolled. If the player guesses incorrectly, you advance the number rolled.",
  },
  daredevil: {
    originalRules:
      "MANDATORY: Instead of your turn, roll 1d4 and advance the result. If you place, you get triple the points.",
  },
  dark_elf: {
    originalRules:
      "MANDATORY: Instead of your turn, roll 1d12 and advance the result if it is odd. Otherwise, you do not advance.",
  },
  dealer: {
    originalRules:
      "MANDATORY: Instead of your turn, discard the top card of the racer deck. You advance a number of spaces equal to double the cost of the discarded card.",
  },
  death_worm: {
    originalRules:
      "BATTLE: WIN: Destroy the opposing racer and advance a number of spaces equal to the destroyed racer's cost. LOSE: Opponent advance a number of spaces equal to their racer's cost.",
  },

  // Pages 11-20 (scaffolded)
  delivery_woman: {
    originalRules:
      "MARKED SPACE: Remove one of your 4 package counters from the game. At end of race, if you have no package counters left, gain 4 points.",
  },
  demon: {
    originalRules:
      "Choose any player. During that player's next turn, their die rolls are reduced by '1'.",
  },
  detective: {
    originalRules:
      "RACE START: Instead of your turn, you may advance 1 or 2 spaces. At the start of the race place the three clue counters onto the board at least 5 spaces apart. When you share a space with a clue token, remove it from the board. If there are no clue tokens left on the board, move to finish.",
  },
  devil: {
    originalRules:
      "START OF TURN: You may choose a racer. Until the start of your next turn, that racer subtracts 2 from all of their die rolls. The racer moves backwards if their roll goes below zero.",
  },
  djinn: {
    originalRules:
      "RACE START: Give each player a wish counter. Each player may spend their counter to advance 4 spaces at the start of their turn and you advance 2 spaces. You gain 1 point at the end of the race for each wish not spent.",
  },
  doctor: {
    originalRules:
      "You may prevent any racer from being destroyed. If you do, advance 7 spaces. SHARE SPACE: Advance 2 spaces.",
  },
  doomsayer: {
    originalRules:
      "START OF TURN: You may choose a racer and number. If that racer rolls that number on their next turn, they are destroyed and you advance 5 spaces.",
  },
  doppleganger: {
    originalRules:
      "MANDATORY: At the start of your turn, choose any racer. You gain that racer's ability and sex until the start of your next turn.",
  },
  dragon: {
    originalRules:
      "START OF TURN: You may move the leading racer back 3 spaces. If there is a tie, all tied players move back.",
  },
  dr_jeckyll: {
    originalRules:
      'Whenever Dr. Jeckyll is past or is on space 15, he has the ability: "Instead of your turn, you may advance 4 spaces. If you\'re ever behind space 15, you lose this ability."',
  },
  druid: {
    originalRules:
      "Whenever another racer uses a non-mandatory ability, you may advance 1 space.",
  },
  duchess: {
    originalRules:
      "RACE START: Place 6 points on this racer. Whenever a racer ends a turn on a marked space, give them a point from this card. At the end of the race, you keep all points left on this card.",
  },
  dude: {
    originalRules: 'Whenever a player rolls a "5," you may advance 1 space.',
  },
  dudette: {
    originalRules: 'Whenever a player rolls a "1," you may advance 1 space.',
  },
  duke: {
    originalRules:
      "RACE START: Place 6 points onto the board. If you share a space with a point, gain that point. If another player shares a space with a point, remove it from the board.",
  },
  eagle: {
    originalRules:
      "MANDATORY: Instead of your turn, you roll the 1d20 and advance that many spaces. On your next turn, roll the 1d20 and move backwards that many spaces.",
  },
  earth_elemental: {
    originalRules:
      "RACE START: Place the two earth counters at least 6 spaces apart. If you share a space with an earth counter, move to finish.",
  },
  easter_bunny: {
    originalRules:
      "RACE START: At the start of the race, place an egg counter onto the board. If you share a space with the egg counter, roll 1d6 and gain that many points. If another player shares a space with the egg counter, they gain 1 point.",
  },
  echo: {
    originalRules:
      "MANDATORY: Whenever the player to your right moves, you move as well (forward and backward).",
  },
  elf: {
    originalRules:
      "MANDATORY: Instead of your turn, roll 1d12 and advance the result if it is even. Otherwise, you do not advance.",
  },
  elpis: {
    originalRules:
      "START OF TURN: At the start of your turn, if Elpis is in last place, you may advance 2 spaces.",
  },
  emperor: {
    originalRules:
      "BATTLE: You battle with the 1d10. WIN: Advance a number of spaces equal to the difference between your battle roll and the opponent's battle roll. LOSE: Opponent advances 2 spaces.",
  },
  ettin: {
    originalRules:
      "MANDATORY: Instead of your turn, you alternate turns rolling 1d10 minus 1 and 1d6 plus 1. You start your movement with 1d10 minus 1.",
  },
  executioner: {
    originalRules:
      "MANDATORY SHARE SPACE: The race or racers sharing a space with Executioner lose all their abilities until the start of your next turn and then each of them move back 1 space.",
  },
  fairy: {
    originalRules: "SHARE SPACE: You may advance 3 spaces.",
  },
  familiar: {
    originalRules:
      "As long as Familiar hasn't raced alone, she participates in all of your races with your other chosen racer. Use the Familiar token until Familiar races alone. You can only place once.",
  },
  famine: {
    originalRules:
      "RACE START: At the start of the race, each other player loses 2 points.",
  },
  bed_bug: {
    originalRules:
      "Whenever another racer shares a space with a bed bug counter, you advance 1 space. SHARE SPACE: Place a bed bug counter directly in front of you and advance 2 spaces.",
  },
  bee: {
    originalRules:
      "SHARE SPACE: The player you share a space with rolls 1d6. On an even result, destroy Bee and the racer you share a space with and then advance 5 spaces. On an odd roll, advance the result.",
  },
  farmer: {
    originalRules:
      "RACE START: At the start of the race, place two crops counters at least 8 spaces apart. If you share a space with a crop counter, you may advance 7 spaces. If another racer shares a space with a crop counter, they advance 1 space.",
  },
  farm_girl: {
    originalRules:
      "RACE START: At the start of the race, place two crops counters at least 5 spaces apart. If you share a space with a crop counter, you may advance 4 spaces. If another racer shares a space with a crop counter, they advance 1 space.",
  },
  father_time: {
    originalRules:
      "MANDATORY: At the start of your turn remove one of your seven time tokens from the game. When you remove the last time token, move to finish.",
  },
  faun: {
    originalRules:
      "Whenever a racer passes Faun, you may have them move back 1 space. If that racer then shares a space with Faun, you may have them move back 3 spaces.",
  },
  fire_elemental: {
    originalRules:
      "At the start of the race place 5 fire counters onto the board. If another racer shares a space with a fire counter, destroy that racer and you advance 2 spaces.",
  },
  flea: {
    originalRules:
      "MANDATORY: Instead of your turn, roll 1d4 minus 1. MARKED SPACE: Advance 14 spaces.",
  },
  fly: {
    originalRules:
      "MANDATORY: Instead of your turn, roll 1d10 and advance the result if it is odd. Otherwise, you do not advance.",
  },
  frankenstein: {
    originalRules:
      "MANDATORY: Frankenstein starts at finish and moves toward start. You are never considered to be in the lead. As soon as a racer passes you or you pass a racer, roll a 1d6 and move towards finish, then you lose this power.",
  },
  franklin: {
    originalRules:
      "MANDATORY: At the start of race, place the kite token on space 2. On your turn, advance the kite token 2 spaces. If you share a space with the kite token, move the kite token back 4 spaces. When the kite token reaches finish, move to finish.",
  },
  frog: {
    originalRules:
      "MANDATORY: Instead of your turn, roll 1d12 and advance the result if it is even. Otherwise, you advance 1 space.",
  },
  frost_giant: {
    originalRules:
      "MANDATORY: All racers behind you must subtract 1 from all of their die rolls.",
  },
  gaia: {
    originalRules:
      "INSTEAD OF TURN: You may move to the space directly in front of the current leader's space.",
  },
  gangster: {
    originalRules:
      "Instead of your turn you may, roll 1d6 and 1d8 and advance the result of the lowest roll (only that die triggers abilities).",
  },
  gargoyle: {
    originalRules:
      "START OF TURN: If Gargoyle is in the lead, you lose your turn. Otherwise, instead of your turn you may roll 1d6 and double the result.",
  },
  geek: {
    originalRules:
      "MANDATORY: Instead of your turn. roll 1d20. On a 20, move to finish and get double the points for placing. Otherwise, advance 3 spaces.",
  },
  geisha: {
    originalRules:
      "MANDATORY: No male racer may pass you unless they roll a 5 or 6 or use a non-die rolling ability. If they do not roll a 5 or 6, they move until they are directly behind you instead.",
  },
  general: {
    originalRules:
      "As long as General has not raced, each of your racers begin their race on space 3 instead of their normal starting space.",
  },
  genghis_khan: {
    originalRules:
      "Instead of your turn, you may roll 3d12 and advance the result of the lowest roll (only that die triggers abilities).",
  },
  genie: {
    originalRules:
      "RACE START: Give each player a wish counter. Each player may spend their wish to advance 6 spaces at the start of their turn and you advance 4 spaces. You gain 1 point at the end of the race for each wish not spent.",
  },
  ghost: {
    originalRules:
      "Whenever Ghost is directly behind a racer, you may advance to the space directly in front of that racer.",
  },
  ghoul: {
    originalRules:
      'Whenever a player rolls a "1," you may advance 1 space and that player does not advance for their turn.',
  },
  giant: {
    originalRules:
      "INSTEAD OF TURN: You may advance 8 spaces. Afterwards, if you're in first place, you lose your next turn.",
  },
  gilgamesh: {
    originalRules:
      "INSTEAD OF TURN: You may advance 12 spaces as long as you're at least 13 spaces away from finish. If you do, on Gilgamesh's next turn, you must roll 1d6 and move back that many spaces.",
  },
  gladiator: {
    originalRules:
      "BATTLE: WIN: You advance 2 spaces. LOSE: The opponent advances 2 spaces.",
  },
  gnome: {
    originalRules:
      "MANDATORY: Gnome advances at half of your die roll (rounded up). SHARE SPACE: Advance 7 spaces.",
  },
  goblin: {
    originalRules:
      "Goblin halves all of his battle rolls. WIN: Advance 8 spaces. LOSE: Opponent advances 1 space.",
  },
  golem: {
    originalRules:
      "INSTEAD OF TURN: Instead of your turn, you may have each other player roll a die. You advance the highest number rolled and the player that rolled the highest number does nothing (on a tie you only advance once and neither player advances). All other players that rolled advance the number that they rolled.",
  },
  gorilla: {
    originalRules:
      'MANDATORY: Instead of your turn, roll 2d6 and advance the total unless you roll doubles or both numbers are "5" or more.',
  },
  grandma: {
    originalRules:
      "RACE START: At the start of the race, give each player a cookie counter. Any player may spend their cookie counter to reroll a die roll, if they do you advance 4 spaces.",
  },
  grandpa: {
    originalRules:
      "If a racer begins their turn, sharing a space with Grandpa, their next die roll for their turn is at minus 5.",
  },
  grasshopper: {
    originalRules:
      "SHARE SPACE: Move to the space directly in front of the next racer or racers ahead of you. If there are none, instead advance 1 space.",
  },
  greek: {
    originalRules:
      "RACE START: At the start of the race, pick which racer you believe will lose the race (including yourself). If you are correct, gain 3 points.",
  },
  gremlin: {
    originalRules:
      "If Gremlin is in the lead or in second place after the first racer places, you move to finish.",
  },
  grenadier: {
    originalRules:
      "At the start of your turn, you may roll a die. If you do, place one of the three grenade tokens on the space that many spaces in front of you. Then each racer sharing a space with the token or racer that is within 1 space of the token is destroyed. Then remove the token from the game.",
  },
  griffin: {
    originalRules:
      "Whenever Griffin reaches finish, the female racer closest to the finish, moves to finish. Whenever a female racer reaches finish, you move to finish.",
  },
  groom: {
    originalRules:
      "SHARE SPACE: If the racer you share a space with is female, move to space 18. Otherwise, advance 1 spaces.",
  },
  gunslinger: {
    originalRules:
      "MANDATORY: WIN: Destroy the opposing racer and advance to the next space ahead of you with a racer. If there is none, instead advance 5 spaces. LOSE: Destroy this racer and advance 1 space.",
  },
  gymnast: {
    originalRules:
      "INSTEAD OF TURN: Instead of your turn, you may move to the closest space ahead of you containing another racer, token, counter, or point.",
  },
  haetae: {
    originalRules:
      "START OF TURN: Choose a player and number. If that player rolls that number on their next turn, they do not advance and you advance 1 space.",
  },
  harpy: {
    originalRules:
      "MANDATORY: Whenever any male racers share a space with you, move each of them back 4 spaces and you advance 2 spaces for each racer moved back this way.",
  },
  headless_horseman: {
    originalRules:
      "Instead of your turn, you may advance 6 spaces. If you do, next turn you only advance 2 spaces.",
  },
  helen_of_troy: {
    originalRules:
      "MANDATORY: At the start of the race, choose two racers. Whenever those two racers share a space they must battle. The winner moves to your space. On a tie, you choose the winner. Whenever you share a space with either of those racers, you advance 2 spaces.",
  },
  hercules: {
    originalRules:
      "INSTEAD OF TURN: You may roll 3d10 and advance the total. If you do, you lose your next 2 turns, unless you roll 5 or less.",
  },
  hermes: {
    originalRules:
      "START OF TURN: As long as Hermes in not in second place, you may move to the next racer's space.",
  },
  hippie: {
    originalRules:
      "RACE START: At the start of the race place 5 flower tokens onto the board each at least 2 spaces apart. Whenever any racer shares a space with a flower token, you advance 1 space.",
  },
  historian: {
    originalRules:
      "RACE START: At the start of the race, take the top three racers from the discard pile and put them in any order. In order, you alternate turns having the selected ability.",
  },
  honey_badger: {
    originalRules:
      "Honey Badger is unaffected by all racer abilities. He cannot be targeted and he is never considered to be sharing a space with another racer.",
  },
  horse: {
    originalRules:
      "MANDATORY: Instead of your turn, roll 1d20 and advance the result if it is even. Otherwise, you do not advance.",
  },
  horsefly: {
    originalRules:
      "MANDATORY: Instead of your turn, roll 1d10 and advance the result if it is even. Otherwise, you do not advance.",
  },
  hydra: {
    originalRules:
      "MANDATORY SHARE SPACE: Place a Hydra token directly in front of that racer (maximum 4). After moving your token, from first to last, move all Hydra tokens. You may only place once.",
  },
  imp: {
    originalRules:
      "At the start of your turn, you may take the top card of the racer deck and give it to any player (including yourself). That player gains that racer's ability, and loses their current racer ability, until the start of your next turn. Discard the racer card at the start of your next turn.",
  },
  invisible_man: {
    originalRules:
      "MANDATORY: Do not put your racer on the board. On your turn roll 1d6 and write it down. You finish when your numbers total the current number of spaces required to place minus 4. If you did not start the race with Invisible Man, ignore this ability.",
  },
  it_guy: {
    originalRules:
      "RACE START: At the start of the race or when you gain IT Guy, take the on/off counter and place it on the onto its side. SHARE SPACE: Turn the on/off counter to it's other side. At the end of the race if the counter is at the 'ON' position, gain 5 points.",
  },
  jabberwock: {
    originalRules:
      "Whenever a number above 6 or below 1 is rolled, move to finish.",
  },
  jack_frost: {
    originalRules:
      "MANDATORY: All racers in front of you must subtract 1 from all of their die rolls.",
  },
  jester: {
    originalRules:
      "MANDATORY: Instead of your turn, roll 3d6. Advance 2 different racers for two of the die rolls and another racer backwards for the third die roll (this may include you). If you roll trips, you advance the total instead.",
  },
  joker: {
    originalRules:
      "MANDATORY: Instead of your turn, roll 3d6. Advance 1 racer for one of the die rolls and two racers backward for the other two dice (this may include you). If you roll trips, move three racers backwards for each die instead.",
  },
  juggernaut: {
    originalRules:
      "Whenever Juggernaut triggers an ability he may cancel that ability and advance 2 spaces instead.",
  },

  // Pages 21-30 (scaffolded)
  kappa: {
    originalRules:
      "When Kappa flips over in the draft, discard all racers face-up in the draft, including Kappa. Flip over 5 new character cards. If you gain Kappa for any reason mid game, advance 5 spaces.",
  },
  king: {
    originalRules:
      'Instead of your turn, you advance 1 space. Whenever a player rolls a "1" or a "2", you advance 5 spaces.',
  },
  king_henry: {
    originalRules:
      "SHARE SPACE: If the racer you share a space with is female, destroy that racer and advance 2 spaces. Otherwise, advance 1 space.",
  },
  knight: {
    originalRules:
      "Knight automatically wins all battles, no dice are rolled. Knight advances 1 space any time a battle occurs. If any two racers share a space, they must battle. Winner advances 1 space, loser moves back 1 space.",
  },
  kobold: {
    originalRules:
      "Instead of your turn, roll 1d6 and move half (rounded up). WIN: Advance 10 spaces. LOSE: Advance 1 space and the opponent advances 2 spaces.",
  },
  kraken_2: {
    originalRules:
      "Whenever any racers are exactly 5 or 6 spaces ahead of Kraken, you may move those racers to Kraken's space and advance 2 spaces.",
  },
  lady: {
    originalRules:
      "Whenever a male racer passes you, move to the closest marked space in front of that racer at the end of the turn. Whenever you pass a male racer, move that racer to the closest marked space behind you at the end of the turn.",
  },
  ladybug: {
    originalRules:
      "SHARE SPACE: You may roll 1d8 and advance that many spaces.",
  },
  lamia: {
    originalRules:
      "RACE START: At the start of the race, steal 1 point from each player. SHARE SPACE: Return the stolen point to that player. If it has already been returned, advance 3 spaces instead.",
  },
  leech: {
    originalRules:
      "At race start or if you gain Leech midgame, select a player. You do not advance on your turn. Instead you advance the same number of spaces that player advances on their turn.",
  },
  leprechaun: {
    originalRules:
      "You start with the pot of gold counter. SHARE SPACE: Give a player the pot of gold counter. MARKED SPACE: Take the pot of gold counter back from the player currently holding it. Any player may trade the pot of gold token for 3 points at the end of the race.",
  },
  leviathan: {
    originalRules:
      "START OF TURN: You may move all racers within 3 spaces of Leviathan to his space.",
  },
  lich: {
    originalRules:
      "Each racer that starts their turn on your space, moves at half for their entire turn (rounded up). This includes non-die rolling abilities.",
  },
  lincoln: {
    originalRules:
      "Instead of your turn, roll 4d20 and advance the result of the lowest roll (only that die triggers abilities).",
  },
  lion: {
    originalRules:
      "At the start of the race, place 4 food counters onto the board on separate spaces. If you share a space with a food counter, gain that counter. If another player shares a space with a food counter, remove it from the board.",
  },
  loki: {
    originalRules:
      "Whenever two racers share a space, you may have them battle. You choose the winner in case of a tie. The winner advances 1 space and the loser is destroyed. Then you advance 2 spaces.",
  },
  mad_scientist: {
    originalRules:
      "Instead of your turn, roll 1d100. You only advance the result if it is 25 or lower.",
  },
  maggot: {
    originalRules:
      "At the start of the race, return any racer in the discard pile to use as your racer and then discard this race.",
  },
  mammoth: {
    originalRules:
      "Instead of your turn roll 3d6 and advance the total. Mammoth must reach finish twice to place.",
  },
  man_eating_plant: {
    originalRules:
      "Whenever any racers are in the space directly in front of you, destroy those racers and advance 2 spaces for each racer destroyed.",
  },
  mania: {
    originalRules:
      "Mania's start is the finish and her finish is the start. Whenever a racer passes Mania they move back 1 space. Whenever Mania passes a racer, you advance 1 space.",
  },
  manticore: {
    originalRules:
      "BATTLE: WIN: Gain a point and advance 1 space. LOSE: Opponent gains a point and advances 1 space.",
  },
  martial_artist: {
    originalRules:
      "During your turn, do not count spaces occupied by racers as a space.",
  },
  martian: {
    originalRules:
      "MARKED SPACE: Move all racers to the space directly behind you.",
  },
  mathematician: {
    originalRules:
      "Instead of your turn, roll 1d20, 1d10, and a 1d6. You advance the result of the 1d20 minus the result of the 1d10, plus the result of the 1d6.",
  },
  maverick: {
    originalRules:
      "START OF TURN: You may predict what number you will roll. If you're correct, you move triple that number. If you're incorrect, you move half the amount rolled (rounded up).",
  },
  mecha: {
    originalRules:
      "Instead of your turn, you roll 1d100. If the result is 50 or lower, advance 1 space. Otherwise, advance 6 spaces.",
  },
  medic: {
    originalRules:
      "You may prevent any racer from being destroyed. If you do, advance 5 spaces. SHARE SPACE: Advance 1 space.",
  },
  medusa: {
    originalRules:
      "SHARE SPACE: Each racer sharing a space with your loses their next turn.",
  },
  merchant: {
    originalRules:
      "INSTEAD OF TURN: Instead of your turn, you may switch spaces with any racer.",
  },
  mermaid: {
    originalRules:
      "START OF TURN: You may move all male racers back 2 spaces and you advance 1 space.",
  },
  midas: {
    originalRules:
      "SHARE SPACE: Give each racer you share a space with a gold counter. Whenever you roll a die, add 1 to it for each gold counter your opponents have. Whenever an opponent rolls a die, they add 1 to it for each gold counter they have.",
  },
  mindflayer: {
    originalRules:
      "BATTLE: WIN: Advance 1 space and destroy the opposing racer. You gain their ability in addition to this ability and lose any previously gained ability. LOSE: Opponent advances 1 space.",
  },
  miner: {
    originalRules:
      "At the start of the race, place 5 gold nugget counters onto the board on separate spaces. Whenever any player shares a space with a gold nugget counter, they gain that counter. Your gold nuggets counters are worth 2 points each and opponent's are worth 1 point each.",
  },
  monk: {
    originalRules:
      "Instead of your turn, Monk advances 3 spaces. Monk is unaffected by all racer abilities. He cannot be targeted and he is never considered to be sharing a space with another racer.",
  },
  monkey: {
    originalRules:
      "Skip each of your turns. Whenever a player rolls any number other than a '6' or higher, you advance 1 space.",
  },
  monster: {
    originalRules:
      "SHARE SPACE: Each racer sharing a space with you may choose to either go back 3 spaces or let you advance 3 spaces. Start with the racer to your left if there are multiple racers.",
  },
  montezuma: {
    originalRules:
      "BATTLE: You battle with the 1d8. WIN: Advance a number of spaces equal to the difference between your battle roll and the opponent's battle roll. LOSE: Opponent advances 2 spaces.",
  },
  mora: {
    originalRules:
      "SHARE SPACE: Each racer sharing a space with Mora goes back to the space of the racer currently in last. If Mora's in last place, instead those racers advance 2 spaces and you advance 6.",
  },
  morpheus: {
    originalRules:
      "START OF TURN: Choose two different numbers. If those both of those numbers are rolled before the start of your next turn, you advance 10 spaces (advance as the start of your turn).",
  },
  mother_nature: {
    originalRules:
      "START OF TURN: You may advance 1 for each male racer ahead or advance 2 spaces for each female racer ahead of you.",
  },
  mothman: {
    originalRules:
      "Whenever two other racers share a space, you may move to that space.",
  },
  mummy: {
    originalRules:
      "RACE START: Give each opponent a curse counter. SHARE SPACE: Each racer sharing a space with you loses a curse counter if they have one. At the end of the race each player with a curse token loses 1 point.",
  },
  muse: {
    originalRules:
      "RACE START: Choose any player other than Muse. At the start of your turn, if that player is in the lead, you advance 4 spaces.",
  },
  napoleon: {
    originalRules: "If you pass any racer, you may destroy that racer.",
  },
  necromancer: {
    originalRules:
      "At the start of the race, return any racer in the discard pile to use as an additional racer. You race with that racer as well as Necromancer. You move Necromancer first on your turn and then the returned racer. You may only place once.",
  },
  necromancer_2: {
    originalRules:
      "INSTEAD OF TURN: Instead of your turn you may choose any racer and roll 1d6 and move that racer back that many spaces. Then you advance 1 space.",
  },
  nightmare: {
    originalRules:
      "INSTEAD OF TURN: You may advance 1, 2, or 3 spaces. If Nightmare ever shares a space with 2 or more racers, move to finish.",
  },
  nike: {
    originalRules:
      "INSTEAD OF TURN: You may move to the current leader's space and then move all racers except you to the space 6 spaces behind you. If you do, you lose your next turn.",
  },
  ninja: {
    originalRules:
      "During your turn, do not count spaces occupied by racers, tokens, counters, or points as a space.",
  },
  ninja_2: {
    originalRules:
      "Whenever a player starts their turn sharing a space with Ninja, you may move the same number of spaces they move for their turn.",
  },
  noble: {
    originalRules:
      "At the start of the race, place 3 points on Noble. Instead of your turn, you may remove a point from Noble to advance 6 spaces. Keep any points left at the end of the race.",
  },
  nostradamus: {
    originalRules:
      "RACE START: Pick a player. If that player places in this race, you get the same points they do for the race in addition to any points you get for placing.",
  },
  nuckelavee: {
    originalRules:
      "SHARE SPACE: Destroy each racer sharing a space with Nuckelavee. They do not get a replacement from the top of the deck (the player still races but has no ability).",
  },
  nun: {
    originalRules:
      "SHARE SPACE: If the racer you share a space with is male, advance 3 spaces. Otherwise, advance 1 space.",
  },
  nymph: {
    originalRules:
      "START OF TURN: You may move all male racers ahead of Nymph back 4 spaces.",
  },
  nyx: {
    originalRules:
      "If you pass all opposing racers on your turn, you move to finish. This doesn't include any racers already finished.",
  },
  odin: {
    originalRules:
      'INSTEAD OF TURN: You may roll 2d6 and advance the total. If you roll doubles or a "7," you do not move.',
  },
  odysseus: {
    originalRules:
      "At start of the race place the Trojan Horse token. At the start of your turn advance the token 5 spaces. When the token reaches finish, the next player to place does not actually place, unless it's Odysseus.",
  },
  ogre: {
    originalRules:
      "BATTLE: Ogre may battle racers directly in front of him. WIN: Advance 3 spaces. LOSE: Opponent advances 3 spaces.",
  },
  oni: {
    originalRules:
      "BATTLE: Oni may battle racers directly behind her. WIN: Advance 3 spaces. LOSE: Opponent advances 3 spaces.",
  },
  oracle: {
    originalRules:
      "Before any player rolls a die, you may guess what number will be rolled. If you are correct, advance 1 space.",
  },
  orangutan: {
    originalRules:
      "Instead of your turn, roll 2d4 and advance the total unless you roll doubles.",
  },
  orc: {
    originalRules:
      "BATTLE: WIN: Move to the closest marked space ahead of your current space. LOSE: Opponent advances 1 space.",
  },
  orcus: {
    originalRules: "If Orcus places, you get twice the amount of points.",
  },
  outlaw: {
    originalRules:
      "Instead of your turn, you may roll 2d10 and advance the result of the lowest roll (only that die triggers abilities).",
  },
  pandora: {
    originalRules:
      "RACE START: Place the box counter on any empty space. If another racer shares a space with the box counter, all racers go back to start except for you.",
  },
  paratrooper: {
    originalRules:
      "RACE START: At the start of the race, roll 1d20. You start the race on the space equal to the number rolled.",
  },
  pestilence: {
    originalRules:
      "RACE START: At the start of the race, destroy each opposing racer. Any player may give you 1 point to prevent this effect.",
  },
  phantom: {
    originalRules:
      "INSTEAD OF TURN: You may advance 3 space and move all other racers back 2 spaces.",
  },
  pharaoh: {
    originalRules:
      "MARKED SPACE: You may move to the space directly in front of the next marked space.",
  },
  philosopher: {
    originalRules:
      "Whenever a player attempts to use a non-mandatory ability, you may cancel the ability. If you do, you advance 1 space.",
  },
  pilgrim: {
    originalRules: 'Whenever you roll a "1," you may reroll that die roll.',
  },
  pilot: {
    originalRules:
      "At the start of the race, place the airplane token on space 4. At the start of your turn, advance the token 3 spaces. If you ever share a space with the airplane token, advance to finish.",
  },
  piranha: {
    originalRules:
      "SHARE SPACE: Destroy the racer sharing a space with you and advance 1 space. That player reveals cards from the top of the draw pile until they reveal a racer with a cost of 1 or less to replace their racer. The other revealed cards are put on the bottom of the deck.",
  },
  pirate: {
    originalRules:
      "START OF TURN: At the start of your turn, you may move any racer to your space.",
  },
  plumber: {
    originalRules:
      "Place 6 waste counters onto the board each at least 3 spaces apart. Whenever another player shares a space with a waste counter, the move back 2 spaces. Whenever you share a space with a waste counter remove it from the board.",
  },
  pollution: {
    originalRules:
      "At the start of the race, place the five pollution counters. Whenever a player shares a space with a pollution counter, that player loses 1 point. Then remove the token from the board.",
  },
  poltergeist: {
    originalRules:
      "INSTEAD OF TURN: You may move all racers to the current leader's space and then you advance 3 spaces.",
  },
  porcupine: {
    originalRules:
      "SHARE SPACE: The racer sharing a space with you rolls 1d6 and moves back that many spaces.",
  },
  poseidon: {
    originalRules:
      "At the start of your turn, place the two water counters onto any space. All other racers count a space with a water counters as 2 spaces. If a character cannot move the required 2 spaces, they do not move onto the space.",
  },
  postman: {
    originalRules:
      "SHARE SPACE: Give the racer you share a space with one of your 6 mail counters. At end of race, if you gave out all of your mail counters, gain 6 points and each other racer gains 1 point for each mail counter they have.",
  },
  priest: {
    originalRules:
      "START OF TURN: At the start of your turn, you may advance the racer currently in last place 2 spaces. If you do, you advance 1 space.",
  },
  prince: {
    originalRules: 'Whenever a player rolls a "4," you may advance 1 space.',
  },
  princess: {
    originalRules: 'Whenever a player rolls a "3," you may advance 1 space.',
  },
  prisoner: {
    originalRules:
      "At the start of the race, you may choose a racer you previously raced with to race instead of Prisoner.",
  },
  professor: {
    originalRules:
      "Instead of your turn, you may roll 1d12 and 1d6. Subtract the lower number rolled from the higher number rolled and advance the result. If the 1d6 is the higher number you advance twice the result.",
  },
  prometheus: {
    originalRules:
      "Whenever another racer advances exactly 1 space for any reason, you also advance 1 space. The same is true for moving back 1 space.",
  },
  prophet: {
    originalRules:
      "At the start of the race, secretly predict who will win get first place. If you are correct, move to finish.",
  },
  pteranodon: {
    originalRules:
      "Whenever another racer advances 6 spaces for any reason, you also advance 6 spaces. The same is true for moving back 6 spaces.",
  },
  puppeteer: {
    originalRules:
      "Until Puppeteer has finished, the first racer to finish does not get any points and is removed from the game unless it is Puppeteer.",
  },
  queen: {
    originalRules:
      "MANDATORY: Instead of your turn, you advance 6 spaces. Whenever a player rolls a \"6\", you move back 4 spaces.",
  },
  quetzalcoatl: {
    originalRules:
      "INSTEAD OF TURN: You may move to the closest marked space in front of the current leader.",
  },
  ra: {
    originalRules:
      "RACE START: Draw racers from the top of the racer deck until you have two non-mandatory abilities. Ra has both of those abilities. Discard the rest of the racers.",
  },
  rabbi: {
    originalRules:
      "At the start of your turn, you may advance the racer currently in last place 3 spaces. If you do, you advance 2 spaces.",
  },
  ranger: {
    originalRules:
      "If you roll a \"1\" or a \"2\" on your turn, advance 4 spaces instead of the number rolled.",
  },
  reaper: {
    originalRules:
      "INSTEAD OF TURN: You may move to the current leader's space and roll a 1d6. You both move back that many spaces. If there are multiple leaders, they all move back that many spaces.",
  },
  rebel: {
    originalRules:
      "RACE START: At the start of the race, give each player a cause counter. If a player with a cause counter would move to finish, instead they do not advance and they lose their cause counter.",
  },
  rhinoceros: {
    originalRules:
      "Whenever you roll a \"1\" for your turn, you may keep rolling, adding each roll together until you do not roll a \"1\" and then advance the total.",
  },
  robber: {
    originalRules:
      "RACE START: At the start of the race, steal 2 points from any player.",
  },
  robinhood: {
    originalRules:
      "RACE START: At the start of the race, steal 2 points from the player with the most points, you choose in case of a tie. Give 1 point to another player and keep the other point.",
  },
  robot: {
    originalRules:
      "RACE START: At race start or whenever you gain Robot, roll 3d6 and place them in any order onto Robot. Each turn you advance a number of spaces equal to one of those dice, starting with the first die and continuing to the next one each turn. After the third die, move back to advancing for the first die.",
  },
  robot_zombie: {
    originalRules:
      "RACE START: At the start of the race roll 2d6 and save the result. Instead of your turn, alternate moving between the results of those dice starting with whichever die you choose.",
  },
  roc: {
    originalRules:
      "START OF TURN: If you're in last place, you may move to the racer's space that is currently in second. Roc is never considered to land on a marked spaces or share spaces with any racers, counters, or tokens.",
  },
  rogue: {
    originalRules:
      "START OF TURN: Place the two trap counters on an empty space. If another racer shares a space with a trap counter they move back 4 spaces.",
  },
  samurai: {
    originalRules:
      "BATTLE: WIN: Advance 6 spaces. LOSE: Opponent advances 6 spaces.",
  },
  sand_worm: {
    originalRules:
      "BATTLE: WIN: Destroy the opposing racer and advance a number of spaces equal to the replacement racer's cost. LOSE: Opponent advance a number of spaces equal to their racer's cost.",
  },
  santa: {
    originalRules:
      "RACE START: At the start of the race, each player places a point onto their card. Whenever any two racers share a space, the racer furthest in turn order gives their point to the other player and then advances 1 space. Players keep points on their card at the end of the race.",
  },
  scarecrow: {
    originalRules:
      "MANDATORY: Subtract 1 from all of your die rolls. As soon as a racer reaches finish the racer currently in last place gets 1st place, the player second to last gets 2nd place, and the player third to last gets 3rd place.",
  },
  scholar: {
    originalRules:
      "INSTEAD OF TURN: You may roll both a 1d6 and a 1d10 and subtract the lower number from the higher number and advance that many spaces. If 1d6 is higher, advance double the amount.",
  },
  scientist: {
    originalRules:
      "Whenever any two players share a space, you may have those players switch racer cards (including if you're one of those players).",
  },
  scorpion: {
    originalRules:
      "Whenever any racer is directly in front of you, that racer moves back 3 spaces.",
  },
  scout: {
    originalRules:
      "When you draft Scout, take the top two cards of the racer deck and take 1 for free, then discard Scout. If you gain Scout midgame, discard the top card of the racer deck and advance a number of spaces equal to that card's cost.",
  },
  security_guard: {
    originalRules:
      "MANDATORY: No racer may pass you unless they roll a \"3\" or \"4\" or use a non-die rolling ability. If they do not roll a \"3\" or \"4\", they move until they share a space with you instead.",
  },
  seer: {
    originalRules:
      "Whenever you roll a die, before you roll you may guess what number you will roll. If you guess correctly, advance 3 spaces.",
  },
  sergeant: {
    originalRules:
      "As long as Sergeant has not raced, each of your racers add 1 to all of their die rolls when they race.",
  },
  shade: {
    originalRules:
      "INSTEAD OF TURN: You may move to the space directly behind the current leader's space.",
  },
  shaman: {
    originalRules:
      "START OF TURN: If you're not in last place, you may bring all players behind you to your space. If you do, you advance 3 spaces.",
  },
  shapeshifter: {
    originalRules:
      "RACE START: Draw 5 racer cards to form a draw pile. At the start of your turn, flip the top card over. Shapeshifter is that racer until the start of your next turn (sex changes). Once you have revealed all 5 cards, instead of drawing at the start of turn, you must choose which racer ability you gain from the 5 each turn.",
  },
  shark: {
    originalRules:
      "INSTEAD OF TURN: Instead of your turn, you may move to the space directly behind the racer currently in front of you. SHARE SPACE: You may destroy the racer you share a space with and advance 1 space.",
  },
  shogun: {
    originalRules:
      "Instead of your turn, you may roll 1d12 and advance half the result, rounded down. If roll a \"12\", advance the result instead (do not half the roll).",
  },
  silverback: {
    originalRules:
      "MANDATORY: Instead of your turn, roll 2d8 and advance the total unless you roll doubles or both numbers are \"7\" or more.",
  },
  siren: {
    originalRules:
      "MANDATORY: At the start of your turn, move each racer 1 space closer to your space (forward or backward).",
  },
  skeleton_t_rex: {
    originalRules:
      "INSTEAD OF TURN: You may advance 6 spaces. If you do, for Skeleton T-Rex's next turn, you only advance 2 spaces. SHARE SPACE: Destroy each racer sharing a space with Skeleton T-Rex, then advance 1 space.",
  },
  sloth: {
    originalRules:
      "INSTEAD OF TURN: Advance 1 space. SHARE SPACE: Advance 12 spaces.",
  },
  snail: {
    originalRules:
      "MANDATORY: Instead of your turn, you advance 1 space. Whenever a player rolls a \"1,\" you may advance 3 spaces.",
  },
  snake_charmer: {
    originalRules:
      "Snake Charmer always races one track lower than the current track. If the current track is the first track, then Snake Charmer racers on that track.",
  },
  snek: {
    originalRules:
      "MANDATORY: Halve your die rolls (rounded up). You start the race on the inside race track. Snek is never considered to be in the lead or sharing spaces if he is on a different track than the other racers. If you gain Snek, mid game you continue racing on the same track you started.",
  },
  sniper: {
    originalRules:
      "At the start of your turn, place the target counter. If a player shares a space with the target counter, destroy that racer.",
  },
  snowman: {
    originalRules:
      "At the start of the race place 8 points on this card. At the start of your turn, remove a point card. Keep any points left on Snowman at the end of the race.",
  },
  soldier: {
    originalRules:
      "At the start of your turn, you may roll a die. Any racers within that many spaces in front of you, each move back 1 space. Then remove one of the six ammo counters from the game.",
  },
  sorcerer: {
    originalRules:
      "INSTEAD OF TURN: You may roll 2d10 and pick one to use for your turn (each die triggers abilities separately). If you roll doubles or if both dice higher than \"7\", you do not advance.",
  },
  sorceress: {
    originalRules:
      "INSTEAD OF TURN: You may roll 2d6 and pick one to use for your turn. If you roll doubles, you do not advance.",
  },
  spectre: {
    originalRules:
      "RACE START: Place the Spectre counters in order (1 to 5) onto the board, each at least 2 spaces apart. If you share a space with a Spectre counter, move to the space directly behind the next Spectre counter.",
  },
  sphinx: {
    originalRules:
      "SHARE SPACE: Secretly pick a number 1 to 6. The opponent sharing a space guesses 4 or higher or 3 or lower. If the number you picked is within the range selected, the opponent advances",
  },
  spider: {
    originalRules:
      "INSTEAD OF TURN: Instead of your turn, you may roll 1d8 minus 1 and advance the result.",
  },
  spirit: {
    originalRules:
      "INSTEAD OF TURN: You may move any racer back 4 spaces and you advance 4 spaces.",
  },
  sports_fan: {
    originalRules:
      "MANDATORY: Racers behind you add 2 to all their die rolls and you add 1 to all your die rolls for each racer behind you.",
  },
  sprite: {
    originalRules:
      "INSTEAD OF TURN: You may advance 1, 2, 3, 4, or 5 spaces. You cannot advance the same number of spaces you did last turn.",
  },
  spy: {
    originalRules:
      "As long as Spy has not raced, you may select your racer for each race after each player has selected their racer and revealed them.",
  },
  squirrel: {
    originalRules:
      "RACE START: At the start of the race place the seven acorn counters onto the board each at least one space apart. Whenever you share a space with an acorn token, advance 1 space and remove the counter from the board.",
  },
  stegosaurus: {
    originalRules:
      "Whenever another racer advances 5 spaces for any reason, you also advance 5 spaces. The same is true for moving back 5 spaces.",
  },
  student: {
    originalRules:
      "Instead of your turn, you may roll 1d20 and 1d12. Subtract the lower number rolled from the higher number rolled and advance the result.",
  },
  sultan: {
    originalRules:
      "RACE START: At the start of the race, place 4 points onto the board. If you share a space with a point, gain that point. If another player shares a space with a point, remove it from the board.",
  },
  sultana: {
    originalRules:
      "RACE START: At the start of the race, place 4 points on this racer. Whenever a racer ends a turn on a marked space, give them a point from this card. At the end of the race, you keep all points left on this card.",
  },
  summoner: {
    originalRules:
      "RACE START: At race start, draw a racer from the top of the racer pile. The summoned racer races with Summoner. You move Summoner first on your turn and then the summoned racer. You may only place once.",
  },
  sumo: {
    originalRules:
      "BATTLE: WIN: Advance to the closest marked space. LOSE: Opponent advances to the closest marked space.",
  },
  superhero: {
    originalRules:
      "MANDATORY: Instead of your turn, roll 1d20 minus 6.",
  },
  surfer: {
    originalRules:
      "RACE START: At the start of the race place the 7 wave counters. If you share a space with a wave counter, advance 1 space until you no longer share a space with a wave counter.",
  },
  swashbuckler: {
    originalRules:
      "START OF TURN: You may move any racer to the space directly in front of Swashbuckler.",
  },
  tank: {
    originalRules:
      "SHARE SPACE: You may destroy the racer sharing a space with you and advance 1. Whenever a racer is one or two spaces in front of you, you may destroy that racer and then advance 1 space.",
  },
  tarantula: {
    originalRules:
      "INSTEAD OF TURN: Instead of your turn, you may roll 1d8 and advance the result.",
  },
  tarasque: {
    originalRules:
      "MARKED SPACE: You may destroy all other racers and advance 1 space for each racer destroyed this way.",
  },
  tengu: {
    originalRules:
      "MARKED SPACE: You may move to the space directly behind the next marked space.",
  },
  thief: {
    originalRules:
      "RACE START: At the start of the race, steal 1 point from any player.",
  },
  tiger: {
    originalRules:
      "MANDATORY: At the start of the race, place 8 food counters onto the board on separate spaces. If you share a space with a food counter, gain that counter. If another player shares a space with a food counter, remove it from the board.",
  },
  titan: {
    originalRules:
      "MANDATORY: Instead of your turn, roll the 1d10 and advance that many spaces. SHARE SPACE: You move back 3 spaces.",
  },
  treant: {
    originalRules:
      "START OF TURN: Advance 1 space. If you then share a space with another racer or land on a marked space, advance an additional 1 space. Repeat this process until you neither share a space or land on a marked space.",
  },
  trebuchet: {
    originalRules:
      "Whenever another racer lands on a marked space ahead of you, destroy that racer and advance to the space directly in front of that marked space.",
  },
  tree_frog: {
    originalRules:
      "MANDATORY: Instead of your turn, roll 1d12 and advance the result if it is odd. Otherwise, you do not advance.",
  },
  t_rex: {
    originalRules:
      "INSTEAD OF TURN: You may advance 5 spaces. If you do, this ability cannot be used next turn. SHARE SPACE: Destroy each racer sharing a space with T-Rex, then advance 1 space.",
  },
  triceratops: {
    originalRules:
      "Whenever another racer advances 3 spaces for any reason, you also advance 3 spaces. The same is true for moving back 3 spaces.",
  },
  troll: {
    originalRules:
      "SHARE SPACE: The racer or racers sharing a space each move back 1 space.",
  },
  turtle: {
    originalRules:
      "If any racers ends their turn on space 15, move to finish.",
  },
  tutankhamun: {
    originalRules:
      "SHARE SPACE: If this is also a marked space, move to finish. Otherwise, advance 2 spaces.",
  },
  twinsies: {
    originalRules:
      "RACE START: At the start of the race or whenever you gain Twinsies!, pick any racer. You gain that racer's ability and sex.",
  },
  unicorn: {
    originalRules:
      "START OF TURN: If Unicorn is in last place, you may advance 2 spaces. Unicorn has the ability of the racer currently in last place (if tied, choose one).",
  },
  valkyrie: {
    originalRules:
      "MANDATORY: Whenever two racers share a space, you choose one of them to be destroyed. Then you and the racer not destroyed both advance 2 spaces.",
  },
  vampire: {
    originalRules:
      "You may choose to reroll any die roll but must keep the new roll. SHARE SPACE: You may have each racer that share a space with you lose all abilities for the rest of the race and gain Vampire's ability.",
  },
  vampiress: {
    originalRules:
      "Instead of your turn, you may roll 2d6 and advance the higher roll. SHARE SPACE: Each racer that shares a space with you loses all abilities for the rest of the race and gain Vampiress's ability.",
  },
  velociraptor: {
    originalRules:
      "SHARE SPACE: Give each racer sharing a space with you a hunt counter and advance 1 space. If any of those players already have a hunt token, then destroy those racers. They do not get a replacement racer.",
  },
  viceroy: {
    originalRules:
      "MANDATORY: At the start of the race, pick a number. Whenever that number is rolled, place a point on this card. Once 6 points are on this card, remove a point instead. At 0 points, start adding points again. Gain all points left on this card at the end of the race.",
  },
  viking: {
    originalRules:
      "BATTLE: WIN: You advance 2 spaces and the opponent moves back 1 space. LOSE: Opponent advances 1 space.",
  },
  vulture: {
    originalRules:
      "MANDATORY: Instead of your turn if there is a discard pile, remove the top card of the discard pile from the game and advance double the cost of that racer.",
  },
  wacky_wavy_inflatable: {
    originalRules:
      "MANDATORY: If a racer is directly in front Wack Wavy Inflatable, that racer advances 1 space. If a racer is directly behind Wack Wavy Inflatable, that racer move back 1 space.",
  },
  war: {
    originalRules:
      "RACE START: At the start of the race, battle each other racer. Advance 1 space for each battle you win. MARKED SPACE: Battle each other racer. Advance 1 space for each battle you win.",
  },
  warrior: {
    originalRules:
      "BATTLE: WIN: You advance 5 spaces. LOSE: You move back 3 spaces.",
  },
  washington: {
    originalRules:
      "If you start your turn on a space that has a 1 in it, you may add 1 to all your die rolls for your turn.",
  },
  water_elemental: {
    originalRules:
      "At the start of the race place 6 water tokens. When moving you do not count spaces with a water token as a space.",
  },
  weevil: {
    originalRules:
      "SHARE SPACE: You may roll 1d6 and advance that many spaces.",
  },
  wendigo: {
    originalRules:
      "BATTLE: WIN: Steal a point from the opponent and that racer moves back 1 space. LOSE: Opponent advances 8 spaces.",
  },
  werewolf_2: {
    originalRules:
      "MANDATORY: If Werewolf is past or is on space 15, he has the ability: \"Add 2 to all your die rolls. If you're ever behind space 15, you lose this ability.\" ",
  },
  will_o_the_wisp: {
    originalRules:
      "During your turn, all racers lose their special ability. Once you reach finish, each racer loses their special ability for the remainder of the race.",
  },
  witch: {
    originalRules:
      "Whenever another racer passes you, you may have them lose their next turn. If you do, you move back 1 space.",
  },
  wizard: {
    originalRules:
      "START OF TURN: You may roll a die. Any racers that many spaces ahead of you go back 3 spaces.",
  },
  wolf: {
    originalRules:
      "MANDATORY: At the start of your turn, gain a food counter. Once you have ten counters, instead lose a counter at the start of your turn.",
  },
  wraith: {
    originalRules:
      "INSTEAD OF TURN: You may move to the current leader's space.",
  },
  wrestler: {
    originalRules:
      "BATTLE: You may remove one of your five chair tokens from the game to add 1 to one of your battle rolls. WIN: Advance 2 spaces. LOSE: Move back 2 spaces.",
  },
  yama: {
    originalRules:
      "SHARE SPACE: Destroy each racer sharing a space with Yama and then they each advance 1 space. You choose the replacement racers by looking at top two cards of racer deck and giving",
  },
  yeti: {
    originalRules:
      "MANDATORY: Instead of your turn, roll 1d8, 1d10, and 1d12 and advance the result of the lowest rolled result (only that roll triggers abilities).",
  },
  zartan: {
    originalRules:
      "MARKED SPACE: Move all other racers to the closest marked space behind Zartan.",
  },
  zebra: {
    originalRules:
      "MANDATORY: Instead of your turn, roll 1d20 and advance the result if it is odd. Otherwise, you do not advance.",
  },
  zephyrus: {
    originalRules:
      "INSTEAD OF TURN: Instead of your turn, roll 2d6. You only advance on doubles, 7, or a 12. Otherwise, you advance 1 space.",
  },
  zombie: {
    originalRules:
      "Instead of your turn, you may advance 3 spaces. SHARE SPACE: Each racer that shares a space with you loses all abilities for the rest of the race and gain Zombie's ability.",
  },
  zeus: {
    originalRules:
      "RACE START: Place 4 lightning counters onto the board each at least 2 spaces apart. If another racer shares a space with a lightning counter, they are destroyed and you advance 4 spaces.",
  },
};

export function isCustomRacerId(
  id: string,
): id is CustomRacerId | (typeof ALT_CUSTOM_RACER_IDS)[number] {
  return (
    (CUSTOM_RACER_IDS as readonly string[]).includes(id) ||
    isAltCustomRacerId(id)
  );
}

/**
 * The racer pool used by the draft. Custom fan cards are only included when the
 * game was created with custom cards enabled. Cards marked BLOCKED stay in the
 * catalogue but are not dealt.
 */
export function getDraftRacerIds(customRacersEnabled = false): string[] {
  const originalRacerIds = RACER_IDS.filter(
    (id) => !(SECOND_WIND_RACER_IDS as readonly string[]).includes(id),
  );
  return customRacersEnabled
    ? [
        ...originalRacerIds,
        ...CUSTOM_IMPLEMENTED_RACER_IDS,
        ...getAltDraftRacerIds(),
      ]
    : originalRacerIds;
}

export function getAnyRacer(
  id: string,
):
  | RacerDefinition
  | CustomRacerDefinition
  | AltCustomRacerDefinition
  | undefined {
  return (
    (RACERS as Record<string, RacerDefinition | undefined>)[id] ??
    (CUSTOM_RACERS as Record<string, CustomRacerDefinition | undefined>)[id] ??
    (ALT_CUSTOM_RACERS as Record<string, AltCustomRacerDefinition | undefined>)[
      id
    ]
  );
}
