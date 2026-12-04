import { useCallback, useEffect, useRef, useState } from "react";
import type { GameView } from "@magical-athlete/shared";
import { gameApi, type ActionInput, type LegalAction } from "./api";

export interface GameSession {
  view: GameView;
  legalByPlayer: Record<string, LegalAction[]>;
}

const POLL_INTERVAL_MS = 4000;

export function useGame() {
  const [session, setSession] = useState<GameSession | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const sessionRef = useRef<GameSession | null>(null);
  const busyRef = useRef(false);
  // Invalidates in-flight loads when a newer action or leave happens.
  const generationRef = useRef(0);

  const setBusyState = useCallback((value: boolean) => {
    busyRef.current = value;
    setBusy(value);
  }, []);

  const load = useCallback(async (gameId: string, generation: number) => {
    const view = await gameApi.getGame(gameId);
    const entries = await Promise.all(
      view.players.map(async (player) => {
        const actions = await gameApi.getLegalActions(gameId, player.id);
        return [player.id, actions] as const;
      })
    );
    if (generation !== generationRef.current) {
      return sessionRef.current;
    }
    const next: GameSession = {
      view,
      legalByPlayer: Object.fromEntries(entries)
    };
    sessionRef.current = next;
    setSession(next);
    return next;
  }, []);

  const start = useCallback(
    async (gameId: string) => {
      const generation = ++generationRef.current;
      setBusyState(true);
      setError(null);
      try {
        await load(gameId, generation);
      } catch (caught) {
        setError(messageOf(caught));
      } finally {
        setBusyState(false);
      }
    },
    [load, setBusyState]
  );

  const act = useCallback(
    async (action: ActionInput) => {
      const current = sessionRef.current;
      if (!current) return;
      const generation = ++generationRef.current;
      setBusyState(true);
      setError(null);
      try {
        await gameApi.applyAction(current.view.gameId, {
          ...action,
          actionId: action.actionId ?? createActionId(),
          expectedVersion: current.view.version
        });
        await load(current.view.gameId, generation);
      } catch (caught) {
        setError(messageOf(caught));
        // Pull the authoritative state so a stale client can recover.
        try {
          await load(current.view.gameId, generation);
        } catch {
          // Keep the original error.
        }
      } finally {
        setBusyState(false);
      }
    },
    [load, setBusyState]
  );

  const refresh = useCallback(async () => {
    const current = sessionRef.current;
    if (!current || busyRef.current) return;
    const generation = generationRef.current;
    try {
      await load(current.view.gameId, generation);
    } catch (caught) {
      setError(messageOf(caught));
    }
  }, [load]);

  const leave = useCallback(() => {
    generationRef.current += 1;
    sessionRef.current = null;
    setSession(null);
    setError(null);
    setBusyState(false);
  }, [setBusyState]);

  const gameId = session?.view.gameId;
  useEffect(() => {
    if (!gameId) return;
    const timer = window.setInterval(() => {
      void refresh();
    }, POLL_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [gameId, refresh]);

  return { session, error, setError, busy, start, act, refresh, leave };
}

function messageOf(caught: unknown): string {
  return caught instanceof Error ? caught.message : String(caught);
}

function createActionId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}