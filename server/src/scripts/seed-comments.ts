import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

import * as schema from '../database/schema';

interface SeedComment {
    author: string;
    email: string;
    homePage?: string;
    title: string;
    votes: number;
    hoursAgo: number;
    replyToIndex?: number;
}

const SAMPLE_COMMENTS: SeedComment[] = [
    {
        author: 'alexk',
        email: 'alex.k@mail.test',
        homePage: 'https://alexgarage.example.com',
        title: 'Test drove one last weekend, way more planted on highway curves than I expected.',
        votes: 11,
        hoursAgo: 96,
    },
    {
        author: 'olena88',
        email: 'olena88@mail.test',
        title: 'Owned one for three years now. Regular oil changes and zero unexpected repairs so far.',
        votes: 9,
        hoursAgo: 84,
    },
    {
        author: 'dmytroR',
        email: 'dmytro@mail.test',
        title: 'Same experience here, just keep an eye on brake pads if you drive mostly in the city.',
        votes: 6,
        hoursAgo: 80,
        replyToIndex: 1,
    },
    {
        author: 'garageNote',
        email: 'notes@mail.test',
        homePage: 'https://garagenotes.example.com',
        title: 'Parts availability is pretty decent, even OEM suspension bushings are easy to find.',
        votes: 7,
        hoursAgo: 68,
    },
    {
        author: 'markoV',
        email: 'marko@mail.test',
        title: 'Road noise at 120 km/h is a bit noticeable on rough asphalt, quieter tires help a lot.',
        votes: 5,
        hoursAgo: 55,
    },
    {
        author: 'irinaM',
        email: 'irina@mail.test',
        title: 'Really like the dashboard layout on this generation, physical buttons for climate control are a huge plus.',
        votes: 8,
        hoursAgo: 42,
    },
    {
        author: 'carMarket',
        email: 'market@mail.test',
        title: 'Used prices have held up surprisingly well over the past couple of years.',
        votes: 10,
        hoursAgo: 29,
    },
    {
        author: 'tomasz91',
        email: 'tomasz@mail.test',
        title: 'Clean low-mileage examples sell within a few days here.',
        votes: 4,
        hoursAgo: 22,
        replyToIndex: 6,
    },
    {
        author: 'specCheck',
        email: 'specs@mail.test',
        title: 'Would be nice to also list trunk capacity and tire sizes in the specs table.',
        votes: 3,
        hoursAgo: 12,
    },
    {
        author: 'nikolai',
        email: 'nikolai@mail.test',
        title: 'Solid all-rounder, easy to live with every day.',
        votes: 2,
        hoursAgo: 3,
    },
];

async function main() {
    const slug = process.argv[2]?.replace(/^--slug=/, '').trim();
    if (!slug) {
        console.error(
            'Usage: npm run db:seed:comments --workspace=server -- <vehicle-slug>'
        );
        process.exit(1);
    }

    const connectionString =
        process.env.DATABASE_URL ||
        'postgresql://autowiki_user:autowiki_pass@localhost:5432/autowiki_db';

    const pool = new Pool({ connectionString });
    const db = drizzle(pool, { schema });

    try {
        const [generation] = await db
            .select({ id: schema.generations.id, name: schema.generations.name })
            .from(schema.generations)
            .where(eq(schema.generations.slug, slug))
            .limit(1);

        if (!generation) {
            throw new Error(`Vehicle generation with slug "${slug}" not found.`);
        }

        const insertedIds: string[] = [];
        const now = Date.now();

        for (const item of SAMPLE_COMMENTS) {
            const parentId =
                item.replyToIndex !== undefined
                    ? insertedIds[item.replyToIndex] ?? null
                    : null;

            const [created] = await db
                .insert(schema.comments)
                .values({
                    entityType: 'generation',
                    entityId: generation.id,
                    parentId,
                    author: item.author,
                    email: item.email,
                    homePage: item.homePage ?? null,
                    title: item.title,
                    votes: item.votes,
                    createdAt: new Date(now - item.hoursAgo * 60 * 60 * 1000),
                })
                .returning({ id: schema.comments.id });

            insertedIds.push(created.id);
        }

        console.log(
            `Seeded ${insertedIds.length} comments for "${generation.name}" (${slug}).`
        );
    } finally {
        await pool.end();
    }
}

main().catch((err) => {
    console.error('Comment seed failed:', err);
    process.exit(1);
});
