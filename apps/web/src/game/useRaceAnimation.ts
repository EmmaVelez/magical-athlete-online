import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { TRACKS } from "@magical-athlete/game-data";
import type {
  EffectLogEntry,
  GameView,
  PlayerState,
  RacerState
} from "@magical-athlete/shared";
import {
  arrivalAlert,
  lastEffectSequence,
  movementAlert,
  type EffectAlert
} from "./animation";
import { playerName, racerName } from "./display";

const STEP_MS = 290;
const FAST_STEP_MS = 150;
const PAUSE_MS = 800;
const FAST_PAUSE_MS = 450;
/** Above this many queued movements (bot chains) playback speeds up. */
const FAST_THRESHOLD = 8;

interface Baseline {
  raceKey: string | null;
  seenMovements: number;
  seenEffects: number;
  racers: RacerState[];
  players: PlayerState[];
  animating: boolean;
}

export interface RaceAnimation {
  /** Position/status overrides while playback is running; empty when idle. */
  overrides: Record<string, RacerState>;
  /** Racer currently stepping between spaces, highlighted on the board. */
  movingInstanceId: string | null;
  /** The effect that interrupted playback, if any. */
  alert: EffectAlert | null;
  animating: boolean;
}

/**
 * Replays the movement history that arrived with a new game view one space at a
 * time. Effects that change the move (arrows, ability moves, trips, stars,
 * eliminations, finishes) pause playback and surface an alert naming the racer
 * and ability responsible.
 */
