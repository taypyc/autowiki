import { FilterXSS } from 'xss';

import { isValidHttpUrl } from './validation';

const escapeAttr = (value: string): string =>
    value
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

const sanitize = new FilterXSS({
    whiteList: {
        a: ['href', 'title'],
        code: [],
        i: [],
        strong: [],
        b: [],
        em: [],
    },
    stripIgnoreTag: true,
    stripIgnoreTagBody: ['script', 'style'],
    onTag(tag, html) {
        if (tag === 'b') return html.replace(/^<(\/?)b\b/i, '<$1strong');
        if (tag === 'em') return html.replace(/^<(\/?)em\b/i, '<$1i');
        return undefined;
    },
    safeAttrValue(tag, name, value) {
        if (tag === 'a' && name === 'href') {
            return isValidHttpUrl(value.trim()) ? escapeAttr(value.trim()) : '';
        }
        if (tag === 'a' && name === 'title') {
            return escapeAttr(value.trim());
        }
        return '';
    },
});

export const sanitizeCommentHtml = (raw: string): string =>
    sanitize.process(raw).trim();
