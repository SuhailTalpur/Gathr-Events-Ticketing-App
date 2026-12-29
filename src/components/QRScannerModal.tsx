import { Html5Qrcode } from 'html5-qrcode';
import { Camera, CheckCircle2, Loader2, ShieldAlert, XCircle } from 'lucide-react';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { api, extractErrorMessage } from '../lib/api.ts';
import type { TicketItem } from '../types.ts';

interface QRScannerPanelProps {
  eventId: string;
  onAdmitted?: (ticket: TicketItem) => void;
}

interface ScanOutcome {
  type: 'admitted' | 'already_entered' | 'invalid' | 'cancelled';
  message: string;
  ticket?: TicketItem;
}

export function QRScannerPanel({ eventId, onAdmitted }: QRScannerPanelProps) {
  const [cameraActive, setCameraActive] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [checking, setChecking] = useState(false);
  const [outcome, setOutcome] = useState<ScanOutcome | null>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const lastScannedRef = useRef<{ code: string; time: number }>({ code: '', time: 0 });
  const scannerId = `gathr-qr-reader-${eventId}`;

  const stopCamera = async () => {
    if (scannerRef.current) {
      try {
        if (scannerRef.current.isScanning) {
          await scannerRef.current.stop();
        }
        scannerRef.current.clear();
      } catch {
        // Ignore cleanup errors
      }
      scannerRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      void stopCamera();
    };
  }, []);

  const verifyCode = async (rawCode: string) => {
    const code = rawCode.trim();
    if (!code) return;
    const now = Date.now();
    if (lastScannedRef.current.code === code && now - lastScannedRef.current.time < 2500) {
      return;
    }
    lastScannedRef.current = { code, time: now };
    setChecking(true);
    try {
      const res = await api.post<{ result: 'admitted'; ticket: TicketItem }>(
        `/events/${eventId}/scan`,
        { code },
      );
      setOutcome({
        type: 'admitted',
        message: `${res.data.ticket.ownerName} marked as Entered.`,
        ticket: res.data.ticket,
      });
      onAdmitted?.(res.data.ticket);
      setManualCode('');
    } catch (err) {
      const axiosData = (err as { response?: { data?: { result?: string; error?: string; ticket?: TicketItem } } })
        ?.response?.data;
      if (axiosData?.result === 'already_entered') {
        setOutcome({
          type: 'already_entered',
          message: axiosData.error || 'This ticket has already been used.',
          ticket: axiosData.ticket,
        });
      } else if (axiosData?.result === 'cancelled') {
        setOutcome({
          type: 'cancelled',
          message: axiosData.error || 'This ticket is cancelled.',
          ticket: axiosData.ticket,
        });
      } else {
        setOutcome({
          type: 'invalid',
          message: extractErrorMessage(err, 'Invalid ticket code for this event.'),
        });
      }
    } finally {
      setChecking(false);
    }
  };

  const startCamera = async () => {
    setOutcome(null);
    try {
      const qr = new Html5Qrcode(scannerId);
      scannerRef.current = qr;
      await qr.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        (decodedText) => {
          void verifyCode(decodedText);
        },
        () => {
          // Ignore per-frame decode misses
        },
      );
      setCameraActive(true);
    } catch (err) {
      setOutcome({
        type: 'invalid',
        message: extractErrorMessage(
          err,
          'Could not access camera. Allow camera permission or enter the ticket code manually.',
        ),
      });
      await stopCamera();
    }
  };

  const handleManualSubmit = (e: FormEvent) => {
    e.preventDefault();
    void verifyCode(manualCode);
  };

  return (
    <div className="space-y-6">
      {/* Camera Viewport */}
      <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-5 dark:border-neutral-800 dark:bg-[#09090B]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-[#0A0A0B] dark:text-[#FAFAFA]">
              Camera QR Scanner
            </h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Scanning a ticket immediately marks it as Entered to prevent reuse.
            </p>
          </div>
          <button
            type="button"
            onClick={cameraActive ? () => void stopCamera() : () => void startCamera()}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
              cameraActive
                ? 'border border-neutral-300 bg-white text-[#0A0A0B] hover:bg-neutral-100 dark:border-neutral-700 dark:bg-[#17171B] dark:text-white'
                : 'bg-[#ED4400] text-white hover:bg-[#D63D00]'
            }`}
          >
            <Camera className="h-4 w-4" />
            {cameraActive ? 'Stop Camera' : 'Start Camera'}
          </button>
        </div>

        <div
          id={scannerId}
          className={`mx-auto w-full max-w-md overflow-hidden rounded-xl bg-black ${
            cameraActive ? 'min-h-[280px]' : 'h-0'
          }`}
        />

        {!cameraActive && (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-neutral-300 py-10 text-center dark:border-neutral-800">
            <Camera className="mb-2 h-8 w-8 text-neutral-400" />
            <p className="text-sm font-medium text-neutral-600 dark:text-neutral-400">
              Camera preview is off
            </p>
            <p className="mt-1 text-xs text-neutral-500">
              Click Start Camera to scan attendee QR passes or verify by code below.
            </p>
          </div>
        )}
      </div>

      {/* Manual Code Verification */}
      <form onSubmit={handleManualSubmit} className="flex flex-col gap-2.5 sm:flex-row">
        <input
          type="text"
          value={manualCode}
          onChange={(e) => setManualCode(e.target.value)}
          placeholder="Or enter ticket code manually (e.g. GTH-XXXX-XXXXXXXX)"
          className="flex-1 rounded-lg border border-neutral-200 bg-white px-4 py-2.5 font-mono text-sm text-[#0A0A0B] placeholder:font-sans placeholder:text-neutral-400 focus:border-[#ED4400] focus:outline-none dark:border-neutral-800 dark:bg-[#09090B] dark:text-[#FAFAFA]"
        />
        <button
          type="submit"
          disabled={checking || !manualCode.trim()}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0A0A0B] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-neutral-800 disabled:opacity-50 dark:bg-white dark:text-[#0A0A0B] dark:hover:bg-neutral-200 cursor-pointer whitespace-nowrap shrink-0"
        >
          {checking && <Loader2 className="h-4 w-4 animate-spin" />}
          Verify &amp; Admit
        </button>
      </form>

      {/* Scan Outcome Banner */}
      {outcome && (
        <div
          role="alert"
          className={`flex items-start gap-3 rounded-xl border p-4 ${
            outcome.type === 'admitted'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200'
              : outcome.type === 'already_entered'
                ? 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200'
                : 'border-red-200 bg-red-50 text-red-900 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200'
          }`}
        >
          {outcome.type === 'admitted' ? (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
          ) : outcome.type === 'already_entered' ? (
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
          ) : (
            <XCircle className="mt-0.5 h-5 w-5 shrink-0" />
          )}
          <div className="min-w-0">
            <div className="text-sm font-bold">
              {outcome.type === 'admitted'
                ? 'Entry Approved'
                : outcome.type === 'already_entered'
                  ? 'Duplicate Entry Blocked'
                  : 'Ticket Rejected'}
            </div>
            <p className="mt-0.5 text-xs opacity-90">{outcome.message}</p>
            {outcome.ticket && (
              <div className="mt-2 flex flex-wrap items-center gap-x-2 text-xs font-mono opacity-80">
                <span>{outcome.ticket.code}</span>
                <span>·</span>
                <span>{outcome.ticket.ownerName}</span>
                <span>·</span>
                <span>{outcome.ticket.ownerEmail}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
