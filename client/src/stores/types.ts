import type { CommentAttachment } from '@utils/types';

export type CommentEntityType = 'global' | 'make' | 'model' | 'generation';

export interface Comment {
    id: string;
    entityType: CommentEntityType;
    entityId?: string;
    userId?: string;
    author: string;
    email: string;
    homePage?: string;
    title: string;
    createdAt: number;
    votes: number;
    userVote?: 1 | -1;
    attachment?: CommentAttachment;
    replies: Comment[];
}

export interface CreateCommentPayload {
    title: string;
    author: string;
    email: string;
    homePage?: string;
    parentId?: string;
    entityType?: CommentEntityType;
    entityId?: string;
    attachment?: CommentAttachment;
    captcha?: string;
    captchaToken?: string;
}

export interface PaginatedCommentsResponse {
    items: Comment[];
    total: number;
    hasMore: boolean;
}

export interface CommentsStore {
    comments: Comment[];
    total: number;
    hasMore: boolean;
    activeEntityType: CommentEntityType;
    activeEntityId: string | null;
    isLoading: boolean;
    isLoadingMore: boolean;
    error: string | null;
    fetchComments: (
        entityType?: CommentEntityType,
        entityId?: string | null
    ) => Promise<void>;
    loadMoreComments: () => Promise<void>;
    subscribeToRoom: (
        entityType: CommentEntityType,
        entityId?: string | null
    ) => () => void;
    createComment: (payload: CreateCommentPayload) => Promise<void>;
    updateComment: (
        id: string,
        title: string,
        attachment?: CommentAttachment | null
    ) => Promise<void>;
    removeComment: (id: string) => Promise<void>;
    voteComment: (id: string, delta: 1 | -1) => Promise<void>;
}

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

export interface VehiclesStore {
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

export interface AuthUser {
    id: string;
    email: string;
    name: string;
    createdAt: number;
}

export interface AuthStore {
    user: AuthUser | null;
    token: string | null;
    isLoading: boolean;
    error: string | null;
    hydrate: () => Promise<void>;
    signIn: (
        email: string,
        password: string,
        captcha: string,
        captchaToken: string
    ) => Promise<boolean>;
    signUp: (
        name: string,
        email: string,
        password: string,
        captcha: string,
        captchaToken: string
    ) => Promise<boolean>;
    signOut: () => void;
    clearError: () => void;
}
