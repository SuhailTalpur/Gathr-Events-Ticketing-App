import { LogOut, Menu, Moon, Sun, Ticket, User as UserIcon, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api.ts';
import { disconnectSocket } from '../lib/socket.ts';
import { useAuthStore, useThemeStore, useToastStore } from '../store/useAppStore.ts';

export type NavRoute =
  | { name: 'home' }
  | { name: 'event'; eventId: string }
  | { name: 'checkout'; eventId: string; mode: 'buy' | 'gift'; coupon?: string }
  | { name: 'checkout-success'; sessionId?: string; orderId?: string }
  | { name: 'checkout-cancel'; orderId?: string }
  | { name: 'tickets' }
  | { name: 'my-events' }
  | { name: 'create-event' }
  | { name: 'edit-event'; eventId: string }
  | { name: 'manage-event'; eventId: string };

interface NavbarProps {
  route: NavRoute;
  navigate: (next: NavRoute) => void;
}

export function Navbar({ route, navigate }: NavbarProps) {
  const { user, openAuthModal, clearSession } = useAuthStore();
  const { mode, toggleMode } = useThemeStore();
  const pushToast = useToastStore((s) => s.push);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Clear local session regardless
    }
    disconnectSocket();
    clearSession();
    setMenuOpen(false);
    setMobileOpen(false);
    pushToast('info', 'Signed out of Gathr.');
    navigate({ name: 'home' });
  };

  const handleProtectedNav = (target: NavRoute, label: string) => {
    setMobileOpen(false);
    if (!user && (target.name === 'tickets' || target.name === 'my-events' || target.name === 'create-event')) {
      openAuthModal(`Sign in to access ${label}.`);
      return;
    }
    navigate(target);
  };

  const isActive = (name: string) => {
    if (name === 'home') return route.name === 'home' || route.name === 'event' || route.name === 'checkout';
    if (name === 'my-events') {
      return (
        route.name === 'my-events' ||
        route.name === 'create-event' ||
        route.name === 'edit-event' ||
        route.name === 'manage-event'
      );
    }
    return route.name === name;
  };

  return (
    <header className="sticky top-0 z-40 border-b border-neutral-200/80 bg-white/85 backdrop-blur-xl transition-colors dark:border-neutral-800/80 dark:bg-[#050506]/85">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand Logo + Turquoise BC Wordmark */}
        <button
          type="button"
          onClick={() => {
            setMobileOpen(false);
            navigate({ name: 'home' });
          }}
          className="flex shrink-0 items-center gap-2.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ED4400] rounded-lg"
          aria-label="Gathr Home"
        >
          <img
            src="/assets/images/GathrLogo_bc1da227.png"
            alt="Gathr"
            referrerPolicy="no-referrer"
            className="h-8 w-8 rounded-lg object-contain"
          />
          <span className="font-brand text-[22px] font-bold tracking-tight text-[#0A0A0B] dark:text-[#FAFAFA]">
            Gathr
          </span>
        </button>

        {/* Zone 2: Single-line navigation links */}
        <nav className="hidden items-center gap-7 md:flex" aria-label="Primary navigation">
          <button
            type="button"
            onClick={() => navigate({ name: 'home' })}
            className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              isActive('home')
                ? 'text-[#ED4400]'
                : 'text-neutral-600 hover:text-[#0A0A0B] dark:text-neutral-400 dark:hover:text-[#FAFAFA]'
            }`}
          >
            Discover
            {isActive('home') && (
              <span className="absolute inset-x-0 -bottom-[21px] h-[2px] bg-[#ED4400]" />
            )}
          </button>
          <button
            type="button"
            onClick={() => handleProtectedNav({ name: 'tickets' }, 'My Tickets')}
            className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              isActive('tickets')
                ? 'text-[#ED4400]'
                : 'text-neutral-600 hover:text-[#0A0A0B] dark:text-neutral-400 dark:hover:text-[#FAFAFA]'
            }`}
          >
            My Tickets
            {isActive('tickets') && (
              <span className="absolute inset-x-0 -bottom-[21px] h-[2px] bg-[#ED4400]" />
            )}
          </button>
          <button
            type="button"
            onClick={() => handleProtectedNav({ name: 'my-events' }, 'My Events')}
            className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              isActive('my-events')
                ? 'text-[#ED4400]'
                : 'text-neutral-600 hover:text-[#0A0A0B] dark:text-neutral-400 dark:hover:text-[#FAFAFA]'
            }`}
          >
            My Events
            {isActive('my-events') && (
              <span className="absolute inset-x-0 -bottom-[21px] h-[2px] bg-[#ED4400]" />
            )}
          </button>
        </nav>

        {/* Zone 3: Theme Toggle + Primary Action */}
        <div className="flex shrink-0 items-center gap-2.5">
          <button
            type="button"
            onClick={toggleMode}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-neutral-200 text-neutral-700 transition-colors hover:border-neutral-300 hover:bg-neutral-100 dark:border-neutral-800 dark:text-neutral-300 dark:hover:border-neutral-700 dark:hover:bg-neutral-900 cursor-pointer"
            aria-label={mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {mode === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {user ? (
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                className="flex h-9 items-center gap-2 rounded-lg border border-neutral-200 bg-white px-2.5 text-sm font-medium text-[#0A0A0B] transition-colors hover:border-neutral-300 dark:border-neutral-800 dark:bg-[#0F0F12] dark:text-[#FAFAFA] dark:hover:border-neutral-700 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.name}
                    referrerPolicy="no-referrer"
                    className="h-5 w-5 rounded-full object-cover"
                  />
                ) : (
                  <UserIcon className="h-4 w-4 text-[#ED4400]" />
                )}
                <span className="max-w-[110px] truncate hidden sm:inline">{user.name}</span>
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-xl border border-neutral-200 bg-white p-1.5 shadow-xl dark:border-neutral-800 dark:bg-[#0F0F12]">
                  <div className="border-b border-neutral-100 px-3 py-2 dark:border-neutral-800">
                    <div className="truncate text-sm font-semibold text-[#0A0A0B] dark:text-[#FAFAFA]">
                      {user.name}
                    </div>
                    <div className="truncate text-xs text-neutral-500 dark:text-neutral-400">
                      {user.email}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      navigate({ name: 'tickets' });
                    }}
                    className="mt-1 flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-neutral-700 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800/70 cursor-pointer"
                  >
                    <Ticket className="h-4 w-4 text-neutral-500" />
                    My Tickets
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      navigate({ name: 'create-event' });
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-neutral-700 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800/70 cursor-pointer"
                  >
                    <UserIcon className="h-4 w-4 text-neutral-500" />
                    Host an Event
                  </button>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30 cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal()}
              className="h-9 rounded-lg bg-[#ED4400] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#D63D00] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign In
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-200 text-neutral-700 md:hidden dark:border-neutral-800 dark:text-neutral-300 cursor-pointer"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="border-t border-neutral-200 bg-white px-4 py-3 md:hidden dark:border-neutral-800 dark:bg-[#050506]">
          <div className="flex flex-col gap-1">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                navigate({ name: 'home' });
              }}
              className={`rounded-lg px-3 py-2.5 text-left text-sm font-medium ${
                isActive('home')
                  ? 'bg-[#ED4400]/10 text-[#ED4400]'
                  : 'text-neutral-700 dark:text-neutral-300'
              }`}
            >
              Discover Events
            </button>
            <button
              type="button"
              onClick={() => handleProtectedNav({ name: 'tickets' }, 'My Tickets')}
              className={`rounded-lg px-3 py-2.5 text-left text-sm font-medium ${
                isActive('tickets')
                  ? 'bg-[#ED4400]/10 text-[#ED4400]'
                  : 'text-neutral-700 dark:text-neutral-300'
              }`}
            >
              My Tickets
            </button>
            <button
              type="button"
              onClick={() => handleProtectedNav({ name: 'my-events' }, 'My Events')}
              className={`rounded-lg px-3 py-2.5 text-left text-sm font-medium ${
                isActive('my-events')
                  ? 'bg-[#ED4400]/10 text-[#ED4400]'
                  : 'text-neutral-700 dark:text-neutral-300'
              }`}
            >
              My Events
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
