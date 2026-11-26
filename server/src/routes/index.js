import { Router } from 'express';
import authRoutes from './auth.routes.js';
import venueRoutes from './venue.routes.js';
import courtRoutes from './court.routes.js';
import bookingRoutes from './booking.routes.js';
import paymentRoutes from './payment.routes.js';

// All API routes are mounted here under /api.
// Coming next:
//   Step 6: router.use('/admin', adminRoutes);
const router = Router();

router.get('/health', (req, res) => {
  res.json({ success: true, status: 'ok', time: new Date().toISOString() });
});

router.use('/auth', authRoutes);
router.use('/venues', venueRoutes);
router.use('/courts', courtRoutes);
router.use('/bookings', bookingRoutes);
router.use('/payments', paymentRoutes);

export default router;
