import { Router } from 'express';
import { getApiKeys, createApiKey, revokeApiKey } from '../../controllers/client/apiKeyController.js';
import clientAuthMiddleware from '../../middleware/client/clientAuthMiddleware.js';
import planAccessMiddleware from '../../middleware/client/planAccessMiddleware.js';

const router = Router();

router.get('/', clientAuthMiddleware, getApiKeys);
router.post('/', clientAuthMiddleware, createApiKey);
router.delete('/:id', clientAuthMiddleware, revokeApiKey);

export default router;