import {
    Body,
    Controller,
    Delete,
    Get,
    Headers,
    Param,
    Patch,
    Post,
    Query,
    Req,
    UseGuards,
} from '@nestjs/common';

import type { AuthenticatedRequest } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CommentEntityType } from '../database/schema';
import { verifyJwt } from '../utils/auth';
import { CommentsService } from './comments.service';
import {
    CommentNode,
    CreateCommentDto,
    PaginatedCommentsResponse,
    UpdateCommentDto,
    VoteCommentDto,
} from './comments.types';

@Controller('comments')
export class CommentsController {
    constructor(private readonly commentsService: CommentsService) {}

    @Get()
    findAll(
        @Query('entityType') entityType?: CommentEntityType,
        @Query('entityId') entityId?: string,
        @Query('limit') limit?: string,
        @Query('offset') offset?: string,
        @Headers('authorization') authorization?: string
    ): Promise<PaginatedCommentsResponse> {
        const token = authorization?.startsWith('Bearer ')
            ? authorization.slice('Bearer '.length).trim()
            : '';
        const payload = token ? verifyJwt(token) : null;
        return this.commentsService.findAll(
            {
                entityType,
                entityId,
                limit: limit ? Number(limit) : undefined,
                offset: offset ? Number(offset) : undefined,
            },
            payload?.sub
        );
    }

    @UseGuards(JwtAuthGuard)
    @Post()
    create(
        @Body() dto: CreateCommentDto,
        @Req() req: AuthenticatedRequest,
        @Headers('x-socket-id') socketId?: string
    ): Promise<CommentNode> {
        return this.commentsService.create(dto, socketId, req.user);
    }

    @UseGuards(JwtAuthGuard)
    @Patch(':id')
    update(
        @Param('id') id: string,
        @Body() dto: UpdateCommentDto,
        @Req() req: AuthenticatedRequest
    ): Promise<CommentNode> {
        return this.commentsService.update(id, dto, req.user!.sub);
    }

    @UseGuards(JwtAuthGuard)
    @Delete(':id')
    remove(
        @Param('id') id: string,
        @Req() req: AuthenticatedRequest
    ): Promise<{ deleted: true }> {
        return this.commentsService.remove(id, req.user!.sub);
    }

    @UseGuards(JwtAuthGuard)
    @Post(':id/vote')
    vote(
        @Param('id') id: string,
        @Body() dto: VoteCommentDto,
        @Req() req: AuthenticatedRequest
    ): Promise<CommentNode> {
        return this.commentsService.vote(id, dto, req.user!.sub);
    }
}
