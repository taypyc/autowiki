import React, { useEffect } from 'react';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';

import { useVehiclesStore } from '../../data/stores/useVehiclesStore';
import { CommentsList } from '../CommentsList';

const SPEC_LABELS: Record<string, string> = {
    engine: 'Engine / Motor',
    displacementCc: 'Displacement',
    horsepower: 'Horsepower',
    torqueNm: 'Torque',
    transmission: 'Transmission',
    drivetrain: 'Drivetrain',
    batteryKwh: 'Battery',
    rangeKm: 'Range',
    mpgCombined: 'EPA Combined',
    curbWeightKg: 'Curb Weight',
    lengthMm: 'Length',
    wheelbaseMm: 'Wheelbase',
    platform: 'Platform',
    assembly: 'Assembly',
};

const formatSpecValue = (key: string, value: unknown): string => {
    const str = String(value);
    switch (key) {
        case 'displacementCc':
            return `${str} cc`;
        case 'horsepower':
            return `${str} hp`;
        case 'torqueNm':
            return `${str} Nm`;
        case 'batteryKwh':
            return `${str} kWh`;
        case 'rangeKm':
            return `${str} km`;
        case 'mpgCombined':
            return `${str} mpg`;
        case 'curbWeightKg':
            return `${str} kg`;
        case 'lengthMm':
        case 'wheelbaseMm':
            return `${str} mm`;
        default:
            return str;
    }
};

const formatYears = (start: number | null, end: number | null): string => {
    if (!start && !end) return '—';
    if (start && !end) return `${start}–present`;
    if (!start && end) return `–${end}`;
    return `${start}–${end}`;
};

