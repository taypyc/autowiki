import type { WikidataSyncResult } from '../vehicles/wikidata-sync';

export type SyncTrigger = 'scheduled' | 'manual';

export interface WikidataSyncJobData {
    limit: number;
    trigger: SyncTrigger;
    triggeredBy?: string;
}

export interface TriggerSyncDto {
    limit?: number;
}

export interface SyncJobSummary {
    id: string;
    state: string;
    trigger: SyncTrigger;
    limit: number;
    progress: number;
    result?: WikidataSyncResult;
    failedReason?: string;
    createdAt: number;
    finishedAt?: number;
}

export interface SyncStatusResponse {
    queueEnabled: boolean;
    schedule: string;
    jobs: SyncJobSummary[];
}

export interface TriggerSyncResponse {
    queued: boolean;
    jobId?: string;
    limit: number;
    result?: WikidataSyncResult;
}
