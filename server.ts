import 'dotenv/config';
import crypto from 'node:crypto';
import http from 'node:http';
import path from 'node:path';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import Stripe from 'stripe';
import { createServer as createViteServer } from 'vite';
import { z } from 'zod';
import {
  BASE_COOKIE_OPTIONS,
  SESSION_COOKIE_NAME,
  STATE_COOKIE_NAME,
  STATE_COOKIE_OPTIONS,
  consumeOAuthState,
  createOAuthState,
  getAppUrl,
  getRedirectUri,
  hashPassword,
  isAllowedRequestOrigin,
  isEventAdmin,
  optionalAuth,
  renderOAuthCallbackHtml,
  requireAuth,
  signAuthToken,
  verifyPassword,
  type AuthedRequest,
} from './server/auth.ts';
import { db, initDatabase, isMongoConnected } from './server/db/store.ts';
import { calculateDiscount, fulfillOrder } from './server/orderService.ts';
import { broadcastTicketScanned, canUserAccessEventChat, initSocketIO } from './server/socket.ts';
import { toPublicUser, type EventDoc, type OrderDoc } from './server/types.ts';
import { UPLOADS_DIR, isCloudinaryConfigured, storeUploadedFile, uploadMiddleware } from './server/uploads.ts';

const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GOOGLE_USERINFO_URL = 'https://www.googleapis.com/oauth2/v3/userinfo';

const stripeSecret = process.env['STRIPE_SECRET_KEY']?.trim();
const stripe = stripeSecret ? new Stripe(stripeSecret) : null;

const app = express();
app.set('trust proxy', 1);

app.use(
  cors({
    origin: true,
    credentials: true,
  }),
);
app.use(cookieParser());

// Stripe webhook MUST receive raw body BEFORE express.json()
app.post(
  '/api/stripe/webhook',
  express.raw({ type: 'application/json' }),
  async (req: Request, res: Response) => {
    const webhookSecret = process.env['STRIPE_WEBHOOK_SECRET']?.trim();
    if (!stripe || !webhookSecret) {
      res.status(400).send('Stripe webhook not configured');
      return;
    }
    const sig = req.headers['stripe-signature'];
    if (typeof sig !== 'string') {
      res.status(400).send('Missing Stripe signature header');
      return;
    }
    try {
      const event = stripe.webhooks.constructEvent(req.body as Buffer, sig, webhookSecret);
      if (event.type === 'checkout.session.completed') {
        const session = event.data.object as Stripe.Checkout.Session;
        const order = await db.findOrderByStripeSession(session.id);
        if (order && order.status === 'pending') {
          await db.updateOrder(order.id, {
            stripePaymentIntentId:
              typeof session.payment_intent === 'string' ? session.payment_intent : undefined,
          });
          await fulfillOrder(order);
        }
      } else if (
        event.type === 'checkout.session.expired' ||
        event.type === 'payment_intent.payment_failed'
      ) {
        const obj = event.data.object as { id?: string; metadata?: Record<string, string> };
        const orderId = obj.metadata?.['orderId'];
        if (orderId) {
          await db.updateOrder(orderId, { status: 'failed' });
        } else if (obj.id) {
          const order = await db.findOrderByStripeSession(obj.id);
          if (order) await db.updateOrder(order.id, { status: 'canceled' });
        }
      }
      res.json({ received: true });
    } catch (err) {
      console.error('[Gathr Stripe Webhook Error]', err);
      res.status(400).send('Webhook verification failed');
    }
  },
);

app.use(express.json({ limit: '4mb' }));

// Static confined uploads directory (local fallback when Cloudinary env vars are not set)
app.use('/uploads', express.static(UPLOADS_DIR, { fallthrough: true }));

