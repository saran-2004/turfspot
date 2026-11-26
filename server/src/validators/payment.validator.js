import { z } from 'zod';
import { cuid } from './common.validator.js';

// POST /api/payments/order
export const createOrderSchema = z.object({ bookingId: cuid });

// POST /api/payments/verify
// Field names are exactly what Razorpay Checkout gives the browser after payment.
export const verifyPaymentSchema = z.object({
  razorpay_order_id: z.string().trim().min(1, 'razorpay_order_id is required').max(100),
  razorpay_payment_id: z.string().trim().min(1, 'razorpay_payment_id is required').max(100),
  razorpay_signature: z
    .string()
    .trim()
    .regex(/^[a-f0-9]{64}$/, 'razorpay_signature must be a 64-character hex string'),
});

// POST /api/payments/mock-pay (development + mock mode only)
export const mockPaySchema = z.object({
  orderId: z.string().trim().min(1, 'orderId is required').max(100),
});
