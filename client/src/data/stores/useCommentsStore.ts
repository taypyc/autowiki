import create from 'zustand';
import { toast } from 'sonner';

export interface Comment {
    id: string;
    author: string;
    email: string;
    homePage?: string;
    title: string;
    createdAt: number;
    votes: number;
    replies: Comment[];
}

export interface CreateCommentPayload {
    title: string;
    author: string;
    email: string;
    homePage?: string;
    parentId?: string;
}

interface CommentsStore {
    comments: Comment[];
    isLoading: boolean;
    error: string | null;
    fetchComments: () => Promise<void>;
    createComment: (payload: CreateCommentPayload) => Promise<void>;
    updateComment: (id: string, title: string) => Promise<void>;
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
    title: string
): Comment[] =>
    comments.map((comment) => ({
        ...comment,
        title: comment.id === id ? title : comment.title,
        replies:
            comment.replies.length > 0
                ? updateInTree(comment.replies, id, title)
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
        // ignore JSON parse failure
    }
    return `Request failed (${res.status})`;
};

export const useCommentsStore = create<CommentsStore>((set, get) => ({
    comments: [],
    isLoading: false,
    error: null,

    fetchComments: async () => {
        set({ isLoading: true, error: null });
        try {
            const res = await fetch(API_BASE);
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

        try {
            const res = await fetch(API_BASE, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...payload,
                    title: trimmedTitle,
                    author: trimmedAuthor,
                    email: trimmedEmail,
                    homePage: payload.homePage?.trim() || undefined,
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

    updateComment: async (id, title) => {
        const trimmed = title.trim();
        if (!trimmed) return;

        try {
            const res = await fetch(`${API_BASE}/${encodeURIComponent(id)}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ title: trimmed }),
            });
            if (!res.ok) throw new Error(await parseError(res));
            const updated: Comment = await res.json();
            set({
                comments: updateInTree(get().comments, id, updated.title),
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