// Helper to sanitize URLs
function isSafeUrl(url: string): boolean {
  if (!url) return false;
  if (url.startsWith('/uploads/') || url.startsWith('/assets/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function publicEventShape(event: EventDoc, includePrivate: boolean): Partial<EventDoc> & {
  availableTickets: number | null;
} {
  const availableTickets =
    event.totalCapacity === null ? null : Math.max(0, event.totalCapacity - event.soldCount);
  const base: Partial<EventDoc> & { availableTickets: number | null } = {
    id: event.id,
    creatorId: event.creatorId,
    title: event.title,
    description: event.description,
    category: event.category,
    country: event.country,
    city: event.city,
    venueName: event.venueName,
    venueAddress: event.venueAddress,
    latitude: event.latitude,
    longitude: event.longitude,
    sessions: event.sessions,
    coverImageUrl: event.coverImageUrl,
    media: event.media,
    hostCompanyName: event.hostCompanyName,
    hostLogoUrl: event.hostLogoUrl,
    isFree: event.isFree,
    price: event.price,
    currency: event.currency,
    showAvailability: event.showAvailability,
    isSponsored: event.isSponsored,
    isTrending: event.isTrending,
    viewsCount: event.viewsCount,
    ticketStyle: event.ticketStyle,
    createdAt: event.createdAt,
    updatedAt: event.updatedAt,
    availableTickets: event.showAvailability || includePrivate ? availableTickets : null,
  };
  if (includePrivate) {
    base.totalCapacity = event.totalCapacity;
    base.soldCount = event.soldCount;
    base.adminEmails = event.adminEmails;
    base.adminIds = event.adminIds;
    base.coupons = event.coupons;
  }
  return base;
}

// =====================================================================
// CONFIGURATION STATUS (no secrets exposed)
// =====================================================================
app.get('/api/config', (_req, res) => {
  res.json({
    stripeEnabled: Boolean(stripe),
    googleOAuthEnabled: Boolean(
      process.env['GOOGLE_CLIENT_ID']?.trim() && process.env['GOOGLE_CLIENT_SECRET']?.trim(),
    ),
    cloudinaryEnabled: isCloudinaryConfigured(),
    mongoEnabled: isMongoConnected(),
    smtpEnabled: Boolean(
      process.env['SMTP_HOST']?.trim() &&
        process.env['SMTP_USER']?.trim() &&
        process.env['SMTP_PASS']?.trim(),
    ),
  });
});

// =====================================================================
// AUTHENTICATION (JWT + Google OAuth 2.0)
// =====================================================================
const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(160),
  password: z.string().min(8).max(128),
});

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

app.post('/api/auth/register', async (req: Request, res: Response) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid registration data' });
    return;
  }
  const email = parsed.data.email.toLowerCase();
  const existing = await db.findUserByEmail(email);
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }
  const passwordHash = await hashPassword(parsed.data.password);
  const user = await db.createUser({
    id: `usr_${crypto.randomBytes(8).toString('hex')}`,
    name: parsed.data.name,
    email,
    passwordHash,
    provider: 'local',
    createdAt: new Date().toISOString(),
  });
  await db.claimGiftedTicketsForUser(user.id, user.email);

  const token = signAuthToken(user);
  res.cookie(SESSION_COOKIE_NAME, token, {
    ...BASE_COOKIE_OPTIONS,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
  res.status(201).json({ token, user: toPublicUser(user) });
});

app.post('/api/auth/login', async (req: Request, res: Response) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide a valid email and password.' });
    return;
  }
  const email = parsed.data.email.toLowerCase();
  const user = await db.findUserByEmail(email);
  if (!user || !user.passwordHash) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }
  const valid = await verifyPassword(parsed.data.password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }
  await db.claimGiftedTicketsForUser(user.id, user.email);

  const token = signAuthToken(user);
  res.cookie(SESSION_COOKIE_NAME, token, {
    ...BASE_COOKIE_OPTIONS,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
  res.json({ token, user: toPublicUser(user) });
});

app.get('/api/auth/me', optionalAuth, async (req: AuthedRequest, res: Response) => {
  if (!req.user) {
    res.json({ user: null, token: null });
    return;
  }
  const token = signAuthToken(req.user);
  res.json({ user: toPublicUser(req.user), token });
});

app.post('/api/auth/logout', (req: Request, res: Response) => {
  if (req.cookies?.[SESSION_COOKIE_NAME] && !isAllowedRequestOrigin(req)) {
    res.status(403).json({ error: 'Forbidden origin' });
    return;
  }
  res.clearCookie(SESSION_COOKIE_NAME, BASE_COOKIE_OPTIONS);
  res.json({ ok: true });
});

// Google OAuth Popup URL
app.get('/api/auth/google/url', (_req, res) => {
  const clientId = process.env['GOOGLE_CLIENT_ID']?.trim();
  if (!clientId) {
    res.status(503).json({
      error: 'Google Sign-In is not configured yet. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in Settings > Secrets.',
    });
    return;
  }
  const { state, nonce } = createOAuthState();
  res.cookie(STATE_COOKIE_NAME, nonce, {
    ...STATE_COOKIE_OPTIONS,
    maxAge: 10 * 60 * 1000,
  });
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: getRedirectUri('/auth/callback'),
    response_type: 'code',
    scope: 'openid email profile',
    state,
    access_type: 'online',
    prompt: 'select_account',
  });
  res.json({ url: `${GOOGLE_AUTH_URL}?${params.toString()}` });
});

