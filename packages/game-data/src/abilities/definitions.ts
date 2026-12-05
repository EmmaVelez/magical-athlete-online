import { RACER_CARD_TEXT } from "../racers/card-text";
import { CUSTOM_ABILITY_DEFINITIONS } from "./custom-definitions";
import { ALT_CUSTOM_ABILITY_DEFINITIONS } from "./alt-custom-definitions";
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
  /* ========================================================================= */
  /*  Second Wind expansion ability definitions                                */
  /* ========================================================================= */
  {
    id: "hotel_monopolize",
    racerId: "hotel",
    name: "Monopolize",
    originalDescription: "When a racer stops on my space, they pay me 1 point. If they can't, they trip.",
    timing: "on_stop",
    optional: false,
    trigger: "RACER_STOPPED",
    participantOnly: true,
    handler: "hotel_monopolize"
  },
  {
    id: "le_saboteur_trois_de_mauvais",
    racerId: "le_saboteur",
    name: "Trois De Mauvais",
    originalDescription: "When other racers roll a 3 for their main move, they move backwards instead.",
    timing: "on_roll",
    optional: false,
    trigger: "MAIN_MOVE_ROLLED",
    handler: "le_saboteur_trois_de_mauvais"
  },
  {
    id: "icarus_flight_risk_modifier",
    racerId: "icarus",
    name: "Flight Risk",
    originalDescription: "I get +3 to my main move. If I roll a 6 for my main move, I'm eliminated.",
    timing: "passive",
    optional: false,
    trigger: "MAIN_MOVE_MODIFIER",
    handler: "icarus_flight_risk_modifier"
  },
  {
    id: "icarus_flight_risk_elim",
    racerId: "icarus",
    name: "Flight Risk",
    originalDescription: "I get +3 to my main move. If I roll a 6 for my main move, I'm eliminated.",
    timing: "on_roll",
    optional: false,
    trigger: "MAIN_MOVE_ROLLED",
    actorOnly: true,
    handler: "icarus_flight_risk_elim"
  },
  {
    id: "diva_guelle_dramatique",
    racerId: "diva",
    name: "Guelle Dramatique",
    originalDescription: "If I'm in last place at the start of my turn, I swap spaces with the lead racer, then I swap with the 1st-place racer.",
    timing: "start_turn",
    optional: false,
    trigger: "RACER_TURN_STARTED",
    actorOnly: true,
    handler: "diva_guelle_dramatique"
  },
  {
    id: "blunderdog_blundertrail",
    racerId: "blunderdog",
    name: "Blundertrail",
    originalDescription: "When I'm in last place, trip my own main move roll. If I'm not, I move backwards instead.",
    timing: "on_roll",
    optional: false,
    trigger: "MAIN_MOVE_ROLLED",
    actorOnly: true,
    handler: "blunderdog_blundertrail"
  },
  {
    id: "doppelgangster_take_a_dive",
    racerId: "doppelgangster",
    name: "Take A Dive",
    originalDescription: "The racer who finishes 1st is eliminated instead. I get their power.",
    timing: "on_stop",
    optional: false,
    trigger: "RACER_FINISHED",
    handler: "doppelgangster_take_a_dive"
  },
  {
    id: "cheetah_sleight_of_paw",
    racerId: "cheetah",
    name: "Sleight Of Paw",
    originalDescription: "Instead of rolling for my main move, I secretly set my die to any number I choose. If I do, the player to my right guesses the number. If correct, I don't move.",
    timing: "before_main_move",
    optional: true,
    trigger: "BEFORE_MAIN_MOVE",
    actorOnly: true,
    handler: "cheetah_sleight_of_paw"
  },
  {
    id: "critic_bon_mots",
    racerId: "critic",
    name: "Bon Mots",
    originalDescription: "I can make racers ahead of me reroll their main move once per turn.",
    timing: "on_roll",
    optional: false,
    trigger: "MAIN_MOVE_ROLLED",
    handler: "critic_bon_mots"
  },
  {
    id: "bite_mark_huaaarrghhh_activate",
    racerId: "bite_mark",
    name: "Huaaarrghhh!!!",
    originalDescription: "When I roll a 1 or 2 for my main move, I transform into a W.E.R.E.M.O.U.T.H., which eliminates any racers I pass.",
    timing: "on_roll",
    optional: false,
    trigger: "MAIN_MOVE_ROLLED",
    actorOnly: true,
    handler: "bite_mark_huaaarrghhh_activate"
  },
  {
    id: "bite_mark_huaaarrghhh_pass",
    racerId: "bite_mark",
    name: "Huaaarrghhh!!!",
    originalDescription: "When I roll a 1 or 2 for my main move, I transform into a W.E.R.E.M.O.U.T.H., which eliminates any racers I pass.",
    timing: "on_pass",
    optional: false,
    trigger: "RACER_PASSED",
    handler: "bite_mark_huaaarrghhh_pass"
  },
  {
    id: "stunner_stop_traffic",
    racerId: "stunner",
    name: "Stop Traffic",
    originalDescription: "Other racers within 1 space of me roll a 1 for all rolls.",
    timing: "passive",
    optional: false,
    trigger: "MAIN_MOVE_MODIFIER",
    handler: "stunner_stop_traffic"
  },
  {
    id: "party_pooper_noise_complaint",
    racerId: "party_pooper",
    name: "Noise Complaint",
    originalDescription: "All sixes must be rerolled. When they are, I am moved 1.",
    timing: "on_roll",
    optional: false,
    trigger: "MAIN_MOVE_ROLLED",
    handler: "party_pooper_noise_complaint"
  },
  {
    id: "nepo_baby_hugely_rich",
    racerId: "nepo_baby",
    name: "Hugely Rich",
    originalDescription: "I start the race on the first corner of the track.",
    timing: "before_race",
    optional: false,
    trigger: "BEFORE_RACE",
    actorOnly: true,
    handler: "nepo_baby_hugely_rich"
  },
  {
    id: "soulmate_twin_flame_pick",
    racerId: "soulmate",
    name: "Twin Flame",
    originalDescription: "Before my race, I pick any opposing racer. When I start my turn within 5 spaces of them, I warp to their space.",
    timing: "before_race",
    optional: true,
    trigger: "BEFORE_RACE",
    actorOnly: true,
    handler: "soulmate_twin_flame_pick"
  },
  {
    id: "soulmate_twin_flame_warp",
    racerId: "soulmate",
    name: "Twin Flame",
    originalDescription: "Before my race, I pick any opposing racer. When I start my turn within 5 spaces of them, I warp to their space.",
    timing: "start_turn",
    optional: false,
    trigger: "RACER_TURN_STARTED",
    actorOnly: true,
    handler: "soulmate_twin_flame_warp"
  },
  {
    id: "hog_knight_piggyback",
    racerId: "hog_knight",
    name: "Piggyback",
    originalDescription: "I start my race on a hog mount that gives +2 to its rider's main move. If I end my turn alone, the hog stops on the hog's space, they take it.",
    timing: "passive",
    optional: false,
    trigger: "MAIN_MOVE_MODIFIER",
    handler: "hog_knight_piggyback"
  },
  {
    id: "penguin_tummy_time_trip",
    racerId: "penguin",
    name: "Tummy Time",
    originalDescription: "Whenever a racer passes me, I trip them. If I'm tripled, I move twice instead of skipping it.",
    timing: "on_pass",
    optional: false,
    trigger: "RACER_PASSED",
    participantOnly: true,
    handler: "penguin_tummy_time_trip"
  },
  {
    id: "penguin_tummy_time_triple",
    racerId: "penguin",
    name: "Tummy Time",
    originalDescription: "Whenever a racer passes me, I trip them. If I'm tripled, I move twice instead of skipping it.",
    timing: "on_roll",
    optional: false,
    trigger: "MAIN_MOVE_ROLLED",
    actorOnly: true,
    handler: "penguin_tummy_time_triple"
  },
  {
    id: "null_racer_void",
    racerId: "null_racer",
    name: "[VOID]",
    originalDescription: "Racers ahead of me get -1 to their main move and have no powers.",
    timing: "passive",
    optional: false,
    trigger: "MAIN_MOVE_MODIFIER",
    handler: "null_racer_void"
  },
  {
    id: "magical_athlete_flexibility",
    racerId: "magical_athlete",
    name: "Flexibility",
    originalDescription: "When I roll this for my main move, I can choose any other result instead.",
    timing: "on_roll",
    optional: true,
    trigger: "MAIN_MOVE_ROLLED",
    actorOnly: true,
    handler: "magical_athlete_flexibility"
  },
  {
    id: "magical_athlete_flexibility_apply",
    racerId: "magical_athlete",
    name: "Flexibility",
    originalDescription: "When I roll this for my main move, I can choose any other result instead.",
    timing: "on_roll",
    optional: false,
    trigger: "MAIN_MOVE_ROLLED",
    actorOnly: true,
    handler: "magical_athlete_flexibility_apply"
  },
  {
    id: "kingtripper_reglide",
    racerId: "kingtripper",
    name: "Reglide",
    originalDescription: "At the start of my turn, I can trip the lead racer.",
    timing: "start_turn",
    optional: true,
    trigger: "RACER_TURN_STARTED",
    actorOnly: true,
    handler: "kingtripper_reglide"
  },
  {
    id: "kraken_get_over_here",
    racerId: "kraken",
    name: "Get Over Here",
    originalDescription: "Once per race, at the start of my turn, I can warp all other racers to my space.",
    timing: "start_turn",
    optional: true,
    trigger: "RACER_TURN_STARTED",
    actorOnly: true,
    handler: "kraken_get_over_here"
  },
  {
    id: "spoilsport_crib_foul",
    racerId: "spoilsport",
    name: "Crib Foul",
    originalDescription: "If all other racers are 5+ spaces ahead of me at the start of my turn, I can warp all other racers to my space.",
    timing: "start_turn",
    optional: true,
    trigger: "RACER_TURN_STARTED",
    actorOnly: true,
    handler: "spoilsport_crib_foul"
  },
  {
    id: "switcharoo_marshal",
    racerId: "switcharoo",
    name: "Marshal",
    originalDescription: "1 space behind my turn, within 1 space of another racer, I can swap who controls which card and take theirs.",
    timing: "start_turn",
    optional: true,
    trigger: "RACER_TURN_STARTED",
    actorOnly: true,
    handler: "switcharoo_marshal"
  },
  {
    id: "stepdad_step_up_modifier",
    racerId: "stepdad",
    name: "Step Up",
    originalDescription: "The racer to my left gets -2 to their main move. If they finish 1st, I get 3 points.",
    timing: "passive",
    optional: false,
    trigger: "MAIN_MOVE_MODIFIER",
    handler: "stepdad_step_up_modifier"
  },
  {
    id: "stepdad_step_up_reward",
    racerId: "stepdad",
    name: "Step Up",
    originalDescription: "The racer to my left gets -2 to their main move. If they finish 1st, I get 3 points.",
    timing: "on_stop",
    optional: false,
    trigger: "RACER_FINISHED",
    handler: "stepdad_step_up_reward"
  },
  {
    id: "show_off_guess_watch",
    racerId: "show_off",
    name: "Guess Watch",
    originalDescription: "After I roll for my main move, I can keep rolling and adding each amount to my move. If I ever roll the same or lower, I don't move.",
    timing: "on_roll",
    optional: true,
    trigger: "MAIN_MOVE_ROLLED",
    actorOnly: true,
    handler: "show_off_guess_watch"
  },
  {
    id: "show_off_guess_watch_apply",
    racerId: "show_off",
    name: "Guess Watch",
    originalDescription: "After I roll for my main move, I can keep rolling and adding each amount to my move. If I ever roll the same or lower, I don't move.",
    timing: "on_roll",
    optional: false,
    trigger: "MAIN_MOVE_ROLLED",
    actorOnly: true,
    handler: "show_off_guess_watch_apply"
  },
  {
    id: "understudy_the_method",
    racerId: "understudy",
    name: "The Method",
    originalDescription: "Before my race, I copy an opposing racer's player card.",
    timing: "before_race",
    optional: true,
    trigger: "BEFORE_RACE",
    actorOnly: true,
    handler: "understudy_the_method"
  },
  {
    id: "understudy_the_method_apply",
    racerId: "understudy",
    name: "The Method",
    originalDescription: "Before my race, I copy an opposing racer's player card.",
    timing: "before_race",
    optional: false,
    trigger: "BEFORE_RACE",
    actorOnly: true,
    handler: "understudy_the_method_apply"
  },
  {
    id: "overtaker_skulldiggery",
    racerId: "overtaker",
    name: "Skulldiggery",
    originalDescription: "I get +1 to my main move for each racer ahead of me.",
    timing: "passive",
    optional: false,
    trigger: "MAIN_MOVE_MODIFIER",
    handler: "overtaker_skulldiggery"
  },
  {
    id: "nemesis_grudge_match_track",
    racerId: "nemesis",
    name: "Grudge Match",
    originalDescription: "When other racers roll for their main move, they roll two dice and take the lowest. If I roll that same amount, I move that amount.",
    timing: "on_roll",
    optional: false,
    trigger: "MAIN_MOVE_ROLLED",
    handler: "nemesis_grudge_match_track"
  },
  {
    id: "nemesis_grudge_match",
    racerId: "nemesis",
    name: "Grudge Match",
    originalDescription: "When other racers roll for their main move, they roll two dice and take the lowest. If I roll that same amount, I move that amount.",
    timing: "on_roll",
    optional: false,
    trigger: "MAIN_MOVE_ROLLED",
    actorOnly: true,
    handler: "nemesis_grudge_match"
  },
  {
    id: "streaker_exhibit_b",
    racerId: "streaker",
    name: "Exhibit B",
    originalDescription: "When I pass any number of racers during my main move, I get +1 point.",
    timing: "on_move",
    optional: false,
    trigger: "RACER_MOVED",
    handler: "streaker_exhibit_b"
  },
  {
    id: "speed_demon_terminal_velocity_modifier",
    racerId: "speed_demon",
    name: "Terminal Velocity",
    originalDescription: "I get +1 to my main move for each player who has been eliminated if I'm eliminated. If I'm 4+ spaces ahead in the lead, I start my turn early.",
    timing: "passive",
    optional: false,
    trigger: "MAIN_MOVE_MODIFIER",
    handler: "speed_demon_terminal_velocity_modifier"
  },
  {
    id: "speed_demon_terminal_velocity_extra_turn",
    racerId: "speed_demon",
    name: "Terminal Velocity",
    originalDescription: "I get +1 to my main move for each player who has been eliminated if I'm eliminated. If I'm 4+ spaces ahead in the lead, I start my turn early.",
    timing: "start_turn",
    optional: false,
    trigger: "RACER_TURN_STARTED",
    actorOnly: true,
    handler: "speed_demon_terminal_velocity_extra_turn"
  },
  {
    id: "hopfrog_doorIng",
    racerId: "hopfrog",
    name: "Dooring",
    originalDescription: "When I end my turn 1 space behind a racer, I take an extra turn.",
    timing: "on_turn_end",
    optional: false,
    trigger: "RACER_TURN_ENDED",
    actorOnly: true,
    handler: "hopfrog_doorIng"
  },
  {
    id: "the_hose_power_wash",
    racerId: "the_hose",
    name: "Power Wash",
    originalDescription: "At the end of my turn, roll a die and move any racer within that many spaces ahead of me.",
    timing: "on_turn_end",
    optional: true,
    trigger: "RACER_TURN_ENDED",
    actorOnly: true,
    handler: "the_hose_power_wash"
  },
  {
    id: "the_hose_power_wash_apply",
    racerId: "the_hose",
    name: "Power Wash",
    originalDescription: "At the end of my turn, roll a die and move any racer within that many spaces ahead of me.",
    timing: "on_turn_end",
    optional: false,
    trigger: "RACER_TURN_ENDED",
    actorOnly: true,
    handler: "the_hose_power_wash_apply"
  },
  {
    id: "the_hose_power_wash_move",
    racerId: "the_hose",
    name: "Power Wash",
    originalDescription: "At the end of my turn, roll a die and move any racer within that many spaces ahead of me.",
    timing: "on_turn_end",
    optional: false,
    trigger: "RACER_TURN_ENDED",
    actorOnly: true,
    handler: "the_hose_power_wash_move"
  },
  {
    id: "tail_rear_end",
    racerId: "tail",
    name: "Rear End",
    originalDescription: "At the start of my turn, I can warp to the space behind the next racer ahead.",
    timing: "start_turn",
    optional: true,
    trigger: "RACER_TURN_STARTED",
    actorOnly: true,
    handler: "tail_rear_end"
  },
  {
    id: "mr_dice_guy_yes_more",
    racerId: "mr_dice_guy",
    name: "Yes More!",
    originalDescription: "I roll all six dice for my main move and pick any number that was rolled more than once.",
    timing: "before_main_move",
    optional: true,
    trigger: "BEFORE_MAIN_MOVE",
    actorOnly: true,
    handler: "mr_dice_guy_yes_more"
  },
  {
    id: "mr_dice_guy_yes_more_apply",
    racerId: "mr_dice_guy",
    name: "Yes More!",
    originalDescription: "I roll all six dice for my main move and pick any number that was rolled more than once.",
    timing: "before_main_move",
    optional: false,
    trigger: "BEFORE_MAIN_MOVE",
    actorOnly: true,
    handler: "mr_dice_guy_yes_more_apply"
  },
  {
    id: "mush_globster_mash",
    racerId: "mush",
    name: "Globster Mash",
    originalDescription: "When I roll a 1 or 2 for my main move, I draw a racer card and get its power for the rest of the race.",
    timing: "on_roll",
    optional: false,
    trigger: "MAIN_MOVE_ROLLED",
    actorOnly: true,
    handler: "mush_globster_mash"
  },
  {
    id: "mush_globster_mash_apply",
    racerId: "mush",
    name: "Globster Mash",
    originalDescription: "When I roll a 1 or 2 for my main move, I draw a racer card and get its power for the rest of the race.",
    timing: "on_roll",
    optional: false,
    trigger: "MAIN_MOVE_ROLLED",
    actorOnly: true,
    handler: "mush_globster_mash_apply"
  },
  {
    id: "re_runner_run_it_back",
    racerId: "re_runner",
    name: "Run It Back",
    originalDescription: "After my first race, I race as an extra racer for my next race in all remaining players.",
    timing: "before_race",
    optional: false,
    trigger: "BEFORE_RACE",
    handler: "re_runner_run_it_back"
  },
  {
    id: "gloth_glopor_modifier",
    racerId: "gloth",
    name: "Gloppor",
    originalDescription: "I get +1 to my main move. When the race ends, I get 3 points if I'm not past the second corner.",
    timing: "passive",
    optional: false,
    trigger: "MAIN_MOVE_MODIFIER",
    handler: "gloth_glopor_modifier"
  },
  {
    id: "gloth_glopor_points",
    racerId: "gloth",
    name: "Gloppor",
    originalDescription: "I get +1 to my main move. When the race ends, I get 3 points if I'm not past the second corner.",
    timing: "on_stop",
    optional: false,
    trigger: "RACER_FINISHED",
    handler: "gloth_glopor_points"
  },
  {
    id: "mole_tunnel_in",
    racerId: "mole",
    name: "Tunnel In",
    originalDescription: "If there aren't any racers within 1 space of me, I can skip rolling for my main move and move 6 instead.",
    timing: "before_main_move",
    optional: true,
    trigger: "BEFORE_MAIN_MOVE",
    actorOnly: true,
    handler: "mole_tunnel_in"
  },
  ...CUSTOM_ABILITY_DEFINITIONS,
  ...ALT_CUSTOM_ABILITY_DEFINITIONS
] satisfies AbilityDefinition[];
