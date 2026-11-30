import { Router } from 'express';
import { getOwnerStats, listOwnerBookings } from '../controllers/owner.controller.js';
import { validate } from '../middleware/validate.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { ownerBookingsQuerySchema } from '../validators/dashboard.validator.js';

// Owner dashboard. Venue/court editing stays in venue.routes.js and court.routes.js;
// owners cancel bookings with the normal PATCH /api/bookings/:id/cancel.
const router = Router();
router.use(requireAuth, requireRole('OWNER'));

router.get('/stats', getOwnerStats);
router.get('/bookings', validate({ query: ownerBookingsQuerySchema }), listOwnerBookings);

export default router;
