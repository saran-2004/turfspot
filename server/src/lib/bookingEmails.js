import { env } from './env.js';
import { prisma } from './prisma.js';
import { PLAYER_CANCEL_CUTOFF_HOURS } from './booking.js';
import { paymentMode } from './razorpay.js';
import { escapeHtml, sendEmail } from './email.js';

// Booking emails. sendBookingConfirmation is called once, right after a payment
// confirms a booking (lib/payment.js). It NEVER throws: the booking is already
// confirmed and paid, so a failed email is logged, not turned into an error.

// Demo/test accounts (player@test.com, ...) aren't real inboxes. Emailing them would
// bounce, and many bounces hurt the sender's reputation with Brevo, so skip them.
const NO_EMAIL_DOMAINS = ['test.com', 'example.com'];
const isDemoAddress = (email) => NO_EMAIL_DOMAINS.includes(email.split('@')[1]?.toLowerCase());

const rupees = (paise) => `₹${(paise / 100).toLocaleString('en-IN')}`;
const hourLabel = (h) => {
  const hour = h % 24;
  return `${hour % 12 || 12} ${hour < 12 ? 'AM' : 'PM'}`;
};
// booking.date is a date-only value stored as UTC midnight
const dateLabel = (date) =>
  date.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export async function sendBookingConfirmation(bookingId) {
  try {
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        user: { select: { name: true, email: true } },
        court: { select: { name: true, sport: true, venue: { select: { name: true, address: true, city: true } } } },
      },
    });
    if (!booking || booking.status !== 'CONFIRMED') return;
    if (isDemoAddress(booking.user.email)) {
      console.log(`✉️  Skipped confirmation email for booking ${booking.id}: ${booking.user.email} is a demo account`);
      return;
    }

    const email = bookingConfirmedEmail(booking);
    const result = await sendEmail({ to: { email: booking.user.email, name: booking.user.name }, ...email, tag: 'booking-confirmed' });
    if (result.sent) console.log(`✉️  Confirmation email sent for booking ${booking.id} (${result.messageId})`);
  } catch (err) {
    console.error(`⚠️  Confirmation email for booking ${bookingId} failed: ${err.message}`);
  }
}

// Builds { subject, html, text } for a CONFIRMED booking (with user + court.venue)
export function bookingConfirmedEmail(booking) {
  const { venue } = booking.court;
  const hours = booking.endHour - booking.startHour;
  const when = `${dateLabel(booking.date)}, ${hourLabel(booking.startHour)} – ${hourLabel(booking.endHour)}`;
  const address = venue.address.toLowerCase().includes(venue.city.toLowerCase()) ? venue.address : `${venue.address}, ${venue.city}`;
  const link = `${env.CLIENT_URL}/bookings/${booking.id}`;
  const demo = paymentMode === 'mock';
  const firstName = booking.user.name.split(' ')[0];

  const rows = [
    ['Venue', venue.name],
    ['Court', `${booking.court.name} · ${booking.court.sport.charAt(0)}${booking.court.sport.slice(1).toLowerCase()}`],
    ['When', `${when} (${hours} ${hours === 1 ? 'hour' : 'hours'})`],
    ['Address', address],
    ['Amount paid', `${rupees(booking.totalAmount)}${demo ? ' (demo payment, no real money)' : ''}`],
    ['Payment ID', booking.razorpayPaymentId],
    ['Booking ID', booking.id],
  ];
  const policy = `Free cancellation with a full refund up to ${PLAYER_CANCEL_CUTOFF_HOURS} hours before the start time. Cancel from the booking page.`;

  const subject = `Booking confirmed: ${venue.name}, ${dateLabel(booking.date)} at ${hourLabel(booking.startHour)}`;

  const text = [
    `Hi ${firstName},`,
    '',
    'Your booking is confirmed. See you on the turf!',
    '',
    ...rows.map(([k, v]) => `${k}: ${v}`),
    '',
    `View or cancel your booking: ${link}`,
    '',
    policy,
    '',
    '— TurfSpot',
  ].join('\n');

  // Simple table layout with inline styles: email apps ignore <style> blocks and modern CSS
  const html = `<!doctype html>
<html><body style="margin:0;padding:0;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#111a15">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;padding:24px 12px">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0">
        <tr><td style="background:#16a34a;padding:20px 28px;color:#ffffff">
          <div style="font-size:22px;font-weight:800;letter-spacing:0.5px">TURFSPOT</div>
          <div style="font-size:14px;opacity:0.9;margin-top:4px">Booking confirmed ✓</div>
        </td></tr>
        <tr><td style="padding:28px">
          <p style="margin:0 0 6px;font-size:16px">Hi ${escapeHtml(firstName)},</p>
          <p style="margin:0 0 20px;font-size:16px;color:#4b5751">Your booking is confirmed. See you on the turf!</p>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e2e8f0;border-radius:12px;font-size:14px">
            ${rows
              .map(
                ([k, v], i) => `<tr>
              <td style="padding:10px 14px;color:#6f7a74;white-space:nowrap;vertical-align:top;${i ? 'border-top:1px solid #e2e8f0;' : ''}">${escapeHtml(k)}</td>
              <td style="padding:10px 14px;font-weight:600;${i ? 'border-top:1px solid #e2e8f0;' : ''}">${escapeHtml(v)}</td>
            </tr>`
              )
              .join('')}
          </table>
          <p style="margin:24px 0 0;text-align:center">
            <a href="${escapeHtml(link)}" style="display:inline-block;background:#16a34a;color:#ffffff;text-decoration:none;font-weight:700;padding:12px 24px;border-radius:999px">View booking</a>
          </p>
          <p style="margin:24px 0 0;font-size:13px;color:#6f7a74">${escapeHtml(policy)}</p>
        </td></tr>
        <tr><td style="padding:16px 28px;background:#f8fafc;font-size:12px;color:#6f7a74;border-top:1px solid #e2e8f0">
          You're getting this email because you booked a court on TurfSpot.
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;

  return { subject, html, text };
}
