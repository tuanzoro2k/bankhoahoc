# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Self-hosted online course platform (Vietnamese-language). Monorepo with two apps + Docker-managed infrastructure, intended to run entirely on a single VPS — no Supabase / Vercel / Firebase.

- `backend/` — NestJS 11 + Prisma 6 (PostgreSQL), exposed on port `3001` under prefix `/api` (the `/metrics` route is intentionally outside the prefix).
- `frontend/` — Next.js 16 App Router + React 19 + Tailwind v4, port `3000`.
- `infrastructure/` — Nginx (reverse proxy), Prometheus, Grafana, Loki configs.
- `docker-compose.yml` — full stack: `postgres` (16), `redis` (7), `minio`, `backend`, `frontend`, `nginx` (binds `:80` publicly; everything else binds to `127.0.0.1`).
- `IMPLEMENTATION_PLAN.md` — the source of truth for what's being built. 6 sprints; Sprint 1 (infra + Nest bootstrap) is done, Sprints 2–6 not started.

## Common commands

All Docker commands run from repo root. Backend npm commands run inside `backend/`.

```bash
# Stack lifecycle
docker compose up -d                                # bring up everything
docker compose logs -f backend frontend nginx
docker compose down                                 # stop, keep volumes
docker compose down -v                              # stop AND destroy data

# Backend (inside backend/)
npm run start:dev                                   # nest watch mode
npm run build && npm run start:prod
npm run lint                                        # eslint --fix
npm test                                            # jest, *.spec.ts under src/
npm test -- path/to/file.spec.ts                    # single file
npm test -- -t "test name pattern"                  # single test by name
npm run test:e2e                                    # uses test/jest-e2e.json
npm run test:cov

# Frontend (inside frontend/)
npm run dev
npm run build
npm run lint

# Prisma — DATABASE_URL is required on the CLI when running outside Docker
cd backend
DATABASE_URL="postgresql://bankhoahoc:changeme_postgres_dev@localhost:5432/bankhoahoc?schema=public" \
  npx prisma migrate dev --name <name>
# Production deploy (inside container):
docker compose run --rm backend npx prisma migrate deploy
```

Health endpoints (via nginx on `:80`): `/api/health`, `/api/health/db`, `/api/health/redis`, `/metrics`.

## Architecture notes that aren't obvious from a single file

**Two URL conventions for the backend.** Outside Docker (Prisma CLI, local debugging) use `localhost:5432` / `redis:6379` on the host. Inside the Docker network the service names are `postgres`, `redis`, `minio` — `docker-compose.yml` overrides `DATABASE_URL` / `REDIS_URL` / `MINIO_ENDPOINT` from `.env` to use those names. When you edit `.env`, expect it to be the host-side values; the compose file rewrites them for containers.

**Global Nest configuration in `app.module.ts`.** `ConfigModule` is global with a Joi schema (`src/config/env.validation.ts`) that hard-fails boot if required env is missing. `ThrottlerGuard` is wired as `APP_GUARD` (default 60 req/min). `ScheduleModule` and `PrometheusModule` (with default metrics) are also global. Adding a feature module: register it in `app.module.ts`; don't re-import the global ones.

**Validation pipe is strict** (`main.ts`): `whitelist: true, forbidNonWhitelisted: true, transform: true`. DTOs must use `class-validator` decorators — unknown fields are rejected, not silently dropped.

**Global prefix `/api` with `/metrics` excluded** (`main.ts`). Don't add routes under `/metrics`; don't expect plain `/health` to work — it's `/api/health`. Nginx `dev.conf` matches this exactly.

**Prisma schema is the database contract** (`backend/prisma/schema.prisma`). 14 models + 6 enums (Role, OrderStatus, PaymentProvider, MembershipTier, MembershipStatus, LessonType) covering users, courses, lessons, enrollments, orders, payments, membership plans, coupons. After editing run `prisma migrate dev` to produce a migration in `backend/prisma/migrations/`; never hand-edit applied migrations.

**Nginx is the only public ingress.** It listens on `:80` and proxies `/api/` → backend, `/metrics` → backend, `/` → frontend. All other services bind to `127.0.0.1` only. When testing locally, hit `http://localhost`, not the service ports directly, unless you're bypassing nginx intentionally.

**Helmet + CORS + cookie-parser** are set up in `main.ts`. CORS origin reads `FRONTEND_URL` and has `credentials: true` — auth will rely on cookies, not Authorization headers (see IMPLEMENTATION_PLAN.md §7).

## Frontend — read this before editing

`frontend/AGENTS.md` says: **this Next.js (16.2) has breaking changes from training-data versions**. Before writing Next.js code, read the relevant guide in `frontend/node_modules/next/dist/docs/` and heed deprecation notices. Don't assume App Router APIs match what you remember.

## Working with the implementation plan

`IMPLEMENTATION_PLAN.md` is the spec — it has the database schema, module breakdowns, payment flow details, and Definition-of-Done per sprint. When a task is ambiguous, check there first instead of guessing. README's "Tiến độ Sprint" section reflects current progress; update it when a sprint completes.

## Language

Project documentation, commit-style notes, and many in-code comments are in **Vietnamese**. Keep that convention — don't translate existing Vietnamese strings to English unless asked.
