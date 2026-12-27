import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

import type { JwtPayload } from '../auth/auth.types';
import { fromBase64Url, toBase64Url } from './encoding';

const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7;

export const getJwtSecret = (): string => {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        throw new Error('JWT_SECRET environment variable is required.');
    }
    return secret;
};

export const hashPassword = (password: string): string => {
    const salt = randomBytes(16).toString('hex');
    const derived = scryptSync(password, salt, 64).toString('hex');
    return `${salt}:${derived}`;
};

export const verifyPassword = (password: string, storedHash: string): boolean => {
    const [salt, keyHex] = storedHash.split(':');
    if (!salt || !keyHex) return false;

    const derived = scryptSync(password, salt, 64);
    const stored = Buffer.from(keyHex, 'hex');
    if (derived.length !== stored.length) return false;

    return timingSafeEqual(derived, stored);
};

export const signJwt = (user: { id: string; email: string; name: string }): string => {
    const now = Math.floor(Date.now() / 1000);
    const header = toBase64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const jwtPayload: JwtPayload = {
        sub: user.id,
        email: user.email,
        name: user.name,
        iat: now,
        exp: now + TOKEN_TTL_SECONDS,
    };
    const payload = toBase64Url(JSON.stringify(jwtPayload));
    const signingInput = `${header}.${payload}`;
    const signature = toBase64Url(
        createHmac('sha256', getJwtSecret()).update(signingInput).digest()
    );
    return `${signingInput}.${signature}`;
};

export const verifyJwt = (token: string): JwtPayload | null => {
    const parts = token.split('.');
    if (parts.length !== 3) return null;

    const [header, payload, signature] = parts;
    const signingInput = `${header}.${payload}`;
    const expected = toBase64Url(
        createHmac('sha256', getJwtSecret()).update(signingInput).digest()
    );

    const sigBuf = Buffer.from(signature);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
        return null;
    }

    try {
        const parsed = JSON.parse(fromBase64Url(payload)) as JwtPayload;
        if (!parsed.sub || !parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
            return null;
        }
        return parsed;
    } catch {
        return null;
    }
};
