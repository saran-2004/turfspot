import { Router } from 'express';
import { updateCourt, deleteCourt } from '../controllers/court.controller.js';
import { getCourtAvailability } from '../controllers/booking.controller.js';
import { validate } from '../middleware/validate.js';
import { requireAuth, requireRole, optionalAuth } from '../middleware/auth.js';
import { idParamSchema } from '../validators/common.validator.js';
import { updateCourtSchema } from '../validators/court.validator.js';
import { availabilityQuerySchema } from '../validators/booking.validator.js';

const router = Router();
const ownerOnly = [requireAuth, requireRole('OWNER', 'ADMIN')];

// Public: slot grid for one day. optionalAuth lets the owner check
// availability of an inactive court or an unapproved venue.
router.get(
  '/:id/availability',
  optionalAuth,
  validate({ params: idParamSchema, query: availabilityQuerySchema }),
  getCourtAvailability
);

// Owner
router.patch('/:id', ...ownerOnly, validate({ params: idParamSchema, body: updateCourtSchema }), updateCourt);
router.delete('/:id', ...ownerOnly, validate({ params: idParamSchema }), deleteCourt);

export default router;
