export interface User {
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
  date: string;
  startTime: string;
  endTime?: string;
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

export interface Coupon {
  code: string;
  discountType: 'percent' | 'fixed';
  discountValue: number;
  maxUses?: number;
  usedCount: number;
  active: boolean;
  expiresAt?: string;
}

export interface EventItem {
  id: string;
  creatorId: string;
  adminEmails?: string[];
  adminIds?: string[];
  isCreator?: boolean;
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
  price: number;
  currency: string;
  totalCapacity?: number | null;
  soldCount?: number;
  availableTickets: number | null;
  showAvailability: boolean;
  isSponsored: boolean;
  isTrending: boolean;
  viewsCount: number;
  coupons?: Coupon[];
  ticketStyle: TicketCustomization;
  createdAt: string;
  updatedAt: string;
}

export interface OrderItem {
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
  status: 'pending' | 'paid' | 'failed' | 'canceled' | 'free';
  stripeSessionId?: string;
  stripePaymentIntentId?: string;
  emailSent?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TicketItem {
  id: string;
  code: string;
  orderId: string;
  eventId: string;
  ownerId?: string;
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
  status: 'valid' | 'entered' | 'cancelled';
  enteredAt?: string;
  enteredByAdminId?: string;
  enteredByAdminName?: string;
  createdAt: string;
  event?: EventItem | null;
  canChat?: boolean;
}

export interface ChatMessage {
  id: string;
  eventId: string;
  senderId: string;
  senderName: string;
  senderAvatarUrl?: string;
  isAdmin: boolean;
  text: string;
  createdAt: string;
}

export interface PresenceUser {
  id: string;
  name: string;
  avatarUrl?: string;
  isAdmin: boolean;
}

export interface AppConfig {
  stripeEnabled: boolean;
  googleOAuthEnabled: boolean;
  cloudinaryEnabled: boolean;
  mongoEnabled: boolean;
  smtpEnabled: boolean;
}

export const EVENT_CATEGORIES = [
  'Music & Concerts',
  'Tech & Conferences',
  'Art & Culture',
  'Food & Drink',
  'Sports & Fitness',
  'Networking',
  'Workshops',
  'Nightlife',
  'Film & Media',
  'Community',
] as const;

export const DEFAULT_TICKET_STYLE: TicketCustomization = {
  backgroundImageUrl: '',
  primaryColor: '#0A0A0B',
  accentColor: '#ED4400',
  textColor: '#FFFFFF',
  qrForeground: '#0A0A0B',
  qrBackground: '#FFFFFF',
  layoutStyle: 'editorial',
  showSeatOrTier: true,
  tierLabel: 'General Admission',
  customFooterNote: 'Present this QR code at the venue entrance.',
};
