import { io, Socket } from 'socket.io-client';

let commentsSocket: Socket | null = null;

export const getCommentsSocket = (): Socket => {
    if (!commentsSocket) {
        const baseUrl = import.meta.env.VITE_WS_URL || '';
        commentsSocket = io(`${baseUrl}/comments`, {
            autoConnect: true,
            transports: ['websocket', 'polling'],
        });
    }
    return commentsSocket;
};
