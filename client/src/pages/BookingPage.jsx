import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { useBooking, useCancelBooking } from '../hooks/useBookings.js';
import { formatCountdown, useCountdown } from '../hooks/useCountdown.js';
import { usePayBooking, usePaymentMode } from '../hooks/usePayment.js';
import { formatLongDate } from '../lib/dates.js';
import { formatHour, formatRupees } from '../lib/format.js';
import { getSport } from '../lib/sports.js';
import BookingStatusBadge from '../components/BookingStatusBadge.jsx';
import SportIcon from '../components/SportIcon.jsx';
import { Alert, Button, PageLoader } from '../components/ui.jsx';

const CANCEL_CUTOFF_HOURS = 6; // keep in sync with PLAYER_CANCEL_CUTOFF_HOURS on the server

// Under the Pay button, per payment mode (GET /api/health)
const PAYMENT_NOTE = {
  mock: 'Demo payment: no real money is charged. With Razorpay keys this opens Razorpay Checkout.',
  razorpay: 'Razorpay test mode: no real money. Use card 4111 1111 1111 1111, any future date, any CVV.',
  disabled: 'Payments are switched off on this server.',
};

const TITLES = {
  PENDING: 'Complete your payment',
  CONFIRMED: 'Booking confirmed',
  CANCELLED: 'Booking cancelled',
  EXPIRED: 'Booking expired',
};

