import React, { useState, useMemo } from 'react';
import {
    ArrowDown,
    ArrowUp,
    Bookmark,
    CircleArrowUp,
    FileText,
    Hash,
    Paperclip,
    Pencil,
    RefreshCw,
    Reply,
    Trash2,
    ZoomIn,
} from 'lucide-react';
import { toast } from 'sonner';

import {
    CommentAttachment,
    formatFileSize,
    isImageAttachment,
} from '@/data/attachments';
import { sanitizeCommentHtml } from '@/data/html';
import { Comment, CreateCommentPayload } from '@/data/stores/useCommentsStore';
import { AttachmentDropzone } from '@components/AttachmentDropzone';
import { AttachmentLightbox } from '@components/AttachmentLightbox';
import { Button } from '@components/Button';
import { RichTextEditor } from '@components/RichTextEditor';
import {
    CommentFormErrors,
    generateCaptchaCode,
    renderCaptchaDataUrl,
    validateCommentForm,
} from '@/data/validation';

interface InputCommentProps {
    comment: Comment;
    depth?: number;
    asTableRow?: boolean;
    onReply: (payload: CreateCommentPayload) => void;
    onEdited: (
        id: string,
        title: string,
        attachment?: CommentAttachment | null
    ) => void;
    onRemoved: (id: string) => void;
    onVote: (id: string, delta: 1 | -1) => void;
}

const formatTimestamp = (timestamp: number): string => {
    const date = new Date(timestamp);
    const dd = String(date.getDate()).padStart(2, '0');
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const yy = String(date.getFullYear()).slice(-2);
    const hh = String(date.getHours()).padStart(2, '0');
    const min = String(date.getMinutes()).padStart(2, '0');
    return `${dd}.${mm}.${yy} at ${hh}:${min}`;
};

const AVATAR_BG = [
    'bg-slate-200 text-slate-700',
    'bg-indigo-100 text-indigo-700',
    'bg-sky-100 text-sky-700',
    'bg-emerald-100 text-emerald-700',
    'bg-amber-100 text-amber-700',
    'bg-rose-100 text-rose-700',
];

const getAvatarStyle = (author: string): string => {
    let hash = 0;
    for (let i = 0; i < author.length; i += 1) {
        hash = (hash * 31 + author.charCodeAt(i)) | 0;
    }
    return AVATAR_BG[Math.abs(hash) % AVATAR_BG.length];
};

