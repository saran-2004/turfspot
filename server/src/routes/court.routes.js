import { Router } from 'express';
import { updateCourt, deleteCourt } from '../controllers/court.controller.js';
import { validate } from '../middleware/validate.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { idParamSchema } from '../validators/common.validator.js';
import { updateCourtSchema } from '../validators/court.validator.js';

const router = Router();

router.use(requireAuth, requireRole('OWNER', 'ADMIN'));

router.patch('/:id', validate({ params: idParamSchema, body: updateCourtSchema }), updateCourt);
router.delete('/:id', validate({ params: idParamSchema }), deleteCourt);

export default router;
