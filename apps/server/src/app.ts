import cors from "@fastify/cors";
import Fastify, { type FastifyInstance } from "fastify";
import { corsOrigins, type ServerConfig } from "./config";
import { registerRoutes } from "./api/routes";
import staticPlugin from "./static";

export async function buildApp(config: ServerConfig): Promise<FastifyInstance> {
  const app = Fastify({
    logger: config.NODE_ENV === "development",
  });

  await app.register(cors, {
    origin: corsOrigins(config),
    credentials: true,
  });

  registerRoutes(app);

  // Serve the built React frontend in production. API routes registered above
  // take precedence; everything else falls back to index.html.
  if (config.NODE_ENV === "production") {
    await app.register(staticPlugin);
  }

  return app;
}
