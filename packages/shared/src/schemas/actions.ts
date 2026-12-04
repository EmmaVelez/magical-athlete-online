import { z } from "zod";

export const gameActionSchema = z.object({
  gameId: z.string().uuid(),
  actionId: z.string().uuid(),
  expectedVersion: z.number().int().nonnegative(),
  type: z.string().min(1).max(100),
  payload: z.record(z.string(), z.unknown()).default({})
});

export const createGameSchema = z.object({
  mode: z.enum(["STANDARD", "TWO_PLAYER", "THREE_PLAYER_DOUBLE"]).default("STANDARD"),
  maxPlayers: z.number().int().min(2).max(6),
  privateRoom: z.boolean().default(true),
  allowBots: z.boolean().default(true)
});

export const joinGameSchema = z.object({
  roomCode: z.string().trim().toUpperCase().length(6),
  displayName: z.string().trim().min(1).max(30)
});

export const addBotSchema = z.object({
  displayName: z.string().trim().min(1).max(30),
  difficulty: z.enum(["EASY", "NORMAL", "HARD", "EXPERT"]).default("EASY")
});
