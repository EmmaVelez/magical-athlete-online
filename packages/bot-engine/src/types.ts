import type { BotDifficulty, GameAction, GameState } from "@magical-athlete/shared";

export interface DraftContext {
  state: Readonly<GameState>;
  playerId: string;
  availableRacerIds: string[];
}

export interface RaceSelectionContext {
  state: Readonly<GameState>;
  playerId: string;
  availableRacerIds: string[];
}

export interface BotDecisionContext {
  state: Readonly<GameState>;
  playerId: string;
  legalActions: GameAction[];
}

export interface AbilityContext {
  state: Readonly<GameState>;
  playerId: string;
  abilityId: string;
  legalTargetIds: string[];
}

/** Bots receive legal choices only and must return actions through the normal server pipeline. */
export interface BotPlayer {
  id: string;
  difficulty: BotDifficulty;
  chooseDraftRacer(context: DraftContext): Promise<string>;
  chooseRaceRacer(context: RaceSelectionContext): Promise<string>;
  chooseAction(context: BotDecisionContext): Promise<GameAction>;
  chooseAbilityTarget(context: AbilityContext): Promise<string | null>;
}
