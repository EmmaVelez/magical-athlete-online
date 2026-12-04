import { describe, expect, it } from "vitest";
import {
  completeRace,
  createRace,
  finalizeTournament,
  getFarthestBehindPlayers,
  selectRacerForRace
} from "@magical-athlete/game-engine";
import type { GameState } from "@magical-athlete/shared";
import { makeRacer, makeTestGame } from "../helpers/game-state";

function raceReadyForScoring(): GameState {
  const initial = makeTestGame({
    racersByPlayer: {
      "player-a": ["a1"],
      "player-b": ["b1"],
      "player-c": ["c1"]
    }
  });
  let state = createRace({ ...initial, phase: "DRAFTING" }, 1, "player-a");
  state = selectRacerForRace(state, "player-a", "a1");
  state = selectRacerForRace(state, "player-b", "b1");
  state = selectRacerForRace(state, "player-c", "c1");
  const [a, b, c] = state.currentRace!.racers;
  return {
    ...state,
    phase: "RACE_COMPLETE",
    currentRace: {
      ...state.currentRace!,
      racers: [
        { ...a!, position: 10, finished: true, finishPosition: 1 },
        { ...b!, position: 10, finished: true, finishPosition: 2 },
        { ...c!, position: 4 }
      ],
      placements: [
        {
          racerInstanceId: a!.instanceId,
          playerId: "player-a",
          position: 1,
          pointsAwarded: 5
        },
        {
          racerInstanceId: b!.instanceId,
          playerId: "player-b",
          position: 2,
          pointsAwarded: 3
        }
      ]
    }
  };
}

describe("race and tournament progression", () => {
  it("awards race points once and advances to the next race", () => {
    const scored = completeRace(raceReadyForScoring());
    expect(scored.phase).toBe("NEXT_RACE");
    expect(scored.players.map((player) => player.score)).toEqual([5, 3, 0]);
    expect(scored.tournament.raceResults).toHaveLength(1);

    const repeated = completeRace(scored);
    expect(repeated.players.map((player) => player.score)).toEqual([5, 3, 0]);
    expect(repeated.tournament.raceResults).toHaveLength(1);
  });

  it("uses the first eliminated racer as farthest behind", () => {
    const state = raceReadyForScoring();
    const race = {
      ...state.currentRace!,
      eliminationOrder: [state.currentRace!.racers[2]!.instanceId]
    };
    expect(getFarthestBehindPlayers(race)).toEqual(["player-c"]);
  });

  it("uses the lowest positioned racer when nobody was eliminated", () => {
    const state = raceReadyForScoring();
    const race = {
      ...state.currentRace!,
      racers: [
        makeRacer("a", 8, "player-a"),
        makeRacer("b", 2, "player-b"),
        makeRacer("c", 5, "player-c")
      ],
      eliminationOrder: []
    };
    expect(getFarthestBehindPlayers(race)).toEqual(["player-b"]);
  });

  it("allows a race to complete with fewer than two finishers", () => {
    const state = raceReadyForScoring();
    const oneFinisher: GameState = {
      ...state,
      currentRace: {
        ...state.currentRace!,
        placements: [state.currentRace!.placements[0]!]
      }
    };
    const scored = completeRace(oneFinisher);
    expect(scored.phase).toBe("NEXT_RACE");
    expect(scored.players.map((player) => player.score)).toEqual([5, 0, 0]);
  });

  it("keeps final ties as ties", () => {
    const state = raceReadyForScoring();
    const tied: GameState = {
      ...state,
      phase: "FINAL_SCORING",
      players: state.players.map((player, index) => ({
        ...player,
        score: index === 2 ? 3 : 7
      }))
    };
    const result = finalizeTournament(tied);
    expect(result.winnerIds).toEqual(["player-a", "player-b"]);
    expect(result.state.phase).toBe("GAME_COMPLETE");
    expect(result.state.tournament.winnerIds).toEqual([
      "player-a",
      "player-b"
    ]);
  });
});
