/**
 * Pure profit computation for a sale record.
 * Uses serialized unit actual purchasePrice when available, falling back to product catalog cost.
 */
export function calculateSaleProfit(sale: any): number {
  const revenue = Number(sale?.grandTotal || 0);
  let totalCost = 0;

  const productUnits = sale?.productUnits || [];
  const saleItems = sale?.saleItems || [];

  if (productUnits.length > 0) {
    const unitCost = productUnits.reduce((acc: number, u: any) => acc + Number(u.purchasePrice || 0), 0);
    const nonSerialCost = saleItems
      .filter((item: any) => item.product && !item.product.trackSerials)
      .reduce(
        (acc: number, item: any) => acc + Number(item.quantity || 0) * Number(item.product?.purchasePrice || 0),
        0
      );
    totalCost = unitCost + nonSerialCost;
  } else if (saleItems.length > 0) {
    totalCost = saleItems.reduce((acc: number, item: any) => {
      const itemCost = Number(item.product?.purchasePrice || 0);
      return acc + Number(item.quantity || 0) * itemCost;
    }, 0);
  }

  return Math.round((revenue - totalCost) * 100) / 100;
}
