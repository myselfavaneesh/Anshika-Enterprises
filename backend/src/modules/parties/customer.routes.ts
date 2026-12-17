import express from 'express';
import { authenticate, checkActive, requirePermission } from '../../core/security/auth.middleware';
import { validate } from '../../core/security/validate.middleware';
import { CustomerSchema } from './party.validator';
import {
  getCustomers,
  createCustomer,
  updateCustomer,
  getCustomerLedger,
  downloadCustomerLedgerPdf,
  deleteCustomer,
} from './customer.controller';

const router = express.Router();

router.use(authenticate);
router.use(checkActive);

router.get('/', requirePermission('parties:view'), getCustomers);
router.post('/', requirePermission('parties:create'), validate(CustomerSchema), createCustomer);
router.put('/:id', requirePermission('parties:edit'), validate(CustomerSchema), updateCustomer);
router.delete('/:id', requirePermission('parties:delete'), deleteCustomer);
router.get('/:id/ledger', requirePermission('parties:view'), getCustomerLedger);
router.get('/:id/ledger/pdf', requirePermission('parties:view'), downloadCustomerLedgerPdf);

export default router;
