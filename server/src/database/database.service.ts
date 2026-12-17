import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Pool, QueryResult, QueryResultRow } from 'pg';

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
    private readonly pool: Pool;

    constructor() {
        const connectionString =
            process.env.DATABASE_URL ||
            'postgresql://comments_user:comments_pass@localhost:5432/comments_db';

        this.pool = new Pool({ connectionString });
    }

    async onModuleInit(): Promise<void> {
        await this.pool.query(`
            CREATE TABLE IF NOT EXISTS comments (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                parent_id UUID NULL REFERENCES comments(id) ON DELETE CASCADE,
                author VARCHAR(100) NOT NULL,
                email VARCHAR(255) NOT NULL,
                home_page TEXT NULL,
                title TEXT NOT NULL,
                votes INTEGER NOT NULL DEFAULT 0,
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            );
        `);

        await this.pool.query(`
            CREATE INDEX IF NOT EXISTS idx_comments_parent_id ON comments(parent_id);
        `);

        await this.pool.query(`
            CREATE INDEX IF NOT EXISTS idx_comments_created_at ON comments(created_at DESC);
        `);
    }

    async onModuleDestroy(): Promise<void> {
        await this.pool.end();
    }

    query<T extends QueryResultRow = QueryResultRow>(
        text: string,
        params?: unknown[]
    ): Promise<QueryResult<T>> {
        return this.pool.query<T>(text, params);
    }
}
