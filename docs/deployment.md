# Deployment

## Current status

Development scaffolding only. Production hosting, TLS, backups, monitoring, and CI/CD are not configured or verified. Docker was not installed in the initial authoring environment.

## Local dependencies

`docker-compose.yml` defines:

- PostgreSQL 17 with persistent `postgres_data` volume and health check;
- Redis 7 with persistent `redis_data` volume and health check.

Copy `.env.example` to `.env`, start dependencies, generate Prisma Client, and apply migrations:

```powershell
Copy-Item .env.example .env
docker compose up -d
npm install
npm run db:generate
npm run db:migrate
npm run dev
```

Web: `http://localhost:5173`  
API/Socket.IO: `http://localhost:3001`

## Required production work

- production Dockerfiles and non-root users;
- managed PostgreSQL and Redis;
- reviewed Prisma migrations;
- strong session secret and secure cookies;
- HTTPS/WSS and restricted CORS;
- rate limiting and request-size limits;
- centralized error reporting and structured logs;
- automated encrypted database backups and restore drills;
- health/readiness checks that include dependencies;
- graceful shutdown and reconnect-safe deployment;
- CI for typecheck, unit/integration tests, build, and browser tests;
- monitoring for active games, action latency, event-persistence failures, and loop incidents.

Never expose deterministic production random seeds, future dice outcomes, private selections, password hashes, or session-token hashes to clients.
