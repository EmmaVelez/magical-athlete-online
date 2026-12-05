import { describe, expect, it } from "vitest";
import type { GameState, RacerState } from "@magical-athlete/shared";
import {
  createRace,
  rollDie,
  SeededRandomSource,
  selectRacerForRace
} from "@magical-athlete/game-engine";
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

function racerFor(state: GameState, playerId: string): RacerState {
  const racer = state.currentRace?.racers.find(
    (candidate) => candidate.ownerId === playerId
  );
  if (!racer) throw new Error(`No racer for ${playerId}`);
  return racer;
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

/** Pins the random state so the next main-move die lands on a known face. */
function withFirstRoll(state: GameState, result: number): GameState {
  for (let index = 0; index < 1000; index += 1) {
    const random = new SeededRandomSource(`forced-roll-${result}-${index}`);
    const serialized = random.serialize();
    if (rollDie(random).result === result) {
      return {
        ...state,
        random: { ...state.random, state: serialized }
      };
    }
  }
  throw new Error(`Could not force a roll of ${result}`);
}

describe("GameService ability decisions", () => {
  it("suspends for an optional ability and resumes through a target choice", () => {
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

    const hypnotist = racerFor(game, "player-a").instanceId;
    const target = racerFor(game, "player-b").instanceId;

    const activation = service.applyAction({
      type: "GAME:ROLL_DIE",
      playerId: "player-a",
      gameId: game.id,
      payload: {}
    });

    expect(activation.state.pendingActions).toHaveLength(1);
    const activationQuestion = activation.state.pendingActions[0]!;
    expect(activationQuestion.playerId).toBe("player-a");
    expect(activationQuestion.parameters.kind).toBe("ABILITY_ACTIVATION");
    const triggerId = String(activationQuestion.parameters.triggerId);

    expect(
      service.getLegalActions(game.id, "player-b")
    ).toHaveLength(0);
    expect(() =>
      service.applyAction({
        type: "GAME:ABILITY_DECISION",
        playerId: "player-b",
        gameId: game.id,
        payload: { triggerId, activate: true }
      })
    ).toThrow(/another player/);

    const choice = service.applyAction({
      type: "GAME:ABILITY_DECISION",
      playerId: "player-a",
      gameId: game.id,
      payload: { triggerId, activate: true }
    });

    expect(choice.state.pendingActions).toHaveLength(1);
    const choiceQuestion = choice.state.pendingActions[0]!;
    expect(choiceQuestion.parameters.kind).toBe("ABILITY_CHOICE");
    expect(choiceQuestion.parameters.parameterName).toBe("targetRacerId");
    expect(choiceQuestion.parameters.options).toContain(target);
    expect(choiceQuestion.parameters.triggerId).toBe(triggerId);

    const resolved = service.applyAction({
      type: "GAME:ABILITY_DECISION",
      playerId: "player-a",
      gameId: game.id,
      payload: { triggerId, choice: target }
    });

    expect(resolved.state.pendingActions).toHaveLength(0);
    expect(racerFor(resolved.state, "player-b").position).toBe(0);
    expect(resolved.state.currentRace?.turnStage).toBe("AWAITING_MOVE");
    expect(racerFor(resolved.state, "player-a").instanceId).toBe(hypnotist);

    const roll = resolved.state.currentRace?.lastRoll;
    const moved = service.applyAction({
      type: "GAME:MOVE_RACER",
      playerId: "player-a",
      gameId: game.id,
      payload: {}
    });

    expect(moved.state.currentRace?.turnStage).toBe("TURN_COMPLETE");
    expect(racerFor(moved.state, "player-a").position).toBe(roll);
  });

  it("walks Cheetah's secret-number and guess prompts without losing the number", () => {
    const service = new GameService();
    const game = racingGame({
      "player-a": ["cheetah"],
      "player-b": ["nobody"],
      "player-c": ["nobody"]
    });
    service.loadGame(game);

    const activation = service.applyAction({
      type: "GAME:ROLL_DIE",
      playerId: "player-a",
      gameId: game.id,
      payload: {}
    });
    const triggerId = String(
      activation.state.pendingActions[0]!.parameters.triggerId
    );
    expect(activation.state.pendingActions[0]!.parameters.kind).toBe(
      "ABILITY_ACTIVATION"
    );

    const numberPrompt = service.applyAction({
      type: "GAME:ABILITY_DECISION",
      playerId: "player-a",
      gameId: game.id,
      payload: { triggerId, activate: true }
    });
    expect(numberPrompt.state.pendingActions[0]!.parameters.parameterName).toBe(
      "chosenNumber"
    );
    expect(numberPrompt.state.pendingActions[0]!.parameters.valueType).toBe(
      "number"
    );

    const guessPrompt = service.applyAction({
      type: "GAME:ABILITY_DECISION",
      playerId: "player-a",
      gameId: game.id,
      payload: { triggerId, choice: 4 }
    });
    expect(guessPrompt.state.pendingActions[0]!.playerId).toBe("player-b");
    expect(guessPrompt.state.pendingActions[0]!.parameters.parameterName).toBe(
      "guess"
    );

    const resolved = service.applyAction({
      type: "GAME:ABILITY_DECISION",
      playerId: "player-b",
      gameId: game.id,
      payload: { triggerId, choice: 2 }
    });

    expect(resolved.state.pendingActions).toHaveLength(0);
    expect(resolved.state.currentRace?.turnStage).toBe("AWAITING_MOVE");
    expect(resolved.state.currentRace?.mainMoveOverride).toBe(4);
    expect(racerFor(resolved.state, "player-a").position).toBe(0);

    const moved = service.applyAction({
      type: "GAME:MOVE_RACER",
      playerId: "player-a",
      gameId: game.id,
      payload: {}
    });
    expect(racerFor(moved.state, "player-a").position).toBe(4);
    expect(moved.state.currentRace?.turnStage).toBe("TURN_COMPLETE");
  });

  it("makes Cheetah stay put when the guess is correct", () => {
    const service = new GameService();
    const game = racingGame({
      "player-a": ["cheetah"],
      "player-b": ["nobody"],
      "player-c": ["nobody"]
    });
    service.loadGame(game);

    const activation = service.applyAction({
      type: "GAME:ROLL_DIE",
      playerId: "player-a",
      gameId: game.id,
      payload: {}
    });
    const triggerId = String(
      activation.state.pendingActions[0]!.parameters.triggerId
    );

    service.applyAction({
      type: "GAME:ABILITY_DECISION",
      playerId: "player-a",
      gameId: game.id,
      payload: { triggerId, activate: true }
    });
    service.applyAction({
      type: "GAME:ABILITY_DECISION",
      playerId: "player-a",
      gameId: game.id,
      payload: { triggerId, choice: 4 }
    });
    const resolved = service.applyAction({
      type: "GAME:ABILITY_DECISION",
      playerId: "player-b",
      gameId: game.id,
      payload: { triggerId, choice: 4 }
    });

    expect(resolved.state.pendingActions).toHaveLength(0);
    expect(resolved.state.currentRace?.turnStage).toBe("TURN_COMPLETE");
    expect(racerFor(resolved.state, "player-a").position).toBe(0);
  });

  it("resolves The Hose's Power Wash roll and target prompt", () => {
    const service = new GameService();
    const base = withFirstRoll(
      racingGame({
        "player-a": ["the_hose"],
        "player-b": ["nobody"],
        "player-c": ["nobody"]
      }),
      4
    );
    const hose = racerFor(base, "player-a").instanceId;
    const target = racerFor(base, "player-b").instanceId;
    const state: GameState = {
      ...base,
      currentRace: {
        ...base.currentRace!,
        racers: base.currentRace!.racers.map((racer) =>
          racer.ownerId === "player-a"
            ? { ...racer, position: 5 }
            : racer.ownerId === "player-b"
              ? { ...racer, position: 8 }
              : { ...racer, position: 1 }
        ),
        turnStage: "AWAITING_MOVE",
        activeRacerInstanceId: hose,
        lastRoll: 1,
        turnStartPosition: 5
      }
    };
    service.loadGame(state);

    const moved = service.applyAction({
      type: "GAME:MOVE_RACER",
      playerId: "player-a",
      gameId: state.id,
      payload: {}
    });
    const activation = moved.state.pendingActions[0]!;
    expect(activation.abilityId).toBe("the_hose_power_wash");
    expect(activation.parameters.kind).toBe("ABILITY_ACTIVATION");
    const triggerId = String(activation.parameters.triggerId);

    const targetPrompt = service.applyAction({
      type: "GAME:ABILITY_DECISION",
      playerId: "player-a",
      gameId: state.id,
      payload: { triggerId, activate: true }
    });
    expect(targetPrompt.state.pendingActions[0]!.playerId).toBe("player-a");
    expect(
      targetPrompt.state.pendingActions[0]!.parameters.parameterName
    ).toBe("hoseTarget");
    expect(
      targetPrompt.state.pendingActions[0]!.parameters.options
    ).toContain(target);

    const resolved = service.applyAction({
      type: "GAME:ABILITY_DECISION",
      playerId: "player-a",
      gameId: state.id,
      payload: { triggerId, choice: target }
    });
    expect(racerFor(resolved.state, "player-a").position).toBe(6);
    expect(racerFor(resolved.state, "player-b").position).toBe(12);
  });

  it("applies Magical Athlete's chosen roll instead of the die", () => {
    const service = new GameService();
    const game = withFirstRoll(
      racingGame({
        "player-a": ["magical_athlete"],
        "player-b": ["nobody"],
        "player-c": ["nobody"]
      }),
      2
    );
    service.loadGame(game);

    const activation = service.applyAction({
      type: "GAME:ROLL_DIE",
      playerId: "player-a",
      gameId: game.id,
      payload: {}
    });
    const triggerId = String(
      activation.state.pendingActions[0]!.parameters.triggerId
    );
    const choicePrompt = service.applyAction({
      type: "GAME:ABILITY_DECISION",
      playerId: "player-a",
      gameId: game.id,
      payload: { triggerId, activate: true }
    });
    expect(choicePrompt.state.pendingActions[0]!.parameters.parameterName).toBe(
      "chosenResult"
    );

    const resolved = service.applyAction({
      type: "GAME:ABILITY_DECISION",
      playerId: "player-a",
      gameId: game.id,
      payload: { triggerId, choice: 6 }
    });
    expect(resolved.state.currentRace?.mainMoveOverride).toBe(6);
    expect(resolved.state.currentRace?.turnStage).toBe("AWAITING_MOVE");

    const moved = service.applyAction({
      type: "GAME:MOVE_RACER",
      playerId: "player-a",
      gameId: game.id,
      payload: {}
    });
    expect(racerFor(moved.state, "player-a").position).toBe(6);
  });

  it("prompts the sharing player when Bouncer triggers on another turn", () => {
    const service = new GameService();
    const base = withFirstRoll(
      racingGame({
        "player-a": ["bouncer"],
        "player-b": ["nobody"],
        "player-c": ["nobody"]
      }),
      2
    );
    const mover = racerFor(base, "player-b").instanceId;
    const state: GameState = {
      ...base,
      currentTurnPlayerId: "player-b",
      currentRace: {
        ...base.currentRace!,
        currentTurnIndex: 1,
        racers: base.currentRace!.racers.map((racer) =>
          racer.ownerId === "player-a"
            ? { ...racer, position: 2 }
            : racer.ownerId === "player-b"
              ? { ...racer, position: 0 }
              : { ...racer, position: 0 }
        )
      }
    };
    service.loadGame(state);

    const rolled = service.applyAction({
      type: "GAME:ROLL_DIE",
      playerId: "player-b",
      gameId: state.id,
      payload: {}
    });
    expect(rolled.state.pendingActions).toHaveLength(0);
    expect(rolled.state.currentRace?.lastRoll).toBe(2);

    const moved = service.applyAction({
      type: "GAME:MOVE_RACER",
      playerId: "player-b",
      gameId: state.id,
      payload: {}
    });
    const pending = moved.state.pendingActions[0]!;
    expect(pending.playerId).toBe("player-b");
    expect(pending.parameters.parameterName).toBe("mode");
    const triggerId = String(pending.parameters.triggerId);

    const resolved = service.applyAction({
      type: "GAME:ABILITY_DECISION",
      playerId: "player-b",
      gameId: state.id,
      payload: { triggerId, choice: "MOVE_BACK_3" }
    });
    expect(racerFor(resolved.state, "player-b").position).toBe(0);
  });

  it("lets a chosen player answer Dancing Hut's guess prompt", () => {
    const service = new GameService();
    const base = withFirstRoll(
      racingGame({
        "player-a": ["dancing_hut"],
        "player-b": ["nobody"],
        "player-c": ["nobody"]
      }),
      2
    );
    const state: GameState = {
      ...base,
      currentTurnPlayerId: "player-b",
      currentRace: {
        ...base.currentRace!,
        currentTurnIndex: 1,
        racers: base.currentRace!.racers.map((racer) =>
          racer.ownerId === "player-a"
            ? { ...racer, position: 2 }
            : racer.ownerId === "player-b"
              ? { ...racer, position: 0 }
              : { ...racer, position: 0 }
        )
      }
    };
    service.loadGame(state);

    service.applyAction({
      type: "GAME:ROLL_DIE",
      playerId: "player-b",
      gameId: state.id,
      payload: {}
    });
    const moved = service.applyAction({
      type: "GAME:MOVE_RACER",
      playerId: "player-b",
      gameId: state.id,
      payload: {}
    });
    const choosePlayer = moved.state.pendingActions[0]!;
    expect(choosePlayer.playerId).toBe("player-a");
    expect(choosePlayer.parameters.parameterName).toBe("targetPlayerId");
    const triggerId = String(choosePlayer.parameters.triggerId);

    const guessPrompt = service.applyAction({
      type: "GAME:ABILITY_DECISION",
      playerId: "player-a",
      gameId: state.id,
      payload: { triggerId, choice: "player-b" }
    });
    expect(guessPrompt.state.pendingActions[0]!.playerId).toBe("player-b");
    expect(guessPrompt.state.pendingActions[0]!.parameters.parameterName).toBe(
      "guess"
    );

    const resolved = service.applyAction({
      type: "GAME:ABILITY_DECISION",
      playerId: "player-b",
      gameId: state.id,
      payload: { triggerId, choice: 4 }
    });
    expect(resolved.state.pendingActions).toHaveLength(0);
    expect(resolved.state.currentRace?.turnStage).toBe("TURN_COMPLETE");
  });

  it("copies the chosen racer after Mush's prompt", () => {
    const service = new GameService();
    const game = withFirstRoll(
      racingGame({
        "player-a": ["mush"],
        "player-b": ["blimp"],
        "player-c": ["nobody"]
      }),
      1
    );
    service.loadGame(game);
    const target = racerFor(game, "player-b").instanceId;

    const rolled = service.applyAction({
      type: "GAME:ROLL_DIE",
      playerId: "player-a",
      gameId: game.id,
      payload: {}
    });
    const prompt = rolled.state.pendingActions[0]!;
    expect(prompt.abilityId).toBe("mush_globster_mash");
    expect(prompt.parameters.parameterName).toBe("targetRacerId");
    const triggerId = String(prompt.parameters.triggerId);

    const resolved = service.applyAction({
      type: "GAME:ABILITY_DECISION",
      playerId: "player-a",
      gameId: game.id,
      payload: { triggerId, choice: target }
    });
    expect(resolved.state.pendingActions).toHaveLength(0);
    expect(racerFor(resolved.state, "player-a").activeAbilities).toContain(
      "blimp_blow_it"
    );
    expect(resolved.state.currentRace?.turnStage).toBe("AWAITING_MOVE");
  });

  it("resolves Understudy's before-race copy prompt", () => {
    const service = new GameService();
    const initial = makeTestGame({
      racersByPlayer: {
        "player-a": ["understudy"],
        "player-b": ["alchemist"],
        "player-c": ["nobody"]
      }
    });
    let state = createRace({ ...initial, phase: "DRAFTING" }, 1, "player-a");
    state = selectRacerForRace(state, "player-b", "alchemist");
    state = selectRacerForRace(state, "player-c", "nobody");
    service.loadGame(state);

    const target = racerFor(state, "player-b").instanceId;
    const prompt = service.applyAction({
      type: "GAME:SELECT_RACER",
      playerId: "player-a",
      gameId: state.id,
      payload: { racerId: "understudy" }
    });
    const activation = prompt.state.pendingActions[0]!;
    expect(activation.abilityId).toBe("understudy_the_method");
    expect(activation.parameters.kind).toBe("ABILITY_ACTIVATION");
    const triggerId = String(activation.parameters.triggerId);

    const choicePrompt = service.applyAction({
      type: "GAME:ABILITY_DECISION",
      playerId: "player-a",
      gameId: state.id,
      payload: { triggerId, activate: true }
    });
    expect(choicePrompt.state.pendingActions[0]!.parameters.parameterName).toBe(
      "targetRacerId"
    );

    const resolved = service.applyAction({
      type: "GAME:ABILITY_DECISION",
      playerId: "player-a",
      gameId: state.id,
      payload: { triggerId, choice: target }
    });
    expect(resolved.state.pendingActions).toHaveLength(0);
    expect(resolved.state.phase).toBe("RACING");
    expect(racerFor(resolved.state, "player-a").activeAbilities).toContain(
      "alchemist_transmute_n_scoot"
    );
  });

  it("applies a mandatory ability during a normal turn", () => {
    const service = new GameService();
    const game = racingGame({
      "player-a": ["blimp"],
      "player-b": ["nobody"],
      "player-c": ["nobody"]
    });
    service.loadGame(game);

    const rolled = service.applyAction({
      type: "GAME:ROLL_DIE",
      playerId: "player-a",
      gameId: game.id,
      payload: {}
    });

    expect(rolled.state.pendingActions).toHaveLength(0);
    const roll = rolled.state.currentRace?.lastRoll;
    expect(typeof roll).toBe("number");

    const moved = service.applyAction({
      type: "GAME:MOVE_RACER",
      playerId: "player-a",
      gameId: game.id,
      payload: {}
    });

    expect(racerFor(moved.state, "player-a").position).toBe(roll! + 3);
  });

  it("does not offer Legs' Jog on another racer's turn", () => {
    const service = new GameService();
    const selections = {
      "player-a": ["legs"],
      "player-b": ["nobody"],
      "player-c": ["nobody"]
    };
    const game = prepareRace(
      makeTestGame({ racersByPlayer: selections }),
      1,
      "player-b",
      selections
    );
    service.loadGame(game);

    const rolled = service.applyAction({
      type: "GAME:ROLL_DIE",
      playerId: "player-b",
      gameId: game.id,
      payload: {}
    });

    expect(rolled.state.pendingActions).toHaveLength(0);
    expect(rolled.state.currentRace?.turnStage).toBe("AWAITING_MOVE");
    expect(typeof rolled.state.currentRace?.lastRoll).toBe("number");
  });

  it("offers Legs' Jog on its own turn", () => {
    const service = new GameService();
    const game = racingGame({
      "player-a": ["legs"],
      "player-b": ["nobody"],
      "player-c": ["nobody"]
    });
    service.loadGame(game);

    const rolled = service.applyAction({
      type: "GAME:ROLL_DIE",
      playerId: "player-a",
      gameId: game.id,
      payload: {}
    });

    expect(rolled.state.pendingActions).toHaveLength(1);
    expect(rolled.state.pendingActions[0]!.prompt).toMatch(/Jog/);
  });

  it("suspends for the Magician's optional reroll", () => {
    const service = new GameService();
    const game = racingGame({
      "player-a": ["magician"],
      "player-b": ["nobody"],
      "player-c": ["nobody"]
    });
    service.loadGame(game);

    const rolled = service.applyAction({
      type: "GAME:ROLL_DIE",
      playerId: "player-a",
      gameId: game.id,
      payload: {}
    });

    expect(rolled.state.pendingActions).toHaveLength(1);
    const question = rolled.state.pendingActions[0]!;
    expect(question.parameters.kind).toBe("ABILITY_ACTIVATION");
    expect(question.prompt).toMatch(/Flop Flip Poof/);
    const triggerId = String(question.parameters.triggerId);

    const declined = service.applyAction({
      type: "GAME:ABILITY_DECISION",
      playerId: "player-a",
      gameId: game.id,
      payload: { triggerId, activate: false }
    });

    expect(declined.state.pendingActions).toHaveLength(0);
    expect(declined.state.currentRace?.turnStage).toBe("AWAITING_MOVE");
  });

  it("shows the rolled value while an on-roll ability awaits a decision", () => {
    const service = new GameService();
    const game = withFirstRoll(
      racingGame({
        "player-a": ["alchemist"],
        "player-b": ["nobody"],
        "player-c": ["nobody"]
      }),
      2
    );
    service.loadGame(game);

    const rolled = service.applyAction({
      type: "GAME:ROLL_DIE",
      playerId: "player-a",
      gameId: game.id,
      payload: {}
    });

    expect(rolled.state.pendingActions).toHaveLength(1);
    const question = rolled.state.pendingActions[0]!;
    expect(question.abilityId).toBe("alchemist_transmute_n_scoot");
    expect(question.parameters.roll).toBe(2);
    expect(rolled.state.currentRace?.lastRoll).toBe(2);
    expect(rolled.state.currentRace?.turnStage).toBe("AWAITING_MOVE");

    const refreshed = service.getGame(game.id)!;
    expect(refreshed.pendingActions).toHaveLength(1);
    expect(refreshed.pendingActions[0]!.parameters.roll).toBe(2);
    expect(refreshed.currentRace?.lastRoll).toBe(2);
  });

  it("does not prompt for Alchemist when the roll misses its condition", () => {
    const service = new GameService();
    const game = withFirstRoll(
      racingGame({
        "player-a": ["alchemist"],
        "player-b": ["nobody"],
        "player-c": ["nobody"]
      }),
      3
    );
    service.loadGame(game);

    const rolled = service.applyAction({
      type: "GAME:ROLL_DIE",
      playerId: "player-a",
      gameId: game.id,
      payload: {}
    });

    expect(rolled.state.pendingActions).toHaveLength(0);
    expect(rolled.state.currentRace?.lastRoll).toBe(3);
    expect(rolled.state.currentRace?.turnStage).toBe("AWAITING_MOVE");
  });

  it("rejects stale actions and actions taken out of turn", () => {
    const service = new GameService();
    const game = racingGame({
      "player-a": ["nobody"],
      "player-b": ["nobody"],
      "player-c": ["nobody"]
    });
    service.loadGame(game);

    expect(() =>
      service.applyAction({
        type: "GAME:ROLL_DIE",
        playerId: "player-a",
        gameId: game.id,
        payload: {},
        expectedVersion: game.version + 10
      })
    ).toThrow(/Stale action/);

    expect(() =>
      service.applyAction({
        type: "GAME:ROLL_DIE",
        playerId: "player-b",
        gameId: game.id,
        payload: {}
      })
    ).toThrow(/not your turn/);

    const rolled = service.applyAction({
      type: "GAME:ROLL_DIE",
      playerId: "player-a",
      gameId: game.id,
      payload: {},
      expectedVersion: game.version
    });
    expect(rolled.state.version).toBe(game.version + 1);
  });
});

function completedRace(
  state: GameState,
  raceNumber: number,
  placements: Array<{ playerId: string; points: number }>
): GameState {
  return {
    ...state,
    phase: "RACE_COMPLETE",
    currentRace: {
      ...state.currentRace!,
      raceNumber,
      rewardsAwarded: false,
      placements: placements.map((placement, index) => ({
        racerInstanceId: `${placement.playerId}:racer`,
        playerId: placement.playerId,
        position: index + 1,
        pointsAwarded: placement.points
      }))
    }
  };
}

describe("GameService race scoring", () => {
  it("scores a race and moves the tournament to the next race", () => {
    const service = new GameService();
    const prepared = racingGame({
      "player-a": ["nobody"],
      "player-b": ["nobody"],
      "player-c": ["nobody"]
    });
    const game = completedRace(prepared, 1, [
      { playerId: "player-a", points: 5 },
      { playerId: "player-b", points: 3 },
      { playerId: "player-c", points: 2 }
    ]);
    service.loadGame(game);

    expect(
      service.getLegalActions(game.id, "player-b").some(
        (action) => action.type === "GAME:COMPLETE_RACE"
      )
    ).toBe(false);

    expect(() =>
      service.applyAction({
        type: "GAME:COMPLETE_RACE",
        playerId: "player-b",
        gameId: game.id,
        payload: {}
      })
    ).toThrow(/host/);

    const scored = service.applyAction({
      type: "GAME:COMPLETE_RACE",
      playerId: "player-a",
      gameId: game.id,
      payload: {}
    });

    expect(scored.state.phase).toBe("NEXT_RACE");
    expect(scored.state.players.map((player) => player.score)).toEqual([
      5, 3, 2
    ]);
    expect(scored.state.tournament.raceResults).toHaveLength(1);
    expect(scored.state.currentRace?.rewardsAwarded).toBe(true);

    const next = service.applyAction({
      type: "GAME:NEXT_RACE",
      playerId: "player-a",
      gameId: game.id,
      payload: {}
    });

    expect(next.state.phase).toBe("RACE_PREPARATION");
    expect(next.state.currentRace?.raceNumber).toBe(2);
  });

  it("finalizes the tournament after the last race", () => {
    const service = new GameService();
    const prepared = racingGame({
      "player-a": ["nobody"],
      "player-b": ["nobody"],
      "player-c": ["nobody"]
    });
    const game = completedRace(prepared, 4, [
      { playerId: "player-b", points: 5 },
      { playerId: "player-a", points: 3 },
      { playerId: "player-c", points: 2 }
    ]);
    service.loadGame(game);

    const scored = service.applyAction({
      type: "GAME:COMPLETE_RACE",
      playerId: "player-a",
      gameId: game.id,
      payload: {}
    });
    expect(scored.state.phase).toBe("FINAL_SCORING");

    const finalized = service.applyAction({
      type: "GAME:FINALIZE",
      playerId: "player-a",
      gameId: game.id,
      payload: {}
    });

    expect(finalized.state.phase).toBe("GAME_COMPLETE");
    expect(finalized.state.tournament.winnerIds).toEqual(["player-b"]);
  });
});