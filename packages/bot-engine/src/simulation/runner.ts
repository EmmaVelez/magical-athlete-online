import type {
  GameMode,
  GameState,
  LegalAction,
  TrackId
} from "@magical-athlete/shared";
import type { BotPlayer } from "../types";

/**
 * The slice of the authoritative server that the simulator needs. `GameService`
 * satisfies this interface structurally, so the bot package never imports the
 * server application itself.
 */
export interface SimulationService {
  createGame(input: SimulationGameInput): GameState;
  getGame(gameId: string): GameState | undefined;
  getLegalActions(gameId: string, playerId: string): LegalAction[];
  applyAction(context: SimulationActionContext): { state: GameState };
}

export interface SimulationGameInput {
  id: string;
  players: Array<{ id: string; name: string }>;
  mode: GameMode;
  trackSequence: TrackId[];
  scoringTable: number[];
  seed: string;
}

export interface SimulationActionContext {
  type: string;
  playerId: string;
  gameId: string;
  payload: Record<string, unknown>;
  expectedVersion?: number;
}

export interface SimulationOptions {
  service: SimulationService;
  game: SimulationGameInput;
  bots: Record<string, BotPlayer>;
  /** Safety valve; a completed game finishes far below this. */
  maxSteps?: number;
  /** Optional per-step hook used by debugging tools and verbose runs. */
  trace?: (trace: SimulationTrace) => void;
}

export interface SimulationTrace {
  step: number;
  phase: string;
  turnStage?: string;
  actor: string;
  actionType: string;
  abilityId?: string;
  optional?: boolean;
  parameters: Record<string, unknown>;
  question?: Record<string, unknown>;
}

export interface SimulationResult {
  gameId: string;
  mode: GameMode;
  seed: string;
  completed: boolean;
  phase: string;
  steps: number;
  winnerIds: string[];
  scores: Record<string, number>;
  raceResults: number;
  abilityDecisions: number;
  errors: string[];
}

const DEFAULT_MAX_STEPS = 100_000;

/**
 * A chain of optional activations beyond this count in one top-level action is
 * treated as a repeating loop and declined, matching a human's likely choice.
 */
const MAX_OPTIONAL_ACTIVATIONS_PER_ACTION = 12;

/**
 * Drives one complete game through the authoritative action pipeline using bot
 * decisions. Every action is chosen from the server's legal-action list, so a
 * simulated game exercises exactly the same rules as a human game.
 */
export async function runSimulation(
  options: SimulationOptions
): Promise<SimulationResult> {
  const { service, game, bots } = options;
  const maxSteps = options.maxSteps ?? DEFAULT_MAX_STEPS;
  const errors: string[] = [];
  let abilityDecisions = 0;
  let steps = 0;
  let decisionsInAction = 0;

  let state = service.createGame(game);

  try {
    while (
      state.phase !== "GAME_COMPLETE" &&
      state.phase !== "ABANDONED" &&
      steps < maxSteps
    ) {
      steps += 1;

      const pending = state.pendingActions[0];
      if (pending) {
        abilityDecisions += 1;
        decisionsInAction += 1;
        const bot = bots[pending.playerId];
        if (!bot) {
          errors.push(`No bot registered for ${pending.playerId}.`);
          break;
        }
        const payload = await decideBotPending(
          bot,
          state,
          pending,
          decisionsInAction
        );
        options.trace?.({
          step: steps,
          phase: state.phase,
          actor: pending.playerId,
          actionType: "GAME:ABILITY_DECISION",
          parameters: payload,
          optional: pending.optional,
          question: pending.parameters,
          ...(state.currentRace?.turnStage
            ? { turnStage: state.currentRace.turnStage }
            : {}),
          ...(pending.abilityId ? { abilityId: pending.abilityId } : {})
        });
        state = service.applyAction({
          type: "GAME:ABILITY_DECISION",
          playerId: pending.playerId,
          gameId: game.id,
          payload,
          expectedVersion: state.version
        }).state;
        continue;
      }

      const actor = actingPlayer(state, service, game.id);
      if (!actor) {
        errors.push(`No acting player in phase ${state.phase}.`);
        break;
      }

      const bot = bots[actor];
      if (!bot) {
        errors.push(`No bot registered for ${actor}.`);
        break;
      }

      const legal = service
        .getLegalActions(game.id, actor)
        .filter((action) => action.available);
      if (legal.length === 0) {
        errors.push(
          `No legal actions for ${actor} in phase ${state.phase}.`
        );
        break;
      }

      const action = await chooseBotAction(bot, state, actor, legal);
      const payload = botActionPayload(action);
      decisionsInAction = 0;
      options.trace?.({
        step: steps,
        phase: state.phase,
        actor,
        actionType: action.type,
        parameters: payload,
        ...(state.currentRace?.turnStage
          ? { turnStage: state.currentRace.turnStage }
          : {})
      });
      state = service.applyAction({
        type: action.type,
        playerId: actor,
        gameId: game.id,
        payload,
        expectedVersion: state.version
      }).state;
    }
  } catch (error) {
    errors.push(error instanceof Error ? error.message : String(error));
  }

  if (state.phase !== "GAME_COMPLETE" && errors.length === 0) {
    errors.push(
      steps >= maxSteps
        ? `Exceeded ${maxSteps} steps in phase ${state.phase}.`
        : `Game ended in phase ${state.phase}.`
    );
  }

  return {
    gameId: game.id,
    mode: game.mode,
    seed: game.seed,
    completed: state.phase === "GAME_COMPLETE" && errors.length === 0,
    phase: state.phase,
    steps,
    winnerIds: [...(state.tournament.winnerIds ?? [])],
    scores: Object.fromEntries(
      state.players.map((player) => [player.id, player.score])
    ),
    raceResults: state.tournament.raceResults.length,
    abilityDecisions,
    errors
  };
}

