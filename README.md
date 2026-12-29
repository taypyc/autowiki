# AutoWiki

Car catalog with comments per model.
React, Vite, Tailwind, Zustand, NestJS, Drizzle, Postgres.

## Docker

```bash
docker compose up --build
```

Web: `http://localhost:3000` | API: `http://localhost:4000/api` | Postgres: `localhost:5432` (`.env.example`)

## Local dev

Requires Node 22+ and Postgres.

```bash
docker compose up -d postgres
npm install
npm run db:push --workspace=server
npm run dev
```

Client: `http://localhost:5173` | API: `http://localhost:4000/api`

## Auth

JWT auth (HS256, 7-day token) via `POST /api/auth/signup`, `POST /api/auth/signin`, and `GET /api/auth/me`.
Set `JWT_SECRET` in `.env` for production.

Test user (run `npm run db:seed:user --workspace=server`):
- Login: `test@test.com`
- Password: `Qwerty123`

## DB scripts

```bash
# Sync schema.ts to Postgres (dev)
npm run db:push --workspace=server

# Import cars from Wikidata (--limit default 30, max 200)
npm run db:seed:wikidata --workspace=server -- --limit=50

# Seed 10 comments for a vehicle (use slug from /vehicles/<slug>)
npm run db:seed:comments --workspace=server -- <vehicle-slug>

# Create test user (test@test.com / Qwerty123)
npm run db:seed:user --workspace=server

# Open Drizzle Studio (https://local.drizzle.studio)
npm run db:studio --workspace=server
```

## Load test

```bash
# Default: http://localhost:4000, 20 connections, 15s
npm run test:load

# Custom target, connections, and duration
npm run test:load -- --url=https://autowiki-global.vercel.app -c 30 -d 20
```
