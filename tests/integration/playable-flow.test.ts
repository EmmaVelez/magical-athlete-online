import { afterEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../../apps/server/src/app";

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
    isHost: boolean;
    isReady: boolean;
    score: number;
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
    currentRaceNumber: number;
    raceResults: unknown[];
    winnerIds?: string[];
  };
};

type LegalAction = {
  type: string;
  parameters: Record<string, unknown>;
  playerId: string;
};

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

describe("playable server flow", () => {
  it("runs a complete standard tournament through the HTTP API", async () => {
    app = await buildApp({
      NODE_ENV: "test",
      HOST: "127.0.0.1",
      PORT: 3001,
      WEB_ORIGIN: "http://localhost:5173"
    });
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
        trackSequence: ["mild_mile", "wild_wilds", "mild_mile", "wild_wilds"],
        scoringTable: [5, 3, 2, 1],
        seed: "playable-flow",
        expansionSet: "original"
      }
    });
    expect(created.statusCode).toBe(200);
    let view = created.json() as View;
    const gameId = view.gameId;
    expect(view.phase).toBe("WAITING_FOR_PLAYERS");
    expect(view.draft).toBeNull();

    const host = view.players.find((player) => player.isHost)!;
    expect(host.id).toBe("player-1");

    let steps = 0;
    for (; steps < 5000 && view.phase !== "GAME_COMPLETE"; steps++) {
      if (view.pendingActions.length > 0) {
        const pending = view.pendingActions[0]!;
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
        case "WAITING_FOR_PLAYERS": {
          const waiting =
            view.players.find((player) => !player.isReady) ?? view.players[0]!;
          view = await act(
            instance,
            gameId,
            "GAME:READY_UP",
            waiting.id,
            {},
            view.version
          );
          break;
        }
        case "LOBBY_READY": {
          view = await act(
            instance,
            gameId,
            "GAME:START_DRAFT",
            host.id,
            { seed: "playable-flow" },
            view.version
          );
          break;
        }
        case "DRAFTING": {
          const draft = view.draft!;
          const pickerId = draft.draftOrder[draft.currentPickIndex]!;
          const actions = await legalActions(instance, gameId, pickerId);
          const pick = actions.find((action) => action.type === "GAME:DRAFT_PICK");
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
          let selected = false;
          for (const player of view.players) {
            const actions = await legalActions(instance, gameId, player.id);
            const choose = actions.find(
              (action) => action.type === "GAME:SELECT_RACER"
            );
            if (!choose) continue;
            view = await act(
              instance,
              gameId,
              "GAME:SELECT_RACER",
              player.id,
              { racerId: String(choose.parameters.racerId) },
              view.version
            );
            selected = true;
            break;
          }
          if (!selected) throw new Error("No racer selection available.");
          break;
        }
        case "RACING": {
          const playerId = view.currentTurnPlayerId;
          if (!playerId) throw new Error("No current turn player.");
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
            {},
            view.version
          );
          break;
        }
        case "RACE_COMPLETE": {
          view = await act(
            instance,
            gameId,
            "GAME:COMPLETE_RACE",
            host.id,
            {},
            view.version
          );
          break;
        }
        case "NEXT_RACE": {
          view = await act(
            instance,
            gameId,
            "GAME:NEXT_RACE",
            host.id,
            {},
            view.version
          );
          break;
        }
        case "FINAL_SCORING": {
          view = await act(
            instance,
            gameId,
            "GAME:FINALIZE",
            host.id,
            {},
            view.version
          );
          break;
        }
        default:
          throw new Error(`Unexpected phase: ${view.phase}`);
      }
    }

    expect(steps).toBeLessThan(5000);
    expect(view.phase).toBe("GAME_COMPLETE");
    expect(view.tournament.raceResults).toHaveLength(4);
    expect(view.tournament.winnerIds?.length).toBeGreaterThan(0);
    expect(view.players.some((player) => player.score > 0)).toBe(true);
  });

  it("runs the Second Wind tracks with the twist deck through the HTTP API", async () => {
    app = await buildApp({
      NODE_ENV: "test",
      HOST: "127.0.0.1",
      PORT: 3001,
      WEB_ORIGIN: "http://localhost:5173"
    });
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
        trackSequence: ["whirly_world", "twisty_twirl"],
        scoringTable: [5, 3, 2, 1],
        seed: "second-wind-flow",
        expansionSet: "combined"
      }
    });
    expect(created.statusCode).toBe(200);
    let view = created.json() as View;
    const gameId = view.gameId;
    const host = view.players.find((player) => player.isHost)!;

    let steps = 0;
    for (; steps < 5000 && view.phase !== "GAME_COMPLETE"; steps++) {
      if (view.pendingActions.length > 0) {
        const pending = view.pendingActions[0]!;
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
        case "WAITING_FOR_PLAYERS": {
          const waiting =
            view.players.find((player) => !player.isReady) ?? view.players[0]!;
          view = await act(
            instance,
            gameId,
            "GAME:READY_UP",
            waiting.id,
            {},
            view.version
          );
          break;
        }
        case "LOBBY_READY": {
          view = await act(
            instance,
            gameId,
            "GAME:START_DRAFT",
            host.id,
            { seed: "second-wind-flow" },
            view.version
          );
          break;
        }
        case "DRAFTING": {
          const draft = view.draft!;
          const pickerId = draft.draftOrder[draft.currentPickIndex]!;
          const actions = await legalActions(instance, gameId, pickerId);
          const pick = actions.find((action) => action.type === "GAME:DRAFT_PICK");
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
          let selected = false;
          for (const player of view.players) {
            const actions = await legalActions(instance, gameId, player.id);
            const choose = actions.find(
              (action) => action.type === "GAME:SELECT_RACER"
            );
            if (!choose) continue;
            view = await act(
              instance,
              gameId,
              "GAME:SELECT_RACER",
              player.id,
              { racerId: String(choose.parameters.racerId) },
              view.version
            );
            selected = true;
            break;
          }
          if (!selected) throw new Error("No racer selection available.");
          break;
        }
        case "RACING": {
          const playerId = view.currentTurnPlayerId;
          if (!playerId) throw new Error("No current turn player.");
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
            {},
            view.version
          );
          break;
        }
        case "RACE_COMPLETE": {
          view = await act(
            instance,
            gameId,
            "GAME:COMPLETE_RACE",
            host.id,
            {},
            view.version
          );
          break;
        }
        case "NEXT_RACE": {
          view = await act(
            instance,
            gameId,
            "GAME:NEXT_RACE",
            host.id,
            {},
            view.version
          );
          break;
        }
        case "FINAL_SCORING": {
          view = await act(
            instance,
            gameId,
            "GAME:FINALIZE",
            host.id,
            {},
            view.version
          );
          break;
        }
        default:
          throw new Error(`Unexpected phase: ${view.phase}`);
      }
    }

    expect(steps).toBeLessThan(5000);
    expect(view.phase).toBe("GAME_COMPLETE");
    expect(view.tournament.raceResults).toHaveLength(2);
    expect(view.tournament.winnerIds?.length).toBeGreaterThan(0);
  });
});