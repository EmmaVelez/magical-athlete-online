import type { VerificationStatus } from "@magical-athlete/shared";
import type { RacerCardText } from "./card-text";
import type { AbilityImplementationStatus } from "./types";

/**
 * Third supplied fan batch: 27 cards across three sheets.
 *
 * Text was transcribed from the supplied card images and cross-checked with
 * local Windows OCR. Cards whose rules depend on data the engine does not
 * model yet are marked BLOCKED and excluded from the draft pool.
 *
 * IDs are deliberately suffixed for cards that share a name with an existing
 * fan card (Cupid, Bride, Caterpillar) so both printings can coexist.
 */
export const ALT_CUSTOM_RACER_IDS = [
  "cupid_alt",
  "deep_dive",
  "dr_acula",
  "ooze",
  "agent_f",
  "catbus",
  "spaceman",
  "bride_alt",
  "caterpillar_alt",
  "robert",
  "the_scottish",
  "chibi_totoro",
  "totoro",
  "hey_there",
  "groom_alt",
  "zombie_luchador",
  "bandit_simon",
  "burger_and_pizza",
  "caveman",
  "graboid",
  "dust_bunnies",
  "elephant",
  "tim_reaper",
  "uncle_jester",
  "my_mum",
  "werewolf",
  "princess_alt",
] as const;

export type AltCustomRacerId = (typeof ALT_CUSTOM_RACER_IDS)[number];

export type AltCardSheet = 1 | 2 | 3;

export interface AltCustomCardSource {
  document: "custom-racer-sheets.pdf";
  sheet: AltCardSheet;
  cardPosition: string;
}

export interface AltCustomRacerDefinition {
  id: AltCustomRacerId;
  name: string;
  abilityId: string | null;
  abilityName: string | null;
  summary: string;
  source: AltCustomCardSource;
  verificationStatus: VerificationStatus;
  implementationStatus: AbilityImplementationStatus;
  enabled: boolean;
  custom: true;
  notes?: string[];
}

export function altCustomAbilityId(
  id: AltCustomRacerId,
  slot = "main",
): string {
  return `alt_custom_${id}_${slot}`;
}

const card = (
  id: AltCustomRacerId,
  name: string,
  sheet: AltCardSheet,
  cardPosition: string,
  abilityName: string,
  summary: string,
  options: {
    verificationStatus?: VerificationStatus;
    implementationStatus?: AbilityImplementationStatus;
    notes?: string[];
  } = {},
): AltCustomRacerDefinition => ({
  id,
  name,
  abilityId: altCustomAbilityId(id),
  abilityName,
  summary,
  source: { document: "custom-racer-sheets.pdf", sheet, cardPosition },
  verificationStatus: options.verificationStatus ?? "VERIFIED",
  implementationStatus: options.implementationStatus ?? "IMPLEMENTED",
  enabled: false,
  custom: true,
  notes: [
    "Fan-made card transcribed from the supplied card sheets.",
    ...(options.notes ?? []),
  ],
});

export const ALT_CUSTOM_RACERS: Record<
  AltCustomRacerId,
  AltCustomRacerDefinition
