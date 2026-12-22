import type { CreateCommentPayload } from '@stores/types';

export interface CommentFormProps {
    onSubmit: (payload: Omit<CreateCommentPayload, 'parentId'>) => void;
    placeholder?: string;
    submitLabel?: string;
}
