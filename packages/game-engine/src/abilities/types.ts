import type { TrackDefinition } from "@magical-athlete/game-data";
import type { AbilityDefinition, AbilityTiming } from "@magical-athlete/game-data";
import type {
  AbilityTrigger,
  GameState,
  MovementType,
  PendingAction,
  RacerState
} from "@magical-athlete/shared";

export type { AbilityDefinition, AbilityTiming };

export type AbilityEffect =
  | {
      type: "MOVE_RACER";
      racerInstanceId: string;
      amount: number;
      movementType: MovementType;
      sourceAbilityId: string;
      countsAsMove?: boolean;
      countsForPassing?: boolean;
      triggersOnStop?: boolean;
      barrierPosition?: number;
    }
  | {
      type: "WARP_RACER";
      racerInstanceId: string;
      toPosition: number;
      sourceAbilityId: string;
      triggersOnStop?: boolean;
    }
  | {
      type: "SWAP_RACERS";
      firstRacerInstanceId: string;
      secondRacerInstanceId: string;
      sourceAbilityId: string;
    }
  | {
      type: "TRIP_RACER";
      racerInstanceId: string;
      sourceAbilityId: string;
    }
  | {
      type: "CLEAR_TRIP";
      racerInstanceId: string;
      sourceAbilityId: string;
    }
  | {
      type: "ELIMINATE_RACER";
      racerInstanceId: string;
      sourceAbilityId: string;
    }
  | {
      type: "AWARD_POINTS";
      playerId: string;
      points: number;
      sourceAbilityId: string;
    }
  | {
      type: "REMOVE_POINTS";
      playerId: string;
      points: number;
      sourceAbilityId: string;
    }
  | {
      type: "MODIFY_MAIN_MOVE";
      racerInstanceId: string;
      amount: number;
      sourceAbilityId: string;
      duration: "TURN" | "RACE" | "PERMANENT";
    }
  | {
      type: "SET_MAIN_MOVE_AMOUNT";
      racerInstanceId: string;
      amount: number;
      sourceAbilityId: string;
    }
  | {
      type: "SKIP_MAIN_MOVE";
      racerInstanceId: string;
      sourceAbilityId: string;
    }
  | {
      type: "SKIP_ROLL";
      racerInstanceId: string;
      sourceAbilityId: string;
    }
  | {
      type: "SET_TRIP_AFTER_MOVE";
      racerInstanceId: string;
      sourceAbilityId: string;
    }
  | {
      type: "SET_TEMPORARY_DATA";
      racerInstanceId: string;
      key: string;
      value: unknown;
      sourceAbilityId: string;
    }
  | {
      type: "REQUEST_DECISION";
      playerId: string;
      prompt: string;
      options: string[];
      sourceAbilityId: string;
      continuation?: string;
      parameterName?: string;
      valueType?: "string" | "number";
    }
  | {
      type: "PLACE_COUNTER";
      kind: string;
      position: number;
      sourceAbilityId: string;
      ownerId?: string;
      ownerRacerId?: string;
      data?: Record<string, unknown>;
    }
  | {
      type: "REMOVE_COUNTER";
      sourceAbilityId: string;
      counterId?: string;
      kind?: string;
      position?: number;
    }
  | {
      type: "MOVE_COUNTER";
      counterId: string;
      amount: number;
      sourceAbilityId: string;
    }
  | {
      type: "ROTATE_RACER_OWNERS";
      sourceAbilityId: string;
    }
  | {
      type: "SWAP_RACER_OWNERS";
      firstRacerInstanceId: string;
      secondRacerInstanceId: string;
      sourceAbilityId: string;
    }
  | {
      type: "ADJUST_PLAYER_COUNTER";
      playerId: string;
      key: string;
      amount: number;
      sourceAbilityId: string;
    }
  | {
      type: "SET_ACTIVE_ABILITIES";
      racerInstanceId: string;
      abilityIds: string[];
      sourceAbilityId: string;
    }
  | {
      type: "GRANT_EXTRA_TURN";
      playerId: string;
      sourceAbilityId: string;
    }
  | {
      type: "SET_NEXT_PLAYER";
      playerId: string;
      sourceAbilityId: string;
    }
  | {
      type: "END_RACE";
      sourceAbilityId: string;
      winnerRacerInstanceId?: string;
      secondRacerInstanceId?: string;
    }
  | {
      /**
       * Cancels a finish that was just recorded, for cards such as Puppeteer
       * and Rebel that can stop or remove a racer at the finish line.
       */
      type: "VOID_FINISH";
      racerInstanceId: string;
      sourceAbilityId: string;
      toPosition?: number;
      eliminate?: boolean;
    };

export interface AbilityEvent {
  id: string;
  type: string;
  actorRacerId?: string;
  actorPlayerId?: string;
  data: Record<string, unknown>;
  resolutionChainId: string;
}

export interface AbilityContext {
  state: Readonly<GameState>;
  track: TrackDefinition;
  trigger: AbilityTrigger;
  event: AbilityEvent;
  owner: Readonly<RacerState>;
  random: {
    rollDie(sides?: number): number;
  };
  /** Ability definition ids owned by a racer, used by copy-style abilities. */
  abilitiesForRacer?: (racerId: string) => string[];
}

export type AbilityHandler = (
  context: AbilityContext
) => readonly AbilityEffect[];

export interface AbilityRegistry {
  get(abilityId: string): AbilityDefinition | undefined;
  getHandler(handlerId: string): AbilityHandler | undefined;
  list(): AbilityDefinition[];
  listByRacer(racerId: string): AbilityDefinition[];
  registerDefinition(definition: AbilityDefinition): void;
  registerHandler(handlerId: string, handler: AbilityHandler): void;
}

export interface AbilityResolution {
  state: GameState;
  events: AbilityEvent[];
  pendingActions: PendingAction[];
  triggers: AbilityTrigger[];
  loopDetected: boolean;
}
