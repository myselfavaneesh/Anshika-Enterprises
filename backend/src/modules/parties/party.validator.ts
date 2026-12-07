import { z } from 'zod';

const optionalTrimmedString = (max: number, upper = false) =>
  z.preprocess((val) => {
    if (typeof val !== 'string') return val;
    const trimmed = val.trim();
    if (trimmed === '') return null;
    return upper ? trimmed.toUpperCase() : trimmed;
  }, z.string().max(max).optional().nullable());

export function createPartySchema(entityLabel: 'Customer' | 'Supplier') {
  return z.object({
    name: z.string().trim().min(1, `${entityLabel} name is required`).max(255),
    phone: optionalTrimmedString(20),
    email: z.preprocess((val) => {
      if (typeof val !== 'string') return val;
      const trimmed = val.trim();
      return trimmed === '' ? null : trimmed;
    }, z.string().email('Invalid email address format').max(255).optional().nullable()),
    address: optionalTrimmedString(500),
    gstNumber: optionalTrimmedString(20, true),
    state: optionalTrimmedString(100),
    stateCode: optionalTrimmedString(10),
    group: optionalTrimmedString(50),
    creditLimit: z.preprocess((val) => {
      if (val === '' || val === null || val === undefined) return null;
      const num = Number(val);
      return Number.isNaN(num) ? undefined : num;
    }, z.number().nonnegative('Credit limit must be a non-negative number').optional().nullable()),
    outstandingBalance: z.preprocess((val) => {
      if (val === '' || val === null || val === undefined) return 0;
      const num = Number(val);
      return Number.isNaN(num) ? 0 : num;
    }, z.number().optional().nullable().default(0)),
  });
}

export const CustomerSchema = createPartySchema('Customer');
export const SupplierSchema = createPartySchema('Supplier');

export const PaymentSchema = z.object({
  entityType: z.enum(['CUSTOMER', 'SUPPLIER']),
  entityId: z.string().min(1, 'entityId is required'),
  type: z.enum(['MONEY_IN', 'MONEY_OUT']),
  amount: z.number().positive('amount must be greater than zero'),
  paymentMode: z.string().min(1, 'paymentMode is required').max(50),
  referenceId: z.string().max(100).optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
});

export const UpdatePaymentSchema = z.object({
  amount: z.number().positive().optional(),
  paymentMode: z.string().min(1).max(50).optional(),
  referenceId: z.string().max(100).optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
  type: z.enum(['MONEY_IN', 'MONEY_OUT']).optional(),
});

export const BulkPaymentSchema = z.array(PaymentSchema).min(1, 'At least one payment must be provided');

export type CustomerInput = z.infer<typeof CustomerSchema>;
export type SupplierInput = z.infer<typeof SupplierSchema>;
export type PaymentInput = z.infer<typeof PaymentSchema>;
export type UpdatePaymentInput = z.infer<typeof UpdatePaymentSchema>;
