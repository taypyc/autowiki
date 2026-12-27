export const formatYears = (
    start: number | null,
    end: number | null
): string => {
    if (!start && !end) return '-';
    if (start && !end) return `${start}-present`;
    if (!start && end) return `-${end}`;
    return `${start}-${end}`;
};
