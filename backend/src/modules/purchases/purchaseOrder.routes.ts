import express from 'express';
import { authenticate, checkActive, forbidRole, requirePermission } from '../../core/security/auth.middleware';
import {
  getPurchaseOrders,
  createPurchaseOrder,
  updatePurchaseOrderStatus,
} from './purchaseOrder.controller';

const router = express.Router();

router.use(authenticate);
router.use(checkActive);
router.use(forbidRole('staff'));

router.get('/', requirePermission('purchases:view'), getPurchaseOrders);
router.post('/', requirePermission('purchases:create'), createPurchaseOrder);
router.patch('/:id/status', requirePermission('purchases:edit'), updatePurchaseOrderStatus);

export default router;
