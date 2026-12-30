import type { RedisOptions } from 'ioredis';

export const parseRedisUrl = (redisUrl: string): RedisOptions => {
    const parsed = new URL(redisUrl);
    const dbSegment = parsed.pathname.replace('/', '');
    const db = dbSegment ? Number(dbSegment) : undefined;

    return {
        host: parsed.hostname,
        port: parsed.port ? Number(parsed.port) : 6379,
        username: parsed.username || undefined,
        password: parsed.password || undefined,
        db: Number.isInteger(db) ? db : undefined,
        tls: parsed.protocol === 'rediss:' ? {} : undefined,
    };
};
