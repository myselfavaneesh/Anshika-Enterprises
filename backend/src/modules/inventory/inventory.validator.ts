import { z } from 'zod';

export const StockInSchema = z.object({
  productId: z.string().min(1, 'productId is required'),
  purchaseInvoiceNumber: z.string().optional(),
  supplierName: z.string().optional(),
  serialNumbers: z.array(z.string().trim().min(1)).optional(),
  quantity: z.number().int().min(1).optional(),
  purchasePrice: z.number().min(0).optional(),
});

export const StockOutSchema = z.object({
  productId: z.string().min(1, 'productId is required'),
  serialNumbers: z.array(z.string().trim().min(1)).optional(),
  quantity: z.number().int().min(1).optional(),
});

export const UpdateSerialSchema = z.object({
  serialNumber: z.string().trim().min(1, 'Serial number cannot be empty').optional(),
  purchasePrice: z.preprocess((val) => {
    if (val === undefined) return undefined;
    if (val === '' || val === null) return null;
    const num = Number(val);
    return Number.isNaN(num) ? undefined : num;
  }, z.union([z.number().min(0, 'Purchase price must be non-negative'), z.null()]).optional()),
  status: z.enum(['IN_STOCK', 'SOLD', 'DEFECTIVE', 'RETURNED', 'DAMAGED']).optional(),
});

export const WarehouseSchema = z.object({
  name: z.string().trim().min(1, 'Warehouse name is required').max(150),
  location: z.string().trim().max(255).optional().nullable(),
  isActive: z.boolean().optional().default(true),
});

export const StockTransferSchema = z.object({
  fromWarehouseId: z.string().min(1, 'Source warehouse is required'),
  toWarehouseId: z.string().min(1, 'Destination warehouse is required'),
  productUnitIds: z.array(z.string().min(1)).min(1, 'At least one unit is required'),
  notes: z.string().max(500).optional().nullable(),
});

export const InventoryAuditSchema = z.object({
  warehouseId: z.string().min(1, 'Warehouse is required'),
  conductedBy: z.string().max(150).optional().nullable(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        expectedQty: z.number().int().min(0),
        actualQty: z.number().int().min(0),
        notes: z.string().max(500).optional().nullable(),
      })
    )
    .min(1, 'At least one audit item is required'),
});
