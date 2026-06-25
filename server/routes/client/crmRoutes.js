import { Router } from 'express';
import { getLeads, createLead, updateLead, updateLeadStage, deleteLead, getCRMStats } from '../../controllers/client/crmController.js';
import clientAuthMiddleware from '../../middleware/client/clientAuthMiddleware.js';
import planAccessMiddleware from '../../middleware/client/planAccessMiddleware.js';

const router = Router();

router.get('/', clientAuthMiddleware, planAccessMiddleware(['crm']), getLeads);
router.get('/stats', clientAuthMiddleware, planAccessMiddleware(['crm']), getCRMStats);
router.post('/', clientAuthMiddleware, planAccessMiddleware(['crm']), createLead);
router.put('/:id', clientAuthMiddleware, planAccessMiddleware(['crm']), updateLead);
router.put('/:id/stage', clientAuthMiddleware, planAccessMiddleware(['crm']), updateLeadStage);
router.delete('/:id', clientAuthMiddleware, planAccessMiddleware(['crm']), deleteLead);

export default router;