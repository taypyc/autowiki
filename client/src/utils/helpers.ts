import type { GenerateId } from './types';

export const generateId: GenerateId = () =>
    Math.random().toString(16).slice(2) + new Date().getTime().toString(36);

export const formatYears = (
    start: number | null,
    end: number | null
): string => {
    if (!start && !end) return '-';
    if (start && !end) return `${start}-present`;
    if (!start && end) return `-${end}`;
    return `${start}-${end}`;
};
