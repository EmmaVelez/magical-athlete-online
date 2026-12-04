import type { Server as IOServer, Socket } from "socket.io";
import { gameService } from "../services/game-service";
import { gameRuntime } from "../services/game-runtime";
import { toGameView } from "../services/game-view";

export function registerSocketHandlers(io: IOServer): void {
  io.on("connection", (socket: Socket) => {
    socket.emit("room:updated", {
      connected: true,
      message: "Connected to Magical Athlete Online."
    });

    socket.on("game:join", async (data: { gameId: string; playerId: string; name?: string }, ack?: (result: { ok: boolean; error?: string }) => void) => {
      try {
        await gameRuntime.applyAction({
          type: "GAME:JOIN",
          playerId: data.playerId,
          gameId: data.gameId,
          payload: { name: data.name }
        });
        socket.join(data.gameId);
        const state = gameService.getGame(data.gameId);
        io.to(data.gameId).emit(
          "game:state-changed",
          state ? toGameView(state) : { gameId: data.gameId }
        );
        ack?.({ ok: true });
      } catch (error) {
        ack?.({ ok: false, error: error instanceof Error ? error.message : String(error) });
      }
    });

    socket.on("game:legal-actions", (data: { gameId: string; playerId: string }, ack?: (result: { actions: unknown[] }) => void) => {
      const actions = gameService.getLegalActions(data.gameId, data.playerId);
      ack?.({ actions });
    });

    socket.on("game:action", async (data: { gameId: string; playerId: string; type: string; payload?: Record<string, unknown>; expectedVersion?: number; actionId?: string }, ack?: (result: { ok: boolean; state?: unknown; error?: string }) => void) => {
      try {
        const result = await gameRuntime.applyAction({
          type: data.type as any,
          playerId: data.playerId,
          gameId: data.gameId,
          payload: data.payload ?? {},
          ...(data.expectedVersion === undefined
            ? {}
            : { expectedVersion: data.expectedVersion }),
          ...(data.actionId === undefined ? {} : { actionId: data.actionId })
        });
        io.to(data.gameId).emit(
          "game:state-changed",
          toGameView(result.state)
        );
        ack?.({ ok: true, state: result.state });
      } catch (error) {
        ack?.({ ok: false, error: error instanceof Error ? error.message : String(error) });
      }
    });

    socket.on("game:request-state", (data: { gameId: string }, ack?: (result: { state?: unknown; error?: string }) => void) => {
      const state = gameService.getGame(data.gameId);
      if (!state) {
        ack?.({ error: "Game not found" });
        return;
      }
      ack?.({ state: toGameView(state) });
    });

    socket.on("disconnect", () => {
      // Player disconnect handling can be expanded here
    });
  });
}
