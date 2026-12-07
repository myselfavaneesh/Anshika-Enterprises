import { Request, Response } from 'express';
import { asyncHandler } from '../../core/http/asyncHandler';
import { StockTransferSchema, WarehouseSchema } from './inventory.validator';
import { WarehouseService } from './warehouse.service';

export const getWarehouses = asyncHandler(async (_req: Request, res: Response): Promise<void> => {
  const warehouses = await WarehouseService.listWarehouses();
  res.json(warehouses);
});

export const createWarehouse = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const parsed = WarehouseSchema.parse(req.body);
  const warehouse = await WarehouseService.createWarehouse(parsed);
  res.status(201).json(warehouse);
});

export const updateWarehouse = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const parsed = WarehouseSchema.parse(req.body);
  const warehouse = await WarehouseService.updateWarehouse(req.params.id as string, parsed);
  res.json(warehouse);
});

export const deleteWarehouse = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  await WarehouseService.deleteWarehouse(req.params.id as string);
  res.json({ message: 'Warehouse deleted successfully' });
});

export const getStockTransfers = asyncHandler(async (_req: Request, res: Response): Promise<void> => {
  const transfers = await WarehouseService.listTransfers();
  res.json(transfers);
});

export const createStockTransfer = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const parsed = StockTransferSchema.parse(req.body);
  const transfer = await WarehouseService.createTransfer(parsed);
  res.status(201).json(transfer);
});
