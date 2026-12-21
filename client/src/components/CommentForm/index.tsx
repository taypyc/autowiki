import React, { useState, useId, useMemo } from 'react';
import { RefreshCw } from 'lucide-react';

import { CommentAttachment } from '@/data/attachments';
import { CreateCommentPayload } from '@/data/stores/useCommentsStore';
import { AttachmentDropzone } from '@components/AttachmentDropzone';
import { RichTextEditor } from '@components/RichTextEditor';
import {
    CommentFormErrors,
    generateCaptchaCode,
    renderCaptchaDataUrl,
    validateCommentForm,
} from '@/data/validation';

interface CommentFormProps {
    onSubmit: (payload: Omit<CreateCommentPayload, 'parentId'>) => void;
    placeholder?: string;
    submitLabel?: string;
}

export const CommentForm: React.FC<CommentFormProps> = ({
    onSubmit,
    placeholder = 'Leave your comment here...',
    submitLabel = 'Post comment',
}) => {
    const idPrefix = useId();
    const [author, setAuthor] = useState('');
    const [email, setEmail] = useState('');
    const [homePage, setHomePage] = useState('');
    const [captchaInput, setCaptchaInput] = useState('');
    const [text, setText] = useState('');
    const [attachment, setAttachment] = useState<CommentAttachment | null>(null);
    const [attachmentError, setAttachmentError] = useState<string | null>(null);
    const [errors, setErrors] = useState<CommentFormErrors>({});
    const [captchaCode, setCaptchaCode] = useState(() => generateCaptchaCode());

    const captchaImage = useMemo(() => renderCaptchaDataUrl(captchaCode), [captchaCode]);

    const refreshCaptcha = () => {
        setCaptchaCode(generateCaptchaCode());
        setCaptchaInput('');
        setErrors((prev) => ({ ...prev, captcha: undefined }));
    };

    const handleSubmit = (evt: React.FormEvent) => {
        evt.preventDefault();
        const nextErrors = validateCommentForm(
            { author, email, homePage, captcha: captchaInput, text },
            captchaCode
        );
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
        });

        setAuthor('');
        setEmail('');
        setHomePage('');
        setCaptchaInput('');
        setText('');
        setAttachment(null);
        setAttachmentError(null);
        setErrors({});
        setCaptchaCode(generateCaptchaCode());
    };

    return (
        <form
            noValidate
            onSubmit={handleSubmit}
            className="space-y-3 rounded-md border border-slate-200 bg-[#f4f6fa] p-4"
        >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                    <label
                        htmlFor={`${idPrefix}-author`}
                        className="mb-1 block text-xs font-medium text-slate-600"
                    >
                        User Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                        id={`${idPrefix}-author`}
                        name="author"
                        type="text"
                        autoComplete="username"
                        required
                        value={author}
                        onChange={(evt) => {
                            setAuthor(evt.target.value);
                            setErrors((prev) => ({ ...prev, author: undefined }));
                        }}
                        placeholder="Latin letters & digits"
                        className="w-full rounded border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
                    />
                    {errors.author && (
                        <p className="mt-1 text-xs text-rose-600">{errors.author}</p>
                    )}
                </div>

                <div>
                    <label
                        htmlFor={`${idPrefix}-email`}
                        className="mb-1 block text-xs font-medium text-slate-600"
                    >
                        E-mail <span className="text-rose-500">*</span>
                    </label>
                    <input
                        id={`${idPrefix}-email`}
                        name="email"
                        type="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(evt) => {
                            setEmail(evt.target.value);
                            setErrors((prev) => ({ ...prev, email: undefined }));
                        }}
                        placeholder="name@example.com"
                        className="w-full rounded border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
                    />
                    {errors.email && (
                        <p className="mt-1 text-xs text-rose-600">{errors.email}</p>
                    )}
                </div>

                <div>
                    <label
                        htmlFor={`${idPrefix}-homepage`}
                        className="mb-1 block text-xs font-medium text-slate-600"
                    >
                        Home page
                    </label>
                    <input
                        id={`${idPrefix}-homepage`}
                        name="homePage"
                        type="url"
                        autoComplete="url"
                        value={homePage}
                        onChange={(evt) => {
                            setHomePage(evt.target.value);
                            setErrors((prev) => ({ ...prev, homePage: undefined }));
                        }}
                        placeholder="https://example.com"
                        className="w-full rounded border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
                    />
                    {errors.homePage && (
                        <p className="mt-1 text-xs text-rose-600">{errors.homePage}</p>
                    )}
                </div>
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
                    <p className="mt-1 text-xs text-rose-600">{errors.text}</p>
                )}
            </div>

            <AttachmentDropzone
                attachment={attachment}
                error={attachmentError}
                onChange={setAttachment}
                onError={setAttachmentError}
            />

            <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <label
                        htmlFor={`${idPrefix}-captcha`}
                        className="mb-1 block text-xs font-medium text-slate-600"
                    >
                        CAPTCHA <span className="text-rose-500">*</span>
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                        <img
                            src={captchaImage}
                            alt="CAPTCHA"
                            width={150}
                            height={42}
                            className="h-10.5 w-37.5 rounded border border-slate-200 select-none"
                        />
                        <button
                            type="button"
                            onClick={refreshCaptcha}
                            title="Refresh CAPTCHA"
                            aria-label="Refresh CAPTCHA"
                            className="cursor-pointer rounded border border-slate-200 bg-white p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
                        >
                            <RefreshCw className="h-4 w-4" strokeWidth={1.8} />
                        </button>
                        <input
                            id={`${idPrefix}-captcha`}
                            name="captcha"
                            type="text"
                            required
                            autoComplete="off"
                            value={captchaInput}
                            onChange={(evt) => {
                                setCaptchaInput(evt.target.value);
                                setErrors((prev) => ({ ...prev, captcha: undefined }));
                            }}
                            placeholder="Enter code"
                            className="w-36 rounded border border-slate-200 bg-white px-2.5 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
                        />
                    </div>
                    {errors.captcha && (
                        <p className="mt-1 text-xs text-rose-600">{errors.captcha}</p>
                    )}
                </div>

                <button
                    type="submit"
                    aria-label={submitLabel}
                    className="cursor-pointer rounded bg-slate-800 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700"
                >
                    {submitLabel}
                </button>
            </div>
        </form>
    );
};
