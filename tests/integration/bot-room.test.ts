import { afterEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../../apps/server/src/app";
import { gameRuntime } from "../../apps/server/src/services/game-runtime";

let app: FastifyInstance | undefined;

afterEach(async () => {
  await app?.close();
  app = undefined;
});

type View = {
  gameId: string;
  version: number;
  phase: string;
  players: Array<{
    id: string;
    name: string;
    type: "HUMAN" | "BOT";
    isHost: boolean;
    isReady: boolean;
    score: number;
    racers: string[];
  }>;
  currentTurnPlayerId: string | null;
  pendingActions: Array<{
    playerId: string;
    parameters: Record<string, unknown>;
    prompt: string;
  }>;
  currentRace: { raceNumber: number; trackId: string } | null;
  draft: {
    draftOrder: string[];
    currentPickIndex: number;
    revealedRacerIds: string[];
  } | null;
  tournament: {
    raceResults: unknown[];
    winnerIds?: string[];
  };
  settings: { allowBots: boolean };
};

type LegalAction = {
  type: string;
  parameters: Record<string, unknown>;
  playerId: string;
};

const TRACK_SEQUENCE = ["mild_mile", "wild_wilds", "mild_mile", "wild_wilds"];

async function getView(instance: FastifyInstance, gameId: string): Promise<View> {
  const response = await instance.inject({
    method: "GET",
    url: `/api/games/${gameId}`
  });
  expect(response.statusCode).toBe(200);
  return response.json() as View;
}

async function legalActions(
  instance: FastifyInstance,
  gameId: string,
  playerId: string
): Promise<LegalAction[]> {
  const response = await instance.inject({
    method: "GET",
    url: `/api/games/${gameId}/legal-actions?playerId=${playerId}`
  });
  expect(response.statusCode).toBe(200);
  return (response.json() as { actions: LegalAction[] }).actions;
}

async function act(
  instance: FastifyInstance,
  gameId: string,
  type: string,
  playerId: string,
  payload: Record<string, unknown>,
  expectedVersion: number
): Promise<View> {
  const response = await instance.inject({
    method: "POST",
    url: `/api/games/${gameId}/actions`,
    payload: { type, playerId, payload, expectedVersion }
  });
  if (response.statusCode !== 200) {
    throw new Error(`${type} failed: ${response.body}`);
  }
  return response.json() as View;
}

async function buildTestApp(): Promise<FastifyInstance> {
  return buildApp({
    NODE_ENV: "test",
    HOST: "127.0.0.1",
    PORT: 3001,
    WEB_ORIGIN: "http://localhost:5173"
  });
}

async function createMixedGame(instance: FastifyInstance): Promise<View> {
  const created = await instance.inject({
    method: "POST",
    url: "/api/games",
    payload: {
      players: [
        { id: "player-1", name: "One", type: "HUMAN" },
        {
          id: "player-2",
          name: "Bot Two",
          type: "BOT",
          botDifficulty: "NORMAL"
        },
        {
          id: "player-3",
          name: "Bot Three",
          type: "BOT",
          botDifficulty: "NORMAL"
        }
      ],
      mode: "STANDARD",
      trackSequence: TRACK_SEQUENCE,
      scoringTable: [5, 3, 2, 1],
      seed: "bot-room",
      expansionSet: "original"
    }
  });
  expect(created.statusCode).toBe(200);
  return created.json() as View;
}

describe("live bot seats", () => {
  it("creates bot players that are ready immediately", async () => {
    app = await buildTestApp();
    const view = await createMixedGame(app);

    expect(view.phase).toBe("WAITING_FOR_PLAYERS");
    expect(view.settings.allowBots).toBe(true);
    expect(view.players).toHaveLength(3);
    expect(view.players[1]).toMatchObject({
      id: "player-2",
      type: "BOT",
      isReady: true
    });
    expect(view.players[2]).toMatchObject({
      id: "player-3",
      type: "BOT",
      isReady: true
    });
  });

  it("drives bots through a complete tournament alongside one human", async () => {
    app = await buildTestApp();
    const instance = app;
    let view = await createMixedGame(instance);
    const gameId = view.gameId;
    const human = view.players[0]!;

    view = await act(
      instance,
      gameId,
      "GAME:READY_UP",
      human.id,
      {},
      view.version
    );
    expect(view.phase).toBe("LOBBY_READY");

    for (let step = 0; step < 5000 && view.phase !== "GAME_COMPLETE"; step++) {
      if (view.pendingActions.length > 0) {
        const pending = view.pendingActions[0]!;
        // Bots resolve their own decisions before the response is returned.
        expect(pending.playerId).toBe(human.id);
        const triggerId = String(pending.parameters.triggerId ?? "");
        const isChoice = pending.parameters.kind === "ABILITY_CHOICE";
        const options = Array.isArray(pending.parameters.options)
          ? pending.parameters.options.map(String)
          : [];
        const payload = isChoice
          ? options.length > 0
            ? { triggerId, choice: options[0] }
            : { triggerId }
          : { triggerId, activate: false };
        view = await act(
          instance,
          gameId,
          "GAME:ABILITY_DECISION",
          pending.playerId,
          payload,
          view.version
        );
        continue;
      }

      switch (view.phase) {
        case "LOBBY_READY":
          view = await act(
            instance,
            gameId,
            "GAME:START_DRAFT",
            human.id,
            { seed: "bot-room" },
            view.version
          );
          break;
        case "DRAFTING": {
          const draft = view.draft!;
          const pickerId = draft.draftOrder[draft.currentPickIndex]!;
          expect(pickerId).toBe(human.id);
          const actions = await legalActions(instance, gameId, pickerId);
          const pick = actions.find(
            (action) => action.type === "GAME:DRAFT_PICK"
          );
          if (!pick) throw new Error("No draft pick available.");
          view = await act(
            instance,
            gameId,
            "GAME:DRAFT_PICK",
            pickerId,
            { racerId: String(pick.parameters.racerId) },
            view.version
          );
          break;
        }
        case "RACE_PREPARATION": {
          const actions = await legalActions(instance, gameId, human.id);
          const choose = actions.find(
            (action) => action.type === "GAME:SELECT_RACER"
          );
          if (!choose) throw new Error("No racer selection available.");
          view = await act(
            instance,
            gameId,
            "GAME:SELECT_RACER",
            human.id,
            { racerId: String(choose.parameters.racerId) },
            view.version
          );
          break;
        }
        case "RACING": {
          const playerId = view.currentTurnPlayerId;
          if (!playerId) throw new Error("No current turn player.");
          expect(playerId).toBe(human.id);
          const actions = await legalActions(instance, gameId, playerId);
          const turn = actions.find((action) =>
            ["GAME:ROLL_DIE", "GAME:MOVE_RACER", "GAME:END_TURN"].includes(
              action.type
            )
          );
          if (!turn) throw new Error("No turn action available.");
          view = await act(
            instance,
            gameId,
            turn.type,
            playerId,
            turn.type === "GAME:ROLL_DIE" &&
              typeof turn.parameters.racerInstanceId === "string"
              ? { racerInstanceId: turn.parameters.racerInstanceId }
              : {},
            view.version
          );
          break;
        }
        case "RACE_COMPLETE":
          view = await act(
            instance,
            gameId,
            "GAME:COMPLETE_RACE",
            human.id,
            {},
            view.version
          );
          break;
        case "NEXT_RACE":
          view = await act(
            instance,
            gameId,
            "GAME:NEXT_RACE",
            human.id,
            {},
            view.version
          );
          break;
        case "FINAL_SCORING":
          view = await act(
            instance,
            gameId,
            "GAME:FINALIZE",
            human.id,
            {},
            view.version
          );
          break;
        case "WAITING_FOR_PLAYERS":
          view = await act(
            instance,
            gameId,
            "GAME:READY_UP",
            human.id,
            {},
            view.version
          );
          break;
        default:
          throw new Error(`Unexpected phase: ${view.phase}`);
      }
    }

    expect(gameRuntime.getLastError(gameId)).toBeUndefined();
    expect(view.phase).toBe("GAME_COMPLETE");
    expect(view.tournament.raceResults).toHaveLength(4);

    const bots = view.players.filter((player) => player.type === "BOT");
    expect(bots).toHaveLength(2);
    for (const bot of bots) {
      expect(bot.racers.length).toBeGreaterThan(0);
    }
    expect(bots.some((bot) => bot.score > 0)).toBe(true);
  }, 60_000);

  it("drives an all-bot game from creation to completion", async () => {
    app = await buildTestApp();
    const created = await app.inject({
      method: "POST",
      url: "/api/games",
      payload: {
        players: [
          { id: "bot-1", name: "Bot One", type: "BOT", botDifficulty: "NORMAL" },
          { id: "bot-2", name: "Bot Two", type: "BOT", botDifficulty: "NORMAL" },
          { id: "bot-3", name: "Bot Three", type: "BOT", botDifficulty: "NORMAL" }
        ],
        mode: "STANDARD",
        trackSequence: TRACK_SEQUENCE,
        scoringTable: [5, 3, 2, 1],
        seed: "all-bot-room",
        expansionSet: "original"
      }
    });
    expect(created.statusCode).toBe(200);
    const view = created.json() as View;
    expect(gameRuntime.getLastError(view.gameId)).toBeUndefined();
    expect(view.phase).toBe("GAME_COMPLETE");
    expect(view.tournament.raceResults).toHaveLength(4);
    expect(view.tournament.winnerIds?.length).toBeGreaterThan(0);
  }, 30_000);

  it("lets the host add a bot but rejects non-host requests", async () => {
    app = await buildTestApp();
    const instance = app;
    const created = await instance.inject({
      method: "POST",
      url: "/api/games",
      payload: {
        players: [
          { id: "player-1", name: "One" },
          { id: "player-2", name: "Two" },
          { id: "player-3", name: "Three" }
        ],
        mode: "STANDARD",
        trackSequence: TRACK_SEQUENCE,
        scoringTable: [5, 3, 2, 1],
        seed: "add-bot",
        expansionSet: "original"
      }
    });
    expect(created.statusCode).toBe(200);
    const gameId = (created.json() as View).gameId;

    const rejected = await instance.inject({
      method: "POST",
      url: `/api/games/${gameId}/bots`,
      payload: { requesterId: "player-2", name: "Cheater Bot" }
    });
    expect(rejected.statusCode).toBe(400);
    expect(rejected.json()).toMatchObject({
      error: "Only the host can add bots."
    });

    const added = await instance.inject({
      method: "POST",
      url: `/api/games/${gameId}/bots`,
      payload: {
        requesterId: "player-1",
        name: "Botty",
        difficulty: "NORMAL"
      }
    });
    expect(added.statusCode).toBe(200);
    const view = added.json() as View;
    expect(view.players).toHaveLength(4);
    expect(view.players[3]).toMatchObject({
      name: "Botty",
      type: "BOT",
      isReady: true
    });
    expect(view.settings.allowBots).toBe(true);
    expect(view.phase).toBe("WAITING_FOR_PLAYERS");
  });
});