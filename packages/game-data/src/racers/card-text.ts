import type { RacerId } from "./types";

export interface RacerCardText {
  /** Rules selected for the original-game implementation, where source review permits. */
  originalRules: string;
  /** Visible rules when the PDF shows a different updated/alternate wording. */
  visibleRules?: string;
  clarification?: string;
  /** Additional text present in the PDF text layer. */
  alternateRules?: string;
  sourceNote?: string;
}

/**
 * Transcription aid only. Entries with unresolved edition or layout conflicts
 * remain disabled in the registry until their audit is complete.
 */
export const RACER_CARD_TEXT: Partial<Record<RacerId, RacerCardText>> = {
  alchemist: {
    originalRules: "When I roll a 1 or 2 for my main move, I can move 4 instead."
  },
  baba_yaga: {
    originalRules: "Trip any racer that stops on my space, or when I stop on theirs.",
    clarification:
      "If I share a space with the Duelist, we can duel, but the Duelist will still trip. The Hypnotist can cast their spell on me, but they still trip."
  },
  banana: {
    originalRules: "I trip any racer that passes me."
  },
  blimp: {
    originalRules:
      "When I start my turn before the second corner of the track, I get +3 to my main move. On or after that corner, I get -1.",
    alternateRules:
      "When I start my turn before the second corner of the track, I get +2 to my main move. On or after that corner, I get -1.",
    sourceNote: "User ruling 2026-12-03: use the visible +3 modifier."
  },
  centaur: {
    originalRules: "When I pass a racer, they move -2.",
    clarification: "A racer can't be hoofwhacked any farther back than the Start space."
  },
  cheerleader: {
    originalRules:
      "At the start of my turn, I can make the racer(s) in last place move 2. If I do, I move 1.",
    visibleRules:
      "Before my main move, I can make the racer(s) in last place move 2. If I do, I move 1.",
    clarification:
      "If there is more than one racer in last place, you have to cheer for all of them. You only move +1 regardless of how many racers are in last. If you cheer yourself, those are two separate moves: move 2 then move 1.",
    sourceNote: "User ruling 2026-12-03: use start-of-turn timing."
  },
  coach: {
    originalRules: "Everyone on my space gets +1 to their main move, including me.",
    clarification: "Remember that I get my power's benefit too!"
  },
  copycat: {
    originalRules:
      "I have the power of the racer currently in the lead. If there's a tie, I pick.",
    clarification:
      "I persistently have the power of the lead racer, not just on my turn. If there's ever a contradiction between me and the racer I'm copying—like with Huge Baby—their power takes priority. I never copy ‘before my race’ powers."
  },
  dicemonger: {
    originalRules:
      "Anyone can reroll their main move once per turn. When another racer does it, I move 1."
  },
  duelist: {
    originalRules:
      "Whenever a racer shares my space, I can shout DUEL! We roll our dice and whoever rolls highest moves 2. I win ties.",
    clarification:
      "I can duel multiple times in a turn, including when it's not my turn. I just need to be sharing a space to immediately declare a duel. I can't interrupt actions in progress, like between a roll and a move."
  },
  egg: {
    originalRules:
      "Before my race, draw 3 new racers from the deck and pick one. I have its powers.",
    clarification:
      "You should still use my racer token! I still get any ‘before race’ powers."
  },
  flip_flop: {
    originalRules:
      "I can skip rolling for my main move and swap spaces with another racer instead.",
    clarification:
      "My flop flip is a warp: it doesn't count as a move and I don't roll. I never occupy the same space as a racer I switch places with. We flop flip simultaneously."
  },
  genius: {
    originalRules:
      "I can predict what number I'll roll for my main move. If I'm right, I take another turn after this one."
  },
  gunk: {
    originalRules: "Other racers get -1 to their main move.",
    clarification:
      "My goop reduces the move amount, not the die roll number. So it doesn't make a 6 into a 5 and keep the Lackey from doing their job."
  },
  hare: {
    originalRules:
      "I get +2 to my main move. When I start my turn alone in the lead, I skip my main move.",
    alternateRules:
      "I get +2 to my main move. When I start my turn alone in the lead, I skip my move and get a bronze point chip.",
    sourceNote: "User ruling 2026-12-03: use the original no-bronze-point version."
  },
  heckler: {
    originalRules:
      "When a racer ends their turn within 1 space of where they started, I move 2.",
    clarification: "My power works for racers recovering from tripping."
  },
  huge_baby: {
    originalRules:
      "No one can ever be on my space, besides the Start. Whenever that would happen, put the racer on the space behind me instead.",
    clarification:
      "I'm a unique case: when other racers are put behind me because of my power, that doesn't count as a move: it's like they just stopped on that space instead."
  },
  hypnotist: {
    originalRules: "At the start of my turn, I can warp a racer to my space.",
    visibleRules: "Before my main move, I can warp a racer to my space.",
    sourceNote: "User ruling 2026-12-03: use start-of-turn timing."
  },
  inchworm: {
    originalRules:
      "When another racer rolls a 1 for their main move, they skip that move and I move 1.",
    clarification:
      "If another racer rolls a 1 and the Skipper is also on the track with me, I wriggle 1 and then the Skipper takes their turn."
  },
  lackey: {
    originalRules:
      "When another racer rolls a 6 for their main move, I move 2 before they move.",
    sourceNote:
      "User ruling 2026-12-03: follow the PDF layout association, so Lackey uses Very Good Sire."
  },
  leaptoad: {
    originalRules: "While moving, I skip spaces with other racers on them."
  },
  legs: {
    originalRules: "I can skip rolling for my main move and move 5 instead.",
    clarification:
      "My power counts as my main move, so can be gooped by Gunk or get the hustle bonus from Coach."
  },
  lovable_loser: {
    originalRules:
      "At the start of my turn, I get a bronze point chip if I'm alone in last place.",
    visibleRules:
      "Before my main move, I get 1 point chip if I'm alone in last place.",
    sourceNote: "User ruling 2026-12-03: use start-of-turn timing and the bronze 1-point chip."
  },
  magician: {
    originalRules: "I can reroll my main move up to two times.",
    alternateRules: "I can reroll my main move twice.",
    clarification: "I must use whatever my last roll is.",
    sourceNote:
      "User ruling 2026-12-03: follow the PDF layout association, so Magician uses Flop Flip Poof."
  },
  mastermind: {
    originalRules:
      "At the start of my first turn, I predict which racer will win. If I'm right, the race ends immediately and I finish 2nd.",
    clarification: "If I predict myself, I can win both 1st and 2nd."
  },
  mouth: {
    originalRules:
      "When I stop on a space with exactly one other racer, they're eliminated from the race.",
    clarification:
      "If I chomp so many racers that no one crosses the finish line second, no one gets those points and you can discard that race's silver rosette."
  },
  party_animal: {
    originalRules:
      "At the start of my turn, all racers move 1 space towards me. Each other racer on my space gives me +1 to my main move.",
    visibleRules:
      "Before my main move, all racers move 1 space towards me. Each other racer on my space gives me +1 to my main move.",
    clarification: "If Huge Baby parties onto my space, everyone there gets put 1 space back.",
    sourceNote: "User ruling 2026-12-03: use start-of-turn timing."
  },
  romantic: {
    originalRules:
      "When anyone stops on a space with exactly one other racer, I move 2.",
    clarification:
      "If two racers move together, like with the Suckerfish, my power triggers twice, once for each racer."
  },
  rocket_scientist: {
    originalRules:
      "When I roll for my main move, I can move double that number. If I do, I trip.",
    clarification: "I roll THEN decide whether to kablooey."
  },
  scoocher: {
    originalRules: "When another racer's power happens, I move 1.",
    clarification:
      "When Gunk is on the board, you scooch 1 for every -1 that affects a racer's main move. With Dicemonger, you move for each reroll. With Leaptoad, you move for each space skipped. If they jumpfrog over 2 consecutive occupied spaces, you move 1 twice. I scooch 1 on each Magician reroll, even if it's not used."
  },
  sisyphus: {
    originalRules:
      "Before my race, I take 4 point chips. When I roll a 6 for my main move, instead of moving, I warp to the Start and lose 1 point chip.",
    clarification:
      "If I roll more than 4 sixes, I continue to lose points, assuming I have any. I still get my main move after warping."
  },
  skipper: {
    originalRules: "When anyone rolls a 1 for their main move, I go next in turn order.",
    clarification:
      "After I go, turn order continues to my left. (Unless I roll a 1 and go again!)"
  },
  stickler: {
    originalRules:
      "Other racers can only cross the finish line by moving the exact amount they need. If they overshoot, they don't move.",
    clarification:
      "This includes any movement from main moves, powers, etc. For example, if the Duelist wins a duel on the final space before the finish line, they don't cross."
  },
  suckerfish: {
    originalRules:
      "When a racer on my space moves, I can also move to their new space.",
    visibleRules: "When a racer on my space moves, I can move to their new space.",
    clarification:
      "If I start moving with a racer, I can't stop until they finish that move. I can cross the finish line using my power."
  },
  third_wheel: {
    originalRules:
      "Before my main move, I can warp to any space with exactly 2 racers on it.",
    alternateRules:
      "Before my main move, I can warp to any space with exactly 2 racers in it.",
    clarification: "I still get my main move after warping."
  },
  twin: {
    originalRules:
      "Before my race, I can pick a racer who won a previous race and race with their powers.",
    clarification:
      "You should still use my racer token! I still get any ‘before race’ powers.",
    sourceNote:
      "User ruling 2026-12-03: use the visible Double Dip card rather than the specification's draw-three description."
  }
};
