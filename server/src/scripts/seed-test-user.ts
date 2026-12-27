import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

import { hashPassword } from '../utils/auth';
import * as schema from '../database/schema';

const TEST_EMAIL = 'test@test.com';
const TEST_NAME = 'Test User';
const TEST_PASSWORD = 'Qwerty123';

async function main() {
    const connectionString =
        process.env.DATABASE_URL ||
        'postgresql://autowiki_user:autowiki_pass@localhost:5432/autowiki_db';
    const pool = new Pool({ connectionString });
    const db = drizzle(pool, { schema });

    try {
        const [existing] = await db
            .select({ id: schema.users.id })
            .from(schema.users)
            .where(eq(schema.users.email, TEST_EMAIL))
            .limit(1);

        if (existing) {
            console.log(`Test user already exists: ${TEST_EMAIL}`);
            return;
        }

        await db.insert(schema.users).values({
            email: TEST_EMAIL,
            name: TEST_NAME,
            passwordHash: hashPassword(TEST_PASSWORD),
        });

        console.log(`Created test user: ${TEST_EMAIL}`);
    } finally {
        await pool.end();
    }
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});
