import type { CommentEntityType } from '@stores/types';

export type SortField = 'author' | 'email' | 'createdAt';
export type SortDirection = 'asc' | 'desc';

export interface CommentsListProps {
    entityType?: CommentEntityType;
    entityId?: string | null;
    heading?: string;
}
