import { Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import { and, asc, desc, eq, ilike, or, sql } from 'drizzle-orm';

import { DatabaseService } from '../database/database.service';
import {
    comments,
    generations,
    makes,
    models,
    vehicleMedia,
} from '../database/schema';
import { CURATED_OPEN_VEHICLES } from './curated-seed.data';
import {
    MakeSummary,
    VehicleDetail,
    VehiclesListResponse,
    WikiStats,
} from './vehicles.types';

export interface ListVehiclesQuery {
    q?: string;
    make?: string;
    fuelType?: string;
    bodyStyle?: string;
    limit?: number;
    offset?: number;
}

@Injectable()
export class VehiclesService implements OnModuleInit {
    constructor(private readonly database: DatabaseService) {}

    async onModuleInit(): Promise<void> {
        if (process.env.VERCEL) {
            return;
        }
        await this.seedCuratedIfEmpty();
    }

    async seedCuratedIfEmpty(): Promise<number> {
        const [{ count }] = await this.database.db
            .select({ count: sql<number>`count(*)::int` })
            .from(makes);

        if (count > 0) {
            return 0;
        }

        let insertedGenerations = 0;

        for (const item of CURATED_OPEN_VEHICLES) {
            const [makeRow] = await this.database.db
                .insert(makes)
                .values(item.make)
                .onConflictDoUpdate({
                    target: makes.slug,
                    set: {
                        name: item.make.name,
                        country: item.make.country,
                        foundedYear: item.make.foundedYear,
                        summary: item.make.summary,
                        wikidataQid: item.make.wikidataQid,
                        wikipediaUrl: item.make.wikipediaUrl,
                    },
                })
                .returning();

            const [modelRow] = await this.database.db
                .insert(models)
                .values({
                    ...item.model,
                    makeId: makeRow.id,
                })
                .onConflictDoUpdate({
                    target: [models.makeId, models.slug],
                    set: {
                        name: item.model.name,
                        bodyStyle: item.model.bodyStyle,
                        segment: item.model.segment,
                        summary: item.model.summary,
                        wikidataQid: item.model.wikidataQid,
                        wikipediaUrl: item.model.wikipediaUrl,
                    },
                })
                .returning();

            const [genRow] = await this.database.db
                .insert(generations)
                .values({
                    ...item.generation,
                    modelId: modelRow.id,
                })
                .onConflictDoUpdate({
                    target: generations.slug,
                    set: {
                        name: item.generation.name,
                        yearStart: item.generation.yearStart,
                        yearEnd: item.generation.yearEnd,
                        bodyStyle: item.generation.bodyStyle,
                        fuelType: item.generation.fuelType,
                        powerKw: item.generation.powerKw,
                        co2Gkm: item.generation.co2Gkm,
                        summary: item.generation.summary,
                        specs: item.generation.specs,
                        wikidataQid: item.generation.wikidataQid,
                        wikipediaUrl: item.generation.wikipediaUrl,
                        source: item.generation.source,
                        sourceLicense: item.generation.sourceLicense,
                        attributionText: item.generation.attributionText,
                    },
                })
                .returning();

            if (item.media) {
                const existingMedia = await this.database.db
                    .select({ id: vehicleMedia.id })
                    .from(vehicleMedia)
                    .where(eq(vehicleMedia.generationId, genRow.id))
                    .limit(1);

                if (existingMedia.length === 0) {
                    await this.database.db.insert(vehicleMedia).values({
                        ...item.media,
                        generationId: genRow.id,
                        isPrimary: true,
                    });
                }
            }

            insertedGenerations += 1;
        }

        return insertedGenerations;
    }

    async getStats(): Promise<WikiStats> {
        const [[makeCount], [modelCount], [genCount], [commentCount]] =
            await Promise.all([
                this.database.db
                    .select({ count: sql<number>`count(*)::int` })
                    .from(makes),
                this.database.db
                    .select({ count: sql<number>`count(*)::int` })
                    .from(models),
                this.database.db
                    .select({ count: sql<number>`count(*)::int` })
                    .from(generations),
                this.database.db
                    .select({ count: sql<number>`count(*)::int` })
                    .from(comments),
            ]);

        return {
            makes: makeCount.count,
            models: modelCount.count,
            generations: genCount.count,
            comments: commentCount.count,
        };
    }

    async listMakes(): Promise<MakeSummary[]> {
        const rows = await this.database.db
            .select({
                id: makes.id,
                slug: makes.slug,
                name: makes.name,
                country: makes.country,
                foundedYear: makes.foundedYear,
                wikidataQid: makes.wikidataQid,
                wikipediaUrl: makes.wikipediaUrl,
                generationCount: sql<number>`count(${generations.id})::int`,
            })
            .from(makes)
            .leftJoin(models, eq(models.makeId, makes.id))
            .leftJoin(generations, eq(generations.modelId, models.id))
            .groupBy(makes.id)
            .orderBy(asc(makes.name));

        return rows;
    }

    async listVehicles(
        query: ListVehiclesQuery
    ): Promise<VehiclesListResponse> {
        const limit = Math.min(Math.max(Number(query.limit) || 24, 1), 100);
        const offset = Math.max(Number(query.offset) || 0, 0);

        const conditions = [];

        if (query.make?.trim()) {
            conditions.push(eq(makes.slug, query.make.trim().toLowerCase()));
        }
        if (query.fuelType?.trim()) {
            conditions.push(eq(generations.fuelType, query.fuelType.trim()));
        }
        if (query.bodyStyle?.trim()) {
            conditions.push(eq(generations.bodyStyle, query.bodyStyle.trim()));
        }
        if (query.q?.trim()) {
            const pattern = `%${query.q.trim()}%`;
            conditions.push(
                or(
                    ilike(makes.name, pattern),
                    ilike(models.name, pattern),
                    ilike(generations.name, pattern),
                    ilike(generations.summary, pattern),
                    ilike(generations.wikidataQid, pattern)
                )
            );
        }

        const whereClause =
            conditions.length > 0 ? and(...conditions) : undefined;

        const [rows, [countRow], fuelRows, bodyRows] = await Promise.all([
            this.database.db
                .select({
                    id: generations.id,
                    slug: generations.slug,
                    name: generations.name,
                    makeId: makes.id,
                    makeSlug: makes.slug,
                    makeName: makes.name,
                    makeCountry: makes.country,
                    modelId: models.id,
                    modelSlug: models.slug,
                    modelName: models.name,
                    yearStart: generations.yearStart,
                    yearEnd: generations.yearEnd,
                    bodyStyle: generations.bodyStyle,
                    fuelType: generations.fuelType,
                    powerKw: generations.powerKw,
                    co2Gkm: generations.co2Gkm,
                    summary: generations.summary,
                    wikidataQid: generations.wikidataQid,
                    wikipediaUrl: generations.wikipediaUrl,
                    source: generations.source,
                    sourceLicense: generations.sourceLicense,
                    primaryImageUrl: sql<string | null>`(
                        SELECT vm.image_url
                        FROM vehicle_media vm
                        WHERE vm.generation_id = ${generations.id}
                        ORDER BY vm.is_primary DESC, vm.created_at ASC
                        LIMIT 1
                    )`,
                    commentCount: sql<number>`(
                        SELECT count(*)::int
                        FROM comments c
                        WHERE c.entity_type = 'generation'
                          AND c.entity_id = ${generations.id}
                    )`,
                })
                .from(generations)
                .innerJoin(models, eq(generations.modelId, models.id))
                .innerJoin(makes, eq(models.makeId, makes.id))
                .where(whereClause)
                .orderBy(asc(makes.name), asc(models.name), desc(generations.yearStart))
                .limit(limit)
                .offset(offset),
            this.database.db
                .select({ count: sql<number>`count(*)::int` })
                .from(generations)
                .innerJoin(models, eq(generations.modelId, models.id))
                .innerJoin(makes, eq(models.makeId, makes.id))
                .where(whereClause),
            this.database.db
                .selectDistinct({ fuelType: generations.fuelType })
                .from(generations)
                .orderBy(asc(generations.fuelType)),
            this.database.db
                .selectDistinct({ bodyStyle: generations.bodyStyle })
                .from(generations)
                .orderBy(asc(generations.bodyStyle)),
        ]);

        return {
            items: rows,
            total: countRow.count,
            facets: {
                fuelTypes: fuelRows
                    .map((r) => r.fuelType)
                    .filter((v): v is string => Boolean(v)),
                bodyStyles: bodyRows
                    .map((r) => r.bodyStyle)
                    .filter((v): v is string => Boolean(v)),
            },
        };
    }

    async getVehicleBySlug(slug: string): Promise<VehicleDetail> {
        const [row] = await this.database.db
            .select({
                id: generations.id,
                slug: generations.slug,
                name: generations.name,
                makeId: makes.id,
                makeSlug: makes.slug,
                makeName: makes.name,
                makeCountry: makes.country,
                modelId: models.id,
                modelSlug: models.slug,
                modelName: models.name,
                yearStart: generations.yearStart,
                yearEnd: generations.yearEnd,
                bodyStyle: generations.bodyStyle,
                fuelType: generations.fuelType,
                powerKw: generations.powerKw,
                co2Gkm: generations.co2Gkm,
                summary: generations.summary,
                specs: generations.specs,
                wikidataQid: generations.wikidataQid,
                wikipediaUrl: generations.wikipediaUrl,
                source: generations.source,
                sourceLicense: generations.sourceLicense,
                attributionText: generations.attributionText,
                commentCount: sql<number>`(
                    SELECT count(*)::int
                    FROM comments c
                    WHERE c.entity_type = 'generation'
                      AND c.entity_id = ${generations.id}
                )`,
            })
            .from(generations)
            .innerJoin(models, eq(generations.modelId, models.id))
            .innerJoin(makes, eq(models.makeId, makes.id))
            .where(eq(generations.slug, slug))
            .limit(1);

        if (!row) {
            throw new NotFoundException(`Vehicle "${slug}" not found.`);
        }

        const [media, siblings] = await Promise.all([
            this.database.db
                .select({
                    id: vehicleMedia.id,
                    imageUrl: vehicleMedia.imageUrl,
                    thumbUrl: vehicleMedia.thumbUrl,
                    caption: vehicleMedia.caption,
                    author: vehicleMedia.author,
                    license: vehicleMedia.license,
                    sourceUrl: vehicleMedia.sourceUrl,
                    isPrimary: vehicleMedia.isPrimary,
                })
                .from(vehicleMedia)
                .where(eq(vehicleMedia.generationId, row.id))
                .orderBy(desc(vehicleMedia.isPrimary), asc(vehicleMedia.createdAt)),
            this.database.db
                .select({
                    id: generations.id,
                    slug: generations.slug,
                    name: generations.name,
                    yearStart: generations.yearStart,
                    yearEnd: generations.yearEnd,
                })
                .from(generations)
                .where(eq(generations.modelId, row.modelId))
                .orderBy(desc(generations.yearStart)),
        ]);

        return {
            ...row,
            primaryImageUrl: media[0]?.imageUrl ?? null,
            media,
            siblings,
        };
    }
}
