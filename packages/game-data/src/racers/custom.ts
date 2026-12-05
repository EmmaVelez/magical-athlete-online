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
  type AltCustomRacerDefinition
} from "./alt-custom";

/**
 * Fan-made cards from `magicalAthleteRacers.pdf`.
 *
 * Baba Yaga is intentionally absent: an official Baba Yaga card already exists.
 * Abilities are implemented by the custom handler module; racers with more than
 * one trigger use additional ability slots on the same racer id.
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
  "chief",
  "chicken",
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
  "death_worm"
] as const;

export type CustomRacerId = (typeof CUSTOM_RACER_IDS)[number];

export interface CustomCardSource {
  document: "magicalAthleteRacers.pdf";
  page: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;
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

export function customAbilityId(
  id: CustomRacerId,
  slot = "main"
): string {
  return `custom_${id}_${slot}`;
}

const custom = (
  id: CustomRacerId,
  name: string,
  page: CustomCardSource["page"],
  abilityName: string,
  summary: string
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
  notes: ["Fan-made card; ability implemented by the custom handler module."]
});

/** Fan cards from the second supplied batch (pages 6–10). */
const newCard = (
  id: CustomRacerId,
  name: string,
  page: CustomCardSource["page"],
  abilityName: string,
  summary: string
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
  notes: ["Fan-made card; ability implemented by the custom handler module."]
});

