import { Router } from 'express';
import { getAuditLogs, getAuditStats } from '../../controllers/client/auditLogController.js';
import clientAuthMiddleware from '../../middleware/client/clientAuthMiddleware.js';

const router = Router();

router.get('/', clientAuthMiddleware, getAuditLogs);
router.get('/stats', clientAuthMiddleware, getAuditStats);

export default router;