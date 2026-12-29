import { Gift, ShieldCheck } from 'lucide-react';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import type { TicketCustomization } from '../types.ts';

interface TicketCardVisualProps {
  title: string;
  hostCompanyName: string;
  hostLogoUrl?: string;
  venueName: string;
  city: string;
  country: string;
  sessionDate?: string;
  sessionTime?: string;
  sessionLabel?: string;
  holderName: string;
  code: string;
  status?: 'valid' | 'entered' | 'cancelled';
  isGift?: boolean;
  giftedByName?: string;
  giftMessage?: string;
  ticketStyle: TicketCustomization;
  compact?: boolean;
}

export function TicketCardVisual({
  title,
  hostCompanyName,
  hostLogoUrl,
  venueName,
  city,
  country,
  sessionDate,
  sessionTime,
  sessionLabel,
  holderName,
  code,
  status = 'valid',
  isGift = false,
  giftedByName,
  giftMessage,
  ticketStyle,
  compact = false,
}: TicketCardVisualProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(JSON.stringify({ code }), {
      width: 240,
      margin: 1,
      color: {
        dark: ticketStyle.qrForeground || '#0A0A0B',
        light: ticketStyle.qrBackground || '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        // Ignore QR generation error
      });
    return () => {
      active = false;
    };
  }, [code, ticketStyle.qrBackground, ticketStyle.qrForeground]);

  const bgGradient =
    ticketStyle.layoutStyle === 'gradient'
      ? `linear-gradient(135deg, ${ticketStyle.primaryColor} 0%, ${ticketStyle.accentColor} 100%)`
      : ticketStyle.primaryColor;

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-white/10 shadow-xl ${
        compact ? 'text-xs' : 'text-sm'
      }`}
      style={{
        background: ticketStyle.backgroundImageUrl
          ? ticketStyle.primaryColor
          : bgGradient,
        color: ticketStyle.textColor,
      }}
    >
      {/* Optional custom background image with measured scrim */}
      {ticketStyle.backgroundImageUrl && (
        <>
          <img
            src={ticketStyle.backgroundImageUrl}
            alt=""
            referrerPolicy="no-referrer"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55"
          />
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background: `linear-gradient(115deg, ${ticketStyle.primaryColor}E6 0%, ${ticketStyle.primaryColor}B3 55%, ${ticketStyle.primaryColor}CC 100%)`,
            }}
          />
        </>
      )}

      {/* Subtle top accent bar for minimal/classic layouts */}
      {(ticketStyle.layoutStyle === 'classic' || ticketStyle.layoutStyle === 'editorial') && (
        <div
          className="relative z-10 h-1.5 w-full"
          style={{ backgroundColor: ticketStyle.accentColor }}
        />
      )}

      <div
        className={`relative z-10 grid grid-cols-1 ${
          compact ? '' : 'sm:grid-cols-[1fr_200px]'
        }`}
      >
        {/* Left Ticket Body */}
        <div className={compact ? 'p-4' : 'p-6'}>
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              {hostLogoUrl ? (
                <img
                  src={hostLogoUrl}
                  alt={hostCompanyName}
                  referrerPolicy="no-referrer"
                  className="h-6 w-6 rounded-md object-cover bg-white/10 shrink-0"
                />
              ) : (
                <div
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[11px] font-bold text-white"
                  style={{ backgroundColor: ticketStyle.accentColor }}
                >
                  {(hostCompanyName || 'G').slice(0, 1).toUpperCase()}
                </div>
              )}
              <span className="truncate font-medium opacity-85">{hostCompanyName || 'Gathr Host'}</span>
            </div>

            {ticketStyle.showSeatOrTier && (
              <span
                className="shrink-0 text-[11px] font-semibold tracking-wide"
                style={{ color: ticketStyle.accentColor }}
              >
                {ticketStyle.tierLabel || 'General Admission'}
              </span>
            )}
          </div>

          <h3
            className={`font-bold leading-tight text-balance ${
              compact ? 'text-lg mb-2' : 'text-2xl mb-3'
            }`}
          >
            {title || 'Untitled Event'}
          </h3>

          <div className="space-y-1.5 opacity-90">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
              <span>{sessionDate || 'TBD Date'}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{sessionTime || 'TBD Time'}</span>
              {sessionLabel && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{sessionLabel}</span>
                </>
              )}
            </div>
            <div className="text-xs opacity-80">
              {venueName || 'Venue'} · {city || 'City'}, {country || 'Country'}
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-3.5 text-xs">
            <div>
              <div className="opacity-60">Pass Holder</div>
              <div className="font-semibold">{holderName}</div>
            </div>
            <div className="text-right">
              <div className="opacity-60">Status</div>
              <div className="flex items-center justify-end gap-1 font-semibold">
                {status === 'entered' && <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />}
                <span
                  className={
                    status === 'entered'
                      ? 'text-emerald-400'
                      : status === 'cancelled'
                        ? 'text-red-400'
                        : ''
                  }
                >
                  {status === 'entered' ? 'Entered' : status === 'cancelled' ? 'Cancelled' : 'Valid Pass'}
                </span>
              </div>
            </div>
          </div>

          {ticketStyle.customFooterNote && (
            <p className="mt-3 text-[11px] opacity-60">{ticketStyle.customFooterNote}</p>
          )}
        </div>

        {/* Right QR Code Stub */}
        <div
          className={`relative flex flex-col items-center justify-center border-dashed border-white/20 p-5 ${
            compact ? 'border-t' : 'border-t sm:border-l sm:border-t-0'
          }`}
          style={{
            backgroundColor: ticketStyle.layoutStyle === 'minimal' ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.22)',
          }}
        >
          <div
            className="overflow-hidden rounded-xl p-2 shadow-md"
            style={{ backgroundColor: ticketStyle.qrBackground || '#FFFFFF' }}
          >
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`QR code for ticket ${code}`}
                className={compact ? 'h-24 w-24' : 'h-32 w-32'}
              />
            ) : (
              <div className={compact ? 'h-24 w-24 bg-neutral-200' : 'h-32 w-32 bg-neutral-200'} />
            )}
          </div>
          <div className="mt-3 font-mono text-[11px] font-semibold tracking-wider opacity-90 tabular-nums">
            {code}
          </div>
        </div>
      </div>
    </div>
  );
}
