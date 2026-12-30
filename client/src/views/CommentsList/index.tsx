import React, { useState, useMemo, useEffect } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, MessageSquare } from 'lucide-react';
import { Link } from 'react-router-dom';

import { useAuthStore } from '@stores/useAuthStore';
import { useCommentsStore } from '@stores/useCommentsStore';
import { Button } from '@components/Button';
import { CommentForm } from '@components/CommentForm';
import { Comment } from '@components/Comment';

import type { CommentsListProps, SortDirection, SortField } from './types';

export const CommentsList: React.FC<CommentsListProps> = ({
    entityType = 'global',
    entityId = null,
    heading = 'Comments',
}) => {
    const user = useAuthStore((state) => state.user);
    const [
        comments,
        total,
        hasMore,
        isLoading,
        isLoadingMore,
        error,
        fetchComments,
        loadMoreComments,
        subscribeToRoom,
        createComment,
        updateComment,
        removeComment,
        voteComment,
    ] = useCommentsStore((state) => [
        state.comments,
        state.total,
        state.hasMore,
        state.isLoading,
        state.isLoadingMore,
        state.error,
        state.fetchComments,
        state.loadMoreComments,
        state.subscribeToRoom,
        state.createComment,
        state.updateComment,
        state.removeComment,
        state.voteComment,
    ]);

    useEffect(() => {
        fetchComments(entityType, entityId);
        return subscribeToRoom(entityType, entityId);
    }, [fetchComments, subscribeToRoom, entityType, entityId]);

    useEffect(() => {
        if (isLoading || !comments.length) return;
        const hash = window.location.hash;
        if (!hash.startsWith('#comment-')) return;
        const target = document.getElementById(hash.slice(1));
        target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, [isLoading, comments.length]);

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
            return (
                <ArrowUpDown
                    className="h-3.5 w-3.5 text-slate-400"
                    strokeWidth={1.8}
                />
            );
        }
        return sortDirection === 'asc' ? (
            <ArrowUp className="h-3.5 w-3.5 text-slate-800" strokeWidth={2} />
        ) : (
            <ArrowDown className="h-3.5 w-3.5 text-slate-800" strokeWidth={2} />
        );
    };

    return (
        <section className="mt-8 border-t border-stone-200 pt-6">
            <div className="mb-4 flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-stone-500" />
                <h2 className="text-lg font-semibold text-stone-900">
                    {heading}
                </h2>
                <span className="rounded bg-stone-100 px-2 py-0.5 text-xs font-medium text-stone-600">
                    {total}
                </span>
            </div>

            <div className="mb-8">
                {user ? (
                    <CommentForm
                        onSubmit={(payload) => {
                            createComment({
                                ...payload,
                                entityType,
                                entityId: entityId ?? undefined,
                            });
                        }}
                    />
                ) : (
                    <div className="flex items-center justify-between gap-3 rounded-md border border-stone-200 bg-white px-4 py-3 text-sm text-stone-600">
                        <span>Sign in to post a comment, reply, or vote.</span>
                        <Link
                            to="/auth"
                            className="shrink-0 rounded bg-slate-800 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-slate-700"
                        >
                            Sign in
                        </Link>
                    </div>
                )}
            </div>

            <div>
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
                    <p className="rounded-md border border-dashed border-stone-300 bg-white py-8 text-center text-sm text-stone-400">
                        No comments yet.
                    </p>
                ) : (
                    <div className="overflow-x-auto rounded-md border border-stone-200 bg-white">
                        <table className="w-full min-w-4xl border-collapse">
                            <thead className="bg-stone-100/80 text-xs font-semibold tracking-wide text-stone-600">
                                <tr>
                                    <th
                                        scope="col"
                                        className="px-4 py-3 whitespace-nowrap"
                                    >
                                        <Button
                                            variant="unstyled"
                                            onClick={() => handleSort('author')}
                                            className="cursor-pointer inline-flex items-center gap-1.5 hover:text-slate-900"
                                        >
                                            <span>User Name</span>
                                            {renderSortIcon('author')}
                                        </Button>
                                    </th>
                                    <th
                                        scope="col"
                                        className="px-4 py-3 whitespace-nowrap"
                                    >
                                        <Button
                                            variant="unstyled"
                                            onClick={() => handleSort('email')}
                                            className="cursor-pointer inline-flex items-center gap-1.5 hover:text-slate-900"
                                        >
                                            <span>E-mail</span>
                                            {renderSortIcon('email')}
                                        </Button>
                                    </th>
                                    <th
                                        scope="col"
                                        className="px-4 py-3 whitespace-nowrap"
                                    >
                                        <Button
                                            variant="unstyled"
                                            onClick={() =>
                                                handleSort('createdAt')
                                            }
                                            className="cursor-pointer inline-flex items-center gap-1.5 hover:text-slate-900"
                                        >
                                            <span>Date Added</span>
                                            {renderSortIcon('createdAt')}
                                        </Button>
                                    </th>
                                    <th scope="col" className="px-4 py-3">
                                        Comment
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {sortedComments.map((comment) => (
                                    <Comment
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

                {hasMore && (
                    <div className="mt-4 flex justify-center">
                        <Button
                            variant="secondary"
                            onClick={loadMoreComments}
                            disabled={isLoadingMore}
                            className="border border-stone-200 bg-white disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {isLoadingMore
                                ? 'Loading...'
                                : `Load more (${Math.max(0, total - comments.length)} remaining)`}
                        </Button>
                    </div>
                )}
            </div>
        </section>
    );
};
