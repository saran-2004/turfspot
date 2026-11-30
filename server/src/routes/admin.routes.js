import { Router } from 'express';
import {
  getAdminStats,
  listAdminVenues,
  setVenueApproval,
  listAdminBookings,
  listAdminUsers,
} from '../controllers/admin.controller.js';
import { validate } from '../middleware/validate.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { idParamSchema } from '../validators/common.validator.js';
import {
  adminBookingsQuerySchema,
  adminUsersQuerySchema,
  adminVenuesQuerySchema,
  approvalSchema,
} from '../validators/dashboard.validator.js';

// Admin panel. Admins can also edit any venue/court (venue + court routes allow ADMIN)
// and cancel any booking (PATCH /api/bookings/:id/cancel).
const router = Router();
router.use(requireAuth, requireRole('ADMIN'));

router.get('/stats', getAdminStats);
router.get('/venues', validate({ query: adminVenuesQuerySchema }), listAdminVenues);
router.patch('/venues/:id/approval', validate({ params: idParamSchema, body: approvalSchema }), setVenueApproval);
router.get('/bookings', validate({ query: adminBookingsQuerySchema }), listAdminBookings);
router.get('/users', validate({ query: adminUsersQuerySchema }), listAdminUsers);

export default router;
