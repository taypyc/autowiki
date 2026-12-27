import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

import type { DrizzleDb } from './database.types';
import * as schema from './schema';

@Injectable()
export class DatabaseService implements OnModuleDestroy {
    private readonly pool: Pool;
    public readonly db: DrizzleDb;

    constructor() {
        const isProd =
            process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
        const connectionString = process.env.DATABASE_URL;
        if (!connectionString && isProd) {
            throw new Error('DATABASE_URL environment variable is required.');
        }

        this.pool = new Pool({
            connectionString:
                connectionString ||
                'postgresql://autowiki_user:autowiki_pass@localhost:5432/autowiki_db',
            max: process.env.VERCEL ? 3 : 10,
            idleTimeoutMillis: 10000,
            connectionTimeoutMillis: 10000,
        });
        this.pool.on('error', (err) => {
            console.error('Postgres pool error:', err.message);
        });
        this.db = drizzle(this.pool, { schema });
    }

    async onModuleDestroy(): Promise<void> {
        await this.pool.end();
    }
}
