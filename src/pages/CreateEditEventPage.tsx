import { ArrowLeft, ImagePlus, Loader2, Plus, Trash2, Upload, Video } from 'lucide-react';
import { type ChangeEvent, type FormEvent, useEffect, useState } from 'react';
import type { NavRoute } from '../components/Navbar.tsx';
import { TicketCardVisual } from '../components/TicketCardVisual.tsx';
import { api, extractErrorMessage, uploadMediaFile } from '../lib/api.ts';
import { useAuthStore, useToastStore } from '../store/useAppStore.ts';
import {
  DEFAULT_TICKET_STYLE,
  EVENT_CATEGORIES,
  type Coupon,
  type EventItem,
  type EventMediaItem,
  type EventSession,
  type TicketCustomization,
} from '../types.ts';

interface CreateEditEventPageProps {
  eventId?: string;
  navigate: (route: NavRoute) => void;
}

export function CreateEditEventPage({ eventId, navigate }: CreateEditEventPageProps) {
  const user = useAuthStore((s) => s.user);
  const pushToast = useToastStore((s) => s.push);
  const isEditing = Boolean(eventId);

  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Core details
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<string>(EVENT_CATEGORIES[0]);
  const [country, setCountry] = useState('');
  const [city, setCity] = useState('');
  const [venueName, setVenueName] = useState('');
  const [venueAddress, setVenueAddress] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');

  // Host
  const [hostCompanyName, setHostCompanyName] = useState('');
  const [hostLogoUrl, setHostLogoUrl] = useState('');

  // Media
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [media, setMedia] = useState<EventMediaItem[]>([]);

  // Sessions
  const [sessions, setSessions] = useState<EventSession[]>([
    { id: 'sess_1', date: '', startTime: '19:00', endTime: '22:00', label: 'Main Session' },
  ]);

  // Pricing & Capacity
  const [isFree, setIsFree] = useState(false);
  const [price, setPrice] = useState('25');
  const [currency, setCurrency] = useState('USD');
  const [limitCapacity, setLimitCapacity] = useState(true);
  const [totalCapacity, setTotalCapacity] = useState('200');
  const [showAvailability, setShowAvailability] = useState(true);
  const [isSponsored, setIsSponsored] = useState(false);

  // Coupons
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponType, setNewCouponType] = useState<'percent' | 'fixed'>('percent');
  const [newCouponValue, setNewCouponValue] = useState('15');
  const [newCouponMaxUses, setNewCouponMaxUses] = useState('');

  // Ticket Customizer
  const [ticketStyle, setTicketStyle] = useState<TicketCustomization>({ ...DEFAULT_TICKET_STYLE });

  useEffect(() => {
    if (!eventId) return;
    let active = true;
    setLoading(true);
    api
      .get<{ event: EventItem; isAdmin: boolean }>(`/events/${eventId}`)
      .then((res) => {
        if (!active) return;
        const ev = res.data.event;
        if (!res.data.isAdmin) {
          pushToast('error', 'You do not have admin access to edit this event.');
          navigate({ name: 'my-events' });
          return;
        }
        setTitle(ev.title);
        setDescription(ev.description);
        setCategory(ev.category);
        setCountry(ev.country);
        setCity(ev.city);
        setVenueName(ev.venueName);
        setVenueAddress(ev.venueAddress);
        setLatitude(ev.latitude !== undefined ? String(ev.latitude) : '');
        setLongitude(ev.longitude !== undefined ? String(ev.longitude) : '');
        setHostCompanyName(ev.hostCompanyName);
        setHostLogoUrl(ev.hostLogoUrl || '');
        setCoverImageUrl(ev.coverImageUrl);
        setMedia(ev.media || []);
        setSessions(ev.sessions.length > 0 ? ev.sessions : sessions);
        setIsFree(ev.isFree);
        setPrice(String(ev.price || 0));
        setCurrency(ev.currency || 'USD');
        setLimitCapacity(ev.totalCapacity !== null && ev.totalCapacity !== undefined);
        setTotalCapacity(ev.totalCapacity ? String(ev.totalCapacity) : '200');
        setShowAvailability(ev.showAvailability);
        setIsSponsored(ev.isSponsored);
        setCoupons(ev.coupons || []);
        setTicketStyle({ ...DEFAULT_TICKET_STYLE, ...ev.ticketStyle });
      })
      .catch((err) => {
        if (active) setError(extractErrorMessage(err, 'Failed to load event for editing.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId]);

  const handleUpload = async (
    file: File,
    fieldKey: string,
    onDone: (result: { url: string; type: 'image' | 'video' }) => void,
  ) => {
    setUploadingField(fieldKey);
    try {
      const result = await uploadMediaFile(file);
      onDone(result);
      pushToast('success', 'Media uploaded successfully.');
    } catch (err) {
      pushToast('error', extractErrorMessage(err, 'Upload failed.'));
    } finally {
      setUploadingField(null);
    }
  };

  const handleGalleryUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    for (const file of Array.from(files)) {
      await handleUpload(file, 'gallery', (res) => {
        setMedia((prev) => [
          ...prev,
          { id: `med_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, url: res.url, type: res.type },
        ]);
      });
    }
    e.target.value = '';
  };

  const addSession = () => {
    setSessions((prev) => [
      ...prev,
      {
        id: `sess_${Date.now()}`,
        date: prev[prev.length - 1]?.date || '',
        startTime: '19:00',
        endTime: '22:00',
        label: `Day ${prev.length + 1}`,
      },
    ]);
  };

  const addCoupon = () => {
    const code = newCouponCode.trim().toUpperCase();
    const val = Number(newCouponValue);
    if (!code || !Number.isFinite(val) || val <= 0) {
      pushToast('error', 'Enter a coupon code and positive discount value.');
      return;
    }
    if (coupons.some((c) => c.code.toUpperCase() === code)) {
      pushToast('error', 'A coupon with this code already exists.');
      return;
    }
    setCoupons((prev) => [
      ...prev,
      {
        code,
        discountType: newCouponType,
        discountValue: val,
        maxUses: newCouponMaxUses ? Number(newCouponMaxUses) : undefined,
        usedCount: 0,
        active: true,
      },
    ]);
    setNewCouponCode('');
    setNewCouponMaxUses('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!coverImageUrl.trim()) {
      setError('Please upload or provide a cover image URL.');
      return;
    }
    const validSessions = sessions.filter((s) => s.date.trim() && s.startTime.trim());
    if (validSessions.length === 0) {
      setError('Add at least one event date and start time.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        category,
        country: country.trim(),
        city: city.trim(),
        venueName: venueName.trim(),
        venueAddress: venueAddress.trim(),
        latitude: latitude.trim() ? Number(latitude) : undefined,
        longitude: longitude.trim() ? Number(longitude) : undefined,
        sessions: validSessions,
        coverImageUrl: coverImageUrl.trim(),
        media,
        hostCompanyName: hostCompanyName.trim(),
        hostLogoUrl: hostLogoUrl.trim() || undefined,
        isFree,
        price: isFree ? 0 : Math.max(0, Number(price) || 0),
        currency,
        totalCapacity: limitCapacity ? Math.max(1, Math.floor(Number(totalCapacity) || 1)) : null,
        showAvailability,
        isSponsored,
        coupons,
        ticketStyle: {
          ...ticketStyle,
          backgroundImageUrl: ticketStyle.backgroundImageUrl?.trim() || undefined,
        },
      };

      if (isEditing && eventId) {
        await api.put(`/events/${eventId}`, payload);
        pushToast('success', 'Event updated successfully.');
        navigate({ name: 'manage-event', eventId });
      } else {
        const res = await api.post<{ event: EventItem }>('/events', payload);
        pushToast('success', 'Event published!');
        navigate({ name: 'manage-event', eventId: res.data.event.id });
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not save event.'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-24 text-center">
        <Loader2 className="mx-auto h-7 w-7 animate-spin text-[#ED4400]" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pb-24 pt-6 sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={() => navigate(isEditing && eventId ? { name: 'manage-event', eventId } : { name: 'my-events' })}
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-neutral-600 hover:text-[#0A0A0B] dark:text-neutral-400 dark:hover:text-white cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" />
        Back
      </button>

      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-[#0A0A0B] dark:text-[#FAFAFA]">
          {isEditing ? 'Edit Event' : 'Create Event'}
        </h1>
        <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
          Configure event details, media gallery, pricing, coupon codes, and a customized QR ticket pass.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Section 1: Media Uploads */}
        <section className="rounded-2xl border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-[#0F0F12]">
          <h2 className="mb-4 text-lg font-bold text-[#0A0A0B] dark:text-white">
            01. Media Gallery
          </h2>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {/* Cover Image */}
            <div>
              <label className="mb-2 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                Cover Image *
              </label>
              <div className="space-y-2.5">
                {coverImageUrl && (
                  <img
                    src={coverImageUrl}
                    alt="Event cover preview"
                    referrerPolicy="no-referrer"
                    className="aspect-[16/9] w-full rounded-xl border border-neutral-200 object-cover dark:border-neutral-800"
                  />
                )}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={coverImageUrl}
                    onChange={(e) => setCoverImageUrl(e.target.value)}
                    placeholder="Paste image URL or upload"
                    className="h-10 flex-1 rounded-lg border border-neutral-200 bg-neutral-50 px-3 text-xs focus:border-[#ED4400] focus:outline-none dark:border-neutral-800 dark:bg-[#09090B] dark:text-white"
                  />
                  <label className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3 text-xs font-semibold hover:bg-neutral-100 dark:border-neutral-700 dark:bg-[#17171B] dark:text-white">
                    {uploadingField === 'cover' ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5 text-[#ED4400]" />
                    )}
                    Upload
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void handleUpload(file, 'cover', (r) => setCoverImageUrl(r.url));
                      }}
                    />
                  </label>
                </div>
              </div>
            </div>

            {/* Additional Images & Videos */}
            <div>
              <label className="mb-2 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                Additional Images &amp; Videos
              </label>
              <label className="flex h-28 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-neutral-300 bg-neutral-50/70 text-center hover:border-[#ED4400] dark:border-neutral-700 dark:bg-[#09090B]">
                {uploadingField === 'gallery' ? (
                  <Loader2 className="mb-1 h-5 w-5 animate-spin text-[#ED4400]" />
                ) : (
                  <ImagePlus className="mb-1 h-5 w-5 text-[#ED4400]" />
                )}
                <span className="text-xs font-medium text-neutral-700 dark:text-neutral-300">
                  Upload photos or videos (JPG, PNG, WebP, MP4, WebM)
                </span>
                <input
                  type="file"
                  multiple
                  accept="image/*,video/*"
                  className="sr-only"
                  onChange={handleGalleryUpload}
                />
              </label>

              {media.length > 0 && (
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {media.map((m) => (
                    <div
                      key={m.id}
                      className="group relative aspect-[4/3] overflow-hidden rounded-lg border border-neutral-200 dark:border-neutral-800"
                    >
                      {m.type === 'video' ? (
                        <div className="flex h-full w-full items-center justify-center bg-neutral-900 text-white">
                          <Video className="h-5 w-5" />
                        </div>
                      ) : (
                        <img
                          src={m.url}
                          alt="Gallery item"
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      )}
                      <button
                        type="button"
                        onClick={() => setMedia((prev) => prev.filter((x) => x.id !== m.id))}
                        className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-md bg-black/70 text-white opacity-90 hover:bg-red-600 cursor-pointer"
                        aria-label="Remove media"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Section 2: Event Details & Host */}
        <section className="rounded-2xl border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-[#0F0F12]">
          <h2 className="mb-4 text-lg font-bold text-[#0A0A0B] dark:text-white">
            02. Event Details &amp; Host
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                Event Title *
              </label>
              <input
                type="text"
                required
                minLength={3}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Global Design Summit 2026"
                className="h-10 w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3.5 text-sm focus:border-[#ED4400] focus:outline-none dark:border-neutral-800 dark:bg-[#09090B] dark:text-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                Description *
              </label>
              <textarea
                required
                minLength={10}
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Share what makes this event unforgettable..."
                className="w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-sm focus:border-[#ED4400] focus:outline-none dark:border-neutral-800 dark:bg-[#09090B] dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="h-10 w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3 text-sm focus:border-[#ED4400] focus:outline-none dark:border-neutral-800 dark:bg-[#09090B] dark:text-white"
              >
                {EVENT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end pb-1">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-neutral-700 dark:text-neutral-300">
                <input
                  type="checkbox"
                  checked={isSponsored}
                  onChange={(e) => setIsSponsored(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#ED4400]"
                />
                Mark as Sponsored Event
              </label>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                Country *
              </label>
              <input
                type="text"
                required
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="United Kingdom"
                className="h-10 w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3.5 text-sm focus:border-[#ED4400] focus:outline-none dark:border-neutral-800 dark:bg-[#09090B] dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                City *
              </label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="London"
                className="h-10 w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3.5 text-sm focus:border-[#ED4400] focus:outline-none dark:border-neutral-800 dark:bg-[#09090B] dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                Venue Name *
              </label>
              <input
                type="text"
                required
                value={venueName}
                onChange={(e) => setVenueName(e.target.value)}
                placeholder="Roundhouse Camden"
                className="h-10 w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3.5 text-sm focus:border-[#ED4400] focus:outline-none dark:border-neutral-800 dark:bg-[#09090B] dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                Venue Address *
              </label>
              <input
                type="text"
                required
                value={venueAddress}
                onChange={(e) => setVenueAddress(e.target.value)}
                placeholder="Chalk Farm Rd, NW1 8EH"
                className="h-10 w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3.5 text-sm focus:border-[#ED4400] focus:outline-none dark:border-neutral-800 dark:bg-[#09090B] dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-neutral-600 dark:text-neutral-400">
                Latitude (optional, for Near Me)
              </label>
              <input
                type="number"
                step="any"
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
                placeholder="51.5432"
                className="h-10 w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3.5 text-sm tabular-nums focus:border-[#ED4400] focus:outline-none dark:border-neutral-800 dark:bg-[#09090B] dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-neutral-600 dark:text-neutral-400">
                Longitude (optional, for Near Me)
              </label>
              <input
                type="number"
                step="any"
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
                placeholder="-0.1518"
                className="h-10 w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3.5 text-sm tabular-nums focus:border-[#ED4400] focus:outline-none dark:border-neutral-800 dark:bg-[#09090B] dark:text-white"
              />
            </div>

            {/* Host Company Name & Logo */}
            <div className="sm:col-span-2 grid grid-cols-1 gap-4 border-t border-neutral-200 pt-4 sm:grid-cols-2 dark:border-neutral-800">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                  Hosted By (Company Name) *
                </label>
                <input
                  type="text"
                  required
                  value={hostCompanyName}
                  onChange={(e) => setHostCompanyName(e.target.value)}
                  placeholder="Studio Meridian"
                  className="h-10 w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3.5 text-sm focus:border-[#ED4400] focus:outline-none dark:border-neutral-800 dark:bg-[#09090B] dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                  Host Logo (optional)
                </label>
                <div className="flex items-center gap-2">
                  {hostLogoUrl && (
                    <img
                      src={hostLogoUrl}
                      alt="Host logo"
                      referrerPolicy="no-referrer"
                      className="h-10 w-10 rounded-lg border border-neutral-200 object-cover dark:border-neutral-800"
                    />
                  )}
                  <input
                    type="text"
                    value={hostLogoUrl}
                    onChange={(e) => setHostLogoUrl(e.target.value)}
                    placeholder="Logo URL or upload"
                    className="h-10 flex-1 rounded-lg border border-neutral-200 bg-neutral-50 px-3 text-xs focus:border-[#ED4400] focus:outline-none dark:border-neutral-800 dark:bg-[#09090B] dark:text-white"
                  />
                  <label className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-neutral-300 px-3 text-xs font-semibold hover:bg-neutral-100 dark:border-neutral-700 dark:text-white dark:hover:bg-neutral-800">
                    {uploadingField === 'logo' ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5 text-[#ED4400]" />
                    )}
                    Upload
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void handleUpload(file, 'logo', (r) => setHostLogoUrl(r.url));
                      }}
                    />
                  </label>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: Multiple Dates & Times */}
        <section className="rounded-2xl border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-[#0F0F12]">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#0A0A0B] dark:text-white">
              03. Date &amp; Time Sessions
            </h2>
            <button
              type="button"
              onClick={addSession}
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-semibold hover:bg-neutral-100 dark:border-neutral-700 dark:text-white dark:hover:bg-neutral-800 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5 text-[#ED4400]" />
              Add Date
            </button>
          </div>

          <div className="space-y-3">
            {sessions.map((s, idx) => (
              <div
                key={s.id}
                className="grid grid-cols-1 gap-3 rounded-xl border border-neutral-200 bg-neutral-50/70 p-3.5 sm:grid-cols-[1fr_140px_110px_110px_auto] dark:border-neutral-800 dark:bg-[#09090B]"
              >
                <input
                  type="text"
                  value={s.label || ''}
                  onChange={(e) =>
                    setSessions((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, label: e.target.value } : item)),
                    )
                  }
                  placeholder="Label (e.g. Opening Night)"
                  className="h-9 rounded-lg border border-neutral-200 bg-white px-3 text-xs dark:border-neutral-800 dark:bg-[#0F0F12] dark:text-white"
                />
                <input
                  type="date"
                  required
                  value={s.date}
                  onChange={(e) =>
                    setSessions((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, date: e.target.value } : item)),
                    )
                  }
                  className="h-9 rounded-lg border border-neutral-200 bg-white px-2.5 text-xs tabular-nums dark:border-neutral-800 dark:bg-[#0F0F12] dark:text-white"
                />
                <input
                  type="time"
                  required
                  value={s.startTime}
                  onChange={(e) =>
                    setSessions((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, startTime: e.target.value } : item,
                      ),
                    )
                  }
                  className="h-9 rounded-lg border border-neutral-200 bg-white px-2.5 text-xs tabular-nums dark:border-neutral-800 dark:bg-[#0F0F12] dark:text-white"
                />
                <input
                  type="time"
                  value={s.endTime || ''}
                  onChange={(e) =>
                    setSessions((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, endTime: e.target.value } : item,
                      ),
                    )
                  }
                  className="h-9 rounded-lg border border-neutral-200 bg-white px-2.5 text-xs tabular-nums dark:border-neutral-800 dark:bg-[#0F0F12] dark:text-white"
                />
                <button
                  type="button"
                  disabled={sessions.length === 1}
                  onClick={() => setSessions((prev) => prev.filter((_, i) => i !== idx))}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-neutral-400 hover:bg-red-50 hover:text-red-500 disabled:opacity-30 dark:hover:bg-red-950/30 cursor-pointer"
                  aria-label="Remove session"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Section 4: Ticketing, Capacity & Coupons */}
        <section className="rounded-2xl border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-[#0F0F12]">
          <h2 className="mb-4 text-lg font-bold text-[#0A0A0B] dark:text-white">
            04. Pricing, Capacity &amp; Coupons
          </h2>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="space-y-3">
              <div className="flex items-center gap-4">
                <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold">
                  <input
                    type="radio"
                    checked={!isFree}
                    onChange={() => setIsFree(false)}
                    className="accent-[#ED4400]"
                  />
                  Paid Ticket
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold">
                  <input
                    type="radio"
                    checked={isFree}
                    onChange={() => setIsFree(true)}
                    className="accent-[#ED4400]"
                  />
                  Free Entry
                </label>
              </div>

              {!isFree && (
                <div className="flex gap-2">
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="h-10 w-24 rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 text-sm dark:border-neutral-800 dark:bg-[#09090B] dark:text-white"
                  >
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                    <option value="GBP">GBP</option>
                    <option value="CAD">CAD</option>
                    <option value="AUD">AUD</option>
                  </select>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="25.00"
                    className="h-10 flex-1 rounded-lg border border-neutral-200 bg-neutral-50 px-3 text-sm tabular-nums focus:border-[#ED4400] focus:outline-none dark:border-neutral-800 dark:bg-[#09090B] dark:text-white"
                  />
                </div>
              )}
            </div>

            <div className="space-y-3">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={limitCapacity}
                  onChange={(e) => setLimitCapacity(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#ED4400]"
                />
                Limit available tickets
              </label>

              {limitCapacity && (
                <input
                  type="number"
                  min="1"
                  value={totalCapacity}
                  onChange={(e) => setTotalCapacity(e.target.value)}
                  placeholder="200"
                  className="h-10 w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3 text-sm tabular-nums focus:border-[#ED4400] focus:outline-none dark:border-neutral-800 dark:bg-[#09090B] dark:text-white"
                />
              )}

              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-neutral-600 dark:text-neutral-400">
                <input
                  type="checkbox"
                  checked={showAvailability}
                  onChange={(e) => setShowAvailability(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#ED4400]"
                />
                Show remaining ticket count to attendees
              </label>
            </div>
          </div>

          {/* Coupon Manager */}
          {!isFree && (
            <div className="mt-6 border-t border-neutral-200 pt-5 dark:border-neutral-800">
              <h3 className="mb-3 text-sm font-bold text-[#0A0A0B] dark:text-white">
                Coupon Codes
              </h3>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_110px_100px_110px_auto]">
                <input
                  type="text"
                  value={newCouponCode}
                  onChange={(e) => setNewCouponCode(e.target.value.toUpperCase())}
                  placeholder="CODE (e.g. EARLY20)"
                  className="h-9 rounded-lg border border-neutral-200 bg-neutral-50 px-3 font-mono text-xs uppercase dark:border-neutral-800 dark:bg-[#09090B] dark:text-white"
                />
                <select
                  value={newCouponType}
                  onChange={(e) => setNewCouponType(e.target.value as 'percent' | 'fixed')}
                  className="h-9 rounded-lg border border-neutral-200 bg-neutral-50 px-2 text-xs dark:border-neutral-800 dark:bg-[#09090B] dark:text-white"
                >
                  <option value="percent">% Off</option>
                  <option value="fixed">{currency} Off</option>
                </select>
                <input
                  type="number"
                  min="1"
                  value={newCouponValue}
                  onChange={(e) => setNewCouponValue(e.target.value)}
                  placeholder="15"
                  className="h-9 rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 text-xs tabular-nums dark:border-neutral-800 dark:bg-[#09090B] dark:text-white"
                />
                <input
                  type="number"
                  min="1"
                  value={newCouponMaxUses}
                  onChange={(e) => setNewCouponMaxUses(e.target.value)}
                  placeholder="Max uses"
                  className="h-9 rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 text-xs tabular-nums dark:border-neutral-800 dark:bg-[#09090B] dark:text-white"
                />
                <button
                  type="button"
                  onClick={addCoupon}
                  className="h-9 rounded-lg bg-[#0A0A0B] px-3.5 text-xs font-semibold text-white hover:bg-neutral-800 dark:bg-white dark:text-[#0A0A0B] cursor-pointer"
                >
                  Add
                </button>
              </div>

              {coupons.length > 0 && (
                <div className="mt-3 divide-y divide-neutral-100 rounded-xl border border-neutral-200 dark:divide-neutral-800 dark:border-neutral-800">
                  {coupons.map((c) => (
                    <div key={c.code} className="flex items-center justify-between px-3.5 py-2.5 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-[#ED4400]">{c.code}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {c.discountType === 'percent'
                            ? `${c.discountValue}% off`
                            : `${currency} ${c.discountValue} off`}
                        </span>
                        {c.maxUses && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-neutral-500 tabular-nums">
                              {c.usedCount}/{c.maxUses} used
                            </span>
                          </>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setCoupons((prev) => prev.filter((x) => x.code !== c.code))}
                        className="text-neutral-400 hover:text-red-500 cursor-pointer"
                        aria-label={`Delete coupon ${c.code}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Section 5: Customize Ticket with Live Preview */}
        <section className="rounded-2xl border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-[#0F0F12]">
          <h2 className="mb-4 text-lg font-bold text-[#0A0A0B] dark:text-white">
            05. Customize Digital Ticket
          </h2>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[340px_1fr]">
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                  Layout Style
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['editorial', 'gradient', 'minimal', 'classic'] as const).map((style) => (
                    <button
                      key={style}
                      type="button"
                      onClick={() => setTicketStyle((prev) => ({ ...prev, layoutStyle: style }))}
                      className={`rounded-lg border py-2 text-xs font-semibold capitalize transition-colors cursor-pointer ${
                        ticketStyle.layoutStyle === style
                          ? 'border-[#ED4400] bg-[#ED4400]/10 text-[#ED4400]'
                          : 'border-neutral-200 text-neutral-600 dark:border-neutral-800 dark:text-neutral-400'
                      }`}
                    >
                      {style}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                  Background Image (optional)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={ticketStyle.backgroundImageUrl || ''}
                    onChange={(e) =>
                      setTicketStyle((prev) => ({ ...prev, backgroundImageUrl: e.target.value }))
                    }
                    placeholder="Image URL or upload"
                    className="h-9 flex-1 rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 text-xs dark:border-neutral-800 dark:bg-[#09090B] dark:text-white"
                  />
                  <label className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-neutral-300 px-2.5 text-xs font-semibold dark:border-neutral-700 dark:text-white">
                    {uploadingField === 'ticketBg' ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5 text-[#ED4400]" />
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          void handleUpload(file, 'ticketBg', (r) =>
                            setTicketStyle((prev) => ({ ...prev, backgroundImageUrl: r.url })),
                          );
                        }
                      }}
                    />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {[
                  { key: 'primaryColor', label: 'Primary BG' },
                  { key: 'accentColor', label: 'Accent Color' },
                  { key: 'textColor', label: 'Text Color' },
                  { key: 'qrForeground', label: 'QR Dots' },
                  { key: 'qrBackground', label: 'QR BG' },
                ].map((field) => (
                  <label key={field.key} className="block">
                    <span className="mb-1 block text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
                      {field.label}
                    </span>
                    <div className="flex items-center gap-2 rounded-lg border border-neutral-200 bg-neutral-50 p-1.5 dark:border-neutral-800 dark:bg-[#09090B]">
                      <input
                        type="color"
                        value={ticketStyle[field.key as keyof TicketCustomization] as string}
                        onChange={(e) =>
                          setTicketStyle((prev) => ({ ...prev, [field.key]: e.target.value }))
                        }
                        className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent p-0"
                      />
                      <span className="font-mono text-[11px] uppercase text-neutral-600 dark:text-neutral-400">
                        {ticketStyle[field.key as keyof TicketCustomization] as string}
                      </span>
                    </div>
                  </label>
                ))}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                  Tier Label
                </label>
                <input
                  type="text"
                  value={ticketStyle.tierLabel}
                  onChange={(e) =>
                    setTicketStyle((prev) => ({ ...prev, tierLabel: e.target.value }))
                  }
                  placeholder="General Admission"
                  className="h-9 w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3 text-xs dark:border-neutral-800 dark:bg-[#09090B] dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                  Footer Note
                </label>
                <input
                  type="text"
                  value={ticketStyle.customFooterNote || ''}
                  onChange={(e) =>
                    setTicketStyle((prev) => ({ ...prev, customFooterNote: e.target.value }))
                  }
                  placeholder="Present this QR code at entry."
                  className="h-9 w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3 text-xs dark:border-neutral-800 dark:bg-[#09090B] dark:text-white"
                />
              </div>
            </div>

            {/* Live Ticket Preview */}
            <div className="flex flex-col justify-center">
              <div className="mb-2 text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                Live Ticket Preview
              </div>
              <TicketCardVisual
                title={title || 'Your Event Title'}
                hostCompanyName={hostCompanyName || 'Your Company'}
                hostLogoUrl={hostLogoUrl || undefined}
                venueName={venueName || 'Venue Name'}
                city={city || 'City'}
                country={country || 'Country'}
                sessionDate={sessions[0]?.date || '2026-12-31'}
                sessionTime={sessions[0]?.startTime || '19:00'}
                sessionLabel={sessions[0]?.label}
                holderName={user?.name || 'Attendee Name'}
                code="GTH-PREV-8F4A92C1"
                ticketStyle={ticketStyle}
              />
            </div>
          </div>
        </section>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
          >
            {error}
          </div>
        )}

        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => navigate(isEditing && eventId ? { name: 'manage-event', eventId } : { name: 'my-events' })}
            className="h-11 rounded-lg border border-neutral-300 px-5 text-sm font-semibold text-[#0A0A0B] hover:bg-neutral-100 dark:border-neutral-700 dark:text-white dark:hover:bg-neutral-800 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#ED4400] px-7 text-sm font-semibold text-white transition-colors hover:bg-[#D63D00] disabled:opacity-50 cursor-pointer"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {isEditing ? 'Save Changes' : 'Publish Event'}
          </button>
        </div>
      </form>
    </div>
  );
}
