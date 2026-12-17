import { Controller, Get, Module } from '@nestjs/common';

import { DatabaseModule } from './database/database.module';
import { DatabaseService } from './database/database.service';
import { CommentsModule } from './comments/comments.module';

@Controller('health')
class HealthController {
    constructor(private readonly db: DatabaseService) {}

    @Get()
    async check(): Promise<{ status: string }> {
        await this.db.query('SELECT 1');
        return { status: 'ok' };
    }
}

@Module({
    imports: [DatabaseModule, CommentsModule],
    controllers: [HealthController],
})
export class AppModule {}
