import { Request, Response } from 'express';
import { asyncHandler } from '../../core/http/asyncHandler';
import { PurchaseInputSchema } from './purchase.validator';
import { PurchaseService } from './purchase.service';

export const createPurchase = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const validatedData = PurchaseInputSchema.parse(req.body);
  const purchase = await PurchaseService.createPurchase(validatedData);
  res.status(201).json(purchase);
});

export const getPurchases = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const result = await PurchaseService.listPurchases(req.query);
  res.json(result);
});

export const getPurchaseById = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const purchase = await PurchaseService.getPurchaseById(req.params.id as string);
  res.json(purchase);
});

export const deletePurchase = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  await PurchaseService.deletePurchase(req.params.id as string);
  res.json({ message: 'Purchase deleted successfully' });
});

export const updatePurchase = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const validatedData = PurchaseInputSchema.parse(req.body);
  const purchase = await PurchaseService.updatePurchase(req.params.id as string, validatedData);
  res.status(200).json(purchase);
});
