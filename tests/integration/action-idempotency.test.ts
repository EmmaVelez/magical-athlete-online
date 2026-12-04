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
    isReady: boolean;
  }>;
};

const TRACK_SEQUENCE = ["mild_mile", "wild_wilds", "mild_mile", "wild_wilds"];

async function createGame(instance: FastifyInstance, seed: string): Promise<View> {
  const response = await instance.inject({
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
      seed,
      expansionSet: "original"
    }
  });
  expect(response.statusCode).toBe(200);
  return response.json() as View;
}

function action(
  instance: FastifyInstance,
  gameId: string,
  body: {
    type: string;
    playerId: string;
    payload?: Record<string, unknown>;
    expectedVersion?: number;
    actionId?: string;
  }
) {
  return instance.inject({
    method: "POST",
    url: `/api/games/${gameId}/actions`,
    payload: { payload: {}, ...body }
  });
}

async function view(instance: FastifyInstance, gameId: string): Promise<View> {
  const response = await instance.inject({
    method: "GET",
    url: `/api/games/${gameId}`
  });
  expect(response.statusCode).toBe(200);
  return response.json() as View;
}

describe("action idempotency", () => {
  it("returns the original result for a retried action ID", async () => {
    app = await buildApp({
      NODE_ENV: "test",
      HOST: "127.0.0.1",
      PORT: 3001,
      WEB_ORIGIN: "http://localhost:5173"
    });
    const instance = app;
    const created = await createGame(instance, "idempotent");
    const gameId = created.gameId;
    const actionId = "retry-ready-up";

    const first = await action(instance, gameId, {
      type: "GAME:READY_UP",
      playerId: "player-1",
      expectedVersion: 1,
      actionId
    });
    expect(first.statusCode).toBe(200);
    expect((first.json() as View).version).toBe(2);

    const retry = await action(instance, gameId, {
      type: "GAME:READY_UP",
      playerId: "player-1",
      expectedVersion: 1,
      actionId
    });
    expect(retry.statusCode).toBe(200);
    expect((retry.json() as View).version).toBe(2);

    // The game did not advance a second time.
    const current = await view(instance, gameId);
    expect(current.version).toBe(2);
    expect(current.players[0]!.isReady).toBe(true);

    // A later action advances the game normally.
    const next = await action(instance, gameId, {
      type: "GAME:READY_UP",
      playerId: "player-2",
      expectedVersion: 2,
      actionId: "ready-up-two"
    });
    expect(next.statusCode).toBe(200);
    expect((next.json() as View).version).toBe(3);

    // Replaying the original action still returns its original outcome.
    const replay = await action(instance, gameId, {
      type: "GAME:READY_UP",
      playerId: "player-1",
      expectedVersion: 1,
      actionId
    });
    expect(replay.statusCode).toBe(200);
    expect((replay.json() as View).version).toBe(2);
    expect((await view(instance, gameId)).version).toBe(3);
  });

  it("rejects reusing an action ID for a different action", async () => {
    app = await buildApp({
      NODE_ENV: "test",
      HOST: "127.0.0.1",
      PORT: 3001,
      WEB_ORIGIN: "http://localhost:5173"
    });
    const instance = app;
    const created = await createGame(instance, "idempotent-conflict");
    const gameId = created.gameId;

    const first = await action(instance, gameId, {
      type: "GAME:READY_UP",
      playerId: "player-1",
      expectedVersion: 1,
      actionId: "shared-id"
    });
    expect(first.statusCode).toBe(200);

    const conflict = await action(instance, gameId, {
      type: "GAME:READY_UP",
      playerId: "player-1",
      payload: { different: true },
      expectedVersion: 2,
      actionId: "shared-id"
    });
    expect(conflict.statusCode).toBe(400);
    expect(conflict.json()).toMatchObject({
      error: "That action ID was already used for a different action."
    });
  });

  it("keeps action IDs scoped to their game", async () => {
    app = await buildApp({
      NODE_ENV: "test",
      HOST: "127.0.0.1",
      PORT: 3001,
      WEB_ORIGIN: "http://localhost:5173"
    });
    const instance = app;
    const firstGame = await createGame(instance, "scoped-a");
    const secondGame = await createGame(instance, "scoped-b");
    const actionId = "same-id-different-games";

    const first = await action(instance, firstGame.gameId, {
      type: "GAME:READY_UP",
      playerId: "player-1",
      expectedVersion: 1,
      actionId
    });
    const second = await action(instance, secondGame.gameId, {
      type: "GAME:READY_UP",
      playerId: "player-1",
      expectedVersion: 1,
      actionId
    });

    expect(first.statusCode).toBe(200);
    expect(second.statusCode).toBe(200);
    expect((first.json() as View).version).toBe(2);
    expect((second.json() as View).version).toBe(2);
  });

  it("keeps concurrent games isolated", async () => {
    app = await buildApp({
      NODE_ENV: "test",
      HOST: "127.0.0.1",
      PORT: 3001,
      WEB_ORIGIN: "http://localhost:5173"
    });
    const instance = app;
    const firstGame = await createGame(instance, "isolated-a");
    const secondGame = await createGame(instance, "isolated-b");

    await action(instance, firstGame.gameId, {
      type: "GAME:READY_UP",
      playerId: "player-1",
      expectedVersion: 1,
      actionId: "a-ready-1"
    });
    await action(instance, firstGame.gameId, {
      type: "GAME:READY_UP",
      playerId: "player-2",
      expectedVersion: 2,
      actionId: "a-ready-2"
    });

    const untouched = await view(instance, secondGame.gameId);
    const advanced = await view(instance, firstGame.gameId);

    expect(untouched.version).toBe(1);
    expect(untouched.players.every((player) => !player.isReady)).toBe(true);
    expect(advanced.version).toBe(3);
    expect(advanced.players.slice(0, 2).every((player) => player.isReady)).toBe(true);
    expect(advanced.players[2]!.isReady).toBe(false);
  });
});