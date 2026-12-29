import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';
import type {
  ChatMessageDoc,
  EventDoc,
  OrderDoc,
  TicketDoc,
  UserDoc,
} from '../types.ts';
import {
  ChatMessageModel,
  EventModel,
  OrderModel,
  TicketModel,
  UserModel,
} from './mongoModels.ts';

interface FileStoreData {
  users: UserDoc[];
  events: EventDoc[];
  orders: OrderDoc[];
  tickets: TicketDoc[];
  chatMessages: ChatMessageDoc[];
}

const DATA_DIR = path.resolve('data');
const DATA_FILE = path.join(DATA_DIR, 'gathr-store.json');

let usingMongo = false;
let initialized = false;
let fileCache: FileStoreData = {
  users: [],
  events: [],
  orders: [],
  tickets: [],
  chatMessages: [],
};

function stripMongoId<T extends { id?: string }>(doc: Record<string, unknown> | null): T | null {
  if (!doc) return null;
  const copy: Record<string, unknown> = { ...doc };
  if (typeof copy['_id'] === 'string') {
    copy['id'] = copy['_id'];
    delete copy['_id'];
  }
  return copy as T;
}

function loadFileStore(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(fileCache, null, 2), 'utf8');
    return;
  }
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<FileStoreData>;
    fileCache = {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      events: Array.isArray(parsed.events) ? parsed.events : [],
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      tickets: Array.isArray(parsed.tickets) ? parsed.tickets : [],
      chatMessages: Array.isArray(parsed.chatMessages) ? parsed.chatMessages : [],
    };
  } catch (err) {
    console.error('Failed to read local store file, starting with empty collections:', err);
  }
}

function flushFileStore(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DATA_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(fileCache, null, 2), 'utf8');
  fs.renameSync(tmpFile, DATA_FILE);
}

export async function initDatabase(): Promise<'mongodb' | 'file'> {
  if (initialized) return usingMongo ? 'mongodb' : 'file';
  const uri = process.env['MONGODB_URI']?.trim();
  if (uri) {
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
      usingMongo = true;
      initialized = true;
      console.log('[Gathr DB] Connected to MongoDB Atlas');
      return 'mongodb';
    } catch (err) {
      console.error(
        '[Gathr DB] Failed to connect to MongoDB Atlas; falling back to persistent local JSON store:',
        err instanceof Error ? err.message : err,
      );
    }
  }
  loadFileStore();
  usingMongo = false;
  initialized = true;
  console.log('[Gathr DB] Using persistent server-side store (set MONGODB_URI for MongoDB Atlas)');
  return 'file';
}

export function isMongoConnected(): boolean {
  return usingMongo;
}

