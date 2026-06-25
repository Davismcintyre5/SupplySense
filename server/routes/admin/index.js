import { Router } from 'express';
import adminAuthRoutes from './adminAuthRoutes.js';
import adminDashboardRoutes from './adminDashboardRoutes.js';
import applicationsRoutes from './applicationsRoutes.js';
import licenseRoutes from './licenseRoutes.js';
import pendingActivationRoutes from './pendingActivationRoutes.js';
import paymentRoutes from './paymentRoutes.js';
import paymentConfigRoutes from './paymentConfigRoutes.js';
import plansPricingRoutes from './plansPricingRoutes.js';
import systemLogsRoutes from './systemLogsRoutes.js';
import adminAnalyticsRoutes from './adminAnalyticsRoutes.js';
import systemSettingsRoutes from './systemSettingsRoutes.js';
import adminUserRoutes from './adminUserRoutes.js';
import legalRoutes from './legalRoutes.js';
import backupRoutes from './backupRoutes.js';
import maintenanceRoutes from './maintenanceRoutes.js';

const router = Router();

router.use('/auth', adminAuthRoutes);
router.use('/dashboard', adminDashboardRoutes);
router.use('/applications', applicationsRoutes);
router.use('/licenses', licenseRoutes);
router.use('/pending-activations', pendingActivationRoutes);
router.use('/payments', paymentRoutes);
router.use('/payment-config', paymentConfigRoutes);
router.use('/plans-pricing', plansPricingRoutes);
router.use('/logs', systemLogsRoutes);
router.use('/analytics', adminAnalyticsRoutes);
router.use('/settings', systemSettingsRoutes);
router.use('/users', adminUserRoutes);
router.use('/legal', legalRoutes);
router.use('/backups', backupRoutes);
router.use('/maintenance', maintenanceRoutes);

export default router;