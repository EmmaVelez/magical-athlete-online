import { describe, expect, it } from "vitest";
import { GameService } from "../services/game-service";

function createTestGame(service: GameService) {
  return service.createGame({
    id: "game-test",
    players: [
      { id: "player-a", name: "Alice" },
      { id: "player-b", name: "Bob" },
      { id: "player-c", name: "Carol" },
    ],
    mode: "STANDARD",
    trackSequence: ["mild_mile", "wild_wilds", "mild_mile", "wild_wilds"],
    scoringTable: [5, 3, 2, 1],
    seed: "test-seed",
    expansionSet: "original",
  });
}

function readyUpAll(service: GameService, gameId: string) {
  for (const playerId of ["player-a", "player-b", "player-c"]) {
    service.applyAction({
      type: "GAME:READY_UP",
      playerId,
      gameId,
      payload: {},
    });
  }
}

function completeDraft(service: GameService, gameId: string) {
  // STANDARD with 3 players: 2 rounds x 6 picks per round = 12 total picks
  for (let i = 0; i < 12; i++) {
    const current = service.getGame(gameId)!;
    if (!current.draft || current.draft.complete) break;
    const picker = current.draft.draftOrder[current.draft.currentPickIndex]!;
    const racer = current.draft.revealedRacerIds[0]!;
    service.applyAction({
      type: "GAME:DRAFT_PICK",
      playerId: picker,
      gameId,
      payload: { racerId: racer },
    });
  }
}

