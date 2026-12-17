import { Response } from 'express';
import { asyncHandler } from '../../core/http/asyncHandler';
import { AuthRequest } from '../../core/security/auth.middleware';
import { isStaffRole } from '../../core/security/staffShield';
import { NotFoundError } from '../../core/database/errors';
import { CustomerSchema } from './party.validator';
import { PartyService } from './party.service';
import { LedgerService } from './ledger.service';

export const getCustomers = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const customers = await PartyService.list('customer', req.query.lite === 'true');
  res.json(customers);
});

export const createCustomer = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = CustomerSchema.parse(req.body);
  const customer = await PartyService.create('customer', parsed);
  res.status(201).json(customer);
});

export const updateCustomer = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = CustomerSchema.parse(req.body);
  const customer = await PartyService.update('customer', req.params.id as string, parsed);
  res.json(customer);
});

export const getCustomerLedger = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const { startDate, endDate } = req.query as { startDate?: string; endDate?: string };
  const result = await LedgerService.getCustomerLedger(
    req.params.id as string,
    startDate,
    endDate,
    isStaffRole(req.user)
  );
  if (!result) {
    throw new NotFoundError('Customer not found');
  }
  res.json(result);
});

export const downloadCustomerLedgerPdf = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const { startDate, endDate, typeFilter, search } = req.query as Record<string, string | undefined>;
  const result = await LedgerService.generatePartyStatementPdf({
    kind: 'customer',
    partyId: req.params.id as string,
    startDate,
    endDate,
    typeFilter,
    search,
    tenantId: req.user?.tenantId,
    role: req.user?.role,
  });
  if (!result) {
    throw new NotFoundError('Customer not found');
  }
  const safeName = result.partyName.replace(/[^a-zA-Z0-9_-]+/g, '_');
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${safeName}_Account_Statement.pdf"`);
  res.send(result.buffer);
});

export const deleteCustomer = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  await PartyService.softDelete('customer', req.params.id as string);
  res.json({ message: 'Customer deleted' });
});
