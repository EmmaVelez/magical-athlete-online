import { RACER_CARD_TEXT } from "../racers/card-text";
import { CUSTOM_ABILITY_DEFINITIONS } from "./custom-definitions";
import type { AbilityDefinition } from "./types";

const description = (racerId: keyof typeof RACER_CARD_TEXT) => {
  const text = RACER_CARD_TEXT[racerId];
  if (!text) return "";
  return text.originalRules;
};

export const ABILITY_DEFINITIONS = [
  {
    id: "alchemist_transmute_n_scoot",
    racerId: "alchemist",
    name: "Transmute 'n' Scoot",
    originalDescription: description("alchemist"),
    timing: "on_roll",
    optional: true,
    trigger: "MAIN_MOVE_ROLLED",
    actorOnly: true,
    handler: "alchemist_transmute"
  },
  {
    id: "baba_yaga_leg_it",
    racerId: "baba_yaga",
    name: "Leg It",
    originalDescription: description("baba_yaga"),
    timing: "on_stop",
    optional: false,
    trigger: "RACERS_SHARE_SPACE",
    participantOnly: true,
    handler: "trip_sharing_racer"
  },
  {
    id: "banana_the_slip",
    racerId: "banana",
    name: "The Slip",
    originalDescription: description("banana"),
    timing: "on_pass",
    optional: false,
    trigger: "RACER_PASSED",
    handler: "trip_passing_racer"
  },
  {
    id: "blimp_blow_it",
    racerId: "blimp",
    name: "Blow It",
    originalDescription: description("blimp"),
    timing: "start_turn",
    optional: false,
    trigger: "RACER_TURN_STARTED",
    actorOnly: true,
    handler: "blimp_corner_modifier"
  },
  {
    id: "centaur_hoofwhack",
    racerId: "centaur",
    name: "Hoofwhack",
    originalDescription: description("centaur"),
    timing: "on_pass",
    optional: false,
    trigger: "RACER_PASSED",
    handler: "move_passed_racer_back"
  },
  {
    id: "cheerleader_rah_rah",
    racerId: "cheerleader",
    name: "Rah Rah",
    originalDescription: description("cheerleader"),
    timing: "start_turn",
    optional: true,
    trigger: "RACER_TURN_STARTED",
    actorOnly: true,
    handler: "cheerleader_rah_rah"
  },
  {
    id: "coach_good_hustle",
    racerId: "coach",
    name: "Good Hustle",
    originalDescription: description("coach"),
    timing: "passive",
    optional: false,
    trigger: "MAIN_MOVE_MODIFIER",
    handler: "modify_shared_main_move"
  },
  {
    id: "copycat_copy_that",
    racerId: "copycat",
    name: "Copy That",
    originalDescription: description("copycat"),
    timing: "passive",
    optional: false,
    handler: "copy_lead_ability"
  },
  {
    id: "dicemonger_dicey_deals",
    racerId: "dicemonger",
    name: "Dicey Deals",
    originalDescription: description("dicemonger"),
    timing: "on_roll",
    optional: false,
    trigger: "DIE_REROLLED",
    handler: "dicemonger_move_on_reroll"
  },
  {
    id: "duelist_duel",
    racerId: "duelist",
    name: "Duel!",
    originalDescription: description("duelist"),
    timing: "on_stop",
    optional: true,
    trigger: "RACERS_SHARE_SPACE",
    participantOnly: true,
    handler: "duel_sharing_racer"
  },
  {
    id: "egg_scramble",
    racerId: "egg",
    name: "Scramble",
    originalDescription: description("egg"),
    timing: "before_race",
    optional: true,
    trigger: "BEFORE_RACE",
    handler: "egg_scramble"
  },
  {
    id: "flip_flop_flop_flip",
    racerId: "flip_flop",
    name: "Flop Flip",
    originalDescription: description("flip_flop"),
    timing: "before_main_move",
    optional: true,
    trigger: "BEFORE_MAIN_MOVE",
    actorOnly: true,
    handler: "flip_flop_swap"
  },
  {
    id: "genius_think_good",
    racerId: "genius",
    name: "Think Good",
    originalDescription: description("genius"),
    timing: "before_main_move",
    optional: true,
    trigger: "BEFORE_MAIN_MOVE",
    actorOnly: true,
    handler: "genius_predict"
  },
  {
    id: "genius_think_good_check",
    racerId: "genius",
    name: "Think Good",
    originalDescription: description("genius"),
    timing: "on_roll",
    optional: false,
    trigger: "MAIN_MOVE_ROLLED",
    handler: "genius_check"
  },
  {
    id: "gunk_goop_em",
    racerId: "gunk",
    name: "Goop 'Em",
    originalDescription: description("gunk"),
    timing: "passive",
    optional: false,
    trigger: "MAIN_MOVE_MODIFIER",
    handler: "modify_other_main_move"
  },
  {
    id: "hare_hubris",
    racerId: "hare",
    name: "Hubris",
    originalDescription: description("hare"),
    timing: "passive",
    optional: false,
    trigger: "MAIN_MOVE_MODIFIER",
    handler: "modify_own_main_move"
  },
  {
    id: "hare_hubris_skip",
    racerId: "hare",
    name: "Hubris",
    originalDescription: description("hare"),
    timing: "start_turn",
    optional: false,
    trigger: "RACER_TURN_STARTED",
    actorOnly: true,
    handler: "hare_skip_if_alone_lead"
  },
  {
    id: "heckler_schadenfreude",
    racerId: "heckler",
    name: "Schadenfreude",
    originalDescription: description("heckler"),
    timing: "on_turn_end",
    optional: false,
    trigger: "RACER_TURN_ENDED",
    handler: "heckler_schadenfreude"
  },
  {
    id: "huge_baby_really_huge",
    racerId: "huge_baby",
    name: "Really Huge",
    originalDescription: description("huge_baby"),
    timing: "on_stop",
    optional: false,
    trigger: "RACERS_SHARE_SPACE",
    participantOnly: true,
    handler: "huge_baby_displace"
  },
  {
    id: "hypnotist_hssssst",
    racerId: "hypnotist",
    name: "Hssssst",
    originalDescription: description("hypnotist"),
    timing: "start_turn",
    optional: true,
    trigger: "RACER_TURN_STARTED",
    actorOnly: true,
    handler: "hypnotist_warp"
  },
  {
    id: "inchworm_wriggle",
    racerId: "inchworm",
    name: "Wriggle",
    originalDescription: description("inchworm"),
    timing: "on_roll",
    optional: false,
    trigger: "MAIN_MOVE_ROLLED",
    handler: "inchworm_wriggle"
  },
  {
    id: "lackey_very_good_sire",
    racerId: "lackey",
    name: "Very Good Sire",
    originalDescription: description("lackey"),
    timing: "on_roll",
    optional: false,
    trigger: "MAIN_MOVE_ROLLED",
    handler: "move_two_on_other_six"
  },
  {
    id: "leaptoad_jumpfrog",
    racerId: "leaptoad",
    name: "Jumpfrog",
    originalDescription: description("leaptoad"),
    timing: "passive",
    optional: false,
    trigger: "MOVEMENT_MODIFIER",
    handler: "leaptoad_jumpfrog"
  },
  {
    id: "legs_jog",
    racerId: "legs",
    name: "Jog",
    originalDescription: description("legs"),
    timing: "before_main_move",
    optional: true,
    trigger: "BEFORE_MAIN_MOVE",
    actorOnly: true,
    handler: "legs_jog"
  },
  {
    id: "lovable_loser_daww",
    racerId: "lovable_loser",
    name: "D'Aww",
    originalDescription: description("lovable_loser"),
    timing: "start_turn",
    optional: false,
    trigger: "RACER_TURN_STARTED",
    actorOnly: true,
    handler: "award_bronze_if_alone_last"
  },
  {
    id: "magician_flop_flip_poof",
    racerId: "magician",
    name: "Flop Flip Poof",
    originalDescription: description("magician"),
    timing: "on_roll",
    optional: true,
    handler: "magician_reroll"
  },
  {
    id: "mastermind_know_it_all",
    racerId: "mastermind",
    name: "Know-It-All",
    originalDescription: description("mastermind"),
    timing: "start_turn",
    optional: true,
    trigger: "RACER_TURN_STARTED",
    actorOnly: true,
    handler: "mastermind_predict"
  },
  {
    id: "mastermind_know_it_all_check",
    racerId: "mastermind",
    name: "Know-It-All",
    originalDescription: description("mastermind"),
    timing: "on_stop",
    optional: false,
    trigger: "RACER_FINISHED",
    handler: "mastermind_check"
  },
  {
    id: "mouth_chomp",
    racerId: "mouth",
    name: "Chomp",
    originalDescription: description("mouth"),
    timing: "on_stop",
    optional: false,
    trigger: "RACER_STOPPED",
    handler: "mouth_chomp"
  },
  {
    id: "party_animal_animal_magnetism",
    racerId: "party_animal",
    name: "Animal Magnetism",
    originalDescription: description("party_animal"),
    timing: "start_turn",
    optional: false,
    trigger: "RACER_TURN_STARTED",
    actorOnly: true,
    handler: "party_animal_magnetism"
  },
  {
    id: "party_animal_magnetism_modifier",
    racerId: "party_animal",
    name: "Animal Magnetism",
    originalDescription: description("party_animal"),
    timing: "passive",
    optional: false,
    trigger: "MAIN_MOVE_MODIFIER",
    handler: "modify_party_main_move"
  },
  {
    id: "romantic_ah_love",
    racerId: "romantic",
    name: "Ah, Love!",
    originalDescription: description("romantic"),
    timing: "on_stop",
    optional: false,
    trigger: "RACER_STOPPED",
    handler: "romantic_ah_love"
  },
  {
    id: "rocket_scientist_kablooey",
    racerId: "rocket_scientist",
    name: "Kablooey",
    originalDescription: description("rocket_scientist"),
    timing: "on_roll",
    optional: true,
    trigger: "MAIN_MOVE_ROLLED",
    actorOnly: true,
    handler: "rocket_scientist_kablooey"
  },
  {
    id: "scoocher_scooch_scooch",
    racerId: "scoocher",
    name: "Scooch Scooch",
    originalDescription: description("scoocher"),
    timing: "on_ability",
    optional: false,
    trigger: "ABILITY_ACTIVATED",
    handler: "scooch_on_ability"
  },
  {
    id: "sisyphus_keep_rollin",
    racerId: "sisyphus",
    name: "Keep Rollin'",
    originalDescription: description("sisyphus"),
    timing: "on_roll",
    optional: false,
    trigger: "MAIN_MOVE_ROLLED",
    handler: "sisyphus_keep_rollin"
  },
  {
    id: "skipper_salty_dog",
    racerId: "skipper",
    name: "Salty Dog",
    originalDescription: description("skipper"),
    timing: "on_roll",
    optional: false,
    trigger: "MAIN_MOVE_ROLLED",
    handler: "skipper_salty_dog"
  },
  {
    id: "stickler_actually",
    racerId: "stickler",
    name: "Actually...",
    originalDescription: description("stickler"),
    timing: "passive",
    optional: false,
    trigger: "FINISH_REQUIREMENT_QUERY",
    handler: "stickler_exact_finish"
  },
  {
    id: "suckerfish_sucker",
    racerId: "suckerfish",
    name: "Sucker!",
    originalDescription: description("suckerfish"),
    timing: "on_move",
    optional: true,
    trigger: "RACER_MOVED",
    handler: "suckerfish_follow"
  },
  {
    id: "third_wheel_roll_through",
    racerId: "third_wheel",
    name: "Roll Through",
    originalDescription: description("third_wheel"),
    timing: "before_main_move",
    optional: true,
    trigger: "BEFORE_MAIN_MOVE",
    actorOnly: true,
    handler: "third_wheel_warp"
  },
  {
    id: "twin_double_dip",
    racerId: "twin",
    name: "Double Dip",
    originalDescription: description("twin"),
    timing: "before_race",
    optional: true,
    trigger: "BEFORE_RACE",
    handler: "twin_double_dip"
  },
  ...CUSTOM_ABILITY_DEFINITIONS
] satisfies AbilityDefinition[];
