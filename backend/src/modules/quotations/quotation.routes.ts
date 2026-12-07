import { Router } from 'express';
import { authenticate, checkActive, requirePermission } from '../../core/security/auth.middleware';
import { validate } from '../../core/security/validate.middleware';
import { CreateQuotationSchema, QuotationStatusSchema } from './quotation.validator';
import {
  createQuotation,
  getQuotations,
  getQuotationById,
  updateQuotation,
  deleteQuotation,
  convertQuotation,
  downloadQuotationPDF,
  updateQuotationStatus,
} from './quotation.controller';

const router = Router();

router.use(authenticate);
router.use(checkActive);

router.get('/', requirePermission('quotations:view'), getQuotations);
router.post('/', requirePermission('quotations:create'), validate(CreateQuotationSchema), createQuotation);
router.get('/:id/pdf', requirePermission('quotations:view'), downloadQuotationPDF);
router.get('/:id', requirePermission('quotations:view'), getQuotationById);
router.put('/:id', requirePermission('quotations:edit'), validate(CreateQuotationSchema), updateQuotation);
router.patch('/:id/status', requirePermission('quotations:edit'), validate(QuotationStatusSchema), updateQuotationStatus);
router.delete('/:id', requirePermission('quotations:delete'), deleteQuotation);
router.post('/:id/convert', requirePermission('quotations:edit', 'sales:create'), convertQuotation);

export default router;