export function useRaceAnimation(view: GameView): RaceAnimation {
  const [overrides, setOverrides] = useState<Record<string, RacerState>>({});
  const [movingInstanceId, setMovingInstanceId] = useState<string | null>(null);
  const [alert, setAlert] = useState<EffectAlert | null>(null);
  const [animating, setAnimating] = useState(false);

  const baselineRef = useRef<Baseline>({
    raceKey: null,
    seenMovements: 0,
    seenEffects: 0,
    racers: [],
    players: [],
    animating: false
  });
  const overridesRef = useRef<Record<string, RacerState>>({});
  const tokenRef = useRef(0);
  const latestRef = useRef<{ racers: RacerState[]; players: PlayerState[] }>({
    racers: [],
    players: []
  });

  useEffect(
    () => () => {
      tokenRef.current += 1;
    },
    []
  );

  useLayoutEffect(() => {
    const race = view.currentRace;
    const baseline = baselineRef.current;
    latestRef.current = {
      racers: race?.racers ?? [],
      players: view.players
    };

    if (!race) {
      tokenRef.current += 1;
      baseline.raceKey = null;
      clearAnimation();
      return;
    }

    const raceKey = `${race.trackId}#${race.raceNumber}`;
    if (baseline.raceKey !== raceKey) {
      // Fresh race: adopt the current board as the baseline without replaying.
      tokenRef.current += 1;
      baseline.raceKey = raceKey;
      baseline.seenMovements = race.movementHistory.length;
      baseline.seenEffects = lastEffectSequence(race.effectLog);
      baseline.racers = race.racers;
      baseline.players = view.players;
      baseline.animating = false;
      clearAnimation();
      return;
    }

    if (view.pendingActions.length > 0) {
      // A suspended decision returns a pre-action checkpoint; let it settle.
      tokenRef.current += 1;
      baseline.seenMovements = race.movementHistory.length;
      baseline.seenEffects = lastEffectSequence(race.effectLog);
      baseline.racers = race.racers;
      baseline.players = view.players;
      baseline.animating = false;
      clearAnimation();
      return;
    }

    const newMovements = race.movementHistory.slice(baseline.seenMovements);
    if (newMovements.length === 0) {
      if (baseline.animating) return;
      baseline.seenMovements = race.movementHistory.length;
      baseline.seenEffects = lastEffectSequence(race.effectLog);
      baseline.racers = race.racers;
      baseline.players = view.players;
      overridesRef.current = {};
      setOverrides({});
      setAlert(null);
      setMovingInstanceId(null);
      return;
    }

    tokenRef.current += 1;
    const token = tokenRef.current;
    const startRacers =
      baseline.animating && Object.keys(overridesRef.current).length > 0
        ? Object.values(overridesRef.current)
        : baseline.racers;
    const startPlayers = baseline.players;
    const newEffects = (race.effectLog ?? []).filter(
      (entry) => entry.sequence > baseline.seenEffects
    );

    baseline.seenMovements = race.movementHistory.length;
    baseline.seenEffects = lastEffectSequence(race.effectLog);
    baseline.animating = true;

    const track = TRACKS[race.trackId];
    const finalRacers = new Map(
      race.racers.map((racer) => [racer.instanceId, racer])
    );
    const finalPlayers = new Map(
      view.players.map((player) => [player.id, player])
    );
    const chipsSeen = new Map(
      startPlayers.map((player) => [player.id, player.bronzeChips])
    );
    const working: Record<string, RacerState> = {};
    for (const racer of race.racers) {
      const start =
        startRacers.find((entry) => entry.instanceId === racer.instanceId) ??
        racer;
      working[racer.instanceId] = { ...start };
    }

    const isCurrent = () => tokenRef.current === token;
    const publish = () => {
      const copy: Record<string, RacerState> = {};
      for (const [instanceId, racer] of Object.entries(working)) {
        copy[instanceId] = { ...racer };
      }
      overridesRef.current = copy;
      setOverrides(copy);
    };
    const racerNameForInstance = (instanceId: string) => {
      const racer = working[instanceId] ?? finalRacers.get(instanceId);
      return racer ? racer.racerId : undefined;
    };
    const resolveName = (instanceId: string) => {
      const racerId = racerNameForInstance(instanceId);
      return racerId ? racerName(racerId) : undefined;
    };

    const fast =
      newMovements.length > FAST_THRESHOLD ||
      newMovements.reduce(
        (distance, entry) =>
          distance + Math.abs(entry.toPosition - entry.fromPosition),
        0
      ) > 14;
    const stepMs = fast ? FAST_STEP_MS : STEP_MS;
    const pauseMs = fast ? FAST_PAUSE_MS : PAUSE_MS;

    void (async () => {
      publish();
      setAnimating(true);

      for (const movement of newMovements) {
        if (!isCurrent()) return;
        const racer = working[movement.racerInstanceId];
        if (!racer) continue;

        const before = movementAlert(movement, racer);
        if (before) {
          setAlert(before);
          await delay(pauseMs);
          if (!isCurrent()) return;
        }

        setMovingInstanceId(racer.instanceId);
        const from = movement.fromPosition;
        const to = movement.toPosition;
        if (to >= from) {
          for (let position = from + 1; position <= to; position += 1) {
            racer.position = position;
            publish();
            await delay(stepMs);
            if (!isCurrent()) return;
          }
        } else {
          for (let position = from - 1; position >= to; position -= 1) {
            racer.position = position;
            publish();
            await delay(stepMs);
            if (!isCurrent()) return;
          }
        }
        setMovingInstanceId(null);

        const alerts = collectArrivalAlerts({
          working,
          finalRacers,
          finalPlayers,
          chipsSeen,
          movement,
          space: track.spaces[movement.toPosition],
          effectLog: newEffects,
          resolveName,
          playerNameFor: (playerId) => playerName(view, playerId)
        });
        publish();
        for (const nextAlert of alerts) {
          setAlert(nextAlert);
          await delay(pauseMs);
          if (!isCurrent()) return;
        }
      }

      await delay(fast ? 120 : 220);
      if (!isCurrent()) return;
      const latest = latestRef.current;
      baseline.racers = latest.racers;
      baseline.players = latest.players;
      baseline.animating = false;
      clearAnimation();
    })();

    function clearAnimation() {
      overridesRef.current = {};
      setOverrides({});
      setMovingInstanceId(null);
      setAlert(null);
      setAnimating(false);
    }
  }, [view]);

  return { overrides, movingInstanceId, alert, animating };
}

