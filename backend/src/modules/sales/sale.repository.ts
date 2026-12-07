import crypto from 'crypto';
import { PrismaTransactionClient } from '../../core/database/prisma';
import { BadRequestError, NotFoundError } from '../../core/database/errors';
import { logger } from '../../core/logger/logger';

export interface PreloadedSaleContext {
  productMap: Map<string, any>;
  customer: any;
  unitMap: Map<string, any>;
  inventoryMap: Map<string, number>;
}

export async function preloadSaleContext(
  tx: PrismaTransactionClient,
  items: Array<{ productId: string; serialNumbers?: string[] }>,
  customerId: string
): Promise<PreloadedSaleContext> {
  const uniqueProductIds = Array.from(new Set(items.map((i) => i.productId)));
  const allSerials = Array.from(
    new Set(
      items.flatMap((i) => (i.serialNumbers || []).map((s) => s.trim()).filter(Boolean))
    )
  );

  const [products, customer, existingUnits, inventories] = await Promise.all([
    tx.product.findMany({ where: { id: { in: uniqueProductIds } } }),
    tx.customer.findFirst({ where: { id: customerId, deletedAt: null } }),
    allSerials.length > 0
      ? tx.productUnit.findMany({
          where: { serialNumber: { in: allSerials } },
          include: { sale: { select: { invoiceNumber: true } } },
        })
      : Promise.resolve([]),
    tx.inventory.findMany({
      where: { productId: { in: uniqueProductIds } },
      select: { productId: true, quantity: true },
    }),
  ]);

  if (!customer) {
    throw new NotFoundError('Customer not found');
  }

  const productMap = new Map<string, any>(products.map((p: any) => [p.id, p]));
  for (const pid of uniqueProductIds) {
    if (!productMap.has(pid)) {
      throw new NotFoundError(`Product not found: ${pid}`);
    }
  }

  const unitMap = new Map<string, any>(existingUnits.map((u: any) => [u.serialNumber, u]));
  const inventoryMap = new Map<string, number>(
    inventories.map((inv: any) => [inv.productId, Number(inv.quantity || 0)])
  );

  return { productMap, customer, unitMap, inventoryMap };
}

export async function persistSaleItemsAndStock(
  tx: PrismaTransactionClient,
  params: {
    saleId: string;
    invoiceNumber: string;
    items: any[];
    isTaxExempt: boolean;
    allowQuickInward: boolean;
    context: PreloadedSaleContext;
    actionLabel: 'Sale' | 'Update Sale';
  }
): Promise<void> {
  const { saleId, invoiceNumber, items, isTaxExempt, allowQuickInward, context, actionLabel } = params;
  const { productMap, unitMap, inventoryMap } = context;

  const seenSerialsInInvoice = new Set<string>();
  const saleItemRows: any[] = [];
  const quickInwardUnits: any[] = [];
  const quickInwardTxRows: any[] = [];
  const existingSerialAssignments: Array<{ saleItemId: string; serials: string[] }> = [];
  const nonSerializedQtyMap = new Map<string, number>();

  for (const item of items) {
    const product = productMap.get(item.productId);
    const saleItemId = crypto.randomUUID();

    if (product.trackSerials) {
      const serials = (item.serialNumbers || []).map((s: string) => s.trim()).filter(Boolean);
      if (serials.length !== item.quantity) {
        throw new BadRequestError(
          `Please provide exactly ${item.quantity} serial numbers for product ID: ${item.productId}`
        );
      }

      const toAssign: string[] = [];
      for (const serial of serials) {
        if (seenSerialsInInvoice.has(serial)) {
          throw new BadRequestError(`Duplicate serial number ${serial} in the same invoice.`);
        }
        seenSerialsInInvoice.add(serial);

        const existingUnit = unitMap.get(serial);
        if (!existingUnit) {
          if (!allowQuickInward) {
            throw new BadRequestError(`Serial number ${serial} does not exist in inventory.`);
          }
          const catalogCost = Number(product.purchasePrice || 0);
          const unitCost = item.purchasePrice !== undefined ? Number(item.purchasePrice) : catalogCost;
          quickInwardUnits.push({
            productId: item.productId,
            serialNumber: serial,
            status: 'SOLD',
            purchasePrice: unitCost,
            saleId,
            saleItemId,
            supplierName: 'Direct Inward on Sale',
          });
          quickInwardTxRows.push({
            productId: item.productId,
            transactionType: 'IN',
            quantity: 1,
            referenceType: 'SALE_QUICK_INWARD',
            referenceId: saleId,
            note: `Quick Inward on ${actionLabel} ${invoiceNumber} for serial ${serial}`,
          });
          logger.info('Auto-inwarded missing serial unit during sale', {
            productId: item.productId,
            serial,
            invoiceNumber,
          });
          continue;
        }

        if (existingUnit.status !== 'IN_STOCK') {
          if (existingUnit.sale) {
            throw new BadRequestError(
              `Serial number ${serial} was already sold in invoice ${existingUnit.sale.invoiceNumber}. Duplicate invoice detected.`
            );
          }
          throw new BadRequestError(`Serial number ${serial} is unavailable (status: ${existingUnit.status}).`);
        }

        toAssign.push(serial);
      }

      if (toAssign.length > 0) {
        existingSerialAssignments.push({ saleItemId, serials: toAssign });
      }
    } else {
      nonSerializedQtyMap.set(
        item.productId,
        (nonSerializedQtyMap.get(item.productId) || 0) + Number(item.quantity)
      );
    }

    saleItemRows.push({
      id: saleItemId,
      saleId,
      productId: item.productId,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      totalPrice: item.totalPrice,
      taxableUnitPrice: item.taxableUnitPrice,
      taxableTotalPrice: item.taxableTotalPrice,
      gstRate: isTaxExempt ? 0 : item.gstRate,
      cgstAmount: isTaxExempt ? 0 : item.cgstAmount,
      sgstAmount: isTaxExempt ? 0 : item.sgstAmount,
      igstAmount: isTaxExempt ? 0 : item.igstAmount || 0,
      hsnCode: item.hsnCode || product.hsnCode || null,
      unit: item.unit || product.unit || 'PC',
      wattage: item.wattage || 0,
      comboGroupId: item.comboGroupId || null,
    });
  }

  // Batch insert all SaleItems in 1 query
  await tx.saleItem.createMany({ data: saleItemRows });

  // Batch insert quick-inwarded units in 1 query
  if (quickInwardUnits.length > 0) {
    await tx.productUnit.createMany({ data: quickInwardUnits });
  }

  // Atomic conditional batch assignment for existing IN_STOCK units (1 query per serialized line item)
  for (const assignment of existingSerialAssignments) {
    const updated = await tx.productUnit.updateMany({
      where: {
        serialNumber: { in: assignment.serials },
        status: 'IN_STOCK',
      },
      data: {
        status: 'SOLD',
        saleId,
        saleItemId: assignment.saleItemId,
      },
    });
    if (updated.count !== assignment.serials.length) {
      throw new BadRequestError('One or more serial numbers were sold or modified concurrently.');
    }
  }

  // Atomic decrement or quick-inward for non-serialized stock
  for (const [productId, requiredQty] of nonSerializedQtyMap.entries()) {
    const decremented = await tx.inventory.updateMany({
      where: {
        productId,
        quantity: { gte: requiredQty },
      },
      data: {
        quantity: { decrement: requiredQty },
      },
    });

    if (decremented.count === 0) {
      if (!allowQuickInward) {
        throw new BadRequestError(`Insufficient stock for product ID: ${productId}`);
      }
      const currentQty = inventoryMap.get(productId) || 0;
      const shortage = Math.max(requiredQty - currentQty, 0);
      await tx.inventory.upsert({
        where: { productId },
        create: { productId, quantity: 0 },
        update: { quantity: 0 },
      });
      if (shortage > 0) {
        quickInwardTxRows.push({
          productId,
          transactionType: 'IN',
          quantity: shortage,
          referenceType: 'SALE_QUICK_INWARD',
          referenceId: saleId,
          note: `Quick Inward on ${actionLabel} ${invoiceNumber} for shortage of ${shortage} units`,
        });
      }
      logger.info('Auto-replenished non-serialized stock shortage during sale', {
        productId,
        shortage,
        invoiceNumber,
      });
    }
  }

  if (quickInwardTxRows.length > 0) {
    await tx.inventoryTransaction.createMany({ data: quickInwardTxRows });
  }
}

