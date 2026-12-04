# Deployment

## Render (current target)

The repository ships a Render Blueprint (`render.yaml`) plus a production build
that produces a single runnable server file, so a stock Node runtime is all
that is required.

### What gets deployed

One web service serves everything on a single origin:

| Path           | Served by                                   |
| -------------- | ------------------------------------------- |
| `/`            | React SPA shell (`apps/web/dist/index.html`) |
| `/assets/*`    | Vite hashed assets, `immutable` 1-year cache |
| `/api/*`       | Fastify JSON API                            |
| `/socket.io/*` | Socket.IO (WebSocket + polling)              |

Because the SPA, API, and socket server share an origin, the browser needs no
API base URL and there is no cross-origin preflight in production.

### Build and start commands

```text
build: npm ci && npm run build:render
start: npm run start
```

- `build:render` runs `prisma generate` and then `npm run build` across the
  workspaces. The web workspace builds with Vite; the server workspace
  typechecks with `tsc --noEmit` and is then bundled by
  `scripts/build-server.mjs` (esbuild) into `apps/server/dist/server.js`.
- The server is bundled because the `@magical-athlete/*` packages export
  TypeScript sources (`"exports": "./src/index.ts"`) and tsc emits
  extensionless ESM specifiers, which plain `node` cannot resolve. The bundle
  inlines the workspace packages and leaves real npm dependencies external.
- `start` runs `node apps/server/dist/server.js`. It does not need `tsx`,
  `vite`, or any other dev dependency.

### Environment variables

| Variable            | Required | Notes                                                                                     |
| ------------------- | -------- | ----------------------------------------------------------------------------------------- |
| `NODE_ENV`          | yes      | `production` enables static file serving and disables request logging per request.        |
| `PORT`              | no       | Render injects it (10000). The server listens on `0.0.0.0`.                                |
| `WEB_ORIGIN`        | no       | Defaults to `RENDER_EXTERNAL_URL` (the service's own URL), so CORS and Socket.IO match.    |
| `EXTRA_ORIGINS`     | no       | Comma-separated additional browser origins (custom domain, preview URLs).                  |
| `SESSION_SECRET`    | no       | Blueprint generates one; auth is a later milestone.                                       |
| `DATABASE_URL`      | no       | Unused at runtime today; Prisma Client is generated at build time only.                    |
| `REDIS_URL`         | no       | Unused at runtime today.                                                                  |
| `WEB_DIST`          | no       | Overrides the static directory (defaults to `apps/web/dist` relative to the repo root).    |

### First deploy

1. Push the branch (default `master`) to GitHub.
2. In Render: **New → Blueprint**, select the repository, apply.
   The blueprint creates the `magical-athlete` web service in Oregon on the free plan.
3. Wait for the build; the health check probes `/api/health`
   (`{"status":"ok",...}`) before routing traffic.
4. Add a custom domain, set `EXTRA_ORIGINS` to `https://your.domain` so CORS and
   Socket.IO accept it, then redeploy.

Manual (non-blueprint) service creation works too: Node runtime, build and start
commands above, health check path `/api/health`.

### Verification after deploy

```bash
curl -s https://<service>.onrender.com/api/health
curl -s -o /dev/null -w '%{http_code}\n' https://<service>.onrender.com/
curl -s https://<service>.onrender.com/socket.io/?EIO=4\&transport=polling | head -c 80
```

The asset URL for the second check is the `/assets/*.js` path referenced from
the served `index.html`; it must return `200 application/javascript`.

## Operational limits to know

- **Game state is in memory.** A redeploy, restart, or free-plan spin-down drops
  open games. Persistence via Prisma/Redis is scaffolding for a later milestone.
- **Free plan sleeps** after ~15 minutes idle; the first request afterwards takes
  a few seconds. Socket.IO clients reconnect automatically.
- **Single instance only** while state is in memory. Do not scale past one
  instance until a shared store is wired up.
- Free Postgres databases expire 30 days after creation, which is another reason
  the blueprint does not provision one yet.

## Local development

`docker-compose.yml` defines PostgreSQL 17 and Redis 7 with health checks and
persistent volumes. Copy `.env.example` to `.env`, start the containers, then:

```powershell
npm install
npm run db:generate
npm run db:migrate
npm run dev
```

Web: `http://localhost:5173` — API/Socket.IO: `http://localhost:3001`.

To exercise the production path locally:

```bash
npm run build:render
cd apps/server && NODE_ENV=production PORT=3999 node dist/server.js
```

## Remaining production work

- persisted game state and cross-instance sessions;
- rate limiting and request-size limits;
- structured logs and centralized error reporting;
- backups/restore drills once a database is introduced;
- CI running typecheck, unit/integration tests, build, and browser tests.

Never expose deterministic random seeds, future dice outcomes, private
selections, password hashes, or session-token hashes to clients.
