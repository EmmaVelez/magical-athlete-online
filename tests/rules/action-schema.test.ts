import { describe, expect, it } from "vitest";
import { gameActionSchema, joinGameSchema } from "@magical-athlete/shared";

describe("action schemas", () => {
  it("accepts a versioned action request", () => {
    const action = gameActionSchema.parse({
      gameId: "7dc52354-9f10-4c70-a78b-42fa76b57a3d",
      actionId: "65df4bb6-97c1-4c99-a20e-39c287972f96",
      expectedVersion: 4,
      type: "game:turn:roll",
      payload: {}
    });
    expect(action.expectedVersion).toBe(4);
  });

  it("rejects negative versions and malformed IDs", () => {
    expect(() =>
      gameActionSchema.parse({
        gameId: "not-a-uuid",
        actionId: "also-not-a-uuid",
        expectedVersion: -1,
        type: "game:turn:roll"
      })
    ).toThrow();
  });

  it("normalizes room codes", () => {
    const result = joinGameSchema.parse({ roomCode: "ab12cd", displayName: "Alice" });
    expect(result.roomCode).toBe("AB12CD");
  });
});
