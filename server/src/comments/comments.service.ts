import {
    BadRequestException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';

import { DatabaseService } from '../database/database.service';
import {
    CommentNode,
    CreateCommentDto,
    UpdateCommentDto,
    VoteCommentDto,
} from './comments.types';

interface CommentRow {
    id: string;
    parent_id: string | null;
    author: string;
    email: string;
    home_page: string | null;
    title: string;
    votes: number;
    created_at: Date;
}

const ALPHANUMERIC_LATIN = /^[A-Za-z0-9]+$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
    author: row.author,
    email: row.email,
    homePage: row.home_page ?? undefined,
    title: row.title,
    createdAt: new Date(row.created_at).getTime(),
    votes: row.votes,
    replies: [],
});

@Injectable()
export class CommentsService {
    constructor(private readonly db: DatabaseService) {}

    async findAll(): Promise<CommentNode[]> {
        const { rows } = await this.db.query<CommentRow>(
            `SELECT id, parent_id, author, email, home_page, title, votes, created_at
             FROM comments
             ORDER BY created_at ASC`
        );

        const nodeMap = new Map<string, CommentNode>();
        const roots: CommentNode[] = [];

        for (const row of rows) {
            nodeMap.set(row.id, toNode(row));
        }

        for (const row of rows) {
            const node = nodeMap.get(row.id)!;
            if (row.parent_id && nodeMap.has(row.parent_id)) {
                nodeMap.get(row.parent_id)!.replies.push(node);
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
            const parentCheck = await this.db.query<{ id: string }>(
                'SELECT id FROM comments WHERE id = $1',
                [parentId]
            );
            if (parentCheck.rowCount === 0) {
                throw new NotFoundException('Parent comment not found.');
            }
        }

        const { rows } = await this.db.query<CommentRow>(
            `INSERT INTO comments (parent_id, author, email, home_page, title)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING id, parent_id, author, email, home_page, title, votes, created_at`,
            [parentId, author, email, homePage, title]
        );

        return toNode(rows[0]);
    }

    async update(id: string, dto: UpdateCommentDto): Promise<CommentNode> {
        const title = dto.title?.trim() ?? '';
        if (!title) {
            throw new BadRequestException('Text is required.');
        }

        const { rows, rowCount } = await this.db.query<CommentRow>(
            `UPDATE comments
             SET title = $1
             WHERE id = $2
             RETURNING id, parent_id, author, email, home_page, title, votes, created_at`,
            [title, id]
        );

        if (rowCount === 0) {
            throw new NotFoundException('Comment not found.');
        }

        return toNode(rows[0]);
    }

    async remove(id: string): Promise<{ deleted: true }> {
        const { rowCount } = await this.db.query(
            'DELETE FROM comments WHERE id = $1',
            [id]
        );

        if (rowCount === 0) {
            throw new NotFoundException('Comment not found.');
        }

        return { deleted: true };
    }

    async vote(id: string, dto: VoteCommentDto): Promise<CommentNode> {
        if (dto.delta !== 1 && dto.delta !== -1) {
            throw new BadRequestException('Vote delta must be 1 or -1.');
        }

        const { rows, rowCount } = await this.db.query<CommentRow>(
            `UPDATE comments
             SET votes = votes + $1
             WHERE id = $2
             RETURNING id, parent_id, author, email, home_page, title, votes, created_at`,
            [dto.delta, id]
        );

        if (rowCount === 0) {
            throw new NotFoundException('Comment not found.');
        }

        return toNode(rows[0]);
    }
}
