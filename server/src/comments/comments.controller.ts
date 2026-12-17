import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    Patch,
    Post,
} from '@nestjs/common';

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
    findAll(): Promise<CommentNode[]> {
        return this.commentsService.findAll();
    }

    @Post()
    create(@Body() dto: CreateCommentDto): Promise<CommentNode> {
        return this.commentsService.create(dto);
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