// Google OAuth Callback (with & without trailing slash)
app.get(['/auth/callback', '/auth/callback/'], async (req: Request, res: Response) => {
  const error = typeof req.query['error'] === 'string' ? req.query['error'] : undefined;
  const code = typeof req.query['code'] === 'string' ? req.query['code'] : undefined;
  const state = typeof req.query['state'] === 'string' ? req.query['state'] : undefined;
  const stateNonce = req.cookies?.[STATE_COOKIE_NAME] as string | undefined;

  res.clearCookie(STATE_COOKIE_NAME, STATE_COOKIE_OPTIONS);

  if (error || !code || !consumeOAuthState(state, stateNonce)) {
    res.status(400).type('html').send(renderOAuthCallbackHtml(false, error || 'Invalid OAuth state'));
    return;
  }

  try {
    const tokenResp = await fetch(GOOGLE_TOKEN_URL, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        client_id: process.env['GOOGLE_CLIENT_ID'] || '',
        client_secret: process.env['GOOGLE_CLIENT_SECRET'] || '',
        code,
        redirect_uri: getRedirectUri('/auth/callback'),
      }),
    });
    const tokenData = (await tokenResp.json()) as { access_token?: string; error?: string };
    if (!tokenResp.ok || !tokenData.access_token) {
      throw new Error(tokenData.error || 'Google token exchange failed');
    }

    const profileResp = await fetch(GOOGLE_USERINFO_URL, {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const profile = (await profileResp.json()) as {
      sub?: string;
      email?: string;
      name?: string;
      picture?: string;
    };
    if (!profileResp.ok || !profile.email) {
      throw new Error('Could not retrieve Google profile email');
    }

    const email = profile.email.toLowerCase();
    let user = await db.findUserByEmail(email);
    if (!user) {
      user = await db.createUser({
        id: `usr_${crypto.randomBytes(8).toString('hex')}`,
        name: profile.name || email.split('@')[0] || 'Gathr User',
        email,
        avatarUrl: profile.picture,
        googleId: profile.sub,
        provider: 'google',
        createdAt: new Date().toISOString(),
      });
    } else if (!user.googleId || (!user.avatarUrl && profile.picture)) {
      user =
        (await db.updateUser(user.id, {
          googleId: profile.sub,
          avatarUrl: user.avatarUrl || profile.picture,
        })) || user;
    }

    await db.claimGiftedTicketsForUser(user.id, user.email);

    const jwtToken = signAuthToken(user);
    res.cookie(SESSION_COOKIE_NAME, jwtToken, {
      ...BASE_COOKIE_OPTIONS,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    res.type('html').send(renderOAuthCallbackHtml(true));
  } catch (err) {
    console.error('[Gathr OAuth Callback Error]', err);
    res.status(500).type('html').send(renderOAuthCallbackHtml(false, 'Google authentication failed'));
  }
});

// =====================================================================
// FILE UPLOADS (Cloudinary with confined local fallback)
// =====================================================================
app.post(
  '/api/uploads',
  requireAuth,
  (req: Request, res: Response, next: NextFunction) => {
    uploadMiddleware.single('file')(req, res, (err: unknown) => {
      if (err) {
        const message = err instanceof Error ? err.message : 'Upload failed';
        res.status(400).json({ error: message });
        return;
      }
      next();
    });
  },
  async (req: AuthedRequest, res: Response) => {
    if (!req.file) {
      res.status(400).json({ error: 'No file attached' });
      return;
    }
    try {
      const result = await storeUploadedFile(req.file);
      res.status(201).json(result);
    } catch (err) {
      console.error('[Gathr Upload Error]', err);
      res.status(500).json({ error: 'Failed to store uploaded media' });
    }
  },
);

// =====================================================================
// EVENTS (Discovery, Details, Create, Edit, Admins, Buyers, Delete)
// =====================================================================
const mediaItemSchema = z.object({
  id: z.string().min(1),
  url: z.string().min(1).refine(isSafeUrl, 'Invalid media URL'),
  type: z.enum(['image', 'video']),
  caption: z.string().max(200).optional(),
});

const sessionSchema = z.object({
  id: z.string().min(1),
  date: z.string().min(4),
  startTime: z.string().min(2),
  endTime: z.string().optional(),
  label: z.string().max(80).optional(),
});

const couponSchema = z.object({
  code: z.string().trim().min(2).max(32),
  discountType: z.enum(['percent', 'fixed']),
  discountValue: z.number().min(0).max(100000),
  maxUses: z.number().int().positive().optional(),
  usedCount: z.number().int().min(0).default(0),
  active: z.boolean().default(true),
  expiresAt: z.string().optional(),
});

const ticketStyleSchema = z.object({
  backgroundImageUrl: z
    .string()
    .optional()
    .refine((v) => !v || isSafeUrl(v), 'Invalid ticket background URL'),
  primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).default('#0A0A0B'),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).default('#ED4400'),
  textColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).default('#FFFFFF'),
  qrForeground: z.string().regex(/^#[0-9a-fA-F]{6}$/).default('#0A0A0B'),
  qrBackground: z.string().regex(/^#[0-9a-fA-F]{6}$/).default('#FFFFFF'),
  layoutStyle: z.enum(['editorial', 'minimal', 'gradient', 'classic']).default('editorial'),
  showSeatOrTier: z.boolean().default(true),
  tierLabel: z.string().max(40).default('General Admission'),
  customFooterNote: z.string().max(120).optional(),
});

