import { isValidHttpUrl } from '@/data/validation';

const escapeHtml = (text: string): string =>
    text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

const escapeAttr = (text: string): string =>
    escapeHtml(text).replace(/"/g, '&quot;');

const serializeNode = (node: Node, forRender: boolean): string => {
    if (node.nodeType === Node.TEXT_NODE) {
        return escapeHtml((node.textContent ?? '').replace(/\u200b/g, ''));
    }

    if (node.nodeType !== Node.ELEMENT_NODE) {
        return '';
    }

    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();

    if (tag === 'script' || tag === 'style') {
        return '';
    }

    if (tag === 'br') {
        return '\n';
    }

    const children = Array.from(el.childNodes)
        .map((child) => serializeNode(child, forRender))
        .join('');

    if (tag === 'strong' || tag === 'b') {
        return children ? `<strong>${children}</strong>` : '';
    }

    if (tag === 'i' || tag === 'em') {
        return children ? `<i>${children}</i>` : '';
    }

    if (tag === 'code') {
        return children ? `<code>${children}</code>` : '';
    }

    if (tag === 'a') {
        const href = el.getAttribute('href')?.trim() ?? '';
        const title = el.getAttribute('title')?.trim() ?? '';
        if (!children) return '';
        if (!isValidHttpUrl(href)) return children;

        const attrs = [`href="${escapeAttr(href)}"`];
        if (title) attrs.push(`title="${escapeAttr(title)}"`);
        if (forRender) {
            attrs.push('target="_blank"', 'rel="noopener noreferrer"');
        }
        return `<a ${attrs.join(' ')}>${children}</a>`;
    }

    if (tag === 'div' || tag === 'p') {
        return children ? `${children}\n` : '\n';
    }

    return children;
};

export const sanitizeCommentHtml = (
    raw: string,
    options?: { forRender?: boolean }
): string => {
    if (typeof DOMParser === 'undefined') {
        return escapeHtml(raw);
    }

    const doc = new DOMParser().parseFromString(raw, 'text/html');
    const serialized = Array.from(doc.body.childNodes)
        .map((child) => serializeNode(child, Boolean(options?.forRender)))
        .join('');

    return serialized.replace(/\n{3,}/g, '\n\n').replace(/\n$/, '');
};

export const getPlainText = (html: string): string => {
    if (typeof DOMParser === 'undefined') return html.replace(/\u200b/g, '');
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return (doc.body.textContent ?? '').replace(/\u200b/g, '').trim();
};

export const hasVisibleText = (html: string): boolean =>
    getPlainText(html).length > 0;