export const CUSTOM_RACERS: Record<CustomRacerId, CustomRacerDefinition> = {
  achilles: custom(
    "achilles",
    "Achilles",
    1,
    "Mandatory",
    "Adds 2 to all of your die rolls. On a marked space, move back 6."
  ),
  acrobat: custom(
    "acrobat",
    "Acrobat",
    1,
    "Mandatory",
    "At the start of your turn, may move to the closest space ahead containing a racer, token, counter, or point."
  ),
  adventurer: custom(
    "adventurer",
    "Adventurer",
    1,
    "Mandatory",
    "Instead of your turn, roll 1d12. A 1 moves you to the finish; otherwise advance 1."
  ),
  ahool: custom(
    "ahool",
    "Ahool",
    1,
    "Marked Space",
    "May swap with a racer that ends its turn on a marked space. On a marked space, may swap with any racer."
  ),
  air_elemental: custom(
    "air_elemental",
    "Air Elemental",
    1,
    "Race Start",
    "Places two air counters at race start. Racers landing on the first return to start; the second sends them to space 15."
  ),
  alien: custom(
    "alien",
    "Alien",
    1,
    "Mandatory · Marked Space",
    "On a marked space, move all racers to the space directly in front of you."
  ),
  alligator: custom(
    "alligator",
    "Alligator",
    1,
    "Share Space",
    "On a shared space, may destroy the other racer, then roll 1d4 and advance that many spaces."
  ),
  allosaurus: custom(
    "allosaurus",
    "Allosaurus",
    1,
    "Passive",
    "Whenever another racer moves 4 spaces forward or back for any reason, you move 4 spaces the same way."
  ),
  amazon: custom(
    "amazon",
    "Amazon",
    1,
    "Instead of Turn",
    "Instead of your turn, advance 5 spaces."
  ),
  amphisbaena: custom(
    "amphisbaena",
    "Amphisbaena",
    2,
    "Passive",
    "May destroy a racer directly in front of or behind your space."
  ),
  android: custom(
    "android",
    "Android",
    2,
    "Mandatory",
    "Instead of your turn, advance 1, then 2, 3, 4, and 5 spaces on successive turns; afterwards always advance 5."
  ),
  angel: custom(
    "angel",
    "Angel",
    2,
    "Race Start",
    "Places five aura counters at race start. Landing on one advances you 2 spaces or another racer 1 space."
  ),
  ant: custom(
    "ant",
    "Ant",
    2,
    "Instead of Turn",
    "Instead of your turn, roll 1d4 plus 1 and advance the result."
  ),
  apparition: custom(
    "apparition",
    "Apparition",
    2,
    "Start of Turn",
    "At the start of your turn, may advance 1 space for each racer in front of you."
  ),
  archer: custom(
    "archer",
    "Archer",
    2,
    "Passive",
    "May destroy a racer exactly 3 spaces ahead, then advance 1 space."
  ),
  archivist: custom(
    "archivist",
    "Archivist",
    2,
    "Instead of Turn",
    "Instead of your turn, roll 1d10. A 9 or 10 does not advance; otherwise advance the number rolled."
  ),
  argus: custom(
    "argus",
    "Argus",
    2,
    "Mandatory",
    "Racers cannot move past Argus unless they start on his space or use a non-roll ability. Sharing with two or more racers at turn start loses the turn."
  ),
  aristocrat: custom(
    "aristocrat",
    "Aristocrat",
    2,
    "Mandatory · Share Space",
    "Starts the race with 5 points. On a shared space, lose 1 point and move back 1 space."
  ),
  armadillo: custom(
    "armadillo",
    "Armadillo",
    3,
    "Mandatory · Share Space",
    "Cannot be destroyed. On a shared space, advance 2 spaces."
  ),
  assassin: custom(
    "assassin",
    "Assassin",
    3,
    "Pre-Race",
    "After the draft and before the first race, may destroy one racer without a replacement."
  ),
  astronaut: custom(
    "astronaut",
    "Astronaut",
    3,
    "Mandatory",
    "Instead of your turn, roll 3d20 and advance the total. Finishing on the first or second turn does not place."
  ),
  atlas: custom(
    "atlas",
    "Atlas",
    3,
    "Mandatory",
    "Starts at space 22, advances 1 instead of rolling, can never go behind 22, and is never considered the leader."
  ),
  baker: custom(
    "baker",
    "Baker",
    3,
    "Mandatory · Share Space · Marked Space",
    "Starts with 10 food counters. A shared space spends one to advance 1; a marked space gives one to another player."
  ),
  banshee: custom(
    "banshee",
    "Banshee",
    3,
    "Start of Turn",
    "At the start of your turn, may move any racer to the space directly behind Banshee."
  ),
  bard: custom(
    "bard",
    "Bard",
    3,
    "Passive",
    "Whenever any player rolls a 6, may advance 1 space."
  ),
  baron: custom(
    "baron",
    "Baron",
    3,
    "Mandatory · Marked Space · Share Space",
    "On a marked space, gain 1 point and advance 1. On a shared space, lose 1 point and move back 1."
  ),
  baronet: custom(
    "baronet",
    "Baronet",
    4,
    "Mandatory · Marked Space · Share Space",
    "On a marked space, lose 1 point and move back 1. On a shared space, gain 1 point and advance 1."
  ),
  basilisk: custom(
    "basilisk",
    "Basilisk",
    4,
    "Share Space",
    "On a shared space, may destroy every other racer there and advance 5 spaces per racer destroyed."
  ),
  bear: custom(
    "bear",
    "Bear",
    4,
    "Mandatory",
    "Places 12 food counters on the board at race start. Landing on one collects it; another player landing on one removes it."
  ),
  beetle: custom(
    "beetle",
    "Beetle",
    4,
    "Share Space",
    "On a shared space, may roll 1d4 and advance that many spaces."
  ),
  behemoth: custom(
    "behemoth",
    "Behemoth",
    4,
    "Mandatory",
    "Instead of your turn, roll 1d10 minus 1 and advance the result. Battles use the same 1d10 minus 1."
  ),
  beipiaosaurus: custom(
    "beipiaosaurus",
    "Beipiaosaurus",
    4,
    "Passive",
    "Whenever another racer moves 2 spaces forward or back for any reason, you move 2 spaces the same way."
  ),
  bigfoot: custom(
    "bigfoot",
    "Bigfoot",
    4,
    "Mandatory",
    "All other racers start at space 15 if they are not already elsewhere. You add 6 to all of your die rolls."
  ),
  birds_of_paradise: custom(
    "birds_of_paradise",
    "Birds of Paradise",
    4,
    "Race Start",
    "At race start, roll 1d12 and start on the space equal to the roll."
  ),
  blob: custom(
    "blob",
    "Blob",
    4,
    "Mandatory · Share Space",
    "On a shared space, place a Blob counter two spaces ahead of that racer; placing all five moves you to the finish."
  ),
  bouncer: custom(
    "bouncer",
    "Bouncer",
    5,
    "Share Space",
    "On a shared space, the other racer moves back 3 spaces or rolls 1d6 and moves back that much."
  ),
  bounty_hunter: custom(
    "bounty_hunter",
    "Bounty Hunter",
    5,
    "Race Start",
    "At race start, choose a player. Sharing with their racer moves you to the finish and them to start."
  ),
  bride: custom(
    "bride",
    "Bride",
    5,
    "Share Space",
    "On a shared space with a male racer, move to space 15; otherwise advance 2 spaces."
  ),
  brownie: custom(
    "brownie",
    "Brownie",
    5,
    "Mandatory",
    "Instead of your turn, advance 1 space. Reaching or passing space 8 moves you to the finish."
  ),
  bunny: custom(
    "bunny",
    "Bunny",
    5,
    "Instead of Turn",
    "Instead of your turn, advance 3 spaces."
  ),
  bunyip: custom(
    "bunyip",
    "Bunyip",
    5,
    "Marked Space",
    "On a marked space, may move all other racers back 3 spaces."
  ),
  burning_man: custom(
    "burning_man",
    "Burning Man",
    5,
    "Mandatory",
    "Starts on space 8. If any racer passes Burning Man, you lose the race and leave the board for the rest of the race."
  ),
  butcher: custom(
    "butcher",
    "Butcher",
    5,
    "Mandatory · Share Space",
    "On a shared space, destroy the other racer, advance 1 space, and gain a food counter."
  ),
  butterfly: custom(
    "butterfly",
    "Butterfly",
    5,
    "Instead of Turn",
    "Instead of your turn, roll 1d4 plus 3 and advance the result."
  ),
  canary: newCard(
    "canary",
    "Canary",
    6,
    "Passive",
    "Canary has the ability of the racer currently in the lead."
  ),
  caterpillar: newCard(
    "caterpillar",
    "Caterpillar",
    6,
    "Conditional",
    "On or past space 15, may roll 1d4 plus 3 instead of taking a turn."
  ),
  cecaelia: newCard(
    "cecaelia",
    "Cecaelia",
    6,
    "Mandatory",
    "When any player rolls a 3, advance 4; when any player rolls a 5, move back 4."
  ),
  centipede: newCard(
    "centipede",
    "Centipede",
    6,
    "Instead of Turn",
    "Roll 1d20 and advance half the total; on a 1, lose the race."
  ),
  chameleon: newCard(
    "chameleon",
    "Chameleon",
    6,
    "Race Start",
    "Draw two racer cards, keep one ability, and discard the other."
  ),
  chaos: newCard(
    "chaos",
    "Chaos",
    6,
    "Marked Space",
    "On a marked space, may have every player pass their racer card to the right."
  ),
  chef: newCard(
    "chef",
    "Chef",
    7,
    "Mandatory · Share Space · Marked Space",
    "Starts with 10 food counters; gives one to a sharer and loses one on a marked space."
  ),
  chief: newCard(
    "chief",
    "Chief",
    7,
    "Passive",
    "Whenever you roll a 2, you may reroll that die."
  ),
  chicken: newCard(
    "chicken",
    "Chicken",
    7,
    "Mandatory · Share Space",
    "Instead of your turn, roll 1d8; on a shared space, move back 1."
  ),
  chihuahua: newCard(
    "chihuahua",
    "Chihuahua",
    7,
    "Race Start · Share Space",
    "Gives each player an ankle counter; destroys sharing racers that still have one."
  ),
  chimera: newCard(
    "chimera",
    "Chimera",
    7,
    "Battle",
    "Always battles with 1d10; win to advance 3, lose to go back 3 while the opponent advances 3."
  ),
  chinese_dragon: newCard(
    "chinese_dragon",
    "Chinese Dragon",
    7,
    "Instead of Turn",
    "May move any other racer to space 12."
  ),
  chupacabra: newCard(
    "chupacabra",
    "Chupacabra",
    7,
    "Start of Turn · Share Space",
    "Advances 1 per capture counter; sharing places a capture counter and moves it back 1."
  ),
  cicada: newCard(
    "cicada",
    "Cicada",
    7,
    "Instead of Turn",
    "If at least 16 spaces from the finish, may advance 15 but loses the next 4 turns."
  ),
  cleric: newCard(
    "cleric",
    "Cleric",
    7,
    "Passive",
    "When 3 or more racers share a space, may advance 10 and move one of them back 3."
  ),
  clone: newCard(
    "clone",
    "Clone",
    8,
    "Mandatory",
    "Starts with two clone tokens and rolls for each; only the token that finishes is removed."
  ),
  clown: newCard(
    "clown",
    "Clown",
    8,
    "End of Turn",
    "At end of turn, switch cards with any opponent other than the player who gave you Clown."
  ),
  clownfish: newCard(
    "clownfish",
    "Clownfish",
    8,
    "End of Turn · Share Space",
    "At end of turn, switch cards with a racer sharing your space, then advance 1."
  ),
  cobra: newCard(
    "cobra",
    "Cobra",
    8,
    "Mandatory",
    "Destroys any racer exactly two spaces ahead and advances by that racer's replacement cost."
  ),
  cockroach: newCard(
    "cockroach",
    "Cockroach",
    8,
    "Share Space",
    "May roll 1d10 and advance; if that puts you in the lead, lose your next turn."
  ),
  cocoon: newCard(
    "cocoon",
    "Cocoon",
    8,
    "Passive",
    "Starts on space 15, never advances on its turn, and advances 4 whenever passed."
  ),
  conch: newCard(
    "conch",
    "Conch",
    8,
    "Race Start",
    "Rolls 1d8 at race start and begins on the rolled space."
  ),
  conjurer: newCard(
    "conjurer",
    "Conjurer",
    8,
    "Passive",
    "May reroll the first roll of your turn, but must keep the new roll."
  ),
  cop: newCard(
    "cop",
    "Cop",
    9,
    "Mandatory",
    "Gives speeding tickets to players who pass, follows behind them, and may be paid to clear tickets."
  ),
  cowgirl: newCard(
    "cowgirl",
    "Cowgirl",
    9,
    "Passive",
    "Whenever any player rolls a 2, may advance 1 space."
  ),
  coyote: newCard(
    "coyote",
    "Coyote",
    9,
    "Mandatory · Share Space · Marked Space",
    "Gains food on a share when at 5 or less; loses food on a marked space."
  ),
  cricket: newCard(
    "cricket",
    "Cricket",
    9,
    "Instead of Turn",
    "May roll 1d4 plus 2 and advance the result."
  ),
  crocodile: newCard(
    "crocodile",
    "Crocodile",
    9,
    "Share Space",
    "May destroy a sharing racer, then roll 1d6 and advance."
  ),
  crusader: newCard(
    "crusader",
    "Crusader",
    9,
    "Battle",
    "Wins a point in battle; loses a point to the opponent on a loss."
  ),
  cthulhu: newCard(
    "cthulhu",
    "Cthulhu",
    9,
    "Mandatory",
    "Every player must finish an extra time; after another racer finishes, may advance 6 instead of taking a turn."
  ),
  cultist: newCard(
    "cultist",
    "Cultist",
    9,
    "Mandatory",
    "Other racers must land on the finish exactly or overshoot and move backward for the rest of their movement."
  ),
  cupid: newCard(
    "cupid",
    "Cupid",
    9,
    "Passive",
    "Whenever a male and female racer share a space, may advance 5 spaces."
  ),
  cyborg: newCard(
    "cyborg",
    "Cyborg",
    10,
    "Mandatory",
    "Alternates rolling 1d6 minus 1 with advancing 4 on the following turn."
  ),
  cyclops: newCard(
    "cyclops",
    "Cyclops",
    10,
    "Mandatory",
    "Advances 7 whenever a 1 is rolled; on its turn it only advances after rolling a 1."
  ),
  dalmatian: newCard(
    "dalmatian",
    "Dalmatian",
    10,
    "Mandatory",
    "Never advances normally; adds 2d20 to its race total and finishes at 101."
  ),
  dame: newCard(
    "dame",
    "Dame",
    10,
    "Mandatory · Share Space",
    "On a share with a male racer, advances to the closest marked space ahead; otherwise advances 1."
  ),
  dancing_hut: newCard(
    "dancing_hut",
    "Dancing Hut",
    10,
    "Mandatory · Share Space",
    "On a share, a chosen player guesses a number; a correct guess advances them, otherwise the Hut advances."
  ),
  daredevil: newCard(
    "daredevil",
    "Daredevil",
    10,
    "Mandatory",
    "Instead of your turn, roll 1d4 and advance; placing scores triple points."
  ),
  dark_elf: newCard(
    "dark_elf",
    "Dark Elf",
    10,
    "Mandatory",
    "Instead of your turn, roll 1d12 and advance only if the result is odd."
  ),
  dealer: newCard(
    "dealer",
    "Dealer",
    10,
    "Mandatory",
    "Instead of your turn, discard the top racer card and advance twice its cost."
  ),
  death_worm: newCard(
    "death_worm",
    "Death Worm",
    10,
    "Battle",
    "Wins by destroying the opponent and advancing their cost; loses by letting them advance their cost."
  )
};

