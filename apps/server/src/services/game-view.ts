import type { GameState, GameView } from "@magical-athlete/shared";

export type { GameView };

export function toGameView(state: GameState): GameView {
  return {
    gameId: state.id,
    version: state.version,
    phase: state.phase,
    players: state.players,
    currentRace: state.currentRace,
    currentTurnPlayerId: state.currentTurnPlayerId,
    pendingActions: state.pendingActions,
    draft: state.draft,
    tournament: state.tournament,
    settings: state.settings
  };
}