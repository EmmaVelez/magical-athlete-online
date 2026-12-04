import type { GameState, PlayerState } from "@magical-athlete/shared";
import type { TrackDefinition } from "@magical-athlete/game-data";
import type { TrackId } from "@magical-athlete/shared";
import {
  createInitialGameState,
  SeededRandomSource,
  selectRacerForRace,
  rollDieForGame,
  rollMainMove,
  moveActiveRacer,
  endTurn,
  advanceToNextRace,
  finalizeTournament,
  startDraft,
  selectDraftRacer,
  createRace,
  transitionPhase,
  type RandomSource
} from "@magical-athlete/game-engine";
import { TRACKS } from "@magical-athlete/game-data";

export type GameActionType =
  | "GAME:CREATE"
  | "GAME:JOIN"
  | "GAME:READY_UP"
  | "GAME:START_DRAFT"
  | "GAME:DRAFT_PICK"
  | "GAME:SELECT_RACER"
  | "GAME:ROLL_DIE"
  | "GAME:MOVE_RACER"
  | "GAME:ABILITY_DECISION"
  | "GAME:END_TURN"
  | "GAME:NEXT_RACE"
  | "GAME:FINALIZE";

export interface GameActionContext {
  type: GameActionType;
  playerId: string;
  gameId: string;
  payload: Record<string, unknown>;
}

export interface LegalAction {
  type: GameActionType;
  label: string;
  description: string;
  playerId: string;
  parameters: Record<string, unknown>;
  available: boolean;
  reason?: string;
}

export interface ApplyResult {
  state: GameState;
}

export class GameService {
  private games = new Map<string, GameState>();

  createGame(input: {
    id: string;
    players: Array<{ id: string; name: string }>;
    mode: "STANDARD" | "TWO_PLAYER" | "THREE_PLAYER_DOUBLE";
    trackSequence: TrackId[];
    scoringTable: number[];
    seed: string;
  }): GameState {
    const players: PlayerState[] = input.players.map((player, index) => ({
      id: player.id,
      type: "HUMAN",
      name: player.name,
      racers: [],
      usedRacerIds: [],
      score: 0,
      bronzeChips: 0,
      draftOrder: index,
      connected: true,
      isHost: index === 0,
      isReady: true
    }));

    const state = createInitialGameState({
      id: input.id,
      settings: {
        mode: input.mode,
        maxPlayers: input.players.length,
        trackSequence: input.trackSequence,
        scoringTable: input.scoringTable,
        allowBots: false,
        privateRoom: true
      },
      players,
      seed: input.seed
    });

    this.games.set(input.id, state);
    return state;
  }

  getGame(gameId: string): GameState | undefined {
    return this.games.get(gameId);
  }

  listGames(): Array<{ id: string; phase: string; playerCount: number }> {
    return Array.from(this.games.entries()).map(([id, state]) => ({
      id,
      phase: state.phase,
      playerCount: state.players.length
    }));
  }

