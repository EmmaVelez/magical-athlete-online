import {
  RACER_IDS,
  RACER_LIST,
  TRACKS,
  getRacer
} from "@magical-athlete/game-data";
import type { RacerId } from "@magical-athlete/game-data";
import type { TrackId } from "@magical-athlete/shared";
import type { FastifyInstance } from "fastify";
import { gameService, type GameActionContext } from "../services/game-service";
import { gameRuntime } from "../services/game-runtime";
import { toGameView } from "../services/game-view";
import { z } from "zod";

const CreateGameBody = z.object({
  players: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      type: z.enum(["HUMAN", "BOT"]).optional(),
      botDifficulty: z.enum(["EASY", "NORMAL", "HARD", "EXPERT"]).optional()
    })
  ),
  mode: z.enum(["STANDARD", "TWO_PLAYER", "THREE_PLAYER_DOUBLE"]),
  trackSequence: z.array(
    z.enum(["mild_mile", "wild_wilds", "whirly_world", "twisty_twirl"])
  ),
  scoringTable: z.array(z.number()),
  seed: z.string(),
expansionSet: z.enum(["original", "second_wind", "combined"]),
  customRacersEnabled: z.boolean().optional()
});

const AddBotBody = z.object({
  requesterId: z.string(),
  name: z.string().trim().min(1).max(30).optional(),
  difficulty: z.enum(["EASY", "NORMAL", "HARD", "EXPERT"]).default("NORMAL")
});

const JoinGameBody = z.object({
  name: z.string().optional()
});

const GameActionBody = z.object({
  type: z.string(),
  playerId: z.string(),
  payload: z.record(z.string(), z.unknown()).default({}),
  expectedVersion: z.number().int().nonnegative().optional(),
  actionId: z.string().min(1).max(100).optional()
});

export function registerRoutes(app: FastifyInstance): void {
  app.get("/api/health", async () => ({
    status: "ok",
    service: "magical-athlete-server",
    timestamp: new Date().toISOString()
  }));

  app.get("/api/racers", async () => ({
    racers: RACER_LIST,
    verificationComplete: RACER_LIST.every(
      (racer) => racer.verificationStatus === "VERIFIED"
    )
  }));

  app.get<{ Params: { id: string } }>("/api/racers/:id", async (request, reply) => {
    if (!RACER_IDS.includes(request.params.id as typeof RACER_IDS[number])) {
      return reply.code(404).send({ error: "Racer not found" });
    }

    return { racer: getRacer(request.params.id as RacerId) };
  });

  app.get("/api/tracks", async () => ({
    tracks: Object.values(TRACKS),
    verificationComplete: Object.values(TRACKS).every(
      (track) => track.verificationStatus === "VERIFIED"
    )
  }));

  app.get("/api/rules", async () => ({
    status: "draft",
    message: "Rules documentation is being transcribed and verified against the original components.",
    documents: [
      "docs/game-rules.md",
      "docs/racer-transcription-audit.md",
      "docs/ability-reference.md",
      "docs/track-transcription-audit.md",
      "docs/custom-racers.md"
    ]
  }));

  // Game management
  app.post("/api/games", async (request, reply) => {
    const parsed = CreateGameBody.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Invalid request body", issues: parsed.error.flatten() });
    }

    try {
      const { customRacersEnabled, ...body } = parsed.data;
      const state = await gameRuntime.createGame({
        id: `game-${crypto.randomUUID()}`,
        ...body,
        ...(customRacersEnabled === undefined ? {} : { customRacersEnabled }),
        players: parsed.data.players.map((player) => ({
          id: player.id,
          name: player.name,
          ...(player.type === undefined ? {} : { type: player.type }),
          ...(player.botDifficulty === undefined
            ? {}
            : { botDifficulty: player.botDifficulty })
        }))
      });
      return {
        ...toGameView(state)
      };
    } catch (error) {
      return reply.code(400).send({ error: error instanceof Error ? error.message : String(error) });
    }
  });

  app.get("/api/games", async () => ({
    games: gameService.listGames()
  }));

  app.get<{ Params: { id: string } }>("/api/games/:id", async (request, reply) => {
    const state = gameService.getGame(request.params.id);
    if (!state) {
      return reply.code(404).send({ error: "Game not found" });
    }
    return {
      ...toGameView(state)
    };
  });

  app.post<{ Params: { id: string } }>("/api/games/:id/join", async (request, reply) => {
    const parsed = JoinGameBody.extend({
      playerId: z.string()
    }).safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Invalid request body", issues: parsed.error.flatten() });
    }

    try {
      await gameRuntime.applyAction({
        type: "GAME:JOIN",
        playerId: parsed.data.playerId,
        gameId: request.params.id,
        payload: { name: parsed.data.name }
      });
      const state = gameService.getGame(request.params.id)!;
      return { playerId: parsed.data.playerId, phase: state.phase };
    } catch (error) {
      return reply.code(400).send({ error: error instanceof Error ? error.message : String(error) });
    }
  });

  // Bot seats
  app.post<{ Params: { id: string } }>("/api/games/:id/bots", async (request, reply) => {
    const parsed = AddBotBody.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Invalid request body", issues: parsed.error.flatten() });
    }

    try {
      const existing = gameService.getGame(request.params.id);
      const defaultName = `Bot ${(existing?.players.length ?? 0) + 1}`;
      const state = await gameRuntime.addBot(request.params.id, parsed.data.requesterId, {
        id: `bot-${crypto.randomUUID()}`,
        name: parsed.data.name ?? defaultName,
        difficulty: parsed.data.difficulty
      });
      return {
        ...toGameView(state)
      };
    } catch (error) {
      return reply.code(400).send({ error: error instanceof Error ? error.message : String(error) });
    }
  });

  // Legal actions
  app.get<{ Params: { id: string }; Querystring: { playerId?: string } }>("/api/games/:id/legal-actions", async (request, reply) => {
    const playerId = request.query.playerId;
    if (!playerId) {
      return reply.code(400).send({ error: "playerId query parameter is required" });
    }

    const actions = gameService.getLegalActions(request.params.id, playerId);
    return { actions };
  });

  // Game actions
  app.post<{ Params: { id: string } }>("/api/games/:id/actions", async (request, reply) => {
    const parsed = GameActionBody.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Invalid request body", issues: parsed.error.flatten() });
    }

    const context: GameActionContext = {
      type: parsed.data.type as any,
      playerId: parsed.data.playerId,
      gameId: request.params.id,
      payload: parsed.data.payload,
      ...(parsed.data.expectedVersion === undefined
        ? {}
        : { expectedVersion: parsed.data.expectedVersion }),
      ...(parsed.data.actionId === undefined
        ? {}
        : { actionId: parsed.data.actionId })
    };

    try {
      const result = await gameRuntime.applyAction(context);
      return {
        ...toGameView(result.state)
      };
    } catch (error) {
      return reply.code(400).send({ error: error instanceof Error ? error.message : String(error) });
    }
  });
}
