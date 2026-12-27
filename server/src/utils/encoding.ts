export const toBase64Url = (input: Buffer | string): string =>
    Buffer.from(input).toString('base64url');

export const fromBase64Url = (input: string): string =>
    Buffer.from(input, 'base64url').toString('utf8');
