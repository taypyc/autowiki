import { defineConfig } from 'drizzle-kit';

export default defineConfig({
    schema: './src/database/schema.ts',
    out: './drizzle',
    dialect: 'postgresql',
    dbCredentials: {
        url:
            process.env.DATABASE_URL ||
            'postgresql://autowiki_user:autowiki_pass@localhost:5432/autowiki_db',
    },
});
