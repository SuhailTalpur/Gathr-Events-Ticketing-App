import mongoose, { Schema } from 'mongoose';

const UserSchema = new Schema(
  {
    _id: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String },
    avatarUrl: { type: String },
    googleId: { type: String, sparse: true },
    provider: { type: String, enum: ['local', 'google'], default: 'local' },
    createdAt: { type: String, required: true },
  },
  { versionKey: false },
);

const EventMediaSchema = new Schema(
  {
    id: { type: String, required: true },
    url: { type: String, required: true },
    type: { type: String, enum: ['image', 'video'], required: true },
    caption: { type: String },
  },
  { _id: false },
);

const EventSessionSchema = new Schema(
  {
    id: { type: String, required: true },
    date: { type: String, required: true },
    startTime: { type: String, required: true },
    endTime: { type: String },
    label: { type: String },
  },
  { _id: false },
);

const CouponSchema = new Schema(
  {
    code: { type: String, required: true, uppercase: true, trim: true },
    discountType: { type: String, enum: ['percent', 'fixed'], required: true },
    discountValue: { type: Number, required: true, min: 0 },
    maxUses: { type: Number },
    usedCount: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
    expiresAt: { type: String },
  },
  { _id: false },
);

const TicketCustomizationSchema = new Schema(
  {
    backgroundImageUrl: { type: String },
    primaryColor: { type: String, default: '#0A0A0B' },
    accentColor: { type: String, default: '#ED4400' },
    textColor: { type: String, default: '#FFFFFF' },
    qrForeground: { type: String, default: '#0A0A0B' },
    qrBackground: { type: String, default: '#FFFFFF' },
    layoutStyle: {
      type: String,
      enum: ['editorial', 'minimal', 'gradient', 'classic'],
      default: 'editorial',
    },
    showSeatOrTier: { type: Boolean, default: true },
    tierLabel: { type: String, default: 'General Admission' },
    customFooterNote: { type: String },
  },
  { _id: false },
);

const EventSchema = new Schema(
  {
    _id: { type: String, required: true },
    creatorId: { type: String, required: true, index: true },
    adminEmails: [{ type: String, lowercase: true, trim: true }],
    adminIds: [{ type: String, index: true }],
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    category: { type: String, required: true, index: true },
    country: { type: String, required: true, index: true },
    city: { type: String, required: true, index: true },
    venueName: { type: String, required: true },
    venueAddress: { type: String, required: true },
    latitude: { type: Number },
    longitude: { type: Number },
    sessions: [EventSessionSchema],
    coverImageUrl: { type: String, required: true },
    media: [EventMediaSchema],
    hostCompanyName: { type: String, required: true },
    hostLogoUrl: { type: String },
    isFree: { type: Boolean, default: false },
    price: { type: Number, default: 0, min: 0 },
    currency: { type: String, default: 'USD' },
    totalCapacity: { type: Number, default: null },
    soldCount: { type: Number, default: 0, min: 0 },
    showAvailability: { type: Boolean, default: true },
    isSponsored: { type: Boolean, default: false, index: true },
    isTrending: { type: Boolean, default: false, index: true },
    viewsCount: { type: Number, default: 0 },
    coupons: [CouponSchema],
    ticketStyle: { type: TicketCustomizationSchema, required: true },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
  },
  { versionKey: false },
);

EventSchema.index({ title: 'text', description: 'text', city: 'text', country: 'text', venueName: 'text' });

const OrderSchema = new Schema(
  {
    _id: { type: String, required: true },
    eventId: { type: String, required: true, index: true },
    buyerId: { type: String, required: true, index: true },
    buyerName: { type: String, required: true },
    buyerEmail: { type: String, required: true, lowercase: true },
    quantity: { type: Number, required: true, min: 1 },
    isGift: { type: Boolean, default: false },
    recipientEmail: { type: String, lowercase: true },
    recipientName: { type: String },
    giftMessage: { type: String },
    sessionId: { type: String },
    couponCode: { type: String },
    unitPrice: { type: Number, required: true },
    discountAmount: { type: Number, default: 0 },
    totalAmount: { type: Number, required: true },
    currency: { type: String, default: 'USD' },
    status: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'canceled', 'free'],
      default: 'pending',
      index: true,
    },
    stripeSessionId: { type: String, sparse: true, index: true },
    stripePaymentIntentId: { type: String },
    emailSent: { type: Boolean, default: false },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
  },
  { versionKey: false },
);

const TicketSchema = new Schema(
  {
    _id: { type: String, required: true },
    code: { type: String, required: true, unique: true, index: true },
    orderId: { type: String, required: true, index: true },
    eventId: { type: String, required: true, index: true },
    ownerId: { type: String, index: true },
    ownerEmail: { type: String, required: true, lowercase: true, index: true },
    ownerName: { type: String, required: true },
    buyerId: { type: String, required: true },
    buyerName: { type: String, required: true },
    buyerEmail: { type: String, required: true, lowercase: true },
    isGift: { type: Boolean, default: false },
    giftedByName: { type: String },
    giftedByEmail: { type: String },
    giftMessage: { type: String },
    sessionLabel: { type: String },
    sessionDate: { type: String },
    sessionTime: { type: String },
    status: { type: String, enum: ['valid', 'entered', 'cancelled'], default: 'valid', index: true },
    enteredAt: { type: String },
    enteredByAdminId: { type: String },
    enteredByAdminName: { type: String },
    createdAt: { type: String, required: true },
  },
  { versionKey: false },
);

const ChatMessageSchema = new Schema(
  {
    _id: { type: String, required: true },
    eventId: { type: String, required: true, index: true },
    senderId: { type: String, required: true },
    senderName: { type: String, required: true },
    senderAvatarUrl: { type: String },
    isAdmin: { type: Boolean, default: false },
    text: { type: String, required: true },
    createdAt: { type: String, required: true },
  },
  { versionKey: false },
);

ChatMessageSchema.index({ eventId: 1, createdAt: 1 });

export const UserModel = mongoose.models['User'] || mongoose.model('User', UserSchema);
export const EventModel = mongoose.models['Event'] || mongoose.model('Event', EventSchema);
export const OrderModel = mongoose.models['Order'] || mongoose.model('Order', OrderSchema);
export const TicketModel = mongoose.models['Ticket'] || mongoose.model('Ticket', TicketSchema);
export const ChatMessageModel =
  mongoose.models['ChatMessage'] || mongoose.model('ChatMessage', ChatMessageSchema);
