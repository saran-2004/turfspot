import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api.js';
import { refreshBookingCaches } from './useBookings.js';

// Paying for a PENDING booking, in 3 steps (same as server/src/dev/payment-test.html):
//   1. POST /api/payments/order {bookingId}   -> Razorpay order (amount comes from OUR database)
//   2. The player pays:
//        mode 'razorpay': Razorpay Checkout popup -> gives back order id, payment id, signature
//        mode 'mock' (dev, no keys): POST /api/payments/mock-pay plays the part of Razorpay
//   3. POST /api/payments/verify {3 fields}   -> the SERVER checks the signature and confirms
// The browser never decides that a payment succeeded; only step 3 on the server does.

// How payments work on this server: 'mock' (demo, no money), 'razorpay' (real
// Checkout; test keys = test cards) or 'disabled'. From GET /api/health.
export function usePaymentMode() {
  const { data } = useQuery({
    queryKey: ['health'],
    queryFn: () => api.get('/health'),
    staleTime: Infinity,
  });
  return data?.payments;
}

const CHECKOUT_SRC = 'https://checkout.razorpay.com/v1/checkout.js';

// Load Razorpay's script only when someone actually pays (not on every page).
function loadRazorpay() {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = CHECKOUT_SRC;
    script.onload = resolve;
    script.onerror = () => reject(new Error("Couldn't load Razorpay. Check your connection and try again."));
    document.body.appendChild(script);
  });
}

// Opens Razorpay Checkout; resolves with the 3 fields, rejects if the popup is closed.
async function payWithRazorpay({ keyId, order, prefill, description }) {
  await loadRazorpay();
  return new Promise((resolve, reject) => {
    const rzp = new window.Razorpay({
      key: keyId,
      order_id: order.id,
      amount: order.amount,
      currency: order.currency,
      name: 'TurfSpot',
      description,
      prefill,
      theme: { color: '#16a34a' },
      handler: resolve, // { razorpay_order_id, razorpay_payment_id, razorpay_signature }
      modal: { ondismiss: () => reject(new Error('Payment cancelled. Your slots stay held until the timer runs out.')) },
    });
    rzp.on('payment.failed', (r) => reject(new Error(r.error?.description || 'Payment failed. Please try again.')));
    rzp.open();
  });
}

export function usePayBooking() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ bookingId, description }) => {
      const { mode, keyId, order, prefill } = await api.post('/payments/order', { bookingId });

      const fields =
        mode === 'razorpay'
          ? await payWithRazorpay({ keyId, order, prefill, description })
          : await api.post('/payments/mock-pay', { orderId: order.id });

      const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = fields;
      return api.post('/payments/verify', { razorpay_order_id, razorpay_payment_id, razorpay_signature });
    },
    // Success, or a late payment that was refunded (409): either way the booking changed
    onSettled: () => refreshBookingCaches(queryClient),
  });
}
