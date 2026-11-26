import { releaseExpiredHolds } from '../lib/booking.js';
import { retryPendingRefunds } from '../lib/payment.js';

// Background job, runs every minute while the server is up:
//   1. expire unpaid PENDING bookings and free their slots
//   2. retry refunds that failed earlier (e.g. Razorpay was down)
//
// The lazy cleanup in the routes stays too: on Render's free plan the server
// sleeps when idle, and this job can't run while it sleeps.

const INTERVAL_MS = 60 * 1000;

export function startBookingJobs() {
  let running = false;

  const tick = async () => {
    if (running) return; // previous run still busy (slow DB): skip this one
    running = true;
    try {
      const expired = await releaseExpiredHolds();
      if (expired) console.log(`⏰ Expired ${expired} unpaid booking(s), slots released`);

      const refunded = await retryPendingRefunds();
      if (refunded) console.log(`💸 Retried ${refunded} pending refund(s)`);
    } catch (err) {
      console.error('⚠️  Booking job failed (will try again next minute):', err.message);
    } finally {
      running = false;
    }
  };

  tick();
  const timer = setInterval(tick, INTERVAL_MS);
  return () => clearInterval(timer); // call this to stop the job
}