  /**
   * Returns the legal actions available to a player in a game.
   * This is the authoritative legal-action interface used by both humans and bots.
   */
  getLegalActions(gameId: string, playerId: string): LegalAction[] {
    const state = this.games.get(gameId);
    if (!state) return [];

    const actions: LegalAction[] = [];
    const race = state.currentRace;

    switch (state.phase) {
      case "WAITING_FOR_PLAYERS": {
        if (state.players.length >= 2) {
          actions.push({
            type: "GAME:READY_UP",
            label: "Ready Up",
            description: "Mark yourself as ready to start.",
            playerId,
            parameters: {},
            available: true
          });
        }
        break;
      }

      case "LOBBY_READY": {
        const host = state.players.find((p) => p.isHost);
        if (host?.id === playerId && state.players.length >= 2) {
          actions.push({
            type: "GAME:START_DRAFT",
            label: "Start Draft",
            description: "Begin the racer draft.",
            playerId,
            parameters: {},
            available: true
          });
        }
        break;
      }

      case "DRAFTING": {
        if (!state.draft) break;
        const expectedPlayer = state.draft.draftOrder[state.draft.currentPickIndex];
        if (expectedPlayer === playerId && !state.draft.complete) {
          for (const racerId of state.draft.revealedRacerIds) {
            actions.push({
              type: "GAME:DRAFT_PICK",
              label: `Draft ${racerId}`,
              description: `Select ${racerId} in the draft.`,
              playerId,
              parameters: { racerId },
              available: true
            });
          }
        }
        break;
      }

      case "RACE_PREPARATION": {
        if (!race) break;
        const player = state.players.find((p) => p.id === playerId);
        if (!player) break;

        const required =
          state.settings.mode === "STANDARD" ? 1 : 2;
        const alreadySelected = race.racers.filter(
          (r) => r.ownerId === playerId
        ).length;

        if (alreadySelected < required) {
          for (const racerId of player.racers) {
            if (player.usedRacerIds.includes(racerId)) continue;
            if (
              race.racers.some(
                (r) => r.ownerId === playerId && r.racerId === racerId
              )
            )
              continue;
            actions.push({
              type: "GAME:SELECT_RACER",
              label: `Select ${racerId}`,
              description: `Choose ${racerId} for race ${race.raceNumber}.`,
              playerId,
              parameters: { racerId },
              available: true
            });
          }
        }
        break;
      }

      case "RACING": {
        if (!race || state.currentTurnPlayerId !== playerId) break;

        const activeRacer = race.racers.find(
          (r) => r.instanceId === race.activeRacerInstanceId
        );

        if (race.turnStage === "AWAITING_ROLL") {
          if (activeRacer && !activeRacer.tripped) {
            actions.push({
              type: "GAME:ROLL_DIE",
              label: "Roll Die",
              description: "Roll the die for your active racer.",
              playerId,
              parameters: {},
              available: true
            });
          } else {
            actions.push({
              type: "GAME:END_TURN",
              label: "End Turn",
              description: "End your turn.",
              playerId,
              parameters: {},
              available: true
            });
          }
        } else if (race.turnStage === "AWAITING_MOVE") {
          actions.push({
            type: "GAME:MOVE_RACER",
            label: "Move Racer",
            description: "Move your active racer by the rolled amount.",
            playerId,
            parameters: {},
            available: true
          });
        } else if (race.turnStage === "TURN_COMPLETE") {
          actions.push({
            type: "GAME:END_TURN",
            label: "End Turn",
            description: "End your turn.",
            playerId,
            parameters: {},
            available: true
          });
        }
        break;
      }
    }

    return actions;
  }

  /**
   * Applies a game action, validating it through the engine.
   * Returns the new state.
   */
  applyAction(context: GameActionContext): ApplyResult {
    const state = this.games.get(context.gameId);
    if (!state) {
      throw new Error(`Game not found: ${context.gameId}`);
    }

    let nextState: GameState = state;

    switch (context.type) {
      case "GAME:JOIN":
        nextState = this.joinGame(state, context.playerId, context.payload);
        break;
      case "GAME:READY_UP":
        nextState = this.readyUp(state, context.playerId);
        break;
      case "GAME:START_DRAFT":
        nextState = this.startDraft(state, context.playerId, context.payload);
        break;
      case "GAME:DRAFT_PICK":
        nextState = this.draftPick(state, context.playerId, context.payload);
        break;
      case "GAME:SELECT_RACER":
        nextState = this.selectRacer(state, context.playerId, context.payload);
        break;
      case "GAME:ROLL_DIE":
        nextState = this.rollDie(state, context.playerId, context.payload);
        break;
      case "GAME:MOVE_RACER":
        nextState = this.moveRacer(state, context.playerId, context.payload);
        break;
      case "GAME:ABILITY_DECISION":
        nextState = this.abilityDecision(state, context.playerId, context.payload);
        break;
      case "GAME:END_TURN":
        nextState = this.endTurn(state, context.playerId);
        break;
      case "GAME:NEXT_RACE":
        nextState = this.nextRace(state, context.payload);
        break;
      case "GAME:FINALIZE":
        nextState = this.finalize(state);
        break;
      default:
        throw new Error(`Unknown action type: ${context.type}`);
    }

    this.games.set(context.gameId, nextState);
    return { state: nextState };
  }

