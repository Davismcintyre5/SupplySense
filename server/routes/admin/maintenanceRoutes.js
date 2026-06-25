import { Router } from 'express';
import { getMaintenanceStatus, updateMaintenance, sendMaintenanceAnnouncement } from '../../controllers/admin/maintenanceController.js';
import adminAuthMiddleware from '../../middleware/admin/adminAuthMiddleware.js';
import superAdminMiddleware from '../../middleware/admin/superAdminMiddleware.js';

const router = Router();

router.get('/', adminAuthMiddleware, superAdminMiddleware, getMaintenanceStatus);
router.put('/', adminAuthMiddleware, superAdminMiddleware, updateMaintenance);
router.post('/announce', adminAuthMiddleware, superAdminMiddleware, sendMaintenanceAnnouncement);

export default router;