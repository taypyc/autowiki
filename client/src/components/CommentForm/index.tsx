import React, { useId, useState } from 'react';

import type { CommentAttachment, CommentFormErrors } from '@utils/types';
import { useAuthStore } from '@stores/useAuthStore';
import { Button } from '@components/Button';
import { CaptchaField } from '@components/CaptchaField';
import { DropZone } from '@components/DropZone';
import { Input } from '@components/Input';
import { RichTextEditor } from '@components/RichTextEditor';
import { validateCommentForm } from '@utils/validation';

import type { CommentFormProps } from './types';

export const CommentForm: React.FC<CommentFormProps> = ({
    onSubmit,
    placeholder = 'Leave your comment here...',
    submitLabel = 'Post comment',
}) => {
    const idPrefix = useId();
    const user = useAuthStore((state) => state.user);
    const author = user?.name ?? '';
    const email = user?.email ?? '';
    const [homePage, setHomePage] = useState('');
    const [captchaInput, setCaptchaInput] = useState('');
    const [captchaToken, setCaptchaToken] = useState('');
    const [captchaRefreshKey, setCaptchaRefreshKey] = useState(0);
    const [text, setText] = useState('');
    const [attachment, setAttachment] = useState<CommentAttachment | null>(null);
    const [attachmentError, setAttachmentError] = useState<string | null>(null);
    const [errors, setErrors] = useState<CommentFormErrors>({});

    const handleSubmit = (evt: React.FormEvent) => {
        evt.preventDefault();
        const nextErrors = validateCommentForm({
            author,
            email,
            homePage,
            captcha: captchaInput,
            text,
        });
        if (Object.keys(nextErrors).length > 0) {
            setErrors(nextErrors);
            return;
        }

        onSubmit({
            author: author.trim(),
            email: email.trim(),
            homePage: homePage.trim() || undefined,
            title: text.trim(),
            attachment: attachment ?? undefined,
            captcha: captchaInput.trim(),
            captchaToken,
        });

        setHomePage('');
        setCaptchaInput('');
        setText('');
        setAttachment(null);
        setAttachmentError(null);
        setErrors({});
        setCaptchaRefreshKey((prev) => prev + 1);
    };

    return (
        <form
            noValidate
            onSubmit={handleSubmit}
            className="space-y-3 rounded-md border border-slate-200 bg-[#f4f6fa] p-4"
        >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <Input
                    id={`${idPrefix}-author`}
                    name="author"
                    type="text"
                    label={author}
                    autoComplete="username"
                    required
                    disabled
                    value={author}
                    error={errors.author}
                />

                <Input
                    id={`${idPrefix}-email`}
                    name="email"
                    type="email"
                    label={email}
                    autoComplete="email"
                    required
                    disabled
                    value={email}
                    error={errors.email}
                />

                <Input
                    id={`${idPrefix}-homepage`}
                    name="homePage"
                    type="url"
                    label="Home page"
                    autoComplete="url"
                    value={homePage}
                    onChange={(evt) => {
                        setHomePage(evt.target.value);
                        setErrors((prev) => ({ ...prev, homePage: undefined }));
                    }}
                    error={errors.homePage}
                />
            </div>

            <div>
                <span
                    id={`${idPrefix}-comment-label`}
                    onClick={() =>
                        document.getElementById(`${idPrefix}-comment`)?.focus()
                    }
                    className="mb-1 block text-xs font-medium text-slate-600"
                >
                    Text <span className="text-rose-500">*</span>
                </span>
                <RichTextEditor
                    id={`${idPrefix}-comment`}
                    ariaLabelledBy={`${idPrefix}-comment-label`}
                    value={text}
                    onChange={(nextHtml) => {
                        setText(nextHtml);
                        setErrors((prev) => ({ ...prev, text: undefined }));
                    }}
                    placeholder={placeholder}
                />
                {errors.text && (
                    <p className="text-xs text-rose-600">{errors.text}</p>
                )}
            </div>

            <DropZone
                attachment={attachment}
                error={attachmentError}
                onChange={setAttachment}
                onError={setAttachmentError}
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
                <CaptchaField
                    id={`${idPrefix}-captcha`}
                    value={captchaInput}
                    error={errors.captcha}
                    refreshKey={captchaRefreshKey}
                    onChange={(val) => {
                        setCaptchaInput(val);
                        setErrors((prev) => ({ ...prev, captcha: undefined }));
                    }}
                    onTokenChange={setCaptchaToken}
                />

                <Button
                    type="submit"
                    aria-label={submitLabel}
                >
                    {submitLabel}
                </Button>
            </div>
        </form>
    );
};
