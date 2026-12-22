import {
    BadRequestException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { and, asc, eq, isNull, sql } from 'drizzle-orm';

import { DatabaseService } from '../database/database.service';
import { CommentEntityType, CommentRow, comments } from '../database/schema';
import { CommentsGateway } from './comments.gateway';
import {
    AttachmentMimeType,
    CommentAttachment,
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
const ALLOWED_IMAGE_TYPES: readonly AttachmentMimeType[] = [
    'image/jpeg',
    'image/png',
    'image/gif',
];
const MAX_TEXT_BYTES = 100 * 1024;
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

const isValidHttpUrl = (raw: string): boolean => {
    try {
        const parsed = new URL(raw);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
        return false;
    }
};

const escapeHtml = (text: string): string =>
    text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

const escapeAttr = (text: string): string =>
    escapeHtml(text).replace(/"/g, '&quot;');

const readAttr = (attrs: string, name: string): string => {
    const match = attrs.match(
        new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i')
    );
    return (match?.[1] ?? match?.[2] ?? match?.[3] ?? '').trim();
};

const sanitizeCommentHtml = (raw: string): string => {
    const tokenRegex = /<\/?([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>/g;
    const openStack: string[] = [];
    let result = '';
    let lastIndex = 0;

    for (const match of raw.matchAll(tokenRegex)) {
        const index = match.index ?? 0;
        if (index > lastIndex) {
            result += raw.slice(lastIndex, index);
        }
        lastIndex = index + match[0].length;

        const isClosing = match[0].startsWith('</');
        const tag = match[1].toLowerCase();
        const rawAttrs = match[2] ?? '';

        if (tag === 'code' || tag === 'i' || tag === 'strong') {
            if (isClosing) {
                const pos = openStack.lastIndexOf(tag);
                if (pos >= 0) {
                    while (openStack.length > pos) {
                        result += `</${openStack.pop()}>`;
                    }
                }
            } else {
                openStack.push(tag);
                result += `<${tag}>`;
            }
            continue;
        }

        if (tag === 'a') {
            if (isClosing) {
                const pos = openStack.lastIndexOf('a');
                if (pos >= 0) {
                    while (openStack.length > pos) {
                        result += `</${openStack.pop()}>`;
                    }
                }
            } else {
                const href = readAttr(rawAttrs, 'href');
                const title = readAttr(rawAttrs, 'title');
                if (isValidHttpUrl(href)) {
                    const attrs = [`href="${escapeAttr(href)}"`];
                    if (title) attrs.push(`title="${escapeAttr(title)}"`);
                    openStack.push('a');
                    result += `<a ${attrs.join(' ')}>`;
                }
            }
        }
    }

    if (lastIndex < raw.length) {
        result += raw.slice(lastIndex);
    }

    while (openStack.length > 0) {
        result += `</${openStack.pop()}>`;
    }

    return result.trim();
};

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
        private readonly commentsGateway: CommentsGateway
    ) {}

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

    async create(
        dto: CreateCommentDto,
        excludeSocketId?: string
    ): Promise<CommentNode> {
        const author = dto.author?.trim() ?? '';
        const email = dto.email?.trim() ?? '';
        const title = sanitizeCommentHtml(dto.title?.trim() ?? '');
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
        this.commentsGateway.emitCommentCreated(
            node,
            parentId,
            excludeSocketId
        );
        return node;
    }

    async update(id: string, dto: UpdateCommentDto): Promise<CommentNode> {
        const title = sanitizeCommentHtml(dto.title?.trim() ?? '');
        if (!title) {
            throw new BadRequestException('Text is required.');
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

        if (!updated) {
            throw new NotFoundException('Comment not found.');
        }

        const node = toNode(updated);
        this.commentsGateway.emitCommentUpdated(node);
        return node;
    }

    async remove(id: string): Promise<{ deleted: true }> {
        const [deleted] = await this.database.db
            .delete(comments)
            .where(eq(comments.id, id))
            .returning({
                id: comments.id,
                entityType: comments.entityType,
                entityId: comments.entityId,
            });

        if (!deleted) {
            throw new NotFoundException('Comment not found.');
        }

        this.commentsGateway.emitCommentDeleted(
            deleted.entityType,
            deleted.entityId,
            deleted.id
        );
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

        const node = toNode(updated);
        this.commentsGateway.emitCommentVoted(node);
        return node;
    }
}
