import { CACHE_MANAGER } from '@nestjs/cache-manager';
import {
    Inject,
    Injectable,
    Logger,
    OnModuleDestroy,
    OnModuleInit,
} from '@nestjs/common';
import { Job, Queue, Worker } from 'bullmq';
import type { Cache } from 'cache-manager';

import { DatabaseService } from '../database/database.service';
import { parseRedisUrl } from '../utils/redis';
import { VehiclesSearchService } from '../vehicles/vehicles-search.service';
import {
    syncWikidataVehicles,
    type WikidataSyncResult,
} from '../vehicles/wikidata-sync';
import type {
    SyncJobSummary,
    SyncStatusResponse,
    TriggerSyncResponse,
    WikidataSyncJobData,
} from './sync.types';

const QUEUE_NAME = 'catalog-sync';
const DEFAULT_CRON = '0 3 * * *';

@Injectable()
export class SyncService implements OnModuleInit, OnModuleDestroy {
    private readonly logger = new Logger(SyncService.name);
    private readonly schedule =
        process.env.WIKIDATA_SYNC_CRON?.trim() || DEFAULT_CRON;
    private queue: Queue<WikidataSyncJobData, WikidataSyncResult> | null = null;
    private worker: Worker<WikidataSyncJobData, WikidataSyncResult> | null =
        null;

    constructor(
        private readonly database: DatabaseService,
        private readonly vehiclesSearch: VehiclesSearchService,
        @Inject(CACHE_MANAGER) private readonly cacheManager: Cache
    ) {}

    async onModuleInit(): Promise<void> {
        const redisUrl = process.env.REDIS_URL?.trim();
        if (!redisUrl || process.env.VERCEL) {
            return;
        }

        const connection = {
            ...parseRedisUrl(redisUrl),
            maxRetriesPerRequest: null,
        };

        try {
            this.queue = new Queue<WikidataSyncJobData, WikidataSyncResult>(
                QUEUE_NAME,
                { connection }
            );

            this.worker = new Worker<WikidataSyncJobData, WikidataSyncResult>(
                QUEUE_NAME,
                async (job) => this.processJob(job),
                { connection, concurrency: 1 }
            );

            this.worker.on('failed', (job, err) => {
                this.logger.error(
                    `Wikidata sync job ${job?.id ?? 'unknown'} failed: ${err.message}`
                );
            });

            await this.queue.upsertJobScheduler(
                'wikidata-daily-sync',
                { pattern: this.schedule },
                {
                    name: 'wikidata-sync',
                    data: { limit: 30, trigger: 'scheduled' },
                    opts: {
                        removeOnComplete: 20,
                        removeOnFail: 20,
                    },
                }
            );

            this.logger.log(
                `BullMQ catalog-sync queue ready (schedule: ${this.schedule})`
            );
        } catch (err) {
            this.logger.warn(
                `BullMQ queue disabled (Redis unavailable): ${
                    err instanceof Error ? err.message : String(err)
                }`
            );
            await this.closeResources();
        }
    }

    async onModuleDestroy(): Promise<void> {
        await this.closeResources();
    }

    private async closeResources(): Promise<void> {
        if (this.worker) {
            await this.worker.close().catch(() => undefined);
            this.worker = null;
        }
        if (this.queue) {
            await this.queue.close().catch(() => undefined);
            this.queue = null;
        }
    }

    private async invalidateVehicleCache(): Promise<void> {
        await Promise.allSettled([
            this.cacheManager.del('vehicles:stats'),
            this.cacheManager.del('vehicles:makes'),
        ]);
    }

    private async reindexSearch(): Promise<void> {
        try {
            await this.vehiclesSearch.reindexAll();
        } catch (err) {
            this.logger.warn(
                `Elasticsearch reindex failed: ${
                    err instanceof Error ? err.message : String(err)
                }`
            );
        }
    }

    private async processJob(
        job: Job<WikidataSyncJobData, WikidataSyncResult>
    ): Promise<WikidataSyncResult> {
        this.logger.log(
            `Running ${job.data.trigger} Wikidata sync job ${job.id} (limit=${job.data.limit})`
        );

        const result = await syncWikidataVehicles(
            this.database.db,
            job.data.limit,
            async (processed, total) => {
                if (total > 0) {
                    await job.updateProgress(
                        Math.round((processed / total) * 100)
                    );
                }
            }
        );

        await this.invalidateVehicleCache();
        await this.reindexSearch();
        this.logger.log(
            `Completed Wikidata sync job ${job.id}: fetched=${result.fetched}, processed=${result.processed}`
        );
        return result;
    }

    async triggerWikidataSync(
        rawLimit?: number,
        triggeredBy?: string
    ): Promise<TriggerSyncResponse> {
        const limit = Math.min(Math.max(Math.floor(rawLimit ?? 30), 1), 100);

        if (this.queue) {
            const job = await this.queue.add(
                'wikidata-sync',
                { limit, trigger: 'manual', triggeredBy },
                {
                    removeOnComplete: 20,
                    removeOnFail: 20,
                }
            );
            return {
                queued: true,
                jobId: job.id ?? undefined,
                limit,
            };
        }

        const result = await syncWikidataVehicles(this.database.db, limit);
        await this.invalidateVehicleCache();
        await this.reindexSearch();
        return {
            queued: false,
            limit,
            result,
        };
    }

    async getStatus(): Promise<SyncStatusResponse> {
        if (!this.queue) {
            return {
                queueEnabled: false,
                schedule: this.schedule,
                jobs: [],
            };
        }

        const jobs = await this.queue.getJobs(
            ['active', 'waiting', 'completed', 'failed', 'delayed'],
            0,
            14
        );

        const summaries: SyncJobSummary[] = await Promise.all(
            jobs.map(async (job) => {
                const state = await job.getState();
                return {
                    id: String(job.id ?? ''),
                    state,
                    trigger: job.data.trigger,
                    limit: job.data.limit,
                    progress:
                        typeof job.progress === 'number' ? job.progress : 0,
                    result: job.returnvalue ?? undefined,
                    failedReason: job.failedReason || undefined,
                    createdAt: job.timestamp,
                    finishedAt: job.finishedOn ?? undefined,
                };
            })
        );

        summaries.sort((a, b) => b.createdAt - a.createdAt);

        return {
            queueEnabled: true,
            schedule: this.schedule,
            jobs: summaries,
        };
    }
}
