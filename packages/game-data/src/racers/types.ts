import type { VerificationStatus } from "@magical-athlete/shared";

export const RACER_IDS = [
  "alchemist",
  "baba_yaga",
  "banana",
  "blimp",
  "centaur",
  "cheerleader",
  "coach",
  "copycat",
  "dicemonger",
  "duelist",
  "egg",
  "flip_flop",
  "genius",
  "gunk",
  "hare",
  "heckler",
  "huge_baby",
  "hypnotist",
  "inchworm",
  "lackey",
  "leaptoad",
  "legs",
  "lovable_loser",
  "magician",
  "mastermind",
  "mouth",
  "party_animal",
  "romantic",
  "rocket_scientist",
  "scoocher",
  "sisyphus",
  "skipper",
  "stickler",
  "suckerfish",
  "third_wheel",
  "twin"
] as const;

export const SECOND_WIND_RACER_IDS = [
  "hotel",
  "le_saboteur",
  "icarus",
  "diva",
  "blunderdog",
  "doppelgangster",
  "cheetah",
  "critic",
  "bite_mark",
  "stunner",
  "party_pooper",
  "nepo_baby",
  "soulmate",
  "hog_knight",
  "penguin",
  "null_racer",
  "magical_athlete",
  "kingtripper",
  "kraken",
  "spoilsport",
  "switcharoo",
  "stepdad",
  "show_off",
  "understudy",
  "overtaker",
  "nemesis",
  "streaker",
  "speed_demon",
  "hopfrog",
  "the_hose",
  "tail",
  "mr_dice_guy",
  "mush",
  "re_runner",
  "gloth",
  "mole"
] as const;

export type RacerId = typeof RACER_IDS[number] | typeof SECOND_WIND_RACER_IDS[number];

export type AbilityImplementationStatus =
  | "NOT_STARTED"
  | "IN_PROGRESS"
  | "IMPLEMENTED"
  | "BLOCKED";

export interface CardSource {
  document: "magical-athlete.pdf" | "magical-athlete-second-wind.pdf";
  page: number;
  cardPosition?: string;
}

export interface RacerDefinition {
  id: RacerId;
  name: string;
  abilityId: string | null;
  abilityName: string | null;
  summary: string | null;
  source: CardSource;
  verificationStatus: VerificationStatus;
  implementationStatus: AbilityImplementationStatus;
  enabled: boolean;
  notes?: string[];
}