/**
 * Chooses one action from the server's legal-action list using the bot's
 * draft/racer preferences. Shared by the simulation runner and live bot seats.
 */
export async function chooseBotAction(
  bot: BotPlayer,
  state: GameState,
  playerId: string,
  legal: LegalAction[]
): Promise<LegalAction> {
  const draft = legal.filter((action) => action.type === "GAME:DRAFT_PICK");
  if (draft.length > 0) {
    const racerId = await bot.chooseDraftRacer({
      state,
      playerId,
      availableRacerIds: racerIdsOf(draft)
    });
    return pickByRacerId(draft, racerId);
  }

  const selection = legal.filter(
    (action) => action.type === "GAME:SELECT_RACER"
  );
  if (selection.length > 0) {
    const racerId = await bot.chooseRaceRacer({
      state,
      playerId,
      availableRacerIds: racerIdsOf(selection)
    });
    return pickByRacerId(selection, racerId);
  }

  return bot.chooseAction({ state, playerId, legalActions: legal });
}

/**
 * Builds the action payload for a pending ability decision. Shared by the
 * simulation runner and live bot seats so both follow the same policy.
 */
export async function decideBotPending(
  bot: BotPlayer,
  state: GameState,
  pending: GameState["pendingActions"][number],
  decisionsInAction: number
): Promise<Record<string, unknown>> {
  const parameters = pending.parameters;
  const triggerId = String(parameters.triggerId ?? "");
  if (!triggerId) {
    throw new Error("Pending ability decision is missing a trigger id.");
  }

  // Optional abilities can chain with each other (for example Suckerfish and
  // Scoocher). A human would decline once the chain is clearly repeating, so a
  // bot does the same after a bounded number of offers in one action.
  if (
    pending.optional &&
    parameters.kind !== "ABILITY_CHOICE" &&
    decisionsInAction > MAX_OPTIONAL_ACTIVATIONS_PER_ACTION
  ) {
    return { triggerId, activate: false };
  }

  if (parameters.kind === "ABILITY_CHOICE") {
    const options = Array.isArray(parameters.options)
      ? parameters.options.map((option) => String(option))
      : [];
    if (options.length === 0) {
      // The service auto-declines an empty choice prompt.
      return { triggerId };
    }
    const choice = await bot.chooseAbilityTarget({
      state,
      playerId: pending.playerId,
      abilityId: String(pending.abilityId ?? parameters.abilityId ?? ""),
      legalTargetIds: options
    });
    return choice === null ? { triggerId } : { triggerId, choice };
  }

  // Optional and mandatory activations are both answered by accepting; the
  // simulator's goal is full rules coverage, so it always exercises the ability.
  return { triggerId, activate: true };
}

function actingPlayer(
  state: GameState,
  service: SimulationService,
  gameId: string
): string | undefined {
  switch (state.phase) {
    case "WAITING_FOR_PLAYERS":
      return (
        state.players.find((player) => !player.isReady)?.id ??
        state.players[0]?.id
      );
    case "LOBBY_READY":
    case "RACE_COMPLETE":
    case "NEXT_RACE":
    case "FINAL_SCORING":
      return state.players.find((player) => player.isHost)?.id;
    case "DRAFTING": {
      const draft = state.draft;
      if (!draft || draft.complete) return undefined;
      return draft.draftOrder[draft.currentPickIndex];
    }
    case "RACE_PREPARATION":
      return state.players.find((player) =>
        service
          .getLegalActions(gameId, player.id)
          .some((action) => action.type === "GAME:SELECT_RACER" && action.available)
      )?.id;
    case "RACING":
      return state.currentTurnPlayerId ?? undefined;
    default:
      return undefined;
  }
}

function racerIdsOf(actions: LegalAction[]): string[] {
  return actions
    .map((action) => action.parameters.racerId)
    .filter((racerId): racerId is string => typeof racerId === "string");
}

function pickByRacerId(actions: LegalAction[], racerId: string): LegalAction {
  return (
    actions.find((action) => action.parameters.racerId === racerId) ??
    actions[0]!
  );
}

/** Extracts the server payload for a legal action chosen by a bot. */
export function botActionPayload(
  action: LegalAction
): Record<string, unknown> {
  if (
    action.type === "GAME:DRAFT_PICK" ||
    action.type === "GAME:SELECT_RACER"
  ) {
    return { racerId: String(action.parameters.racerId) };
  }
  if (
    action.type === "GAME:ROLL_DIE" &&
    typeof action.parameters.racerInstanceId === "string"
  ) {
    return { racerInstanceId: action.parameters.racerInstanceId };
  }
  return {};
}