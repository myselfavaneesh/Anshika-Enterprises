export const SHOP_STATE_CODE = '09';

export interface LineCalcInput {
  unitPrice: number;
  quantity: number;
  wattage?: number;
  gstRate: number;
  isGstInclusive: boolean;
  isTaxExempt: boolean;
  isInterState: boolean;
}

export interface LineCalcResult {
  effectiveQty: number;
  taxableUnitPrice: number;
  taxableTotalPrice: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  taxAmount: number;
  totalPrice: number;
}

export function calculateLineMetrics(input: LineCalcInput): LineCalcResult {
  const effectiveQty = (input.wattage || 0) > 0 ? input.quantity * input.wattage! : input.quantity;
  const effectiveGst = input.isTaxExempt ? 0 : Number(input.gstRate || 0);
  const rawTotal = Number((input.unitPrice * effectiveQty).toFixed(2));

  let taxableTotalPrice = rawTotal;
  let taxAmount = 0;

  if (effectiveGst > 0) {
    if (input.isGstInclusive) {
      taxableTotalPrice = Number((rawTotal / (1 + effectiveGst / 100)).toFixed(2));
      taxAmount = Number((rawTotal - taxableTotalPrice).toFixed(2));
    } else {
      taxableTotalPrice = rawTotal;
      taxAmount = Number((rawTotal * (effectiveGst / 100)).toFixed(2));
    }
  }

  const taxableUnitPrice = effectiveQty > 0 ? Number((taxableTotalPrice / effectiveQty).toFixed(2)) : 0;

  let cgstAmount = 0;
  let sgstAmount = 0;
  let igstAmount = 0;

  if (input.isInterState) {
    igstAmount = taxAmount;
  } else {
    cgstAmount = Number((taxAmount / 2).toFixed(2));
    sgstAmount = Number((taxAmount - cgstAmount).toFixed(2));
  }

  const totalPrice = input.isGstInclusive ? rawTotal : Number((taxableTotalPrice + taxAmount).toFixed(2));

  return {
    effectiveQty,
    taxableUnitPrice,
    taxableTotalPrice,
    cgstAmount,
    sgstAmount,
    igstAmount,
    taxAmount,
    totalPrice,
  };
}

export function calculateServiceTax(
  amount: number,
  gstRate: number,
  isGstInclusive: boolean,
  isTaxExempt: boolean,
  isInterState: boolean
) {
  const effectiveRate = isTaxExempt ? 0 : Number(gstRate || 0);
  let taxableAmount = amount;
  let taxAmount = 0;

  if (effectiveRate > 0) {
    if (isGstInclusive) {
      taxableAmount = Number((amount / (1 + effectiveRate / 100)).toFixed(2));
      taxAmount = Number((amount - taxableAmount).toFixed(2));
    } else {
      taxableAmount = amount;
      taxAmount = Number((amount * (effectiveRate / 100)).toFixed(2));
    }
  }

  const igstAmount = isInterState ? taxAmount : 0;
  const cgstAmount = isInterState ? 0 : Number((taxAmount / 2).toFixed(2));
  const sgstAmount = isInterState ? 0 : Number((taxAmount - cgstAmount).toFixed(2));
  const totalAmount = isGstInclusive ? amount : Number((taxableAmount + taxAmount).toFixed(2));

  return {
    taxableAmount,
    cgstAmount,
    sgstAmount,
    igstAmount,
    taxAmount,
    totalAmount,
  };
}
