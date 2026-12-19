import { Controller, Get, Param, Query } from '@nestjs/common';

import { VehiclesService } from './vehicles.service';
import {
    MakeSummary,
    VehicleDetail,
    VehiclesListResponse,
    WikiStats,
} from './vehicles.types';

@Controller('vehicles')
export class VehiclesController {
    constructor(private readonly vehiclesService: VehiclesService) {}

    @Get('stats')
    getStats(): Promise<WikiStats> {
        return this.vehiclesService.getStats();
    }

    @Get('makes')
    listMakes(): Promise<MakeSummary[]> {
        return this.vehiclesService.listMakes();
    }

    @Get()
    listVehicles(
        @Query('q') q?: string,
        @Query('make') make?: string,
        @Query('fuelType') fuelType?: string,
        @Query('bodyStyle') bodyStyle?: string,
        @Query('limit') limit?: string,
        @Query('offset') offset?: string
    ): Promise<VehiclesListResponse> {
        return this.vehiclesService.listVehicles({
            q,
            make,
            fuelType,
            bodyStyle,
            limit: limit ? Number(limit) : undefined,
            offset: offset ? Number(offset) : undefined,
        });
    }

    @Get(':slug')
    getVehicle(@Param('slug') slug: string): Promise<VehicleDetail> {
        return this.vehiclesService.getVehicleBySlug(slug);
    }
}
