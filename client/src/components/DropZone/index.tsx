import React, { useId, useRef, useState } from 'react';
import { FileText, Upload, X } from 'lucide-react';

import {
    ATTACHMENT_ACCEPT,
    formatFileSize,
    isImageAttachment,
    processAttachmentFile,
} from '@utils/attachments';
import { Button } from '@components/Button';
import { Input } from '@components/Input';
import { Lightbox } from '@components/Lightbox';

import type { DropZoneProps } from './types';

export const DropZone: React.FC<DropZoneProps> = ({
    attachment,
    error,
    onChange,
    onError,
    compact = false,
}) => {
    const inputId = useId();
    const inputRef = useRef<HTMLInputElement | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [isLightboxOpen, setIsLightboxOpen] = useState(false);

    const handleFile = async (file?: File) => {
        if (!file) return;
        onError(null);
        try {
            const processed = await processAttachmentFile(file);
            onChange(processed);
        } catch (err) {
            onChange(null);
            onError(err instanceof Error ? err.message : 'Invalid attachment.');
        }
    };

    const handleDrop = (evt: React.DragEvent<HTMLDivElement>) => {
        evt.preventDefault();
        setIsDragging(false);
        void handleFile(evt.dataTransfer.files?.[0]);
    };

    const handleDragOver = (evt: React.DragEvent<HTMLDivElement>) => {
        evt.preventDefault();
        if (!isDragging) setIsDragging(true);
    };

    const handleDragLeave = (evt: React.DragEvent<HTMLDivElement>) => {
        if (!evt.currentTarget.contains(evt.relatedTarget as Node | null)) {
            setIsDragging(false);
        }
    };

    const handleInputChange = (evt: React.ChangeEvent<HTMLInputElement>) => {
        void handleFile(evt.target.files?.[0]);
        evt.target.value = '';
    };

    return (
        <div className="space-y-1.5">
            <div
                role="button"
                tabIndex={0}
                onClick={() => inputRef.current?.click()}
                onKeyDown={(evt) => {
                    if (evt.key === 'Enter' || evt.key === ' ') {
                        evt.preventDefault();
                        inputRef.current?.click();
                    }
                }}
                onDragOver={handleDragOver}
                onDragEnter={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`min-h-30 flex cursor-pointer items-center justify-between gap-3 rounded-md border border-dashed transition ${
                    compact ? 'p-4' : 'p-2'
                } ${
                    isDragging
                        ? 'border-sky-500 bg-sky-50/80'
                        : 'border-slate-300 bg-white hover:border-slate-400 hover:bg-slate-50/70'
                }`}
            >
                <Input
                    variant="unstyled"
                    id={inputId}
                    name="attachment"
                    ref={inputRef}
                    type="file"
                    aria-label="Upload attachment"
                    accept={ATTACHMENT_ACCEPT}
                    onChange={handleInputChange}
                    className="hidden"
                />

                {attachment ? (
                    <>
                        <Button
                            variant="unstyled"
                            onClick={(evt) => {
                                evt.stopPropagation();
                                setIsLightboxOpen(true);
                            }}
                            title="Preview attachment"
                            className="flex w-full cursor-pointer flex-wrap items-center gap-4 text-left text-xs text-slate-700 hover:text-sky-800 outline-0"
                        >
                            {isImageAttachment(attachment) ? (
                                <img
                                    src={attachment.data}
                                    alt={attachment.name}
                                    width={attachment.width}
                                    height={attachment.height}
                                    className="max-w-full rounded-md hover:ring-3 hover:ring-red-500"
                                />
                            ) : (
                                <FileText className="h-4 w-4 shrink-0 text-slate-500" />
                            )}
                            <span className="truncate font-medium underline-offset-2 hover:underline">
                                {attachment.name}
                            </span>
                            <span className="shrink-0 text-slate-400">
                                (
                                {attachment.width && attachment.height
                                    ? `${attachment.width}x${attachment.height}, `
                                    : ''}
                                {formatFileSize(attachment.size)})
                            </span>
                        </Button>
                        <Button
                            variant="unstyled"
                            onClick={(evt) => {
                                evt.stopPropagation();
                                setIsLightboxOpen(false);
                                onChange(null);
                                onError(null);
                            }}
                            aria-label="Remove attachment"
                            className="shrink-0 cursor-pointer rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        >
                            <X className="h-3.5 w-3.5" />
                        </Button>
                    </>
                ) : (
                    <div className="flex w-full flex-col items-center justify-between gap-2 text-xs">
                        <span className="inline-flex items-center gap-2 font-medium text-slate-600">
                            <Upload className="h-3.5 w-3.5 text-slate-400" />
                            {isDragging
                                ? 'Drop file here'
                                : 'Drop image or .txt here, or click to browse'}
                        </span>
                        <span className="text-slate-400">
                            JPG/GIF/PNG (max 320x240) or TXT (max 100 KB)
                        </span>
                    </div>
                )}
            </div>

            {error && <p className="text-xs text-rose-600">{error}</p>}

            {isLightboxOpen && attachment && (
                <Lightbox
                    attachment={attachment}
                    onClose={() => setIsLightboxOpen(false)}
                />
            )}
        </div>
    );
};
