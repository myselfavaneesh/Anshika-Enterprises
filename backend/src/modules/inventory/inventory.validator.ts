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
