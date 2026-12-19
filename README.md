# AutoWiki

An automotive catalog and wiki with threaded comments on each vehicle page. It comes preloaded with a starter set of cars and can pull more entries from Wikidata and Wikipedia.

Stack: React + Vite + Tailwind + Zustand + React Router (`client/`), NestJS + Drizzle ORM (`server/`), and PostgreSQL.

## Run with Docker

```bash
docker compose up --build
```

- Web app: `http://localhost:3000`
- API: `http://localhost:4000/api`
- PostgreSQL: `localhost:5432` (defaults in `.env.example`)

To stop and remove containers:

```bash
docker compose down
```

## Run locally with npm

Requires Node.js 22+ and a running PostgreSQL instance.

1. Start PostgreSQL (either your local Postgres or just the DB container):

```bash
docker compose up -d postgres
```

2. Install dependencies and start both `client` and `server`:

```bash
npm install
npm run dev
```

- Client (Vite): `http://localhost:5173` (proxies `/api` to `localhost:4000`)
- API (NestJS): `http://localhost:4000/api`

If your Postgres credentials differ from `.env.example`, set `DATABASE_URL` before running the server:

```bash
export DATABASE_URL="postgresql://autowiki_user:autowiki_pass@localhost:5432/autowiki_db"
```

## Seed vehicles from Wikidata

On first start, the API inserts a small built-in catalog automatically. To import more vehicles live from Wikidata SPARQL and Wikipedia summaries:

```bash
npm run db:seed:wikidata --workspace=server -- --limit=50
```

- `--limit` is optional (defaults to `30`, capped at `200`).
- The script matches existing records by Wikidata QID / slug, so it is safe to run multiple times.
- Make sure PostgreSQL is running and `DATABASE_URL` is set if you are not using the default local connection string.
