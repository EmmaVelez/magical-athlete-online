/**
 * Twisty Twirl twist deck.
 *
 * Text confirmed by the user on 2026-12-04 as the 13-card deck. The twist is
 * drawn once per race when the first racer passes from space 13 to space 14 on
 * Twisty Twirl. It does not exist on Whirly World.
 */
export const TWIST_CARD_IDS = [
  "bio_hazard_containment_breach",
  "the_fans_demand_chaos",
  "finish_line_infestation",
  "conveyor_belt_reversed",
  "chaos_wand_for_all",
  "mirror_world_confirmed",
  "scrying_pool_hazard",
  "the_leaking_pinata",
  "cease_of_randomness",
  "time_imp_trample",
  "feast_on_the_ground",
  "season_finale_showdown",
  "the_swap_meet"
] as const;

export type TwistCardId = (typeof TWIST_CARD_IDS)[number];

export interface TwistCardDefinition {
  id: TwistCardId;
  name: string;
  text: string;
  verificationStatus: "VERIFIED";
}

export const TWIST_CARDS: Record<TwistCardId, TwistCardDefinition> = {
  bio_hazard_containment_breach: {
    id: "bio_hazard_containment_breach",
    name: "Bio-Hazard Containment Breach",
    text: "The Devourer appears at Start and moves a d6 after every turn. Any runner it passes is ELIMINATED!",
    verificationStatus: "VERIFIED"
  },
  the_fans_demand_chaos: {
    id: "the_fans_demand_chaos",
    name: "The Fans Demand Chaos",
    text: "Draw the next 2 twist cards and apply both in order.",
    verificationStatus: "VERIFIED"
  },
  finish_line_infestation: {
    id: "finish_line_infestation",
    name: "Finish Line Infestation",
    text: "Any runner that stops on the 2 spaces just before the Finish is pushed back 5.",
    verificationStatus: "VERIFIED"
  },
  conveyor_belt_reversed: {
    id: "conveyor_belt_reversed",
    name: "Conveyor Belt Reversed",
    text: "The whole race changes direction: Start becomes Finish and Finish becomes Start!",
    verificationStatus: "VERIFIED"
  },
  chaos_wand_for_all: {
    id: "chaos_wand_for_all",
    name: "Chaos Wand For All",
    text: "After each turn a die is rolled and that many turns are skipped.",
    verificationStatus: "VERIFIED"
  },
  mirror_world_confirmed: {
    id: "mirror_world_confirmed",
    name: "Mirror World Confirmed",
    text: "All runners warp to the space after Start. Everyone gets +3 to Main Move for the rest of the race.",
    verificationStatus: "VERIFIED"
  },
  scrying_pool_hazard: {
    id: "scrying_pool_hazard",
    name: "Scrying Pool Hazard",
    text: "Any runner whose Main Move is 6 or more spaces is ELIMINATED.",
    verificationStatus: "VERIFIED"
  },
  the_leaking_pinata: {
    id: "the_leaking_pinata",
    name: "The Leaking Pinata",
    text: "A point chip lands on every empty space after the first corner. Stop on one to collect it.",
    verificationStatus: "VERIFIED"
  },
  cease_of_randomness: {
    id: "cease_of_randomness",
    name: "Cease of Randomness",
    text: "Every player rolls once: that number is the result of all their rolls for the rest of the race.",
    verificationStatus: "VERIFIED"
  },
  time_imp_trample: {
    id: "time_imp_trample",
    name: "Time Imp Trample",
    text: "The runner that triggered this card is removed from this race but joins the next race as an extra runner!",
    verificationStatus: "VERIFIED"
  },
  feast_on_the_ground: {
    id: "feast_on_the_ground",
    name: "Feast on the Ground",
    text: "The runner in last place immediately moves 7.",
    verificationStatus: "VERIFIED"
  },
  season_finale_showdown: {
    id: "season_finale_showdown",
    name: "Season Finale Showdown",
    text: "The 1st and 2nd place runners run a short dice duel from corner 2 to decide the cup!",
    verificationStatus: "VERIFIED"
  },
  the_swap_meet: {
    id: "the_swap_meet",
    name: "The Swap Meet",
    text: "Every player draws a new runner card and may swap it for their runner on the track.",
    verificationStatus: "VERIFIED"
  }
};

/** Ordered deck; shuffle when dealing. */
export const TWIST_DECK: TwistCardId[] = [...TWIST_CARD_IDS];
