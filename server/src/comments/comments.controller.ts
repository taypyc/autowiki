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
} from '@nestjs/common';

import { CommentEntityType } from '../database/schema';
import { CommentsService } from './comments.service';
import {
    CommentNode,
    CreateCommentDto,
    UpdateCommentDto,
    VoteCommentDto,
} from './comments.types';

@Controller('comments')
export class CommentsController {
    constructor(private readonly commentsService: CommentsService) {}

    @Get()
    findAll(
        @Query('entityType') entityType?: CommentEntityType,
        @Query('entityId') entityId?: string
    ): Promise<CommentNode[]> {
        return this.commentsService.findAll({ entityType, entityId });
    }

    @Post()
    create(
        @Body() dto: CreateCommentDto,
        @Headers('x-socket-id') socketId?: string
    ): Promise<CommentNode> {
        return this.commentsService.create(dto, socketId);
    }

    @Patch(':id')
    update(
        @Param('id') id: string,
        @Body() dto: UpdateCommentDto
    ): Promise<CommentNode> {
        return this.commentsService.update(id, dto);
    }

    @Delete(':id')
    remove(@Param('id') id: string): Promise<{ deleted: true }> {
        return this.commentsService.remove(id);
    }

    @Post(':id/vote')
    vote(
        @Param('id') id: string,
        @Body() dto: VoteCommentDto
    ): Promise<CommentNode> {
        return this.commentsService.vote(id, dto);
    }
}
