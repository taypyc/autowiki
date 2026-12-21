export interface CommentFormValues {
    author: string;
    email: string;
    homePage: string;
    captcha: string;
    text: string;
}

export interface CommentFormErrors {
    author?: string;
    email?: string;
    homePage?: string;
    captcha?: string;
    text?: string;
}

const ALPHANUMERIC_LATIN = /^[A-Za-z0-9]+$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CAPTCHA_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export const generateCaptchaCode = (length = 6): string => {
    let result = '';
    for (let i = 0; i < length; i += 1) {
        const index = Math.floor(Math.random() * CAPTCHA_CHARS.length);
        result += CAPTCHA_CHARS[index];
    }
    return result;
};

export const renderCaptchaDataUrl = (code: string): string => {
    if (typeof document === 'undefined') return '';

    const canvas = document.createElement('canvas');
    canvas.width = 150;
    canvas.height = 42;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    ctx.fillStyle = '#eef2f7';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (let i = 0; i < 4; i += 1) {
        ctx.strokeStyle = `rgba(100, 116, 139, ${0.25 + Math.random() * 0.25})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(Math.random() * canvas.width, Math.random() * canvas.height);
        ctx.lineTo(Math.random() * canvas.width, Math.random() * canvas.height);
        ctx.stroke();
    }

    for (let i = 0; i < 24; i += 1) {
        ctx.fillStyle = `rgba(71, 85, 105, ${0.2 + Math.random() * 0.3})`;
        ctx.fillRect(
            Math.random() * canvas.width,
            Math.random() * canvas.height,
            2,
            2
        );
    }

    ctx.textBaseline = 'middle';
    const step = (canvas.width - 20) / code.length;
    for (let i = 0; i < code.length; i += 1) {
        ctx.save();
        const x = 14 + i * step + step / 4;
        const y = canvas.height / 2 + (Math.random() * 6 - 3);
        const angle = (Math.random() - 0.5) * 0.35;
        ctx.translate(x, y);
        ctx.rotate(angle);
        ctx.font = '700 20px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillStyle = '#1e293b';
        ctx.fillText(code[i], 0, 0);
        ctx.restore();
    }

    return canvas.toDataURL('image/png');
};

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
