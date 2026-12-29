import crypto from 'node:crypto';
import type { Server as HttpServer } from 'node:http';
import { Server as SocketIOServer, type Socket } from 'socket.io';
import {
  SESSION_COOKIE_NAME,
  isEventAdmin,
  parseCookieHeader,
  verifyAuthToken,
} from './auth.ts';
import { db } from './db/store.ts';
import type { ChatMessageDoc, UserDoc } from './types.ts';

interface PresenceUser {
  id: string;
  name: string;
  avatarUrl?: string;
  isAdmin: boolean;
}

interface AuthedSocket extends Socket {
  data: {
    user?: UserDoc;
    rooms?: Set<string>;
  };
}

const roomPresence = new Map<string, Map<string, PresenceUser>>();
let ioInstance: SocketIOServer | null = null;

function getPresenceList(eventId: string): PresenceUser[] {
  const map = roomPresence.get(eventId);
  if (!map) return [];
  return Array.from(map.values());
}

export async function canUserAccessEventChat(
  eventId: string,
  user: UserDoc,
): Promise<{ allowed: boolean; isAdmin: boolean }> {
  const event = await db.findEventById(eventId);
  if (!event) return { allowed: false, isAdmin: false };
  const admin = isEventAdmin(event, user);
  if (admin) return { allowed: true, isAdmin: true };

  const tickets = await db.listTicketsForUser(user.id, user.email);
  const hasEntered = tickets.some((t) => t.eventId === eventId && t.status === 'entered');
  return { allowed: hasEntered, isAdmin: false };
}

export function broadcastTicketScanned(
  eventId: string,
  payload: {
    ticketId: string;
    code: string;
    ownerName: string;
    ownerEmail: string;
    enteredAt: string;
    enteredByAdminName: string;
  },
): void {
  if (!ioInstance) return;
  ioInstance.to(`admin:${eventId}`).emit('ticket:scanned', payload);
  ioInstance.to(`event:${eventId}`).emit('chat:attendee_entered', {
    ownerName: payload.ownerName,
    enteredAt: payload.enteredAt,
  });
}

export function initSocketIO(httpServer: HttpServer): SocketIOServer {
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: true,
      credentials: true,
    },
    transports: ['websocket', 'polling'],
  });

  ioInstance = io;

  io.use(async (socket: AuthedSocket, next) => {
    try {
      const authToken =
        typeof socket.handshake.auth?.['token'] === 'string'
          ? socket.handshake.auth['token'].trim()
          : '';
      const cookies = parseCookieHeader(socket.handshake.headers.cookie);
      const token = authToken || cookies[SESSION_COOKIE_NAME] || '';
      if (!token) return next(new Error('Unauthorized'));

      const payload = verifyAuthToken(token);
      if (!payload) return next(new Error('Unauthorized'));

      const user = await db.findUserById(payload.sub);
      if (!user) return next(new Error('Unauthorized'));

      socket.data.user = user;
      socket.data.rooms = new Set();
      next();
    } catch {
      next(new Error('Unauthorized'));
    }
  });

  io.on('connection', (socket: AuthedSocket) => {
    const user = socket.data.user;
    if (!user) {
      socket.disconnect(true);
      return;
    }

    socket.on('admin:watch', async (payload: { eventId?: string }) => {
      const eventId = typeof payload?.eventId === 'string' ? payload.eventId.trim() : '';
      if (!eventId) return;
      const event = await db.findEventById(eventId);
      if (!event || !isEventAdmin(event, user)) {
        socket.emit('chat:error', { eventId, error: 'Admin access required' });
        return;
      }
      socket.join(`admin:${eventId}`);
    });

    socket.on('chat:join', async (payload: { eventId?: string }) => {
      const eventId = typeof payload?.eventId === 'string' ? payload.eventId.trim() : '';
      if (!eventId) return;

      const access = await canUserAccessEventChat(eventId, user);
      if (!access.allowed) {
        socket.emit('chat:error', {
          eventId,
          error: 'Check in at the venue to unlock this event group chat.',
        });
        return;
      }

      const roomName = `event:${eventId}`;
      socket.join(roomName);
      socket.data.rooms?.add(eventId);

      let eventMap = roomPresence.get(eventId);
      if (!eventMap) {
        eventMap = new Map();
        roomPresence.set(eventId, eventMap);
      }
      eventMap.set(user.id, {
        id: user.id,
        name: user.name,
        avatarUrl: user.avatarUrl,
        isAdmin: access.isAdmin,
      });

      const history = await db.listChatMessages(eventId, 150);
      socket.emit('chat:history', { eventId, messages: history });
      io.to(roomName).emit('chat:presence', {
        eventId,
        users: getPresenceList(eventId),
      });
    });

    socket.on('chat:leave', (payload: { eventId?: string }) => {
      const eventId = typeof payload?.eventId === 'string' ? payload.eventId.trim() : '';
      if (!eventId) return;
      socket.leave(`event:${eventId}`);
      socket.data.rooms?.delete(eventId);
      const eventMap = roomPresence.get(eventId);
      if (eventMap) {
        eventMap.delete(user.id);
        io.to(`event:${eventId}`).emit('chat:presence', {
          eventId,
          users: getPresenceList(eventId),
        });
      }
    });

    socket.on('chat:message', async (payload: { eventId?: string; text?: string }) => {
      const eventId = typeof payload?.eventId === 'string' ? payload.eventId.trim() : '';
      const text = typeof payload?.text === 'string' ? payload.text.trim() : '';
      if (!eventId || !text || text.length > 2000) return;

      const access = await canUserAccessEventChat(eventId, user);
      if (!access.allowed) {
        socket.emit('chat:error', {
          eventId,
          error: 'Only checked-in attendees and event admins can send messages.',
        });
        return;
      }

      const message: ChatMessageDoc = {
        id: `msg_${crypto.randomBytes(10).toString('hex')}`,
        eventId,
        senderId: user.id,
        senderName: user.name,
        senderAvatarUrl: user.avatarUrl,
        isAdmin: access.isAdmin,
        text,
        createdAt: new Date().toISOString(),
      };

      await db.createChatMessage(message);
      io.to(`event:${eventId}`).emit('chat:message', message);
    });

    socket.on('chat:typing', async (payload: { eventId?: string; isTyping?: boolean }) => {
      const eventId = typeof payload?.eventId === 'string' ? payload.eventId.trim() : '';
      if (!eventId || !socket.data.rooms?.has(eventId)) return;
      socket.to(`event:${eventId}`).emit('chat:typing', {
        eventId,
        userId: user.id,
        name: user.name,
        isTyping: Boolean(payload?.isTyping),
      });
    });

    socket.on('disconnect', () => {
      const rooms = socket.data.rooms;
      if (!rooms) return;
      for (const eventId of rooms) {
        const eventMap = roomPresence.get(eventId);
        if (eventMap) {
          eventMap.delete(user.id);
          io.to(`event:${eventId}`).emit('chat:presence', {
            eventId,
            users: getPresenceList(eventId),
          });
        }
      }
    });
  });

  return io;
}
