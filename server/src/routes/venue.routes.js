import { Router } from 'express';
import {
  listVenues,
  listCities,
  getVenue,
  listMyVenues,
  createVenue,
  updateVenue,
  deleteVenue,
} from '../controllers/venue.controller.js';
import { createCourt } from '../controllers/court.controller.js';
import { validate } from '../middleware/validate.js';
import { requireAuth, requireRole, optionalAuth } from '../middleware/auth.js';
import { idParamSchema, venueIdParamSchema } from '../validators/common.validator.js';
import {
  createVenueSchema,
  updateVenueSchema,
  venueQuerySchema,
} from '../validators/venue.validator.js';
import { createCourtSchema } from '../validators/court.validator.js';

const router = Router();
const ownerOnly = [requireAuth, requireRole('OWNER', 'ADMIN')];

// Public. Fixed paths (/cities, /mine) must come BEFORE /:id,
// otherwise Express would treat "mine" as an id.
router.get('/', validate({ query: venueQuerySchema }), listVenues);
router.get('/cities', listCities);
router.get('/mine', ...ownerOnly, listMyVenues);
router.get('/:id', optionalAuth, validate({ params: idParamSchema }), getVenue);

// Owner
router.post('/', ...ownerOnly, validate({ body: createVenueSchema }), createVenue);
router.patch('/:id', ...ownerOnly, validate({ params: idParamSchema, body: updateVenueSchema }), updateVenue);
router.delete('/:id', ...ownerOnly, validate({ params: idParamSchema }), deleteVenue);

// Courts are created under their venue
router.post(
  '/:venueId/courts',
  ...ownerOnly,
  validate({ params: venueIdParamSchema, body: createCourtSchema }),
  createCourt
);

export default router;
