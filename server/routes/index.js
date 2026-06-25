import { Router } from 'express';
import adminRoutes from './admin/index.js';
import clientRoutes from './client/index.js';
import publicRoutes from './public/index.js';

const router = Router();

router.use('/admin', adminRoutes);
router.use('/client', clientRoutes);
router.use('/', publicRoutes);

export default router;