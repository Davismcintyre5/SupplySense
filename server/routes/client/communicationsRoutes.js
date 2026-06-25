import { Router } from 'express';
import { getCommunications, createCommunication, updateCommunication, deleteCommunication, sendCommunication } from '../../controllers/client/communicationsController.js';
import clientAuthMiddleware from '../../middleware/client/clientAuthMiddleware.js';

const router = Router();

router.get('/', clientAuthMiddleware, getCommunications);
router.post('/', clientAuthMiddleware, createCommunication);
router.put('/:id', clientAuthMiddleware, updateCommunication);
router.delete('/:id', clientAuthMiddleware, deleteCommunication);
router.post('/:id/send', clientAuthMiddleware, sendCommunication);

export default router;