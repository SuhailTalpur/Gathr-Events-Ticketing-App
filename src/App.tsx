import { useCallback, useEffect, useState } from 'react';
import { AuthModal } from './components/AuthModal.tsx';
import { Navbar, type NavRoute } from './components/Navbar.tsx';
import { Toasts } from './components/Toasts.tsx';
import { api } from './lib/api.ts';
import { CheckoutPage } from './pages/CheckoutPage.tsx';
import { CheckoutCancelPage, CheckoutSuccessPage } from './pages/CheckoutStatusPages.tsx';
import { CreateEditEventPage } from './pages/CreateEditEventPage.tsx';
import { EventDetailPage } from './pages/EventDetailPage.tsx';
import { EventManagePage } from './pages/EventManagePage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { MyEventsPage } from './pages/MyEventsPage.tsx';
import { MyTicketsPage } from './pages/MyTicketsPage.tsx';
import { useAuthStore, useConfigStore, useThemeStore } from './store/useAppStore.ts';
import type { AppConfig, User } from './types.ts';

function parseLocationRoute(): NavRoute {
  const { pathname, search } = window.location;
  const params = new URLSearchParams(search);

  if (pathname === '/checkout/success') {
    return {
      name: 'checkout-success',
      sessionId: params.get('session_id') || undefined,
      orderId: params.get('order_id') || undefined,
    };
  }
  if (pathname === '/checkout/cancel') {
    return {
      name: 'checkout-cancel',
      orderId: params.get('order_id') || undefined,
    };
  }
  if (pathname === '/tickets') return { name: 'tickets' };
  if (pathname === '/my-events') return { name: 'my-events' };
  if (pathname === '/events/new') return { name: 'create-event' };

  const editMatch = pathname.match(/^\/events\/([^/]+)\/edit$/);
  if (editMatch) return { name: 'edit-event', eventId: editMatch[1] };

  const manageMatch = pathname.match(/^\/events\/([^/]+)\/manage$/);
  if (manageMatch) return { name: 'manage-event', eventId: manageMatch[1] };

  const checkoutMatch = pathname.match(/^\/events\/([^/]+)\/checkout$/);
  if (checkoutMatch) {
    return {
      name: 'checkout',
      eventId: checkoutMatch[1],
      mode: params.get('mode') === 'gift' ? 'gift' : 'buy',
      coupon: params.get('coupon') || undefined,
    };
  }

  const eventMatch = pathname.match(/^\/events\/([^/]+)$/);
  if (eventMatch) return { name: 'event', eventId: eventMatch[1] };

  return { name: 'home' };
}

function routeToPath(route: NavRoute): string {
  switch (route.name) {
    case 'home':
      return '/';
    case 'event':
      return `/events/${route.eventId}`;
    case 'checkout': {
      const sp = new URLSearchParams();
      if (route.mode === 'gift') sp.set('mode', 'gift');
      if (route.coupon) sp.set('coupon', route.coupon);
      const qs = sp.toString();
      return `/events/${route.eventId}/checkout${qs ? `?${qs}` : ''}`;
    }
    case 'checkout-success': {
      const sp = new URLSearchParams();
      if (route.sessionId) sp.set('session_id', route.sessionId);
      if (route.orderId) sp.set('order_id', route.orderId);
      const qs = sp.toString();
      return `/checkout/success${qs ? `?${qs}` : ''}`;
    }
    case 'checkout-cancel': {
      const sp = new URLSearchParams();
      if (route.orderId) sp.set('order_id', route.orderId);
      const qs = sp.toString();
      return `/checkout/cancel${qs ? `?${qs}` : ''}`;
    }
    case 'tickets':
      return '/tickets';
    case 'my-events':
      return '/my-events';
    case 'create-event':
      return '/events/new';
    case 'edit-event':
      return `/events/${route.eventId}/edit`;
    case 'manage-event':
      return `/events/${route.eventId}/manage`;
  }
}

