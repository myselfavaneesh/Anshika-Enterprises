import { Router } from 'express';
import { authenticate, checkActive, requirePermission } from '../../core/security/auth.middleware';
import { validate } from '../../core/security/validate.middleware';
import { BulkPaymentSchema, PaymentSchema } from './party.validator';
import {
  recordPayment,
  getLedger,
  updatePayment,
  deletePayment,
  bulkRecordPayment,
} from './payment.controller';

const router = Router();

router.use(authenticate);
router.use(checkActive);

router.post('/', requirePermission('payments:create'), validate(PaymentSchema), recordPayment);
router.post('/bulk', requirePermission('payments:create'), validate(BulkPaymentSchema), bulkRecordPayment);
router.get('/ledger', requirePermission('payments:view'), getLedger);
router.put('/:id', requirePermission('payments:create'), updatePayment);
router.delete('/:id', requirePermission('payments:create'), deletePayment);

export default router;
