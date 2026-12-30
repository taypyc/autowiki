import { Module } from '@nestjs/common';

import { VehiclesController } from './vehicles.controller';
import { VehiclesSearchService } from './vehicles-search.service';
import { VehiclesService } from './vehicles.service';

@Module({
    controllers: [VehiclesController],
    providers: [VehiclesService, VehiclesSearchService],
    exports: [VehiclesService, VehiclesSearchService],
})
export class VehiclesModule {}
