import express from 'express';
import { authenticate, checkActive, requirePermission } from '../../core/security/auth.middleware';
import { validate } from '../../core/security/validate.middleware';
import { CreateSaleSchema } from './sale.validator';
import {
  getSales,
  createSale,
  downloadInvoice,
  getSaleById,
  deleteSale,
  updateSale,
} from './sale.controller';

const router = express.Router();

router.use(authenticate);
router.use(checkActive);

router.get('/', requirePermission('sales:view'), getSales);
router.post('/', requirePermission('sales:create'), validate(CreateSaleSchema), createSale);
router.get('/:id/invoice', requirePermission('sales:view'), downloadInvoice);
router.get('/:id', requirePermission('sales:view'), getSaleById);
router.put('/:id', requirePermission('sales:edit'), validate(CreateSaleSchema), updateSale);
router.delete('/:id', requirePermission('sales:delete'), deleteSale);

export default router;
