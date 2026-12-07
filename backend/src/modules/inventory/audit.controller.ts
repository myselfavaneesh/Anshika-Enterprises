import { Request, Response } from 'express';
import { asyncHandler } from '../../core/http/asyncHandler';
import { InventoryAuditSchema } from './inventory.validator';
import { AuditService } from './audit.service';

export const getAudits = asyncHandler(async (_req: Request, res: Response): Promise<void> => {
  const audits = await AuditService.listAudits();
  res.json(audits);
});

export const createAudit = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const parsed = InventoryAuditSchema.parse(req.body);
  const audit = await AuditService.createAudit(parsed);
  res.status(201).json(audit);
});
