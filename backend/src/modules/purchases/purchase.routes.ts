import { Router } from 'express';
import { authenticate, checkActive, forbidRole, requirePermission } from '../../core/security/auth.middleware';
import {
  createPurchase,
  getPurchases,
  getPurchaseById,
  deletePurchase,
  updatePurchase,
} from './purchase.controller';

const router = Router();

router.use(authenticate);
router.use(checkActive);
router.use(forbidRole('staff'));

router.get('/', requirePermission('purchases:view'), getPurchases);
router.post('/', requirePermission('purchases:create'), createPurchase);
router.get('/:id', requirePermission('purchases:view'), getPurchaseById);
router.put('/:id', requirePermission('purchases:edit'), updatePurchase);
router.delete('/:id', requirePermission('purchases:delete'), deletePurchase);

export default router;
