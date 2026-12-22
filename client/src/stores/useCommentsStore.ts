import create from 'zustand';
import { toast } from 'sonner';

import { getCommentsSocket } from '@utils/socket';
import type { CommentAttachment } from '@utils/types';

import type { Comment, CommentsStore } from './types';

const API_BASE = '/api/comments';

const hasCommentInTree = (comments: Comment[], id: string): boolean =>
    comments.some(
        (comment) =>
            comment.id === id || hasCommentInTree(comment.replies, id)
    );

const addReplyToTree = (
    comments: Comment[],
    parentId: string,
    reply: Comment
): Comment[] =>
    comments.map((comment) => {
        if (comment.id === parentId) {
            if (comment.replies.some((existing) => existing.id === reply.id)) {
                return comment;
            }
            return {
                ...comment,
                replies: [...comment.replies, reply],
            };
        }
        if (comment.replies.length > 0) {
            return {
                ...comment,
                replies: addReplyToTree(comment.replies, parentId, reply),
            };
        }
        return comment;
    });

const updateInTree = (
    comments: Comment[],
    id: string,
    updated: Comment
): Comment[] =>
    comments.map((comment) => ({
        ...comment,
        title: comment.id === id ? updated.title : comment.title,
        attachment:
            comment.id === id ? updated.attachment : comment.attachment,
        replies:
            comment.replies.length > 0
                ? updateInTree(comment.replies, id, updated)
                : comment.replies,
    }));

const removeFromTree = (comments: Comment[], id: string): Comment[] =>
    comments
        .filter((comment) => comment.id !== id)
        .map((comment) => ({
            ...comment,
            replies:
                comment.replies.length > 0
                    ? removeFromTree(comment.replies, id)
                    : comment.replies,
        }));

const voteInTree = (
    comments: Comment[],
    id: string,
    votes: number
): Comment[] =>
    comments.map((comment) => ({
        ...comment,
        votes: comment.id === id ? votes : comment.votes,
        replies:
            comment.replies.length > 0
                ? voteInTree(comment.replies, id, votes)
                : comment.replies,
    }));

const parseError = async (res: Response): Promise<string> => {
    try {
        const data = await res.json();
        if (typeof data?.message === 'string') return data.message;
        if (Array.isArray(data?.message)) return data.message.join(', ');
    } catch {
    }
    return `Request failed (${res.status})`;
};

