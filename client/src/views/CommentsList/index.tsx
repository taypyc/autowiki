import React, { useState, useMemo, useEffect } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';

import { useCommentsStore } from '../../data/stores/useCommentsStore';
import { CommentForm } from '../components/CommentForm';
import { InputComment } from '../components/InputComment';

type SortField = 'author' | 'email' | 'createdAt';
type SortDirection = 'asc' | 'desc';

export const CommentsList: React.FC = () => {
    const [
        comments,
        isLoading,
        error,
        fetchComments,
        createComment,
        updateComment,
        removeComment,
        voteComment,
    ] = useCommentsStore((state) => [
        state.comments,
        state.isLoading,
        state.error,
        state.fetchComments,
        state.createComment,
        state.updateComment,
        state.removeComment,
        state.voteComment,
    ]);

    useEffect(() => {
        fetchComments();
    }, [fetchComments]);

    const [sortField, setSortField] = useState<SortField>('createdAt');
    const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

    const handleSort = (field: SortField) => {
        if (sortField === field) {
            setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
            return;
        }
        setSortField(field);
        setSortDirection(field === 'createdAt' ? 'desc' : 'asc');
    };

    const sortedComments = useMemo(() => {
        const multiplier = sortDirection === 'asc' ? 1 : -1;
        return [...comments].sort((a, b) => {
            if (sortField === 'createdAt') {
                return (a.createdAt - b.createdAt) * multiplier;
            }
            return (
                a[sortField].localeCompare(b[sortField], undefined, {
                    sensitivity: 'base',
                }) * multiplier
            );
        });
    }, [comments, sortField, sortDirection]);

    const renderSortIcon = (field: SortField) => {
        if (sortField !== field) {
            return <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" strokeWidth={1.8} />;
        }
        return sortDirection === 'asc' ? (
            <ArrowUp className="h-3.5 w-3.5 text-slate-800" strokeWidth={2} />
        ) : (
            <ArrowDown className="h-3.5 w-3.5 text-slate-800" strokeWidth={2} />
        );
    };

    return (
        <article className="mx-auto px-4 py-8 sm:px-6">
            <p className="mb-5">
                <img
                    src="https://placehold.co/900x600"
                    alt="Placeholder Image"
                    width={900}
                    height={600}
                    className="h-auto w-full rounded-md"
                />
            </p>
            <p className="mb-8 text-[15px] leading-relaxed text-slate-700">
                It is a long established fact that a reader will be distracted by the readable content of a page when looking at its layout. The point of using Lorem Ipsum is that it has a more-or-less normal distribution of letters, as opposed to using 'Content here, content here', making it look like readable English. Many desktop publishing packages and web page editors now use Lorem Ipsum as their default model text, and a search for 'lorem ipsum' will uncover many web sites still in their infancy. Various versions have evolved over the years, sometimes by accident, sometimes on purpose (injected humour and the like).
            </p>

            <section className="mb-8">
                <CommentForm
                    onSubmit={(payload) => {
                        createComment(payload);
                    }}
                />
            </section>

            <section>
                {error && (
                    <p className="mb-4 rounded-md border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
                        {error}
                    </p>
                )}
                {isLoading && !sortedComments.length ? (
                    <p className="py-6 text-center text-sm text-slate-400">
                        Loading comments...
                    </p>
                ) : !sortedComments.length ? (
                    <p className="py-6 text-center text-sm text-slate-400">
                        There are no comments yet.
                    </p>
                ) : (
                    <div className="overflow-x-auto rounded-md border border-slate-200 bg-white">
                        <table className="w-full border-collapse text-left">
                            <thead className="bg-[#f4f6fa] text-xs font-semibold tracking-wide text-slate-600">
                                <tr>
                                    <th scope="col" className="px-4 py-3 whitespace-nowrap">
                                        <button
                                            type="button"
                                            onClick={() => handleSort('author')}
                                            className="cursor-pointer inline-flex items-center gap-1.5 hover:text-slate-900"
                                        >
                                            <span>User Name</span>
                                            {renderSortIcon('author')}
                                        </button>
                                    </th>
                                    <th scope="col" className="px-4 py-3 whitespace-nowrap">
                                        <button
                                            type="button"
                                            onClick={() => handleSort('email')}
                                            className="cursor-pointer inline-flex items-center gap-1.5 hover:text-slate-900"
                                        >
                                            <span>E-mail</span>
                                            {renderSortIcon('email')}
                                        </button>
                                    </th>
                                    <th scope="col" className="px-4 py-3 whitespace-nowrap">
                                        <button
                                            type="button"
                                            onClick={() => handleSort('createdAt')}
                                            className="cursor-pointer inline-flex items-center gap-1.5 hover:text-slate-900"
                                        >
                                            <span>Date Added</span>
                                            {renderSortIcon('createdAt')}
                                        </button>
                                    </th>
                                    <th scope="col" className="px-4 py-3">
                                        Comment
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {sortedComments.map((comment) => (
                                    <InputComment
                                        key={comment.id}
                                        comment={comment}
                                        asTableRow
                                        onReply={createComment}
                                        onEdited={updateComment}
                                        onRemoved={removeComment}
                                        onVote={voteComment}
                                    />
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </article>
    );
};
