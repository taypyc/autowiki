import sanitizeHtml from 'sanitize-html';

const SANITIZE_OPTIONS: sanitizeHtml.IOptions = {
    allowedTags: ['a', 'code', 'i', 'strong'],
    allowedAttributes: {
        a: ['href', 'title'],
    },
    allowedSchemes: ['http', 'https'],
    allowedSchemesAppliedToAttributes: ['href'],
    transformTags: {
        b: 'strong',
        em: 'i',
    },
    disallowedTagsMode: 'discard',
};

export const sanitizeCommentHtml = (raw: string): string =>
    sanitizeHtml(raw, SANITIZE_OPTIONS).trim();
