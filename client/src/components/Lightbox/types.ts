import type { CommentAttachment } from '@utils/types';

export interface LightboxProps {
    id?: string;
    attachment: CommentAttachment;
    onClose?: () => void;
}
