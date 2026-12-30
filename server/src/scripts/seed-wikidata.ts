import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

import * as schema from '../database/schema';
import { syncWikidataVehicles } from '../vehicles/wikidata-sync';

async function main() {
    const limitArg = process.argv.find((arg) => arg.startsWith('--limit='));
    const limit = Math.min(
        Math.max(Number(limitArg?.split('=')[1]) || 30, 1),
        200
    );

    const connectionString =
        process.env.DATABASE_URL ||
        'postgresql://autowiki_user:autowiki_pass@localhost:5432/autowiki_db';

    const pool = new Pool({ connectionString });
    const db = drizzle(pool, { schema });

    try {
        console.log(`Querying Wikidata SPARQL for up to ${limit} vehicles...`);
        const result = await syncWikidataVehicles(db, limit);
        console.log(
            `Done. Fetched ${result.fetched} candidate rows, processed ${result.processed} vehicle records from Wikidata.`
        );
    } finally {
        await pool.end();
    }
}

main().catch((err) => {
    console.error('Wikidata seed failed:', err);
    process.exit(1);
});