// /bookings/:id  One page for the whole life of a booking:
// PENDING -> checkout (timer + Pay), CONFIRMED -> details + cancel,
// CANCELLED -> refund info, EXPIRED -> "book again".
// The server decides everything (status, canCancel, refunds); this page only shows it.
export default function BookingPage() {
  const { id } = useParams();
  const { data: booking, isPending, error, refetch } = useBooking(id);
  const pay = usePayBooking();
  const paymentMode = usePaymentMode();
  const cancel = useCancelBooking();
  const [confirmingCancel, setConfirmingCancel] = useState(false);

  // The 10-minute hold. At 0 we ask the server again, which marks it EXPIRED.
  const secondsLeft = useCountdown(booking?.status === 'PENDING' ? booking.expiresAt : null);
  useEffect(() => {
    if (secondsLeft !== 0) return undefined;
    const t = setTimeout(refetch, 1500); // small delay in case our clock is ahead of the server's
    return () => clearTimeout(t);
  }, [secondsLeft, refetch]);

  if (isPending) return <PageLoader />;
  if (error) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <Alert>{[400, 404].includes(error.status) ? 'Booking not found.' : error.message}</Alert>
        <Link to="/bookings" className="mt-6 inline-block text-sm font-semibold text-link hover:underline">← My bookings</Link>
      </div>
    );
  }

  const { court } = booking;
  const venue = court.venue;
  const amount = formatRupees(booking.totalAmount);
  const pricePerHour = booking.totalAmount / booking.hours;
  const time = `${formatHour(booking.startHour)} – ${formatHour(booking.endHour)}`;
  const againUrl = `/venues/${venue.id}?${new URLSearchParams({ date: booking.date, court: court.id, hour: booking.startHour, hours: booking.hours })}#book`;

  const payNow = () => {
    cancel.reset();
    pay.mutate({ bookingId: booking.id, description: `${venue.name} · ${court.name}` }, { onSuccess: () => window.scrollTo({ top: 0 }) });
  };
  const confirmCancel = () =>
    cancel.mutate(booking.id, {
      onSuccess: () => {
        setConfirmingCancel(false);
        window.scrollTo({ top: 0 });
      },
    });

  return (
    <div className="bg-surface-2">
      <div className="mx-auto max-w-3xl px-4 pb-16 pt-6 sm:px-6">
        <Link to="/bookings" className="text-sm font-semibold text-link hover:underline">← My bookings</Link>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold tracking-tight text-fg sm:text-3xl">{TITLES[booking.status] ?? 'Booking'}</h1>
          <BookingStatusBadge status={booking.status} />
        </div>

        {/* Result of the last action */}
        <div className="mt-4 space-y-3 empty:hidden">
          {pay.data && <Alert tone="success">{pay.data.message}</Alert>}
          {pay.error && <Alert>{pay.error.message}</Alert>}
          {cancel.data && <Alert tone="success">{cancel.data.message}</Alert>}
          {cancel.error && <Alert>{cancel.error.message}</Alert>}
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-[minmax(0,1fr)_280px]">
          {/* Booking details */}
          <article className="rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-6">
            <div className="flex items-start gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
                <SportIcon sport={court.sport} className="size-6" />
              </span>
              <div className="min-w-0">
                <Link to={`/venues/${venue.id}`} className="text-lg font-bold text-fg hover:text-link">{venue.name}</Link>
                <p className="text-sm text-subtle">
                  {venue.address.toLowerCase().includes(venue.city.toLowerCase()) ? venue.address : `${venue.address}, ${venue.city}`}
                </p>
              </div>
            </div>

            <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-4 border-t border-line pt-5 text-sm">
              <Detail label="Date" value={formatLongDate(booking.date)} wide />
              <Detail label="Time" value={time} />
              <Detail label="Duration" value={`${booking.hours} ${booking.hours === 1 ? 'hour' : 'hours'}`} />
              <Detail label="Court" value={court.name} />
              <Detail label="Sport" value={getSport(court.sport).label} />
              <Detail label="Booking ID" value={<span className="break-all font-mono text-xs">{booking.id}</span>} wide />
            </dl>

            <div className="mt-5 space-y-1.5 border-t border-line pt-5 text-sm">
              <div className="flex justify-between text-muted">
                <span>{formatRupees(pricePerHour)} × {booking.hours} {booking.hours === 1 ? 'hour' : 'hours'}</span>
                <span>{amount}</span>
              </div>
              <div className="flex justify-between text-base font-bold text-fg">
                <span>Total</span>
                <span>{amount}</span>
              </div>
            </div>
          </article>

          {/* What you can do now */}
          <aside className="space-y-4">
            {booking.status === 'PENDING' && (
              <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5">
                {secondsLeft > 0 ? (
                  <>
                    <p className="text-sm font-medium text-amber-900">Slots held for you</p>
                    <p className="mt-1 text-3xl font-bold tabular-nums text-amber-900" aria-live="off">{formatCountdown(secondsLeft)}</p>
                    <p className="mt-1 text-xs text-amber-800">Pay before the timer ends, or the slots go back to other players.</p>
                    <Button className="mt-4 w-full py-3" loading={pay.isPending} disabled={paymentMode === 'disabled'} onClick={payNow}>
                      {paymentMode === 'mock' ? `Pay ${amount} (demo)` : `Pay ${amount}`}
                    </Button>
                    <p className="mt-2 text-center text-xs text-amber-800">{PAYMENT_NOTE[paymentMode] ?? ''}</p>
                  </>
                ) : (
                  <p className="text-sm text-amber-900">Time's up. Checking the booking…</p>
                )}
              </div>
            )}

            {booking.status === 'CONFIRMED' && (
              <InfoBox>
                <p className="font-semibold text-fg">Paid {amount}</p>
                {booking.paidAt && <p>on {formatDateTime(booking.paidAt)}</p>}
                {booking.razorpayPaymentId && <p className="mt-1 break-all font-mono text-xs">{booking.razorpayPaymentId}</p>}
                <p className="mt-3">Show this page at the venue. Please arrive 10 minutes early.</p>
              </InfoBox>
            )}

            {booking.status === 'CANCELLED' && (
              <InfoBox>
                {booking.cancelledAt && <p>Cancelled on {formatDateTime(booking.cancelledAt)}.</p>}
                {booking.refundAmount ? (
                  <p className="mt-1">
                    {booking.razorpayRefundId
                      ? `Refund of ${formatRupees(booking.refundAmount)} issued. It usually reaches your account in 5–7 working days.`
                      : `Refund of ${formatRupees(booking.refundAmount)} is being processed.`}
                  </p>
                ) : (
                  <p className="mt-1">No payment was taken for this booking.</p>
                )}
                <BookAgain to={againUrl} />
              </InfoBox>
            )}

            {booking.status === 'EXPIRED' && (
              <InfoBox>
                <p>Payment wasn't completed within 10 minutes, so the slots were released.</p>
                {booking.refundAmount > 0 && <p className="mt-1">A refund of {formatRupees(booking.refundAmount)} for the late payment has been started.</p>}
                <BookAgain to={againUrl} />
              </InfoBox>
            )}

            {/* Cancel: the server's canCancel flag decides if the button shows */}
            {booking.canCancel &&
              (confirmingCancel ? (
                <div className="rounded-2xl border border-red-200 bg-surface p-5">
                  <p className="text-sm font-semibold text-fg">Cancel this booking?</p>
                  <p className="mt-1 text-sm text-muted">
                    {booking.status === 'CONFIRMED'
                      ? `You'll get a full refund of ${amount}.`
                      : 'Your held slots will be released.'}
                  </p>
                  <div className="mt-4 flex gap-2">
                    <Button variant="danger" className="flex-1" loading={cancel.isPending} onClick={confirmCancel}>
                      Yes, cancel
                    </Button>
                    <Button variant="secondary" className="flex-1" onClick={() => setConfirmingCancel(false)}>
                      Keep it
                    </Button>
                  </div>
                </div>
              ) : (
                <Button variant="secondary" className="w-full" onClick={() => { pay.reset(); setConfirmingCancel(true); }}>
                  Cancel booking
                </Button>
              ))}

            {booking.status === 'CONFIRMED' && (
              <p className="px-1 text-xs text-subtle">
                Free cancellation with a full refund until {CANCEL_CUTOFF_HOURS} hours before the start time.
                {!booking.canCancel && ' That time has passed for this booking.'}
              </p>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}

function Detail({ label, value, wide = false }) {
  return (
    <div className={wide ? 'col-span-2' : ''}>
      <dt className="text-xs font-medium text-subtle">{label}</dt>
      <dd className="mt-0.5 font-semibold text-fg">{value}</dd>
    </div>
  );
}

function InfoBox({ children }) {
  return <div className="rounded-2xl border border-line bg-surface p-5 text-sm text-muted">{children}</div>;
}

function BookAgain({ to }) {
  return (
    <Link to={to} className="mt-4 block rounded-lg bg-brand-500 px-3 py-2.5 text-center text-sm font-semibold text-white hover:bg-brand-600">
      Book again
    </Link>
  );
}

// "29 Nov, 6:42 pm" in India time
const formatDateTime = (iso) =>
  new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' }).format(new Date(iso));
