import { Router } from 'express';
import {
  getRequisitions,
  createRequisition,
  approveRequisition,
  convertToPO,
  rejectRequisition,
  deleteRequisition
} from '../../controllers/client/requisitionController.js';
import clientAuthMiddleware from '../../middleware/client/clientAuthMiddleware.js';

const router = Router();

router.get('/', clientAuthMiddleware, getRequisitions);
router.post('/', clientAuthMiddleware, createRequisition);
router.put('/:id/approve', clientAuthMiddleware, approveRequisition);
router.post('/:id/convert-to-po', clientAuthMiddleware, convertToPO);
router.put('/:id/reject', clientAuthMiddleware, rejectRequisition);
router.delete('/:id', clientAuthMiddleware, deleteRequisition);

export default router;