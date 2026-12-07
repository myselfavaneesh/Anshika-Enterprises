import { Request, Response } from 'express';
import { asyncHandler } from '../../core/http/asyncHandler';
import { NotFoundError } from '../../core/database/errors';
import { SupplierSchema } from './party.validator';
import { PartyService } from './party.service';
import { LedgerService } from './ledger.service';

export const getSuppliers = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const suppliers = await PartyService.list('supplier', req.query.lite === 'true');
  res.json(suppliers);
});

export const createSupplier = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const parsed = SupplierSchema.parse(req.body);
  const supplier = await PartyService.create('supplier', parsed);
  res.status(201).json(supplier);
});

export const updateSupplier = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const parsed = SupplierSchema.parse(req.body);
  const supplier = await PartyService.update('supplier', req.params.id as string, parsed);
  res.json(supplier);
});

export const getSupplierLedger = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { startDate, endDate } = req.query as { startDate?: string; endDate?: string };
  const result = await LedgerService.getSupplierLedger(req.params.id as string, startDate, endDate);
  if (!result) {
    throw new NotFoundError('Supplier not found');
  }
  res.json(result);
});

export const deleteSupplier = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  await PartyService.softDelete('supplier', req.params.id as string);
  res.json({ message: 'Supplier deleted' });
});
