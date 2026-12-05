import {
  ALT_CUSTOM_RACERS,
  ALT_CUSTOM_RACER_CARD_TEXT,
  altCustomAbilityId,
  type AltCustomRacerId
} from "../racers/alt-custom";
import type { AbilityDefinition, AbilityTiming } from "./types";

/**
 * Definitions for the third supplied fan batch. Handler ids are stable and
 * registered by the engine's alt-custom handler module.
 */
const def = (
  racerId: AltCustomRacerId,
  slot: string,
  name: string,
  timing: AbilityTiming,
  optional: boolean,
  trigger: string,
  handler: string,
  options: { actorOnly?: boolean; participantOnly?: boolean } = {}
): AbilityDefinition => ({
  id: altCustomAbilityId(racerId, slot),
  racerId,
  name,
  originalDescription:
    ALT_CUSTOM_RACER_CARD_TEXT[racerId].originalRules,
  timing,
  optional,
  trigger,
  handler,
  ...(options.actorOnly === undefined ? {} : { actorOnly: options.actorOnly }),
  ...(options.participantOnly === undefined
    ? {}
    : { participantOnly: options.participantOnly }),
  ...(ALT_CUSTOM_RACERS[racerId].notes === undefined
    ? {}
    : { rulesNotes: ALT_CUSTOM_RACERS[racerId].notes })
});

export const ALT_CUSTOM_ABILITY_DEFINITIONS: AbilityDefinition[] = [
  def("cupid_alt", "main", "Love Triangle", "before_main_move", true, "BEFORE_MAIN_MOVE", "alt_cupid_love_triangle", { actorOnly: true }),
  def("cupid_alt", "clear", "Love Triangle", "start_turn", false, "RACER_TURN_STARTED", "alt_cupid_clear", { actorOnly: true }),
  def("deep_dive", "main", "Dive", "before_main_move", true, "BEFORE_MAIN_MOVE", "alt_deep_dive", { actorOnly: true }),
  def("dr_acula", "main", "Vampire Bite", "on_pass", false, "RACER_PASSED", "alt_dr_acula_bite", { actorOnly: true }),
  def("ooze", "main", "Sticky", "on_roll", false, "MAIN_MOVE_ROLLED", "alt_ooze_sticky", { actorOnly: true }),
  def("agent_f", "main", "Secret Mission", "before_main_move", true, "BEFORE_MAIN_MOVE", "alt_noop", { actorOnly: true }),
  def("catbus", "main", "All Aboard", "on_turn_end", true, "RACER_TURN_ENDED", "alt_catbus_all_aboard", { actorOnly: true }),
  def("spaceman", "setup", "Moonwalk", "before_race", false, "BEFORE_RACE", "alt_spaceman_moonwalk_setup"),
  def("spaceman", "pass", "Moonwalk", "on_pass", false, "RACER_PASSED", "alt_spaceman_trip_passed", { actorOnly: true }),
  def("bride_alt", "main", "Bouquet Toss", "before_main_move", true, "BEFORE_MAIN_MOVE", "alt_bride_bouquet", { actorOnly: true }),
  def("caterpillar_alt", "main", "Cocoon", "before_main_move", true, "BEFORE_MAIN_MOVE", "alt_caterpillar_cocoon", { actorOnly: true }),
  def("robert", "main", "Time Travel", "before_main_move", true, "BEFORE_MAIN_MOVE", "alt_robert_time_travel_setup", { actorOnly: true }),
  def("robert", "apply", "Time Travel", "on_roll", false, "MAIN_MOVE_ROLLED", "alt_robert_time_travel_apply", { actorOnly: true }),
  def("the_scottish", "main", "Freedom", "on_stop", false, "RACER_TRIPPED", "alt_scottish_freedom"),
  def("the_scottish", "stop", "Freedom", "on_stop", false, "RACER_STOPPED", "alt_scottish_freedom", { actorOnly: true }),
  def("the_scottish", "reset", "Freedom", "start_turn", false, "RACER_TURN_STARTED", "alt_scottish_freedom_reset", { actorOnly: true }),
  def("chibi_totoro", "main", "Neighbourly", "on_stop", false, "RACER_STOPPED", "alt_chibi_totoro_neighbourly", { actorOnly: true }),
  def("totoro", "main", "Bus Stop", "on_roll", false, "MAIN_MOVE_ROLLED", "alt_totoro_bus_stop"),
  def("hey_there", "setup", "I Am Scary", "before_race", false, "BEFORE_RACE", "alt_hey_there_scary_setup"),
  def("groom", "main", "Late to the Service", "on_roll", true, "MAIN_MOVE_ROLLED", "alt_groom_rerolls", { actorOnly: true }),
  def("zombie_luchador", "main", "Undead Comeback", "passive", false, "MAIN_MOVE_MODIFIER", "alt_zombie_luchador_modifier"),
  def("bandit_simon", "main", "Quickdraw", "on_turn_end", true, "RACER_TURN_ENDED", "alt_bandit_simon_quickdraw", { actorOnly: true }),
  def("burger_and_pizza", "main", "Together Forever", "passive", false, "MAIN_MOVE_MODIFIER", "alt_noop"),
  def("caveman", "setup", "Evolve", "before_race", false, "BEFORE_RACE", "alt_caveman_setup"),
  def("caveman", "main", "Evolve", "before_main_move", false, "BEFORE_MAIN_MOVE", "alt_caveman_evolve", { actorOnly: true }),
  def("graboid", "setup", "Enormous", "before_race", false, "BEFORE_RACE", "alt_graboid_immovable"),
  def("dust_bunnies", "main", "Soot Sprite", "before_main_move", true, "BEFORE_MAIN_MOVE", "alt_noop", { actorOnly: true }),
  def("elephant", "main", "Never Forget", "before_main_move", true, "BEFORE_MAIN_MOVE", "alt_elephant_never_forget", { actorOnly: true }),
  def("tim_reaper", "main", "Touch of Death", "before_main_move", true, "BEFORE_MAIN_MOVE", "alt_tim_reaper_mark", { actorOnly: true }),
  def("tim_reaper", "clear", "Touch of Death", "start_turn", false, "RACER_TURN_STARTED", "alt_tim_reaper_clear", { actorOnly: true }),
  def("tim_reaper", "penalty", "Touch of Death", "on_roll", false, "MAIN_MOVE_ROLLED", "alt_tim_reaper_penalty"),
  def("uncle_jester", "main", "Switcheroo", "on_turn_end", true, "RACER_TURN_ENDED", "alt_uncle_jester_switcheroo", { actorOnly: true }),
  def("my_mum", "main", "Cursed", "on_turn_end", false, "RACER_TURN_ENDED", "alt_my_mum_cursed", { actorOnly: true }),
  def("werewolf", "main", "Full Moon", "on_roll", false, "MAIN_MOVE_ROLLED", "alt_werewolf_full_moon", { actorOnly: true }),
  def("princess", "main", "Passenger Princess", "passive", false, "MAIN_MOVE_MODIFIER", "alt_princess_modifier")
];
