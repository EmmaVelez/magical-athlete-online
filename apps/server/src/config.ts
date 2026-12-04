import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { z } from "zod";

const localEnvPath = fileURLToPath(new URL("../../../.env", import.meta.url));
if (existsSync(localEnvPath)) {
  process.loadEnvFile(localEnvPath);
}

const environmentSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  HOST: z.string().default("0.0.0.0"),
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  // Same origin in production, so this defaults to the service's own URL.
  // Render injects RENDER_EXTERNAL_URL; local dev falls back to the Vite server.
  WEB_ORIGIN: z
    .string()
    .url()
    .default(process.env.RENDER_EXTERNAL_URL ?? "http://localhost:5173"),
  // Comma-separated extra browser origins (custom domains, preview URLs).
  EXTRA_ORIGINS: z.string().optional(),
  DATABASE_URL: z.string().url().optional(),
  REDIS_URL: z.string().url().optional(),
  SESSION_SECRET: z.string().min(32).optional()
});

export type ServerConfig = z.infer<typeof environmentSchema>;

export function loadConfig(environment: NodeJS.ProcessEnv = process.env): ServerConfig {
  return environmentSchema.parse(environment);
}

/** Browser origins allowed to call the API and open Socket.IO connections. */
export function corsOrigins(config: ServerConfig): string[] {
  return [config.WEB_ORIGIN, ...(config.EXTRA_ORIGINS?.split(",") ?? [])]
    .map((origin) => origin.trim())
    .filter(Boolean);
}
