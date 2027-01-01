import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import {
    ExpressAdapter,
    NestExpressApplication,
} from '@nestjs/platform-express';

import { AppModule } from './app.module';
import { RedisIoAdapter } from './utils/redis-io.adapter';

async function bootstrap() {
    const app = await NestFactory.create<NestExpressApplication>(
        AppModule,
        new ExpressAdapter()
    );
    app.useBodyParser('json', { limit: '2mb' });
    app.setGlobalPrefix('api');
    app.enableCors({
        origin: process.env.CORS_ORIGIN || true,
    });

    const redisUrl = process.env.REDIS_URL?.trim();
    if (redisUrl) {
        const redisIoAdapter = new RedisIoAdapter(app);
        try {
            await redisIoAdapter.connectToRedis(redisUrl);
            app.useWebSocketAdapter(redisIoAdapter);
        } catch (err) {
            await redisIoAdapter.close();
            Logger.warn(
                `Socket.IO Redis adapter disabled (Redis unavailable): ${
                    err instanceof Error ? err.message : String(err)
                }`,
                'Bootstrap'
            );
        }
    }

    const port = Number(process.env.PORT || 4000);
    await app.listen(port, '0.0.0.0');
    console.log(`AutoWiki API listening on port ${port}`);
}

bootstrap();
