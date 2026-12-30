import { INestApplicationContext, Logger } from '@nestjs/common';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import Redis from 'ioredis';
import type { ServerOptions } from 'socket.io';

export class RedisIoAdapter extends IoAdapter {
    private readonly logger = new Logger(RedisIoAdapter.name);
    private adapterConstructor: ReturnType<typeof createAdapter> | null = null;
    private pubClient: Redis | null = null;
    private subClient: Redis | null = null;

    constructor(app: INestApplicationContext) {
        super(app);
    }

    async connectToRedis(redisUrl: string): Promise<void> {
        const pubClient = new Redis(redisUrl, { lazyConnect: true });
        const subClient = pubClient.duplicate();

        await Promise.all([pubClient.connect(), subClient.connect()]);

        this.pubClient = pubClient;
        this.subClient = subClient;
        this.adapterConstructor = createAdapter(pubClient, subClient);
        this.logger.log('Socket.IO Redis adapter connected');
    }

    override createIOServer(port: number, options?: ServerOptions) {
        const server = super.createIOServer(port, options);
        if (this.adapterConstructor) {
            server.adapter(this.adapterConstructor);
        }
        return server;
    }

    async close(): Promise<void> {
        await Promise.allSettled([
            this.pubClient?.quit(),
            this.subClient?.quit(),
        ]);
        this.pubClient = null;
        this.subClient = null;
        this.adapterConstructor = null;
    }
}
