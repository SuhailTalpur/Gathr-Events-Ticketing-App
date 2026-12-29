import { Loader2, X } from 'lucide-react';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { api, extractErrorMessage } from '../lib/api.ts';
import { useAuthStore, useConfigStore, useToastStore } from '../store/useAppStore.ts';
import type { User } from '../types.ts';

export function AuthModal() {
  const { authModalOpen, authModalReason, closeAuthModal, setSession } = useAuthStore();
  const googleOAuthEnabled = useConfigStore((s) => s.config.googleOAuthEnabled);
  const pushToast = useToastStore((s) => s.push);

  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const popupRef = useRef<Window | null>(null);
  const pollRef = useRef<number | null>(null);

  const stopPolling = () => {
    if (pollRef.current !== null) {
      window.clearInterval(pollRef.current);
      pollRef.current = null;
    }
  };

  useEffect(() => {
    if (!authModalOpen) {
      setError(null);
      setSubmitting(false);
      setGoogleLoading(false);
      stopPolling();
    }
  }, [authModalOpen]);

  useEffect(() => {
    const syncMe = async () => {
      try {
        const res = await api.get<{ user: User | null; token: string | null }>('/auth/me');
        if (res.data.user && res.data.token) {
          setSession(res.data.user, res.data.token);
          pushToast('success', `Welcome, ${res.data.user.name}.`);
          closeAuthModal();
        }
      } catch {
        // Ignore transient sync error
      }
    };

    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (!popupRef.current || event.source !== popupRef.current) return;
      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        stopPolling();
        popupRef.current = null;
        setGoogleLoading(false);
        void syncMe();
      } else if (event.data?.type === 'OAUTH_AUTH_ERROR') {
        stopPolling();
        popupRef.current = null;
        setGoogleLoading(false);
        setError(event.data?.error || 'Google sign-in failed.');
      }
    };

    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
      stopPolling();
    };
  }, [closeAuthModal, pushToast, setSession]);

  if (!authModalOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const endpoint = tab === 'login' ? '/auth/login' : '/auth/register';
      const payload = tab === 'login' ? { email, password } : { name, email, password };
      const res = await api.post<{ user: User; token: string }>(endpoint, payload);
      setSession(res.data.user, res.data.token);
      pushToast(
        'success',
        tab === 'login' ? `Welcome back, ${res.data.user.name}.` : 'Account created successfully.',
      );
      setName('');
      setEmail('');
      setPassword('');
      closeAuthModal();
    } catch (err) {
      setError(extractErrorMessage(err, 'Authentication failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setGoogleLoading(true);
    try {
      const res = await api.get<{ url: string }>('/auth/google/url');
      const popup = window.open(res.data.url, 'gathr_google_oauth', 'width=560,height=680');
      if (!popup) {
        setGoogleLoading(false);
        setError('Popup was blocked by your browser. Please allow popups and try again.');
        return;
      }
      popupRef.current = popup;
      stopPolling();
      pollRef.current = window.setInterval(async () => {
        if (!popup.closed) return;
        stopPolling();
        popupRef.current = null;
        setGoogleLoading(false);
        try {
          const status = await api.get<{ user: User | null; token: string | null }>('/auth/me');
          if (status.data.user && status.data.token) {
            setSession(status.data.user, status.data.token);
            pushToast('success', `Signed in as ${status.data.user.name}.`);
            closeAuthModal();
          }
        } catch {
          // Ignore close check errors
        }
      }, 500);
    } catch (err) {
      setGoogleLoading(false);
      setError(extractErrorMessage(err, 'Google Sign-In is unavailable.'));
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="relative w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-6 shadow-2xl dark:border-neutral-800 dark:bg-[#0F0F12]">
        <button
          type="button"
          onClick={closeAuthModal}
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 dark:hover:bg-neutral-800 dark:hover:text-white cursor-pointer"
          aria-label="Close sign in dialog"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-5 flex items-center gap-2.5">
          <img
            src="/assets/aistudio/GathrLogo_bc1da227.png"
            alt="Gathr"
            referrerPolicy="no-referrer"
            className="h-9 w-9 rounded-lg object-contain"
          />
          <div>
            <h2
              id="auth-modal-title"
              className="text-xl font-bold tracking-tight text-[#0A0A0B] dark:text-[#FAFAFA]"
            >
              {tab === 'login' ? 'Sign in to Gathr' : 'Create your account'}
            </h2>
            {authModalReason && (
              <p className="text-xs text-neutral-500 dark:text-neutral-400">{authModalReason}</p>
            )}
          </div>
        </div>

        {/* Mode switcher */}
        <div className="mb-5 grid grid-cols-2 gap-1 rounded-lg bg-neutral-100 p-1 dark:bg-neutral-900">
          <button
            type="button"
            onClick={() => {
              setTab('login');
              setError(null);
            }}
            className={`rounded-md py-2 text-xs font-semibold transition-colors cursor-pointer ${
              tab === 'login'
                ? 'bg-white text-[#0A0A0B] shadow-sm dark:bg-[#1A1A1F] dark:text-white'
                : 'text-neutral-600 hover:text-[#0A0A0B] dark:text-neutral-400 dark:hover:text-white'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('register');
              setError(null);
            }}
            className={`rounded-md py-2 text-xs font-semibold transition-colors cursor-pointer ${
              tab === 'register'
                ? 'bg-white text-[#0A0A0B] shadow-sm dark:bg-[#1A1A1F] dark:text-white'
                : 'text-neutral-600 hover:text-[#0A0A0B] dark:text-neutral-400 dark:hover:text-white'
            }`}
          >
            Create Account
          </button>
        </div>

        {/* Google OAuth Button */}
        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={googleLoading}
          className="flex w-full items-center justify-center gap-2.5 rounded-lg border border-neutral-200 bg-white px-4 py-2.5 text-sm font-medium text-[#0A0A0B] transition-colors hover:bg-neutral-50 disabled:opacity-60 dark:border-neutral-700 dark:bg-[#17171B] dark:text-[#FAFAFA] dark:hover:bg-[#1E1E24] cursor-pointer"
        >
          {googleLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
          )}
          Continue with Google
        </button>

        {!googleOAuthEnabled && (
          <p className="mt-2 text-center text-[11px] text-neutral-500 dark:text-neutral-400">
            Google Sign-In activates once GOOGLE_CLIENT_ID &amp; GOOGLE_CLIENT_SECRET are added in Settings &gt; Secrets.
          </p>
        )}

        <div className="my-5 flex items-center gap-3 text-xs text-neutral-400">
          <div className="h-px flex-1 bg-neutral-200 dark:bg-neutral-800" />
          <span>or continue with email</span>
          <div className="h-px flex-1 bg-neutral-200 dark:bg-neutral-800" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {tab === 'register' && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-neutral-700 dark:text-neutral-300">
                Full Name
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Morgan"
                className="w-full rounded-lg border border-neutral-200 bg-white px-3.5 py-2.5 text-sm text-[#0A0A0B] placeholder:text-neutral-400 focus:border-[#ED4400] focus:outline-none focus:ring-2 focus:ring-[#ED4400]/20 dark:border-neutral-800 dark:bg-[#09090B] dark:text-[#FAFAFA]"
              />
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-medium text-neutral-700 dark:text-neutral-300">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-lg border border-neutral-200 bg-white px-3.5 py-2.5 text-sm text-[#0A0A0B] placeholder:text-neutral-400 focus:border-[#ED4400] focus:outline-none focus:ring-2 focus:ring-[#ED4400]/20 dark:border-neutral-800 dark:bg-[#09090B] dark:text-[#FAFAFA]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-neutral-700 dark:text-neutral-300">
              Password
            </label>
            <input
              type="password"
              required
              minLength={tab === 'register' ? 8 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={tab === 'register' ? 'At least 8 characters' : 'Enter your password'}
              className="w-full rounded-lg border border-neutral-200 bg-white px-3.5 py-2.5 text-sm text-[#0A0A0B] placeholder:text-neutral-400 focus:border-[#ED4400] focus:outline-none focus:ring-2 focus:ring-[#ED4400]/20 dark:border-neutral-800 dark:bg-[#09090B] dark:text-[#FAFAFA]"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#ED4400] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#D63D00] disabled:opacity-60 cursor-pointer"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {tab === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>
      </div>
    </div>
  );
}
