import { Router } from 'express';
import {
  createPaymentOrder,
  verifyPayment,
  mockPay,
  testCheckoutPage,
} from '../controllers/payment.controller.js';
import { validate } from '../middleware/validate.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { isProd } from '../lib/env.js';
import { paymentMode } from '../lib/razorpay.js';
import {
  createOrderSchema,
  verifyPaymentSchema,
  mockPaySchema,
} from '../validators/payment.validator.js';

const router = Router();

// Test checkout page: development only (in production the route doesn't exist: 404).
// The page is public because you log in on the page itself.
if (!isProd) router.get('/test-checkout', testCheckoutPage);

// Mock "Razorpay": only in mock mode (development, or the labelled demo in production)
if (paymentMode === 'mock') {
  router.post('/mock-pay', requireAuth, validate({ body: mockPaySchema }), mockPay);
}

// Only players pay for their own bookings (ownership is checked in the controller).
router.post('/order', requireAuth, requireRole('PLAYER'), validate({ body: createOrderSchema }), createPaymentOrder);
router.post('/verify', requireAuth, requireRole('PLAYER'), validate({ body: verifyPaymentSchema }), verifyPayment);

export default router;
