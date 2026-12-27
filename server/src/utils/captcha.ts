import { createHash, createHmac, randomInt, timingSafeEqual } from 'node:crypto';

import { getJwtSecret } from './auth';
import { fromBase64Url, toBase64Url } from './encoding';

const CAPTCHA_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CAPTCHA_TTL_SECONDS = 60 * 5;

const hashCode = (code: string): string =>
    createHash('sha256').update(code.toUpperCase()).digest('hex');

const renderCaptchaSvgDataUrl = (code: string): string => {
    const width = 150;
    const height = 42;

    const lines = Array.from({ length: 4 }, () => {
        const x1 = randomInt(0, width);
        const y1 = randomInt(0, height);
        const x2 = randomInt(0, width);
        const y2 = randomInt(0, height);
        return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#64748b" stroke-opacity="0.35" stroke-width="1"/>`;
    }).join('');

    const dots = Array.from({ length: 20 }, () => {
        const x = randomInt(0, width);
        const y = randomInt(0, height);
        return `<rect x="${x}" y="${y}" width="2" height="2" fill="#475569" fill-opacity="0.35"/>`;
    }).join('');

    const step = (width - 20) / code.length;
    const letters = code
        .split('')
        .map((ch, i) => {
            const x = Math.round(14 + i * step + step / 4);
            const y = Math.round(height / 2 + randomInt(-3, 4));
            const angle = randomInt(-15, 16);
            return `<text x="${x}" y="${y}" transform="rotate(${angle} ${x} ${y})" font-family="ui-monospace, Menlo, monospace" font-size="20" font-weight="700" fill="#1e293b" dominant-baseline="central">${ch}</text>`;
        })
        .join('');

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="${width}" height="${height}" fill="#eef2f7"/>${lines}${dots}${letters}</svg>`;
    return `data:image/svg+xml;base64,${Buffer.from(svg, 'utf8').toString('base64')}`;
};

export const createCaptchaChallenge = (): {
    imageDataUrl: string;
    captchaToken: string;
} => {
    let code = '';
    for (let i = 0; i < 6; i += 1) {
        code += CAPTCHA_CHARS[randomInt(0, CAPTCHA_CHARS.length)];
    }

    const payload = toBase64Url(
        JSON.stringify({
            hash: hashCode(code),
            exp: Math.floor(Date.now() / 1000) + CAPTCHA_TTL_SECONDS,
        })
    );
    const sig = toBase64Url(
        createHmac('sha256', getJwtSecret()).update(payload).digest()
    );

    return {
        imageDataUrl: renderCaptchaSvgDataUrl(code),
        captchaToken: `${payload}.${sig}`,
    };
};

export const verifyCaptchaChallenge = (
    token?: string,
    answer?: string
): boolean => {
    if (!token || !answer) return false;
    const trimmed = answer.trim();
    if (!trimmed) return false;

    const parts = token.split('.');
    if (parts.length !== 2) return false;

    const [payload, signature] = parts;
    const expectedSig = toBase64Url(
        createHmac('sha256', getJwtSecret()).update(payload).digest()
    );

    const sigBuf = Buffer.from(signature);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
        return false;
    }

    try {
        const parsed = JSON.parse(fromBase64Url(payload)) as {
            hash?: string;
            exp?: number;
        };
        if (!parsed.hash || !parsed.exp) return false;
        if (parsed.exp < Math.floor(Date.now() / 1000)) return false;

        const actualBuf = Buffer.from(hashCode(trimmed), 'hex');
        const expectedBuf = Buffer.from(parsed.hash, 'hex');
        if (actualBuf.length !== expectedBuf.length) return false;
        return timingSafeEqual(actualBuf, expectedBuf);
    } catch {
        return false;
    }
};
