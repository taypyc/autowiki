import React, { useEffect } from 'react';
import { MessageSquare, Search, X } from 'lucide-react';
import { Link } from 'react-router-dom';

import { useVehiclesStore } from '../../data/stores/useVehiclesStore';

const formatYears = (start: number | null, end: number | null): string => {
    if (!start && !end) return '—';
    if (start && !end) return `${start}–present`;
    if (!start && end) return `–${end}`;
    return `${start}–${end}`;
};

const fuelBadgeClass = (fuel: string | null): string => {
    switch (fuel?.toLowerCase()) {
        case 'electric':
            return 'bg-emerald-50 text-emerald-700 ring-emerald-200/80';
        case 'hybrid':
        case 'mild hybrid':
            return 'bg-teal-50 text-teal-700 ring-teal-200/80';
        case 'petrol':
            return 'bg-amber-50 text-amber-800 ring-amber-200/80';
        default:
            return 'bg-stone-100 text-stone-600 ring-stone-200/80';
    }
};

export const WikiCatalog: React.FC = () => {
    const [
        stats,
        makes,
        vehicles,
        total,
        facets,
        filters,
        isLoadingList,
        error,
        setFilter,
        resetFilters,
        fetchStats,
        fetchMakes,
        fetchVehicles,
    ] = useVehiclesStore((state) => [
        state.stats,
        state.makes,
        state.vehicles,
        state.total,
        state.facets,
        state.filters,
        state.isLoadingList,
        state.error,
        state.setFilter,
        state.resetFilters,
        state.fetchStats,
        state.fetchMakes,
        state.fetchVehicles,
    ]);

    useEffect(() => {
        fetchStats();
        fetchMakes();
        fetchVehicles();
    }, [fetchStats, fetchMakes, fetchVehicles]);

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        fetchVehicles();
    };

    const hasActiveFilters = Boolean(
        filters.q || filters.make || filters.fuelType || filters.bodyStyle
    );

    const handleReset = () => {
        resetFilters();
        fetchVehicles({ q: '', make: '', fuelType: '', bodyStyle: '' });
    };

    return (
        <main className="mx-auto max-w-6xl px-4 py-6">
            <title>AutoWiki — Open Automotive Encyclopedia</title>
            <div className="mb-6 flex flex-col gap-3 border-b border-stone-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <h1 className="font-serif text-2xl font-bold text-stone-900">
                        Vehicle Directory
                    </h1>
                    <p className="mt-1 text-sm text-stone-500">
                        Open-data automotive index with technical specifications
                        and per-model owner discussions.
                    </p>
                </div>

                {stats && (
                    <p className="text-xs text-stone-500">
                        <strong className="font-semibold text-stone-700">
                            {stats.makes}
                        </strong>{' '}
                        makes ·{' '}
                        <strong className="font-semibold text-stone-700">
                            {stats.models}
                        </strong>{' '}
                        models ·{' '}
                        <strong className="font-semibold text-stone-700">
                            {stats.generations}
                        </strong>{' '}
                        entries ·{' '}
                        <strong className="font-semibold text-stone-700">
                            {stats.comments}
                        </strong>{' '}
                        comments
                    </p>
                )}
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[220px_1fr]">
                <aside className="space-y-6">
                    <div>
                        <div className="mb-2 flex items-center justify-between">
                            <h2 className="text-xs font-semibold tracking-wider text-stone-500 uppercase">
                                Makes
                            </h2>
                            {filters.make && (
                                <button
                                    type="button"
                                    onClick={() => fetchVehicles({ make: '' })}
                                    className="cursor-pointer text-xs text-sky-700 hover:underline"
                                >
                                    Clear
                                </button>
                            )}
                        </div>
                        <ul className="max-h-72 space-y-0.5 overflow-y-auto pr-1 text-sm">
                            <li>
                                <button
                                    type="button"
                                    onClick={() => fetchVehicles({ make: '' })}
                                    className={`flex w-full cursor-pointer items-center justify-between rounded px-2.5 py-1.5 text-left transition ${
                                        !filters.make
                                            ? 'bg-sky-50 font-medium text-sky-800'
                                            : 'text-stone-700 hover:bg-stone-100'
                                    }`}
                                >
                                    <span>All Makes</span>
                                    <span className="text-xs text-stone-400">
                                        {stats?.generations ?? total}
                                    </span>
                                </button>
                            </li>
                            {makes.map((make) => (
                                <li key={make.id}>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            fetchVehicles({ make: make.slug })
                                        }
                                        className={`flex w-full cursor-pointer items-center justify-between rounded px-2.5 py-1.5 text-left transition ${
                                            filters.make === make.slug
                                                ? 'bg-sky-50 font-medium text-sky-800'
                                                : 'text-stone-700 hover:bg-stone-100'
                                        }`}
                                    >
                                        <span className="truncate">
                                            {make.name}
                                        </span>
                                        <span className="ml-2 text-xs text-stone-400">
                                            {make.generationCount}
                                        </span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {facets.fuelTypes.length > 0 && (
                        <div className="border-t border-stone-200 pt-4">
                            <h2 className="mb-2 text-xs font-semibold tracking-wider text-stone-500 uppercase">
                                Fuel Type
                            </h2>
                            <div className="flex flex-wrap gap-1.5">
                                {facets.fuelTypes.map((fuel) => {
                                    const active = filters.fuelType === fuel;
                                    return (
                                        <button
                                            key={fuel}
                                            type="button"
                                            onClick={() =>
                                                fetchVehicles({
                                                    fuelType: active
                                                        ? ''
                                                        : fuel,
                                                })
                                            }
                                            className={`cursor-pointer rounded px-2 py-1 text-xs transition ${
                                                active
                                                    ? 'bg-sky-100 font-medium text-sky-900 ring-1 ring-sky-300'
                                                    : 'bg-white text-stone-600 ring-1 ring-stone-200 hover:bg-stone-100'
                                            }`}
                                        >
                                            {fuel}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {facets.bodyStyles.length > 0 && (
                        <div className="border-t border-stone-200 pt-4">
                            <h2 className="mb-2 text-xs font-semibold tracking-wider text-stone-500 uppercase">
                                Body Style
                            </h2>
                            <div className="flex flex-wrap gap-1.5">
                                {facets.bodyStyles.map((style) => {
                                    const active = filters.bodyStyle === style;
                                    return (
                                        <button
                                            key={style}
                                            type="button"
                                            onClick={() =>
                                                fetchVehicles({
                                                    bodyStyle: active
                                                        ? ''
                                                        : style,
                                                })
                                            }
                                            className={`cursor-pointer rounded px-2 py-1 text-xs transition ${
                                                active
                                                    ? 'bg-sky-100 font-medium text-sky-900 ring-1 ring-sky-300'
                                                    : 'bg-white text-stone-600 ring-1 ring-stone-200 hover:bg-stone-100'
                                            }`}
                                        >
                                            {style}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </aside>

                <section>
                    <form
                        onSubmit={handleSearchSubmit}
                        className="mb-4 flex flex-wrap items-center gap-2"
                    >
                        <div className="relative flex-1 min-w-[220px]">
                            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" />
                            <input
                                type="text"
                                value={filters.q}
                                onChange={(e) => setFilter('q', e.target.value)}
                                placeholder="Search make, model, generation, or Wikidata QID..."
                                className="w-full rounded-md border border-stone-300 bg-white py-2 pr-3 pl-9 text-sm text-stone-900 placeholder:text-stone-400 focus:border-sky-500 focus:outline-none"
                            />
                        </div>
                        <button
                            type="submit"
                            className="cursor-pointer rounded-md border border-sky-200 bg-sky-50 px-4 py-2 text-sm font-medium text-sky-800 hover:bg-sky-100"
                        >
                            Search
                        </button>
                        {hasActiveFilters && (
                            <button
                                type="button"
                                onClick={handleReset}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-stone-200 bg-white px-3 py-2 text-sm text-stone-600 hover:bg-stone-100"
                            >
                                <X className="h-3.5 w-3.5" />
                                Reset
                            </button>
                        )}
                    </form>

                    {error && (
                        <p className="mb-4 rounded-md border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
                            {error}
                        </p>
                    )}

                    <div className="mb-3 flex items-center justify-between text-xs text-stone-500">
                        <span>
                            Showing {vehicles.length} of {total} entries
                        </span>
                    </div>

                    {isLoadingList && !vehicles.length ? (
                        <p className="py-12 text-center text-sm text-stone-400">
                            Loading catalog...
                        </p>
                    ) : !vehicles.length ? (
                        <div className="rounded-md border border-stone-200 bg-white py-12 text-center text-sm text-stone-500">
                            No entries match the current filters.
                        </div>
                    ) : (
                        <div className="divide-y divide-stone-200 overflow-hidden rounded-md border border-stone-200 bg-white">
                            {vehicles.map((vehicle) => (
                                <Link
                                    key={vehicle.id}
                                    to={`/vehicles/${encodeURIComponent(vehicle.slug)}`}
                                    className="group flex w-full items-start gap-4 px-4 py-4 text-left transition hover:bg-stone-50/80"
                                >
                                    {vehicle.primaryImageUrl ? (
                                        <img
                                            src={vehicle.primaryImageUrl}
                                            alt={`${vehicle.makeName} ${vehicle.modelName}`}
                                            className="hidden h-16 w-24 shrink-0 rounded border border-stone-200 object-cover sm:block"
                                        />
                                    ) : (
                                        <div className="hidden h-16 w-24 shrink-0 flex-col items-center justify-center rounded border border-stone-200 bg-stone-50 text-center sm:flex">
                                            <span className="font-serif text-xs font-semibold text-stone-600">
                                                {vehicle.makeName.slice(0, 10)}
                                            </span>
                                            <span className="mt-0.5 text-[10px] text-stone-400">
                                                {vehicle.yearStart ?? 'Wiki'}
                                            </span>
                                        </div>
                                    )}

                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                                            <h3 className="font-serif text-base font-semibold text-stone-900 group-hover:text-sky-700">
                                                {vehicle.makeName}{' '}
                                                {vehicle.modelName}{' '}
                                                <span className="font-sans text-sm font-normal text-stone-500">
                                                    — {vehicle.name}
                                                </span>
                                            </h3>
                                            <span className="text-xs font-medium text-stone-500">
                                                {formatYears(
                                                    vehicle.yearStart,
                                                    vehicle.yearEnd
                                                )}
                                            </span>
                                        </div>

                                        {vehicle.summary && (
                                            <p className="mt-1 line-clamp-2 text-sm text-stone-600">
                                                {vehicle.summary}
                                            </p>
                                        )}

                                        <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
                                            {vehicle.makeCountry && (
                                                <span className="text-stone-500">
                                                    {vehicle.makeCountry}
                                                </span>
                                            )}
                                            {vehicle.fuelType && (
                                                <span
                                                    className={`rounded px-1.5 py-0.5 font-medium ring-1 ${fuelBadgeClass(
                                                        vehicle.fuelType
                                                    )}`}
                                                >
                                                    {vehicle.fuelType}
                                                </span>
                                            )}
                                            {vehicle.bodyStyle && (
                                                <span className="rounded bg-stone-100 px-1.5 py-0.5 text-stone-600">
                                                    {vehicle.bodyStyle}
                                                </span>
                                            )}
                                            {vehicle.powerKw !== null && (
                                                <span className="text-stone-500">
                                                    {vehicle.powerKw} kW
                                                </span>
                                            )}
                                            {vehicle.co2Gkm !== null && (
                                                <span className="text-stone-500">
                                                    {vehicle.co2Gkm} g/km CO₂
                                                </span>
                                            )}
                                            {vehicle.wikidataQid && (
                                                <span className="font-mono text-[11px] text-stone-400">
                                                    {vehicle.wikidataQid}
                                                </span>
                                            )}

                                            <span className="ml-auto inline-flex items-center gap-1 text-stone-500">
                                                <MessageSquare className="h-3.5 w-3.5 text-stone-400" />
                                                {vehicle.commentCount}
                                            </span>
                                        </div>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </main>
    );
};
