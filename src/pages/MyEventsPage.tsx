import { Calendar, Loader2, MapPin, Plus, QrCode, Settings } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { NavRoute } from '../components/Navbar.tsx';
import { api } from '../lib/api.ts';
import { useAuthStore, useToastStore } from '../store/useAppStore.ts';
import type { EventItem } from '../types.ts';

interface MyEventsPageProps {
  navigate: (route: NavRoute) => void;
}

export function MyEventsPage({ navigate }: MyEventsPageProps) {
  const { user, openAuthModal } = useAuthStore();
  const pushToast = useToastStore((s) => s.push);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    api
      .get<{ events: EventItem[] }>('/events/mine')
      .then((res) => {
        if (active) setEvents(res.data.events);
      })
      .catch(() => {
        if (active) pushToast('error', 'Could not load your events.');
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
        <Calendar className="mx-auto h-10 w-10 text-[#ED4400]" />
        <h1 className="mt-4 text-2xl font-bold text-[#0A0A0B] dark:text-white">My Events</h1>
        <p className="mt-2 text-sm text-neutral-500">
          Sign in to create events, customize tickets, scan entries, and manage admins.
        </p>
        <button
          type="button"
          onClick={() => openAuthModal('Sign in to manage your events.')}
          className="mt-6 h-10 rounded-lg bg-[#ED4400] px-5 text-sm font-semibold text-white cursor-pointer"
        >
          Sign In
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pb-24 pt-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-neutral-200 pb-6 sm:flex-row sm:items-end dark:border-neutral-800">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-[#0A0A0B] dark:text-[#FAFAFA]">
            My Events
          </h1>
          <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
            Create events, customize QR tickets, scan entries, view buyers, and add team admins.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate({ name: 'create-event' })}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#ED4400] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#D63D00] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Create Event
        </button>
      </div>

      {loading ? (
        <div className="py-20 text-center">
          <Loader2 className="mx-auto h-7 w-7 animate-spin text-[#ED4400]" />
        </div>
      ) : events.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-neutral-300 px-6 py-20 text-center dark:border-neutral-800">
          <QrCode className="mb-3 h-10 w-10 text-neutral-400" />
          <h2 className="text-lg font-bold text-[#0A0A0B] dark:text-white">
            No created events yet
          </h2>
          <p className="mt-1.5 max-w-md text-sm text-neutral-500 dark:text-neutral-400">
            Launch your first event with custom media, multiple sessions, branded QR tickets, and instant entry scanning.
          </p>
          <button
            type="button"
            onClick={() => navigate({ name: 'create-event' })}
            className="mt-6 inline-flex h-10 items-center gap-2 rounded-lg bg-[#ED4400] px-5 text-sm font-semibold text-white hover:bg-[#D63D00] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Create Your First Event
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {events.map((ev) => (
            <div
              key={ev.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-[#0F0F12]"
            >
              <div className="flex gap-4 p-5">
                <img
                  src={ev.coverImageUrl}
                  alt={ev.title}
                  referrerPolicy="no-referrer"
                  className="h-24 w-24 shrink-0 rounded-xl object-cover"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                    <span>{ev.isCreator ? 'Creator' : 'Admin'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{ev.category}</span>
                  </div>
                  <h2 className="mt-1 truncate text-lg font-bold text-[#0A0A0B] dark:text-white">
                    {ev.title}
                  </h2>
                  <div className="mt-1 flex items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[#ED4400]" />
                    <span className="truncate">
                      {ev.venueName} · {ev.city}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center gap-3 text-xs tabular-nums text-neutral-600 dark:text-neutral-300">
                    <span>
                      <strong>{ev.soldCount ?? 0}</strong> sold
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {ev.isFree ? 'Free' : `${ev.currency} ${ev.price.toFixed(2)}`}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{ev.totalCapacity === null ? 'Unlimited cap' : `${ev.totalCapacity} cap`}</span>
                  </div>
                </div>
              </div>

              <div className="mt-auto flex items-center justify-end gap-2 border-t border-neutral-100 bg-neutral-50/70 px-5 py-3 dark:border-neutral-800 dark:bg-[#09090B]">
                <button
                  type="button"
                  onClick={() => navigate({ name: 'edit-event', eventId: ev.id })}
                  className="h-9 rounded-lg border border-neutral-200 bg-white px-3.5 text-xs font-semibold text-[#0A0A0B] hover:bg-neutral-100 dark:border-neutral-700 dark:bg-[#17171B] dark:text-white dark:hover:bg-[#222228] cursor-pointer"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => navigate({ name: 'manage-event', eventId: ev.id })}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#ED4400] px-4 text-xs font-semibold text-white hover:bg-[#D63D00] cursor-pointer"
                >
                  <Settings className="h-3.5 w-3.5" />
                  Open Console
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
