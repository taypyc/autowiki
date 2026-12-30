import { CacheInterceptor, CacheKey, CacheTTL } from '@nestjs/cache-manager';
import { Controller, Get, Param, Query, UseInterceptors } from '@nestjs/common';

import { VehiclesService } from './vehicles.service';
import {
    MakeSummary,
    VehicleDetail,
    VehiclesListResponse,
    WikiStats,
} from './vehicles.types';

@Controller('vehicles')
@UseInterceptors(CacheInterceptor)
export class VehiclesController {
    constructor(private readonly vehiclesService: VehiclesService) {}

    @Get('stats')
    @CacheKey('vehicles:stats')
    @CacheTTL(60_000)
    getStats(): Promise<WikiStats> {
        return this.vehiclesService.getStats();
    }

    @Get('makes')
    @CacheKey('vehicles:makes')
    @CacheTTL(300_000)
    listMakes(): Promise<MakeSummary[]> {
        return this.vehiclesService.listMakes();
    }

    @Get()
    @CacheTTL(30_000)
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
    @CacheTTL(30_000)
    getVehicle(@Param('slug') slug: string): Promise<VehicleDetail> {
        return this.vehiclesService.getVehicleBySlug(slug);
    }
}
