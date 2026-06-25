import { Router } from 'express';
import landingRoutes from '../client/landingRoutes.js';

const router = Router();

router.use('/landing', landingRoutes);

export default router;