export const InputComment: React.FC<InputCommentProps> = ({
    comment,
    depth = 0,
    asTableRow = false,
    onReply,
    onEdited,
    onRemoved,
    onVote,
}) => {
    const [isEditMode, setIsEditMode] = useState(false);
    const [isReplying, setIsReplying] = useState(false);
    const [isBookmarked, setIsBookmarked] = useState(false);
    const [isCollapsed, setIsCollapsed] = useState(false);
    const [isAttachmentVisible, setIsAttachmentVisible] = useState(false);
    const [value, setValue] = useState(comment.title);
    const [editAttachment, setEditAttachment] =
        useState<CommentAttachment | null>(comment.attachment ?? null);
    const [editAttachmentError, setEditAttachmentError] = useState<
        string | null
    >(null);

    const [replyAuthor, setReplyAuthor] = useState('');
    const [replyEmail, setReplyEmail] = useState('');
    const [replyHomePage, setReplyHomePage] = useState('');
    const [replyCaptchaInput, setReplyCaptchaInput] = useState('');
    const [replyText, setReplyText] = useState('');
    const [replyAttachment, setReplyAttachment] =
        useState<CommentAttachment | null>(null);
    const [replyAttachmentError, setReplyAttachmentError] = useState<
        string | null
    >(null);
    const [replyErrors, setReplyErrors] = useState<CommentFormErrors>({});
    const [replyCaptchaCode, setReplyCaptchaCode] = useState(() => generateCaptchaCode());

    const replyCaptchaImage = useMemo(
        () => (isReplying ? renderCaptchaDataUrl(replyCaptchaCode) : ''),
        [isReplying, replyCaptchaCode]
    );

    const initials = comment.author.slice(0, 2).toUpperCase();
    const draftAuthorLabel = replyAuthor.trim() || 'User';
    const draftInitials = draftAuthorLabel.slice(0, 2).toUpperCase();

    const resetReplyForm = () => {
        setReplyAuthor('');
        setReplyEmail('');
        setReplyHomePage('');
        setReplyCaptchaInput('');
        setReplyText('');
        setReplyAttachment(null);
        setReplyAttachmentError(null);
        setReplyErrors({});
        setReplyCaptchaCode(generateCaptchaCode());
    };

    const refreshReplyCaptcha = () => {
        setReplyCaptchaCode(generateCaptchaCode());
        setReplyCaptchaInput('');
        setReplyErrors((prev) => ({ ...prev, captcha: undefined }));
    };

    const handleReplySubmit = (evt: React.FormEvent) => {
        evt.preventDefault();
        const nextErrors = validateCommentForm(
            {
                author: replyAuthor,
                email: replyEmail,
                homePage: replyHomePage,
                captcha: replyCaptchaInput,
                text: replyText,
            },
            replyCaptchaCode
        );

        if (Object.keys(nextErrors).length > 0) {
            setReplyErrors(nextErrors);
            return;
        }

        onReply({
            parentId: comment.id,
            author: replyAuthor.trim(),
            email: replyEmail.trim(),
            homePage: replyHomePage.trim() || undefined,
            title: replyText.trim(),
            attachment: replyAttachment ?? undefined,
        });

        resetReplyForm();
        setIsReplying(false);
    };

    const hasChildren = comment.replies.length > 0 || isReplying;

    const handleCopyPermalink = async (
        evt: React.MouseEvent<HTMLAnchorElement>
    ) => {
        evt.preventDefault();
        const hash = `#comment-${comment.id}`;
        const url = `${window.location.origin}${window.location.pathname}${window.location.search}${hash}`;
        window.history.replaceState(null, '', hash);
        document
            .getElementById(`comment-${comment.id}`)
            ?.scrollIntoView({ behavior: 'smooth', block: 'center' });

        try {
            await navigator.clipboard.writeText(url);
            toast.success('Permalink copied');
        } catch {
            toast.error('Failed to copy permalink');
        }
    };

    const actionButtons = (
        <div className="flex items-center gap-1.5 text-slate-400">
            <a
                href={`#comment-${comment.id}`}
                onClick={handleCopyPermalink}
                title="Copy permalink"
                aria-label="Copy permalink"
                className="rounded p-1 transition hover:bg-slate-200/70 hover:text-slate-700"
            >
                <Hash className="h-4 w-4" strokeWidth={1.8} />
            </a>

            <button
                type="button"
                title={isBookmarked ? 'Remove bookmark' : 'Bookmark'}
                aria-label="Bookmark"
                onClick={() => setIsBookmarked((prev) => !prev)}
                className={`cursor-pointer rounded p-1 transition hover:bg-slate-200/70 ${
                    isBookmarked ? 'text-indigo-600' : 'hover:text-slate-700'
                }`}
            >
                <Bookmark
                    className="h-4 w-4"
                    strokeWidth={1.8}
                    fill={isBookmarked ? 'currentColor' : 'none'}
                />
            </button>

            <button
                type="button"
                title="Reply"
                aria-label="Reply"
                onClick={() => {
                    setIsReplying((prev) => {
                        if (!prev) {
                            setReplyCaptchaCode(generateCaptchaCode());
                            setReplyErrors({});
                            setIsCollapsed(false);
                        }
                        return !prev;
                    });
                }}
                className={`cursor-pointer rounded p-1 transition hover:bg-slate-200/70 ${
                    isReplying ? 'bg-slate-200 text-slate-900' : 'hover:text-slate-700'
                }`}
            >
                <Reply className="h-4 w-4" strokeWidth={1.8} />
            </button>

            <button
                type="button"
                title={isCollapsed ? 'Expand thread' : 'Collapse thread'}
                aria-label={isCollapsed ? 'Expand thread' : 'Collapse thread'}
                onClick={() => setIsCollapsed((prev) => !prev)}
                className="cursor-pointer rounded p-1 transition hover:bg-slate-200/70 hover:text-slate-700"
            >
                <CircleArrowUp
                    className={`h-4 w-4 transition-transform ${isCollapsed ? 'rotate-180' : ''}`}
                    strokeWidth={1.8}
                />
            </button>

            <button
                type="button"
                title="Edit comment"
                aria-label="Edit"
                onClick={() => {
                    setValue(comment.title);
                    setEditAttachment(comment.attachment ?? null);
                    setEditAttachmentError(null);
                    setIsEditMode((prev) => !prev);
                }}
                className="cursor-pointer rounded p-1 transition hover:bg-slate-200/70 hover:text-slate-700"
            >
                <Pencil className="h-3.5 w-3.5" strokeWidth={1.8} />
            </button>

            <button
                type="button"
                title="Remove comment"
                aria-label="Remove"
                onClick={() => {
                    toast('Delete this comment?', {
                        id: `delete-comment-${comment.id}`,
                        description:
                            comment.replies.length > 0
                                ? 'This will also remove its nested replies.'
                                : undefined,
                        action: {
                            label: 'Delete',
                            onClick: () => {
                                onRemoved(comment.id);
                                toast.success('Comment deleted');
                            },
                        },
                        cancel: {
                            label: 'Cancel',
                            onClick: () => {},
                        },
                    });
                }}
                className="cursor-pointer rounded p-1 transition hover:bg-rose-100 hover:text-rose-600"
            >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} />
            </button>
        </div>
    );

    const voteControls = (
        <div className="flex items-center gap-1.5 text-slate-400">
            <button
                type="button"
                aria-label="Upvote"
                onClick={() => onVote(comment.id, 1)}
                className="cursor-pointer rounded p-1 transition hover:bg-slate-200/70 hover:text-emerald-600"
            >
                <ArrowUp className="h-4 w-4" strokeWidth={2} />
            </button>
            <span className="min-w-5 text-center text-sm font-semibold text-slate-700">
                {comment.votes}
            </span>
            <button
                type="button"
                aria-label="Downvote"
                onClick={() => onVote(comment.id, -1)}
                className="cursor-pointer rounded p-1 transition hover:bg-slate-200/70 hover:text-rose-600"
            >
                <ArrowDown className="h-4 w-4" strokeWidth={2} />
            </button>
        </div>
    );

    const commentBody = isEditMode ? (
        <div className="space-y-2">
            <RichTextEditor
                id={`edit-comment-${comment.id}`}
                value={value}
                onChange={setValue}
            />
            <AttachmentDropzone
                attachment={editAttachment}
                error={editAttachmentError}
                onChange={setEditAttachment}
                onError={setEditAttachmentError}
            />
            <div className="flex items-center justify-end gap-2">
                <Button
                    variant="secondary"
                    onClick={() => {
                        setValue(comment.title);
                        setEditAttachment(comment.attachment ?? null);
                        setEditAttachmentError(null);
                        setIsEditMode(false);
                    }}
                >
                    Cancel
                </Button>
                <Button
                    aria-label="Save"
                    onClick={() => {
                        onEdited(comment.id, value, editAttachment);
                        setIsEditMode(false);
                    }}
                >
                    Save
                </Button>
            </div>
        </div>
    ) : (
        <div className="space-y-2.5">
            <div
                onClick={(evt) => {
                    if (!comment.attachment) return;
                    const target = evt.target as HTMLElement;
                    if (target.closest('a')) return;
                    if (window.getSelection()?.toString()) return;
                    const popover = document.getElementById(`attachment-popover-${comment.id}`);
                    if (popover && typeof popover.showPopover === 'function') {
                        popover.showPopover();
                    }
                }}
                className={`rich-comment-content whitespace-pre-wrap text-base leading-relaxed ${
                    comment.attachment ? 'cursor-pointer' : ''
                }`}
                dangerouslySetInnerHTML={{
                    __html: sanitizeCommentHtml(comment.title, {
                        forRender: true,
                    }),
                }}
            />
            {comment.attachment && (
                <>
                    <Button
                        variant="secondary"
                        aria-expanded={isAttachmentVisible}
                        onClick={() => setIsAttachmentVisible((prev) => !prev)}
                        className="inline-flex items-center gap-1.5"
                    >
                        <Paperclip className="h-4 w-4 shrink-0" strokeWidth={1.8} />
                        <span>
                            {isAttachmentVisible
                                ? 'Hide an attachment'
                                : 'Show an attachment'}
                        </span>
                    </Button>
                    {isAttachmentVisible &&
                        (isImageAttachment(comment.attachment) ? (
                            <button
                                type="button"
                                popoverTarget={`attachment-popover-${comment.id}`}
                                className="group relative block cursor-pointer overflow-hidden rounded border border-slate-200 bg-slate-50 transition hover:border-slate-400"
                            >
                                <img
                                    src={comment.attachment.data}
                                    alt={comment.attachment.name}
                                    className="max-h-40 max-w-60 object-contain transition duration-200 group-hover:scale-[1.02]"
                                />
                                <span className="pointer-events-none absolute right-1.5 bottom-1.5 inline-flex items-center gap-1 rounded bg-black/65 px-1.5 py-0.5 text-[11px] text-white opacity-0 transition group-hover:opacity-100">
                                    <ZoomIn className="h-3 w-3" />
                                    View
                                </span>
                            </button>
                        ) : (
                            <button
                                type="button"
                                popoverTarget={`attachment-popover-${comment.id}`}
                                className="inline-flex cursor-pointer items-center gap-2 rounded border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-700 transition hover:border-slate-300 hover:bg-slate-100"
                            >
                                <FileText className="h-4 w-4 text-slate-500" />
                                <span className="max-w-56 truncate font-medium">
                                    {comment.attachment.name}
                                </span>
                                <span className="text-slate-400">
                                    ({formatFileSize(comment.attachment.size)})
                                </span>
                            </button>
                        ))}
                </>
            )}
        </div>
    );

    const cascadingChildren = hasChildren ? (
        <div
            className={`space-y-4 border-l-2 border-slate-200/80 pl-4 ${
                depth < 6 ? 'ml-4' : 'ml-3'
            }`}
        >
            {isReplying && (
                <form noValidate onSubmit={handleReplySubmit} className="w-full">
                    <div className="flex flex-wrap items-start gap-3 rounded-xs bg-[#f4f6fa] px-3.5 py-2.5">
                        <div
                            className={`mt-4 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ring-2 ring-white ${getAvatarStyle(
                                draftAuthorLabel
                            )}`}
                            aria-hidden="true"
                        >
                            {draftInitials}
                        </div>

                        <div className="grid flex-1 grid-cols-1 gap-2.5 sm:grid-cols-3">
                            <div>
                                <label
                                    htmlFor={`reply-author-${comment.id}`}
                                    className="mb-0.5 block text-xs font-medium text-slate-600"
                                >
                                    User Name <span className="text-rose-500">*</span>
                                </label>
                                <input
                                    id={`reply-author-${comment.id}`}
                                    name="author"
                                    type="text"
                                    autoComplete="username"
                                    required
                                    autoFocus
                                    value={replyAuthor}
                                    onChange={(evt) => {
                                        setReplyAuthor(evt.target.value);
                                        setReplyErrors((prev) => ({
                                            ...prev,
                                            author: undefined,
                                        }));
                                    }}
                                    placeholder="Latin letters & digits"
                                    className="w-full rounded border border-slate-200 bg-white px-2.5 py-1 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
                                />
                                {replyErrors.author && (
                                    <p className="mt-1 text-xs text-rose-600">
                                        {replyErrors.author}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor={`reply-email-${comment.id}`}
                                    className="mb-0.5 block text-xs font-medium text-slate-600"
                                >
                                    E-mail <span className="text-rose-500">*</span>
                                </label>
                                <input
                                    id={`reply-email-${comment.id}`}
                                    name="email"
                                    type="email"
                                    autoComplete="email"
                                    required
                                    value={replyEmail}
                                    onChange={(evt) => {
                                        setReplyEmail(evt.target.value);
                                        setReplyErrors((prev) => ({
                                            ...prev,
                                            email: undefined,
                                        }));
                                    }}
                                    placeholder="name@example.com"
                                    className="w-full rounded border border-slate-200 bg-white px-2.5 py-1 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
                                />
                                {replyErrors.email && (
                                    <p className="mt-1 text-xs text-rose-600">
                                        {replyErrors.email}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor={`reply-homepage-${comment.id}`}
                                    className="mb-0.5 block text-xs font-medium text-slate-600"
                                >
                                    Home page
                                </label>
                                <input
                                    id={`reply-homepage-${comment.id}`}
                                    name="homePage"
                                    type="url"
                                    autoComplete="url"
                                    value={replyHomePage}
                                    onChange={(evt) => {
                                        setReplyHomePage(evt.target.value);
                                        setReplyErrors((prev) => ({
                                            ...prev,
                                            homePage: undefined,
                                        }));
                                    }}
                                    placeholder="https://example.com"
                                    className="w-full rounded border border-slate-200 bg-white px-2.5 py-1 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
                                />
                                {replyErrors.homePage && (
                                    <p className="mt-1 text-xs text-rose-600">
                                        {replyErrors.homePage}
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="space-y-3 px-1 pt-3 pb-4">
                        <div>
                            <span
                                id={`reply-comment-label-${comment.id}`}
                                onClick={() =>
                                    document
                                        .getElementById(
                                            `reply-comment-${comment.id}`
                                        )
                                        ?.focus()
                                }
                                className="mb-1 block text-xs font-medium text-slate-600"
                            >
                                Text <span className="text-rose-500">*</span>
                            </span>
                            <RichTextEditor
                                id={`reply-comment-${comment.id}`}
                                ariaLabelledBy={`reply-comment-label-${comment.id}`}
                                value={replyText}
                                onChange={(nextHtml) => {
                                    setReplyText(nextHtml);
                                    setReplyErrors((prev) => ({
                                        ...prev,
                                        text: undefined,
                                    }));
                                }}
                                placeholder={`Reply to ${comment.author}...`}
                                minHeightClass="min-h-20"
                            />
                            {replyErrors.text && (
                                <p className="mt-1 text-xs text-rose-600">
                                    {replyErrors.text}
                                </p>
                            )}
                        </div>

                        <AttachmentDropzone
                            attachment={replyAttachment}
                            error={replyAttachmentError}
                            onChange={setReplyAttachment}
                            onError={setReplyAttachmentError}
                            compact
                        />

                        <div className="flex flex-wrap items-end justify-between gap-3">
                            <div>
                                <label
                                    htmlFor={`reply-captcha-${comment.id}`}
                                    className="mb-1 block text-xs font-medium text-slate-600"
                                >
                                    CAPTCHA <span className="text-rose-500">*</span>
                                </label>
                                <div className="flex flex-wrap items-center gap-2">
                                    <img
                                        src={replyCaptchaImage}
                                        alt="CAPTCHA"
                                        width={150}
                                        height={42}
                                        className="h-10.5 w-37.5 rounded border border-slate-200 select-none"
                                    />
                                    <button
                                        type="button"
                                        onClick={refreshReplyCaptcha}
                                        title="Refresh CAPTCHA"
                                        aria-label="Refresh CAPTCHA"
                                        className="cursor-pointer rounded border border-slate-200 bg-white p-3 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
                                    >
                                        <RefreshCw className="h-4 w-4" strokeWidth={1.8} />
                                    </button>
                                    <input
                                        id={`reply-captcha-${comment.id}`}
                                        name="captcha"
                                        type="text"
                                        required
                                        autoComplete="off"
                                        value={replyCaptchaInput}
                                        onChange={(evt) => {
                                            setReplyCaptchaInput(evt.target.value);
                                            setReplyErrors((prev) => ({
                                                ...prev,
                                                captcha: undefined,
                                            }));
                                        }}
                                        placeholder="Enter code"
                                        className="w-36 rounded border border-slate-200 bg-white px-2.5 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
                                    />
                                </div>
                                {replyErrors.captcha && (
                                    <p className="mt-1 text-xs text-rose-600">
                                        {replyErrors.captcha}
                                    </p>
                                )}
                            </div>

                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => {
                                        resetReplyForm();
                                        setIsReplying(false);
                                    }}
                                    className="cursor-pointer rounded px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-100"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="cursor-pointer rounded bg-slate-800 px-3.5 py-1.5 text-sm font-medium text-white transition hover:bg-slate-700"
                                >
                                    Reply
                                </button>
                            </div>
                        </div>
                    </div>
                </form>
            )}

            {comment.replies.map((reply) => (
                <InputComment
                    key={reply.id}
                    comment={reply}
                    depth={depth + 1}
                    onReply={onReply}
                    onEdited={onEdited}
                    onRemoved={onRemoved}
                    onVote={onVote}
                />
            ))}
        </div>
    ) : null;

    if (asTableRow) {
        return (
            <>
                <tr
                    id={`comment-${comment.id}`}
                    className="scroll-mt-6 border-t border-slate-200 align-top transition target:bg-sky-50/70 hover:bg-slate-50/60"
                >
                    <td className="p-3 whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                            <div
                                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ring-2 ring-white ${getAvatarStyle(
                                    comment.author
                                )}`}
                                aria-hidden="true"
                            >
                                {initials}
                            </div>
                            {comment.homePage ? (
                                <a
                                    href={comment.homePage}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-sm font-bold text-slate-900 underline-offset-2 hover:underline"
                                >
                                    {comment.author}
                                </a>
                            ) : (
                                <span className="text-sm font-bold text-slate-900">
                                    {comment.author}
                                </span>
                            )}
                        </div>
                    </td>

                    <td className="p-3 text-sm text-slate-600 whitespace-nowrap">
                        {comment.email}
                    </td>

                    <td className="p-3 text-xs text-slate-500 whitespace-nowrap">
                        <time dateTime={new Date(comment.createdAt).toISOString()}>
                            {formatTimestamp(comment.createdAt)}
                        </time>
                    </td>

                    <td className="w-full p-3">
                        <div className="space-y-2.5">
                            {commentBody}
                            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                                {actionButtons}
                                {voteControls}
                            </div>
                            {comment.attachment && (
                                <AttachmentLightbox
                                    id={`attachment-popover-${comment.id}`}
                                    attachment={comment.attachment}
                                />
                            )}
                        </div>
                    </td>
                </tr>

                {!isCollapsed && hasChildren && (
                    <tr className="border-t border-slate-100 bg-white">
                        <td colSpan={4} className="p-4">
                            {cascadingChildren}
                        </td>
                    </tr>
                )}
            </>
        );
    }

    return (
        <div
            id={`comment-${comment.id}`}
            className="w-full scroll-mt-6 target:rounded target:ring-2 target:ring-sky-300"
        >
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xs bg-[#f4f6fa] px-3.5 py-2.5">
                <div className="flex flex-wrap items-center gap-3">
                    <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ring-2 ring-white ${getAvatarStyle(
                            comment.author
                        )}`}
                        aria-hidden="true"
                    >
                        {initials}
                    </div>

                    <div className="flex items-baseline gap-2.5">
                        {comment.homePage ? (
                            <a
                                href={comment.homePage}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-base font-bold text-slate-900 underline-offset-2 hover:underline"
                            >
                                {comment.author}
                            </a>
                        ) : (
                            <span className="text-base font-bold text-slate-900">
                                {comment.author}
                            </span>
                        )}
                        <time
                            dateTime={new Date(comment.createdAt).toISOString()}
                            className="text-[13px] text-slate-500"
                        >
                            {formatTimestamp(comment.createdAt)}
                        </time>
                    </div>

                    {actionButtons}
                </div>

                {voteControls}
            </div>

            {!isCollapsed && (
                <>
                    <div className="px-1 pt-4 pb-5">{commentBody}</div>
                    {cascadingChildren}
                </>
            )}

            {comment.attachment && (
                <AttachmentLightbox
                    id={`attachment-popover-${comment.id}`}
                    attachment={comment.attachment}
                />
            )}
        </div>
    );
};
