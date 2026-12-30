import {
    Body,
    Controller,
    Get,
    Post,
    Req,
    UseGuards,
} from '@nestjs/common';

import type { AuthenticatedRequest } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SyncService } from './sync.service';
import type {
    SyncStatusResponse,
    TriggerSyncDto,
    TriggerSyncResponse,
} from './sync.types';

@Controller('sync')
export class SyncController {
    constructor(private readonly syncService: SyncService) {}

    @Get()
    getStatus(): Promise<SyncStatusResponse> {
        return this.syncService.getStatus();
    }

    @UseGuards(JwtAuthGuard)
    @Post('wikidata')
    triggerWikidataSync(
        @Body() dto: TriggerSyncDto,
        @Req() req: AuthenticatedRequest
    ): Promise<TriggerSyncResponse> {
        return this.syncService.triggerWikidataSync(dto?.limit, req.user?.sub);
    }
}
