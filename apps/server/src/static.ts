import { createReadStream } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { FastifyInstance } from "fastify";

const __dirname = join(fileURLToPath(import.meta.url), "..", "..", "..", "..");
const WEB_DIST = join(__dirname, "apps", "web", "dist");

/**
 * Serves the built React frontend from the web package's dist directory.
 * In production, the web app is built into apps/web/dist and served alongside
 * the Fastify API on the same origin, so Socket.IO and API calls share one host.
 */
export default async function staticPlugin(app: FastifyInstance): Promise<void> {
  await app.register(await import("@fastify/static"), {
    root: WEB_DIST,
    prefix: "/assets/",
  });

  // Serve index.html for the SPA root and any non-API, non-static routes.
  // API routes (/api/*) and Socket.IO (/socket.io/*) are handled separately
  // and registered before this catch-all.
  app.get("/*", async (request, reply) => {
    const host = request.raw.headers.host ?? "localhost";
    const url = request.raw.url ?? "/";
    const { pathname } = new URL(url, `http://${host}`);
    if (
      pathname.startsWith("/api") ||
      pathname.startsWith("/socket.io") ||
      pathname.startsWith("/assets")
    ) {
      return reply.code(404).send({ error: "Not found" });
    }

    const indexPath = join(WEB_DIST, "index.html");
    const stream = createReadStream(indexPath);
    reply.type("text/html").send(stream);
  });
}
