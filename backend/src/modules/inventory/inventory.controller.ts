import { Response } from 'express';
import { asyncHandler } from '../../core/http/asyncHandler';
import { AuthRequest } from '../../core/security/auth.middleware';
import { BadRequestError } from '../../core/database/errors';
import { isStaffRole } from '../../core/security/staffShield';
import { StockInSchema, StockOutSchema, UpdateSerialSchema } from './inventory.validator';
import { InventoryService } from './inventory.service';

export const getInventory = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const result = await InventoryService.listInventory(req.query);
  res.json(result);
});

export const stockIn = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = StockInSchema.parse(req.body);
  await InventoryService.stockIn(parsed);
  res.status(201).json({ message: 'Stock added successfully' });
});

export const stockOut = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = StockOutSchema.parse(req.body);
  await InventoryService.stockOut(parsed.productId, {
    serialNumbers: parsed.serialNumbers,
    quantity: parsed.quantity,
  });
  res.json({ message: 'Stock removed successfully' });
});

export const getSerials = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const productId = req.params.productId as string;
  const status = typeof req.query.status === 'string' ? req.query.status : undefined;
  const result = await InventoryService.getSerials(productId, status, isStaffRole(req.user));
  res.json(result);
});

export const searchSerials = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const q = req.query.q;
  if (!q || typeof q !== 'string') {
    throw new BadRequestError('Query parameter q is required');
  }
  const result = await InventoryService.searchSerials(q, isStaffRole(req.user));
  res.json(result);
});

export const updateSerial = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const id = req.params.id as string;
  if (!id) {
    throw new BadRequestError('Serial ID is required');
  }

  const parsed = UpdateSerialSchema.safeParse(req.body);
  if (!parsed.success) {
    const messages = parsed.error.issues?.map((i) => i.message).join(', ') || 'Validation error';
    throw new BadRequestError(messages);
  }

  try {
    const result = await InventoryService.updateSerial(id, parsed.data, isStaffRole(req.user));
    res.json(result);
  } catch (error: any) {
    if (error.code === 'P2002') {
      res.status(400).json({ error: 'A product with this serial number already exists' });
      return;
    }
    throw error;
  }
});

export const serialLookup = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const q = req.query.q;
  if (!q || typeof q !== 'string' || q.trim().length === 0) {
    throw new BadRequestError('Serial number query is required');
  }
  const result = await InventoryService.serialLookup(q, isStaffRole(req.user));
  res.json(result);
});

export const deleteSerial = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const id = req.params.id as string;
  if (!id) {
    throw new BadRequestError('Serial ID is required');
  }
  await InventoryService.deleteSerial(id);
  res.json({ message: 'Serial number deleted successfully' });
});