export const db = {
  // ---------------- USERS ----------------
  async findUserById(id: string): Promise<UserDoc | null> {
    if (usingMongo) {
      const doc = await UserModel.findById(id).lean();
      return stripMongoId<UserDoc>(doc as Record<string, unknown> | null);
    }
    return fileCache.users.find((u) => u.id === id) ?? null;
  },

  async findUserByEmail(email: string): Promise<UserDoc | null> {
    const normalized = email.trim().toLowerCase();
    if (usingMongo) {
      const doc = await UserModel.findOne({ email: normalized }).lean();
      return stripMongoId<UserDoc>(doc as Record<string, unknown> | null);
    }
    return fileCache.users.find((u) => u.email.toLowerCase() === normalized) ?? null;
  },

  async createUser(user: UserDoc): Promise<UserDoc> {
    const normalized: UserDoc = { ...user, email: user.email.trim().toLowerCase() };
    if (usingMongo) {
      await UserModel.create({ _id: normalized.id, ...normalized });
      return normalized;
    }
    fileCache.users.push(normalized);
    flushFileStore();
    return normalized;
  },

  async updateUser(id: string, patch: Partial<UserDoc>): Promise<UserDoc | null> {
    if (usingMongo) {
      const doc = await UserModel.findByIdAndUpdate(
        id,
        { $set: patch },
        { returnDocument: 'after' },
      ).lean();
      return stripMongoId<UserDoc>(doc as Record<string, unknown> | null);
    }
    const idx = fileCache.users.findIndex((u) => u.id === id);
    if (idx === -1) return null;
    fileCache.users[idx] = { ...fileCache.users[idx], ...patch, id };
    flushFileStore();
    return fileCache.users[idx];
  },

  // ---------------- EVENTS ----------------
  async listEvents(): Promise<EventDoc[]> {
    if (usingMongo) {
      const docs = await EventModel.find({}).sort({ createdAt: -1 }).lean();
      return docs
        .map((d) => stripMongoId<EventDoc>(d as Record<string, unknown>))
        .filter((d): d is EventDoc => d !== null);
    }
    return [...fileCache.events].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async findEventById(id: string): Promise<EventDoc | null> {
    if (usingMongo) {
      const doc = await EventModel.findById(id).lean();
      return stripMongoId<EventDoc>(doc as Record<string, unknown> | null);
    }
    return fileCache.events.find((e) => e.id === id) ?? null;
  },

  async createEvent(event: EventDoc): Promise<EventDoc> {
    if (usingMongo) {
      await EventModel.create({ _id: event.id, ...event });
      return event;
    }
    fileCache.events.unshift(event);
    flushFileStore();
    return event;
  },

  async updateEvent(id: string, patch: Partial<EventDoc>): Promise<EventDoc | null> {
    const updatedAt = new Date().toISOString();
    if (usingMongo) {
      const doc = await EventModel.findByIdAndUpdate(
        id,
        { $set: { ...patch, updatedAt } },
        { returnDocument: 'after' },
      ).lean();
      return stripMongoId<EventDoc>(doc as Record<string, unknown> | null);
    }
    const idx = fileCache.events.findIndex((e) => e.id === id);
    if (idx === -1) return null;
    fileCache.events[idx] = { ...fileCache.events[idx], ...patch, id, updatedAt };
    flushFileStore();
    return fileCache.events[idx];
  },

  async deleteEvent(id: string): Promise<boolean> {
    if (usingMongo) {
      const result = await EventModel.deleteOne({ _id: id });
      return result.deletedCount > 0;
    }
    const before = fileCache.events.length;
    fileCache.events = fileCache.events.filter((e) => e.id !== id);
    if (fileCache.events.length !== before) {
      flushFileStore();
      return true;
    }
    return false;
  },

  async incrementEventViews(id: string): Promise<void> {
    if (usingMongo) {
      await EventModel.updateOne({ _id: id }, { $inc: { viewsCount: 1 } });
      return;
    }
    const ev = fileCache.events.find((e) => e.id === id);
    if (ev) {
      ev.viewsCount += 1;
      flushFileStore();
    }
  },

  // ---------------- ORDERS ----------------
  async createOrder(order: OrderDoc): Promise<OrderDoc> {
    if (usingMongo) {
      await OrderModel.create({ _id: order.id, ...order });
      return order;
    }
    fileCache.orders.unshift(order);
    flushFileStore();
    return order;
  },

  async findOrderById(id: string): Promise<OrderDoc | null> {
    if (usingMongo) {
      const doc = await OrderModel.findById(id).lean();
      return stripMongoId<OrderDoc>(doc as Record<string, unknown> | null);
    }
    return fileCache.orders.find((o) => o.id === id) ?? null;
  },

  async findOrderByStripeSession(stripeSessionId: string): Promise<OrderDoc | null> {
    if (usingMongo) {
      const doc = await OrderModel.findOne({ stripeSessionId }).lean();
      return stripMongoId<OrderDoc>(doc as Record<string, unknown> | null);
    }
    return fileCache.orders.find((o) => o.stripeSessionId === stripeSessionId) ?? null;
  },

  async updateOrder(id: string, patch: Partial<OrderDoc>): Promise<OrderDoc | null> {
    const updatedAt = new Date().toISOString();
    if (usingMongo) {
      const doc = await OrderModel.findByIdAndUpdate(
        id,
        { $set: { ...patch, updatedAt } },
        { returnDocument: 'after' },
      ).lean();
      return stripMongoId<OrderDoc>(doc as Record<string, unknown> | null);
    }
    const idx = fileCache.orders.findIndex((o) => o.id === id);
    if (idx === -1) return null;
    fileCache.orders[idx] = { ...fileCache.orders[idx], ...patch, id, updatedAt };
    flushFileStore();
    return fileCache.orders[idx];
  },

  async listOrdersByEvent(eventId: string): Promise<OrderDoc[]> {
    if (usingMongo) {
      const docs = await OrderModel.find({ eventId }).sort({ createdAt: -1 }).lean();
      return docs
        .map((d) => stripMongoId<OrderDoc>(d as Record<string, unknown>))
        .filter((d): d is OrderDoc => d !== null);
    }
    return fileCache.orders
      .filter((o) => o.eventId === eventId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  // ---------------- TICKETS ----------------
  async createTickets(tickets: TicketDoc[]): Promise<TicketDoc[]> {
    if (tickets.length === 0) return [];
    if (usingMongo) {
      await TicketModel.insertMany(tickets.map((t) => ({ _id: t.id, ...t })));
      return tickets;
    }
    fileCache.tickets.unshift(...tickets);
    flushFileStore();
    return tickets;
  },

  async findTicketById(id: string): Promise<TicketDoc | null> {
    if (usingMongo) {
      const doc = await TicketModel.findById(id).lean();
      return stripMongoId<TicketDoc>(doc as Record<string, unknown> | null);
    }
    return fileCache.tickets.find((t) => t.id === id) ?? null;
  },

  async findTicketByCode(code: string): Promise<TicketDoc | null> {
    const normalized = code.trim().toUpperCase();
    if (usingMongo) {
      const doc = await TicketModel.findOne({ code: normalized }).lean();
      return stripMongoId<TicketDoc>(doc as Record<string, unknown> | null);
    }
    return fileCache.tickets.find((t) => t.code.toUpperCase() === normalized) ?? null;
  },

  async findTicketsByOrder(orderId: string): Promise<TicketDoc[]> {
    if (usingMongo) {
      const docs = await TicketModel.find({ orderId }).lean();
      return docs
        .map((d) => stripMongoId<TicketDoc>(d as Record<string, unknown>))
        .filter((d): d is TicketDoc => d !== null);
    }
    return fileCache.tickets.filter((t) => t.orderId === orderId);
  },

  async listTicketsForUser(userId: string, email: string): Promise<TicketDoc[]> {
    const normalized = email.trim().toLowerCase();
    if (usingMongo) {
      const docs = await TicketModel.find({
        $or: [{ ownerId: userId }, { ownerEmail: normalized }],
      })
        .sort({ createdAt: -1 })
        .lean();
      return docs
        .map((d) => stripMongoId<TicketDoc>(d as Record<string, unknown>))
        .filter((d): d is TicketDoc => d !== null);
    }
    return fileCache.tickets
      .filter((t) => t.ownerId === userId || t.ownerEmail.toLowerCase() === normalized)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async listGiftedByUser(userId: string): Promise<TicketDoc[]> {
    if (usingMongo) {
      const docs = await TicketModel.find({ buyerId: userId, isGift: true })
        .sort({ createdAt: -1 })
        .lean();
      return docs
        .map((d) => stripMongoId<TicketDoc>(d as Record<string, unknown>))
        .filter((d): d is TicketDoc => d !== null);
    }
    return fileCache.tickets
      .filter((t) => t.buyerId === userId && t.isGift)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async listTicketsByEvent(eventId: string): Promise<TicketDoc[]> {
    if (usingMongo) {
      const docs = await TicketModel.find({ eventId }).sort({ createdAt: -1 }).lean();
      return docs
        .map((d) => stripMongoId<TicketDoc>(d as Record<string, unknown>))
        .filter((d): d is TicketDoc => d !== null);
    }
    return fileCache.tickets
      .filter((t) => t.eventId === eventId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async updateTicket(id: string, patch: Partial<TicketDoc>): Promise<TicketDoc | null> {
    if (usingMongo) {
      const doc = await TicketModel.findByIdAndUpdate(
        id,
        { $set: patch },
        { returnDocument: 'after' },
      ).lean();
      return stripMongoId<TicketDoc>(doc as Record<string, unknown> | null);
    }
    const idx = fileCache.tickets.findIndex((t) => t.id === id);
    if (idx === -1) return null;
    fileCache.tickets[idx] = { ...fileCache.tickets[idx], ...patch, id };
    flushFileStore();
    return fileCache.tickets[idx];
  },

  async claimGiftedTicketsForUser(userId: string, email: string): Promise<void> {
    const normalized = email.trim().toLowerCase();
    if (usingMongo) {
      await TicketModel.updateMany(
        { ownerEmail: normalized, $or: [{ ownerId: { $exists: false } }, { ownerId: '' }, { ownerId: null }] },
        { $set: { ownerId: userId } },
      );
      return;
    }
    let changed = false;
    for (const t of fileCache.tickets) {
      if (t.ownerEmail.toLowerCase() === normalized && !t.ownerId) {
        t.ownerId = userId;
        changed = true;
      }
    }
    if (changed) flushFileStore();
  },

  // ---------------- CHAT MESSAGES ----------------
  async listChatMessages(eventId: string, limit = 150): Promise<ChatMessageDoc[]> {
    if (usingMongo) {
      const docs = await ChatMessageModel.find({ eventId })
        .sort({ createdAt: -1 })
        .limit(limit)
        .lean();
      return docs
        .reverse()
        .map((d) => stripMongoId<ChatMessageDoc>(d as Record<string, unknown>))
        .filter((d): d is ChatMessageDoc => d !== null);
    }
    const list = fileCache.chatMessages
      .filter((m) => m.eventId === eventId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    return list.slice(-limit);
  },

  async createChatMessage(msg: ChatMessageDoc): Promise<ChatMessageDoc> {
    if (usingMongo) {
      await ChatMessageModel.create({ _id: msg.id, ...msg });
      return msg;
    }
    fileCache.chatMessages.push(msg);
    flushFileStore();
    return msg;
  },
};
