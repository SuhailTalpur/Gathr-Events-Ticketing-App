export interface UserDoc {
  id: string;
  name: string;
  email: string;
  passwordHash?: string;
  avatarUrl?: string;
  googleId?: string;
  provider: 'local' | 'google';
  createdAt: string;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  provider: 'local' | 'google';
  createdAt: string;
}

export interface EventMediaItem {
  id: string;
  url: string;
  type: 'image' | 'video';
  caption?: string;
}

export interface EventSession {
  id: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime?: string; // HH:mm
  label?: string;
}

export interface TicketCustomization {
  backgroundImageUrl?: string;
  primaryColor: string;
  accentColor: string;
  textColor: string;
  qrForeground: string;
  qrBackground: string;
  layoutStyle: 'editorial' | 'minimal' | 'gradient' | 'classic';
  showSeatOrTier: boolean;
  tierLabel: string;
  customFooterNote?: string;
}

export interface CouponDoc {
  code: string;
  discountType: 'percent' | 'fixed';
  discountValue: number; // percent 1-100 or fixed cents/dollars (dollars in API)
  maxUses?: number;
  usedCount: number;
  active: boolean;
  expiresAt?: string;
}

export interface EventDoc {
  id: string;
  creatorId: string;
  adminEmails: string[];
  adminIds: string[];
  title: string;
  description: string;
  category: string;
  country: string;
  city: string;
  venueName: string;
  venueAddress: string;
  latitude?: number;
  longitude?: number;
  sessions: EventSession[];
  coverImageUrl: string;
  media: EventMediaItem[];
  hostCompanyName: string;
  hostLogoUrl?: string;
  isFree: boolean;
  price: number; // USD (0 if free)
  currency: string;
  totalCapacity: number | null; // null = unlimited
  soldCount: number;
  showAvailability: boolean;
  isSponsored: boolean;
  isTrending: boolean;
  viewsCount: number;
  coupons: CouponDoc[];
  ticketStyle: TicketCustomization;
  createdAt: string;
  updatedAt: string;
}

export type OrderStatus = 'pending' | 'paid' | 'failed' | 'canceled' | 'free';

export interface OrderDoc {
  id: string;
  eventId: string;
  buyerId: string;
  buyerName: string;
  buyerEmail: string;
  quantity: number;
  isGift: boolean;
  recipientEmail?: string;
  recipientName?: string;
  giftMessage?: string;
  sessionId?: string;
  couponCode?: string;
  unitPrice: number;
  discountAmount: number;
  totalAmount: number;
  currency: string;
  status: OrderStatus;
  stripeSessionId?: string;
  stripePaymentIntentId?: string;
  emailSent?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type TicketStatus = 'valid' | 'entered' | 'cancelled';

export interface TicketDoc {
  id: string;
  code: string;
  orderId: string;
  eventId: string;
  ownerId?: string; // resolved if owner user exists
  ownerEmail: string;
  ownerName: string;
  buyerId: string;
  buyerName: string;
  buyerEmail: string;
  isGift: boolean;
  giftedByName?: string;
  giftedByEmail?: string;
  giftMessage?: string;
  sessionLabel?: string;
  sessionDate?: string;
  sessionTime?: string;
  status: TicketStatus;
  enteredAt?: string;
  enteredByAdminId?: string;
  enteredByAdminName?: string;
  createdAt: string;
}

export interface ChatMessageDoc {
  id: string;
  eventId: string;
  senderId: string;
  senderName: string;
  senderAvatarUrl?: string;
  isAdmin: boolean;
  text: string;
  createdAt: string;
}

export function toPublicUser(user: UserDoc): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    avatarUrl: user.avatarUrl,
    provider: user.provider,
    createdAt: user.createdAt,
  };
}
