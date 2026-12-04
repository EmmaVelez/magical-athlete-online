import { afterEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../../apps/server/src/app";

let app: FastifyInstance | undefined;

afterEach(async () => {
  await app?.close();
  app = undefined;
});

describe("foundation HTTP API", () => {
  it("reports health", async () => {
    app = await buildApp({
      NODE_ENV: "test",
      HOST: "127.0.0.1",
      PORT: 3001,
      WEB_ORIGIN: "http://localhost:5173"
    });
    const response = await app.inject({ method: "GET", url: "/api/health" });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ status: "ok" });
  });

  it("serves all 72 stable racer records (36 original + 36 Second Wind)", async () => {
    app = await buildApp({
      NODE_ENV: "test",
      HOST: "127.0.0.1",
      PORT: 3001,
      WEB_ORIGIN: "http://localhost:5173"
    });
    const response = await app.inject({ method: "GET", url: "/api/racers" });
    expect(response.statusCode).toBe(200);
    expect(response.json().racers).toHaveLength(72);
  });
});