export const VehicleDetailView: React.FC = () => {
    const { slug = '' } = useParams<{ slug: string }>();
    const [selectedVehicle, isLoadingDetail, error, fetchVehicleBySlug] =
        useVehiclesStore((state) => [
            state.selectedVehicle,
            state.isLoadingDetail,
            state.error,
            state.fetchVehicleBySlug,
        ]);

    useEffect(() => {
        fetchVehicleBySlug(slug);
    }, [fetchVehicleBySlug, slug]);

    if (isLoadingDetail && !selectedVehicle) {
        return (
            <div className="mx-auto max-w-6xl px-4 py-12 text-center text-sm text-stone-500">
                Loading article...
            </div>
        );
    }

    if (error || !selectedVehicle) {
        return (
            <div className="mx-auto max-w-6xl px-4 py-10">
                <Link
                    to="/"
                    className="mb-4 inline-flex items-center gap-1.5 text-sm text-sky-700 hover:underline"
                >
                    <ArrowLeft className="h-4 w-4" />
                    Back to Directory
                </Link>
                <p className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                    {error || 'Vehicle not found.'}
                </p>
            </div>
        );
    }

    const specEntries = Object.entries(selectedVehicle.specs || {}).filter(
        ([, value]) => value !== null && value !== undefined && value !== ''
    );
    const primaryMedia = selectedVehicle.media[0] ?? null;

    const infoboxRows: Array<[string, string]> = [
        ['Manufacturer', selectedVehicle.makeName],
        ...(selectedVehicle.makeCountry
            ? [['Country', selectedVehicle.makeCountry] as [string, string]]
            : []),
        ['Model', selectedVehicle.modelName],
        [
            'Production',
            formatYears(selectedVehicle.yearStart, selectedVehicle.yearEnd),
        ],
        ...(selectedVehicle.bodyStyle
            ? [['Body Style', selectedVehicle.bodyStyle] as [string, string]]
            : []),
        ...(selectedVehicle.fuelType
            ? [['Fuel / Powertrain', selectedVehicle.fuelType] as [string, string]]
            : []),
        ...(selectedVehicle.powerKw !== null
            ? [
                  [
                      'Output',
                      `${selectedVehicle.powerKw} kW (${Math.round(selectedVehicle.powerKw * 1.341)} hp)`,
                  ] as [string, string],
              ]
            : []),
        ...(selectedVehicle.co2Gkm !== null
            ? [['CO₂ Emissions', `${selectedVehicle.co2Gkm} g/km`] as [string, string]]
            : []),
        ...specEntries.map(
            ([key, val]) =>
                [SPEC_LABELS[key] ?? key, formatSpecValue(key, val)] as [
                    string,
                    string,
                ]
        ),
    ];

    return (
        <article className="mx-auto max-w-6xl px-4 py-6">
            <title>{`${selectedVehicle.makeName} ${selectedVehicle.modelName} (${selectedVehicle.name}) — AutoWiki`}</title>
            <nav className="mb-5 flex flex-wrap items-center gap-2 text-xs text-stone-500">
                <Link
                    to="/"
                    className="inline-flex items-center gap-1 font-medium text-sky-700 hover:underline"
                >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Directory
                </Link>
                <span>/</span>
                <span>{selectedVehicle.makeName}</span>
                <span>/</span>
                <span>{selectedVehicle.modelName}</span>
                <span>/</span>
                <span className="text-stone-800">{selectedVehicle.name}</span>
            </nav>

            <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[1fr_320px]">
                <div className="min-w-0">
                    <div className="border-b border-stone-200 pb-4">
                        <h1 className="font-serif text-3xl font-bold tracking-tight text-stone-900">
                            {selectedVehicle.makeName}{' '}
                            {selectedVehicle.modelName}{' '}
                            <span className="font-normal text-stone-500">
                                ({selectedVehicle.name})
                            </span>
                        </h1>
                        <p className="mt-1.5 text-sm text-stone-500">
                            {formatYears(
                                selectedVehicle.yearStart,
                                selectedVehicle.yearEnd
                            )}
                            {selectedVehicle.makeCountry
                                ? ` · ${selectedVehicle.makeCountry}`
                                : ''}
                            {selectedVehicle.bodyStyle
                                ? ` · ${selectedVehicle.bodyStyle}`
                                : ''}
                        </p>
                    </div>

                    {selectedVehicle.siblings.length > 1 && (
                        <div className="mt-4 flex flex-wrap items-center gap-1 border-b border-stone-200">
                            {selectedVehicle.siblings.map((sibling) => {
                                const isCurrent =
                                    sibling.slug === selectedVehicle.slug;
                                return (
                                    <Link
                                        key={sibling.id}
                                        to={`/vehicles/${encodeURIComponent(sibling.slug)}`}
                                        className={`-mb-px border-b-2 px-3 py-2 text-xs font-medium transition ${
                                            isCurrent
                                                ? 'border-sky-600 text-sky-800'
                                                : 'border-transparent text-stone-500 hover:border-stone-300 hover:text-stone-800'
                                        }`}
                                    >
                                        {sibling.name} (
                                        {formatYears(
                                            sibling.yearStart,
                                            sibling.yearEnd
                                        )}
                                        )
                                    </Link>
                                );
                            })}
                        </div>
                    )}

                    <div className="mt-5 rounded-md border border-stone-200 bg-white p-5">
                        <h2 className="mb-2 text-xs font-semibold tracking-wider text-stone-500 uppercase">
                            Overview
                        </h2>
                        <p className="text-[15px] leading-relaxed text-stone-700">
                            {selectedVehicle.summary ||
                                'No editorial overview has been imported for this entry yet.'}
                        </p>

                        <div className="mt-4 border-t border-stone-100 pt-3 text-xs text-stone-500">
                            <span className="font-medium text-stone-600">
                                Sources &amp; License (
                                {selectedVehicle.sourceLicense}):
                            </span>{' '}
                            {selectedVehicle.attributionText ||
                                `Imported from ${selectedVehicle.source}.`}
                        </div>
                    </div>

                    <CommentsList
                        entityType="generation"
                        entityId={selectedVehicle.id}
                        heading={`Discussion — ${selectedVehicle.makeName} ${selectedVehicle.modelName} ${selectedVehicle.name}`}
                    />
                </div>

                <aside className="overflow-hidden rounded-md border border-stone-200 bg-white lg:sticky lg:top-16">
                    <div className="border-b border-stone-200 bg-stone-100/80 px-4 py-2.5 text-center">
                        <div className="font-serif text-sm font-bold text-stone-900">
                            {selectedVehicle.makeName}{' '}
                            {selectedVehicle.modelName}
                        </div>
                        <div className="text-xs text-stone-500">
                            {selectedVehicle.name}
                        </div>
                    </div>

                    {primaryMedia && (
                        <figure className="border-b border-stone-200 bg-stone-50">
                            <img
                                src={primaryMedia.imageUrl}
                                alt={
                                    primaryMedia.caption ||
                                    `${selectedVehicle.makeName} ${selectedVehicle.modelName}`
                                }
                                className="h-48 w-full object-cover"
                            />
                            <figcaption className="px-3 py-1.5 text-[11px] text-stone-500">
                                {primaryMedia.author && (
                                    <span>{primaryMedia.author} · </span>
                                )}
                                <span>{primaryMedia.license}</span>
                            </figcaption>
                        </figure>
                    )}

                    <dl className="divide-y divide-stone-100 text-xs">
                        {infoboxRows.map(([label, value]) => (
                            <div
                                key={label}
                                className="grid grid-cols-[115px_1fr] gap-2 px-3.5 py-2 odd:bg-stone-50/60"
                            >
                                <dt className="font-medium text-stone-500">
                                    {label}
                                </dt>
                                <dd className="text-stone-900">{value}</dd>
                            </div>
                        ))}
                    </dl>

                    {(selectedVehicle.wikidataQid ||
                        selectedVehicle.wikipediaUrl) && (
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs">
                            {selectedVehicle.wikidataQid && (
                                <a
                                    href={`https://www.wikidata.org/wiki/${selectedVehicle.wikidataQid}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 font-mono text-stone-600 hover:text-sky-700 hover:underline"
                                >
                                    Wikidata: {selectedVehicle.wikidataQid}
                                    <ExternalLink className="h-3 w-3" />
                                </a>
                            )}
                            {selectedVehicle.wikipediaUrl && (
                                <a
                                    href={selectedVehicle.wikipediaUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 font-medium text-sky-700 hover:underline"
                                >
                                    Wikipedia
                                    <ExternalLink className="h-3 w-3" />
                                </a>
                            )}
                        </div>
                    )}
                </aside>
            </div>
        </article>
    );
};
