import type { RacerDefinition, RacerId } from "./types";
import { SECOND_WIND_RACERS, SECOND_WIND_RACER_IDS } from "./second-wind";

const source = (page: 22 | 23 | 24 | 25) =>
  ({ document: "magical-athlete.pdf", page }) as const;

const verified = {
  verificationStatus: "VERIFIED",
  implementationStatus: "IMPLEMENTED",
  enabled: false
} as const;

/**
 * Stable roster data. All 36 original abilities are implemented; the release
 * `enabled` flag stays off until scoring-chip values are verified and
 * persistence/identity are ready.
 */
export const RACERS: Record<string, RacerDefinition> = {
  alchemist: {
    id: "alchemist",
    name: "Alchemist",
    abilityId: "alchemist_transmute_n_scoot",
    abilityName: "Transmute 'n' Scoot",
    summary: "When it rolls a 1 or 2 for its main move, it may move 4 instead.",
    source: source(22),
    ...verified,
    notes: ["Card association and visible text confirmed with local Ollama vision plus PDF text coordinates."]
  },
  baba_yaga: {
    id: "baba_yaga",
    name: "Baba Yaga",
    abilityId: "baba_yaga_leg_it",
    abilityName: "Leg It",
    summary: "Trips any racer that stops on Baba Yaga's space, or when Baba Yaga stops on theirs.",
    source: source(22),
    ...verified,
    notes: [
      "Card association and visible text confirmed with local Ollama vision plus PDF text coordinates.",
      "Duelist and Hypnotist interactions do not cancel the relevant trip effects."
    ]
  },
  blimp: {
    id: "blimp",
    name: "Blimp",
    abilityId: "blimp_blow_it",
    abilityName: "Blow It",
    summary: "Before the second corner, Blimp gets +3 to its main move; on or after it, Blimp gets -1.",
    source: source(22),
    ...verified,
    notes: ["User ruling 2026-12-03: use the visible +3 modifier rather than duplicate +2 text."]
  },
  banana: {
    id: "banana",
    name: "Banana",
    abilityId: "banana_the_slip",
    abilityName: "The Slip",
    summary: "Trips racers that pass Banana after the moving racer completes its movement.",
    source: source(22),
    ...verified
  },
  centaur: {
    id: "centaur",
    name: "Centaur",
    abilityId: "centaur_hoofwhack",
    abilityName: "Hoofwhack",
    summary: "When Centaur passes a racer, that racer moves back two spaces, no farther than Start.",
    source: source(22),
    ...verified
  },
  cheerleader: {
    id: "cheerleader",
    name: "Cheerleader",
    abilityId: "cheerleader_rah_rah",
    abilityName: "Rah Rah",
    summary: "May move all racers currently in last place two spaces, then move one space.",
    source: source(22),
    ...verified,
    notes: ["User ruling 2026-12-03: use start-of-turn timing rather than the visible updated card."]
  },
  coach: {
    id: "coach",
    name: "Coach",
    abilityId: "coach_good_hustle",
    abilityName: "Good Hustle",
    summary: "All racers sharing Coach's space, including Coach, receive +1 to their main move.",
    source: source(22),
    ...verified
  },
  copycat: {
    id: "copycat",
    name: "Copycat",
    abilityId: "copycat_copy_that",
    abilityName: "Copy That",
    summary: "Continuously copies the ability of the racer currently in the lead.",
    source: source(22),
    ...verified
  },
  dicemonger: {
    id: "dicemonger",
    name: "Dicemonger",
    abilityId: "dicemonger_dicey_deals",
    abilityName: "Dicey Deals",
    summary: "Every racer may reroll its main move once per turn; Dicemonger moves when another racer rerolls.",
    source: source(22),
    ...verified
  },
  duelist: {
    id: "duelist",
    name: "Duelist",
    abilityId: "duelist_duel",
    abilityName: "Duel!",
    summary: "May duel a racer sharing its space; both roll and the winner moves two spaces. Duelist wins ties.",
    source: source(23),
    ...verified
  },
  egg: {
    id: "egg",
    name: "Egg",
    abilityId: "egg_scramble",
    abilityName: "Scramble",
    summary: "Before the race, draws three racers and selects one ability while retaining the Egg token.",
    source: source(23),
    ...verified
  },
  flip_flop: {
    id: "flip_flop",
    name: "Flip Flop",
    abilityId: "flip_flop_flop_flip",
    abilityName: "Flop Flip",
    summary: "May skip rolling and warp by swapping spaces with another racer.",
    source: source(23),
    ...verified
  },
  genius: {
    id: "genius",
    name: "Genius",
    abilityId: "genius_think_good",
    abilityName: "Think Good",
    summary: "May predict its main-move roll; a correct prediction grants another turn.",
    source: source(23),
    ...verified
  },
  gunk: {
    id: "gunk",
    name: "Gunk",
    abilityId: "gunk_goop_em",
    abilityName: "Goop 'Em",
    summary: "Other racers receive -1 to their main-move amount, not to the underlying die result.",
    source: source(23),
    ...verified
  },
  hare: {
    id: "hare",
    name: "Hare",
    abilityId: "hare_hubris",
    abilityName: "Hubris",
    summary: "Receives +2 to its main move; skips its main move when it starts its turn alone in the lead.",
    source: source(23),
    ...verified,
    notes: ["An alternate printed bronze-point ability exists; verify the applicable card edition."]
  },
  heckler: {
    id: "heckler",
    name: "Heckler",
    abilityId: "heckler_schadenfreude",
    abilityName: "Schadenfreude",
    summary: "Moves two spaces when a racer ends its turn within one space of where it started.",
    source: source(23),
    ...verified
  },
  huge_baby: {
    id: "huge_baby",
    name: "Huge Baby",
    abilityId: "huge_baby_really_huge",
    abilityName: "Really Huge",
    summary: "Other racers cannot remain on Huge Baby's space except Start; they are placed one space behind.",
    source: source(23),
    ...verified
  },
  hypnotist: {
    id: "hypnotist",
    name: "Hypnotist",
    abilityId: "hypnotist_hssssst",
    abilityName: "Hssssst",
    summary: "May warp another racer to its own space.",
    source: source(23),
    ...verified,
    notes: ["User ruling 2026-12-03: use start-of-turn timing rather than the visible updated card."]
  },
  inchworm: {
    id: "inchworm",
    name: "Inchworm",
    abilityId: "inchworm_wriggle",
    abilityName: "Wriggle",
    summary: "When another racer rolls a one, that racer skips its main move and Inchworm moves one space.",
    source: source(24),
    ...verified
  },
  lackey: {
    id: "lackey",
    name: "Lackey",
    abilityId: "lackey_very_good_sire",
    abilityName: "Very Good Sire",
    summary: "When another racer rolls a six, Lackey moves two spaces before that racer moves.",
    source: source(24),
    ...verified,
    notes: ["User ruling 2026-12-03: follow the PDF layout association and use Very Good Sire."]
  },
  leaptoad: {
    id: "leaptoad",
    name: "Leaptoad",
    abilityId: "leaptoad_jumpfrog",
    abilityName: "Jumpfrog",
    summary: "While moving, skips spaces occupied by other racers.",
    source: source(24),
    ...verified
  },
  legs: {
    id: "legs",
    name: "Legs",
    abilityId: "legs_jog",
    abilityName: "Jog",
    summary: "May skip rolling and move five spaces as its main move.",
    source: source(24),
    ...verified
  },
  lovable_loser: {
    id: "lovable_loser",
    name: "Lovable Loser",
    abilityId: "lovable_loser_daww",
    abilityName: "D'Aww",
    summary: "At the start of its turn, receives a bronze 1-point chip if alone in last place.",
    source: source(24),
    ...verified,
    notes: ["User ruling 2026-12-03: use start-of-turn timing and the bronze 1-point chip."]
  },
  magician: {
    id: "magician",
    name: "Magician",
    abilityId: "magician_flop_flip_poof",
    abilityName: "Flop Flip Poof",
    summary: "May reroll its main move up to two times; the most recent roll is active.",
    source: source(24),
    ...verified,
    notes: ["User ruling 2026-12-03: follow the PDF layout association and use Flop Flip Poof."]
  },
  mastermind: {
    id: "mastermind",
    name: "Mastermind",
    abilityId: "mastermind_know_it_all",
    abilityName: "Know-It-All",
    summary: "Predicts the race winner on its first turn; a correct prediction ends the race and Mastermind finishes second.",
    source: source(24),
    ...verified
  },
  mouth: {
    id: "mouth",
    name: "M.O.U.T.H.",
    abilityId: "mouth_chomp",
    abilityName: "Chomp",
    summary: "Eliminates exactly one other racer when stopping on a space containing that racer alone.",
    source: source(24),
    ...verified
  },
  party_animal: {
    id: "party_animal",
    name: "Party Animal",
    abilityId: "party_animal_animal_magnetism",
    abilityName: "Animal Magnetism",
    summary: "Pulls all other racers one space toward itself and gains +1 main move per other racer on its space.",
    source: source(24),
    ...verified,
    notes: ["User ruling 2026-12-03: use start-of-turn timing rather than the visible updated card."]
  },
  romantic: {
    id: "romantic",
    name: "Romantic",
    abilityId: "romantic_ah_love",
    abilityName: "Ah, Love!",
    summary: "Moves two spaces when another racer stops on a space containing exactly one other racer.",
    source: source(25),
    ...verified
  },
  rocket_scientist: {
    id: "rocket_scientist",
    name: "Rocket Scientist",
    abilityId: "rocket_scientist_kablooey",
    abilityName: "Kablooey",
    summary: "After rolling, may double its main-move amount and trip after completing that movement.",
    source: source(25),
    ...verified
  },
  scoocher: {
    id: "scoocher",
    name: "Scoocher",
    abilityId: "scoocher_scooch_scooch",
    abilityName: "Scooch Scooch",
    summary: "Moves one space whenever another racer's ability happens.",
    source: source(25),
    ...verified
  },
  sisyphus: {
    id: "sisyphus",
    name: "Sisyphus",
    abilityId: "sisyphus_keep_rollin",
    abilityName: "Keep Rollin'",
    summary: "Starts with four point chips; rolling a six warps it to Start and costs one point chip.",
    source: source(25),
    ...verified
  },
  skipper: {
    id: "skipper",
    name: "Skipper",
    abilityId: "skipper_salty_dog",
    abilityName: "Salty Dog",
    summary: "Takes the next turn when another racer rolls a one for its main move.",
    source: source(25),
    ...verified
  },
  stickler: {
    id: "stickler",
    name: "Stickler",
    abilityId: "stickler_actually",
    abilityName: "Actually...",
    summary: "Other racers must move the exact amount needed to cross the finish line; overshooting racers do not move.",
    source: source(25),
    ...verified
  },
  suckerfish: {
    id: "suckerfish",
    name: "Suckerfish",
    abilityId: "suckerfish_sucker",
    abilityName: "Sucker!",
    summary: "When a racer sharing its space moves, may also move to that racer's new space.",
    source: source(25),
    ...verified
  },
  third_wheel: {
    id: "third_wheel",
    name: "Third Wheel",
    abilityId: "third_wheel_roll_through",
    abilityName: "Roll Through",
    summary: "Before its main move, may warp to a space occupied by exactly two racers.",
    source: source(25),
    ...verified
  },
  twin: {
    id: "twin",
    name: "Twin",
    abilityId: "twin_double_dip",
    abilityName: "Double Dip",
    summary: "Before the race, may copy a racer that won a previous race while retaining the Twin token.",
    source: source(25),
    ...verified,
    notes: ["User ruling 2026-12-03: use the visible Double Dip card, not the specification's draw-three text."]
  },
  ...SECOND_WIND_RACERS
};

export const RACER_LIST = Object.values(RACERS);
export { SECOND_WIND_RACER_IDS } from "./second-wind";

export function getRacer(id: RacerId): RacerDefinition {
  const racer = RACERS[id];
  if (!racer) {
    throw new Error(`Unknown racer ID: ${id}`);
  }
  return racer;
}
