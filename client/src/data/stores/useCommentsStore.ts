import create from 'zustand';
import { toast } from 'sonner';

import { CommentAttachment } from '@/data/attachments';

export type CommentEntityType = 'global' | 'make' | 'model' | 'generation';

export interface Comment {
    id: string;
    entityType: CommentEntityType;
    entityId?: string;
    author: string;
    email: string;
    homePage?: string;
    title: string;
    createdAt: number;
    votes: number;
    attachment?: CommentAttachment;
    replies: Comment[];
}

export interface CreateCommentPayload {
    title: string;
    author: string;
    email: string;
    homePage?: string;
    parentId?: string;
    entityType?: CommentEntityType;
    entityId?: string;
    attachment?: CommentAttachment;
}

interface CommentsStore {
    comments: Comment[];
    activeEntityType: CommentEntityType;
    activeEntityId: string | null;
    isLoading: boolean;
    error: string | null;
    fetchComments: (
        entityType?: CommentEntityType,
        entityId?: string | null
    ) => Promise<void>;
    createComment: (payload: CreateCommentPayload) => Promise<void>;
    updateComment: (
        id: string,
        title: string,
        attachment?: CommentAttachment | null
    ) => Promise<void>;
    removeComment: (id: string) => Promise<void>;
    voteComment: (id: string, delta: 1 | -1) => Promise<void>;
}

const API_BASE = '/api/comments';

const addReplyToTree = (
    comments: Comment[],
    parentId: string,
    reply: Comment
): Comment[] =>
    comments.map((comment) => {
        if (comment.id === parentId) {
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
                headers: { 'Content-Type': 'application/json' },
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
            set({
                comments: payload.parentId
                    ? addReplyToTree(comments, payload.parentId, created)
                    : [created, ...comments],
            });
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
