import {
  ArrowLeft,
  Edit3,
  Loader2,
  MessageSquare,
  QrCode,
  ShieldPlus,
  Trash2,
  Users,
} from 'lucide-react';
import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { EventGroupChat } from '../components/EventGroupChat.tsx';
import type { NavRoute } from '../components/Navbar.tsx';
import { QRScannerPanel } from '../components/QRScannerModal.tsx';
import { api, extractErrorMessage } from '../lib/api.ts';
import { getSocket } from '../lib/socket.ts';
import { useToastStore } from '../store/useAppStore.ts';
import type { EventItem, OrderItem, TicketItem } from '../types.ts';

interface EventManagePageProps {
  eventId: string;
  navigate: (route: NavRoute) => void;
}

type ManageTab = 'scanner' | 'buyers' | 'admins' | 'chat';

export function EventManagePage({ eventId, navigate }: EventManagePageProps) {
  const pushToast = useToastStore((s) => s.push);
  const [event, setEvent] = useState<EventItem | null>(null);
  const [isCreator, setIsCreator] = useState(false);
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [tickets, setTickets] = useState<TicketItem[]>([]);
  const [summary, setSummary] = useState({
    totalTickets: 0,
    enteredCount: 0,
    pendingEntryCount: 0,
    totalRevenue: 0,
  });
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<ManageTab>('scanner');

  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [addingAdmin, setAddingAdmin] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [evRes, buyersRes] = await Promise.all([
        api.get<{ event: EventItem; isAdmin: boolean; isCreator: boolean }>(`/events/${eventId}`),
        api.get<{
          orders: OrderItem[];
          tickets: TicketItem[];
          summary: typeof summary;
        }>(`/events/${eventId}/buyers`),
      ]);
      if (!evRes.data.isAdmin) {
        pushToast('error', 'Admin access is required to manage this event.');
        navigate({ name: 'my-events' });
        return;
      }
      setEvent(evRes.data.event);
      setIsCreator(evRes.data.isCreator);
      setOrders(buyersRes.data.orders);
      setTickets(buyersRes.data.tickets);
      setSummary(buyersRes.data.summary);
    } catch (err) {
      pushToast('error', extractErrorMessage(err, 'Failed to load event management console.'));
      navigate({ name: 'my-events' });
    } finally {
      setLoading(false);
    }
  }, [eventId, navigate, pushToast]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  // Real-time Socket.IO listener for ticket scans from other admins
  useEffect(() => {
    const socket = getSocket();
    socket.emit('admin:watch', { eventId });
    const onScanned = (payload: {
      ticketId: string;
      enteredAt: string;
      enteredByAdminName: string;
    }) => {
      setTickets((prev) =>
        prev.map((t) =>
          t.id === payload.ticketId
            ? {
                ...t,
                status: 'entered',
                enteredAt: payload.enteredAt,
                enteredByAdminName: payload.enteredByAdminName,
              }
            : t,
        ),
      );
      setSummary((s) => ({
        ...s,
        enteredCount: s.enteredCount + 1,
        pendingEntryCount: Math.max(0, s.pendingEntryCount - 1),
      }));
    };
    socket.on('ticket:scanned', onScanned);
    return () => {
      socket.off('ticket:scanned', onScanned);
    };
  }, [eventId]);

  const handleAddAdmin = async (e: FormEvent) => {
    e.preventDefault();
    if (!newAdminEmail.trim()) return;
    setAddingAdmin(true);
    try {
      const res = await api.post<{ adminEmails: string[] }>(`/events/${eventId}/admins`, {
        email: newAdminEmail.trim(),
      });
      setEvent((prev) => (prev ? { ...prev, adminEmails: res.data.adminEmails } : prev));
      setNewAdminEmail('');
      pushToast('success', 'Admin added to event.');
    } catch (err) {
      pushToast('error', extractErrorMessage(err, 'Could not add admin.'));
    } finally {
      setAddingAdmin(false);
    }
  };

  const handleRemoveAdmin = async (email: string) => {
    try {
      const res = await api.delete<{ adminEmails: string[] }>(`/events/${eventId}/admins`, {
        data: { email },
      });
      setEvent((prev) => (prev ? { ...prev, adminEmails: res.data.adminEmails } : prev));
      pushToast('info', `Removed ${email} from event admins.`);
    } catch (err) {
      pushToast('error', extractErrorMessage(err, 'Could not remove admin.'));
    }
  };

  const handleDeleteEvent = async () => {
    try {
      await api.delete(`/events/${eventId}`);
      pushToast('success', 'Event deleted.');
      navigate({ name: 'my-events' });
    } catch (err) {
      pushToast('error', extractErrorMessage(err, 'Could not delete event.'));
    }
  };

  if (loading || !event) {
    return (
      <div className="py-24 text-center">
        <Loader2 className="mx-auto h-7 w-7 animate-spin text-[#ED4400]" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pb-24 pt-6 sm:px-6 lg:px-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate({ name: 'my-events' })}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-neutral-600 hover:text-[#0A0A0B] dark:text-neutral-400 dark:hover:text-white cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Events
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate({ name: 'edit-event', eventId: event.id })}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-300 px-3.5 text-xs font-semibold text-[#0A0A0B] hover:bg-neutral-100 dark:border-neutral-700 dark:text-white dark:hover:bg-neutral-800 cursor-pointer"
          >
            <Edit3 className="h-3.5 w-3.5 text-[#ED4400]" />
            Edit Event
          </button>
          {isCreator && (
            <button
              type="button"
              onClick={() => setConfirmDelete((v) => !v)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-200 px-3.5 text-xs font-semibold text-red-600 hover:bg-red-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/30 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          )}
        </div>
      </div>

      {confirmDelete && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm dark:border-red-900/60 dark:bg-red-950/30">
          <span className="text-red-800 dark:text-red-200">
            Delete <strong>{event.title}</strong> permanently?
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#0A0A0B] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void handleDeleteEvent()}
              className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
            >
              Confirm Delete
            </button>
          </div>
        </div>
      )}

      {/* Event Header */}
      <div className="mb-6">
        <div className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
          {event.category} · {event.venueName} · {event.city}, {event.country}
        </div>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-[#0A0A0B] dark:text-white">
          {event.title}
        </h1>
      </div>

      {/* Flat KPI Strip */}
      <div className="mb-8 grid grid-cols-2 divide-y divide-neutral-200 overflow-hidden rounded-2xl border border-neutral-200 bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0 dark:divide-neutral-800 dark:border-neutral-800 dark:bg-[#0F0F12]">
        {[
          { label: 'Tickets Issued', value: summary.totalTickets },
          { label: 'Checked In', value: summary.enteredCount },
          { label: 'Awaiting Entry', value: summary.pendingEntryCount },
          { label: 'Paid Revenue', value: `${event.currency} ${summary.totalRevenue.toFixed(2)}` },
        ].map((kpi) => (
          <div key={kpi.label} className="p-5">
            <div className="text-xs text-neutral-500 dark:text-neutral-400">{kpi.label}</div>
            <div className="mt-1 text-2xl font-bold tabular-nums text-[#0A0A0B] dark:text-white">
              {kpi.value}
            </div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="mb-6 inline-flex flex-wrap gap-1 rounded-xl bg-neutral-100 p-1 dark:bg-[#0F0F12]">
        {(
          [
            { id: 'scanner', label: 'Scan Entries', icon: QrCode },
            { id: 'buyers', label: `Ticket Buyers (${tickets.length})`, icon: Users },
            { id: 'admins', label: `Admins (${event.adminEmails?.length || 1})`, icon: ShieldPlus },
            { id: 'chat', label: 'Group Chat', icon: MessageSquare },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === t.id
                  ? 'bg-white text-[#0A0A0B] shadow-sm dark:bg-[#1E1E24] dark:text-white'
                  : 'text-neutral-600 hover:text-[#0A0A0B] dark:text-neutral-400 dark:hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5 text-[#ED4400]" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {tab === 'scanner' && (
        <QRScannerPanel
          eventId={event.id}
          onAdmitted={(ticket) => {
            setTickets((prev) => prev.map((t) => (t.id === ticket.id ? ticket : t)));
            setSummary((s) => ({
              ...s,
              enteredCount: s.enteredCount + 1,
              pendingEntryCount: Math.max(0, s.pendingEntryCount - 1),
            }));
          }}
        />
      )}

      {tab === 'buyers' && (
        <div className="space-y-6">
          <div className="overflow-x-auto rounded-2xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-[#0F0F12]">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead className="border-b border-neutral-200 bg-neutral-50 text-neutral-500 dark:border-neutral-800 dark:bg-[#09090B] dark:text-neutral-400">
                <tr>
                  <th className="px-4 py-3 font-semibold">Ticket Code</th>
                  <th className="px-4 py-3 font-semibold">Attendee</th>
                  <th className="px-4 py-3 font-semibold">Buyer</th>
                  <th className="px-4 py-3 font-semibold">Type</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Checked In At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
                {tickets.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-neutral-500">
                      No tickets purchased or claimed yet.
                    </td>
                  </tr>
                ) : (
                  tickets.map((t) => (
                    <tr key={t.id} className="hover:bg-neutral-50/70 dark:hover:bg-neutral-900/40">
                      <td className="px-4 py-3 font-mono font-semibold text-[#0A0A0B] dark:text-white">
                        {t.code}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-[#0A0A0B] dark:text-white">{t.ownerName}</div>
                        <div className="text-neutral-500">{t.ownerEmail}</div>
                      </td>
                      <td className="px-4 py-3 text-neutral-600 dark:text-neutral-400">
                        <div>{t.buyerName}</div>
                        <div className="text-[11px] opacity-80">{t.buyerEmail}</div>
                      </td>
                      <td className="px-4 py-3 text-neutral-600 dark:text-neutral-400">
                        {t.isGift ? 'Gift' : 'Direct'}
                      </td>
                      <td className="px-4 py-3 font-semibold">
                        <span
                          className={
                            t.status === 'entered'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : t.status === 'cancelled'
                                ? 'text-red-500'
                                : 'text-neutral-600 dark:text-neutral-300'
                          }
                        >
                          {t.status === 'entered'
                            ? 'Entered'
                            : t.status === 'cancelled'
                              ? 'Cancelled'
                              : 'Valid'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-neutral-500">
                        {t.enteredAt ? new Date(t.enteredAt).toLocaleString() : '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {orders.length > 0 && (
            <div className="overflow-x-auto rounded-2xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-[#0F0F12]">
              <div className="border-b border-neutral-200 px-4 py-3 text-xs font-bold text-[#0A0A0B] dark:border-neutral-800 dark:text-white">
                Orders ({orders.length})
              </div>
              <table className="w-full min-w-[600px] text-left text-xs">
                <thead className="border-b border-neutral-200 bg-neutral-50 text-neutral-500 dark:border-neutral-800 dark:bg-[#09090B]">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">Order ID</th>
                    <th className="px-4 py-2.5 font-semibold">Buyer</th>
                    <th className="px-4 py-2.5 font-semibold">Qty</th>
                    <th className="px-4 py-2.5 font-semibold">Coupon</th>
                    <th className="px-4 py-2.5 font-semibold">Payment</th>
                    <th className="px-4 py-2.5 font-semibold text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
                  {orders.map((o) => (
                    <tr key={o.id}>
                      <td className="px-4 py-2.5 font-mono text-neutral-600 dark:text-neutral-400">
                        {o.id}
                      </td>
                      <td className="px-4 py-2.5">{o.buyerEmail}</td>
                      <td className="px-4 py-2.5 tabular-nums">{o.quantity}</td>
                      <td className="px-4 py-2.5 font-mono">{o.couponCode || '—'}</td>
                      <td className="px-4 py-2.5 capitalize">{o.status}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums font-semibold">
                        {o.currency} {o.totalAmount.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'admins' && (
        <div className="max-w-xl rounded-2xl border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-[#0F0F12]">
          <h3 className="text-base font-bold text-[#0A0A0B] dark:text-white">
            Event Admins
          </h3>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            Admins can edit event details, scan attendee QR tickets at the door, view buyers, and moderate the group chat.
          </p>

          <form onSubmit={handleAddAdmin} className="mt-4 flex gap-2">
            <input
              type="email"
              required
              value={newAdminEmail}
              onChange={(e) => setNewAdminEmail(e.target.value)}
              placeholder="teammate@company.com"
              className="h-10 flex-1 rounded-lg border border-neutral-200 bg-neutral-50 px-3 text-sm focus:border-[#ED4400] focus:outline-none dark:border-neutral-800 dark:bg-[#09090B] dark:text-white"
            />
            <button
              type="submit"
              disabled={addingAdmin}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#ED4400] px-4 text-xs font-semibold text-white hover:bg-[#D63D00] disabled:opacity-50 cursor-pointer"
            >
              <ShieldPlus className="h-4 w-4" />
              Add Admin
            </button>
          </form>

          <div className="mt-5 divide-y divide-neutral-100 rounded-xl border border-neutral-200 dark:divide-neutral-800 dark:border-neutral-800">
            {(event.adminEmails || []).map((email) => (
              <div key={email} className="flex items-center justify-between px-4 py-3 text-sm">
                <span className="truncate font-medium text-[#0A0A0B] dark:text-white">{email}</span>
                {isCreator && (
                  <button
                    type="button"
                    onClick={() => void handleRemoveAdmin(email)}
                    className="text-xs text-neutral-500 hover:text-red-500 cursor-pointer"
                  >
                    Remove
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'chat' && (
        <EventGroupChat eventId={event.id} eventTitle={event.title} embedded />
      )}
    </div>
  );
}
