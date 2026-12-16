import React, { useState } from 'react';

import { Comment } from '../../../data/stores/useCommentsStore';

interface InputCommentProps {
    comment: Comment;
    depth?: number;
    onReply: (parentId: string, title: string, author: string) => void;
    onEdited: (id: string, title: string) => void;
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
    onReply,
    onEdited,
    onRemoved,
    onVote,
}) => {
    const [isEditMode, setIsEditMode] = useState(false);
    const [isReplying, setIsReplying] = useState(false);
    const [isBookmarked, setIsBookmarked] = useState(false);
    const [isCollapsed, setIsCollapsed] = useState(false);
    const [value, setValue] = useState(comment.title);
    const [replyAuthor, setReplyAuthor] = useState('');
    const [replyText, setReplyText] = useState('');

    const initials = comment.author.slice(0, 2).toUpperCase();
    const draftAuthor = replyAuthor.trim() || 'Anonym';
    const draftInitials = draftAuthor.slice(0, 2).toUpperCase();

    const submitReply = () => {
        const trimmed = replyText.trim();
        if (!trimmed) return;
        onReply(comment.id, trimmed, draftAuthor);
        setReplyText('');
        setReplyAuthor('');
        setIsReplying(false);
    };

    const hasChildren = comment.replies.length > 0 || isReplying;

    return (
        <div id={`comment-${comment.id}`} className="w-full">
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
                        <span className="text-[15px] font-bold text-slate-900">
                            {comment.author}
                        </span>
                        <time
                            dateTime={new Date(comment.createdAt).toISOString()}
                            className="text-[13px] text-slate-500"
                        >
                            {formatTimestamp(comment.createdAt)}
                        </time>
                    </div>

                    <div className="flex items-center gap-2 text-slate-400">
                        <a
                            href={`#comment-${comment.id}`}
                            title="Permalink"
                            aria-label="Permalink"
                            className="rounded p-1 transition hover:bg-slate-200/70 hover:text-slate-700"
                        >
                            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                <line x1="4" y1="9" x2="20" y2="9" />
                                <line x1="4" y1="15" x2="20" y2="15" />
                                <line x1="10" y1="3" x2="8" y2="21" />
                                <line x1="16" y1="3" x2="14" y2="21" />
                            </svg>
                        </a>

                        <button
                            type="button"
                            title={isBookmarked ? 'Remove bookmark' : 'Bookmark'}
                            aria-label="Bookmark"
                            onClick={() => setIsBookmarked((prev) => !prev)}
                            className={`rounded p-1 transition hover:bg-slate-200/70 ${
                                isBookmarked ? 'text-indigo-600' : 'hover:text-slate-700'
                            }`}
                        >
                            <svg className="h-4 w-4" viewBox="0 0 24 24" fill={isBookmarked ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
                            </svg>
                        </button>

                        <button
                            type="button"
                            title="Reply"
                            aria-label="Reply"
                            onClick={() => setIsReplying((prev) => !prev)}
                            className={`rounded p-1 transition hover:bg-slate-200/70 ${
                                isReplying
                                    ? 'bg-slate-200 text-slate-900'
                                    : 'hover:text-slate-700'
                            }`}
                        >
                            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                <polyline points="9 14 4 9 9 4" />
                                <path d="M20 20v-7a4 4 0 0 0-4-4H4" />
                            </svg>
                        </button>

                        <button
                            type="button"
                            title={isCollapsed ? 'Expand thread' : 'Collapse thread'}
                            aria-label={isCollapsed ? 'Expand thread' : 'Collapse thread'}
                            onClick={() => setIsCollapsed((prev) => !prev)}
                            className="rounded p-1 transition hover:bg-slate-200/70 hover:text-slate-700"
                        >
                            <svg
                                className={`h-4 w-4 transition-transform ${isCollapsed ? 'rotate-180' : ''}`}
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <circle cx="12" cy="12" r="9" />
                                <polyline points="16 13 12 9 8 13" />
                            </svg>
                        </button>

                        <button
                            type="button"
                            title="Edit comment"
                            aria-label="Edit"
                            onClick={() => {
                                setValue(comment.title);
                                setIsEditMode((prev) => !prev);
                            }}
                            className="rounded p-1 transition hover:bg-slate-200/70 hover:text-slate-700"
                        >
                            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M12 20h9" />
                                <path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                            </svg>
                        </button>

                        <button
                            type="button"
                            title="Remove comment"
                            aria-label="Remove"
                            onClick={() => {
                                if (confirm('Are you sure?')) {
                                    onRemoved(comment.id);
                                }
                            }}
                            className="rounded p-1 transition hover:bg-rose-100 hover:text-rose-600"
                        >
                            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                <polyline points="3 6 5 6 21 6" />
                                <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                                <path d="M10 11v6" />
                                <path d="M14 11v6" />
                                <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                            </svg>
                        </button>
                    </div>
                </div>

                <div className="flex items-center gap-2 text-slate-400">
                    <button
                        type="button"
                        aria-label="Upvote"
                        onClick={() => onVote(comment.id, 1)}
                        className="rounded p-1 transition hover:bg-slate-200/70 hover:text-emerald-600"
                    >
                        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <line x1="12" y1="19" x2="12" y2="5" />
                            <polyline points="5 12 12 5 19 12" />
                        </svg>
                    </button>
                    <span className="min-w-[1.25rem] text-center text-sm font-semibold text-slate-700">
                        {comment.votes}
                    </span>
                    <button
                        type="button"
                        aria-label="Downvote"
                        onClick={() => onVote(comment.id, -1)}
                        className="rounded p-1 transition hover:bg-slate-200/70 hover:text-rose-600"
                    >
                        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <line x1="12" y1="5" x2="12" y2="19" />
                            <polyline points="19 12 12 19 5 12" />
                        </svg>
                    </button>
                </div>
            </div>

            {!isCollapsed && (
                <>
                    <div className="px-1 pt-4 pb-5">
                        {isEditMode ? (
                            <div className="space-y-2">
                                <textarea
                                    id={`edit-comment-${comment.id}`}
                                    name="comment"
                                    rows={3}
                                    value={value}
                                    onChange={(evt) => setValue(evt.target.value)}
                                    className="w-full resize-y rounded border border-slate-300 bg-white px-3 py-2 text-[15px] leading-relaxed text-slate-800 focus:border-slate-500 focus:outline-none"
                                />
                                <div className="flex items-center justify-end gap-2">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setValue(comment.title);
                                            setIsEditMode(false);
                                        }}
                                        className="rounded px-3 py-1 text-sm text-slate-600 hover:bg-slate-100"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="button"
                                        aria-label="Save"
                                        onClick={() => {
                                            onEdited(comment.id, value);
                                            setIsEditMode(false);
                                        }}
                                        className="rounded bg-slate-800 px-3 py-1 text-sm font-medium text-white hover:bg-slate-700"
                                    >
                                        Save
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-slate-800">
                                {comment.title}
                            </p>
                        )}
                    </div>

                    {hasChildren && (
                        <div
                            className={`space-y-4 border-l-2 border-slate-200/80 pl-4 sm:pl-5 ${
                                depth < 6 ? 'ml-6 sm:ml-9' : 'ml-3 sm:ml-4'
                            }`}
                        >
                            {isReplying && (
                                <div className="w-full">
                                    <div className="flex flex-wrap items-center gap-3 rounded-xs bg-[#f4f6fa] px-3.5 py-2.5">
                                        <div
                                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ring-2 ring-white ${getAvatarStyle(
                                                draftAuthor
                                            )}`}
                                            aria-hidden="true"
                                        >
                                            {draftInitials}
                                        </div>
                                        <input
                                            id={`reply-author-${comment.id}`}
                                            name="author"
                                            type="text"
                                            value={replyAuthor}
                                            onChange={(evt) => setReplyAuthor(evt.target.value)}
                                            placeholder="Anonym"
                                            className="w-48 rounded border border-slate-200 bg-white px-2.5 py-1 text-sm font-semibold text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
                                        />
                                    </div>
                                    <div className="px-1 pt-3 pb-4">
                                        <textarea
                                            id={`reply-comment-${comment.id}`}
                                            name="comment"
                                            rows={3}
                                            autoFocus
                                            value={replyText}
                                            onChange={(evt) => setReplyText(evt.target.value)}
                                            onKeyDown={(evt) => {
                                                if ((evt.metaKey || evt.ctrlKey) && evt.key === 'Enter') {
                                                    evt.preventDefault();
                                                    submitReply();
                                                }
                                            }}
                                            placeholder={`Reply to ${comment.author}...`}
                                            className="w-full resize-y rounded border border-slate-200 bg-white px-3 py-2 text-[15px] leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
                                        />
                                        <div className="mt-2 flex items-center justify-end gap-2">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setReplyText('');
                                                    setReplyAuthor('');
                                                    setIsReplying(false);
                                                }}
                                                className="rounded px-3 py-1 text-sm text-slate-600 hover:bg-slate-100"
                                            >
                                                Cancel
                                            </button>
                                            <button
                                                type="button"
                                                onClick={submitReply}
                                                disabled={!replyText.trim()}
                                                className="rounded bg-slate-800 px-3.5 py-1 text-sm font-medium text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
                                            >
                                                Reply
                                            </button>
                                        </div>
                                    </div>
                                </div>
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
                    )}
                </>
            )}
        </div>
    );
};
