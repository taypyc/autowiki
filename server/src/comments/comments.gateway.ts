import {
    ConnectedSocket,
    MessageBody,
    SubscribeMessage,
    WebSocketGateway,
    WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

import { CommentEntityType } from '../database/schema';
import { CommentNode } from './comments.types';

interface RoomPayload {
    entityType: CommentEntityType;
    entityId?: string | null;
}

const roomFor = (
    entityType: CommentEntityType,
    entityId?: string | null
): string => {
    if (entityType === 'global' || !entityId) {
        return 'global';
    }
    return `${entityType}:${entityId}`;
};

@WebSocketGateway({
    namespace: '/comments',
    cors: {
        origin: process.env.CORS_ORIGIN || true,
    },
})
export class CommentsGateway {
    @WebSocketServer()
    server!: Server;

    private readonly socketRooms = new WeakMap<Socket, string>();

    @SubscribeMessage('comments:join')
    handleJoin(
        @ConnectedSocket() client: Socket,
        @MessageBody() payload: RoomPayload
    ): void {
        if (!payload?.entityType) return;

        const prevRoom = this.socketRooms.get(client);
        if (prevRoom) {
            void client.leave(prevRoom);
        }

        const nextRoom = roomFor(payload.entityType, payload.entityId);
        this.socketRooms.set(client, nextRoom);
        void client.join(nextRoom);
    }

    @SubscribeMessage('comments:leave')
    handleLeave(
        @ConnectedSocket() client: Socket,
        @MessageBody() payload: RoomPayload
    ): void {
        if (!payload?.entityType) return;

        const room = roomFor(payload.entityType, payload.entityId);
        void client.leave(room);
        if (this.socketRooms.get(client) === room) {
            this.socketRooms.delete(client);
        }
    }

    emitCommentCreated(
        comment: CommentNode,
        parentId: string | null,
        excludeSocketId?: string
    ): void {
        const room = roomFor(comment.entityType, comment.entityId);
        const target = excludeSocketId
            ? this.server?.to(room).except(excludeSocketId)
            : this.server?.to(room);
        target?.emit('comment:created', { comment, parentId });
    }

    emitCommentUpdated(comment: CommentNode): void {
        const room = roomFor(comment.entityType, comment.entityId);
        this.server?.to(room).emit('comment:updated', { comment });
    }

    emitCommentDeleted(
        entityType: CommentEntityType,
        entityId: string | null,
        id: string
    ): void {
        const room = roomFor(entityType, entityId);
        this.server?.to(room).emit('comment:deleted', { id });
    }

    emitCommentVoted(comment: CommentNode): void {
        const room = roomFor(comment.entityType, comment.entityId);
        this.server?.to(room).emit('comment:voted', {
            id: comment.id,
            votes: comment.votes,
        });
    }
}
