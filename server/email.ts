import nodemailer from 'nodemailer';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface GiftEmailPayload {
  toEmail: string;
  recipientName: string;
  senderName: string;
  senderEmail: string;
  eventTitle: string;
  eventDateLabel: string;
  venueName: string;
  city: string;
  country: string;
  ticketCode: string;
  giftMessage?: string;
  appUrl: string;
}

export async function sendGiftTicketEmail(
  payload: GiftEmailPayload,
): Promise<{ sent: boolean; reason?: string }> {
  const host = process.env['SMTP_HOST']?.trim();
  const user = process.env['SMTP_USER']?.trim();
  const pass = process.env['SMTP_PASS']?.trim();
  const port = Number(process.env['SMTP_PORT'] || 587);
  const from = process.env['SMTP_FROM']?.trim() || 'Gathr <tickets@gathr.app>';

  if (!host || !user || !pass) {
    return {
      sent: false,
      reason: 'SMTP is not configured; ticket is ready in the recipient account under My Tickets.',
    };
  }

  try {
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });

    const safeRecipient = escapeHtml(payload.recipientName || 'Guest');
    const safeSender = escapeHtml(payload.senderName);
    const safeEvent = escapeHtml(payload.eventTitle);
    const safeDate = escapeHtml(payload.eventDateLabel);
    const safeVenue = escapeHtml(`${payload.venueName}, ${payload.city}, ${payload.country}`);
    const safeCode = escapeHtml(payload.ticketCode);
    const safeMessage = payload.giftMessage ? escapeHtml(payload.giftMessage) : '';
    const safeUrl = escapeHtml(payload.appUrl);

    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #f7f7f8; padding: 32px 16px;">
        <div style="max-width: 520px; margin: 0 auto; background: #ffffff; border-radius: 16px; border: 1px solid #e5e7eb; overflow: hidden;">
          <div style="background: #ED4400; padding: 24px 28px; color: #ffffff;">
            <div style="font-size: 20px; font-weight: 700; letter-spacing: -0.02em;">Gathr</div>
            <div style="font-size: 14px; opacity: 0.9; margin-top: 6px;">${safeSender} gifted you a ticket</div>
          </div>
          <div style="padding: 28px; color: #0a0a0b;">
            <p style="margin: 0 0 12px; font-size: 15px;">Hi ${safeRecipient},</p>
            <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.5;">
              You have received a ticket to <strong>${safeEvent}</strong> courtesy of <strong>${safeSender}</strong>.
            </p>
            ${
              safeMessage
                ? `<div style="background: #f7f7f8; padding: 14px 16px; border-radius: 10px; margin-bottom: 18px; font-size: 14px; color: #3f3f46; font-style: italic;">"${safeMessage}"</div>`
                : ''
            }
            <div style="border-top: 1px solid #e5e7eb; border-bottom: 1px solid #e5e7eb; padding: 16px 0; margin: 18px 0;">
              <div style="font-size: 12px; color: #71717a; margin-bottom: 4px;">Event Date</div>
              <div style="font-size: 14px; font-weight: 600; margin-bottom: 12px;">${safeDate}</div>
              <div style="font-size: 12px; color: #71717a; margin-bottom: 4px;">Venue</div>
              <div style="font-size: 14px; font-weight: 600; margin-bottom: 12px;">${safeVenue}</div>
              <div style="font-size: 12px; color: #71717a; margin-bottom: 4px;">Ticket Code</div>
              <div style="font-family: monospace; font-size: 18px; font-weight: 700; color: #ED4400; letter-spacing: 0.08em;">${safeCode}</div>
            </div>
            <p style="font-size: 13px; color: #52525b; margin: 0 0 20px;">
              Sign in to Gathr using <strong>${escapeHtml(payload.toEmail)}</strong> to view your QR pass and join the event group chat once checked in.
            </p>
            <a href="${safeUrl}" style="display: inline-block; background: #ED4400; color: #ffffff; text-decoration: none; font-weight: 600; font-size: 14px; padding: 12px 22px; border-radius: 10px;">
              Open My Tickets
            </a>
          </div>
        </div>
      </div>
    `;

    await transporter.sendMail({
      from,
      to: payload.toEmail,
      subject: `${payload.senderName} gifted you a ticket to ${payload.eventTitle}`,
      html,
    });

    return { sent: true };
  } catch (err) {
    console.error('[Gathr Email] Failed to send gift ticket email:', err);
    return { sent: false, reason: 'Email delivery failed; ticket is still assigned to the recipient.' };
  }
}
