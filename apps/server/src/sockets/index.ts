import type { Server as IOServer, Socket } from "socket.io";
import { gameService } from "../services/game-service";

export function registerSocketHandlers(io: IOServer): void {
  io.on("connection", (socket: Socket) => {
    socket.emit("room:updated", {
      connected: true,
      message: "Connected to Magical Athlete Online."
    });

    socket.on("game:join", (data: { gameId: string; playerId: string; name?: string }, ack?: (result: { ok: boolean; error?: string }) => void) => {
      try {
        gameService.applyAction({
          type: "GAME:JOIN",
          playerId: data.playerId,
          gameId: data.gameId,
          payload: { name: data.name }
        });
        socket.join(data.gameId);
        io.to(data.gameId).emit("game:state-changed", {
          gameId: data.gameId,
          phase: gameService.getGame(data.gameId)?.phase
        });
        ack?.({ ok: true });
      } catch (error) {
        ack?.({ ok: false, error: error instanceof Error ? error.message : String(error) });
      }
    });

    socket.on("game:legal-actions", (data: { gameId: string; playerId: string }, ack?: (result: { actions: unknown[] }) => void) => {
      const actions = gameService.getLegalActions(data.gameId, data.playerId);
      ack?.({ actions });
    });

    socket.on("game:action", (data: { gameId: string; playerId: string; type: string; payload?: Record<string, unknown> }, ack?: (result: { ok: boolean; state?: unknown; error?: string }) => void) => {
      try {
        const result = gameService.applyAction({
          type: data.type as any,
          playerId: data.playerId,
          gameId: data.gameId,
          payload: data.payload ?? {}
        });
        io.to(data.gameId).emit("game:state-changed", {
          gameId: data.gameId,
          phase: result.state.phase,
          currentRace: result.state.currentRace,
          currentTurnPlayerId: result.state.currentTurnPlayerId,
          players: result.state.players
        });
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
      ack?.({ state });
    });

    socket.on("disconnect", () => {
      // Player disconnect handling can be expanded here
    });
  });
}
