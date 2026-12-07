import { Request, Response } from 'express';
import { asyncHandler } from '../../core/http/asyncHandler';
import { PurchaseOrderSchema, PurchaseOrderStatusSchema } from './purchase.validator';
import { PurchaseOrderService } from './purchaseOrder.service';

export const getPurchaseOrders = asyncHandler(async (_req: Request, res: Response): Promise<void> => {
  const pos = await PurchaseOrderService.list();
  res.json(pos);
});

export const createPurchaseOrder = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const parsed = PurchaseOrderSchema.parse(req.body);
  const po = await PurchaseOrderService.create(parsed);
  res.status(201).json(po);
});

export const updatePurchaseOrderStatus = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { status } = PurchaseOrderStatusSchema.parse(req.body);
  const po = await PurchaseOrderService.updateStatus(req.params.id as string, status);
  res.json(po);
});
