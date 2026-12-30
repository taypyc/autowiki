import { CommentEntityType } from '../database/schema';

export type AttachmentMimeType =
    | 'image/jpeg'
    | 'image/png'
    | 'image/gif'
    | 'text/plain';

export interface CommentAttachment {
    name: string;
    type: AttachmentMimeType;
    size: number;
    data: string;
}

export interface CreateCommentDto {
    title: string;
    author?: string;
    email?: string;
    homePage?: string;
    parentId?: string;
    entityType?: CommentEntityType;
    entityId?: string;
    attachment?: CommentAttachment;
    captcha?: string;
    captchaToken?: string;
}

export interface UpdateCommentDto {
    title: string;
    attachment?: CommentAttachment | null;
}

export interface VoteCommentDto {
    delta: 1 | -1;
}

export interface CommentNode {
    id: string;
    entityType: CommentEntityType;
    entityId?: string;
    userId?: string;
    author: string;
    email: string;
    homePage?: string;
    title: string;
    createdAt: number;
    votes: number;
    userVote?: 1 | -1;
    attachment?: CommentAttachment;
    replies: CommentNode[];
}

export interface PaginatedCommentsResponse {
    items: CommentNode[];
    total: number;
    hasMore: boolean;
}
