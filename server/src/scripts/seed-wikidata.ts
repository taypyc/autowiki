import { and, eq, or } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

import * as schema from '../database/schema';

const USER_AGENT =
    'AutoWiki/1.0 (https://github.com/taypyc/My-Comments-App; open-data-etl)';

const slugify = (input: string): string =>
    input
        .toLowerCase()
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 120);

interface SparqlBinding {
    vehicle: { value: string };
    vehicleLabel: { value: string };
    make: { value: string };
    makeLabel: { value: string };
    countryLabel?: { value: string };
    inception?: { value: string };
    discontinued?: { value: string };
    image?: { value: string };
    article?: { value: string };
}

interface WikipediaSummary {
    extract?: string;
    thumbnail?: { source?: string };
    content_urls?: { desktop?: { page?: string } };
}

const extractQid = (uri: string): string => uri.split('/').pop() ?? uri;

const extractYear = (isoDate?: string): number | null => {
    if (!isoDate) return null;
    const match = isoDate.match(/^(\d{4})/);
    return match ? Number(match[1]) : null;
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const RETRYABLE_STATUSES = new Set([429, 502, 503, 504]);

async function fetchWikidataVehicles(limit: number): Promise<SparqlBinding[]> {
    const query = `
SELECT DISTINCT ?vehicle ?vehicleLabel ?make ?makeLabel ?countryLabel ?inception ?discontinued ?image ?article WHERE {
  ?vehicle wdt:P31 wd:Q3231690 ;
           wdt:P176 ?make .
  OPTIONAL { ?make wdt:P17 ?country . }
  OPTIONAL { ?vehicle wdt:P571 ?inception . }
  OPTIONAL { ?vehicle wdt:P2669 ?discontinued . }
  OPTIONAL { ?vehicle wdt:P18 ?image . }
  OPTIONAL {
    ?article schema:about ?vehicle ;
             schema:isPartOf <https://en.wikipedia.org/> .
  }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
LIMIT ${limit}
`;

    const url = `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(query)}`;
    const maxAttempts = 3;

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
        const res = await fetch(url, {
            headers: {
                Accept: 'application/sparql-results+json',
                'User-Agent': USER_AGENT,
            },
        });

        if (res.ok) {
            const json = (await res.json()) as {
                results: { bindings: SparqlBinding[] };
            };
            return json.results.bindings;
        }

        if (RETRYABLE_STATUSES.has(res.status) && attempt < maxAttempts) {
            const delayMs = attempt * 2000;
            console.warn(
                `Wikidata SPARQL returned ${res.status} (attempt ${attempt}/${maxAttempts}), retrying in ${delayMs}ms...`
            );
            await sleep(delayMs);
            continue;
        }

        throw new Error(`Wikidata SPARQL request failed (${res.status})`);
    }

    throw new Error('Wikidata SPARQL request failed after retries');
}