describe("GameService multiplayer actions", () => {
  it("creates a game in WAITING_FOR_PLAYERS", () => {
    const service = new GameService();
    const state = createTestGame(service);

    expect(state.phase).toBe("WAITING_FOR_PLAYERS");
    expect(state.players).toHaveLength(3);
    expect(service.getGame("game-test")).toBe(state);
  });

  it("lists games", () => {
    const service = new GameService();
    createTestGame(service);

    const games = service.listGames();
    expect(games).toHaveLength(1);
    expect(games[0]?.id).toBe("game-test");
    expect(games[0]?.phase).toBe("WAITING_FOR_PLAYERS");
    expect(games[0]?.playerCount).toBe(3);
  });

  it("transitions through READY_UP to LOBBY_READY", () => {
    const service = new GameService();
    createTestGame(service);

    expect(service.getGame("game-test")!.phase).toBe("WAITING_FOR_PLAYERS");

    readyUpAll(service, "game-test");

    expect(service.getGame("game-test")!.phase).toBe("LOBBY_READY");
  });

  it("deals third-batch custom racers when custom cards are enabled", () => {
    const service = new GameService();
    service.createGame({
      id: "game-custom",
      players: [
        { id: "player-a", name: "Alice" },
        { id: "player-b", name: "Bob" },
        { id: "player-c", name: "Carol" },
      ],
      mode: "STANDARD",
      trackSequence: ["mild_mile", "wild_wilds"],
      scoringTable: [5, 3, 2, 1],
      seed: "custom-batch",
      expansionSet: "combined",
      customRacersEnabled: true,
    });
    for (const playerId of ["player-a", "player-b", "player-c"]) {
      service.applyAction({
        type: "GAME:READY_UP",
        playerId,
        gameId: "game-custom",
        payload: {},
      });
    }
    const state = service.applyAction({
      type: "GAME:START_DRAFT",
      playerId: "player-a",
      gameId: "game-custom",
      payload: {},
    }).state;
    const all = [
      ...state.draft!.revealedRacerIds,
      ...state.draft!.remainingRacerIds,
    ];
    // 72 official + 262 base fan cards + 24 third-batch draftable cards.
    expect(all).toHaveLength(358);
    expect(all).toContain("deep_dive");
    expect(all).not.toContain("agent_f");
  });

  it("starts a draft from LOBBY_READY", () => {
    const service = new GameService();
    createTestGame(service);
    readyUpAll(service, "game-test");

    const state = service.applyAction({
      type: "GAME:START_DRAFT",
      playerId: "player-a",
      gameId: "game-test",
      payload: {},
    });

    expect(state.state.phase).toBe("DRAFTING");
    expect(state.state.draft).toBeDefined();
    expect(state.state.draft!.complete).toBe(false);
  });

  it("rejects draft start from non-host", () => {
    const service = new GameService();
    createTestGame(service);
    readyUpAll(service, "game-test");

    expect(() =>
      service.applyAction({
        type: "GAME:START_DRAFT",
        playerId: "player-b",
        gameId: "game-test",
        payload: {},
      }),
    ).toThrow();
  });

  it("allows draft picks in order", () => {
    const service = new GameService();
    createTestGame(service);
    readyUpAll(service, "game-test");

    service.applyAction({
      type: "GAME:START_DRAFT",
      playerId: "player-a",
      gameId: "game-test",
      payload: {},
    });

    const state = service.getGame("game-test")!;
    const firstPicker = state.draft!.draftOrder[0]!;
    const firstRacer = state.draft!.revealedRacerIds[0]!;

    const result = service.applyAction({
      type: "GAME:DRAFT_PICK",
      playerId: firstPicker,
      gameId: "game-test",
      payload: { racerId: firstRacer },
    });

    const player = result.state.players.find((p) => p.id === firstPicker);
    expect(player?.racers).toContain(firstRacer);
  });

  it("rejects draft pick out of turn", () => {
    const service = new GameService();
    createTestGame(service);
    readyUpAll(service, "game-test");

    service.applyAction({
      type: "GAME:START_DRAFT",
      playerId: "player-a",
      gameId: "game-test",
      payload: {},
    });

    const state = service.getGame("game-test")!;
    const firstPicker = state.draft!.draftOrder[0]!;
    const secondPicker = state.draft!.draftOrder[1]!;
    const firstRacer = state.draft!.revealedRacerIds[0]!;

    service.applyAction({
      type: "GAME:DRAFT_PICK",
      playerId: firstPicker,
      gameId: "game-test",
      payload: { racerId: firstRacer },
    });

    expect(() =>
      service.applyAction({
        type: "GAME:DRAFT_PICK",
        playerId: secondPicker,
        gameId: "game-test",
        payload: { racerId: firstRacer },
      }),
    ).toThrow(/not available/);
  });

  it("completes the draft and transitions to RACE_PREPARATION", () => {
    const service = new GameService();
    createTestGame(service);
    readyUpAll(service, "game-test");

    service.applyAction({
      type: "GAME:START_DRAFT",
      playerId: "player-a",
      gameId: "game-test",
      payload: {},
    });

    completeDraft(service, "game-test");

    expect(service.getGame("game-test")!.phase).toBe("RACE_PREPARATION");
  });

  it("selects a racer for the race", () => {
    const service = new GameService();
    createTestGame(service);
    readyUpAll(service, "game-test");

    service.applyAction({
      type: "GAME:START_DRAFT",
      playerId: "player-a",
      gameId: "game-test",
      payload: {},
    });

    completeDraft(service, "game-test");

    // Debug: check phase after draft
    const afterDraft = service.getGame("game-test")!;
    expect(afterDraft.phase).toBe("RACE_PREPARATION");

    // Select racer for race 1
    const playerA = afterDraft.players[0]!;
    expect(playerA.racers.length).toBeGreaterThan(0);
    const racerId = playerA.racers[0]!;

    const result = service.applyAction({
      type: "GAME:SELECT_RACER",
      playerId: "player-a",
      gameId: "game-test",
      payload: { racerId },
    });

    expect(
      result.state.currentRace?.racers.some((r) => r.ownerId === "player-a"),
    ).toBe(true);
  });

  it("returns legal actions for each phase", () => {
    const service = new GameService();
    createTestGame(service);

    // WAITING_FOR_PLAYERS - all players can ready up
    let actions = service.getLegalActions("game-test", "player-a");
    expect(actions.some((a) => a.type === "GAME:READY_UP")).toBe(true);

    actions = service.getLegalActions("game-test", "player-b");
    expect(actions.some((a) => a.type === "GAME:READY_UP")).toBe(true);

    // Ready up all players
    readyUpAll(service, "game-test");

    // LOBBY_READY - host can start draft
    actions = service.getLegalActions("game-test", "player-a");
    expect(actions.some((a) => a.type === "GAME:START_DRAFT")).toBe(true);

    // Non-host cannot start draft
    actions = service.getLegalActions("game-test", "player-b");
    expect(actions.some((a) => a.type === "GAME:START_DRAFT")).toBe(false);

    // Start draft
    service.applyAction({
      type: "GAME:START_DRAFT",
      playerId: "player-a",
      gameId: "game-test",
      payload: {},
    });

    // DRAFTING - current picker can draft
    const state = service.getGame("game-test")!;
    const picker = state.draft!.draftOrder[0]!;
    actions = service.getLegalActions("game-test", picker);
    expect(actions.some((a) => a.type === "GAME:DRAFT_PICK")).toBe(true);

    // Non-picker cannot draft
    const nonPicker = state.draft!.draftOrder[1]!;
    actions = service.getLegalActions("game-test", nonPicker);
    expect(actions.some((a) => a.type === "GAME:DRAFT_PICK")).toBe(false);
  });

  it("stores whether custom fan cards are enabled", () => {
    const service = new GameService();
    const state = service.createGame({
      id: "game-custom",
      players: [
        { id: "player-a", name: "Alice" },
        { id: "player-b", name: "Bob" },
        { id: "player-c", name: "Carol" },
      ],
      mode: "STANDARD",
      trackSequence: ["mild_mile", "wild_wilds"],
      scoringTable: [5, 3, 2, 1],
      seed: "custom-card-seed",
      expansionSet: "original",
      customRacersEnabled: true,
    });

    expect(state.settings.customRacersEnabled).toBe(true);
  });

  it("throws on unknown game", () => {
    const service = new GameService();
    expect(() =>
      service.applyAction({
        type: "GAME:START_DRAFT",
        playerId: "player-a",
        gameId: "nonexistent",
        payload: {},
      }),
    ).toThrow(/Game not found/);
  });
});
