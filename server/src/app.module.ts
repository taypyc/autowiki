import { CacheModule, CacheOptions } from '@nestjs/cache-manager';
import { Module } from '@nestjs/common';
import { redisInsStore } from 'cache-manager-ioredis-yet';
import Redis from 'ioredis';

import { AuthModule } from './auth/auth.module';
import { CaptchaModule } from './captcha/captcha.module';
import { CommentsModule } from './comments/comments.module';
import { DatabaseModule } from './database/database.module';
import { HealthModule } from './health/health.module';
import { SyncModule } from './sync/sync.module';
import { VehiclesModule } from './vehicles/vehicles.module';

const CACHE_TTL_MS = 60_000;

@Module({
    imports: [
        CacheModule.registerAsync({
            isGlobal: true,
            useFactory: (): CacheOptions => {
                const redisUrl = process.env.REDIS_URL?.trim();
                if (!redisUrl) {
                    return { ttl: CACHE_TTL_MS };
                }

                return {
                    store: redisInsStore(new Redis(redisUrl), { ttl: CACHE_TTL_MS }),
                    ttl: CACHE_TTL_MS,
                };
            },
        }),
        DatabaseModule,
        HealthModule,
        AuthModule,
        CaptchaModule,
        CommentsModule,
        SyncModule,
        VehiclesModule,
    ],
})
export class AppModule {}