const eventPayloadSchema = z.object({
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(10).max(5000),
  category: z.string().trim().min(2).max(50),
  country: z.string().trim().min(2).max(80),
  city: z.string().trim().min(2).max(80),
  venueName: z.string().trim().min(2).max(140),
  venueAddress: z.string().trim().min(2).max(240),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  sessions: z.array(sessionSchema).min(1).max(30),
  coverImageUrl: z.string().min(1).refine(isSafeUrl, 'Valid cover image URL is required'),
  media: z.array(mediaItemSchema).max(20).default([]),
  hostCompanyName: z.string().trim().min(2).max(100),
  hostLogoUrl: z
    .string()
    .optional()
    .refine((v) => !v || isSafeUrl(v), 'Invalid host logo URL'),
  isFree: z.boolean().default(false),
  price: z.number().min(0).max(50000).default(0),
  currency: z.string().default('USD'),
  totalCapacity: z.number().int().positive().nullable().default(null),
  showAvailability: z.boolean().default(true),
  isSponsored: z.boolean().default(false),
  coupons: z.array(couponSchema).max(20).default([]),
  ticketStyle: ticketStyleSchema,
});

app.get('/api/events', async (req: Request, res: Response) => {
  const events = await db.listEvents();
  const q = typeof req.query['q'] === 'string' ? req.query['q'].trim().toLowerCase() : '';
  const country = typeof req.query['country'] === 'string' ? req.query['country'].trim().toLowerCase() : '';
  const city = typeof req.query['city'] === 'string' ? req.query['city'].trim().toLowerCase() : '';
  const category = typeof req.query['category'] === 'string' ? req.query['category'].trim().toLowerCase() : '';
  const tab = typeof req.query['tab'] === 'string' ? req.query['tab'].trim().toLowerCase() : 'all';
  const lat = req.query['lat'] !== undefined ? Number(req.query['lat']) : NaN;
  const lng = req.query['lng'] !== undefined ? Number(req.query['lng']) : NaN;

  const countries = Array.from(new Set(events.map((e) => e.country).filter(Boolean))).sort();
  const cities = Array.from(
    new Set(
      events
        .filter((e) => !country || e.country.toLowerCase() === country)
        .map((e) => e.city)
        .filter(Boolean),
    ),
  ).sort();
  const categories = Array.from(new Set(events.map((e) => e.category).filter(Boolean))).sort();

  let filtered = events.filter((e) => {
    if (country && e.country.toLowerCase() !== country) return false;
    if (city && e.city.toLowerCase() !== city) return false;
    if (category && category !== 'all' && e.category.toLowerCase() !== category) return false;
    if (tab === 'sponsored' && !e.isSponsored) return false;
    if (q) {
      const hay = `${e.title} ${e.description} ${e.city} ${e.country} ${e.venueName} ${e.hostCompanyName} ${e.category}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (tab === 'trending') {
    filtered = filtered.sort((a, b) => {
      const scoreA = a.soldCount * 5 + a.viewsCount + (a.isTrending ? 50 : 0);
      const scoreB = b.soldCount * 5 + b.viewsCount + (b.isTrending ? 50 : 0);
      return scoreB - scoreA;
    });
  } else if (tab === 'nearme' && Number.isFinite(lat) && Number.isFinite(lng)) {
    filtered = filtered
      .map((e) => ({
        e,
        dist:
          e.latitude !== undefined && e.longitude !== undefined
            ? haversineKm(lat, lng, e.latitude, e.longitude)
            : Number.POSITIVE_INFINITY,
      }))
      .sort((a, b) => a.dist - b.dist)
      .map((x) => x.e);
  } else if (tab === 'sponsored') {
    filtered = filtered.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  res.json({
    events: filtered.map((e) => publicEventShape(e, false)),
    facets: { countries, cities, categories },
  });
});

app.get('/api/events/mine', requireAuth, async (req: AuthedRequest, res: Response) => {
  const user = req.user!;
  const all = await db.listEvents();
  const mine = all.filter((e) => isEventAdmin(e, user));
  res.json({
    events: mine.map((e) => ({
      ...publicEventShape(e, true),
      isCreator: e.creatorId === user.id,
    })),
  });
});

app.get('/api/events/:id', optionalAuth, async (req: AuthedRequest, res: Response) => {
  const event = await db.findEventById(req.params['id']);
  if (!event) {
    res.status(404).json({ error: 'Event not found' });
    return;
  }
  await db.incrementEventViews(event.id);
  const admin = req.user ? isEventAdmin(event, req.user) : false;
  res.json({
    event: publicEventShape(event, admin),
    isAdmin: admin,
    isCreator: req.user ? event.creatorId === req.user.id : false,
  });
});

app.post('/api/events', requireAuth, async (req: AuthedRequest, res: Response) => {
  const parsed = eventPayloadSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid event data' });
    return;
  }
  const user = req.user!;
  const now = new Date().toISOString();
  const event: EventDoc = {
    id: `evt_${crypto.randomBytes(6).toString('hex')}`,
    creatorId: user.id,
    adminEmails: [user.email.toLowerCase()],
    adminIds: [user.id],
    ...parsed.data,
    price: parsed.data.isFree ? 0 : Number(parsed.data.price.toFixed(2)),
    soldCount: 0,
    isTrending: false,
    viewsCount: 0,
    coupons: parsed.data.coupons.map((c) => ({
      ...c,
      code: c.code.toUpperCase(),
      usedCount: 0,
    })),
    createdAt: now,
    updatedAt: now,
  };
  await db.createEvent(event);
  res.status(201).json({ event: publicEventShape(event, true) });
});

app.put('/api/events/:id', requireAuth, async (req: AuthedRequest, res: Response) => {
  const event = await db.findEventById(req.params['id']);
  if (!event) {
    res.status(404).json({ error: 'Event not found' });
    return;
  }
  if (!isEventAdmin(event, req.user!)) {
    res.status(403).json({ error: 'Only event admins can edit this event' });
    return;
  }
  const parsed = eventPayloadSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid event data' });
    return;
  }
  const updated = await db.updateEvent(event.id, {
    ...parsed.data,
    price: parsed.data.isFree ? 0 : Number(parsed.data.price.toFixed(2)),
    coupons: parsed.data.coupons.map((c) => {
      const prev = event.coupons.find((old) => old.code.toUpperCase() === c.code.toUpperCase());
      return {
        ...c,
        code: c.code.toUpperCase(),
        usedCount: prev ? prev.usedCount : 0,
      };
    }),
  });
  res.json({ event: publicEventShape(updated!, true) });
});

app.delete('/api/events/:id', requireAuth, async (req: AuthedRequest, res: Response) => {
  const event = await db.findEventById(req.params['id']);
  if (!event) {
    res.status(404).json({ error: 'Event not found' });
    return;
  }
  if (event.creatorId !== req.user!.id) {
    res.status(403).json({ error: 'Only the event creator can delete this event' });
    return;
  }
  await db.deleteEvent(event.id);
  res.json({ ok: true });
});

// Add / remove event admins
app.post('/api/events/:id/admins', requireAuth, async (req: AuthedRequest, res: Response) => {
  const event = await db.findEventById(req.params['id']);
  if (!event) {
    res.status(404).json({ error: 'Event not found' });
    return;
  }
  if (!isEventAdmin(event, req.user!)) {
    res.status(403).json({ error: 'Admin access required' });
    return;
  }
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'Provide a valid email address' });
    return;
  }
  const adminEmails = Array.from(new Set([...event.adminEmails, email]));
  const invitedUser = await db.findUserByEmail(email);
  const adminIds = invitedUser
    ? Array.from(new Set([...event.adminIds, invitedUser.id]))
    : event.adminIds;

  const updated = await db.updateEvent(event.id, { adminEmails, adminIds });
  res.json({ adminEmails: updated?.adminEmails || adminEmails });
});

app.delete('/api/events/:id/admins', requireAuth, async (req: AuthedRequest, res: Response) => {
  const event = await db.findEventById(req.params['id']);
  if (!event) {
    res.status(404).json({ error: 'Event not found' });
    return;
  }
  if (event.creatorId !== req.user!.id) {
    res.status(403).json({ error: 'Only the event creator can remove admins' });
    return;
  }
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const creator = await db.findUserById(event.creatorId);
  if (creator && creator.email.toLowerCase() === email) {
    res.status(400).json({ error: 'Cannot remove the event creator' });
    return;
  }
  const adminEmails = event.adminEmails.filter((e) => e.toLowerCase() !== email);
  const removedUser = await db.findUserByEmail(email);
  const adminIds = removedUser ? event.adminIds.filter((id) => id !== removedUser.id) : event.adminIds;
  const updated = await db.updateEvent(event.id, { adminEmails, adminIds });
  res.json({ adminEmails: updated?.adminEmails || adminEmails });
});

// Event buyers & tickets list for organizers
app.get('/api/events/:id/buyers', requireAuth, async (req: AuthedRequest, res: Response) => {
  const event = await db.findEventById(req.params['id']);
  if (!event) {
    res.status(404).json({ error: 'Event not found' });
    return;
  }
  if (!isEventAdmin(event, req.user!)) {
    res.status(403).json({ error: 'Admin access required' });
    return;
  }
  const [orders, tickets] = await Promise.all([
    db.listOrdersByEvent(event.id),
    db.listTicketsByEvent(event.id),
  ]);
  const enteredCount = tickets.filter((t) => t.status === 'entered').length;
  const totalRevenue = orders
    .filter((o) => o.status === 'paid')
    .reduce((sum, o) => sum + o.totalAmount, 0);
  res.json({
    orders,
    tickets,
    summary: {
      totalTickets: tickets.length,
      enteredCount,
      pendingEntryCount: tickets.length - enteredCount,
      totalRevenue: Number(totalRevenue.toFixed(2)),
    },
  });
});

// Validate coupon code (public)
app.post('/api/events/:id/validate-coupon', async (req: Request, res: Response) => {
  const event = await db.findEventById(req.params['id']);
  if (!event) {
    res.status(404).json({ error: 'Event not found' });
    return;
  }
  const quantity = Math.max(1, Math.min(20, Number(req.body?.quantity || 1)));
  const code = typeof req.body?.code === 'string' ? req.body.code : '';
  const result = calculateDiscount(event, event.isFree ? 0 : event.price, quantity, code);
  res.json(result);
});

// Scan ticket entry (prevents reuse!)
app.post('/api/events/:id/scan', requireAuth, async (req: AuthedRequest, res: Response) => {
  const event = await db.findEventById(req.params['id']);
  if (!event) {
    res.status(404).json({ error: 'Event not found' });
    return;
  }
  if (!isEventAdmin(event, req.user!)) {
    res.status(403).json({ error: 'Only event admins can scan tickets' });
    return;
  }
  const rawCode = typeof req.body?.code === 'string' ? req.body.code.trim() : '';
  if (!rawCode) {
    res.status(400).json({ error: 'Ticket code is required' });
    return;
  }

  // Extract ticket code if QR encodes JSON payload
  let code = rawCode;
  if (rawCode.startsWith('{')) {
    try {
      const parsed = JSON.parse(rawCode) as { code?: string };
      if (typeof parsed.code === 'string') code = parsed.code.trim();
    } catch {
      // keep rawCode
    }
  }

  const ticket = await db.findTicketByCode(code);
  if (!ticket || ticket.eventId !== event.id) {
    res.status(404).json({
      result: 'invalid',
      error: 'No ticket matching this code exists for this event.',
    });
    return;
  }
  if (ticket.status === 'cancelled') {
    res.status(409).json({
      result: 'cancelled',
      error: 'This ticket has been cancelled.',
      ticket,
    });
    return;
  }
  if (ticket.status === 'entered') {
    res.status(409).json({
      result: 'already_entered',
      error: `Already entered at ${ticket.enteredAt ? new Date(ticket.enteredAt).toLocaleString() : 'earlier'}. Reuse blocked.`,
      ticket,
    });
    return;
  }

  const enteredAt = new Date().toISOString();
  const updated = await db.updateTicket(ticket.id, {
    status: 'entered',
    enteredAt,
    enteredByAdminId: req.user!.id,
    enteredByAdminName: req.user!.name,
  });

  broadcastTicketScanned(event.id, {
    ticketId: ticket.id,
    code: ticket.code,
    ownerName: ticket.ownerName,
    ownerEmail: ticket.ownerEmail,
    enteredAt,
    enteredByAdminName: req.user!.name,
  });

  res.json({
    result: 'admitted',
    ticket: updated,
  });
});

// =====================================================================
// ORDERS & STRIPE CHECKOUT
// =====================================================================
const checkoutSchema = z.object({
  eventId: z.string().min(1),
  quantity: z.number().int().min(1).max(20),
  sessionId: z.string().optional(),
  couponCode: z.string().optional(),
  isGift: z.boolean().default(false),
  recipientEmail: z.string().email().optional().or(z.literal('')),
  recipientName: z.string().max(100).optional(),
  giftMessage: z.string().max(400).optional(),
});

app.post('/api/orders/checkout', requireAuth, async (req: AuthedRequest, res: Response) => {
  const parsed = checkoutSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid checkout data' });
    return;
  }
  const { eventId, quantity, sessionId, couponCode, isGift, recipientEmail, recipientName, giftMessage } =
    parsed.data;

  if (isGift && !recipientEmail) {
    res.status(400).json({ error: 'Recipient email is required to gift a ticket.' });
    return;
  }

  const event = await db.findEventById(eventId);
  if (!event) {
    res.status(404).json({ error: 'Event not found' });
    return;
  }
  if (event.totalCapacity !== null && event.soldCount + quantity > event.totalCapacity) {
    res.status(409).json({
      error: `Only ${Math.max(0, event.totalCapacity - event.soldCount)} ticket(s) remain available.`,
    });
    return;
  }

  const unitPrice = event.isFree ? 0 : event.price;
  const pricing = calculateDiscount(event, unitPrice, quantity, couponCode);
  if (!pricing.valid) {
    res.status(400).json({ error: pricing.message || 'Invalid coupon code' });
    return;
  }

  const user = req.user!;
  const now = new Date().toISOString();
  const order: OrderDoc = {
    id: `ord_${crypto.randomBytes(8).toString('hex')}`,
    eventId: event.id,
    buyerId: user.id,
    buyerName: user.name,
    buyerEmail: user.email,
    quantity,
    isGift,
    recipientEmail: isGift && recipientEmail ? recipientEmail.toLowerCase() : undefined,
    recipientName: isGift ? recipientName || recipientEmail?.split('@')[0] : undefined,
    giftMessage: isGift ? giftMessage : undefined,
    sessionId,
    couponCode: pricing.code,
    unitPrice,
    discountAmount: pricing.discountAmount,
    totalAmount: pricing.total,
    currency: event.currency || 'USD',
    status: pricing.total <= 0 ? 'free' : 'pending',
    createdAt: now,
    updatedAt: now,
  };

  await db.createOrder(order);

  // Free entry or 100% coupon completes immediately without Stripe charge
  if (pricing.total <= 0) {
    const fulfilled = await fulfillOrder(order);
    res.status(201).json({
      mode: 'free',
      order: fulfilled.order,
      tickets: fulfilled.tickets,
    });
    return;
  }

  // Paid order requires Stripe
  if (!stripe) {
    await db.updateOrder(order.id, { status: 'failed' });
    res.status(503).json({
      error:
        'Stripe Checkout is not configured yet. Add STRIPE_SECRET_KEY in Settings > Secrets to accept paid tickets.',
      orderId: order.id,
    });
    return;
  }

  try {
    const appUrl = getAppUrl();
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      customer_email: user.email,
      line_items: [
        {
          price_data: {
            currency: (event.currency || 'USD').toLowerCase(),
            product_data: {
              name: `${event.title}${isGift ? ' (Gift Ticket)' : ''}`,
              description: `${event.venueName} · ${event.city}, ${event.country}`,
            },
            unit_amount: Math.round((pricing.total / quantity) * 100),
          },
          quantity,
        },
      ],
      metadata: {
        orderId: order.id,
        eventId: event.id,
        isGift: String(isGift),
      },
      success_url: `${appUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}&order_id=${order.id}`,
      cancel_url: `${appUrl}/checkout/cancel?order_id=${order.id}`,
    });

    await db.updateOrder(order.id, { stripeSessionId: session.id });
    res.status(201).json({
      mode: 'stripe',
      orderId: order.id,
      checkoutUrl: session.url,
      stripeSessionId: session.id,
    });
  } catch (err) {
    console.error('[Gathr Stripe Error]', err);
    await db.updateOrder(order.id, { status: 'failed' });
    res.status(500).json({ error: 'Failed to create Stripe Checkout session.' });
  }
});

app.get('/api/orders/verify', requireAuth, async (req: AuthedRequest, res: Response) => {
  const sessionId = typeof req.query['session_id'] === 'string' ? req.query['session_id'] : '';
  const orderId = typeof req.query['order_id'] === 'string' ? req.query['order_id'] : '';

  let order = sessionId
    ? await db.findOrderByStripeSession(sessionId)
    : orderId
      ? await db.findOrderById(orderId)
      : null;

  if (!order || order.buyerId !== req.user!.id) {
    res.status(404).json({ error: 'Order not found' });
    return;
  }

  if (order.status === 'pending' && order.stripeSessionId && stripe) {
    try {
      const session = await stripe.checkout.sessions.retrieve(order.stripeSessionId);
      if (session.payment_status === 'paid') {
        const fulfilled = await fulfillOrder(order);
        order = fulfilled.order;
        const event = await db.findEventById(order.eventId);
        res.json({ order, tickets: fulfilled.tickets, event: event ? publicEventShape(event, false) : null });
        return;
      }
      if (session.status === 'expired') {
        order = (await db.updateOrder(order.id, { status: 'canceled' })) || order;
      }
    } catch (err) {
      console.error('[Gathr Verify Order Error]', err);
    }
  }

  const tickets = await db.findTicketsByOrder(order.id);
  const event = await db.findEventById(order.eventId);
  res.json({ order, tickets, event: event ? publicEventShape(event, false) : null });
});

app.post('/api/orders/:id/cancel', requireAuth, async (req: AuthedRequest, res: Response) => {
  const order = await db.findOrderById(req.params['id']);
  if (!order || order.buyerId !== req.user!.id) {
    res.status(404).json({ error: 'Order not found' });
    return;
  }
  if (order.status === 'pending') {
    await db.updateOrder(order.id, { status: 'canceled' });
  }
  res.json({ ok: true });
});

// =====================================================================
// MY TICKETS & GROUP CHAT HISTORY
// =====================================================================
app.get('/api/tickets/mine', requireAuth, async (req: AuthedRequest, res: Response) => {
  const user = req.user!;
  await db.claimGiftedTicketsForUser(user.id, user.email);
  const [tickets, giftedSent] = await Promise.all([
    db.listTicketsForUser(user.id, user.email),
    db.listGiftedByUser(user.id),
  ]);

  const eventIds = Array.from(
    new Set([...tickets.map((t) => t.eventId), ...giftedSent.map((t) => t.eventId)]),
  );
  const eventEntries = await Promise.all(eventIds.map((id) => db.findEventById(id)));
  const eventMap = new Map<string, EventDoc>();
  for (const ev of eventEntries) {
    if (ev) eventMap.set(ev.id, ev);
  }

  const enrich = (t: (typeof tickets)[number]) => {
    const ev = eventMap.get(t.eventId);
    return {
      ...t,
      event: ev ? publicEventShape(ev, false) : null,
      canChat: t.status === 'entered' || (ev ? isEventAdmin(ev, user) : false),
    };
  };

  res.json({
    tickets: tickets.map(enrich),
    giftedSent: giftedSent.map(enrich),
  });
});

app.get('/api/chat/:eventId/messages', requireAuth, async (req: AuthedRequest, res: Response) => {
  const eventId = req.params['eventId'];
  const access = await canUserAccessEventChat(eventId, req.user!);
  if (!access.allowed) {
    res.status(403).json({ error: 'Check in at the venue to unlock this event group chat.' });
    return;
  }
  const messages = await db.listChatMessages(eventId, 150);
  res.json({ messages, isAdmin: access.isAdmin });
});

// =====================================================================
// BOOT SERVER + SOCKET.IO + VITE
// =====================================================================
async function startServer() {
  await initDatabase();

  const port = Number(process.env['PORT'] || 3000);
  const httpServer = http.createServer(app);
  initSocketIO(httpServer);

  if (process.env['NODE_ENV'] !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve('dist');
    app.use(express.static(distPath));
    app.get(/.*/, (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`[Gathr] Server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('[Gathr] Fatal boot error:', err);
  process.exit(1);
});
