import { z } from 'zod';

export const PurchaseItemSchema = z.object({
  productId: z.string().min(1, 'productId is required'),
  quantity: z.number().min(1, 'quantity must be at least 1'),
  unitPrice: z.number().min(0),
  taxableUnitPrice: z.number().min(0),
  taxableTotalPrice: z.number().min(0),
  serialNumbers: z.array(z.string()).optional(),
});

export const PurchaseInputSchema = z.object({
  purchaseInvoiceNumber: z.string().trim().min(1, 'Purchase invoice number is required'),
  supplierId: z.string().min(1, 'supplierId is required'),
  items: z.array(PurchaseItemSchema).min(1, 'At least one item is required'),
  subtotal: z.number().min(0),
  discount: z.number().min(0).default(0),
  taxableAmount: z.number().min(0),
  taxRate: z.number().min(0).default(0),
  taxAmount: z.number().min(0).default(0),
  cgstAmount: z.number().min(0).default(0),
  sgstAmount: z.number().min(0).default(0),
  grandTotal: z.number().min(0),
  amountPaid: z.number().min(0).default(0),
  paymentMode: z.string().optional(),
});

export const PurchaseOrderSchema = z.object({
  supplierId: z.string().min(1, 'supplierId is required'),
  expectedDate: z.string().optional().nullable(),
  notes: z.string().max(1000).optional().nullable(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().min(1),
        unitPrice: z.number().min(0),
      })
    )
    .min(1, 'At least one item is required'),
});

export const PurchaseOrderStatusSchema = z.object({
  status: z.enum(['DRAFT', 'SENT', 'PARTIAL', 'COMPLETED', 'CANCELLED']),
});

export type PurchaseItemInput = z.infer<typeof PurchaseItemSchema>;
export type PurchaseInput = z.infer<typeof PurchaseInputSchema>;
export type PurchaseOrderInput = z.infer<typeof PurchaseOrderSchema>;
