import { Router } from 'express';
import {
  getPurchaseOrders,
  getPurchaseOrderById,
  createPurchaseOrder,
  updatePurchaseOrder,
  updatePurchaseOrderStatus,
  receiveGoods,
  deletePurchaseOrder,
  getSuppliers
} from '../../controllers/client/purchaseOrderController.js';
import clientAuthMiddleware from '../../middleware/client/clientAuthMiddleware.js';

const router = Router();

router.use(clientAuthMiddleware);

router.get('/', getPurchaseOrders);
router.get('/suppliers', getSuppliers);
router.get('/:id', getPurchaseOrderById);
router.post('/', createPurchaseOrder);
router.put('/:id', updatePurchaseOrder);
router.patch('/:id/status', updatePurchaseOrderStatus);
router.put('/:id/receive', receiveGoods);
router.delete('/:id', deletePurchaseOrder);

export default router;