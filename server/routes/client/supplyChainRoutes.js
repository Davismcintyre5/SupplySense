import { Router } from 'express';
import { getPurchaseOrders, createPurchaseOrder, updatePurchaseOrder, deletePurchaseOrder, getSuppliers } from '../../controllers/client/supplyChainController.js';
import clientAuthMiddleware from '../../middleware/client/clientAuthMiddleware.js';
import planAccessMiddleware from '../../middleware/client/planAccessMiddleware.js';

const router = Router();

router.get('/purchase-orders', clientAuthMiddleware, planAccessMiddleware(['supply_chain']), getPurchaseOrders);
router.post('/purchase-orders', clientAuthMiddleware, planAccessMiddleware(['supply_chain']), createPurchaseOrder);
router.put('/purchase-orders/:id', clientAuthMiddleware, planAccessMiddleware(['supply_chain']), updatePurchaseOrder);
router.delete('/purchase-orders/:id', clientAuthMiddleware, planAccessMiddleware(['supply_chain']), deletePurchaseOrder);
router.get('/suppliers', clientAuthMiddleware, planAccessMiddleware(['supply_chain']), getSuppliers);

export default router;