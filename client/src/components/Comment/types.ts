import type { Comment, CreateCommentPayload } from '@stores/types';
import type { CommentAttachment } from '@utils/types';

export interface CommentProps {
    comment: Comment;
    depth?: number;
    asTableRow?: boolean;
    onReply: (payload: CreateCommentPayload) => void;
    onEdited: (
        id: string,
        title: string,
        attachment?: CommentAttachment | null
    ) => void;
    onRemoved: (id: string) => void;
    onVote: (id: string, delta: 1 | -1) => void;
}
