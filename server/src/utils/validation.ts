export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const ALPHANUMERIC_LATIN = /^[A-Za-z0-9]+$/;

export const isValidHttpUrl = (raw: string): boolean => {
    try {
        const parsed = new URL(raw);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
        return false;
    }
};