async function fetchWikipediaSummary(
    articleUrl?: string
): Promise<WikipediaSummary | null> {
    if (!articleUrl) return null;
    const title = articleUrl.split('/wiki/')[1];
    if (!title) return null;

    const res = await fetch(
        `https://en.wikipedia.org/api/rest_v1/page/summary/${title}`,
        {
            headers: {
                Accept: 'application/json',
                'User-Agent': USER_AGENT,
            },
        }
    );

    if (!res.ok) return null;
    return (await res.json()) as WikipediaSummary;
}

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
        const bindings = await fetchWikidataVehicles(limit);
        console.log(`Fetched ${bindings.length} candidate rows from Wikidata.`);

        let upserted = 0;

        for (const row of bindings) {
            const makeQid = extractQid(row.make.value);
            const vehicleQid = extractQid(row.vehicle.value);
            const makeName = row.makeLabel.value.trim();
            const vehicleName = row.vehicleLabel.value.trim();

            if (
                !makeName ||
                !vehicleName ||
                makeName === makeQid ||
                vehicleName === vehicleQid
            ) {
                continue;
            }

            const makeSlug = slugify(makeName);
            const cleanedModelName =
                vehicleName
                    .replace(new RegExp(`^${makeName}\\s+`, 'i'), '')
                    .trim() || vehicleName;
            const modelSlug = slugify(cleanedModelName) || vehicleQid.toLowerCase();
            const genSlug = slugify(`${makeSlug}-${modelSlug}-${vehicleQid}`);

            const wikiSummary = await fetchWikipediaSummary(row.article?.value);

            let [makeRow] = await db
                .select()
                .from(schema.makes)
                .where(
                    or(
                        eq(schema.makes.wikidataQid, makeQid),
                        eq(schema.makes.slug, makeSlug)
                    )
                )
                .limit(1);

            if (!makeRow) {
                [makeRow] = await db
                    .insert(schema.makes)
                    .values({
                        slug: makeSlug,
                        name: makeName,
                        country: row.countryLabel?.value ?? null,
                        wikidataQid: makeQid,
                        sourceLicense: 'CC0',
                    })
                    .returning();
            } else if (!makeRow.country && row.countryLabel?.value) {
                [makeRow] = await db
                    .update(schema.makes)
                    .set({ country: row.countryLabel.value })
                    .where(eq(schema.makes.id, makeRow.id))
                    .returning();
            }

            let [modelRow] = await db
                .select()
                .from(schema.models)
                .where(
                    or(
                        eq(schema.models.wikidataQid, vehicleQid),
                        and(
                            eq(schema.models.makeId, makeRow.id),
                            eq(schema.models.slug, modelSlug)
                        )
                    )
                )
                .limit(1);

            if (!modelRow) {
                [modelRow] = await db
                    .insert(schema.models)
                    .values({
                        makeId: makeRow.id,
                        slug: modelSlug,
                        name: cleanedModelName,
                        wikidataQid: vehicleQid,
                        wikipediaUrl: row.article?.value ?? null,
                        sourceLicense: 'CC0 / CC BY-SA 4.0',
                    })
                    .returning();
            } else if (!modelRow.wikipediaUrl && row.article?.value) {
                [modelRow] = await db
                    .update(schema.models)
                    .set({ wikipediaUrl: row.article.value })
                    .where(eq(schema.models.id, modelRow.id))
                    .returning();
            }

            const yearStart = extractYear(row.inception?.value);
            const yearEnd = extractYear(row.discontinued?.value);
            const wikipediaUrl =
                wikiSummary?.content_urls?.desktop?.page ??
                row.article?.value ??
                null;

            let [genRow] = await db
                .select()
                .from(schema.generations)
                .where(
                    or(
                        eq(schema.generations.wikidataQid, vehicleQid),
                        eq(schema.generations.slug, genSlug)
                    )
                )
                .limit(1);

            if (!genRow) {
                [genRow] = await db
                    .insert(schema.generations)
                    .values({
                        modelId: modelRow.id,
                        slug: genSlug,
                        name: vehicleName,
                        yearStart,
                        yearEnd,
                        summary: wikiSummary?.extract ?? null,
                        wikidataQid: vehicleQid,
                        wikipediaUrl,
                        source: 'wikidata+wikipedia',
                        sourceLicense: 'CC0 / CC BY-SA 4.0',
                        attributionText: row.article?.value
                            ? `Structured data from Wikidata (${vehicleQid}, CC0); summary from Wikipedia (${row.article.value}, CC BY-SA 4.0).`
                            : `Structured data from Wikidata (${vehicleQid}, CC0).`,
                    })
                    .returning();
            } else {
                [genRow] = await db
                    .update(schema.generations)
                    .set({
                        yearStart: genRow.yearStart ?? yearStart,
                        yearEnd: genRow.yearEnd ?? yearEnd,
                        summary: genRow.summary ?? wikiSummary?.extract ?? null,
                        wikipediaUrl: genRow.wikipediaUrl ?? wikipediaUrl,
                    })
                    .where(eq(schema.generations.id, genRow.id))
                    .returning();
            }

            const imageUrl =
                wikiSummary?.thumbnail?.source ?? row.image?.value ?? null;
            if (imageUrl) {
                const existingMedia = await db
                    .select({ id: schema.vehicleMedia.id })
                    .from(schema.vehicleMedia)
                    .where(eq(schema.vehicleMedia.generationId, genRow.id))
                    .limit(1);

                if (existingMedia.length === 0) {
                    await db.insert(schema.vehicleMedia).values({
                        generationId: genRow.id,
                        imageUrl,
                        thumbUrl: wikiSummary?.thumbnail?.source ?? null,
                        caption: `${vehicleName} (Wikimedia Commons)`,
                        license: 'CC BY-SA 4.0 (see Wikimedia Commons)',
                        sourceUrl: row.image?.value ?? row.article?.value ?? null,
                        isPrimary: true,
                    });
                }
            }

            upserted += 1;
        }

        console.log(`Done. Processed ${upserted} vehicle records from Wikidata.`);
    } finally {
        await pool.end();
    }
}

main().catch((err) => {
    console.error('Wikidata seed failed:', err);
    process.exit(1);
});
