import { sql } from 'drizzle-orm';

import { generations, makes, models } from '../database/schema';

export const VEHICLE_CARD_SELECT = {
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
};
