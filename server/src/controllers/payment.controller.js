import fs from 'node:fs';
import { prisma } from '../lib/prisma.js';
import { AppError } from '../lib/AppError.js';
import { releaseExpiredHolds } from '../lib/booking.js';
import { hasStarted } from '../lib/time.js';
import {
  paymentMode,
  publicKeyId,
  createOrder,
  isValidPaymentSignature,
  createMockPayment,
} from '../lib/razorpay.js';
import { confirmPayment } from '../lib/payment.js';
import { bookingInclude, toBookingResponse } from './booking.controller.js';

// POST /api/payments/order  { bookingId }
// Step 1 of paying: create a Razorpay order for the booking's exact amount.
// The browser then opens Razorpay Checkout with this order id.
export async function createPaymentOrder(req, res) {
  const { bookingId } = req.body;
  await releaseExpiredHolds({ id: bookingId });

  const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
  if (!booking || booking.userId !== req.user.id) throw new AppError(404, 'Booking not found');
  if (booking.status === 'CONFIRMED') throw new AppError(409, 'This booking is already paid');
  if (booking.status !== 'PENDING') {
    throw new AppError(409, `This booking is ${booking.status.toLowerCase()}. Please book the slot again.`);
  }
  if (hasStarted(booking.date, booking.startHour)) {
    throw new AppError(400, 'This slot has already started');
  }

  // Reuse the order if one exists (double click, page refresh), so we never
  // have two Razorpay orders for one booking.
  let orderId = booking.razorpayOrderId;
  if (!orderId) {
    const order = await createOrder({
      amount: booking.totalAmount, // paise, taken from OUR database, never from the client
      receipt: booking.id,
      notes: { bookingId: booking.id },
    });
    // Save it only if no other request saved one first.
    const saved = await prisma.booking.updateMany({
      where: { id: booking.id, status: 'PENDING', razorpayOrderId: null },
      data: { razorpayOrderId: order.id },
    });
    if (saved.count === 1) {
      orderId = order.id;
    } else {
      const fresh = await prisma.booking.findUnique({ where: { id: booking.id } });
      if (fresh.status !== 'PENDING' || !fresh.razorpayOrderId) {
        throw new AppError(409, 'This booking is no longer waiting for payment');
      }
      orderId = fresh.razorpayOrderId;
    }
  }

  res.json({
    success: true,
    mode: paymentMode, // 'razorpay' or 'mock'
    keyId: publicKeyId, // public key for Razorpay Checkout (safe to send; the secret never leaves the server)
    order: { id: orderId, amount: booking.totalAmount, currency: 'INR' },
    expiresAt: booking.expiresAt,
    prefill: { name: req.user.name, email: req.user.email, contact: req.user.phone ?? '' },
  });
}

// POST /api/payments/verify  { razorpay_order_id, razorpay_payment_id, razorpay_signature }
// Step 2: the browser sends what Razorpay gave it. We check the signature
// ourselves; only a valid one confirms the booking.
export async function verifyPayment(req, res) {
  const {
    razorpay_order_id: orderId,
    razorpay_payment_id: paymentId,
    razorpay_signature: signature,
  } = req.body;

  if (!isValidPaymentSignature(orderId, paymentId, signature)) {
    throw new AppError(400, 'Payment verification failed: invalid signature');
  }

  const owner = await prisma.booking.findUnique({
    where: { razorpayOrderId: orderId },
    select: { userId: true },
  });
  if (!owner || owner.userId !== req.user.id) throw new AppError(404, 'No booking found for this payment');

  const { outcome, booking } = await confirmPayment({ orderId, paymentId });
  const full = await prisma.booking.findUnique({ where: { id: booking.id }, include: bookingInclude });

  if (outcome === 'refunded') {
    // 409: the payment was valid, but the booking couldn't be confirmed
    return res.status(409).json({
      success: false,
      message:
        'Your payment arrived after the slot hold expired, so the booking could not be confirmed. A full refund has been started.',
      booking: toBookingResponse(full),
    });
  }

  res.json({
    success: true,
    message: outcome === 'confirmed' ? 'Payment successful. Booking confirmed!' : 'Booking already confirmed',
    booking: toBookingResponse(full),
  });
}

// ---------- development only ----------

// POST /api/payments/mock-pay  { orderId }
// MOCK MODE: pretends to be Razorpay Checkout. Returns the same 3 fields
// Razorpay would give the browser, which you then send to /verify.
export async function mockPay(req, res) {
  if (paymentMode !== 'mock') {
    throw new AppError(400, 'Real Razorpay keys are set. Pay through the test checkout page instead.');
  }
  const { orderId } = req.body;
  const booking = await prisma.booking.findUnique({ where: { razorpayOrderId: orderId } });
  if (!booking || booking.userId !== req.user.id) throw new AppError(404, 'Order not found');

  res.json({ success: true, ...createMockPayment(orderId) });
}

// GET /api/payments/test-checkout
// A small HTML page to try the full payment flow in a browser (log in, pay, verify).
const testPageHtml = fs.readFileSync(new URL('../dev/payment-test.html', import.meta.url), 'utf8');

export function testCheckoutPage(req, res) {
  // Helmet's security headers block inline scripts and Razorpay's popup.
  // This page only exists in development, so loosen them just here.
  res.removeHeader('Content-Security-Policy');
  res.removeHeader('Cross-Origin-Opener-Policy');
  res.type('html').send(testPageHtml);
}
