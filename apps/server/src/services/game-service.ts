import type {
  AbilityTrigger,
  BotDifficulty,
  GameState,
  LegalAction as SharedLegalAction,
  PendingAction,
  PlayerState,
  PlayerType,
} from "@magical-athlete/shared";
import type { TrackDefinition } from "@magical-athlete/game-data";
import {
  CUSTOM_IMPLEMENTED_RACER_IDS,
  PLAYER_COUNT_BY_MODE,
  RACER_IDS,
  getAltDraftRacerIds,
  SECOND_WIND_RACER_IDS,
  TRACKS,
  trackSequenceForExpansion,
  type RacerId,
} from "@magical-athlete/game-data";
import type { TrackId } from "@magical-athlete/shared";
import {
  AbilityDecisionRequiredError,
  AbilityEngine,
  createDefaultAbilityRegistry,
  createInitialGameState,
  SeededRandomSource,
  selectRacerForRace,
  rollMainMove,
  moveActiveRacer,
  endTurn,
  advanceToNextRace,
  completeRace,
  finalizeTournament,
  startDraft,
  selectDraftRacer,
  createRace,
  transitionPhase,
  isExtraRunner,
  type AbilityDecision,
  type RandomSource,
} from "@magical-athlete/game-engine";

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
  | "GAME:COMPLETE_RACE"
  | "GAME:NEXT_RACE"
  | "GAME:FINALIZE";

export interface GameActionContext {
  type: GameActionType;
  playerId: string;
  gameId: string;
  payload: Record<string, unknown>;
  expectedVersion?: number;
  /** Optional client-generated idempotency key for safe retries. */
  actionId?: string;
}

export type LegalAction = Omit<SharedLegalAction, "type"> & {
  type: GameActionType;
};

export interface ApplyResult {
  state: GameState;
}

function isHost(state: GameState, playerId: string): boolean {
  return state.players.some(
    (player) => player.id === playerId && player.isHost,
  );
}

/**
 * Upper bound on consecutive ability decisions for one top-level action. Some
 * optional abilities can legitimately chain several times, but a mutual
 * re-trigger loop must not be able to run forever.
 */
const MAX_DECISION_CHAIN = 200;

/**
 * Maximum number of action results kept per game for idempotent retries. Older
 * entries fall out once the limit is reached.
 */
const MAX_CACHED_ACTION_RESULTS = 500;

interface CachedActionResult {
  type: GameActionType;
  payload: string;
  state: GameState;
}

interface DecisionAnswer {
  triggerId: string;
  activate: boolean;
  parameters: Record<string, unknown>;
}

interface PendingResolution {
  action: {
    type: GameActionType;
    playerId: string;
    payload: Record<string, unknown>;
  };
  baseState: GameState;
  /**
   * In-flight state captured when resolution paused. Shown to clients so a
   * pending decision can include the roll/board that prompted it, while the
   * action itself is replayed from baseState once answered.
   */
  displayState: GameState;
  answers: DecisionAnswer[];
  question: PendingAction;
}

export class GameService {
  private games = new Map<string, GameState>();
  private pendingResolutions = new Map<string, PendingResolution>();
  private actionResults = new Map<string, Map<string, CachedActionResult>>();
  private readonly abilityEngine = new AbilityEngine(
    createDefaultAbilityRegistry(),
  );