> = {
  cupid_alt: card(
    "cupid_alt",
    "Cupid",
    1,
    "top-left",
    "Love Triangle",
    "Before my main move, choose 2 other racers. Move the frontmost racer to 2 spaces ahead of the other. Until my next turn they must stay within 2 spaces of each other. Any movement that would separate them is lost.",
  ),
  deep_dive: card(
    "deep_dive",
    "Deep Dive",
    1,
    "top-center",
    "Dive",
    'Instead of rolling a die for my main move, I can "dive" and swim 3 spaces forward, ignoring all effects on those spaces.',
  ),
  dr_acula: card(
    "dr_acula",
    "Dr. Acula",
    1,
    "top-right",
    "Vampire Bite",
    "I steal 1 space from each player I pass (they move 1 space back and I move 1 additional space).",
  ),
  ooze: card(
    "ooze",
    "OoooooooooZe",
    1,
    "middle-left",
    "Sticky",
    "Whenever I roll a 1 for my main move, all other racers move to my space before I move.",
  ),
  agent_f: card(
    "agent_f",
    "Agent F",
    1,
    "middle-center",
    "Secret Mission",
    "For my main move I roll in secret and can lie about the result. If another player calls me out and I'm lying, I instead move that amount backwards. If I was telling the truth, they move that amount backwards.",
    {
      verificationStatus: "VERIFIED",
      implementationStatus: "BLOCKED",
      notes: [
        "Needs a hidden-roll and call-out interaction; the server currently has no hidden information channel.",
      ],
    },
  ),
  catbus: card(
    "catbus",
    "CatBus",
    1,
    "middle-right",
    "All Aboard",
    "During my main move, I can pick up 1 racer I pass and carry them with me. If I do, I then move 3 additional spaces.",
  ),
  spaceman: card(
    "spaceman",
    "Spaceman",
    1,
    "bottom-left",
    "Moonwalk",
    "I start at the Finish and race toward the Start. Racers I pass are tripped.",
  ),
  bride_alt: card(
    "bride_alt",
    "Bride",
    1,
    "bottom-center",
    "Bouquet Toss",
    "Instead of my main move, I can choose 1 racer behind me. They move to the nearest racer ahead of them. I move forward the same number of spaces they moved.",
  ),
  caterpillar_alt: card(
    "caterpillar_alt",
    "Caterpillar",
    1,
    "bottom-right",
    "Cocoon",
    "Instead of my main move, I can trip. Then on my next turn I stand up and take my main move as usual, then move 4 additional spaces.",
  ),
  robert: card(
    "robert",
    "Robert",
    2,
    "top-left",
    "Time Travel",
    "Before my main move, I can target a racer in first place. This round, my main move causes them to move backward the amount I roll. I then move forward that amount.",
  ),
  the_scottish: card(
    "the_scottish",
    "The Scottish",
    2,
    "top-center",
    "Freedom",
    "When I am tripped I roll a die. If the result is even I stand back up.",
  ),
  chibi_totoro: card(
    "chibi_totoro",
    "Chibi Totoro",
    2,
    "top-right",
    "Neighbourly",
    "Whenever I enter a space with a tripped racer, I stand them up then I move 1 additional space.",
  ),
  totoro: card(
    "totoro",
    "Totoro",
    2,
    "middle-left",
    "Bus Stop",
    "Whenever a die is rolled for any reason, if it matches the previous die rolled, I move 1.",
    {
      notes: [
        "Only Main Move rolls and rerolls are observable today; other ability rolls are not emitted as events.",
      ],
    },
  ),
  hey_there: card(
    "hey_there",
    "Hey There",
    2,
    "middle-center",
    "I Am Scary",
    "I can't be tripped.",
  ),
  groom_alt: card(
    "groom_alt",
    "Groom",
    2,
    "middle-right",
    "Late to the Service",
    "When taking my main move, I can reroll my die once for every racer ahead of me.",
    {
      notes: [
        "Automatic resolution keeps the best result from the allowed rerolls.",
      ],
    },
  ),
  zombie_luchador: card(
    "zombie_luchador",
    "Zombie Luchador",
    2,
    "bottom-left",
    "Undead Comeback",
    "I add 1 to my main move for each racer ahead of me.",
  ),
  bandit_simon: card(
    "bandit_simon",
    "Bandit Simon",
    2,
    "bottom-center",
    "Quickdraw",
    "After my main move, I choose another racer. They choose a number from 1-6 and I roll a die. If I roll that number, they are tripped.",
    {
      notes: [
        "The target's number is simulated with a die roll when no interactive choice is supplied.",
      ],
    },
  ),
  burger_and_pizza: card(
    "burger_and_pizza",
    "Burger & Pizza",
    2,
    "bottom-right",
    "Together Forever",
    "I control two racers. On my turn, I roll a separate die for each. Only one racer needs to reach the Finish line to win.",
  ),
  caveman: card(
    "caveman",
    "Caveman",
    3,
    "top-left",
    "Evolve",
    'I start with my die on "1". Each turn instead of my main move, I move the amount shown on my die, then increase its value by 1, unless it already shows a "6". I cannot trip; if I would trip I reset my die to "1".',
  ),
  graboid: card(
    "graboid",
    "Graboid",
    3,
    "top-center",
    "Enormous",
    "Other players cannot move me.",
  ),
  dust_bunnies: card(
    "dust_bunnies",
    "Dust Bunnies",
    3,
    "top-right",
    "Soot Sprite",
    "Before my main move, all other racers on spaces matching my space's colour move back 1. I move 1 space forward for each racer that moves back this way.",
    {
      verificationStatus: "VERIFIED",
      implementationStatus: "BLOCKED",
      notes: [
        "Track space colours are not transcribed for any board, so the matching condition cannot be evaluated.",
      ],
    },
  ),
  elephant: card(
    "elephant",
    "Elephant",
    3,
    "middle-left",
    "Never Forget",
    "Instead of rolling a die for my main move, I can move the last number that was rolled on a die before this turn.",
  ),
  tim_reaper: card(
    "tim_reaper",
    "Tim Reaper",
    3,
    "middle-center",
    "Touch of Death",
    "I can choose another racer, until the start of my next turn, that racer subtracts 2 from all of their die rolls. That racer moves backwards that amount if this reduces their roll to less than zero.",
    {
      notes: [
        "The penalty is applied to Main Move rolls; other ability rolls are not intercepted.",
      ],
    },
  ),
  uncle_jester: card(
    "uncle_jester",
    "Uncle Jester",
    3,
    "middle-right",
    "Switcheroo",
    "After my main move, I can have all players pass their racer card to the player to their right (including me). All players now race with their new race card AND figure.",
  ),
  my_mum: card(
    "my_mum",
    "My Mum",
    3,
    "bottom-left",
    "Cursed",
    'After my main move I place a "curse" on my space (mark with a point chip from the supply). Any racer who lands on a Curse, including me, must move back 2 spaces per Curse.',
  ),
  werewolf: card(
    "werewolf",
    "Werewolf",
    3,
    "bottom-center",
    "Full Moon",
    "During my main move, if I roll an odd number I move double that amount. On even numbers I trip.",
  ),
  princess_alt: card(
    "princess_alt",
    "Princess",
    3,
    "bottom-right",
    "Passenger Princess",
    "-1 to my main move. Other players can carry me along during their movement for 1 point chip. If I place in the race all players keep those point chips, otherwise they discard them. Racers may pick me up in passing and I can be carried past the Finish line, coming in 2nd place.",
    {
      verificationStatus: "VERIFIED",
      implementationStatus: "BLOCKED",
      notes: [
        "Carrying, chip payment/refund and the carried 2nd-place finish need a multi-player interaction model.",
      ],
    },
  ),
};

export const ALT_CUSTOM_RACER_LIST = Object.values(ALT_CUSTOM_RACERS);

/** Draftable alt cards: blocked cards stay catalogued but out of the pool. */
export function getAltDraftRacerIds(): AltCustomRacerId[] {
  return ALT_CUSTOM_RACER_IDS.filter(
    (id) => ALT_CUSTOM_RACERS[id].implementationStatus !== "BLOCKED",
  );
}

export const ALT_CUSTOM_RACER_CARD_TEXT: Record<
  AltCustomRacerId,
  RacerCardText
> = Object.fromEntries(
  ALT_CUSTOM_RACER_IDS.map((id) => [
    id,
    {
      originalRules: ALT_CUSTOM_RACERS[id].summary,
      sourceNote: `Transcribed from custom-racer-sheets.pdf sheet ${ALT_CUSTOM_RACERS[id].source.sheet}, ${ALT_CUSTOM_RACERS[id].source.cardPosition}.`,
    },
  ]),
) as Record<AltCustomRacerId, RacerCardText>;

export function isAltCustomRacerId(id: string): id is AltCustomRacerId {
  return (ALT_CUSTOM_RACER_IDS as readonly string[]).includes(id);
}
