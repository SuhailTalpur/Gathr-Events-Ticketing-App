import { ArrowLeft, CreditCard, Gift, Loader2, ShieldCheck, Tag } from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import type { NavRoute } from '../components/Navbar.tsx';
import { api, extractErrorMessage } from '../lib/api.ts';
import { useAuthStore, useConfigStore, useToastStore } from '../store/useAppStore.ts';
import type { EventItem } from '../types.ts';

interface CheckoutPageProps {
  eventId: string;
  initialMode: 'buy' | 'gift';
  initialCoupon?: string;
  navigate: (route: NavRoute) => void;
}

export function CheckoutPage({
  eventId,
  initialMode,
  initialCoupon,
  navigate,
}: CheckoutPageProps) {
  const { user, openAuthModal } = useAuthStore();
  const stripeEnabled = useConfigStore((s) => s.config.stripeEnabled);
  const pushToast = useToastStore((s) => s.push);

  const [event, setEvent] = useState<EventItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<'buy' | 'gift'>(initialMode);
  const [quantity, setQuantity] = useState(1);
  const [sessionId, setSessionId] = useState('');
  const [couponCode, setCouponCode] = useState(initialCoupon || '');
  const [discountAmount, setDiscountAmount] = useState(0);
  const [couponFeedback, setCouponFeedback] = useState<string | null>(null);
  const [couponValid, setCouponValid] = useState<boolean>(false);

  const [recipientEmail, setRecipientEmail] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [giftMessage, setGiftMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api
      .get<{ event: EventItem }>(`/events/${eventId}`)
      .then((res) => {
        if (!active) return;
        setEvent(res.data.event);
        if (res.data.event.sessions[0]) {
          setSessionId(res.data.event.sessions[0].id);
        }
      })
      .catch(() => {
        if (active) setError('Event could not be loaded.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [eventId]);

  // Re-validate coupon when code or quantity changes
  useEffect(() => {
    if (!event || !couponCode.trim() || event.isFree) {
      setDiscountAmount(0);
      setCouponValid(false);
      setCouponFeedback(null);
      return;
    }
    const timer = window.setTimeout(async () => {
      try {
        const res = await api.post<{
          valid: boolean;
          discountAmount: number;
          message?: string;
        }>(`/events/${event.id}/validate-coupon`, {
          code: couponCode.trim(),
          quantity,
        });
        setCouponValid(res.data.valid);
        setDiscountAmount(res.data.valid ? res.data.discountAmount : 0);
        setCouponFeedback(
          res.data.valid
            ? `Saved ${event.currency} ${res.data.discountAmount.toFixed(2)}`
            : res.data.message || 'Invalid coupon',
        );
      } catch {
        setCouponValid(false);
        setDiscountAmount(0);
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [event, couponCode, quantity]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <Loader2 className="mx-auto h-7 w-7 animate-spin text-[#ED4400]" />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <p className="text-sm text-neutral-500">{error || 'Event not found.'}</p>
        <button
          type="button"
          onClick={() => navigate({ name: 'home' })}
          className="mt-4 rounded-lg bg-[#ED4400] px-5 py-2 text-sm font-semibold text-white cursor-pointer"
        >
          Back to Discover
        </button>
      </div>
    );
  }

  const unitPrice = event.isFree ? 0 : event.price;
  const subtotal = Number((unitPrice * quantity).toFixed(2));
  const total = Number(Math.max(0, subtotal - discountAmount).toFixed(2));
  const maxQty =
    event.availableTickets !== null ? Math.min(20, Math.max(1, event.availableTickets)) : 20;

  const handleCheckout = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal('Sign in to complete your ticket order.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const res = await api.post<{
        mode: 'free' | 'stripe';
        orderId?: string;
        order?: { id: string };
        checkoutUrl?: string;
        stripeSessionId?: string;
      }>('/orders/checkout', {
        eventId: event.id,
        quantity,
        sessionId: sessionId || undefined,
        couponCode: couponValid ? couponCode.trim() : undefined,
        isGift: mode === 'gift',
        recipientEmail: mode === 'gift' ? recipientEmail.trim() : undefined,
        recipientName: mode === 'gift' ? recipientName.trim() : undefined,
        giftMessage: mode === 'gift' ? giftMessage.trim() : undefined,
      });

      if (res.data.mode === 'free' && res.data.order) {
        pushToast(
          'success',
          mode === 'gift'
            ? `Gift ticket issued for ${recipientEmail}!`
            : 'Ticket confirmed! Added to My Tickets.',
        );
        navigate({ name: 'checkout-success', orderId: res.data.order.id });
        return;
      }

      if (res.data.mode === 'stripe' && res.data.checkoutUrl) {
        // Redirect to Stripe Checkout (top-level safe fallback message included)
        window.location.assign(res.data.checkoutUrl);
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to start checkout.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 pb-24 pt-6 sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={() => navigate({ name: 'event', eventId: event.id })}
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-neutral-600 hover:text-[#0A0A0B] dark:text-neutral-400 dark:hover:text-white cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to event
      </button>

      <h1 className="mb-6 text-3xl font-bold tracking-tight text-[#0A0A0B] dark:text-[#FAFAFA]">
        Checkout
      </h1>

      <form onSubmit={handleCheckout} className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6 rounded-2xl border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-[#0F0F12]">
          {/* Buy vs Gift toggle */}
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-neutral-100 p-1 dark:bg-neutral-900">
            <button
              type="button"
              onClick={() => setMode('buy')}
              className={`rounded-lg py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'buy'
                  ? 'bg-white text-[#0A0A0B] shadow-sm dark:bg-[#1E1E24] dark:text-white'
                  : 'text-neutral-600 dark:text-neutral-400'
              }`}
            >
              Buy for Myself
            </button>
            <button
              type="button"
              onClick={() => setMode('gift')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'gift'
                  ? 'bg-white text-[#0A0A0B] shadow-sm dark:bg-[#1E1E24] dark:text-white'
                  : 'text-neutral-600 dark:text-neutral-400'
              }`}
            >
              <Gift className="h-3.5 w-3.5 text-[#ED4400]" />
              Gift via Email
            </button>
          </div>

          {/* Session picker */}
          {event.sessions.length > 0 && (
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                Select Date &amp; Time
              </label>
              <select
                value={sessionId}
                onChange={(e) => setSessionId(e.target.value)}
                className="h-11 w-full rounded-lg border border-neutral-200 bg-white px-3 text-sm text-[#0A0A0B] focus:border-[#ED4400] focus:outline-none dark:border-neutral-800 dark:bg-[#09090B] dark:text-white"
              >
                {event.sessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label ? `${s.label} — ` : ''}
                    {s.date} at {s.startTime}
                    {s.endTime ? ` – ${s.endTime}` : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Quantity */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              Quantity
            </label>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-neutral-200 text-lg font-medium hover:bg-neutral-100 dark:border-neutral-800 dark:hover:bg-neutral-800 cursor-pointer"
              >
                −
              </button>
              <span className="w-10 text-center text-base font-bold tabular-nums">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-neutral-200 text-lg font-medium hover:bg-neutral-100 dark:border-neutral-800 dark:hover:bg-neutral-800 cursor-pointer"
              >
                +
              </button>
            </div>
          </div>

          {/* Gift fields */}
          {mode === 'gift' && (
            <div className="space-y-4 border-t border-neutral-200 pt-5 dark:border-neutral-800">
              <h2 className="text-sm font-bold text-[#0A0A0B] dark:text-[#FAFAFA]">
                Gift Recipient Details
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-neutral-700 dark:text-neutral-300">
                    Recipient Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={recipientEmail}
                    onChange={(e) => setRecipientEmail(e.target.value)}
                    placeholder="friend@example.com"
                    className="h-10 w-full rounded-lg border border-neutral-200 bg-white px-3 text-sm focus:border-[#ED4400] focus:outline-none dark:border-neutral-800 dark:bg-[#09090B] dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-neutral-700 dark:text-neutral-300">
                    Recipient Name
                  </label>
                  <input
                    type="text"
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    placeholder="Jordan Lee"
                    className="h-10 w-full rounded-lg border border-neutral-200 bg-white px-3 text-sm focus:border-[#ED4400] focus:outline-none dark:border-neutral-800 dark:bg-[#09090B] dark:text-white"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-neutral-700 dark:text-neutral-300">
                  Personal Note (optional)
                </label>
                <textarea
                  rows={2}
                  maxLength={400}
                  value={giftMessage}
                  onChange={(e) => setGiftMessage(e.target.value)}
                  placeholder="Enjoy the show!"
                  className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm focus:border-[#ED4400] focus:outline-none dark:border-neutral-800 dark:bg-[#09090B] dark:text-white"
                />
              </div>
            </div>
          )}

          {/* Coupon Code */}
          {!event.isFree && (
            <div className="border-t border-neutral-200 pt-5 dark:border-neutral-800">
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                <Tag className="h-3.5 w-3.5 text-[#ED4400]" />
                Coupon Code
              </label>
              <input
                type="text"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                placeholder="Enter promo code"
                className="h-10 w-full rounded-lg border border-neutral-200 bg-white px-3 font-mono text-sm uppercase placeholder:font-sans placeholder:normal-case focus:border-[#ED4400] focus:outline-none dark:border-neutral-800 dark:bg-[#09090B] dark:text-white"
              />
              {couponFeedback && (
                <p
                  className={`mt-1.5 text-xs ${
                    couponValid ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'
                  }`}
                >
                  {couponFeedback}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Order Summary Rail */}
        <aside className="rounded-2xl border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-[#0F0F12] lg:self-start">
          <div className="mb-4 flex items-center gap-3 border-b border-neutral-100 pb-4 dark:border-neutral-800">
            <img
              src={event.coverImageUrl}
              alt={event.title}
              referrerPolicy="no-referrer"
              className="h-14 w-14 rounded-xl object-cover shrink-0"
            />
            <div className="min-w-0">
              <div className="truncate text-sm font-bold text-[#0A0A0B] dark:text-[#FAFAFA]">
                {event.title}
              </div>
              <div className="truncate text-xs text-neutral-500 dark:text-neutral-400">
                {event.city}, {event.country}
              </div>
            </div>
          </div>

          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between text-neutral-600 dark:text-neutral-400">
              <span>
                {quantity} × {event.isFree ? 'Free Pass' : `${event.currency} ${unitPrice.toFixed(2)}`}
              </span>
              <span className="tabular-nums">
                {event.currency} {subtotal.toFixed(2)}
              </span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                <span>Coupon Discount</span>
                <span className="tabular-nums">
                  −{event.currency} {discountAmount.toFixed(2)}
                </span>
              </div>
            )}
            <div className="flex justify-between border-t border-neutral-200 pt-3 text-base font-bold text-[#0A0A0B] dark:border-neutral-800 dark:text-white">
              <span>Total</span>
              <span className="tabular-nums">
                {total <= 0 ? 'Free' : `${event.currency} ${total.toFixed(2)}`}
              </span>
            </div>
          </div>

          {total > 0 && !stripeEnabled && (
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
              Paid Stripe Checkout activates once <span className="font-mono">STRIPE_SECRET_KEY</span> is added in Settings &gt; Secrets. Free events and 100% coupons work immediately.
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || (total > 0 && !stripeEnabled)}
            className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#ED4400] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#D63D00] disabled:opacity-50 cursor-pointer"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : total > 0 ? (
              <CreditCard className="h-4 w-4" />
            ) : (
              <ShieldCheck className="h-4 w-4" />
            )}
            {total <= 0
              ? mode === 'gift'
                ? 'Send Free Gift Ticket'
                : 'Claim Free Ticket'
              : `Pay ${event.currency} ${total.toFixed(2)} with Stripe`}
          </button>

          <p className="mt-3 text-center text-[11px] text-neutral-500">
            Order &amp; payment status sync directly with MongoDB Atlas.
          </p>
        </aside>
      </form>
    </div>
  );
}