  createGame(input: {
    id: string;
    players: Array<{
      id: string;
      name: string;
      type?: PlayerType;
      botDifficulty?: BotDifficulty;
    }>;
    mode: "STANDARD" | "TWO_PLAYER" | "THREE_PLAYER_DOUBLE";
    trackSequence: TrackId[];
    scoringTable: number[];
    seed: string;
    expansionSet: "original" | "second_wind" | "combined";
    customRacersEnabled?: boolean;
  }): GameState {
    const players: PlayerState[] = input.players.map((player, index) => ({
      id: player.id,
      type: player.type ?? "HUMAN",
      name: player.name,
      racers: [],
      usedRacerIds: [],
      score: 0,
      bronzeChips: 0,
      draftOrder: index,
      connected: true,
      isHost: index === 0,
      isReady: player.type === "BOT",
      ...(player.botDifficulty === undefined
        ? {}
        : { botDifficulty: player.botDifficulty }),
    }));

    let state = createInitialGameState({
      id: input.id,
      settings: {
        mode: input.mode,
        maxPlayers: input.players.length,
        trackSequence: input.trackSequence,
        scoringTable: input.scoringTable,
        allowBots: input.players.some((player) => player.type === "BOT"),
        privateRoom: true,
        expansionSet: input.expansionSet,
        customRacersEnabled: input.customRacersEnabled === true,
      },
      players,
      seed: input.seed,
    });

    // An all-bot game is ready immediately; mixed games wait for the humans.
    if (state.players.every((player) => player.isReady)) {
      state = transitionPhase(state, "LOBBY_READY");
    }

    this.games.set(input.id, state);
    this.actionResults.delete(input.id);
    return state;
  }

  /**
   * Adds a bot seat to a lobby. Only the host may add bots, and only before the
   * draft starts.
   */
  addBot(
    gameId: string,
    requestingPlayerId: string,
    input: { id: string; name: string; difficulty: BotDifficulty },
  ): GameState {
    const state = this.games.get(gameId);
    if (!state) {
      throw new Error(`Game not found: ${gameId}`);
    }
    if (state.phase !== "WAITING_FOR_PLAYERS") {
      throw new Error("Bots can only be added before the draft starts.");
    }
    if (!isHost(state, requestingPlayerId)) {
      throw new Error("Only the host can add bots.");
    }
    if (state.players.some((player) => player.id === input.id)) {
      return state;
    }

    const limits = PLAYER_COUNT_BY_MODE[state.settings.mode];
    if (state.players.length >= limits.max) {
      throw new Error(
        `${state.settings.mode} allows at most ${limits.max} players.`,
      );
    }

    const player: PlayerState = {
      id: input.id,
      type: "BOT",
      name: input.name,
      racers: [],
      usedRacerIds: [],
      score: 0,
      bronzeChips: 0,
      draftOrder: state.players.length,
      connected: true,
      isHost: false,
      isReady: true,
      botDifficulty: input.difficulty,
    };

    let next: GameState = {
      ...state,
      players: [...state.players, player],
      settings: {
        ...state.settings,
        allowBots: true,
        maxPlayers: Math.max(
          state.settings.maxPlayers,
          state.players.length + 1,
        ),
      },
    };

    if (next.players.every((candidate) => candidate.isReady)) {
      next = transitionPhase(next, "LOBBY_READY");
    }

    this.games.set(gameId, next);
    return next;
  }

  /**
   * Loads an existing authoritative state. Intended for persistence and tests.
   */
  loadGame(state: GameState): void {
    this.games.set(state.id, state);
    this.pendingResolutions.delete(state.id);
    this.actionResults.delete(state.id);
  }

  getGame(gameId: string): GameState | undefined {
    const state = this.games.get(gameId);
    if (!state) return undefined;
    const pending = this.pendingResolutions.get(gameId);
    if (!pending) return state;
    return {
      ...pending.displayState,
      pendingActions: [pending.question],
    };
  }

  listGames(): Array<{ id: string; phase: string; playerCount: number }> {
    return Array.from(this.games.entries()).map(([id, state]) => ({
      id,
      phase: state.phase,
      playerCount: state.players.length,
    }));
  }

