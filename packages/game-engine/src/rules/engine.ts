import type {
  ActionResult,
  GameAction,
  GameState
} from "@magical-athlete/shared";

export interface ActionValidationContext {
  serverTime: Date;
  authenticatedPlayerId: string | null;
}

export type ActionValidation =
  | { valid: true }
  | { valid: false; code: "INVALID_ACTION" | "NOT_YOUR_TURN" | "GAME_NOT_ACTIVE"; message: string };

/**
 * The authoritative server supplies action validation and execution.
 * Implementations must be deterministic for a given state, action, and RNG stream.
 */
export interface RulesEngine {
  validateAction(
    state: Readonly<GameState>,
    action: Readonly<GameAction>,
    context: ActionValidationContext
  ): ActionValidation;

  executeAction(
    state: Readonly<GameState>,
    action: Readonly<GameAction>,
    context: ActionValidationContext
  ): ActionResult;
}
