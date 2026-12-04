// Bundles the Fastify server (plus the @magical-athlete/* workspace packages,
// whose package.json entries point at TypeScript sources) into a single ESM file
// that plain `node` can run. Everything resolved from node_modules stays external.
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { rm } from "node:fs/promises";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WORKSPACE_SCOPE = "@magical-athlete/";

await rm(path.join(repoRoot, "apps/server/dist"), { recursive: true, force: true });

await build({
  entryPoints: [path.join(repoRoot, "apps/server/src/server.ts")],
  outfile: path.join(repoRoot, "apps/server/dist/server.js"),
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node22",
  sourcemap: true,
  logLevel: "info",
  plugins: [
    {
      name: "externalize-real-dependencies",
      setup(esbuild) {
        esbuild.onResolve({ filter: /^[^./]/ }, (args) => {
          if (args.kind === "entry-point" || path.isAbsolute(args.path)) return null;
          if (args.path.startsWith(WORKSPACE_SCOPE)) return null; // bundle workspace TS
          if (args.path.startsWith("node:")) return null;
          return { external: true }; // fastify, socket.io, ioredis, prisma, zod, ...
        });
      },
    },
  ],
});