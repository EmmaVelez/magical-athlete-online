import { describe, expect, it } from "vitest";
import { canTransition, transitionPhase } from "@magical-athlete/game-engine";
import { makeTestGame } from "../helpers/game-state";

describe("game phase transitions", () => {
  it("allows the standard lifecycle", () => {
    expect(canTransition("WAITING_FOR_PLAYERS", "LOBBY_READY")).toBe(true);
    expect(canTransition("LOBBY_READY", "DRAFTING")).toBe(true);
    expect(canTransition("DRAFTING", "RACE_PREPARATION")).toBe(true);
    expect(canTransition("RACE_PREPARATION", "RACING")).toBe(true);
    expect(canTransition("RACING", "RACE_COMPLETE")).toBe(true);
    expect(canTransition("RACE_COMPLETE", "NEXT_RACE")).toBe(true);
    expect(canTransition("NEXT_RACE", "RACE_PREPARATION")).toBe(true);
    expect(canTransition("RACE_COMPLETE", "FINAL_SCORING")).toBe(true);
    expect(canTransition("FINAL_SCORING", "GAME_COMPLETE")).toBe(true);
  });

  it("rejects invalid transitions", () => {
    const state = makeTestGame();
    expect(() => transitionPhase(state, "RACING")).toThrow(
      /Invalid game-state transition/
    );
    expect(canTransition("GAME_COMPLETE", "RACING")).toBe(false);
  });
});
