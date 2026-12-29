import { CheckCircle2, Loader2, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { NavRoute } from '../components/Navbar.tsx';
import { TicketCardVisual } from '../components/TicketCardVisual.tsx';
import { api, extractErrorMessage } from '../lib/api.ts';
import type { EventItem, OrderItem, TicketItem } from '../types.ts';

interface SuccessPageProps {
  sessionId?: string;
  orderId?: string;
  navigate: (route: NavRoute) => void;
}

export function CheckoutSuccessPage({ sessionId, orderId, navigate }: SuccessPageProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<OrderItem | null>(null);
  const [tickets, setTickets] = useState<TicketItem[]>([]);
  const [event, setEvent] = useState<EventItem | null>(null);

  useEffect(() => {
    let active = true;
    const params: Record<string, string> = {};
    if (sessionId) params['session_id'] = sessionId;
    if (orderId) params['order_id'] = orderId;
    api
      .get<{ order: OrderItem; tickets: TicketItem[]; event: EventItem | null }>('/orders/verify', {
        params,
      })
      .then((res) => {
        if (!active) return;
        setOrder(res.data.order);
        setTickets(res.data.tickets);
        setEvent(res.data.event);
      })
      .catch((err) => {
        if (active) setError(extractErrorMessage(err, 'Could not verify your order.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [sessionId, orderId]);

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#ED4400]" />
        <p className="mt-3 text-sm text-neutral-500">Confirming payment and issuing tickets...</p>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <XCircle className="mx-auto h-12 w-12 text-red-500" />
        <h1 className="mt-4 text-2xl font-bold text-[#0A0A0B] dark:text-white">
          Unable to confirm order
        </h1>
        <p className="mt-2 text-sm text-neutral-500">{error || 'Order record not found.'}</p>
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

  return (
    <div className="mx-auto max-w-3xl px-4 pb-24 pt-12 sm:px-6">
      <div className="mb-8 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
        <h1 className="mt-4 text-3xl font-bold text-[#0A0A0B] dark:text-white">
          {order.isGift ? 'Gift ticket sent' : 'You are going!'}
        </h1>
        <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
          {order.isGift
            ? `Assigned to ${order.recipientEmail}. ${
                order.emailSent
                  ? 'A confirmation email has been delivered.'
                  : 'It will appear in their My Tickets as soon as they sign in with that email.'
              }`
            : `Order ${order.id} confirmed · ${tickets.length} pass(es) issued to your account.`}
        </p>
      </div>

      {event && (
        <div className="space-y-4">
          {tickets.map((t) => (
            <TicketCardVisual
              key={t.id}
              title={event.title}
              hostCompanyName={event.hostCompanyName}
              hostLogoUrl={event.hostLogoUrl}
              venueName={event.venueName}
              city={event.city}
              country={event.country}
              sessionDate={t.sessionDate}
              sessionTime={t.sessionTime}
              sessionLabel={t.sessionLabel}
              holderName={t.ownerName}
              code={t.code}
              status={t.status}
              isGift={t.isGift}
              giftedByName={t.giftedByName}
              giftMessage={t.giftMessage}
              ticketStyle={event.ticketStyle}
            />
          ))}
        </div>
      )}

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => navigate({ name: 'tickets' })}
          className="h-11 rounded-lg bg-[#ED4400] px-6 text-sm font-semibold text-white hover:bg-[#D63D00] cursor-pointer"
        >
          Open My Tickets
        </button>
        <button
          type="button"
          onClick={() => navigate({ name: 'home' })}
          className="h-11 rounded-lg border border-neutral-300 px-6 text-sm font-semibold text-[#0A0A0B] hover:bg-neutral-100 dark:border-neutral-700 dark:text-white dark:hover:bg-neutral-800 cursor-pointer"
        >
          Browse More Events
        </button>
      </div>
    </div>
  );
}

interface CancelPageProps {
  orderId?: string;
  navigate: (route: NavRoute) => void;
}

export function CheckoutCancelPage({ orderId, navigate }: CancelPageProps) {
  useEffect(() => {
    if (!orderId) return;
    api.post(`/orders/${orderId}/cancel`).catch(() => {
      // Ignore cleanup error
    });
  }, [orderId]);

  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <XCircle className="mx-auto h-12 w-12 text-[#ED4400]" />
      <h1 className="mt-4 text-3xl font-bold text-[#0A0A0B] dark:text-white">
        Payment cancelled
      </h1>
      <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
        Your Stripe Checkout session was cancelled or failed. No charge was made and your tickets remain unreserved.
      </p>
      <div className="mt-8 flex justify-center gap-3">
        <button
          type="button"
          onClick={() => navigate({ name: 'home' })}
          className="h-11 rounded-lg bg-[#ED4400] px-6 text-sm font-semibold text-white hover:bg-[#D63D00] cursor-pointer"
        >
          Return to Discover
        </button>
      </div>
    </div>
  );
}
