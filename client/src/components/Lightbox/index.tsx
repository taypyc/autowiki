import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Copy, Download, FileText, X } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@components/Button';
import { formatFileSize, isImageAttachment } from '@utils/attachments';

import type { LightboxProps } from './types';

export const Lightbox: React.FC<LightboxProps> = ({
    id,
    attachment,
    onClose,
}) => {
    const popoverRef = useRef<HTMLDivElement | null>(null);
    const isImage = isImageAttachment(attachment);

    useEffect(() => {
        const el = popoverRef.current;
        if (!el) return;

        let previousOverflow = '';
        let previousInert = false;
        const appRoot = document.getElementById('root');

        const unlockBackground = () => {
            document.body.style.overflow = previousOverflow;
            if (appRoot) {
                appRoot.inert = previousInert;
            }
        };

        const handleToggle = (evt: Event) => {
            const toggleEvent = evt as Event & { newState?: string };
            if (toggleEvent.newState === 'open') {
                previousOverflow = document.body.style.overflow;
                document.body.style.overflow = 'hidden';
                if (appRoot) {
                    previousInert = appRoot.inert;
                    appRoot.inert = true;
                }
            } else if (toggleEvent.newState === 'closed') {
                unlockBackground();
                onClose?.();
            }
        };

        el.addEventListener('toggle', handleToggle);

        if (
            onClose &&
            typeof el.showPopover === 'function' &&
            !el.matches(':popover-open')
        ) {
            el.showPopover();
        }

        return () => {
            unlockBackground();
            el.removeEventListener('toggle', handleToggle);
        };
    }, [onClose]);

    const closeLightbox = () => {
        const el = popoverRef.current;
        if (el && typeof el.hidePopover === 'function' && el.matches(':popover-open')) {
            el.hidePopover();
        } else {
            onClose?.();
        }
    };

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
            ref={popoverRef}
            id={id}
            popover="auto"
            role="dialog"
            aria-modal="true"
            aria-label={attachment.name}
            className="animate-lightbox-zoom m-auto max-h-[90vh] max-w-[92vw] border-0 bg-transparent p-0 backdrop:animate-lightbox-fade backdrop:pointer-events-auto backdrop:bg-black/80 backdrop:backdrop-blur-xs"
        >
            {isImage ? (
                <div className="overflow-hidden rounded-md bg-white p-2 shadow-2xl">
                    <img
                        src={attachment.data}
                        alt={attachment.name}
                        className="mx-auto max-h-[75vh] max-w-[85vw] rounded-xs object-contain"
                    />
                    <div className="mt-2 flex items-center justify-between gap-4 px-1 text-xs text-stone-600">
                        <span className="truncate font-medium text-stone-800">
                            {attachment.name}
                            {attachment.size > 0 && (
                                <>
                                    {' '}
                                    <span className="font-normal text-stone-400">
                                        ({formatFileSize(attachment.size)})
                                    </span>
                                </>
                            )}
                        </span>
                        <div className="flex shrink-0 items-center gap-1.5">
                            <Button
                                variant="unstyled"
                                onClick={handleDownload}
                                className="inline-flex cursor-pointer items-center gap-1 rounded px-2 py-1 text-stone-600 hover:bg-stone-100 hover:text-stone-900"
                            >
                                <Download className="h-3.5 w-3.5" />
                                Save
                            </Button>
                            <Button
                                variant="unstyled"
                                onClick={closeLightbox}
                                aria-label="Close preview"
                                className="cursor-pointer rounded p-1 text-stone-500 hover:bg-stone-100 hover:text-stone-900"
                            >
                                <X className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="flex max-h-[85vh] w-[min(680px,92vw)] flex-col overflow-hidden rounded-md bg-white shadow-2xl">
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
                            <Button
                                variant="unstyled"
                                onClick={handleCopyText}
                                className="inline-flex cursor-pointer items-center gap-1 rounded px-2 py-1 text-xs text-stone-600 hover:bg-stone-200/70 hover:text-stone-900"
                            >
                                <Copy className="h-3.5 w-3.5" />
                                Copy
                            </Button>
                            <Button
                                variant="unstyled"
                                onClick={handleDownload}
                                className="inline-flex cursor-pointer items-center gap-1 rounded px-2 py-1 text-xs text-stone-600 hover:bg-stone-200/70 hover:text-stone-900"
                            >
                                <Download className="h-3.5 w-3.5" />
                                Save
                            </Button>
                            <Button
                                variant="unstyled"
                                onClick={closeLightbox}
                                aria-label="Close preview"
                                className="cursor-pointer rounded p-1 text-stone-500 hover:bg-stone-200/70 hover:text-stone-900"
                            >
                                <X className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                    <pre className="flex-1 overflow-auto bg-white p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap wrap-break-word text-stone-800">
                        {attachment.data}
                    </pre>
                </div>
            )}
        </div>,
        document.body
    );
};
