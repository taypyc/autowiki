import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Copy, Download, FileText, X } from 'lucide-react';
import { toast } from 'sonner';

import {
    CommentAttachment,
    formatFileSize,
    isImageAttachment,
} from '@/data/attachments';

interface AttachmentLightboxProps {
    attachment: CommentAttachment;
    onClose: () => void;
}

export const AttachmentLightbox: React.FC<AttachmentLightboxProps> = ({
    attachment,
    onClose,
}) => {
    const isImage = isImageAttachment(attachment);

    useEffect(() => {
        const onKeyDown = (evt: KeyboardEvent) => {
            if (evt.key === 'Escape') onClose();
        };
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', onKeyDown);

        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener('keydown', onKeyDown);
        };
    }, [onClose]);

    const handleDownload = () => {
        const link = document.createElement('a');
        if (isImage) {
            link.href = attachment.data;
        } else {
            const blob = new Blob([attachment.data], {
                type: 'text/plain;charset=utf-8',
            });
            link.href = URL.createObjectURL(blob);
        }
        link.download = attachment.name;
        document.body.appendChild(link);
        link.click();
        link.remove();
        if (!isImage) {
            setTimeout(() => URL.revokeObjectURL(link.href), 1000);
        }
    };

    const handleCopyText = async () => {
        try {
            await navigator.clipboard.writeText(attachment.data);
            toast.success('Copied text to clipboard');
        } catch {
            toast.error('Failed to copy text');
        }
    };

    return createPortal(
        <div
            role="dialog"
            aria-modal="true"
            aria-label={attachment.name}
            onClick={onClose}
            className="animate-lightbox-fade fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
        >
            <div
                onClick={(evt) => evt.stopPropagation()}
                className="animate-lightbox-zoom relative max-h-[90vh] max-w-[92vw]"
            >
                {isImage ? (
                    <div className="overflow-hidden rounded-md bg-white p-2 shadow-2xl">
                        <img
                            src={attachment.data}
                            alt={attachment.name}
                            className="max-h-[75vh] max-w-[85vw] rounded-xs object-contain mx-auto"
                        />
                        <div className="mt-2 flex items-center justify-between gap-4 px-1 text-xs text-stone-600">
                            <span className="truncate font-medium text-stone-800">
                                {attachment.name}{' '}
                                <span className="font-normal text-stone-400">
                                    ({formatFileSize(attachment.size)})
                                </span>
                            </span>
                            <div className="flex shrink-0 items-center gap-1.5">
                                <button
                                    type="button"
                                    onClick={handleDownload}
                                    className="inline-flex cursor-pointer items-center gap-1 rounded px-2 py-1 text-stone-600 hover:bg-stone-100 hover:text-stone-900"
                                >
                                    <Download className="h-3.5 w-3.5" />
                                    Save
                                </button>
                                <button
                                    type="button"
                                    onClick={onClose}
                                    aria-label="Close preview"
                                    className="cursor-pointer rounded p-1 text-stone-500 hover:bg-stone-100 hover:text-stone-900"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="flex w-[min(680px,92vw)] max-h-[85vh] flex-col overflow-hidden rounded-md bg-white shadow-2xl">
                        <div className="flex items-center justify-between gap-3 border-b border-stone-200 bg-stone-50 px-4 py-3">
                            <div className="flex min-w-0 items-center gap-2">
                                <FileText className="h-4 w-4 shrink-0 text-stone-500" />
                                <span className="truncate text-sm font-semibold text-stone-800">
                                    {attachment.name}
                                </span>
                                <span className="shrink-0 text-xs text-stone-400">
                                    {formatFileSize(attachment.size)}
                                </span>
                            </div>
                            <div className="flex shrink-0 items-center gap-1">
                                <button
                                    type="button"
                                    onClick={handleCopyText}
                                    className="inline-flex cursor-pointer items-center gap-1 rounded px-2 py-1 text-xs text-stone-600 hover:bg-stone-200/70 hover:text-stone-900"
                                >
                                    <Copy className="h-3.5 w-3.5" />
                                    Copy
                                </button>
                                <button
                                    type="button"
                                    onClick={handleDownload}
                                    className="inline-flex cursor-pointer items-center gap-1 rounded px-2 py-1 text-xs text-stone-600 hover:bg-stone-200/70 hover:text-stone-900"
                                >
                                    <Download className="h-3.5 w-3.5" />
                                    Save
                                </button>
                                <button
                                    type="button"
                                    onClick={onClose}
                                    aria-label="Close preview"
                                    className="cursor-pointer rounded p-1 text-stone-500 hover:bg-stone-200/70 hover:text-stone-900"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>
                        </div>
                        <pre className="flex-1 overflow-auto bg-white p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap wrap-break-word text-stone-800">
                            {attachment.data}
                        </pre>
                    </div>
                )}
            </div>
        </div>,
        document.body
    );
};
