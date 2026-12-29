import crypto from 'node:crypto';
import { getAppUrl } from './auth.ts';
import { db } from './db/store.ts';
import { sendGiftTicketEmail } from './email.ts';
import type { EventDoc, OrderDoc, TicketDoc } from './types.ts';

function generateTicketCode(eventId: string): string {
  const prefix = eventId.replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase() || 'GTHR';
  const rand = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `GTH-${prefix}-${rand}`;
}

export function calculateDiscount(
  event: EventDoc,
  unitPrice: number,
  quantity: number,
  couponCode?: string,
): { valid: boolean; code?: string; discountAmount: number; subtotal: number; total: number; message?: string } {
  const subtotal = Number((unitPrice * quantity).toFixed(2));
  if (!couponCode || !couponCode.trim()) {
    return { valid: true, discountAmount: 0, subtotal, total: subtotal };
  }
  const normalized = couponCode.trim().toUpperCase();
  const coupon = event.coupons.find((c) => c.code.toUpperCase() === normalized);
  if (!coupon || !coupon.active) {
    return {
      valid: false,
      discountAmount: 0,
      subtotal,
      total: subtotal,
      message: 'Coupon code is invalid or inactive.',
    };
  }
  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) {
    return {
      valid: false,
      discountAmount: 0,
      subtotal,
      total: subtotal,
      message: 'This coupon code has expired.',
    };
  }
  if (coupon.maxUses !== undefined && coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses) {
    return {
      valid: false,
      discountAmount: 0,
      subtotal,
      total: subtotal,
      message: 'This coupon code has reached its usage limit.',
    };
  }

  let rawDiscount = 0;
  if (coupon.discountType === 'percent') {
    rawDiscount = subtotal * (Math.min(100, Math.max(0, coupon.discountValue)) / 100);
  } else {
    rawDiscount = Math.max(0, coupon.discountValue);
  }

  const discountAmount = Number(Math.min(subtotal, rawDiscount).toFixed(2));
  const total = Number(Math.max(0, subtotal - discountAmount).toFixed(2));
  return {
    valid: true,
    code: coupon.code,
    discountAmount,
    subtotal,
    total,
  };
}

export async function fulfillOrder(order: OrderDoc): Promise<{ order: OrderDoc; tickets: TicketDoc[] }> {
  // Idempotency guard: if tickets were already issued for this order, return them
  const existingTickets = await db.findTicketsByOrder(order.id);
  if (existingTickets.length > 0) {
    return { order, tickets: existingTickets };
  }

  const event = await db.findEventById(order.eventId);
  if (!event) {
    throw new Error('Event associated with order was not found');
  }

  const selectedSession =
    event.sessions.find((s) => s.id === order.sessionId) || event.sessions[0];

  const ownerEmail = (order.isGift && order.recipientEmail ? order.recipientEmail : order.buyerEmail)
    .trim()
    .toLowerCase();
  const ownerName =
    order.isGift && order.recipientName ? order.recipientName.trim() : order.buyerName;

  const existingOwner = await db.findUserByEmail(ownerEmail);
  const now = new Date().toISOString();

  const newTickets: TicketDoc[] = [];
  for (let i = 0; i < order.quantity; i += 1) {
    newTickets.push({
      id: `tkt_${crypto.randomBytes(8).toString('hex')}`,
      code: generateTicketCode(event.id),
      orderId: order.id,
      eventId: event.id,
      ownerId: existingOwner?.id,
      ownerEmail,
      ownerName,
      buyerId: order.buyerId,
      buyerName: order.buyerName,
      buyerEmail: order.buyerEmail,
      isGift: order.isGift,
      giftedByName: order.isGift ? order.buyerName : undefined,
      giftedByEmail: order.isGift ? order.buyerEmail : undefined,
      giftMessage: order.isGift ? order.giftMessage : undefined,
      sessionLabel: selectedSession?.label,
      sessionDate: selectedSession?.date,
      sessionTime: selectedSession?.startTime,
      status: 'valid',
      createdAt: now,
    });
  }

  await db.createTickets(newTickets);

  // Update sold count and coupon usage count
  const updatedCoupons = event.coupons.map((c) =>
    order.couponCode && c.code.toUpperCase() === order.couponCode.toUpperCase()
      ? { ...c, usedCount: c.usedCount + 1 }
      : c,
  );
  await db.updateEvent(event.id, {
    soldCount: event.soldCount + order.quantity,
    coupons: updatedCoupons,
  });

  // Send email for gifted ticket(s)
  let emailSent = false;
  if (order.isGift && order.recipientEmail) {
    const firstTicket = newTickets[0];
    const result = await sendGiftTicketEmail({
      toEmail: order.recipientEmail,
      recipientName: order.recipientName || 'Guest',
      senderName: order.buyerName,
      senderEmail: order.buyerEmail,
      eventTitle: event.title,
      eventDateLabel: selectedSession
        ? `${selectedSession.date} at ${selectedSession.startTime}`
        : 'See ticket details',
      venueName: event.venueName,
      city: event.city,
      country: event.country,
      ticketCode: firstTicket.code,
      giftMessage: order.giftMessage,
      appUrl: getAppUrl(),
    });
    emailSent = result.sent;
  }

  const nextStatus = order.totalAmount <= 0 ? 'free' : 'paid';
  const updatedOrder =
    (await db.updateOrder(order.id, { status: nextStatus, emailSent })) || {
      ...order,
      status: nextStatus,
      emailSent,
    };

  return { order: updatedOrder, tickets: newTickets };
}
