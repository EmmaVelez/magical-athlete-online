import type { GamePhase, GameState } from "@magical-athlete/shared";

const ALLOWED_TRANSITIONS: Record<GamePhase, readonly GamePhase[]> = {
  WAITING_FOR_PLAYERS: ["LOBBY_READY", "ABANDONED"],
  LOBBY_READY: ["WAITING_FOR_PLAYERS", "DRAFTING", "ABANDONED"],
  DRAFTING: ["RACE_PREPARATION", "ABANDONED"],
  RACE_PREPARATION: ["RACING", "PAUSED", "ABANDONED"],
  RACING: ["RACE_COMPLETE", "PAUSED", "PLAYER_DISCONNECTED", "ABANDONED"],
  RACE_COMPLETE: ["NEXT_RACE", "FINAL_SCORING", "ABANDONED"],
  NEXT_RACE: ["RACE_PREPARATION", "ABANDONED"],
  FINAL_SCORING: ["GAME_COMPLETE", "ABANDONED"],
  GAME_COMPLETE: [],
  PAUSED: [
    "RACE_PREPARATION",
    "RACING",
    "RACE_COMPLETE",
    "NEXT_RACE",
    "FINAL_SCORING",
    "ABANDONED"
  ],
  PLAYER_DISCONNECTED: ["RACING", "RACE_PREPARATION", "ABANDONED"],
  ABANDONED: []
};

export function canTransition(from: GamePhase, to: GamePhase): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export function transitionPhase(state: GameState, to: GamePhase): GameState {
  if (state.phase === to) return state;
  if (!canTransition(state.phase, to)) {
    throw new Error(`Invalid game-state transition: ${state.phase} -> ${to}`);
  }
  return { ...state, phase: to };
}
