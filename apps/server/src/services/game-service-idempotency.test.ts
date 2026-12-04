import { describe, expect, it } from "vitest";
import type { GameState, RacerState } from "@magical-athlete/shared";
import {
  makeTestGame,
  prepareRace
} from "../../../../tests/helpers/game-state";
import { GameService } from "./game-service";

function racingGame(racersByPlayer: Record<string, string[]>): GameState {
  return prepareRace(
    makeTestGame({ racersByPlayer }),
    1,
    "player-a",
    racersByPlayer
  );
}

function withPosition(
  state: GameState,
  playerId: string,
  position: number
): GameState {
  return {
    ...state,
    currentRace: {
      ...state.currentRace!,
      racers: state.currentRace!.racers.map((racer) =>
        racer.ownerId === playerId ? { ...racer, position } : racer
      )
    }
  };
}

function racerFor(state: GameState, playerId: string): RacerState {
  const racer = state.currentRace?.racers.find(
    (candidate) => candidate.ownerId === playerId
  );
  if (!racer) throw new Error(`No racer for ${playerId}`);
  return racer;
}

describe("GameService action idempotency", () => {
  it("replays a suspended action without creating a second pending resolution", () => {
    const service = new GameService();
    const game = withPosition(
      racingGame({
        "player-a": ["hypnotist"],
        "player-b": ["nobody"],
        "player-c": ["nobody"]
      }),
      "player-b",
      5
    );
    service.loadGame(game);

    const rollContext = {
      type: "GAME:ROLL_DIE" as const,
      playerId: "player-a",
      gameId: game.id,
      payload: {},
      actionId: "roll-1"
    };

    const first = service.applyAction(rollContext);
    expect(first.state.pendingActions).toHaveLength(1);
    const triggerId = String(
      first.state.pendingActions[0]!.parameters.triggerId
    );

    const replay = service.applyAction(rollContext);
    expect(replay.state.version).toBe(first.state.version);
    expect(replay.state.pendingActions[0]!.parameters.triggerId).toBe(triggerId);
    expect(service.getGame(game.id)?.pendingActions).toHaveLength(1);

    const activationContext = {
      type: "GAME:ABILITY_DECISION" as const,
      playerId: "player-a",
      gameId: game.id,
      payload: { triggerId, activate: true },
      actionId: "decision-1"
    };
    const activation = service.applyAction(activationContext);
    expect(activation.state.pendingActions[0]!.parameters.kind).toBe(
      "ABILITY_CHOICE"
    );

    const activationReplay = service.applyAction(activationContext);
    expect(activationReplay.state.version).toBe(activation.state.version);
    expect(
      activationReplay.state.pendingActions[0]!.parameters.triggerId
    ).toBe(triggerId);
  });
});