interface ArrivalArgs {
  working: Record<string, RacerState>;
  finalRacers: Map<string, RacerState>;
  finalPlayers: Map<string, PlayerState>;
  chipsSeen: Map<string, number>;
  movement: { racerInstanceId: string; toPosition: number };
  space: { type: string; label?: string } | undefined;
  effectLog: EffectLogEntry[];
  resolveName: (instanceId: string) => string | undefined;
  playerNameFor: (playerId: string) => string;
}

/** Applies every status change caused by a stop and returns the alerts to show. */
function collectArrivalAlerts({
  working,
  finalRacers,
  finalPlayers,
  chipsSeen,
  movement,
  space,
  effectLog,
  resolveName,
  playerNameFor
}: ArrivalArgs): EffectAlert[] {
  const alerts: EffectAlert[] = [];

  for (const finalRacer of finalRacers.values()) {
    const racer = working[finalRacer.instanceId];
    if (!racer) continue;
    // If this racer still has a movement later in the batch, wait until it has
    // arrived so trips/stars are announced in the order they happened.
    if (racer.position !== finalRacer.position) continue;

    if (finalRacer.eliminated && !racer.eliminated) {
      racer.eliminated = true;
      const next = arrivalAlert({
        racer,
        position: movement.toPosition,
        space,
        finished: finalRacer.finished,
        previouslyFinished: racer.finished,
        tripped: finalRacer.tripped,
        previouslyTripped: racer.tripped,
        eliminated: true,
        previouslyEliminated: false,
        ownerName: playerNameFor(racer.ownerId),
        gainedChip: false,
        effectLog,
        racerNameForInstance: resolveName
      });
      if (next) alerts.push(next);
    }

    if (finalRacer.tripped && !racer.tripped) {
      racer.tripped = true;
      const next = arrivalAlert({
        racer,
        position: movement.toPosition,
        space,
        finished: finalRacer.finished,
        previouslyFinished: racer.finished,
        tripped: true,
        previouslyTripped: false,
        eliminated: finalRacer.eliminated,
        previouslyEliminated: racer.eliminated,
        ownerName: playerNameFor(racer.ownerId),
        gainedChip: false,
        effectLog,
        racerNameForInstance: resolveName
      });
      if (next) alerts.push(next);
    }
  }

  const mover = working[movement.racerInstanceId];
  const finalMover = finalRacers.get(movement.racerInstanceId);
  if (mover && finalMover && finalMover.finished && !mover.finished) {
    mover.finished = true;
    if (finalMover.finishPosition !== undefined) {
      mover.finishPosition = finalMover.finishPosition;
    }
    const next = arrivalAlert({
      racer: mover,
      position: movement.toPosition,
      space,
      finished: true,
      previouslyFinished: false,
      tripped: mover.tripped,
      previouslyTripped: mover.tripped,
      eliminated: mover.eliminated,
      previouslyEliminated: mover.eliminated,
      ownerName: playerNameFor(mover.ownerId),
      gainedChip: false,
      effectLog,
      racerNameForInstance: resolveName
    });
    if (next) alerts.push(next);
  }

  if (space?.type === "STAR" && mover) {
    const player = finalPlayers.get(mover.ownerId);
    const seen = chipsSeen.get(mover.ownerId) ?? 0;
    if (player && player.bronzeChips > seen) {
      chipsSeen.set(mover.ownerId, player.bronzeChips);
      alerts.push({
        tone: "star",
        title: "Star",
        detail: `${playerNameFor(mover.ownerId)} collects a bronze chip at space ${movement.toPosition}.`,
        racerInstanceId: mover.instanceId
      });
    }
  }

  return alerts;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}