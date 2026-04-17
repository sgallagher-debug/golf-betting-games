# Golf Betting Games App

## Overview

A mobile-first golf betting app where groups of golfers can set up rounds, choose betting games, track scores hole by hole, and see live payouts and final settlement. Built as a pnpm workspace monorepo.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite (artifacts/golf-app) — mobile-first, bottom nav, wouter routing
- **API framework**: Express 5 (artifacts/api-server)
- **Database**: PostgreSQL + Drizzle ORM (lib/db)
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec in lib/api-spec)
- **Build**: esbuild (CJS bundle)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally
- `pnpm --filter @workspace/scripts run seed` — seed database with sample data

## App Screens

- `/` — Home: Start new round, resume active rounds, past rounds
- `/players` — Player roster and management
- `/players/:id` — Player profile with lifetime stats
- `/rounds/new` — Multi-step round setup wizard (course, players, games, stakes)
- `/rounds/:id` — Hole-by-hole score entry (mobile-optimized, large touch targets)
- `/rounds/:id/standings` — Live betting dashboard
- `/rounds/:id/settlement` — Final settlement screen
- `/rules` — Game rules reference library

## Betting Games Supported (MVP)

Nassau, Skins, Match Play, Best Ball, Dots/Junk, Quota, Stroke Play

Rules engine lives in `artifacts/api-server/src/lib/rules/` — one module per game type plus an `engine.ts` orchestrator.

## Database Connection

The database connection auto-detects remote vs local:
- **Replit built-in DB** (localhost): SSL disabled — works out of the box
- **Supabase or any remote Postgres**: SSL enabled automatically (`rejectUnauthorized: false`)

To swap in Supabase: update the `DATABASE_URL` secret to your Supabase connection string. No code changes needed.

## Data Model

players, courses, course_holes, rounds, round_players, games (with settings_json), hole_scores, game_events (junk/dots), settlements

See `lib/api-spec/openapi.yaml` for the full API contract.
See `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