export const useCommentsStore = create<CommentsStore>((set, get) => ({
    comments: [],
    activeEntityType: 'global',
    activeEntityId: null,
    isLoading: false,
    error: null,

    fetchComments: async (entityType = 'global', entityId = null) => {
        set({
            isLoading: true,
            error: null,
            activeEntityType: entityType,
            activeEntityId: entityId,
            comments: [],
        });

        try {
            const params = new URLSearchParams({ entityType });
            if (entityId) {
                params.set('entityId', entityId);
            }
            const res = await fetch(`${API_BASE}?${params.toString()}`);
            if (!res.ok) throw new Error(await parseError(res));
            const data: Comment[] = await res.json();
            set({ comments: data, isLoading: false });
        } catch (err) {
            const message =
                err instanceof Error ? err.message : 'Failed to load comments';
            set({ error: message, isLoading: false });
        }
    },

    subscribeToRoom: (entityType, entityId = null) => {
        const socket = getCommentsSocket();
        const payload = { entityType, entityId };

        const joinRoom = () => {
            socket.emit('comments:join', payload);
        };

        const handleCreated = ({
            comment,
            parentId,
        }: {
            comment: Comment;
            parentId: string | null;
        }) => {
            const { comments } = get();
            if (hasCommentInTree(comments, comment.id)) return;

            set({
                comments: parentId
                    ? addReplyToTree(comments, parentId, comment)
                    : [comment, ...comments],
            });

            toast.info(
                parentId
                    ? `New reply by ${comment.author}`
                    : `New comment by ${comment.author}`
            );
        };

        const handleUpdated = ({ comment }: { comment: Comment }) => {
            set({
                comments: updateInTree(get().comments, comment.id, comment),
            });
        };

        const handleDeleted = ({ id }: { id: string }) => {
            set({
                comments: removeFromTree(get().comments, id),
            });
        };

        const handleVoted = ({ id, votes }: { id: string; votes: number }) => {
            set({
                comments: voteInTree(get().comments, id, votes),
            });
        };

        if (socket.connected) {
            joinRoom();
        }
        socket.on('connect', joinRoom);
        socket.on('comment:created', handleCreated);
        socket.on('comment:updated', handleUpdated);
        socket.on('comment:deleted', handleDeleted);
        socket.on('comment:voted', handleVoted);

        return () => {
            socket.emit('comments:leave', payload);
            socket.off('connect', joinRoom);
            socket.off('comment:created', handleCreated);
            socket.off('comment:updated', handleUpdated);
            socket.off('comment:deleted', handleDeleted);
            socket.off('comment:voted', handleVoted);
        };
    },

    createComment: async (payload) => {
        const trimmedTitle = payload.title.trim();
        const trimmedAuthor = payload.author.trim();
        const trimmedEmail = payload.email.trim();
        if (!trimmedTitle || !trimmedAuthor || !trimmedEmail) return;

        const { activeEntityType, activeEntityId } = get();
        const entityType = payload.entityType ?? activeEntityType;
        const entityId = payload.entityId ?? activeEntityId ?? undefined;

        try {
            const res = await fetch(API_BASE, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...(getCommentsSocket().id
                        ? { 'x-socket-id': getCommentsSocket().id! }
                        : {}),
                },
                body: JSON.stringify({
                    ...payload,
                    entityType,
                    entityId,
                    title: trimmedTitle,
                    author: trimmedAuthor,
                    email: trimmedEmail,
                    homePage: payload.homePage?.trim() || undefined,
                    attachment: payload.attachment,
                }),
            });
            if (!res.ok) throw new Error(await parseError(res));
            const created: Comment = await res.json();
            const { comments } = get();
            if (!hasCommentInTree(comments, created.id)) {
                set({
                    comments: payload.parentId
                        ? addReplyToTree(comments, payload.parentId, created)
                        : [created, ...comments],
                });
            }
        } catch (err) {
            toast.error(
                err instanceof Error ? err.message : 'Failed to create comment'
            );
        }
    },

    updateComment: async (id, title, attachment) => {
        const trimmed = title.trim();
        if (!trimmed) return;

        const body: {
            title: string;
            attachment?: CommentAttachment | null;
        } = { title: trimmed };
        if (attachment !== undefined) {
            body.attachment = attachment;
        }

        try {
            const res = await fetch(`${API_BASE}/${encodeURIComponent(id)}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
            });
            if (!res.ok) throw new Error(await parseError(res));
            const updated: Comment = await res.json();
            set({
                comments: updateInTree(get().comments, id, updated),
            });
        } catch (err) {
            toast.error(
                err instanceof Error ? err.message : 'Failed to update comment'
            );
        }
    },

    removeComment: async (id) => {
        try {
            const res = await fetch(`${API_BASE}/${encodeURIComponent(id)}`, {
                method: 'DELETE',
            });
            if (!res.ok) throw new Error(await parseError(res));
            set({
                comments: removeFromTree(get().comments, id),
            });
        } catch (err) {
            toast.error(
                err instanceof Error ? err.message : 'Failed to delete comment'
            );
        }
    },

    voteComment: async (id, delta) => {
        try {
            const res = await fetch(`${API_BASE}/${encodeURIComponent(id)}/vote`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ delta }),
            });
            if (!res.ok) throw new Error(await parseError(res));
            const updated: Comment = await res.json();
            set({
                comments: voteInTree(get().comments, id, updated.votes),
            });
        } catch (err) {
            toast.error(
                err instanceof Error ? err.message : 'Failed to vote on comment'
            );
        }
    },
}));
