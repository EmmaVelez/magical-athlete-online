import { InMemoryAbilityRegistry } from "./registry";
import {
  alchemistTransmute,
  awardBronzeIfAloneLast,
  blimpCornerModifier,
  cheerleaderRahRah,
  copyLeadAbility,
  dicemongerMoveOnReroll,
  duelSharingRacer,
  eggScramble,
  flipFlopSwap,
  geniusCheck,
  geniusPredict,
  hareSkipIfAloneLead,
  hecklerSchadenfreude,
  hugeBabyDisplace,
  hypnotistWarp,
  inchwormWriggle,
  leaptoadJumpfrog,
  legsJog,
  magicianReroll,
  mastermindCheck,
  mastermindPredict,
  modifyOtherMainMove,
  modifyOwnMainMove,
  modifyPartyMainMove,
  modifySharedMainMove,
  movePassedRacerBack,
  moveTwoOnOtherSix,
  mouthChomp,
  partyAnimalMagnetism,
  rocketScientistKablooey,
  romanticAhLove,
  scoochOnAbility,
  sisyphusKeepRollin,
  skipperSaltyDog,
  sticklerExactFinish,
  suckerfishFollow,
  thirdWheelWarp,
  tripPassingRacer,
  tripSharingRacer,
  twinDoubleDip
} from "./handlers/simple";

export function registerDefaultHandlers(
  registry: InMemoryAbilityRegistry
): InMemoryAbilityRegistry {
  const handlers = {
    alchemist_transmute: alchemistTransmute,
    trip_sharing_racer: tripSharingRacer,
    trip_passing_racer: tripPassingRacer,
    blimp_corner_modifier: blimpCornerModifier,
    move_passed_racer_back: movePassedRacerBack,
    cheerleader_rah_rah: cheerleaderRahRah,
    modify_shared_main_move: modifySharedMainMove,
    modify_other_main_move: modifyOtherMainMove,
    modify_own_main_move: modifyOwnMainMove,
    modify_party_main_move: modifyPartyMainMove,
    duel_sharing_racer: duelSharingRacer,
    flip_flop_swap: flipFlopSwap,
    hare_skip_if_alone_lead: hareSkipIfAloneLead,
    heckler_schadenfreude: hecklerSchadenfreude,
    huge_baby_displace: hugeBabyDisplace,
    hypnotist_warp: hypnotistWarp,
    inchworm_wriggle: inchwormWriggle,
    move_two_on_other_six: moveTwoOnOtherSix,
    legs_jog: legsJog,
    award_bronze_if_alone_last: awardBronzeIfAloneLast,
    mouth_chomp: mouthChomp,
    party_animal_magnetism: partyAnimalMagnetism,
    romantic_ah_love: romanticAhLove,
    rocket_scientist_kablooey: rocketScientistKablooey,
    scooch_on_ability: scoochOnAbility,
    sisyphus_keep_rollin: sisyphusKeepRollin,
    skipper_salty_dog: skipperSaltyDog,
    stickler_exact_finish: sticklerExactFinish,
    suckerfish_follow: suckerfishFollow,
    third_wheel_warp: thirdWheelWarp,
    dicemonger_move_on_reroll: dicemongerMoveOnReroll,
    copy_lead_ability: copyLeadAbility,
    genius_predict: geniusPredict,
    genius_check: geniusCheck,
    leaptoad_jumpfrog: leaptoadJumpfrog,
    magician_reroll: magicianReroll,
    egg_scramble: eggScramble,
    twin_double_dip: twinDoubleDip,
    mastermind_predict: mastermindPredict,
    mastermind_check: mastermindCheck
  } as const;

  for (const [handlerId, handler] of Object.entries(handlers)) {
    registry.registerHandler(handlerId, handler);
  }
  return registry;
}

export function createDefaultAbilityRegistry(): InMemoryAbilityRegistry {
  return registerDefaultHandlers(new InMemoryAbilityRegistry());
}
