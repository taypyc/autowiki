import type { CommentAttachment } from '@utils/types';

export interface DropZoneProps {
    attachment: CommentAttachment | null;
    error: string | null;
    onChange: (attachment: CommentAttachment | null) => void;
    onError: (error: string | null) => void;
    compact?: boolean;
}
