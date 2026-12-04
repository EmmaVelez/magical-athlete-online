import { createReadStream } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { FastifyInstance } from "fastify";

// This file lives at apps/server/src (dev) or inside apps/server/dist/server.js
// (bundled production), so three levels up is the repo root either way.
const repoRoot = fileURLToPath(new URL("../../../", import.meta.url));
const WEB_DIST = process.env.WEB_DIST ?? join(repoRoot, "apps", "web", "dist");
const WEB_ASSETS = join(WEB_DIST, "assets");

/**
 * Serves the built React frontend from apps/web/dist alongside the Fastify API,
 * so Socket.IO and API calls share one origin in production.
 */
export default async function staticPlugin(app: FastifyInstance): Promise<void> {
  await app.register(await import("@fastify/static"), {
    // Vite emits dist/index.html plus dist/assets/*. Browsers request /assets/*,
    // so the static root must be the assets directory itself, not dist.
    root: WEB_ASSETS,
    prefix: "/assets/",
    maxAge: "1y",
    immutable: true,
  });

  // SPA fallback: any non-API, non-asset, non-socket route gets index.html.
  // API routes are registered before this plugin, so they take precedence.
  app.get("/*", async (request, reply) => {
    const pathname = request.url.split("?")[0] ?? "/";
    if (
      pathname.startsWith("/api") ||
      pathname.startsWith("/socket.io") ||
      pathname.startsWith("/assets")
    ) {
      return reply.code(404).send({ error: "Not found" });
    }

    reply.type("text/html; charset=utf-8").header("cache-control", "no-cache");
    return reply.send(createReadStream(join(WEB_DIST, "index.html")));
  });
}
