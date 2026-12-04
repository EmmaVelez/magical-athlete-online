import { CUSTOM_RACER_CARD_TEXT, customAbilityId } from "../racers/custom";
import type { CustomRacerId } from "../racers/custom";
import type { AbilityDefinition, AbilityTiming } from "./types";

interface DefinitionOptions {
  actorOnly?: boolean;
  participantOnly?: boolean;
  trigger?: string;
}

const custom = (
  racerId: CustomRacerId,
  slot: string,
  name: string,
  timing: AbilityTiming,
  optional: boolean,
  handler: string,
  options: DefinitionOptions = {}
): AbilityDefinition => ({
  id: customAbilityId(racerId, slot),
  racerId,
  name,
  originalDescription: CUSTOM_RACER_CARD_TEXT[racerId].originalRules,
  timing,
  optional,
  handler,
  ...(options.trigger === undefined ? {} : { trigger: options.trigger }),
  ...(options.actorOnly === undefined ? {} : { actorOnly: options.actorOnly }),
  ...(options.participantOnly === undefined
    ? {}
    : { participantOnly: options.participantOnly })
});

export const CUSTOM_ABILITY_DEFINITIONS = [
  custom("achilles", "main", "Marked Space", "on_stop", false, "achilles_marked", {
    trigger: "MARKED_SPACE",
    actorOnly: true
  }),
  custom("achilles", "roll_bonus", "+2 Die Rolls", "passive", false, "flat_roll_bonus_two", {
    trigger: "MAIN_MOVE_MODIFIER"
  }),
  custom("acrobat", "main", "Acrobat", "start_turn", true, "acrobat_move_to_closest", {
    trigger: "RACER_TURN_STARTED",
    actorOnly: true
  }),
  custom("adventurer", "main", "Adventurer", "before_main_move", true, "adventurer_roll_d12", {
    trigger: "BEFORE_MAIN_MOVE",
    actorOnly: true
  }),
  custom("ahool", "main", "Ahool", "on_stop", true, "ahool_swap", {
    trigger: "MARKED_SPACE"
  }),
  custom("air_elemental", "place", "Air Counters", "before_race", false, "air_elemental_place", {
    trigger: "BEFORE_RACE"
  }),
  custom("air_elemental", "trap", "Air Counters", "on_stop", false, "air_elemental_trap", {
    trigger: "RACER_STOPPED"
  }),
  custom("alien", "main", "Alien", "on_stop", false, "alien_gather", {
    trigger: "MARKED_SPACE",
    actorOnly: true
  }),
  custom("alligator", "main", "Alligator", "on_stop", true, "alligator_chomp", {
    trigger: "RACERS_SHARE_SPACE",
    participantOnly: true
  }),
  custom("allosaurus", "main", "Allosaurus", "on_move", false, "allosaurus_follow_four", {
    trigger: "RACER_MOVED"
  }),
  custom("amazon", "main", "Amazon", "before_main_move", true, "advance_five_instead", {
    trigger: "BEFORE_MAIN_MOVE",
    actorOnly: true
  }),
  custom("amphisbaena", "main", "Amphisbaena", "start_turn", true, "amphisbaena_destroy_adjacent", {
    trigger: "RACER_TURN_STARTED",
    actorOnly: true
  }),
  custom("amphisbaena", "stop", "Amphisbaena", "on_stop", true, "amphisbaena_destroy_adjacent", {
    trigger: "RACER_STOPPED"
  }),
  custom("android", "main", "Android", "before_main_move", false, "android_count_up", {
    trigger: "BEFORE_MAIN_MOVE",
    actorOnly: true
  }),
  custom("angel", "place", "Aura Counters", "before_race", false, "angel_place_auras", {
    trigger: "BEFORE_RACE"
  }),
  custom("angel", "trap", "Aura Counters", "on_stop", false, "angel_aura_trigger", {
    trigger: "RACER_STOPPED"
  }),
  custom("ant", "main", "Ant", "before_main_move", true, "ant_roll_d4_plus_one", {
    trigger: "BEFORE_MAIN_MOVE",
    actorOnly: true
  }),
  custom("apparition", "main", "Apparition", "start_turn", true, "apparition_advance_per_racer", {
    trigger: "RACER_TURN_STARTED",
    actorOnly: true
  }),
  custom("archer", "main", "Archer", "start_turn", true, "archer_destroy_three_ahead", {
    trigger: "RACER_TURN_STARTED",
    actorOnly: true
  }),
  custom("archer", "stop", "Archer", "on_stop", true, "archer_destroy_three_ahead", {
    trigger: "RACER_STOPPED"
  }),
  custom("archivist", "main", "Archivist", "before_main_move", true, "archivist_roll_d10", {
    trigger: "BEFORE_MAIN_MOVE",
    actorOnly: true
  }),
  custom("argus", "main", "Argus", "start_turn", false, "argus_lose_crowded_turn", {
    trigger: "RACER_TURN_STARTED",
    actorOnly: true
  }),
  custom("argus", "barrier", "Argus", "passive", false, "argus_block_passing"),
  custom("aristocrat", "main", "Aristocrat", "before_race", false, "aristocrat_start_points", {
    trigger: "BEFORE_RACE"
  }),
  custom("aristocrat", "share", "Aristocrat", "on_stop", false, "aristocrat_share_penalty", {
    trigger: "RACERS_SHARE_SPACE",
    participantOnly: true
  }),
  custom("armadillo", "main", "Armadillo", "passive", false, "armadillo_immune"),
  custom("armadillo", "share", "Armadillo", "on_stop", false, "armadillo_share_advance", {
    trigger: "RACERS_SHARE_SPACE",
    participantOnly: true
  }),
  custom("assassin", "main", "Assassin", "before_race", true, "assassin_mark", {
    trigger: "BEFORE_RACE"
  }),
  custom("astronaut", "main", "Astronaut", "before_main_move", false, "astronaut_roll_3d20", {
    trigger: "BEFORE_MAIN_MOVE",
    actorOnly: true
  }),
  custom("atlas", "start", "Atlas", "before_race", false, "atlas_start_at_22", {
    trigger: "BEFORE_RACE"
  }),
  custom("atlas", "move", "Atlas", "before_main_move", false, "atlas_advance_one", {
    trigger: "BEFORE_MAIN_MOVE",
    actorOnly: true
  }),
  custom("atlas", "floor", "Atlas", "passive", false, "atlas_floor"),
  custom("baker", "main", "Baker", "before_race", false, "baker_place_food", {
    trigger: "BEFORE_RACE"
  }),
  custom("baker", "share", "Baker", "on_stop", false, "baker_share_food", {
    trigger: "RACERS_SHARE_SPACE",
    participantOnly: true
  }),
  custom("baker", "marked", "Baker", "on_stop", false, "baker_marked_give_food", {
    trigger: "MARKED_SPACE",
    actorOnly: true
  }),
  custom("banshee", "main", "Banshee", "start_turn", true, "banshee_move_behind", {
    trigger: "RACER_TURN_STARTED",
    actorOnly: true
  }),
  custom("bard", "main", "Bard", "on_roll", true, "bard_move_on_six", {
    trigger: "MAIN_MOVE_ROLLED"
  }),
  custom("baron", "main", "Baron", "on_stop", false, "baron_marked_gain", {
    trigger: "MARKED_SPACE",
    actorOnly: true
  }),
  custom("baron", "share", "Baron", "on_stop", false, "baron_share_penalty", {
    trigger: "RACERS_SHARE_SPACE",
    participantOnly: true
  }),
  custom("baronet", "main", "Baronet", "on_stop", false, "baronet_marked_penalty", {
    trigger: "MARKED_SPACE",
    actorOnly: true
  }),
  custom("baronet", "share", "Baronet", "on_stop", false, "baronet_share_gain", {
    trigger: "RACERS_SHARE_SPACE",
    participantOnly: true
  }),
  custom("basilisk", "main", "Basilisk", "on_stop", true, "basilisk_destroy_sharers", {
    trigger: "RACERS_SHARE_SPACE",
    participantOnly: true
  }),
  custom("bear", "place", "Food Counters", "before_race", false, "bear_place_food", {
    trigger: "BEFORE_RACE"
  }),
  custom("bear", "pickup", "Food Counters", "on_stop", false, "bear_food_pickup", {
    trigger: "RACER_STOPPED"
  }),
  custom("beetle", "main", "Beetle", "on_stop", true, "beetle_roll_d4", {
    trigger: "RACERS_SHARE_SPACE",
    participantOnly: true
  }),
  custom("behemoth", "main", "Behemoth", "before_main_move", false, "behemoth_roll_d10_minus_one", {
    trigger: "BEFORE_MAIN_MOVE",
    actorOnly: true
  }),
  custom("beipiaosaurus", "main", "Beipiaosaurus", "on_move", false, "beipiaosaurus_follow_two", {
    trigger: "RACER_MOVED"
  }),
  custom("bigfoot", "start", "Bigfoot", "before_race", false, "bigfoot_displace_start", {
    trigger: "BEFORE_RACE"
  }),
  custom("bigfoot", "roll_bonus", "Bigfoot", "passive", false, "flat_roll_bonus_six", {
    trigger: "MAIN_MOVE_MODIFIER"
  }),
  custom("birds_of_paradise", "main", "Birds of Paradise", "before_race", false, "birds_start_on_d12", {
    trigger: "BEFORE_RACE"
  }),
  custom("blob", "main", "Blob", "on_stop", false, "blob_place_counter", {
    trigger: "RACERS_SHARE_SPACE",
    participantOnly: true
  }),
  custom("bouncer", "main", "Bouncer", "on_stop", false, "bouncer_push_or_roll", {
    trigger: "RACERS_SHARE_SPACE",
    participantOnly: true
  }),
  custom("bounty_hunter", "main", "Bounty Hunter", "before_race", false, "bounty_hunter_choose", {
    trigger: "BEFORE_RACE"
  }),
  custom("bounty_hunter", "share", "Bounty Hunter", "on_stop", false, "bounty_hunter_claim", {
    trigger: "RACERS_SHARE_SPACE",
    participantOnly: true
  }),
  custom("bride", "main", "Bride", "on_stop", false, "bride_share_space", {
    trigger: "RACERS_SHARE_SPACE",
    participantOnly: true
  }),
  custom("brownie", "main", "Brownie", "before_main_move", false, "brownie_step_to_eight", {
    trigger: "BEFORE_MAIN_MOVE",
    actorOnly: true
  }),
  custom("bunny", "main", "Bunny", "before_main_move", true, "advance_three_instead", {
    trigger: "BEFORE_MAIN_MOVE",
    actorOnly: true
  }),
  custom("bunyip", "main", "Bunyip", "on_stop", true, "bunyip_push_back_three", {
    trigger: "MARKED_SPACE",
    actorOnly: true
  }),
  custom("burning_man", "start", "Burning Man", "before_race", false, "burning_man_start_at_eight", {
    trigger: "BEFORE_RACE"
  }),
  custom("burning_man", "passed", "Burning Man", "on_pass", false, "burning_man_lose_race", {
    trigger: "RACER_PASSED"
  }),
  custom("butcher", "main", "Butcher", "on_stop", false, "butcher_share_space", {
    trigger: "RACERS_SHARE_SPACE",
    participantOnly: true
  }),
  custom("butterfly", "main", "Butterfly", "before_main_move", true, "butterfly_roll_d4_plus_three", {
    trigger: "BEFORE_MAIN_MOVE",
    actorOnly: true
  }),
  custom("canary", "main", "Canary", "passive", false, "copy_lead_ability"),
  custom("caterpillar", "main", "Caterpillar", "before_main_move", true, "caterpillar_conditional", {
    trigger: "BEFORE_MAIN_MOVE",
    actorOnly: true
  }),
  custom("cecaelia", "main", "Cecaelia", "on_roll", false, "cecaelia_shift", {
    trigger: "MAIN_MOVE_ROLLED"
  }),
  custom("centipede", "main", "Centipede", "before_main_move", false, "centipede_d20", {
    trigger: "BEFORE_MAIN_MOVE",
    actorOnly: true
  }),
  custom("chameleon", "main", "Chameleon", "before_race", false, "chameleon_copy", {
    trigger: "BEFORE_RACE"
  }),
  custom("chaos", "main", "Chaos", "on_stop", true, "chaos_rotate", {
    trigger: "MARKED_SPACE",
    actorOnly: true
  }),
  custom("chef", "place", "Chef", "before_race", false, "chef_place_food", {
    trigger: "BEFORE_RACE"
  }),
  custom("chef", "share", "Chef", "on_stop", false, "chef_share_food", {
    trigger: "RACERS_SHARE_SPACE",
    participantOnly: true
  }),
  custom("chef", "marked", "Chef", "on_stop", false, "chef_marked_food", {
    trigger: "MARKED_SPACE",
    actorOnly: true
  }),
  custom("chief", "main", "Chief", "on_roll", true, "chief_reroll_two", {
    trigger: "MAIN_MOVE_ROLLED",
    actorOnly: true
  }),
  custom("chicken", "main", "Chicken", "before_main_move", false, "chicken_roll_d8", {
    trigger: "BEFORE_MAIN_MOVE",
    actorOnly: true
  }),
  custom("chicken", "share", "Chicken", "on_stop", false, "chicken_share_back", {
    trigger: "RACERS_SHARE_SPACE",
    participantOnly: true
  }),
  custom("chihuahua", "place", "Chihuahua", "before_race", false, "chihuahua_ankles", {
    trigger: "BEFORE_RACE"
  }),
  custom("chihuahua", "share", "Chihuahua", "on_stop", false, "chihuahua_share", {
    trigger: "RACERS_SHARE_SPACE",
    participantOnly: true
  }),
  custom("chimera", "main", "Chimera", "on_stop", false, "chimera_battle", {
    trigger: "RACERS_SHARE_SPACE",
    participantOnly: true
  }),
  custom("chinese_dragon", "main", "Chinese Dragon", "before_main_move", true, "chinese_dragon_move", {
    trigger: "BEFORE_MAIN_MOVE",
    actorOnly: true
  }),
  custom("chupacabra", "main", "Chupacabra", "start_turn", true, "chupacabra_start", {
    trigger: "RACER_TURN_STARTED",
    actorOnly: true
  }),
  custom("chupacabra", "share", "Chupacabra", "on_stop", false, "chupacabra_share", {
    trigger: "RACERS_SHARE_SPACE",
    participantOnly: true
  }),
  custom("cicada", "main", "Cicada", "before_main_move", true, "cicada_advance", {
    trigger: "BEFORE_MAIN_MOVE",
    actorOnly: true
  }),
  custom("cicada", "skip", "Cicada", "start_turn", false, "cicada_skip", {
    trigger: "RACER_TURN_STARTED",
    actorOnly: true
  }),
  custom("cleric", "main", "Cleric", "on_stop", true, "cleric_share", {
    trigger: "RACERS_SHARE_SPACE",
    participantOnly: true
  }),
  custom("clone", "place", "Clone", "before_race", false, "clone_place", {
    trigger: "BEFORE_RACE"
  }),
  custom("clone", "roll", "Clone", "start_turn", false, "clone_roll", {
    trigger: "RACER_TURN_STARTED",
    actorOnly: true
  }),
  custom("clown", "main", "Clown", "on_turn_end", false, "clown_switch", {
    trigger: "RACER_TURN_ENDED",
    actorOnly: true
  }),
  custom("clownfish", "main", "Clownfish", "on_turn_end", false, "clownfish_switch", {
    trigger: "RACER_TURN_ENDED",
    actorOnly: true
  }),
  custom("cobra", "main", "Cobra", "on_move", false, "cobra_destroy_two_ahead", {
    trigger: "RACER_STOPPED",
    actorOnly: false
  }),
  custom("cockroach", "main", "Cockroach", "on_stop", true, "cockroach_roll", {
    trigger: "RACERS_SHARE_SPACE",
    participantOnly: true
  }),
  custom("cockroach", "skip", "Cockroach", "start_turn", false, "cockroach_skip", {
    trigger: "RACER_TURN_STARTED",
    actorOnly: true
  }),
  custom("cocoon", "start", "Cocoon", "before_race", false, "cocoon_start", {
    trigger: "BEFORE_RACE"
  }),
  custom("cocoon", "hold", "Cocoon", "before_main_move", false, "cocoon_hold", {
    trigger: "BEFORE_MAIN_MOVE",
    actorOnly: true
  }),
  custom("cocoon", "passed", "Cocoon", "on_pass", false, "cocoon_passed", {
    trigger: "RACER_PASSED"
  }),
  custom("conch", "main", "Conch", "before_race", false, "conch_start", {
    trigger: "BEFORE_RACE"
  }),
  custom("conjurer", "main", "Conjurer", "on_roll", true, "conjurer_reroll", {
    trigger: "MAIN_MOVE_ROLLED",
    actorOnly: true
  }),
  custom("conjurer", "reset", "Conjurer", "start_turn", false, "conjurer_reset", {
    trigger: "RACER_TURN_STARTED",
    actorOnly: true
  }),
  custom("cop", "main", "Cop", "on_pass", false, "cop_ticket", {
    trigger: "RACER_PASSED"
  }),
  custom("cop", "penalty", "Cop", "passive", false, "cop_ticket_penalty", {
    trigger: "MAIN_MOVE_MODIFIER"
  }),
  custom("cowgirl", "main", "Cowgirl", "on_roll", true, "cowgirl_advance", {
    trigger: "MAIN_MOVE_ROLLED"
  }),
  custom("coyote", "share", "Coyote", "on_stop", false, "coyote_share", {
    trigger: "RACERS_SHARE_SPACE",
    participantOnly: true
  }),
  custom("coyote", "marked", "Coyote", "on_stop", false, "coyote_marked", {
    trigger: "MARKED_SPACE",
    actorOnly: true
  }),
  custom("cricket", "main", "Cricket", "before_main_move", true, "cricket_d4_plus_two", {
    trigger: "BEFORE_MAIN_MOVE",
    actorOnly: true
  }),
  custom("crocodile", "main", "Crocodile", "on_stop", true, "crocodile_chomp", {
    trigger: "RACERS_SHARE_SPACE",
    participantOnly: true
  }),
  custom("crusader", "main", "Crusader", "on_stop", false, "crusader_battle", {
    trigger: "RACERS_SHARE_SPACE",
    participantOnly: true
  }),
  custom("cthulhu", "extra_finish", "Cthulhu", "on_stop", false, "cthulhu_extra_finish", {
    trigger: "RACER_STOPPED"
  }),
  custom("cthulhu", "awaken", "Cthulhu", "on_move", false, "cthulhu_awaken", {
    trigger: "RACER_FINISHED"
  }),
  custom("cthulhu", "advance", "Cthulhu", "before_main_move", true, "cthulhu_advance", {
    trigger: "BEFORE_MAIN_MOVE",
    actorOnly: true
  }),
  custom("cultist", "main", "Cultist", "passive", false, "cultist_exact_finish"),
  custom("cupid", "main", "Cupid", "on_stop", true, "cupid_share", {
    trigger: "RACERS_SHARE_SPACE",
    participantOnly: true
  }),
  custom("cyborg", "main", "Cyborg", "before_main_move", false, "cyborg_alternate", {
    trigger: "BEFORE_MAIN_MOVE",
    actorOnly: true
  }),
  custom("cyclops", "main", "Cyclops", "on_roll", false, "cyclops_ones", {
    trigger: "MAIN_MOVE_ROLLED"
  }),
  custom("dalmatian", "main", "Dalmatian", "before_main_move", false, "dalmatian_total", {
    trigger: "BEFORE_MAIN_MOVE",
    actorOnly: true
  }),
  custom("dame", "main", "Dame", "on_stop", false, "dame_share", {
    trigger: "RACERS_SHARE_SPACE",
    participantOnly: true
  }),
  custom("dancing_hut", "main", "Dancing Hut", "on_stop", false, "dancing_hut_guess", {
    trigger: "RACERS_SHARE_SPACE",
    participantOnly: true
  }),
  custom("daredevil", "main", "Daredevil", "before_main_move", false, "daredevil_d4", {
    trigger: "BEFORE_MAIN_MOVE",
    actorOnly: true
  }),
  custom("daredevil", "bonus", "Daredevil", "on_move", false, "daredevil_bonus", {
    trigger: "RACER_FINISHED"
  }),
  custom("dark_elf", "main", "Dark Elf", "before_main_move", false, "dark_elf_d12", {
    trigger: "BEFORE_MAIN_MOVE",
    actorOnly: true
  }),
  custom("dealer", "main", "Dealer", "before_main_move", false, "dealer_discard", {
    trigger: "BEFORE_MAIN_MOVE",
    actorOnly: true
  }),
  custom("death_worm", "main", "Death Worm", "on_stop", false, "death_worm_battle", {
    trigger: "RACERS_SHARE_SPACE",
    participantOnly: true
  })
] satisfies AbilityDefinition[];