export default function App() {
  const initTheme = useThemeStore((s) => s.initTheme);
  const setSession = useAuthStore((s) => s.setSession);
  const clearSession = useAuthStore((s) => s.clearSession);
  const setConfig = useConfigStore((s) => s.setConfig);

  const [route, setRoute] = useState<NavRoute>(() => parseLocationRoute());

  const navigate = useCallback((next: NavRoute) => {
    const nextPath = routeToPath(next);
    if (window.location.pathname + window.location.search !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    initTheme();

    const onPopState = () => {
      setRoute(parseLocationRoute());
    };
    window.addEventListener('popstate', onPopState);

    api
      .get<AppConfig>('/config')
      .then((res) => setConfig(res.data))
      .catch(() => {
        // Leave defaults
      });

    api
      .get<{ user: User | null; token: string | null }>('/auth/me')
      .then((res) => {
        if (res.data.user && res.data.token) {
          setSession(res.data.user, res.data.token);
        } else {
          clearSession();
        }
      })
      .catch(() => clearSession());

    return () => {
      window.removeEventListener('popstate', onPopState);
    };
  }, [clearSession, initTheme, setConfig, setSession]);

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#0A0A0B] transition-colors dark:bg-[#050506] dark:text-[#FAFAFA]">
      <Navbar route={route} navigate={navigate} />

      <main className="flex-1">
        {route.name === 'home' && <HomePage navigate={navigate} />}
        {route.name === 'event' && (
          <EventDetailPage eventId={route.eventId} navigate={navigate} />
        )}
        {route.name === 'checkout' && (
          <CheckoutPage
            eventId={route.eventId}
            initialMode={route.mode}
            initialCoupon={route.coupon}
            navigate={navigate}
          />
        )}
        {route.name === 'checkout-success' && (
          <CheckoutSuccessPage
            sessionId={route.sessionId}
            orderId={route.orderId}
            navigate={navigate}
          />
        )}
        {route.name === 'checkout-cancel' && (
          <CheckoutCancelPage orderId={route.orderId} navigate={navigate} />
        )}
        {route.name === 'tickets' && <MyTicketsPage navigate={navigate} />}
        {route.name === 'my-events' && <MyEventsPage navigate={navigate} />}
        {route.name === 'create-event' && <CreateEditEventPage navigate={navigate} />}
        {route.name === 'edit-event' && (
          <CreateEditEventPage eventId={route.eventId} navigate={navigate} />
        )}
        {route.name === 'manage-event' && (
          <EventManagePage eventId={route.eventId} navigate={navigate} />
        )}
      </main>

      <footer className="border-t border-neutral-200/80 py-8 dark:border-neutral-800/80">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-xs text-neutral-500 sm:flex-row sm:px-6 lg:px-8 dark:text-neutral-400">
          <div className="flex items-center gap-2">
            <img
              src="/assets/images/GathrLogo_bc1da227.png"
              alt="Gathr"
              referrerPolicy="no-referrer"
              className="h-5 w-5 rounded object-contain"
            />
            <span className="font-brand text-sm font-bold text-[#0A0A0B] dark:text-white">
              Gathr
            </span>
            <span aria-hidden="true">·</span>
            <span>© {new Date().getFullYear()} Gathr Events</span>
          </div>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => navigate({ name: 'home' })}
              className="hover:text-[#0A0A0B] dark:hover:text-white cursor-pointer"
            >
              Discover
            </button>
            <button
              type="button"
              onClick={() => navigate({ name: 'tickets' })}
              className="hover:text-[#0A0A0B] dark:hover:text-white cursor-pointer"
            >
              My Tickets
            </button>
            <button
              type="button"
              onClick={() => navigate({ name: 'my-events' })}
              className="hover:text-[#0A0A0B] dark:hover:text-white cursor-pointer"
            >
              My Events
            </button>
          </div>
        </div>
      </footer>

      <AuthModal />
      <Toasts />
    </div>
  );
}
