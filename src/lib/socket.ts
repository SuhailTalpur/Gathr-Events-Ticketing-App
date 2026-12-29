import { io, type Socket } from 'socket.io-client';
import { useAuthStore } from '../store/useAppStore.ts';

let socket: Socket | null = null;
let lastToken: string | null = null;

export function getSocket(): Socket {
  const token = useAuthStore.getState().token;
  if (socket && lastToken === token) {
    return socket;
  }
  if (socket) {
    socket.disconnect();
    socket = null;
  }
  lastToken = token;
  socket = io(window.location.origin, {
    auth: token ? { token } : undefined,
    withCredentials: true,
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1000,
  });
  return socket;
}

export function disconnectSocket(): void {
  if (socket) {
    socket.disconnect();
    socket = null;
    lastToken = null;
  }
}