export async function revertSaleState(
  tx: PrismaTransactionClient,
  existingSale: any,
  paymentRemovalMode: 'delete' | 'softDelete'
): Promise<void> {
  // 1. Revert ProductUnits in 1 query
  await tx.productUnit.updateMany({
    where: { saleId: existingSale.id },
    data: { status: 'IN_STOCK', saleId: null, saleItemId: null },
  });

  // 2. Aggregate non-serialized quantities by productId (avoids N+1 queries)
  const restoreQtyByProduct = new Map<string, number>();
  for (const oldItem of existingSale.saleItems || []) {
    if (!oldItem.product?.trackSerials) {
      restoreQtyByProduct.set(
        oldItem.productId,
        (restoreQtyByProduct.get(oldItem.productId) || 0) + Number(oldItem.quantity || 0)
      );
    }
  }

  for (const [productId, qty] of restoreQtyByProduct.entries()) {
    await tx.inventory.upsert({
      where: { productId },
      create: { productId, quantity: qty },
      update: { quantity: { increment: qty } },
    });
  }

  // 3. Revert Global Payments (strict prefix `${invoiceNumber}-` prevents matching INV/.../00010 when looking up 0001)
  const existingPayments = await tx.payment.findMany({
    where: {
      entityType: 'CUSTOMER',
      deletedAt: null,
      OR: [
        { referenceId: { startsWith: `${existingSale.invoiceNumber}-` } },
        { referenceId: existingSale.invoiceNumber },
      ],
    },
    select: { id: true, amount: true },
  });

  const revertedPaymentsSum = existingPayments.reduce((sum: number, p: any) => sum + Number(p.amount || 0), 0);

  if (existingPayments.length > 0) {
    const paymentIds = existingPayments.map((p: any) => p.id);
    if (paymentRemovalMode === 'delete') {
      await tx.payment.deleteMany({ where: { id: { in: paymentIds } } });
    } else {
      await tx.payment.updateMany({
        where: { id: { in: paymentIds }, deletedAt: null },
        data: { deletedAt: new Date() },
      });
    }
  }

  // Net single customer balance adjustment: revert sale grandTotal and revert previously applied payments
  const netBalanceAdjustment = revertedPaymentsSum - Number(existingSale.grandTotal || 0);
  if (netBalanceAdjustment !== 0) {
    await tx.customer.update({
      where: { id: existingSale.customerId },
      data: { outstandingBalance: { increment: netBalanceAdjustment } },
    });
  }
}
