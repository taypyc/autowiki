export interface CreateCommentDto {
    title: string;
    author: string;
    email: string;
    homePage?: string;
    parentId?: string;
}

export interface UpdateCommentDto {
    title: string;
}

export interface VoteCommentDto {
    delta: 1 | -1;
}

export interface CommentNode {
    id: string;
    author: string;
    email: string;
    homePage?: string;
    title: string;
    createdAt: number;
    votes: number;
    replies: CommentNode[];
}
