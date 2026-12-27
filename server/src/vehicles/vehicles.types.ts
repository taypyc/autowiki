import { VehicleSpecs } from '../database/schema';

export interface MakeSummary {
    id: string;
    slug: string;
    name: string;
    country: string | null;
    foundedYear: number | null;
    wikidataQid: string | null;
    wikipediaUrl: string | null;
    generationCount: number;
}

export interface VehicleMediaItem {
    id: string;
    imageUrl: string;
    thumbUrl: string | null;
    caption: string | null;
    author: string | null;
    license: string;
    sourceUrl: string | null;
    isPrimary: boolean;
}

export interface VehicleCard {
    id: string;
    slug: string;
    name: string;
    makeId: string;
    makeSlug: string;
    makeName: string;
    makeCountry: string | null;
    modelId: string;
    modelSlug: string;
    modelName: string;
    yearStart: number | null;
    yearEnd: number | null;
    bodyStyle: string | null;
    fuelType: string | null;
    powerKw: number | null;
    co2Gkm: number | null;
    summary: string | null;
    wikidataQid: string | null;
    wikipediaUrl: string | null;
    source: string;
    sourceLicense: string;
    primaryImageUrl: string | null;
    commentCount: number;
}

export interface VehicleSibling {
    id: string;
    slug: string;
    name: string;
    yearStart: number | null;
    yearEnd: number | null;
}

export interface VehicleDetail extends VehicleCard {
    specs: VehicleSpecs;
    attributionText: string | null;
    media: VehicleMediaItem[];
    siblings: VehicleSibling[];
}

export interface VehiclesListResponse {
    items: VehicleCard[];
    total: number;
    facets: {
        fuelTypes: string[];
        bodyStyles: string[];
    };
}

export interface WikiStats {
    makes: number;
    models: number;
    generations: number;
    comments: number;
}

export interface ListVehiclesQuery {
    q?: string;
    make?: string;
    fuelType?: string;
    bodyStyle?: string;
    limit?: number;
    offset?: number;
}
