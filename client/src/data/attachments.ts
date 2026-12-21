export type AttachmentMimeType =
    | 'image/jpeg'
    | 'image/png'
    | 'image/gif'
    | 'text/plain';

export interface CommentAttachment {
    name: string;
    type: AttachmentMimeType;
    size: number;
    data: string;
    width?: number;
    height?: number;
}

export const MAX_IMAGE_WIDTH = 320;
export const MAX_IMAGE_HEIGHT = 240;
export const MAX_TEXT_BYTES = 100 * 1024;
export const ATTACHMENT_ACCEPT = '.jpg,.jpeg,.gif,.png,.txt,image/jpeg,image/gif,image/png,text/plain';

const IMAGE_MIME_BY_EXT: Record<string, AttachmentMimeType> = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.gif': 'image/gif',
};

const getExtension = (name: string): string => {
    const idx = name.lastIndexOf('.');
    return idx >= 0 ? name.slice(idx).toLowerCase() : '';
};

const resolveMimeType = (file: File): AttachmentMimeType | null => {
    const ext = getExtension(file.name);
    if (ext === '.txt' && (!file.type || file.type === 'text/plain')) {
        return 'text/plain';
    }
    if (
        file.type === 'image/jpeg' ||
        file.type === 'image/png' ||
        file.type === 'image/gif'
    ) {
        return file.type;
    }
    return IMAGE_MIME_BY_EXT[ext] ?? null;
};

const readAsDataUrl = (file: Blob): Promise<string> =>
    new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result ?? ''));
        reader.onerror = () => reject(new Error('Failed to read file.'));
        reader.readAsDataURL(file);
    });

const loadImage = (src: string): Promise<HTMLImageElement> =>
    new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('Failed to decode image.'));
        img.src = src;
    });

const dataUrlByteSize = (dataUrl: string): number => {
    const commaIdx = dataUrl.indexOf(',');
    if (commaIdx < 0) return 0;
    const base64 = dataUrl.slice(commaIdx + 1);
    const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
    return Math.max(0, Math.floor((base64.length * 3) / 4) - padding);
};

export const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    return `${(bytes / 1024).toFixed(1)} KB`;
};

export const isImageAttachment = (attachment: CommentAttachment): boolean =>
    attachment.type.startsWith('image/');

export const processAttachmentFile = async (
    file: File
): Promise<CommentAttachment> => {
    const mimeType = resolveMimeType(file);
    if (!mimeType) {
        throw new Error('Allowed formats: JPG, GIF, PNG images or TXT files.');
    }

    if (mimeType === 'text/plain') {
        if (file.size > MAX_TEXT_BYTES) {
            throw new Error('Text file must not exceed 100 KB.');
        }
        const text = await file.text();
        const byteSize = new TextEncoder().encode(text).byteLength;
        if (byteSize > MAX_TEXT_BYTES) {
            throw new Error('Text file must not exceed 100 KB.');
        }
        return {
            name: file.name,
            type: 'text/plain',
            size: byteSize,
            data: text,
        };
    }

    const originalDataUrl = await readAsDataUrl(file);
    const img = await loadImage(originalDataUrl);
    const { naturalWidth, naturalHeight } = img;

    if (naturalWidth <= MAX_IMAGE_WIDTH && naturalHeight <= MAX_IMAGE_HEIGHT) {
        return {
            name: file.name,
            type: mimeType,
            size: dataUrlByteSize(originalDataUrl),
            data: originalDataUrl,
            width: naturalWidth,
            height: naturalHeight,
        };
    }

    const scale = Math.min(
        MAX_IMAGE_WIDTH / naturalWidth,
        MAX_IMAGE_HEIGHT / naturalHeight
    );
    const targetWidth = Math.max(1, Math.round(naturalWidth * scale));
    const targetHeight = Math.max(1, Math.round(naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
        throw new Error('Canvas is not supported in this browser.');
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    const outputType: AttachmentMimeType =
        mimeType === 'image/jpeg' ? 'image/jpeg' : 'image/png';
    const resizedDataUrl = canvas.toDataURL(outputType, 0.9);
    const resizedName =
        mimeType === 'image/gif'
            ? file.name.replace(/\.gif$/i, '.png')
            : file.name;

    return {
        name: resizedName,
        type: outputType,
        size: dataUrlByteSize(resizedDataUrl),
        data: resizedDataUrl,
        width: targetWidth,
        height: targetHeight,
    };
};