  /**
   * Returns the legal actions available to a player in a game.
   * This is the authoritative legal-action interface used by both humans and bots.
   */
  getLegalActions(gameId: string, playerId: string): LegalAction[] {
    const state = this.games.get(gameId);
    if (!state) return [];

    const pending = this.pendingResolutions.get(gameId);
    if (pending) {
      if (pending.question.playerId !== playerId) return [];
      const kind = pending.question.parameters.kind;
      return [
        {
          type: "GAME:ABILITY_DECISION",
          label:
            kind === "ABILITY_CHOICE"
              ? "Choose Ability Option"
              : "Resolve Ability",
          description: pending.question.prompt,
          playerId,
          parameters: {
            ...pending.question.parameters,
            abilityId: pending.question.abilityId,
          },
          available: true,
        },
      ];
    }

    const actions: LegalAction[] = [];
    const race = state.currentRace;

    switch (state.phase) {
      case "WAITING_FOR_PLAYERS": {
        const player = state.players.find(
          (candidate) => candidate.id === playerId,
        );
        if (player && !player.isReady && state.players.length >= 2) {
          actions.push({
            type: "GAME:READY_UP",
            label: "Ready Up",
            description: "Mark yourself as ready to start.",
            playerId,
            parameters: {},
            available: true,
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
            available: true,
          });
        }
        break;
      }

      case "DRAFTING": {
        if (!state.draft) break;
        const expectedPlayer =
          state.draft.draftOrder[state.draft.currentPickIndex];
        if (expectedPlayer === playerId && !state.draft.complete) {
          for (const racerId of state.draft.revealedRacerIds) {
            actions.push({
              type: "GAME:DRAFT_PICK",
              label: `Draft ${racerId}`,
              description: `Select ${racerId} in the draft.`,
              playerId,
              parameters: { racerId },
              available: true,
            });
          }
        }
        break;
      }

      case "RACE_PREPARATION": {
        if (!race) break;
        const player = state.players.find((p) => p.id === playerId);
        if (!player) break;

        const required = state.settings.mode === "STANDARD" ? 1 : 2;
        // Bonus runners (Time Imp, Burger & Pizza) do not count toward the quota.
        const alreadySelected = race.racers.filter(
          (r) => r.ownerId === playerId && !isExtraRunner(r),
        ).length;

        if (alreadySelected < required) {
          for (const racerId of player.racers) {
            if (player.usedRacerIds.includes(racerId)) continue;
            if (
              race.racers.some(
                (r) => r.ownerId === playerId && r.racerId === racerId,
              )
            )
              continue;
            actions.push({
              type: "GAME:SELECT_RACER",
              label: `Select ${racerId}`,
              description: `Choose ${racerId} for race ${race.raceNumber}.`,
              playerId,
              parameters: { racerId },
              available: true,
            });
          }
        }
        break;
      }

      case "RACING": {
        if (!race || state.currentTurnPlayerId !== playerId) break;

        if (race.turnStage === "AWAITING_ROLL") {
          const activated = race.activatedRacerIds ?? [];
          const eligible = race.racers.filter(
            (candidate) =>
              candidate.ownerId === playerId &&
              !candidate.eliminated &&
              !candidate.finished &&
              !activated.includes(candidate.instanceId),
          );

          // Double-racer modes activate two racers per turn. Offer one roll per
          // eligible racer so the player (or bot) chooses which one moves next.
          if (eligible.length > 1) {
            for (const candidate of eligible) {
              actions.push({
                type: "GAME:ROLL_DIE",
                label: `Roll for ${candidate.racerId}`,
                description: `Roll the die for ${candidate.racerId}.`,
                playerId,
                parameters: {
                  racerId: candidate.racerId,
                  racerInstanceId: candidate.instanceId,
                },
                available: true,
              });
            }
          } else {
            const candidate = eligible[0];
            actions.push({
              type: "GAME:ROLL_DIE",
              label: "Roll Die",
              description: "Roll the die for your active racer.",
              playerId,
              parameters: candidate
                ? {
                    racerId: candidate.racerId,
                    racerInstanceId: candidate.instanceId,
                  }
                : {},
              available: true,
            });
          }
        } else if (race.turnStage === "AWAITING_MOVE") {
          actions.push({
            type: "GAME:MOVE_RACER",
            label: "Move Racer",
            description: "Move your active racer by the rolled amount.",
            playerId,
            parameters: {},
            available: true,
          });
        } else if (race.turnStage === "TURN_COMPLETE") {
          actions.push({
            type: "GAME:END_TURN",
            label: "End Turn",
            description: "End your turn.",
            playerId,
            parameters: {},
            available: true,
          });
        }
        break;
      }

      case "RACE_COMPLETE": {
        if (isHost(state, playerId)) {
          actions.push({
            type: "GAME:COMPLETE_RACE",
            label: "Score Race",
            description: "Award race points and continue the tournament.",
            playerId,
            parameters: {},
            available: true,
          });
        }
        break;
      }

      case "NEXT_RACE": {
        if (isHost(state, playerId)) {
          actions.push({
            type: "GAME:NEXT_RACE",
            label: "Start Next Race",
            description:
              "Prepare the next race on the tournament track sequence.",
            playerId,
            parameters: {},
            available: true,
          });
        }
        break;
      }

      case "FINAL_SCORING": {
        if (isHost(state, playerId)) {
          actions.push({
            type: "GAME:FINALIZE",
            label: "Finalize Tournament",
            description: "Declare the winner and complete the tournament.",
            playerId,
            parameters: {},
            available: true,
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

    const cached = this.cachedActionResult(context);
    if (cached) {
      return { state: cached };
    }

    if (context.type === "GAME:ABILITY_DECISION") {
      return this.finishAction(context, this.resolvePendingDecision(context));
    }

    const pending = this.pendingResolutions.get(context.gameId);
    if (pending) {
      throw new Error(
        `Resolve the pending ability decision first: ${pending.question.prompt}`,
      );
    }

    if (
      context.expectedVersion !== undefined &&
      context.expectedVersion !== state.version
    ) {
      throw new Error(
        `Stale action: expected version ${context.expectedVersion}, current version ${state.version}.`,
      );
    }

    this.assertActor(state, context);
    this.assertLegalTurnAction(context);

    const base: GameState = { ...state, pendingActions: [] };
    let nextState: GameState;

    try {
      nextState = this.runAction(base, context, []);
    } catch (error) {
      if (error instanceof AbilityDecisionRequiredError) {
        const displayState = error.state ?? base;
        this.pendingResolutions.set(context.gameId, {
          action: {
            type: context.type,
            playerId: context.playerId,
            payload: context.payload,
          },
          baseState: base,
          displayState,
          answers: [],
          question: error.pending,
        });
        return this.finishAction(
          context,
          this.pendingState(displayState, error.pending),
        );
      }
      throw error;
    }

    return this.finishAction(context, this.commit(context.gameId, nextState));
  }

  private cachedActionResult(
    context: GameActionContext,
  ): GameState | undefined {
    if (!context.actionId) return undefined;
    const cached = this.actionResults
      .get(context.gameId)
      ?.get(this.actionKey(context));
    if (!cached) return undefined;

    if (
      cached.type !== context.type ||
      cached.payload !== JSON.stringify(context.payload)
    ) {
      throw new Error(
        "That action ID was already used for a different action.",
      );
    }
    return cached.state;
  }

  private finishAction(
    context: GameActionContext,
    state: GameState,
  ): ApplyResult {
    if (!context.actionId) {
      return { state };
    }

    let entries = this.actionResults.get(context.gameId);
    if (!entries) {
      entries = new Map();
      this.actionResults.set(context.gameId, entries);
    }

    const key = this.actionKey(context);
    entries.delete(key);
    entries.set(key, {
      type: context.type,
      payload: JSON.stringify(context.payload),
      state,
    });

    while (entries.size > MAX_CACHED_ACTION_RESULTS) {
      const oldest = entries.keys().next().value;
      if (oldest === undefined) break;
      entries.delete(oldest);
    }

    return { state };
  }

  private actionKey(context: GameActionContext): string {
    return `${context.playerId}:${context.actionId ?? ""}`;
  }

  private runAction(
    state: GameState,
    context: GameActionContext | PendingResolution["action"],
    answers: DecisionAnswer[],
  ): GameState {
    const decide = (trigger: AbilityTrigger): AbilityDecision | undefined => {
      const answer = answers.find(
        (candidate) => candidate.triggerId === trigger.id,
      );
      if (!answer) return undefined;
      return {
        activate: answer.activate,
        parameters: answer.parameters,
      };
    };

    switch (context.type) {
      case "GAME:JOIN":
        return this.joinGame(state, context.playerId, context.payload);
      case "GAME:READY_UP":
        return this.readyUp(state, context.playerId);
      case "GAME:START_DRAFT":
        return this.startDraft(state, context.playerId, context.payload);
      case "GAME:DRAFT_PICK":
        return this.draftPick(state, context.playerId, context.payload);
      case "GAME:SELECT_RACER":
        return this.selectRacer(
          state,
          context.playerId,
          context.payload,
          decide,
        );
      case "GAME:ROLL_DIE":
        return this.rollDie(state, context.playerId, decide, context.payload);
      case "GAME:MOVE_RACER":
        return this.moveRacer(state, context.playerId, decide);
      case "GAME:END_TURN":
        return this.endTurn(state);
      case "GAME:COMPLETE_RACE":
        return completeRace(state);
      case "GAME:NEXT_RACE":
        return this.nextRace(state);
      case "GAME:FINALIZE":
        return this.finalize(state);
      default:
        throw new Error(`Unknown action type: ${context.type}`);
    }
  }

  private assertActor(state: GameState, context: GameActionContext): void {
    if (
      context.type === "GAME:COMPLETE_RACE" ||
      context.type === "GAME:NEXT_RACE" ||
      context.type === "GAME:FINALIZE"
    ) {
      if (!isHost(state, context.playerId)) {
        throw new Error("Only the host can perform this action.");
      }
    }

    if (
      context.type === "GAME:ROLL_DIE" ||
      context.type === "GAME:MOVE_RACER" ||
      context.type === "GAME:END_TURN"
    ) {
      if (state.phase !== "RACING") {
        throw new Error("Turn actions can only be taken while racing.");
      }
      if (state.currentTurnPlayerId !== context.playerId) {
        throw new Error("It is not your turn.");
      }
    }
  }

  private assertLegalTurnAction(context: GameActionContext): void {
    if (
      context.type !== "GAME:ROLL_DIE" &&
      context.type !== "GAME:MOVE_RACER" &&
      context.type !== "GAME:END_TURN"
    ) {
      return;
    }

    const legal = this.getLegalActions(context.gameId, context.playerId).some(
      (action) => action.type === context.type && action.available,
    );
    if (!legal) {
      throw new Error(`Action is not legal right now: ${context.type}`);
    }
  }

  private resolvePendingDecision(context: GameActionContext): GameState {
    const pending = this.pendingResolutions.get(context.gameId);
    if (!pending) {
      throw new Error("There is no pending ability decision.");
    }
    if (pending.question.playerId !== context.playerId) {
      throw new Error("This ability decision belongs to another player.");
    }

    const expectedTriggerId = String(
      pending.question.parameters.triggerId ?? "",
    );
    const triggerId = String(context.payload.triggerId ?? expectedTriggerId);
    if (!triggerId || triggerId !== expectedTriggerId) {
      throw new Error(
        "The supplied trigger does not match the pending decision.",
      );
    }

    if (pending.answers.length >= MAX_DECISION_CHAIN) {
      this.pendingResolutions.delete(context.gameId);
      throw new Error(
        "Ability resolution exceeded the decision limit; a possible ability loop was stopped.",
      );
    }

    const answer = this.createAnswer(
      pending.question,
      context.payload,
      triggerId,
    );
    // Multi-step abilities (for example Cheetah's secret number followed by the
    // guess) reuse one trigger. Keep earlier choices so replaying from the base
    // state still has every answer, while the newest value wins on conflicts.
    const previous = pending.answers.find(
      (candidate) => candidate.triggerId === triggerId,
    );
    const mergedAnswer: DecisionAnswer = {
      ...answer,
      parameters: {
        ...(previous?.parameters ?? {}),
        ...answer.parameters,
      },
    };
    const answers = [
      ...pending.answers.filter(
        (candidate) => candidate.triggerId !== triggerId,
      ),
      mergedAnswer,
    ];

    let nextState: GameState;
    try {
      nextState = this.runAction(pending.baseState, pending.action, answers);
    } catch (error) {
      if (error instanceof AbilityDecisionRequiredError) {
        const displayState = error.state ?? pending.displayState;
        const resumed: PendingResolution = {
          ...pending,
          displayState,
          answers,
          question: error.pending,
        };
        this.pendingResolutions.set(context.gameId, resumed);
        return this.pendingState(displayState, error.pending);
      }
      throw error;
    }

    this.pendingResolutions.delete(context.gameId);
    return this.commit(context.gameId, nextState);
  }

  private createAnswer(
    question: PendingAction,
    payload: Record<string, unknown>,
    triggerId: string,
  ): DecisionAnswer {
    if (question.parameters.kind === "ABILITY_CHOICE") {
      const options = question.parameters.options;
      if (Array.isArray(options) && options.length === 0) {
        return { triggerId, activate: false, parameters: {} };
      }

      const choice = payload.choice;
      if (choice === undefined || choice === null || choice === "") {
        throw new Error("A choice is required to resolve this ability.");
      }

      if (
        Array.isArray(options) &&
        !options.map((option) => String(option)).includes(String(choice))
      ) {
        throw new Error("The selected choice is not one of the legal options.");
      }

      const parameterName = String(question.parameters.parameterName ?? "");
      if (!parameterName) {
        throw new Error("The pending decision does not declare a parameter.");
      }

      let value: string | number = String(choice);
      if (question.parameters.valueType === "number") {
        const parsed = Number(choice);
        if (!Number.isFinite(parsed)) {
          throw new Error("The selected choice must be a number.");
        }
        value = parsed;
      }

      return {
        triggerId,
        activate: true,
        parameters: { [parameterName]: value },
      };
    }

    if (typeof payload.activate !== "boolean") {
      throw new Error(
        "activate must be true or false for an ability decision.",
      );
    }

    return {
      triggerId,
      activate: payload.activate,
      parameters: this.record(payload.parameters),
    };
  }

  private pendingState(state: GameState, question: PendingAction): GameState {
    return {
      ...state,
      pendingActions: [question],
    };
  }

  private commit(gameId: string, state: GameState): GameState {
    const committed: GameState = {
      ...state,
      version: state.version + 1,
      pendingActions: [],
    };
    this.games.set(gameId, committed);
    return committed;
  }

  private record(value: unknown): Record<string, unknown> {
    return typeof value === "object" && value !== null
      ? (value as Record<string, unknown>)
      : {};
  }

  private turnAbility(
    state: GameState,
    random: RandomSource,
    decide: (trigger: AbilityTrigger) => AbilityDecision | undefined,
  ) {
    return {
      engine: this.abilityEngine,
      track: this.currentTrack(state),
      random,
      decide,
      suspendOnDecision: true,
    };
  }

  private currentTrack(state: GameState): TrackDefinition {
    const trackId = state.currentRace?.trackId;
    if (!trackId) throw new Error("No track assigned to current race.");
    const track = TRACKS[trackId];
    if (!track) throw new Error(`Track not found: ${trackId}`);
    return track;
  }

  private withRandom(state: GameState, random: RandomSource): GameState {
    return {
      ...state,
      random: {
        ...state.random,
        state: random.serialize(),
      },
    };
  }

  private joinGame(
    state: GameState,
    playerId: string,
    payload: Record<string, unknown>,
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
      isReady: true,
    };

    return {
      ...state,
      players: [...state.players, player],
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
        p.id === playerId ? { ...p, isReady: true } : p,
      ),
    };

    // If all players are ready, transition to LOBBY_READY
    if (updated.players.every((p) => p.isReady)) {
      return transitionPhase(updated, "LOBBY_READY");
    }
    return updated;
  }

  private startDraft(
    state: GameState,
    requestingPlayerId: string,
    payload: Record<string, unknown>,
  ): GameState {
    if (state.phase !== "LOBBY_READY") {
      throw new Error("Draft can only start when all players are ready.");
    }
    const startingPlayerId = String(
      payload.startingPlayerId ?? state.players[0]!.id,
    );
    const host = state.players.find((p) => p.isHost);
    if (!host || requestingPlayerId !== host.id) {
      throw new Error("Only the host can start the draft.");
    }
    const seed = String(payload.seed ?? "draft-seed");

    const random = new SeededRandomSource(seed);
    // Determine the racer pool from the expansion set stored in game settings
    const expansionSet = state.settings.expansionSet ?? "original";
    let racerPool: string[] = [];
    switch (expansionSet) {
      case "original":
        racerPool = RACER_IDS.filter(
          (id) =>
            !SECOND_WIND_RACER_IDS.includes(
              id as (typeof SECOND_WIND_RACER_IDS)[number],
            ),
        );
        break;
      case "second_wind":
        racerPool = [...SECOND_WIND_RACER_IDS];
        break;
      case "combined":
        racerPool = [...RACER_IDS, ...SECOND_WIND_RACER_IDS];
        break;
    }
    if (state.settings.customRacersEnabled === true) {
      racerPool = [
        ...racerPool,
        ...CUSTOM_IMPLEMENTED_RACER_IDS,
        ...getAltDraftRacerIds(),
      ];
    }

    return startDraft(
      state,
      random,
      startingPlayerId,
      Array.from(new Set(racerPool)),
    );
  }

  private draftPick(
    state: GameState,
    playerId: string,
    payload: Record<string, unknown>,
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
    payload: Record<string, unknown>,
    decide: (trigger: AbilityTrigger) => AbilityDecision | undefined,
  ): GameState {
    const racerId = String(payload.racerId);
    const random = SeededRandomSource.fromSerialized(state.random.state);
    const nextState = selectRacerForRace(state, playerId, racerId, {
      engine: this.abilityEngine,
      track: this.currentTrack(state),
      random,
      decide,
      suspendOnDecision: true,
    });
    return this.withRandom(nextState, random);
  }

  private rollDie(
    state: GameState,
    playerId: string,
    decide: (trigger: AbilityTrigger) => AbilityDecision | undefined,
    payload: Record<string, unknown>,
  ): GameState {
    const random = SeededRandomSource.fromSerialized(state.random.state);
    const ability = this.turnAbility(state, random, decide);
    const racerInstanceId =
      typeof payload.racerInstanceId === "string"
        ? payload.racerInstanceId
        : undefined;
    const result = rollMainMove(state, random, racerInstanceId, ability);
    return this.withRandom(result.state, random);
  }

  private moveRacer(
    state: GameState,
    playerId: string,
    decide: (trigger: AbilityTrigger) => AbilityDecision | undefined,
  ): GameState {
    const random = SeededRandomSource.fromSerialized(state.random.state);
    const ability = this.turnAbility(state, random, decide);
    const result = moveActiveRacer(
      state,
      this.currentTrack(state),
      undefined,
      ability,
    );
    return this.withRandom(result.state, random);
  }

  private endTurn(state: GameState): GameState {
    return endTurn(state);
  }

  private nextRace(state: GameState): GameState {
    const random = SeededRandomSource.fromSerialized(state.random.state);
    const result = advanceToNextRace(state, random);
    return this.withRandom(result, random);
  }

  private finalize(state: GameState): GameState {
    const { state: finalized, winnerIds } = finalizeTournament(state);
    return {
      ...finalized,
      tournament: {
        ...finalized.tournament,
        winnerIds,
      },
    };
  }
}

export const gameService = new GameService();
