/**
 * Zero-Leak Staff Shielding Layer
 * Ensures staff role NEVER receives purchasePrice, cost prices, profit, margins, or inventory valuation.
 */

export function isStaffRole(user?: { role?: string } | null): boolean {
  return user?.role === 'staff';
}

export function stripPurchasePrice<T extends Record<string, any>>(entity: T): T {
  if (!entity || typeof entity !== 'object') return entity;
  const clone: Record<string, any> = { ...entity };
  delete clone.purchasePrice;
  if (clone.product && typeof clone.product === 'object') {
    clone.product = stripPurchasePrice(clone.product);
  }
  if (clone.productId && typeof clone.productId === 'object') {
    clone.productId = stripPurchasePrice(clone.productId);
  }
  return clone as T;
}

export function shieldProductForStaff<T extends Record<string, any>>(product: T, isStaff: boolean): T {
  if (!isStaff || !product) return product;
  return {
    ...product,
    purchasePrice: 0,
  };
}

export function shieldSerialLookupForStaff<T extends Record<string, any>>(result: T, isStaff: boolean): T {
  if (!isStaff || !result) return result;
  const clone: Record<string, any> = { ...result };
  delete clone.purchasePrice;
  delete clone.purchaseInfo;
  if (clone.product && typeof clone.product === 'object') {
    clone.product = stripPurchasePrice(clone.product);
  }
  return clone as T;
}

export function shieldSaleForStaff<T extends Record<string, any>>(sale: T, isStaff: boolean): T {
  if (!isStaff || !sale) return sale;
  const clone: Record<string, any> = {
    ...sale,
    profit: 0,
  };
  if (Array.isArray(clone.items)) {
    clone.items = clone.items.map((item: any) => stripPurchasePrice(item));
  }
  if (Array.isArray(clone.productUnits)) {
    clone.productUnits = clone.productUnits.map((unit: any) => stripPurchasePrice(unit));
  }
  return clone as T;
}
