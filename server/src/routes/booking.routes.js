import { Router } from 'express';
import {
  createBooking,
  listMyBookings,
  getBooking,
  cancelBooking,
} from '../controllers/booking.controller.js';
import { validate } from '../middleware/validate.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { idParamSchema } from '../validators/common.validator.js';
import { createBookingSchema, myBookingsQuerySchema } from '../validators/booking.validator.js';

const router = Router();

// Every booking route needs a logged-in user.
router.use(requireAuth);

// Only players book. (/mine must come before /:id.)
router.post('/', requireRole('PLAYER'), validate({ body: createBookingSchema }), createBooking);
router.get('/mine', validate({ query: myBookingsQuerySchema }), listMyBookings);

// Player who booked, venue owner, or admin (checked in the controller)
router.get('/:id', validate({ params: idParamSchema }), getBooking);
router.patch('/:id/cancel', validate({ params: idParamSchema }), cancelBooking);

export default router;
