import create from 'zustand';

import type {
    MakeSummary,
    VehicleDetail,
    VehicleFilters,
    VehiclesStore,
    WikiStats,
} from './types';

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
        } catch (err) {
            console.error('Failed to load catalog stats:', err);
        }
    },

    fetchMakes: async () => {
        try {
            const res = await fetch(`${API_BASE}/makes`);
            if (!res.ok) return;
            const makes: MakeSummary[] = await res.json();
            set({ makes });
        } catch (err) {
            console.error('Failed to load makes:', err);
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
