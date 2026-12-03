import { Router } from 'express';
import authRoutes from './auth.routes.js';
import venueRoutes from './venue.routes.js';
import courtRoutes from './court.routes.js';
import bookingRoutes from './booking.routes.js';
import paymentRoutes from './payment.routes.js';
import ownerRoutes from './owner.routes.js';
import adminRoutes from './admin.routes.js';
import { paymentMode } from '../lib/razorpay.js';
import { emailMode } from '../lib/email.js';

// All API routes are mounted here under /api.
const router = Router();

// Also tells the frontend how payments work ('mock' = demo, 'razorpay', 'disabled')
router.get('/health', (req, res) => {
  res.json({ success: true, status: 'ok', payments: paymentMode, email: emailMode, time: new Date().toISOString() });
});

router.use('/auth', authRoutes);
router.use('/venues', venueRoutes);
router.use('/courts', courtRoutes);
router.use('/bookings', bookingRoutes);
router.use('/payments', paymentRoutes);
router.use('/owner', ownerRoutes); // owner dashboard
router.use('/admin', adminRoutes); // admin panel

export default router;
