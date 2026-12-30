import { CACHE_MANAGER } from '@nestjs/cache-manager';
import {
    BadRequestException,
    ForbiddenException,
    Inject,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import type { Cache } from 'cache-manager';
import { and, asc, desc, eq, inArray, isNull, sql } from 'drizzle-orm';

import type { JwtPayload } from '../auth/auth.types';
import { DatabaseService } from '../database/database.service';
import {
    CommentEntityType,
    CommentRow,
    comments,
    commentVotes,
} from '../database/schema';
import { verifyCaptchaChallenge } from '../utils/captcha';
import { sanitizeCommentHtml } from '../utils/html';
import { EMAIL_REGEX, isValidHttpUrl } from '../utils/validation';
import { CommentsGateway } from './comments.gateway';
import {
    AttachmentMimeType,
    CommentAttachment,
    CommentNode,
    CreateCommentDto,
    PaginatedCommentsResponse,
    UpdateCommentDto,
    VoteCommentDto,
} from './comments.types';

const UUID_REGEX =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const VALID_ENTITY_TYPES: readonly CommentEntityType[] = [
    'global',
    'make',
    'model',
    'generation',
];
const ALLOWED_IMAGE_TYPES: readonly AttachmentMimeType[] = [
    'image/jpeg',
    'image/png',
    'image/gif',
];
const MAX_TEXT_BYTES = 100 * 1024;
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

const validateAttachment = (
    raw?: CommentAttachment
): CommentAttachment | null => {
    if (!raw) return null;

    const name = raw.name?.trim();
    const type = raw.type;
    const data = raw.data;

    if (!name || !type || typeof data !== 'string' || !data) {
        throw new BadRequestException('Invalid attachment payload.');
    }

    if (type === 'text/plain') {
        if (!name.toLowerCase().endsWith('.txt')) {
            throw new BadRequestException('Text files must have a .txt extension.');
        }
        const byteSize = Buffer.byteLength(data, 'utf8');
        if (byteSize > MAX_TEXT_BYTES) {
            throw new BadRequestException('Text file must not exceed 100 KB.');
        }
        return {
            name: name.slice(0, 255),
            type,
            size: byteSize,
            data,
        };
    }

    if (ALLOWED_IMAGE_TYPES.includes(type)) {
        const prefix = `data:${type};base64,`;
        if (!data.startsWith(prefix)) {
            throw new BadRequestException(
                'Image attachment must be a valid JPG, PNG, or GIF data URL.'
            );
        }
        const base64Body = data.slice(prefix.length);
        const byteSize = Buffer.from(base64Body, 'base64').byteLength;
        if (byteSize === 0 || byteSize > MAX_IMAGE_BYTES) {
            throw new BadRequestException('Image attachment size is invalid.');
        }
        return {
            name: name.slice(0, 255),
            type,
            size: byteSize,
            data,
        };
    }

    throw new BadRequestException(
        'Only JPG, GIF, PNG images and TXT files are allowed.'
    );
};

const toNode = (row: CommentRow): CommentNode => ({
    id: row.id,
    entityType: row.entityType,
    entityId: row.entityId ?? undefined,
    userId: row.userId ?? undefined,
    author: row.author,
    email: row.email,
    homePage: row.homePage ?? undefined,
    title: row.title,
    createdAt: row.createdAt.getTime(),
    votes: row.votes,
    attachment:
        row.attachmentName &&
        row.attachmentType &&
        row.attachmentData &&
        row.attachmentSize !== null
            ? {
                  name: row.attachmentName,
                  type: row.attachmentType as AttachmentMimeType,
                  size: row.attachmentSize,
                  data: row.attachmentData,
              }
            : undefined,
    replies: [],
});

@Injectable()
export class CommentsService {
    constructor(
        private readonly database: DatabaseService,
        private readonly commentsGateway: CommentsGateway,
        @Inject(CACHE_MANAGER) private readonly cacheManager: Cache
    ) {}

    private async invalidateStatsCache(): Promise<void> {
        try {
            await this.cacheManager.del('vehicles:stats');
        } catch {
            // Non-fatal: cache entry expires on TTL
        }
    }

    async findAll(
        filter?: {
            entityType?: CommentEntityType;
            entityId?: string;
            limit?: number;
            offset?: number;
        },
        userId?: string
    ): Promise<PaginatedCommentsResponse> {
        const entityType: CommentEntityType = filter?.entityType ?? 'global';
        if (!VALID_ENTITY_TYPES.includes(entityType)) {
            throw new BadRequestException('Invalid entityType.');
        }

        const entityId = filter?.entityId?.trim() || null;
        if (entityId && !UUID_REGEX.test(entityId)) {
            throw new BadRequestException('Invalid entityId format.');
        }

        const limit =
            Number.isFinite(filter?.limit) && (filter?.limit ?? 0) > 0
                ? Math.min(Math.floor(filter!.limit!), 100)
                : 20;
        const offset =
            Number.isFinite(filter?.offset) && (filter?.offset ?? 0) >= 0
                ? Math.floor(filter!.offset!)
                : 0;

        const condition = entityId
            ? and(
                  eq(comments.entityType, entityType),
                  eq(comments.entityId, entityId)
              )
            : and(
                  eq(comments.entityType, entityType),
                  isNull(comments.entityId)
              );

        const rootCondition = and(condition, isNull(comments.parentId));

        const [{ count }] = await this.database.db
            .select({ count: sql<number>`count(*)::int` })
            .from(comments)
            .where(rootCondition);

        const total = count ?? 0;
        if (total === 0) {
            return { items: [], total: 0, hasMore: false };
        }

        const rootRows = await this.database.db
            .select()
            .from(comments)
            .where(rootCondition)
            .orderBy(desc(comments.createdAt))
            .limit(limit)
            .offset(offset);

        if (rootRows.length === 0) {
            return { items: [], total, hasMore: false };
        }

        const allRows: CommentRow[] = [...rootRows];
        let frontierIds = rootRows.map((row) => row.id);

        while (frontierIds.length > 0) {
            const childRows = await this.database.db
                .select()
                .from(comments)
                .where(inArray(comments.parentId, frontierIds))
                .orderBy(asc(comments.createdAt));
            if (childRows.length === 0) break;
            allRows.push(...childRows);
            frontierIds = childRows.map((row) => row.id);
        }

        const userVoteByComment = new Map<string, 1 | -1>();
        if (userId && allRows.length > 0) {
            const voteRows = await this.database.db
                .select({
                    commentId: commentVotes.commentId,
                    delta: commentVotes.delta,
                })
                .from(commentVotes)
                .where(
                    and(
                        eq(commentVotes.userId, userId),
                        inArray(
                            commentVotes.commentId,
                            allRows.map((r) => r.id)
                        )
                    )
                );
            for (const v of voteRows) {
                if (v.delta === 1 || v.delta === -1) {
                    userVoteByComment.set(v.commentId, v.delta);
                }
            }
        }

        const nodeMap = new Map<string, CommentNode>();
        for (const row of allRows) {
            const node = toNode(row);
            const userVote = userVoteByComment.get(row.id);
            if (userVote) {
                node.userVote = userVote;
            }
            nodeMap.set(row.id, node);
        }

        const roots: CommentNode[] = [];
        for (const row of allRows) {
            const node = nodeMap.get(row.id)!;
            if (row.parentId && nodeMap.has(row.parentId)) {
                nodeMap.get(row.parentId)!.replies.push(node);
            } else if (!row.parentId) {
                roots.push(node);
            }
        }

        return {
            items: roots,
            total,
            hasMore: offset + rootRows.length < total,
        };
    }

    async create(
        dto: CreateCommentDto,
        excludeSocketId?: string,
        user?: JwtPayload
    ): Promise<CommentNode> {
        const author = (user?.name ?? dto.author ?? '').trim();
        const email = (user?.email ?? dto.email ?? '').trim();
        const title = sanitizeCommentHtml(dto.title?.trim() ?? '');
        const homePage = dto.homePage?.trim() || null;
        const parentId = dto.parentId?.trim() || null;

        let entityType: CommentEntityType = dto.entityType ?? 'global';
        let entityId: string | null = dto.entityId?.trim() || null;

        if (!verifyCaptchaChallenge(dto.captchaToken, dto.captcha)) {
            throw new BadRequestException('Invalid or expired CAPTCHA.');
        }
        if (!author) {
            throw new BadRequestException('User Name is required.');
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

        const attachment = validateAttachment(dto.attachment);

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
                userId: user?.sub ?? null,
                author,
                email,
                homePage,
                title,
                attachmentName: attachment?.name ?? null,
                attachmentType: attachment?.type ?? null,
                attachmentSize: attachment?.size ?? null,
                attachmentData: attachment?.data ?? null,
            })
            .returning();

        const node = toNode(created);
        await this.invalidateStatsCache();
        this.commentsGateway.emitCommentCreated(
            node,
            parentId,
            excludeSocketId
        );
        return node;
    }

    async update(
        id: string,
        dto: UpdateCommentDto,
        userId: string
    ): Promise<CommentNode> {
        const title = sanitizeCommentHtml(dto.title?.trim() ?? '');
        if (!title) {
            throw new BadRequestException('Text is required.');
        }

        const [existing] = await this.database.db
            .select({ id: comments.id, userId: comments.userId })
            .from(comments)
            .where(eq(comments.id, id))
            .limit(1);

        if (!existing) {
            throw new NotFoundException('Comment not found.');
        }
        if (existing.userId !== userId) {
            throw new ForbiddenException('You can only edit your own comments.');
        }

        const updates: Partial<typeof comments.$inferInsert> = { title };
        if (dto.attachment !== undefined) {
            const attachment =
                dto.attachment === null
                    ? null
                    : validateAttachment(dto.attachment);
            updates.attachmentName = attachment?.name ?? null;
            updates.attachmentType = attachment?.type ?? null;
            updates.attachmentSize = attachment?.size ?? null;
            updates.attachmentData = attachment?.data ?? null;
        }

        const [updated] = await this.database.db
            .update(comments)
            .set(updates)
            .where(eq(comments.id, id))
            .returning();

        const node = toNode(updated);
        this.commentsGateway.emitCommentUpdated(node);
        return node;
    }

    async remove(id: string, userId: string): Promise<{ deleted: true }> {
        const [existing] = await this.database.db
            .select({ id: comments.id, userId: comments.userId })
            .from(comments)
            .where(eq(comments.id, id))
            .limit(1);

        if (!existing) {
            throw new NotFoundException('Comment not found.');
        }
        if (existing.userId !== userId) {
            throw new ForbiddenException('You can only delete your own comments.');
        }

        const [deleted] = await this.database.db
            .delete(comments)
            .where(eq(comments.id, id))
            .returning({
                id: comments.id,
                entityType: comments.entityType,
                entityId: comments.entityId,
            });

        await this.invalidateStatsCache();
        this.commentsGateway.emitCommentDeleted(
            deleted.entityType,
            deleted.entityId,
            deleted.id
        );
        return { deleted: true };
    }

    async vote(
        id: string,
        dto: VoteCommentDto,
        userId: string
    ): Promise<CommentNode> {
        if (dto.delta !== 1 && dto.delta !== -1) {
            throw new BadRequestException('Vote delta must be 1 or -1.');
        }
        const delta: 1 | -1 = dto.delta;

        const result = await this.database.db.transaction(async (tx) => {
            const [target] = await tx
                .select({ id: comments.id })
                .from(comments)
                .where(eq(comments.id, id))
                .limit(1);

            if (!target) {
                throw new NotFoundException('Comment not found.');
            }

            const [existing] = await tx
                .select({
                    id: commentVotes.id,
                    delta: commentVotes.delta,
                })
                .from(commentVotes)
                .where(
                    and(
                        eq(commentVotes.commentId, id),
                        eq(commentVotes.userId, userId)
                    )
                )
                .limit(1);

            let scoreDiff: number = delta;
            let userVote: 1 | -1 | undefined = delta;

            if (!existing) {
                await tx.insert(commentVotes).values({
                    commentId: id,
                    userId,
                    delta,
                });
            } else if (existing.delta === delta) {
                await tx
                    .delete(commentVotes)
                    .where(eq(commentVotes.id, existing.id));
                scoreDiff = -delta;
                userVote = undefined;
            } else {
                await tx
                    .update(commentVotes)
                    .set({ delta })
                    .where(eq(commentVotes.id, existing.id));
                scoreDiff = delta * 2;
            }

            const [updated] = await tx
                .update(comments)
                .set({ votes: sql`${comments.votes} + ${scoreDiff}` })
                .where(eq(comments.id, id))
                .returning();

            return { updated, userVote };
        });

        const node = toNode(result.updated);
        if (result.userVote) {
            node.userVote = result.userVote;
        }
        this.commentsGateway.emitCommentVoted(node);
        return node;
    }
}
