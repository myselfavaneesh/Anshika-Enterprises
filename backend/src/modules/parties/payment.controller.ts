import { Request, Response } from 'express';
import { asyncHandler } from '../../core/http/asyncHandler';
import { BadRequestError } from '../../core/database/errors';
import { mapEntityId } from '../../shared/utils/mapper';
import { BulkPaymentSchema, PaymentSchema, UpdatePaymentSchema } from './party.validator';
import { LedgerService } from './ledger.service';

export const recordPayment = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const data = PaymentSchema.parse(req.body);
  const payment = await LedgerService.recordPayment(data);
  res.status(201).json(mapEntityId(payment));
});

export const bulkRecordPayment = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const paymentsData = BulkPaymentSchema.parse(req.body);
  const payments = await LedgerService.bulkRecordPayments(paymentsData);
  res.status(201).json(payments.map(mapEntityId));
});

export const getLedger = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { entityId, entityType } = req.query;
  if (
    !entityId ||
    typeof entityId !== 'string' ||
    (entityType !== 'CUSTOMER' && entityType !== 'SUPPLIER')
  ) {
    throw new BadRequestError('Valid entityId and entityType (CUSTOMER | SUPPLIER) are required');
  }
  const ledger = await LedgerService.getRawEntityLedger(entityId, entityType);
  res.status(200).json(ledger);
});

export const updatePayment = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const updateData = UpdatePaymentSchema.parse(req.body);
  const updated = await LedgerService.updatePayment(req.params.id as string, updateData);
  res.json(mapEntityId(updated));
});

export const deletePayment = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  await LedgerService.deletePayment(req.params.id as string);
  res.json({ message: 'Payment deleted successfully' });
});