export const CUSTOM_RACER_LIST = Object.values(CUSTOM_RACERS);

/** Base fan batch plus the third supplied batch, for catalog/UI counts. */
export const ALL_CUSTOM_RACER_LIST = [
  ...CUSTOM_RACER_LIST,
  ...ALT_CUSTOM_RACER_LIST
];

export const CUSTOM_RACER_CARD_TEXT: Record<CustomRacerId, RacerCardText> = {
  achilles: {
    originalRules:
      "Achilles adds 2 to all of your die rolls (including battles). MARKED SPACE: Back 6 spaces."
  },
  acrobat: {
    originalRules:
      "At the start of your turn, you may move to the closest space ahead of you containing another racer, token, counter, or point."
  },
  adventurer: {
    originalRules:
      "Instead of your turn, roll 1d12. If you roll a \"1,\" move to finish. Otherwise, advance 1 space."
  },
  ahool: {
    originalRules:
      "Whenever another racer ends a turn on a marked space, you may switch spaces with that racer. MARKED SPACE: You may switch spaces with any racer."
  },
  air_elemental: {
    originalRules:
      "At the start of the race, place an air counter on any space between space 5 and 10 and another air counter on any space between space 20 and 25. If another character shares a space with the first air counter, they move back to start. If another character shares a space with the second air counter, that character moves back to space 15."
  },
  alien: {
    originalRules:
      "MANDATORY MARKED SPACE: Move all racers to the space directly in front of you."
  },
  alligator: {
    originalRules:
      "SHARE SPACE: You may destroy the racer sharing a space with Alligator and then roll 1d4 and advance that many spaces."
  },
  allosaurus: {
    originalRules:
      "Whenever another racer advances 4 spaces for any reason, you also advance 4 spaces. The same is true for moving back 4 spaces."
  },
  amazon: {
    originalRules: "INSTEAD OF TURN: Instead of your turn, you may advance 5 spaces."
  },
  amphisbaena: {
    originalRules:
      "If any racer is in the space directly in front or behind your space, you may destroy that racer."
  },
  android: {
    originalRules:
      "MANDATORY: Instead of your turn, advance 1, 2, 3, 4, then 5 spaces for Android's 1st, 2nd, 3rd, 4th, and 5th turn of the race respectively. After that, Android gains the ability \"Instead of your turn, advance 5 spaces.\""
  },
  angel: {
    originalRules:
      "RACE START: Place 5 aura counters onto five empty spaces, each at least three spaces apart. If you share a space with an aura counter, you advance 2 spaces. If another racer does, they advance 1 space."
  },
  ant: {
    originalRules:
      "Instead of you turn, you may roll 1d4 plus 1 and advance the result."
  },
  apparition: {
    originalRules:
      "START OF TURN: At the start of your turn, you may advance 1 space for each racer in front of you."
  },
  archer: {
    originalRules:
      "If any racer is exactly 3 spaces ahead of you, you may destroy that racer and then advance 1 space."
  },
  archivist: {
    originalRules:
      "INSTEAD OF TURN: You may roll 1d10. If you roll a 9 or 10, you do not advance. Otherwise, advance the number of spaces rolled."
  },
  argus: {
    originalRules:
      "MANDATORY: Racers cannot move past Argus unless they start on the same space as him or use a non-die rolling ability. If a character would move past Argus, they move to his space instead. At the start of your turn, if you share a space with two or more racers, you lose your turn."
  },
  aristocrat: {
    originalRules:
      "MANDATORY: At race start, gain 5 points. SHARE SPACE: Lose a point and move back 1 space. After the race, keep all the points you did not lose."
  },
  armadillo: {
    originalRules:
      "Armadillo cannot be destroyed. Ignore any effects that do so. SHARE SPACE: Advance 2 spaces."
  },
  assassin: {
    originalRules:
      "Between the draft and the start of the first race, you may destroy one racer. They do not get a replacement."
  },
  astronaut: {
    originalRules:
      "MANDATORY: Instead of your turn, roll 3d20 and advance the total. If you reach finish on your first or second turn, you do not place."
  },
  atlas: {
    originalRules:
      "MANDATORY: Atlas starts the race at space 22. Instead of your turn, you advance 1 space. Atlas may never go behind space 22, ignore any abilities that force him to do so. Atlas is never considered to be in the lead."
  },
  baker: {
    originalRules:
      "MANDATORY: At the start of the race place 10 food counters on this card. SHARE SPACE: Remove a food counter from this card and then you advance 1 space. MARKED SPACE: Give a food counter to another player of your choice. Keep all food counters left on this card at the end of the race."
  },
  banshee: {
    originalRules:
      "START OF TURN: You may move any racer to the space directly behind Banshee."
  },
  bard: {
    originalRules:
      "Whenever a player rolls a \"6,\" you may advance 1 space."
  },
  baron: {
    originalRules:
      "MANDATORY: MARKED SPACE: Gain a point and advance 1 space. SHARE SPACE: Lose a point and move back 1 space."
  },
  baronet: {
    originalRules:
      "MANDATORY: MARKED SPACE: Lose a point and move back 1 space. SHARE SPACE: Gain a point and advance 1 space."
  },
  basilisk: {
    originalRules:
      "SHARE SPACE: You may destroy each racer that shares a space with you. If you do, you advance 5 spaces for each racer destroyed."
  },
  bear: {
    originalRules:
      "MANDATORY: At the start of the race, place 12 food counters onto the board on separate spaces. If you share a space with a food counter, gain that counter. If another player shares a space with a food counter, remove it from the board."
  },
  beetle: {
    originalRules:
      "SHARE SPACE: You may roll 1d4 and advance that many spaces."
  },
  behemoth: {
    originalRules:
      "MANDATORY: Instead of your turn, roll 1d10 and subtract 1 from the roll, then advance that many spaces. Behemoth battles with the 1d10 minus 1."
  },
  beipiaosaurus: {
    originalRules:
      "Whenever another racer advances 2 spaces for any reason, you also advance 2 spaces. The same is true for moving back 2 spaces."
  },
  bigfoot: {
    originalRules:
      "MANDATORY: All other racers start at space 15 if they do not already start on a different space (share space abilities will trigger in turn order). You add 6 to all of your die rolls."
  },
  birds_of_paradise: {
    originalRules:
      "RACE START: At the start of the race, roll 1d12. You start the race on the space equal to the number rolled."
  },
  blob: {
    originalRules:
      "MANDATORY: SHARE SPACE: Place a Blob counter two spaces in front of that racer, this applies to blob counters as well. If you place all five Blob counters, move to finish."
  },
  bouncer: {
    originalRules:
      "SHARE SPACE: The racer sharing a space with you must choose to either move back 3 spaces or roll 1d6 and move back that many spaces."
  },
  bounty_hunter: {
    originalRules:
      "RACE START: Choose a player. If you share a space with that player's racer, move to finish and that player's racer moves to start."
  },
  bride: {
    originalRules:
      "SHARE SPACE: If the racer you share a space with is male, move to space 15. Otherwise, advance 2 spaces."
  },
  brownie: {
    originalRules:
      "MANDATORY: Instead of your turn, you advance 1 space. Move to finish once you reach or pass space 8."
  },
  bunny: {
    originalRules: "INSTEAD OF TURN: Instead of your turn, you advance 3 spaces."
  },
  bunyip: {
    originalRules:
      "MARKED SPACE: You may move all other racers back 3 spaces."
  },
  burning_man: {
    originalRules:
      "MANDATORY: You start on space 8. If a racer passes Burning Man, you lose the race. Remove your token or tokens from the board for the remainder of the current race."
  },
  butcher: {
    originalRules:
      "MANDATORY: SHARE SPACE: Destroy the racer sharing a space with you, advance 1 space, and gain a food counter."
  },
  butterfly: {
    originalRules:
      "Instead of your turn, you may roll 1d4 plus 3 and advance the result."
  },
  canary: {
    originalRules: "Canary has the ability of the racer currently in the lead."
  },
  caterpillar: {
    originalRules:
      "If Caterpillar is past or is on space 15, he has the ability: \"Instead of your turn, you may roll 1d4 plus 3 and advance the result.\""
  },
  cecaelia: {
    originalRules:
      "MANDATORY: Whenever a player rolls a 3, advance 4 spaces. Whenever player rolls a 5, move back 4 spaces."
  },
  centipede: {
    originalRules:
      "INSTEAD OF TURN: Instead of your turn, roll 1d20 and advance half the total. If you roll a \"1\", you lose the race. Remove your token from the board."
  },
  chameleon: {
    originalRules:
      "RACE START: At the start of the race, draw two racer cards from the top of the racer deck. Choose one and discard the other. Chameleon has the ability of the selected racer (Chameleon is still considered a female racer)."
  },
  chaos: {
    originalRules:
      "MARKED SPACE: You may have all players pass their racer card to the player to the right (including you)."
  },
  chef: {
    originalRules:
      "MANDATORY: At the start of the race place 10 food counters onto this card. SHARE SPACE: Give a food counter to the player sharing your space and then you advance 1 space. MARKED SPACE: Remove a food counter from this card. Keep all food counters left on this card at the end of the race."
  },
  chief: {
    originalRules:
      "Whenever you roll a \"2,\" you may reroll that die roll."
  },
  chicken: {
    originalRules:
      "MANDATORY: Instead of your turn, roll 1d8. SHARE SPACE: Move back 1 space."
  },
  chihuahua: {
    originalRules:
      "RACE START: At the start of the race give each player an ankle counter. SHARE SPACE: If the racer you share a space with has an ankle token, they are destroyed and lose the token, and then you advance 6 spaces."
  },
  chimera: {
    originalRules:
      "BATTLE: You always battle with a 1d10. WIN: Advance 3 spaces. LOSE: Go back 3 spaces and the opponent advances 3 spaces."
  },
  chinese_dragon: {
    originalRules:
      "INSTEAD OF TURN: Instead of your turn, you may move any other racer to space 12."
  },
  chupacabra: {
    originalRules:
      "START OF TURN: You may advance 1 space for each capture counter on Chupacabra. SHARE SPACE: Place a capture token on Chupacabra and move back 1 space."
  },
  cicada: {
    originalRules:
      "INSTEAD OF TURN: Instead of your turn if you're at least 16 spaces away from finish, you may advance 15 spaces, if you do you lose your next 4 turns."
  },
  cleric: {
    originalRules:
      "If 3 or more racers ever share the same space, you may advance 10 spaces. Then move one of those racers back 3 spaces."
  },
  clone: {
    originalRules:
      "MANDATORY: At start of the race place both clone tokens on start. On your turn roll for each from first to last. You may place multiple times. If you or a clone token finishes, only remove the token that finished and no other tokens."
  },
  clown: {
    originalRules:
      "END OF TURN: Switch this racer card with any opponent's racer card other than the player who gave you Clown."
  },
  clownfish: {
    originalRules:
      "END OF TURN SHARE SPACE: Switch this racer card with the racer card of the racer you share a space with and then advance 1 space."
  },
  cobra: {
    originalRules:
      "Whenever any racer is exactly two spaces in front of you, destroy that racer and then you advance a number of spaces equal to the cost of their replacement racer."
  },
  cockroach: {
    originalRules:
      "SHARE SPACE: You may roll 1d10 and advance that many spaces then if you're in the lead you lose your next turn."
  },
  cocoon: {
    originalRules:
      "You start on space 15. You do not advance on your turn. Whenever a racer passes you, you advance 4 spaces."
  },
  conch: {
    originalRules:
      "RACE START: At the start of the race, roll 1d8. You start the race on the space equal to the number rolled."
  },
  conjurer: {
    originalRules:
      "You may reroll the first roll for your turn. You must keep the new roll."
  },
  cop: {
    originalRules:
      "MANDATORY: Whenever a player passes you, give that player a speeding ticket counter and move to the space directly behind that racer. Each player subtracts 1 from all of their die rolls for each speeding ticket they have. Any player may give you 1 point to lose all of their tickets."
  },
  cowgirl: {
    originalRules:
      "Whenever a player rolls a \"2,\" you may advance 1 space."
  },
  coyote: {
    originalRules:
      "MANDATORY SHARE SPACE: Gain a food counter if you have 5 or less food counters. MARKED SPACE: Lose a food counter."
  },
  cricket: {
    originalRules:
      "INSTEAD OF TURN: Instead of your turn, you may roll 1d4 plus 2 and advance the result."
  },
  crocodile: {
    originalRules:
      "SHARE SPACE: You may destroy the racer sharing a space with Crocodile and then roll 1d6 and advance that many spaces."
  },
  crusader: {
    originalRules:
      "BATTLE: WIN: Gain a point. LOSE: Opponent gains a point."
  },
  cthulhu: {
    originalRules:
      "MANDATORY: All players must reach finish an additional time before placing. After another racer reaches finish for the first time, you gain the ability: \"Instead of your turn, you may advance 6 spaces.\""
  },
  cultist: {
    originalRules:
      "MANDATORY: All other racers must land on finish by exact count. If they do not land by exact count, they advance to finish and then for the remainder of their movement they move backward."
  },
  cupid: {
    originalRules:
      "Whenever a male and female racer share a space, you may advance 5 spaces."
  },
  cyborg: {
    originalRules:
      "MANDATORY: Each turn, instead of your turn, alternate turns by first rolling 1d6 minus 1 and advancing the total. Then on your next turn advance 4 spaces."
  },
  cyclops: {
    originalRules:
      "MANDATORY: Cyclops advances 7 spaces whenever a \"1\" is rolled. On your turn, you do not advance unless you roll a \"1.\""
  },
  dalmatian: {
    originalRules:
      "MANDATORY: You do not advance on your turn. Instead of your turn, roll 2d20 and add it to your previous rolls this race. As soon as you reach 101, move to finish."
  },
  dame: {
    originalRules:
      "MANDATORY SHARE SPACE: If the racer you share a space with is male, advance to the closest marked space in front of you. Otherwise, advance 1 space."
  },
  dancing_hut: {
    originalRules:
      "MANDATORY SHARE SPACE: Choose a player to guess a number. Roll 1d6. If the number guessed is rolled, the chosen player advances the number rolled. If the player guesses incorrectly, you advance the number rolled."
  },
  daredevil: {
    originalRules:
      "MANDATORY: Instead of your turn, roll 1d4 and advance the result. If you place, you get triple the points."
  },
  dark_elf: {
    originalRules:
      "MANDATORY: Instead of your turn, roll 1d12 and advance the result if it is odd. Otherwise, you do not advance."
  },
  dealer: {
    originalRules:
      "MANDATORY: Instead of your turn, discard the top card of the racer deck. You advance a number of spaces equal to double the cost of the discarded card."
  },
  death_worm: {
    originalRules:
      "BATTLE: WIN: Destroy the opposing racer and advance a number of spaces equal to the destroyed racer's cost. LOSE: Opponent advance a number of spaces equal to their racer's cost."
  }
};

export function isCustomRacerId(
  id: string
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
    (id) => !(SECOND_WIND_RACER_IDS as readonly string[]).includes(id)
  );
  return customRacersEnabled
    ? [...originalRacerIds, ...CUSTOM_RACER_IDS, ...getAltDraftRacerIds()]
    : originalRacerIds;
}

export function getAnyRacer(
  id: string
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