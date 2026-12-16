import create from 'zustand';

import { generateId } from '../helpers';

export interface Comment {
    id: string;
    author: string;
    title: string;
    createdAt: number;
    votes: number;
    replies: Comment[];
}

interface CommentsStore {
    comments: Comment[];
    createComment: (title: string, parentId?: string, author?: string) => void;
    updateComment: (id: string, title: string) => void;
    removeComment: (id: string) => void;
    voteComment: (id: string, delta: 1 | -1) => void;
}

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
    delta: 1 | -1
): Comment[] =>
    comments.map((comment) => ({
        ...comment,
        votes: comment.id === id ? comment.votes + delta : comment.votes,
        replies:
            comment.replies.length > 0
                ? voteInTree(comment.replies, id, delta)
                : comment.replies,
    }));

export const useCommentsStore = create<CommentsStore>((set, get) => ({
    comments: [],
    createComment: (title, parentId, author = 'Anonym') => {
        const trimmed = title.trim();
        if (!trimmed) return;

        const { comments } = get();
        const newComment: Comment = {
            id: generateId(),
            author: author.trim() || 'Anonym',
            title: trimmed,
            createdAt: Date.now(),
            votes: 0,
            replies: [],
        };

        set({
            comments: parentId
                ? addReplyToTree(comments, parentId, newComment)
                : [newComment, ...comments],
        });
    },
    updateComment: (id, title) => {
        const trimmed = title.trim();
        if (!trimmed) return;

        set({
            comments: updateInTree(get().comments, id, trimmed),
        });
    },
    removeComment: (id) => {
        set({
            comments: removeFromTree(get().comments, id),
        });
    },
    voteComment: (id, delta) => {
        set({
            comments: voteInTree(get().comments, id, delta),
        });
    },
}));
