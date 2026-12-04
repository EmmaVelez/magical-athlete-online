import {
  EasyBot,
  NormalBot,
  botActionPayload,
  chooseBotAction,
  decideBotPending,
  type BotPlayer
} from "@magical-athlete/bot-engine";
import {
  SeededRandomSource,
  type RandomSource
} from "@magical-athlete/game-engine";
import type {
  BotDifficulty,
  GameState,
  PlayerState
} from "@magical-athlete/shared";
import { gameService, type GameActionContext, type GameService } from "./game-service";

/** Safety valve for a single bot turn chain. A normal game finishes far below this. */
const MAX_BOT_STEPS = 10_000;

export interface AddBotInput {
  id: string;
  name: string;
  difficulty: BotDifficulty;
}

/**
 * Drives bot seats through the same authoritative action pipeline as humans.
 * Public entry points are serialized per game so a human action cannot interleave
 * with a bot chain.
 */
export class GameRuntime {
  private readonly bots = new Map<string, Map<string, BotPlayer>>();
  private readonly chains = new Map<string, Promise<unknown>>();
  private readonly errors = new Map<string, string>();

  constructor(private readonly service: GameService = gameService) {}

  createGame(input: Parameters<GameService["createGame"]>[0]): Promise<GameState> {
    return this.withLock(input.id, async () => {
      this.bots.delete(input.id);
      this.errors.delete(input.id);
      const state = this.service.createGame(input);
      for (const player of state.players) {
        if (player.type === "BOT") {
          this.registerBot(state.id, player);
        }
      }
      return (await this.driveBots(state.id)) ?? state;
    });
  }

  applyAction(context: Parameters<GameService["applyAction"]>[0]): Promise<{ state: GameState }> {
    return this.withLock(context.gameId, async () => {
      const result = this.service.applyAction(context);
      const driven = await this.driveBots(context.gameId);
      return { state: driven ?? result.state };
    });
  }

  addBot(
    gameId: string,
    requestingPlayerId: string,
    input: AddBotInput
  ): Promise<GameState> {
    return this.withLock(gameId, async () => {
      const state = this.service.addBot(gameId, requestingPlayerId, input);
      const player = state.players.find((candidate) => candidate.id === input.id);
      if (player) {
        this.registerBot(gameId, player);
      }
      return (await this.driveBots(gameId)) ?? state;
    });
  }

  /** Last bot-driver failure for a game, if any. Useful for tests and diagnostics. */
  getLastError(gameId: string): string | undefined {
    return this.errors.get(gameId);
  }

  private async driveBots(gameId: string): Promise<GameState | undefined> {
    let state = this.service.getGame(gameId);
    if (!state) return undefined;

    let decisionsInAction = 0;
    let didAct = false;

    try {
      for (let step = 0; step < MAX_BOT_STEPS; step++) {
        const pending: GameState["pendingActions"][number] | undefined =
          state.pendingActions[0];
        if (pending) {
          const bot = this.botFor(state, pending.playerId);
          if (!bot) return didAct ? state : undefined;
          decisionsInAction += 1;
          const payload = await decideBotPending(
            bot,
            state,
            pending,
            decisionsInAction
          );
          state = this.service.applyAction({
            type: "GAME:ABILITY_DECISION",
            playerId: pending.playerId,
            gameId,
            payload,
            expectedVersion: state.version
          }).state;
          didAct = true;
          continue;
        }

        const actor: PlayerState | undefined = state.players.find(
          (player) =>
            player.type === "BOT" &&
            this.service
              .getLegalActions(gameId, player.id)
              .some((action) => action.available)
        );
        if (!actor) return didAct ? state : undefined;

        const bot = this.botFor(state, actor.id);
        if (!bot) return didAct ? state : undefined;

        const legal = this.service
          .getLegalActions(gameId, actor.id)
          .filter((action) => action.available);
        const action = await chooseBotAction(bot, state, actor.id, legal);
        const payload = botActionPayload(action);
        decisionsInAction = 0;
        state = this.service.applyAction({
          type: action.type as GameActionContext["type"],
          playerId: actor.id,
          gameId,
          payload,
          expectedVersion: state.version
        }).state;
        didAct = true;
      }

      const message = `Bot runtime exceeded ${MAX_BOT_STEPS} steps for ${gameId}.`;
      this.errors.set(gameId, message);
      console.error(message);
      return state;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.errors.set(gameId, message);
      console.error(`Bot runtime failed for ${gameId}: ${message}`);
      return this.service.getGame(gameId) ?? state;
    }
  }

  private botFor(state: GameState, playerId: string): BotPlayer | undefined {
    const player = state.players.find((candidate) => candidate.id === playerId);
    if (!player || player.type !== "BOT") return undefined;
    return (
      this.bots.get(state.id)?.get(playerId) ?? this.registerBot(state.id, player)
    );
  }

  private registerBot(gameId: string, player: PlayerState): BotPlayer {
    let seats = this.bots.get(gameId);
    if (!seats) {
      seats = new Map();
      this.bots.set(gameId, seats);
    }

    const difficulty = player.botDifficulty ?? "NORMAL";
    const random: RandomSource = new SeededRandomSource(
      `${gameId}:bot:${player.id}`
    );
    const bot: BotPlayer =
      difficulty === "EASY"
        ? new EasyBot(player.id, random)
        : new NormalBot(player.id, random);
    seats.set(player.id, bot);
    return bot;
  }

  private withLock<T>(gameId: string, task: () => Promise<T>): Promise<T> {
    const previous = this.chains.get(gameId) ?? Promise.resolve();
    const next = previous.catch(() => undefined).then(task);
    this.chains.set(
      gameId,
      next.catch(() => undefined)
    );
    return next;
  }
}

export const gameRuntime = new GameRuntime();
