import { Gift, Loader2, Lock, MessageSquare, Ticket } from 'lucide-react';
import { useEffect, useState } from 'react';
import { EventGroupChat } from '../components/EventGroupChat.tsx';
import type { NavRoute } from '../components/Navbar.tsx';
import { TicketCardVisual } from '../components/TicketCardVisual.tsx';
import { api } from '../lib/api.ts';
import { useAuthStore, useToastStore } from '../store/useAppStore.ts';
import { DEFAULT_TICKET_STYLE, type TicketItem } from '../types.ts';

interface MyTicketsPageProps {
  navigate: (route: NavRoute) => void;
}

export function MyTicketsPage({ navigate }: MyTicketsPageProps) {
  const { user, openAuthModal } = useAuthStore();
  const pushToast = useToastStore((s) => s.push);

  const [tickets, setTickets] = useState<TicketItem[]>([]);
  const [giftedSent, setGiftedSent] = useState<TicketItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'mine' | 'sent'>('mine');
  const [chatTarget, setChatTarget] = useState<{ eventId: string; title: string } | null>(null);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    api
      .get<{ tickets: TicketItem[]; giftedSent: TicketItem[] }>('/tickets/mine')
      .then((res) => {
        if (!active) return;
        setTickets(res.data.tickets);
        setGiftedSent(res.data.giftedSent);
      })
      .catch(() => {
        if (active) pushToast('error', 'Failed to load your tickets.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user, pushToast]);

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <Ticket className="mx-auto h-10 w-10 text-[#ED4400]" />
        <h1 className="mt-4 text-2xl font-bold text-[#0A0A0B] dark:text-white">My Tickets</h1>
        <p className="mt-2 text-sm text-neutral-500">
          Sign in to view your purchased passes, gifted tickets, and event group chats.
        </p>
        <button
          type="button"
          onClick={() => openAuthModal('Sign in to access My Tickets.')}
          className="mt-6 h-10 rounded-lg bg-[#ED4400] px-5 text-sm font-semibold text-white cursor-pointer"
        >
          Sign In
        </button>
      </div>
    );
  }

  const activeList = tab === 'mine' ? tickets : giftedSent;

  return (
    <div className="mx-auto max-w-5xl px-4 pb-24 pt-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-neutral-200 pb-6 sm:flex-row sm:items-end dark:border-neutral-800">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-[#0A0A0B] dark:text-[#FAFAFA]">
            My Tickets
          </h1>
          <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
            Access your QR passes, tickets gifted by others, and live group chats once checked in.
          </p>
        </div>

        <div className="inline-flex rounded-xl bg-neutral-100 p-1 dark:bg-[#0F0F12]">
          <button
            type="button"
            onClick={() => setTab('mine')}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'mine'
                ? 'bg-white text-[#0A0A0B] shadow-sm dark:bg-[#1E1E24] dark:text-white'
                : 'text-neutral-600 dark:text-neutral-400'
            }`}
          >
            My Passes ({tickets.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('sent')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'sent'
                ? 'bg-white text-[#0A0A0B] shadow-sm dark:bg-[#1E1E24] dark:text-white'
                : 'text-neutral-600 dark:text-neutral-400'
            }`}
          >
            <Gift className="h-3.5 w-3.5 text-[#ED4400]" />
            Gifted by Me ({giftedSent.length})
          </button>
        </div>
      </div>

      {loading ? (
        <div className="py-20 text-center">
          <Loader2 className="mx-auto h-7 w-7 animate-spin text-[#ED4400]" />
        </div>
      ) : activeList.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-neutral-300 px-6 py-20 text-center dark:border-neutral-800">
          <Ticket className="mb-3 h-10 w-10 text-neutral-400" />
          <h2 className="text-lg font-bold text-[#0A0A0B] dark:text-white">
            {tab === 'mine' ? 'No tickets yet' : 'No gifts sent yet'}
          </h2>
          <p className="mt-1.5 max-w-sm text-sm text-neutral-500 dark:text-neutral-400">
            {tab === 'mine'
              ? 'Tickets you purchase or receive via email gift will appear right here with their live QR code.'
              : 'When you gift a ticket via email, you can track its delivery status here.'}
          </p>
          <button
            type="button"
            onClick={() => navigate({ name: 'home' })}
            className="mt-6 h-10 rounded-lg bg-[#ED4400] px-5 text-sm font-semibold text-white hover:bg-[#D63D00] cursor-pointer"
          >
            Explore Events
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {activeList.map((ticket) => {
            const ev = ticket.event;
            const chatUnlocked = Boolean(ticket.canChat);
            return (
              <div key={ticket.id} className="space-y-3">
                <TicketCardVisual
                  title={ev?.title || 'Event Pass'}
                  hostCompanyName={ev?.hostCompanyName || 'Gathr Host'}
                  hostLogoUrl={ev?.hostLogoUrl}
                  venueName={ev?.venueName || 'Venue'}
                  city={ev?.city || 'City'}
                  country={ev?.country || 'Country'}
                  sessionDate={ticket.sessionDate}
                  sessionTime={ticket.sessionTime}
                  sessionLabel={ticket.sessionLabel}
                  holderName={ticket.ownerName}
                  code={ticket.code}
                  status={ticket.status}
                  isGift={ticket.isGift}
                  giftedByName={ticket.giftedByName}
                  giftMessage={ticket.giftMessage}
                  ticketStyle={ev?.ticketStyle || DEFAULT_TICKET_STYLE}
                />

                <div className="flex flex-wrap items-center justify-between gap-3 px-1 text-xs text-neutral-600 dark:text-neutral-400">
                  <div className="flex flex-wrap items-center gap-x-2">
                    {tab === 'sent' ? (
                      <span>
                        Gifted to <strong className="text-[#0A0A0B] dark:text-white">{ticket.ownerName}</strong> ({ticket.ownerEmail})
                      </span>
                    ) : ticket.isGift && ticket.giftedByName ? (
                      <span>
                        Gifted by <strong className="text-[#0A0A0B] dark:text-white">{ticket.giftedByName}</strong>
                      </span>
                    ) : (
                      <span>Purchased on {new Date(ticket.createdAt).toLocaleDateString()}</span>
                    )}
                    {ticket.status === 'entered' && ticket.enteredAt && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-emerald-600 dark:text-emerald-400">
                          Entered at {new Date(ticket.enteredAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {ev && (
                      <button
                        type="button"
                        onClick={() => navigate({ name: 'event', eventId: ev.id })}
                        className="rounded-lg border border-neutral-200 px-3 py-1.5 font-medium text-[#0A0A0B] hover:bg-neutral-100 dark:border-neutral-800 dark:text-white dark:hover:bg-neutral-800 cursor-pointer"
                      >
                        Event Page
                      </button>
                    )}

                    {tab === 'mine' && ev && (
                      <button
                        type="button"
                        onClick={() => {
                          if (!chatUnlocked) {
                            pushToast(
                              'info',
                              'Have an organizer scan your ticket at entry to unlock the group chat.',
                            );
                            return;
                          }
                          setChatTarget({ eventId: ev.id, title: ev.title });
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold transition-colors cursor-pointer ${
                          chatUnlocked
                            ? 'bg-[#ED4400] text-white hover:bg-[#D63D00]'
                            : 'border border-neutral-200 text-neutral-500 dark:border-neutral-800 dark:text-neutral-400'
                        }`}
                      >
                        {chatUnlocked ? (
                          <MessageSquare className="h-3.5 w-3.5" />
                        ) : (
                          <Lock className="h-3.5 w-3.5" />
                        )}
                        {chatUnlocked ? 'Group Chat' : 'Chat Unlocks at Entry'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {chatTarget && (
        <EventGroupChat
          eventId={chatTarget.eventId}
          eventTitle={chatTarget.title}
          onClose={() => setChatTarget(null)}
        />
      )}
    </div>
  );
}
