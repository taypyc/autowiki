import type { CommentFormErrors, CommentFormValues } from './types';

const ALPHANUMERIC_LATIN = /^[A-Za-z0-9]+$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const isValidHttpUrl = (raw: string): boolean => {
    try {
        const parsed = new URL(raw);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
        return false;
    }
};

export const validateCommentForm = (
    values: CommentFormValues,
    expectedCaptcha: string
): CommentFormErrors => {
    const errors: CommentFormErrors = {};

    const author = values.author.trim();
    if (!author) {
        errors.author = 'User Name is required.';
    } else if (!ALPHANUMERIC_LATIN.test(author)) {
        errors.author = 'Use only Latin letters and digits.';
    }

    const email = values.email.trim();
    if (!email) {
        errors.email = 'E-mail is required.';
    } else if (!EMAIL_REGEX.test(email)) {
        errors.email = 'Enter a valid e-mail address.';
    }

    const homePage = values.homePage.trim();
    if (homePage && !isValidHttpUrl(homePage)) {
        errors.homePage = 'Enter a valid URL (http:// or https://).';
    }

    const captcha = values.captcha.trim();
    if (!captcha) {
        errors.captcha = 'CAPTCHA is required.';
    } else if (!ALPHANUMERIC_LATIN.test(captcha)) {
        errors.captcha = 'Use only Latin letters and digits.';
    } else if (captcha.toUpperCase() !== expectedCaptcha.toUpperCase()) {
        errors.captcha = 'CAPTCHA does not match.';
    }

    const plainText = values.text.replace(/<[^>]*>/g, '').trim();
    if (!plainText) {
        errors.text = 'Text is required.';
    }

    return errors;
};
