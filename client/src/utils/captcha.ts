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
