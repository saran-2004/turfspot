import { prisma } from './prisma.js';
import { AppError } from './AppError.js';
import { ensureCaptured, refundPayment } from './razorpay.js';
import { sendBookingConfirmation } from './bookingEmails.js';

// Payment business logic shared by the /verify route, cancellations,
// the background job and (in Step 7) the Razorpay webhook.

// Called after the signature is verified. Returns { outcome, booking }:
//   'confirmed'          - booking is now CONFIRMED
//   'already_confirmed'  - same payment verified twice (e.g. double click); nothing to do
//   'refunded'           - booking had already expired/cancelled; full refund started
export async function confirmPayment({ orderId, paymentId }) {
  const booking = await prisma.booking.findUnique({ where: { razorpayOrderId: orderId } });
  if (!booking) throw new AppError(404, 'No booking found for this payment');

  if (booking.razorpayPaymentId === paymentId) {
    return { outcome: booking.status === 'CONFIRMED' ? 'already_confirmed' : 'refunded', booking };
  }

  await ensureCaptured({ paymentId, orderId, amount: booking.totalAmount });

  // Confirm ONLY if the booking is still PENDING. While it is PENDING its slot rows
  // still exist, so the slots are still ours, even if expiresAt just passed.
  // The status check inside the UPDATE makes this safe against the expiry job:
  // the database lets exactly one of them change the row.
  const confirmed = await prisma.booking.updateMany({
    where: { id: booking.id, status: 'PENDING' },
    data: { status: 'CONFIRMED', razorpayPaymentId: paymentId, paidAt: new Date(), expiresAt: null },
  });
  if (confirmed.count === 1) {
    // Only the request that actually confirmed the booking gets here (the conditional
    // UPDATE above), so the email goes out exactly once. Not awaited: the player gets
    // the "confirmed" response straight away; the email can't fail the payment.
    sendBookingConfirmation(booking.id);
    return { outcome: 'confirmed', booking: await prisma.booking.findUnique({ where: { id: booking.id } }) };
  }

  // Too late: the hold expired (or the player cancelled) before the money arrived.
  // The slots may belong to someone else now, so we can't confirm. Refund in full.
  const marked = await prisma.booking.updateMany({
    where: { id: booking.id, razorpayPaymentId: null },
    data: { razorpayPaymentId: paymentId, paidAt: new Date(), refundAmount: booking.totalAmount },
  });
  if (marked.count === 1) {
    await issueRefund(booking.id);
  } else {
    // Very rare: a DIFFERENT payment was already recorded for this booking
    // (paid twice). Refund this extra payment directly so the money isn't lost.
    try {
      await refundPayment({ paymentId, amount: booking.totalAmount, notes: { bookingId: booking.id, reason: 'duplicate' } });
    } catch (err) {
      console.error(`⚠️  Duplicate payment ${paymentId} for booking ${booking.id} needs a manual refund: ${err.message}`);
    }
  }

  return { outcome: 'refunded', booking: await prisma.booking.findUnique({ where: { id: booking.id } }) };
}

// Sends the refund that a booking owes (refundAmount) to Razorpay.
// Never throws: if Razorpay fails, the booking keeps refundAmount set with no
// razorpayRefundId, and the background job retries it later.
// Returns true if the refund is done.
export async function issueRefund(bookingId) {
  const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
  if (!booking?.refundAmount || !booking.razorpayPaymentId) return false;
  if (booking.razorpayRefundId) return true; // already refunded

  try {
    const refund = await refundPayment({
      paymentId: booking.razorpayPaymentId,
      amount: booking.refundAmount,
      notes: { bookingId },
    });
    await prisma.booking.update({ where: { id: bookingId }, data: { razorpayRefundId: refund.id } });
    return true;
  } catch (err) {
    console.error(`⚠️  Refund failed for booking ${bookingId} (will retry): ${err.message}`);
    return false;
  }
}

// Background job: retry refunds that failed earlier.
// Skips anything touched in the last 2 minutes so it doesn't race the
// refund that a cancel request is sending right now.
export async function retryPendingRefunds() {
  const due = await prisma.booking.findMany({
    where: {
      refundAmount: { gt: 0 },
      razorpayRefundId: null,
      razorpayPaymentId: { not: null },
      updatedAt: { lt: new Date(Date.now() - 2 * 60 * 1000) },
    },
    select: { id: true },
    take: 20,
  });
  let done = 0;
  for (const { id } of due) {
    if (await issueRefund(id)) done++;
  }
  return done;
}
