import {
  ArrowLeft,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Gift,
  Loader2,
  MapPin,
  Settings,
  Tag,
  Ticket,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { NavRoute } from '../components/Navbar.tsx';
import { api, extractErrorMessage } from '../lib/api.ts';
import { useAuthStore, useToastStore } from '../store/useAppStore.ts';
import type { EventItem } from '../types.ts';

interface EventDetailPageProps {
  eventId: string;
  navigate: (route: NavRoute) => void;
}

export function EventDetailPage({ eventId, navigate }: EventDetailPageProps) {
  const { user, openAuthModal } = useAuthStore();
  const pushToast = useToastStore((s) => s.push);

  const [event, setEvent] = useState<EventItem | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeMediaIdx, setActiveMediaIdx] = useState(0);

  const [couponInput, setCouponInput] = useState('');
  const [couponStatus, setCouponStatus] = useState<{
    checked: boolean;
    valid: boolean;
    discountAmount: number;
    total: number;
    code?: string;
    message?: string;
  } | null>(null);
  const [checkingCoupon, setCheckingCoupon] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get<{ event: EventItem; isAdmin: boolean }>(`/events/${eventId}`)
      .then((res) => {
        if (!active) return;
        setEvent(res.data.event);
        setIsAdmin(res.data.isAdmin);
        setActiveMediaIdx(0);
      })
      .catch((err) => {
        if (!active) return;
        setError(extractErrorMessage(err, 'Event not found.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [eventId]);

  const gallery = useMemo(() => {
    if (!event) return [];
    const items: Array<{ id: string; url: string; type: 'image' | 'video'; caption?: string }> = [
      { id: 'cover', url: event.coverImageUrl, type: 'image', caption: event.title },
    ];
    for (const m of event.media || []) {
      if (m.url && m.url !== event.coverImageUrl) {
        items.push(m);
      }
    }
    return items;
  }, [event]);

  const handleApplyCoupon = async () => {
    if (!event || !couponInput.trim()) return;
    setCheckingCoupon(true);
    try {
      const res = await api.post<{
        valid: boolean;
        discountAmount: number;
        total: number;
        code?: string;
        message?: string;
      }>(`/events/${event.id}/validate-coupon`, {
        code: couponInput.trim(),
        quantity: 1,
      });
      setCouponStatus({ checked: true, ...res.data });
      if (res.data.valid) {
        pushToast('success', `Coupon ${res.data.code} applied.`);
      } else {
        pushToast('error', res.data.message || 'Invalid coupon code.');
      }
    } catch (err) {
      pushToast('error', extractErrorMessage(err, 'Could not validate coupon.'));
    } finally {
      setCheckingCoupon(false);
    }
  };

  const startCheckout = (mode: 'buy' | 'gift') => {
    if (!event) return;
    if (!user) {
      openAuthModal(mode === 'gift' ? 'Sign in to gift tickets by email.' : 'Sign in to buy tickets.');
      return;
    }
    navigate({
      name: 'checkout',
      eventId: event.id,
      mode,
      coupon: couponStatus?.valid ? couponStatus.code : undefined,
    });
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 text-center sm:px-6 lg:px-8">
        <Loader2 className="mx-auto h-7 w-7 animate-spin text-[#ED4400]" />
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h2 className="text-2xl font-bold text-[#0A0A0B] dark:text-[#FAFAFA]">Event unavailable</h2>
        <p className="mt-2 text-sm text-neutral-500">{error || 'This event could not be found.'}</p>
        <button
          type="button"
          onClick={() => navigate({ name: 'home' })}
          className="mt-6 rounded-lg bg-[#ED4400] px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
        >
          Back to Discover
        </button>
      </div>
    );
  }

  const activeMedia = gallery[activeMediaIdx] || gallery[0];
  const isSoldOut = event.availableTickets !== null && event.availableTickets <= 0;

  return (
    <div className="mx-auto max-w-6xl px-4 pb-24 pt-6 sm:px-6 lg:px-8">
      <div className="mb-5 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => navigate({ name: 'home' })}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-neutral-600 hover:text-[#0A0A0B] dark:text-neutral-400 dark:hover:text-white cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Discover
        </button>

        {isAdmin && (
          <button
            type="button"
            onClick={() => navigate({ name: 'manage-event', eventId: event.id })}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-3.5 py-2 text-xs font-semibold text-[#0A0A0B] hover:bg-neutral-100 dark:border-neutral-800 dark:text-white dark:hover:bg-neutral-800 cursor-pointer"
          >
            <Settings className="h-3.5 w-3.5 text-[#ED4400]" />
            Manage Event
          </button>
        )}
      </div>

      {/* Media Gallery (Images & Videos) */}
      <section className="mb-8">
        <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-neutral-200 bg-black dark:border-neutral-800">
          {activeMedia?.type === 'video' ? (
            <video
              key={activeMedia.url}
              src={activeMedia.url}
              controls
              playsInline
              className="h-full w-full object-contain bg-black"
            />
          ) : (
            <img
              src={activeMedia?.url || event.coverImageUrl}
              alt={activeMedia?.caption || event.title}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          )}

          {gallery.length > 1 && (
            <>
              <button
                type="button"
                onClick={() =>
                  setActiveMediaIdx((i) => (i - 1 + gallery.length) % gallery.length)
                }
                className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm hover:bg-black/75 cursor-pointer"
                aria-label="Previous media"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => setActiveMediaIdx((i) => (i + 1) % gallery.length)}
                className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm hover:bg-black/75 cursor-pointer"
                aria-label="Next media"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}
        </div>

        {gallery.length > 1 && (
          <div className="mt-3 flex gap-2.5 overflow-x-auto pb-1">
            {gallery.map((m, idx) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setActiveMediaIdx(idx)}
                className={`relative h-16 w-24 shrink-0 overflow-hidden rounded-lg border-2 transition-all cursor-pointer ${
                  idx === activeMediaIdx
                    ? 'border-[#ED4400]'
                    : 'border-transparent opacity-65 hover:opacity-100'
                }`}
              >
                {m.type === 'video' ? (
                  <div className="flex h-full w-full items-center justify-center bg-neutral-900 text-[10px] font-semibold text-white">
                    VIDEO
                  </div>
                ) : (
                  <img
                    src={m.url}
                    alt={m.caption || `Media ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                )}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Main Details + Booking Rail */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_360px]">
        {/* Left Details */}
        <div className="space-y-8">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2 text-xs font-medium text-neutral-500 dark:text-neutral-400">
              <span className="text-[#ED4400]">{event.category}</span>
              <span aria-hidden="true">·</span>
              <span>
                {event.city}, {event.country}
              </span>
              {event.isSponsored && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-[#0A0A0B] dark:text-white">Sponsored</span>
                </>
              )}
            </div>

            <h1 className="text-balance text-3xl font-bold tracking-tight text-[#0A0A0B] sm:text-4xl dark:text-[#FAFAFA]">
              {event.title}
            </h1>

            {/* Host Identity */}
            <div className="mt-5 flex items-center gap-3">
              {event.hostLogoUrl ? (
                <img
                  src={event.hostLogoUrl}
                  alt={event.hostCompanyName}
                  referrerPolicy="no-referrer"
                  className="h-11 w-11 rounded-xl border border-neutral-200 object-cover dark:border-neutral-800"
                />
              ) : (
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#ED4400]/10 text-base font-bold text-[#ED4400]">
                  {event.hostCompanyName.slice(0, 1).toUpperCase()}
                </div>
              )}
              <div>
                <div className="text-xs text-neutral-500 dark:text-neutral-400">Hosted by</div>
                <div className="text-sm font-bold text-[#0A0A0B] dark:text-[#FAFAFA]">
                  {event.hostCompanyName}
                </div>
              </div>
            </div>
          </div>

          {/* Schedule & Venue */}
          <div className="grid grid-cols-1 gap-6 border-y border-neutral-200 py-6 sm:grid-cols-2 dark:border-neutral-800">
            <div>
              <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                <Calendar className="h-4 w-4 text-[#ED4400]" />
                Date &amp; Time
              </div>
              <div className="space-y-2">
                {event.sessions.map((s) => (
                  <div key={s.id} className="text-sm">
                    <div className="font-semibold text-[#0A0A0B] dark:text-[#FAFAFA]">
                      {s.label ? `${s.label} — ${s.date}` : s.date}
                    </div>
                    <div className="tabular-nums text-xs text-neutral-500 dark:text-neutral-400">
                      {s.startTime}
                      {s.endTime ? ` – ${s.endTime}` : ''}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                <MapPin className="h-4 w-4 text-[#ED4400]" />
                Venue Location
              </div>
              <div className="text-sm font-semibold text-[#0A0A0B] dark:text-[#FAFAFA]">
                {event.venueName}
              </div>
              <div className="mt-0.5 text-xs text-neutral-600 dark:text-neutral-400">
                {event.venueAddress}
              </div>
              <div className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                {event.city}, {event.country}
              </div>
            </div>
          </div>

          {/* About Description */}
          <div>
            <h2 className="mb-3 text-lg font-bold text-[#0A0A0B] dark:text-[#FAFAFA]">
              About this event
            </h2>
            <p className="whitespace-pre-line text-sm leading-7 text-neutral-700 dark:text-neutral-300">
              {event.description}
            </p>
          </div>
        </div>

        {/* Right Sticky Ticket Card */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-neutral-800 dark:bg-[#0F0F12]">
            <div className="mb-5 flex items-baseline justify-between gap-2 border-b border-neutral-100 pb-4 dark:border-neutral-800">
              <div>
                <div className="text-xs text-neutral-500 dark:text-neutral-400">Ticket Price</div>
                <div className="mt-0.5 text-2xl font-bold tabular-nums text-[#0A0A0B] dark:text-[#FAFAFA]">
                  {event.isFree ? 'Free' : `${event.currency} ${event.price.toFixed(2)}`}
                </div>
              </div>
              {event.showAvailability && event.availableTickets !== null && (
                <div className="text-right">
                  <div className="text-xs text-neutral-500 dark:text-neutral-400">Available</div>
                  <div
                    className={`mt-0.5 text-sm font-semibold tabular-nums ${
                      isSoldOut ? 'text-red-500' : 'text-[#0A0A0B] dark:text-[#FAFAFA]'
                    }`}
                  >
                    {isSoldOut ? 'Sold Out' : `${event.availableTickets} left`}
                  </div>
                </div>
              )}
            </div>

            {/* Coupon Code Option */}
            {!event.isFree && (
              <div className="mb-5">
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-neutral-600 dark:text-neutral-400">
                  <Tag className="h-3.5 w-3.5 text-[#ED4400]" />
                  Coupon Code
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => {
                      setCouponInput(e.target.value.toUpperCase());
                      setCouponStatus(null);
                    }}
                    placeholder="Enter code"
                    className="h-10 flex-1 rounded-lg border border-neutral-200 bg-neutral-50 px-3 font-mono text-xs text-[#0A0A0B] uppercase placeholder:font-sans placeholder:normal-case focus:border-[#ED4400] focus:outline-none dark:border-neutral-800 dark:bg-[#09090B] dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    disabled={checkingCoupon || !couponInput.trim()}
                    className="h-10 rounded-lg border border-neutral-200 px-3.5 text-xs font-semibold text-[#0A0A0B] hover:bg-neutral-100 disabled:opacity-50 dark:border-neutral-700 dark:text-white dark:hover:bg-neutral-800 cursor-pointer"
                  >
                    {checkingCoupon ? '...' : 'Apply'}
                  </button>
                </div>
                {couponStatus?.checked && (
                  <p
                    className={`mt-1.5 text-xs ${
                      couponStatus.valid ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'
                    }`}
                  >
                    {couponStatus.valid
                      ? `Discount applied: -${event.currency} ${couponStatus.discountAmount.toFixed(2)} (New total: ${event.currency} ${couponStatus.total.toFixed(2)})`
                      : couponStatus.message}
                  </p>
                )}
              </div>
            )}

            {/* Primary Actions: Buy Ticket + Gift Ticket */}
            <div className="space-y-2.5">
              <button
                type="button"
                disabled={isSoldOut}
                onClick={() => startCheckout('buy')}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#ED4400] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#D63D00] disabled:opacity-50 cursor-pointer"
              >
                <Ticket className="h-4 w-4" />
                {isSoldOut ? 'Sold Out' : 'Buy Ticket'}
              </button>

              <button
                type="button"
                disabled={isSoldOut}
                onClick={() => startCheckout('gift')}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-neutral-300 bg-white px-4 text-sm font-semibold text-[#0A0A0B] transition-colors hover:bg-neutral-50 disabled:opacity-50 dark:border-neutral-700 dark:bg-[#17171B] dark:text-[#FAFAFA] dark:hover:bg-[#202026] cursor-pointer"
              >
                <Gift className="h-4 w-4 text-[#ED4400]" />
                Gift Ticket via Email
              </button>
            </div>

            <p className="mt-4 text-center text-[11px] leading-relaxed text-neutral-500 dark:text-neutral-400">
              {event.isFree
                ? 'Instant QR pass issued directly to your Gathr account.'
                : 'Secure checkout powered by Stripe. Digital QR pass issued immediately after payment.'}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
