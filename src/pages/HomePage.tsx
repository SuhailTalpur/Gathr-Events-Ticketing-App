import {
  ArrowRight,
  Calendar,
  LocateFixed,
  MapPin,
  Plus,
  Search,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import type { NavRoute } from '../components/Navbar.tsx';
import { api } from '../lib/api.ts';
import { useAuthStore, useToastStore } from '../store/useAppStore.ts';
import { EVENT_CATEGORIES, type EventItem } from '../types.ts';

interface HomePageProps {
  navigate: (route: NavRoute) => void;
}

type DiscoveryTab = 'all' | 'trending' | 'nearme' | 'sponsored';

export function HomePage({ navigate }: HomePageProps) {
  const { user, openAuthModal } = useAuthStore();
  const pushToast = useToastStore((s) => s.push);

  const [events, setEvents] = useState<EventItem[]>([]);
  const [countries, setCountries] = useState<string[]>([]);
  const [cities, setCities] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const [tab, setTab] = useState<DiscoveryTab>('all');
  const [search, setSearch] = useState('');
  const [country, setCountry] = useState('');
  const [city, setCity] = useState('');
  const [category, setCategory] = useState('all');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string | number> = { tab };
      if (search.trim()) params['q'] = search.trim();
      if (country) params['country'] = country;
      if (city) params['city'] = city;
      if (category && category !== 'all') params['category'] = category;
      if (tab === 'nearme' && coords) {
        params['lat'] = coords.lat;
        params['lng'] = coords.lng;
      }
      const res = await api.get<{
        events: EventItem[];
        facets: { countries: string[]; cities: string[]; categories: string[] };
      }>('/events', { params });
      setEvents(res.data.events);
      setCountries(res.data.facets.countries);
      setCities(res.data.facets.cities);
    } catch {
      pushToast('error', 'Could not load events right now.');
    } finally {
      setLoading(false);
    }
  }, [tab, search, country, city, category, coords, pushToast]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchEvents();
    }, 180);
    return () => window.clearTimeout(timer);
  }, [fetchEvents]);

  const handleNearMe = () => {
    if (!navigator.geolocation) {
      pushToast('error', 'Geolocation is not supported in this browser.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setTab('nearme');
        setLocating(false);
      },
      () => {
        setLocating(false);
        pushToast('info', 'Location permission denied. Filter by country and city instead.');
      },
    );
  };

  const handleCreateClick = () => {
    if (!user) {
      openAuthModal('Sign in to create and publish your event.');
      return;
    }
    navigate({ name: 'create-event' });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6 lg:px-8">
      {/* Editorial Hero */}
      <section className="mb-10 flex flex-col justify-between gap-6 border-b border-neutral-200 pb-10 lg:flex-row lg:items-end dark:border-neutral-800">
        <div className="max-w-2xl">
          <h1 className="text-balance text-4xl font-bold tracking-tight text-[#0A0A0B] sm:text-5xl dark:text-[#FAFAFA]">
            Where live moments{' '}
            <span className="text-[#ED4400]">come together</span>
          </h1>
          <p className="mt-3 text-base leading-relaxed text-neutral-600 dark:text-neutral-400">
            Discover curated events worldwide, purchase or gift custom digital passes, verify entry with QR codes, and join real-time group chats once you arrive.
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <button
            type="button"
            onClick={handleCreateClick}
            className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#ED4400] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#D63D00] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Create Event
          </button>
        </div>
      </section>

      {/* Filter & Discovery Bar */}
      <section className="mb-8 space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Segmented Discovery Tabs */}
          <div className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-neutral-100 p-1 dark:bg-[#0F0F12]">
            {(
              [
                { id: 'all', label: 'All Events' },
                { id: 'trending', label: 'Trending', icon: TrendingUp },
                { id: 'sponsored', label: 'Sponsored', icon: Sparkles },
              ] as const
            ).map((item) => {
              const Icon = 'icon' in item ? item.icon : null;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    tab === item.id
                      ? 'bg-white text-[#0A0A0B] shadow-sm dark:bg-[#1C1C21] dark:text-[#FAFAFA]'
                      : 'text-neutral-600 hover:text-[#0A0A0B] dark:text-neutral-400 dark:hover:text-white'
                  }`}
                >
                  {Icon && <Icon className="h-3.5 w-3.5 text-[#ED4400]" />}
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={handleNearMe}
              disabled={locating}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === 'nearme'
                  ? 'bg-white text-[#0A0A0B] shadow-sm dark:bg-[#1C1C21] dark:text-[#FAFAFA]'
                  : 'text-neutral-600 hover:text-[#0A0A0B] dark:text-neutral-400 dark:hover:text-white'
              }`}
            >
              <LocateFixed className="h-3.5 w-3.5 text-[#ED4400]" />
              {locating ? 'Locating...' : 'Near Me'}
            </button>
          </div>

          {/* Search Input */}
          <div className="relative w-full lg:w-80">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search events, venues, hosts..."
              className="h-10 w-full rounded-lg border border-neutral-200 bg-white pl-10 pr-4 text-sm text-[#0A0A0B] placeholder:text-neutral-400 focus:border-[#ED4400] focus:outline-none focus:ring-2 focus:ring-[#ED4400]/20 dark:border-neutral-800 dark:bg-[#0F0F12] dark:text-[#FAFAFA]"
            />
          </div>
        </div>

        {/* Country, City, Category Dropdowns */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:max-w-3xl">
          <select
            value={country}
            onChange={(e) => {
              setCountry(e.target.value);
              setCity('');
            }}
            aria-label="Filter by country"
            className="h-10 rounded-lg border border-neutral-200 bg-white px-3 text-sm text-[#0A0A0B] focus:border-[#ED4400] focus:outline-none dark:border-neutral-800 dark:bg-[#0F0F12] dark:text-[#FAFAFA]"
          >
            <option value="">All Countries</option>
            {countries.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={city}
            onChange={(e) => setCity(e.target.value)}
            aria-label="Filter by city"
            className="h-10 rounded-lg border border-neutral-200 bg-white px-3 text-sm text-[#0A0A0B] focus:border-[#ED4400] focus:outline-none dark:border-neutral-800 dark:bg-[#0F0F12] dark:text-[#FAFAFA]"
          >
            <option value="">All Cities</option>
            {cities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Filter by category"
            className="h-10 rounded-lg border border-neutral-200 bg-white px-3 text-sm text-[#0A0A0B] focus:border-[#ED4400] focus:outline-none dark:border-neutral-800 dark:bg-[#0F0F12] dark:text-[#FAFAFA]"
          >
            <option value="all">All Categories</option>
            {EVENT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Event Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-50 dark:border-neutral-800 dark:bg-[#0F0F12]"
            >
              <div className="aspect-[16/10] animate-pulse bg-neutral-200 dark:bg-neutral-800" />
              <div className="space-y-3 p-5">
                <div className="h-3 w-1/3 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
                <div className="h-5 w-4/5 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
                <div className="h-3 w-2/3 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
              </div>
            </div>
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-neutral-300 bg-neutral-50/50 px-6 py-20 text-center dark:border-neutral-800 dark:bg-[#0F0F12]/50">
          <img
            src="/assets/aistudio/GathrLogo_bc1da227.png"
            alt="Gathr"
            referrerPolicy="no-referrer"
            className="mb-4 h-12 w-12 rounded-xl object-contain opacity-90"
          />
          <h2 className="text-xl font-bold text-[#0A0A0B] dark:text-[#FAFAFA]">
            {search || country || city || category !== 'all' || tab === 'sponsored'
              ? 'No matching events found'
              : 'No events published yet'}
          </h2>
          <p className="mt-2 max-w-md text-sm text-neutral-600 dark:text-neutral-400">
            {search || country || city || category !== 'all' || tab === 'sponsored'
              ? 'Try clearing your filters or search query to explore other live events.'
              : 'Host your first live gathering with custom digital QR tickets, coupons, gifting, and real-time attendee chat.'}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {(search || country || city || category !== 'all' || tab !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setCountry('');
                  setCity('');
                  setCategory('all');
                  setTab('all');
                }}
                className="h-10 rounded-lg border border-neutral-300 px-4 text-sm font-medium text-[#0A0A0B] hover:bg-neutral-100 dark:border-neutral-700 dark:text-white dark:hover:bg-neutral-800 cursor-pointer"
              >
                Reset Filters
              </button>
            )}
            <button
              type="button"
              onClick={handleCreateClick}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#ED4400] px-5 text-sm font-semibold text-white hover:bg-[#D63D00] cursor-pointer"
            >
              Create First Event
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => {
            const firstSession = event.sessions[0];
            return (
              <article
                key={event.id}
                onClick={() => navigate({ name: 'event', eventId: event.id })}
                className="group flex flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white transition-all duration-200 hover:border-[#ED4400]/50 hover:shadow-lg dark:border-neutral-800 dark:bg-[#0F0F12] dark:hover:border-[#ED4400]/50 cursor-pointer"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-neutral-100 dark:bg-neutral-900">
                  <img
                    src={event.coverImageUrl}
                    alt={event.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/70 via-black/25 to-transparent" />
                  <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between text-xs font-medium text-white">
                    <span>{event.isSponsored ? 'Sponsored' : event.category}</span>
                    <span className="tabular-nums font-semibold">
                      {event.isFree ? 'Free Entry' : `${event.currency} ${event.price.toFixed(2)}`}
                    </span>
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <div className="mb-1.5 flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                    <span>{event.category}</span>
                    {firstSession && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{firstSession.date}</span>
                      </>
                    )}
                  </div>

                  <h2 className="text-xl font-bold leading-snug text-[#0A0A0B] transition-colors group-hover:text-[#ED4400] dark:text-[#FAFAFA] line-clamp-2">
                    {event.title}
                  </h2>

                  <div className="mt-2.5 flex items-center gap-1.5 text-xs text-neutral-600 dark:text-neutral-400">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[#ED4400]" />
                    <span className="truncate">
                      {event.venueName} · {event.city}, {event.country}
                    </span>
                  </div>

                  {firstSession && (
                    <div className="pb-2 mt-1.5 flex items-center gap-1.5 text-xs text-neutral-600 dark:text-neutral-400">
                      <Calendar className="h-3.5 w-3.5 shrink-0 text-neutral-400" />
                      <span className="tabular-nums">
                        {firstSession.startTime}
                        {event.sessions.length > 1 ? ` · +${event.sessions.length - 1} more dates` : ''}
                      </span>
                    </div>
                  )}

                  <div className="mt-auto flex items-center justify-between gap-2 border-t border-neutral-100 pt-4 text-xs dark:border-neutral-800/80">
                    <div className="flex items-center gap-2 min-w-0">
                      {event.hostLogoUrl ? (
                        <img
                          src={event.hostLogoUrl}
                          alt={event.hostCompanyName}
                          referrerPolicy="no-referrer"
                          className="h-5 w-5 rounded object-cover shrink-0"
                        />
                      ) : (
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-neutral-100 text-[10px] font-bold text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
                          {event.hostCompanyName.slice(0, 1).toUpperCase()}
                        </span>
                      )}
                      <span className="truncate text-neutral-600 dark:text-neutral-400">
                        {event.hostCompanyName}
                      </span>
                    </div>

                    {event.showAvailability && event.availableTickets !== null && (
                      <span className="shrink-0 tabular-nums font-medium text-neutral-500 dark:text-neutral-400">
                        {event.availableTickets > 0
                          ? `${event.availableTickets} left`
                          : 'Sold out'}
                      </span>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
