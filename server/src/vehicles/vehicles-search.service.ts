import { Client } from '@elastic/elasticsearch';
import { Injectable, Logger } from '@nestjs/common';
import { asc, desc, eq } from 'drizzle-orm';

import { DatabaseService } from '../database/database.service';
import {
    generations,
    makes,
    models,
    type VehicleSpecs,
} from '../database/schema';
import { VEHICLE_CARD_SELECT } from './vehicles.queries';
import type {
    ListVehiclesQuery,
    VehicleCard,
    VehiclesListResponse,
} from './vehicles.types';

const INDEX_NAME = 'autowiki_vehicles';

interface VehicleSearchDoc extends VehicleCard {
    specsText: string;
}

interface TermsBucket {
    key: string | number;
}

interface TermsAggResult {
    buckets?: TermsBucket[];
}

const flattenSpecs = (specs: VehicleSpecs | null | undefined): string => {
    if (!specs) return '';
    return Object.values(specs)
        .filter((v) => v !== null && v !== undefined && v !== '')
        .map((v) => String(v))
        .join(' ');
};

@Injectable()
export class VehiclesSearchService {
    private readonly logger = new Logger(VehiclesSearchService.name);
    private client: Client | null = null;

    constructor(private readonly database: DatabaseService) {}

    async initializeAndIndex(): Promise<void> {
        const esUrl = process.env.ELASTICSEARCH_URL?.trim();
        if (!esUrl || process.env.VERCEL) {
            return;
        }

        try {
            const client = new Client({ node: esUrl });
            await client.ping();
            this.client = client;

            await this.ensureIndex();
            const count = await this.reindexAll();
            this.logger.log(
                `Elasticsearch ready (${INDEX_NAME}, indexed ${count} vehicles)`
            );
        } catch (err) {
            this.client = null;
            this.logger.warn(
                `Elasticsearch unavailable, falling back to Postgres search: ${
                    err instanceof Error ? err.message : String(err)
                }`
            );
        }
    }

    private async ensureIndex(): Promise<void> {
        if (!this.client) return;

        const exists = await this.client.indices.exists({ index: INDEX_NAME });
        if (exists) return;

        await this.client.indices.create({
            index: INDEX_NAME,
            mappings: {
                properties: {
                    id: { type: 'keyword' },
                    slug: { type: 'keyword' },
                    name: {
                        type: 'text',
                        fields: { keyword: { type: 'keyword' } },
                    },
                    makeId: { type: 'keyword' },
                    makeSlug: { type: 'keyword' },
                    makeName: {
                        type: 'text',
                        fields: { keyword: { type: 'keyword' } },
                    },
                    makeCountry: { type: 'keyword' },
                    modelId: { type: 'keyword' },
                    modelSlug: { type: 'keyword' },
                    modelName: {
                        type: 'text',
                        fields: { keyword: { type: 'keyword' } },
                    },
                    yearStart: { type: 'integer' },
                    yearEnd: { type: 'integer' },
                    bodyStyle: { type: 'keyword' },
                    fuelType: { type: 'keyword' },
                    powerKw: { type: 'integer' },
                    co2Gkm: { type: 'integer' },
                    summary: { type: 'text' },
                    specsText: { type: 'text' },
                    wikidataQid: { type: 'keyword' },
                    wikipediaUrl: { type: 'keyword', index: false },
                    source: { type: 'keyword' },
                    sourceLicense: { type: 'keyword', index: false },
                    primaryImageUrl: { type: 'keyword', index: false },
                    commentCount: { type: 'integer' },
                },
            },
        });
    }

    async reindexAll(): Promise<number> {
        if (!this.client) return 0;

        const rows = await this.database.db
            .select({
                ...VEHICLE_CARD_SELECT,
                specs: generations.specs,
            })
            .from(generations)
            .innerJoin(models, eq(generations.modelId, models.id))
            .innerJoin(makes, eq(models.makeId, makes.id))
            .orderBy(asc(makes.name), asc(models.name), desc(generations.yearStart));

        if (rows.length === 0) return 0;

        const operations = rows.flatMap((row) => {
            const { specs, ...card } = row;
            const doc: VehicleSearchDoc = {
                ...card,
                specsText: flattenSpecs(specs),
            };
            return [{ index: { _index: INDEX_NAME, _id: row.id } }, doc];
        });

        await this.client.bulk({
            operations,
            refresh: 'wait_for',
        });

        return rows.length;
    }

    async search(
        query: ListVehiclesQuery
    ): Promise<VehiclesListResponse | null> {
        if (!this.client) return null;

        const limit = Math.min(Math.max(Number(query.limit) || 24, 1), 100);
        const offset = Math.max(Number(query.offset) || 0, 0);

        const filters: Array<Record<string, unknown>> = [];
        if (query.make?.trim()) {
            filters.push({
                term: { makeSlug: query.make.trim().toLowerCase() },
            });
        }
        if (query.fuelType?.trim()) {
            filters.push({ term: { fuelType: query.fuelType.trim() } });
        }
        if (query.bodyStyle?.trim()) {
            filters.push({ term: { bodyStyle: query.bodyStyle.trim() } });
        }

        const q = query.q?.trim();
        const searchFields = [
            'makeName^3',
            'modelName^3',
            'name^2',
            'wikidataQid^2',
            'summary',
            'specsText',
        ];
        const must = q
            ? [
                  {
                      bool: {
                          should: [
                              {
                                  multi_match: {
                                      query: q,
                                      fields: searchFields,
                                      fuzziness: 'AUTO',
                                  },
                              },
                              {
                                  multi_match: {
                                      query: q,
                                      type: 'phrase_prefix' as const,
                                      fields: searchFields,
                                  },
                              },
                          ],
                          minimum_should_match: 1,
                      },
                  },
              ]
            : [{ match_all: {} }];

        try {
            const response = await this.client.search<VehicleSearchDoc>({
                index: INDEX_NAME,
                from: offset,
                size: limit,
                query: {
                    bool: {
                        must,
                        filter: filters,
                    },
                },
                sort: q
                    ? [{ _score: { order: 'desc' as const } }]
                    : [
                          { 'makeName.keyword': 'asc' as const },
                          { 'modelName.keyword': 'asc' as const },
                          {
                              yearStart: {
                                  order: 'desc' as const,
                                  missing: '_last',
                              },
                          },
                      ],
                aggs: {
                    fuelTypes: {
                        terms: { field: 'fuelType', size: 50 },
                    },
                    bodyStyles: {
                        terms: { field: 'bodyStyle', size: 50 },
                    },
                },
            });

            const items: VehicleCard[] = response.hits.hits
                .map((hit) => hit._source)
                .filter((doc): doc is VehicleSearchDoc => Boolean(doc))
                .map(({ specsText: _specsText, ...card }) => card);

            const total =
                typeof response.hits.total === 'number'
                    ? response.hits.total
                    : (response.hits.total?.value ?? items.length);

            const fuelAgg = response.aggregations?.fuelTypes as
                | TermsAggResult
                | undefined;
            const bodyAgg = response.aggregations?.bodyStyles as
                | TermsAggResult
                | undefined;

            return {
                items,
                total,
                facets: {
                    fuelTypes: (fuelAgg?.buckets ?? [])
                        .map((b) => String(b.key))
                        .sort(),
                    bodyStyles: (bodyAgg?.buckets ?? [])
                        .map((b) => String(b.key))
                        .sort(),
                },
            };
        } catch (err) {
            this.logger.warn(
                `Elasticsearch query failed, falling back to Postgres: ${
                    err instanceof Error ? err.message : String(err)
                }`
            );
            return null;
        }
    }
}