  private joinGame(
    state: GameState,
    playerId: string,
    payload: Record<string, unknown>
  ): GameState {
    if (state.phase !== "WAITING_FOR_PLAYERS") {
      throw new Error("Players can only join before the draft starts.");
    }
    const name = String(payload.name ?? "Player");
    const existing = state.players.find((p) => p.id === playerId);
    if (existing) return state;

    const player: PlayerState = {
      id: playerId,
      type: "HUMAN",
      name,
      racers: [],
      usedRacerIds: [],
      score: 0,
      bronzeChips: 0,
      draftOrder: state.players.length,
      connected: true,
      isHost: false,
      isReady: true
    };

    return {
      ...state,
      players: [...state.players, player]
    };
  }

  private readyUp(state: GameState, playerId: string): GameState {
    if (state.phase !== "WAITING_FOR_PLAYERS") {
      throw new Error("Players can only ready up from the lobby.");
    }
    const player = state.players.find((p) => p.id === playerId);
    if (!player) throw new Error(`Unknown player: ${playerId}`);

    const updated = {
      ...state,
      players: state.players.map((p) =>
        p.id === playerId ? { ...p, isReady: true } : p
      )
    };

    // If all players are ready, transition to LOBBY_READY
    if (updated.players.every((p) => p.isReady)) {
      return transitionPhase(updated, "LOBBY_READY");
    }
    return updated;
  }

  private startDraft(state: GameState, requestingPlayerId: string, payload: Record<string, unknown>): GameState {
    if (state.phase !== "LOBBY_READY") {
      throw new Error("Draft can only start when all players are ready.");
    }
    const startingPlayerId = String(payload.startingPlayerId ?? state.players[0]!.id);
    const host = state.players.find((p) => p.isHost);
    if (!host || requestingPlayerId !== host.id) {
      throw new Error("Only the host can start the draft.");
    }
    const seed = String(payload.seed ?? "draft-seed");

    const random = new SeededRandomSource(seed);
    return startDraft(state, random, startingPlayerId);
  }

  private draftPick(
    state: GameState,
    playerId: string,
    payload: Record<string, unknown>
  ): GameState {
    const racerId = String(payload.racerId);
    const nextState = selectDraftRacer(state, playerId, racerId);

    // When the draft completes, automatically create race 1 so players can select racers
    if (
      nextState.phase === "RACE_PREPARATION" &&
      !nextState.currentRace &&
      nextState.draft?.complete
    ) {
      return createRace(nextState, 1, nextState.players[0]!.id);
    }

    return nextState;
  }

  private selectRacer(
    state: GameState,
    playerId: string,
    payload: Record<string, unknown>
  ): GameState {
    const racerId = String(payload.racerId);
    return selectRacerForRace(state, playerId, racerId);
  }

  private rollDie(
    state: GameState,
    playerId: string,
    payload: Record<string, unknown>
  ): GameState {
    const random = SeededRandomSource.fromSerialized(state.random.state);
    const result = rollMainMove(state, random);
    return {
      ...result.state,
      random: {
        ...state.random,
        state: random.serialize()
      }
    };
  }

  private moveRacer(
    state: GameState,
    playerId: string,
    payload: Record<string, unknown>
  ): GameState {
    const trackId = state.currentRace?.trackId;
    if (!trackId) throw new Error("No track assigned to current race.");
    const track = TRACKS[trackId];
    if (!track) throw new Error(`Track not found: ${trackId}`);

    const result = moveActiveRacer(state, track);
    return result.state;
  }

  private abilityDecision(
    state: GameState,
    playerId: string,
    payload: Record<string, unknown>
  ): GameState {
    // Ability decisions are handled through the engine's decide callback.
    // The caller supplies the decision parameters via the action payload.
    throw new Error("Ability decisions require engine-level decide callback support.");
  }

  private endTurn(state: GameState, playerId: string): GameState {
    return endTurn(state);
  }

  private nextRace(
    state: GameState,
    payload: Record<string, unknown>
  ): GameState {
    const random = SeededRandomSource.fromSerialized(state.random.state);
    const result = advanceToNextRace(state, random);
    return {
      ...result,
      random: {
        ...state.random,
        state: random.serialize()
      }
    };
  }

  private finalize(state: GameState): GameState {
    const { state: finalized, winnerIds } = finalizeTournament(state);
    return {
      ...finalized,
      tournament: {
        ...finalized.tournament,
        winnerIds
      }
    };
  }
}

export const gameService = new GameService();
