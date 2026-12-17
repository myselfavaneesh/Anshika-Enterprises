import express from 'express';
import { authenticate, checkActive, requirePermission } from '../../core/security/auth.middleware';
import { validate } from '../../core/security/validate.middleware';
import { SupplierSchema } from './party.validator';
import {
  getSuppliers,
  createSupplier,
  updateSupplier,
  getSupplierLedger,
  downloadSupplierLedgerPdf,
  deleteSupplier,
} from './supplier.controller';

const router = express.Router();

router.use(authenticate);
router.use(checkActive);

router.get('/', requirePermission('parties:view'), getSuppliers);
router.post('/', requirePermission('parties:create'), validate(SupplierSchema), createSupplier);
router.put('/:id', requirePermission('parties:edit'), validate(SupplierSchema), updateSupplier);
router.delete('/:id', requirePermission('parties:delete'), deleteSupplier);
router.get('/:id/ledger', requirePermission('parties:view'), getSupplierLedger);
router.get('/:id/ledger/pdf', requirePermission('parties:view'), downloadSupplierLedgerPdf);

export default router;
