import { Controller, Get, Module } from '@nestjs/common';
import { sql } from 'drizzle-orm';

import { AuthModule } from './auth/auth.module';
import { CaptchaModule } from './captcha/captcha.module';
import { DatabaseModule } from './database/database.module';
import { DatabaseService } from './database/database.service';
import { CommentsModule } from './comments/comments.module';
import { VehiclesModule } from './vehicles/vehicles.module';

@Controller('health')
class HealthController {
    constructor(private readonly database: DatabaseService) {}

    @Get()
    async check(): Promise<{ status: string }> {
        await this.database.db.execute(sql`SELECT 1`);
        return { status: 'ok' };
    }
}

@Module({
    imports: [
        DatabaseModule,
        AuthModule,
        CaptchaModule,
        CommentsModule,
        VehiclesModule,
    ],
    controllers: [HealthController],
})
export class AppModule {}
