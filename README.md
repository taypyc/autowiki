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
npm run dev
```

Client: `http://localhost:5173` | API: `http://localhost:4000/api`

## DB scripts

```bash
# Import cars from Wikidata (--limit default 30, max 200)
npm run db:seed:wikidata --workspace=server -- --limit=50

# Seed 10 comments for a vehicle (use slug from /vehicles/<slug>)
npm run db:seed:comments --workspace=server -- <vehicle-slug>

# Open Drizzle Studio (https://local.drizzle.studio)
npm run db:studio --workspace=server
```
