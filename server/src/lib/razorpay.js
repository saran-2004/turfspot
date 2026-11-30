import crypto from 'node:crypto';
import Razorpay from 'razorpay';
import { env, isProd } from './env.js';
import { AppError } from './AppError.js';

// Thin wrapper around Razorpay so the rest of the app never talks to the SDK directly.
//
// Three modes:
//   'razorpay' - keys are set: real Razorpay (test keys = no real money)
//   'mock'     - no keys, in development OR when DEMO_PAYMENTS=true (the public demo):
//                fake orders/payments/refunds that follow the exact same flow and
//                the same signature check. The UI labels it "Demo payment".
//   'disabled' - no keys in production without DEMO_PAYMENTS: payment routes return 503
// Adding keys switches to real Razorpay with no code change.

const hasKeys = Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET);
export const paymentMode = hasKeys ? 'razorpay' : !isProd || env.DEMO_PAYMENTS ? 'mock' : 'disabled';

// Mock mode signs with a secret derived from JWT_SECRET, so it isn't written in the
// (public) code. Never used when real keys exist.
const keySecret = hasKeys
  ? env.RAZORPAY_KEY_SECRET
  : crypto.createHmac('sha256', env.JWT_SECRET).update('turfspot-mock-payments').digest('hex');
export const publicKeyId = hasKeys ? env.RAZORPAY_KEY_ID : 'rzp_mock_key';

const client = hasKeys
  ? new Razorpay({ key_id: env.RAZORPAY_KEY_ID, key_secret: env.RAZORPAY_KEY_SECRET })
  : null;

const mockId = (prefix) => `${prefix}_mock_${crypto.randomBytes(7).toString('hex')}`;

function assertEnabled() {
  if (paymentMode === 'disabled') throw new AppError(503, 'Payments are not configured');
}

// The SDK rejects with a plain object ({ statusCode, error: { description } }),
// not an Error, so turn it into a readable AppError.
function providerError(err) {
  const description = err?.error?.description || err?.message || 'Unknown error';
  return new AppError(502, `Payment provider error: ${description}`);
}

// amount is in paise. receipt = our booking id (Razorpay allows max 40 chars; cuid is 25).
export async function createOrder({ amount, receipt, notes }) {
  assertEnabled();
  if (!client) return { id: mockId('order'), amount, currency: 'INR' };
  try {
    const order = await client.orders.create({ amount, currency: 'INR', receipt, notes });
    return { id: order.id, amount: order.amount, currency: order.currency };
  } catch (err) {
    throw providerError(err);
  }
}

// Razorpay's rule: signature = HMAC_SHA256(order_id + "|" + payment_id, key_secret).
// Only Razorpay (and our server) know the secret, so a browser can't fake it.
export function signPayment(orderId, paymentId) {
  return crypto.createHmac('sha256', keySecret).update(`${orderId}|${paymentId}`).digest('hex');
}

export function isValidPaymentSignature(orderId, paymentId, signature) {
  const expected = Buffer.from(signPayment(orderId, paymentId));
  const received = Buffer.from(String(signature));
  // timingSafeEqual: compare in constant time so attackers can't guess byte by byte
  return expected.length === received.length && crypto.timingSafeEqual(expected, received);
}

// Server-side double check with Razorpay: the payment really belongs to this
// order and amount, and is captured (money actually taken), so it can be refunded later.
export async function ensureCaptured({ paymentId, orderId, amount }) {
  if (!client) return; // mock payments are always "captured"
  let payment;
  try {
    payment = await client.payments.fetch(paymentId);
  } catch (err) {
    throw providerError(err);
  }
  if (payment.order_id !== orderId || payment.amount !== amount) {
    throw new AppError(400, 'Payment does not match this booking');
  }
  if (payment.status === 'captured') return;
  if (payment.status !== 'authorized') {
    throw new AppError(400, `Payment is not complete (status: ${payment.status})`);
  }
  try {
    await client.payments.capture(paymentId, amount, 'INR');
  } catch (err) {
    throw providerError(err);
  }
}

// Refund (part of) a payment. amount in paise. Returns { id } of the refund.
export async function refundPayment({ paymentId, amount, notes }) {
  assertEnabled();
  if (!client) return { id: mockId('rfnd') };
  try {
    const refund = await client.payments.refund(paymentId, { amount, notes });
    return { id: refund.id };
  } catch (err) {
    throw providerError(err);
  }
}

// MOCK MODE ONLY: plays the part of Razorpay's checkout. Returns what Razorpay
// would hand the browser after a successful payment.
export function createMockPayment(orderId) {
  const paymentId = mockId('pay');
  return {
    razorpay_order_id: orderId,
    razorpay_payment_id: paymentId,
    razorpay_signature: signPayment(orderId, paymentId),
  };
}
