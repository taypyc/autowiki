export interface SparqlBinding {
    vehicle: { value: string };
    vehicleLabel: { value: string };
    make: { value: string };
    makeLabel: { value: string };
    countryLabel?: { value: string };
    inception?: { value: string };
    discontinued?: { value: string };
    image?: { value: string };
    article?: { value: string };
}

export interface WikipediaSummary {
    extract?: string;
    thumbnail?: { source?: string };
    content_urls?: { desktop?: { page?: string } };
}

export interface WikidataSyncResult {
    fetched: number;
    processed: number;
}
