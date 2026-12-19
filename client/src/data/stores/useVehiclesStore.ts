import create from 'zustand';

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
    specs: Record<string, string | number | boolean | null | undefined>;
    attributionText: string | null;
    media: VehicleMediaItem[];
    siblings: VehicleSibling[];
}

export interface WikiStats {
    makes: number;
    models: number;
    generations: number;
    comments: number;
}

export interface VehicleFilters {
    q: string;
    make: string;
    fuelType: string;
    bodyStyle: string;
}

interface VehiclesStore {
    stats: WikiStats | null;
    makes: MakeSummary[];
    vehicles: VehicleCard[];
    total: number;
    facets: {
        fuelTypes: string[];
        bodyStyles: string[];
    };
    filters: VehicleFilters;
    selectedVehicle: VehicleDetail | null;
    isLoadingList: boolean;
    isLoadingDetail: boolean;
    error: string | null;
    setFilter: <K extends keyof VehicleFilters>(
        key: K,
        value: VehicleFilters[K]
    ) => void;
    resetFilters: () => void;
    fetchStats: () => Promise<void>;
    fetchMakes: () => Promise<void>;
    fetchVehicles: (override?: Partial<VehicleFilters>) => Promise<void>;
    fetchVehicleBySlug: (slug: string) => Promise<void>;
    clearSelectedVehicle: () => void;
}

const API_BASE = '/api/vehicles';

const initialFilters: VehicleFilters = {
    q: '',
    make: '',
    fuelType: '',
    bodyStyle: '',
};

export const useVehiclesStore = create<VehiclesStore>((set, get) => ({
    stats: null,
    makes: [],
    vehicles: [],
    total: 0,
    facets: { fuelTypes: [], bodyStyles: [] },
    filters: initialFilters,
    selectedVehicle: null,
    isLoadingList: false,
    isLoadingDetail: false,
    error: null,

    setFilter: (key, value) => {
        set((state) => ({
            filters: { ...state.filters, [key]: value },
        }));
    },

    resetFilters: () => {
        set({ filters: initialFilters });
    },

    fetchStats: async () => {
        try {
            const res = await fetch(`${API_BASE}/stats`);
            if (!res.ok) return;
            const stats: WikiStats = await res.json();
            set({ stats });
        } catch {
        }
    },

    fetchMakes: async () => {
        try {
            const res = await fetch(`${API_BASE}/makes`);
            if (!res.ok) return;
            const makes: MakeSummary[] = await res.json();
            set({ makes });
        } catch {
        }
    },

    fetchVehicles: async (override) => {
        const filters = { ...get().filters, ...override };
        set({ isLoadingList: true, error: null, filters });

        try {
            const params = new URLSearchParams();
            if (filters.q.trim()) params.set('q', filters.q.trim());
            if (filters.make) params.set('make', filters.make);
            if (filters.fuelType) params.set('fuelType', filters.fuelType);
            if (filters.bodyStyle) params.set('bodyStyle', filters.bodyStyle);

            const queryStr = params.toString();
            const res = await fetch(
                queryStr ? `${API_BASE}?${queryStr}` : API_BASE
            );
            if (!res.ok) {
                throw new Error(`Failed to load vehicles (${res.status})`);
            }
            const data = await res.json();
            set({
                vehicles: data.items,
                total: data.total,
                facets: data.facets,
                isLoadingList: false,
            });
        } catch (err) {
            set({
                error:
                    err instanceof Error
                        ? err.message
                        : 'Failed to load vehicles',
                isLoadingList: false,
            });
        }
    },

    fetchVehicleBySlug: async (slug) => {
        set({ isLoadingDetail: true, error: null });
        try {
            const res = await fetch(
                `${API_BASE}/${encodeURIComponent(slug)}`
            );
            if (!res.ok) {
                throw new Error(`Vehicle not found (${res.status})`);
            }
            const detail: VehicleDetail = await res.json();
            set({ selectedVehicle: detail, isLoadingDetail: false });
        } catch (err) {
            set({
                selectedVehicle: null,
                error:
                    err instanceof Error
                        ? err.message
                        : 'Failed to load vehicle details',
                isLoadingDetail: false,
            });
        }
    },

    clearSelectedVehicle: () => {
        set({ selectedVehicle: null });
    },
}));
