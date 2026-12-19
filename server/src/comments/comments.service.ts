import {
    BadRequestException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { and, asc, eq, isNull, sql } from 'drizzle-orm';

import { DatabaseService } from '../database/database.service';
import { CommentEntityType, CommentRow, comments } from '../database/schema';
import {
    CommentNode,
    CreateCommentDto,
    UpdateCommentDto,
    VoteCommentDto,
} from './comments.types';

const ALPHANUMERIC_LATIN = /^[A-Za-z0-9]+$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UUID_REGEX =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const VALID_ENTITY_TYPES: readonly CommentEntityType[] = [
    'global',
    'make',
    'model',
    'generation',
];

const isValidHttpUrl = (raw: string): boolean => {
    try {
        const parsed = new URL(raw);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
        return false;
    }
};

const toNode = (row: CommentRow): CommentNode => ({
    id: row.id,
    entityType: row.entityType,
    entityId: row.entityId ?? undefined,
    author: row.author,
    email: row.email,
    homePage: row.homePage ?? undefined,
    title: row.title,
    createdAt: row.createdAt.getTime(),
    votes: row.votes,
    replies: [],
});

@Injectable()
export class CommentsService {
    constructor(private readonly database: DatabaseService) {}

    async findAll(filter?: {
        entityType?: CommentEntityType;
        entityId?: string;
    }): Promise<CommentNode[]> {
        const entityType: CommentEntityType = filter?.entityType ?? 'global';
        if (!VALID_ENTITY_TYPES.includes(entityType)) {
            throw new BadRequestException('Invalid entityType.');
        }

        const entityId = filter?.entityId?.trim() || null;
        if (entityId && !UUID_REGEX.test(entityId)) {
            throw new BadRequestException('Invalid entityId format.');
        }

        const condition = entityId
            ? and(
                  eq(comments.entityType, entityType),
                  eq(comments.entityId, entityId)
              )
            : and(
                  eq(comments.entityType, entityType),
                  isNull(comments.entityId)
              );

        const rows = await this.database.db
            .select()
            .from(comments)
            .where(condition)
            .orderBy(asc(comments.createdAt));

        const nodeMap = new Map<string, CommentNode>();
        const roots: CommentNode[] = [];

        for (const row of rows) {
            nodeMap.set(row.id, toNode(row));
        }

        for (const row of rows) {
            const node = nodeMap.get(row.id)!;
            if (row.parentId && nodeMap.has(row.parentId)) {
                nodeMap.get(row.parentId)!.replies.push(node);
            } else {
                roots.push(node);
            }
        }

        return roots.reverse();
    }

    async create(dto: CreateCommentDto): Promise<CommentNode> {
        const author = dto.author?.trim() ?? '';
        const email = dto.email?.trim() ?? '';
        const title = dto.title?.trim() ?? '';
        const homePage = dto.homePage?.trim() || null;
        const parentId = dto.parentId?.trim() || null;

        let entityType: CommentEntityType = dto.entityType ?? 'global';
        let entityId: string | null = dto.entityId?.trim() || null;

        if (!author || !ALPHANUMERIC_LATIN.test(author)) {
            throw new BadRequestException(
                'User Name is required and must contain only Latin letters and digits.'
            );
        }
        if (!email || !EMAIL_REGEX.test(email)) {
            throw new BadRequestException('A valid E-mail address is required.');
        }
        if (homePage && !isValidHttpUrl(homePage)) {
            throw new BadRequestException(
                'Home page must be a valid http:// or https:// URL.'
            );
        }
        if (!title) {
            throw new BadRequestException('Text is required.');
        }

        if (parentId) {
            const [parent] = await this.database.db
                .select({
                    id: comments.id,
                    entityType: comments.entityType,
                    entityId: comments.entityId,
                })
                .from(comments)
                .where(eq(comments.id, parentId))
                .limit(1);

            if (!parent) {
                throw new NotFoundException('Parent comment not found.');
            }

            entityType = parent.entityType;
            entityId = parent.entityId;
        } else {
            if (!VALID_ENTITY_TYPES.includes(entityType)) {
                throw new BadRequestException('Invalid entityType.');
            }
            if (entityType !== 'global' && (!entityId || !UUID_REGEX.test(entityId))) {
                throw new BadRequestException(
                    'A valid entityId UUID is required for non-global comments.'
                );
            }
            if (entityType === 'global') {
                entityId = null;
            }
        }

        const [created] = await this.database.db
            .insert(comments)
            .values({
                entityType,
                entityId,
                parentId,
                author,
                email,
                homePage,
                title,
            })
            .returning();

        return toNode(created);
    }

    async update(id: string, dto: UpdateCommentDto): Promise<CommentNode> {
        const title = dto.title?.trim() ?? '';
        if (!title) {
            throw new BadRequestException('Text is required.');
        }

        const [updated] = await this.database.db
            .update(comments)
            .set({ title })
            .where(eq(comments.id, id))
            .returning();

        if (!updated) {
            throw new NotFoundException('Comment not found.');
        }

        return toNode(updated);
    }

    async remove(id: string): Promise<{ deleted: true }> {
        const [deleted] = await this.database.db
            .delete(comments)
            .where(eq(comments.id, id))
            .returning({ id: comments.id });

        if (!deleted) {
            throw new NotFoundException('Comment not found.');
        }

        return { deleted: true };
    }

    async vote(id: string, dto: VoteCommentDto): Promise<CommentNode> {
        if (dto.delta !== 1 && dto.delta !== -1) {
            throw new BadRequestException('Vote delta must be 1 or -1.');
        }

        const [updated] = await this.database.db
            .update(comments)
            .set({ votes: sql`${comments.votes} + ${dto.delta}` })
            .where(eq(comments.id, id))
            .returning();

        if (!updated) {
            throw new NotFoundException('Comment not found.');
        }

        return toNode(updated);
    }
}
