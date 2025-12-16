import { API_URL } from '@/constants/api';
import { useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';

const SOCKET_URL = API_URL;

export function useWebSocket() {
    const socketRef = useRef<Socket | null>(null);

    useEffect(() => {
        // Create socket connection
        const socket = io(SOCKET_URL, {
            transports: ['websocket'],
            reconnection: true,
            reconnectionDelay: 1000,
            reconnectionAttempts: 5,
        });

        socketRef.current = socket;

        // Connection events
        socket.on('connect', () => {
            console.log('[WebSocket] Connected');
        });

        socket.on('disconnect', () => {
            console.log('[WebSocket] Disconnected');
        });

        socket.on('connect_error', (error) => {
            console.error('[WebSocket] Connection error:', error);
        });

        // Cleanup on unmount
        return () => {
            console.log('[WebSocket] Cleaning up connection');
            socket.disconnect();
            socketRef.current = null;
        };
    }, []);

    const joinRoom = (recipeId: string) => {
        if (socketRef.current) {
            console.log(`[WebSocket] Joining recipe room: ${recipeId}`);
            if (socketRef.current.connected) {
                socketRef.current.emit('join_recipe', recipeId);
            } else {
                // If not connected yet, wait for connection
                socketRef.current.once('connect', () => {
                    console.log(`[WebSocket] Joining recipe room (delayed): ${recipeId}`);
                    socketRef.current?.emit('join_recipe', recipeId);
                });
            }
        }
    };

    const leaveRoom = (recipeId: string) => {
        if (socketRef.current?.connected) {
            console.log(`[WebSocket] Leaving recipe room: ${recipeId}`);
            // Depending on backend, might not need explicit leave if disconnect handles it, 
            // but good practice if the user navigates away without disconnecting (though useEffect handles disconnect).
            // The user example didn't explicitly show leave_recipe, just disconnect.
            // But if we want to support leaving without disconnecting:
            socketRef.current.emit('leave_recipe', recipeId);
            // Note: User didn't specify leave event name, but usually it's symmetric. 
            // However, the user said "Khi rời trang: disconnect để rời room."
            // So maybe just disconnect is enough. 
            // But I'll keep this method just in case, or remove it if not needed.
            // I'll comment it out or make it optional.
        }
    };

    const on = (event: string, handler: (...args: any[]) => void) => {
        socketRef.current?.on(event, handler);
    };

    const off = (event: string, handler?: (...args: any[]) => void) => {
        socketRef.current?.off(event, handler);
    };

    return {
        socket: socketRef.current,
        joinRoom,
        leaveRoom,
        on,
        off,
    };
}

