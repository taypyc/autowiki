import { Module } from '@nestjs/common';

import { VehiclesModule } from '../vehicles/vehicles.module';
import { SyncController } from './sync.controller';
import { SyncService } from './sync.service';

@Module({
    imports: [VehiclesModule],
    controllers: [SyncController],
    providers: [SyncService],
    exports: [SyncService],
})
export class SyncModule {}
