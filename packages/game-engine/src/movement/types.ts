import type { TrackDefinition } from "@magical-athlete/game-data";
import type {
  GameState,
  MovementEvent,
  MovementType,
  RacerState
} from "@magical-athlete/shared";

export type FinishRequirement = "NORMAL" | "EXACT" | "BOUNCE";

export interface MovementContext {
  track: TrackDefinition;
}

export interface MovementRequest {
  racerInstanceId: string;
  amount: number;
  movementType: MovementType;
  countsAsMove: boolean;
  countsForPassing: boolean;
  triggersOnStop: boolean;
  sourceAbilityId?: string;
  resolutionChainId: string;
  finishRequirement?: FinishRequirement;
  skipOccupiedSpaces?: boolean;
  /** A racer may not move forward past this space if they started behind it. */
  barrierPosition?: number;
  /** Movement is clamped to this position or higher. */
  minimumPosition?: number;
  /** Stop one space before the finish instead of placing. */
  stopBeforeFinish?: boolean;
}

export interface MovementResult {
  state: GameState;
  movements: MovementEvent[];
  stoppedRacerIds: string[];
  sharedWithRacerIds: string[];
  passedRacerIds: string[];
  finishedRacerIds: string[];
  skippedRacerIds: string[];
}

export interface WarpRequest {
  racerInstanceId: string;
  toPosition: number;
  sourceAbilityId?: string;
  resolutionChainId: string;
  triggersOnStop: boolean;
  /** Warps are clamped to this position or higher. */
  minimumPosition?: number;
}

export interface SwapRequest {
  firstRacerInstanceId: string;
  secondRacerInstanceId: string;
  sourceAbilityId: string;
  resolutionChainId: string;
}

/** All position changes must pass through this service. */
export interface MovementEngine {
  move(
    state: GameState,
    request: MovementRequest,
    context: MovementContext
  ): MovementResult;
  warp(
    state: GameState,
    request: WarpRequest,
    context: MovementContext
  ): MovementResult;
  swap(
    state: GameState,
    request: SwapRequest,
    context: MovementContext
  ): MovementResult;
  getRacer(state: GameState, racerInstanceId: string): RacerState | undefined;
}
