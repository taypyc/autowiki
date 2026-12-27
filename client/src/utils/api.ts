export const parseApiError = async (res: Response): Promise<string> => {
    const data = await res.json().catch(() => null);
    if (typeof data?.message === 'string') return data.message;
    if (Array.isArray(data?.message)) return data.message.join(', ');
    return `Request failed (${res.status})`;
};
