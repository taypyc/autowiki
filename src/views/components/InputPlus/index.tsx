import React, { useState, useCallback, useId } from 'react';

interface InputPlusProps {
    onAdd: (title: string, author: string) => void;
    placeholder?: string;
    submitLabel?: string;
}

export const InputPlus: React.FC<InputPlusProps> = ({
    onAdd,
    placeholder = 'Leave your comment here...',
    submitLabel = 'Post comment',
}) => {
    const idPrefix = useId();
    const authorId = `${idPrefix}-author`;
    const commentId = `${idPrefix}-comment`;
    const [author, setAuthor] = useState('');
    const [inputValue, setInputValue] = useState('');

    const addComment = useCallback(() => {
        const trimmed = inputValue.trim();
        if (!trimmed) return;
        onAdd(trimmed, author.trim() || 'Anonym');
        setInputValue('');
    }, [inputValue, author, onAdd]);

    return (
        <div className="rounded-md border border-slate-200 bg-[#f4f6fa] p-3">
            <div className="mb-2 flex items-center gap-2">
                <input
                    id={authorId}
                    name="author"
                    type="text"
                    value={author}
                    onChange={(evt) => setAuthor(evt.target.value)}
                    placeholder="Author name (default: Anonym)"
                    className="w-full max-w-xs rounded border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
                />
            </div>
            <textarea
                id={commentId}
                name="comment"
                rows={3}
                value={inputValue}
                onChange={(evt) => setInputValue(evt.target.value)}
                onKeyDown={(evt) => {
                    if ((evt.metaKey || evt.ctrlKey) && evt.key === 'Enter') {
                        evt.preventDefault();
                        addComment();
                    }
                }}
                placeholder={placeholder}
                className="w-full resize-y rounded border border-slate-200 bg-white px-3 py-2 text-[15px] leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
            />
            <div className="mt-2.5 flex items-center justify-end gap-2">
                <button
                    type="button"
                    onClick={addComment}
                    disabled={!inputValue.trim()}
                    aria-label={submitLabel}
                    className="cursor-pointer rounded bg-slate-800 px-4 py-1.5 text-sm font-medium text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                    {submitLabel}
                </button>
            </div>
        </div>
    );
};
