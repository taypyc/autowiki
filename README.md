# AutoWiki

Small car catalog / wiki where you can browse models and leave nested comments on each car page. Starts with a few preloaded vehicles and has a script to pull more from Wikidata/Wikipedia.

Built with React + Vite + Tailwind + Zustand on the client, NestJS + Drizzle on the server, and Postgres.

## Docker

Fastest way to run everything:

```bash
docker compose up --build
```

Web application will be at `http://localhost:3000`, API at `http://localhost:4000/api`, Postgres on `5432` (default creds are in `.env.example`).

Stop it with `docker compose down`.

## Local dev (npm)

Needs Node 22+ and Postgres running somewhere. If you don't have local Postgres, just spin up the DB container:

```bash
docker compose up -d postgres
npm install
npm run dev
```

Vite runs on `http://localhost:5173` and proxies `/api` to `localhost:4000`.
If your DB creds are different from `.env.example`, export `DATABASE_URL` first:

```bash
export DATABASE_URL="postgresql://autowiki_user:autowiki_pass@localhost:5432/autowiki_db"
```

## Pulling more cars from Wikidata

The API seeds a handful of cars on first boot automatically. To grab more from Wikidata + Wikipedia:

```bash
npm run db:seed:wikidata --workspace=server -- --limit=50
```

`--limit` defaults to 30 (max 200). Safe to re-run, it deduplicates by Wikidata QID / slug.

## Drizzle Studio

To poke around the local DB in a browser:

```bash
npm run db:studio --workspace=server
```

Uses `DATABASE_URL` (or falls back to the local defaults) and opens on `https://local.drizzle.studio`.
