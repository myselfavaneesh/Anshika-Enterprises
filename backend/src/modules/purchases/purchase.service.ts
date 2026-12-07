import crypto from 'crypto';
import prisma, { PrismaTransactionClient, withTransaction } from '../../core/database/prisma';
import cacheService from '../../core/cache/cacheService';
import { BadRequestError, NotFoundError } from '../../core/database/errors';
import { buildPaginationMeta, parsePagination } from '../../core/database/pagination';
import { logger } from '../../core/logger/logger';
import { mapEntityId } from '../../shared/utils/mapper';
import { PurchaseInput } from './purchase.validator';

function buildPurchasePaymentRef(purchaseId: string, purchaseInvoiceNumber: string): string {
  return `PUR-${purchaseId.slice(0, 8)}-${purchaseInvoiceNumber}`;
}

async function persistPurchaseItemsAndUnits(
  tx: PrismaTransactionClient,
  purchaseId: string,
  data: PurchaseInput,
  supplierName: string | null
): Promise<void> {
  const uniqueProductIds = Array.from(new Set(data.items.map((i) => i.productId)));
  const products = await tx.product.findMany({
    where: { id: { in: uniqueProductIds } },
    select: { id: true, trackSerials: true },
  });
  const productMap = new Map<string, any>(products.map((p: any) => [p.id, p]));

  for (const pid of uniqueProductIds) {
    if (!productMap.has(pid)) {
      throw new NotFoundError(`Product not found: ${pid}`);
    }
  }

  const seenSerials = new Set<string>();
  const purchaseItemRows: any[] = [];
  const productUnitsToInsert: any[] = [];
  const nonSerializedIncrements = new Map<string, number>();

  for (const item of data.items) {
    const product = productMap.get(item.productId);
    const purchaseItemId = crypto.randomUUID();

    if (product.trackSerials) {
      const serials = (item.serialNumbers || []).map((s) => s.trim()).filter(Boolean);
      if (serials.length !== item.quantity) {
        throw new BadRequestError(
          `Please provide exactly ${item.quantity} serial numbers for product ID: ${item.productId}`
        );
      }

      for (const sn of serials) {
        if (seenSerials.has(sn)) {
          throw new BadRequestError(`Duplicate serial number ${sn} in purchase payload`);
        }
        seenSerials.add(sn);
        productUnitsToInsert.push({
          productId: item.productId,
          serialNumber: sn,
          status: 'IN_STOCK',
          purchaseId,
          purchaseItemId,
          supplierId: data.supplierId,
          purchasePrice: item.unitPrice * (1 + (data.taxRate || 0) / 100),
          purchaseInvoiceNumber: data.purchaseInvoiceNumber,
          supplierName,
        });
      }
    } else {
      nonSerializedIncrements.set(
        item.productId,
        (nonSerializedIncrements.get(item.productId) || 0) + Number(item.quantity)
      );
    }

    purchaseItemRows.push({
      id: purchaseItemId,
      purchaseId,
      productId: item.productId,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      totalPrice: item.quantity * item.unitPrice,
      taxableUnitPrice: item.taxableUnitPrice,
      taxableTotalPrice: item.taxableTotalPrice,
    });
  }

  await tx.purchaseItem.createMany({ data: purchaseItemRows });

  if (productUnitsToInsert.length > 0) {
    await tx.productUnit.createMany({ data: productUnitsToInsert });
  }

  for (const [productId, qty] of nonSerializedIncrements.entries()) {
    await tx.inventory.upsert({
      where: { productId },
      create: { productId, quantity: qty },
      update: { quantity: { increment: qty } },
    });
  }
}

async function revertPurchaseItemsAndUnits(tx: PrismaTransactionClient, purchase: any): Promise<void> {
  // Safety check: prevent deleting units that have already been sold!
  const soldUnitsCount = await tx.productUnit.count({
    where: { purchaseId: purchase.id, status: 'SOLD' },
  });
  if (soldUnitsCount > 0) {
    throw new BadRequestError(
      'Cannot modify or delete this purchase because one or more serial units from it have already been sold.'
    );
  }

  await tx.productUnit.deleteMany({ where: { purchaseId: purchase.id } });

  const decrementByProduct = new Map<string, number>();
  for (const item of purchase.purchaseItems || []) {
    if (!item.product?.trackSerials) {
      decrementByProduct.set(
        item.productId,
        (decrementByProduct.get(item.productId) || 0) + Number(item.quantity || 0)
      );
    }
  }

  for (const [productId, qty] of decrementByProduct.entries()) {
    const inv = await tx.inventory.findUnique({ where: { productId } });
    if (inv) {
      const nextQty = Math.max(0, Number(inv.quantity) - qty);
      await tx.inventory.update({
        where: { productId },
        data: { quantity: nextQty },
      });
    }
  }
}

export class PurchaseService {
  static async createPurchase(data: PurchaseInput) {
    const purchase = await withTransaction(async (tx) => {
      const supplier = await tx.supplier.findFirst({
        where: { id: data.supplierId, deletedAt: null },
        select: { id: true, name: true },
      });
      if (!supplier) {
        throw new NotFoundError('Supplier not found');
      }

      const newPurchase = await tx.purchase.create({
        data: {
          purchaseInvoiceNumber: data.purchaseInvoiceNumber,
          supplierId: data.supplierId,
          subtotal: data.subtotal,
          discount: data.discount,
          taxableAmount: data.taxableAmount,
          taxRate: data.taxRate,
          taxAmount: data.taxAmount,
          cgstAmount: data.cgstAmount,
          sgstAmount: data.sgstAmount,
          grandTotal: data.grandTotal,
          status: data.amountPaid >= data.grandTotal ? 'PAID' : 'PENDING',
        },
      });

      await persistPurchaseItemsAndUnits(tx, newPurchase.id, data, supplier.name);

      if (data.amountPaid > 0) {
        await tx.payment.create({
          data: {
            entityType: 'SUPPLIER',
            entityId: data.supplierId,
            type: 'MONEY_OUT',
            amount: data.amountPaid,
            paymentMode: data.paymentMode || 'CASH',
            referenceId: buildPurchasePaymentRef(newPurchase.id, data.purchaseInvoiceNumber),
            notes: `Payment for Purchase Invoice ${data.purchaseInvoiceNumber}`,
          },
        });
      }

      const netBalanceChange = data.grandTotal - data.amountPaid;
      if (netBalanceChange !== 0) {
        await tx.supplier.update({
          where: { id: data.supplierId },
          data: { outstandingBalance: { increment: netBalanceChange } },
        });
      }

      return newPurchase;
    });

    await cacheService.delPattern('default-tenant', 'dashboard*');
    logger.info('Purchase completed successfully', {
      purchaseId: purchase.id,
      purchaseInvoiceNumber: purchase.purchaseInvoiceNumber,
    });
    return mapEntityId(purchase);
  }

  static async updatePurchase(purchaseId: string, data: PurchaseInput) {
    const updated = await withTransaction(async (tx) => {
      const [oldPurchase, newSupplier] = await Promise.all([
        tx.purchase.findFirst({
          where: { id: purchaseId, deletedAt: null },
          include: { purchaseItems: { include: { product: true } } },
        }),
        tx.supplier.findFirst({
          where: { id: data.supplierId, deletedAt: null },
          select: { id: true, name: true },
        }),
      ]);

      if (!oldPurchase) {
        throw new NotFoundError('Purchase not found');
      }
      if (!newSupplier) {
        throw new NotFoundError('Supplier not found');
      }

      const scopedRef = buildPurchasePaymentRef(oldPurchase.id, oldPurchase.purchaseInvoiceNumber);
      const oldPayment = await tx.payment.findFirst({
        where: {
          entityType: 'SUPPLIER',
          deletedAt: null,
          OR: [{ referenceId: scopedRef }, { referenceId: oldPurchase.purchaseInvoiceNumber }],
        },
      });

      let oldAmountPaid = 0;
      if (oldPayment) {
        oldAmountPaid = Number(oldPayment.amount);
        await tx.payment.delete({ where: { id: oldPayment.id } });
      }

      const oldAmountDue = Number(oldPurchase.grandTotal) - oldAmountPaid;
      if (oldAmountDue !== 0) {
        await tx.supplier.update({
          where: { id: oldPurchase.supplierId },
          data: { outstandingBalance: { decrement: oldAmountDue } },
        });
      }

      await revertPurchaseItemsAndUnits(tx, oldPurchase);
      await tx.purchaseItem.deleteMany({ where: { purchaseId: oldPurchase.id } });

      const updatedPurchase = await tx.purchase.update({
        where: { id: purchaseId },
        data: {
          purchaseInvoiceNumber: data.purchaseInvoiceNumber,
          supplierId: data.supplierId,
          subtotal: data.subtotal,
          discount: data.discount,
          taxableAmount: data.taxableAmount,
          taxRate: data.taxRate,
          taxAmount: data.taxAmount,
          cgstAmount: data.cgstAmount,
          sgstAmount: data.sgstAmount,
          grandTotal: data.grandTotal,
          status: data.amountPaid >= data.grandTotal ? 'PAID' : 'PENDING',
        },
      });

      await persistPurchaseItemsAndUnits(tx, updatedPurchase.id, data, newSupplier.name);

      if (data.amountPaid > 0) {
        await tx.payment.create({
          data: {
            entityType: 'SUPPLIER',
            entityId: data.supplierId,
            type: 'MONEY_OUT',
            amount: data.amountPaid,
            paymentMode: data.paymentMode || 'CASH',
            referenceId: buildPurchasePaymentRef(updatedPurchase.id, data.purchaseInvoiceNumber),
            notes: `Payment for Purchase Invoice ${data.purchaseInvoiceNumber}`,
          },
        });
      }

      const netNewBalance = data.grandTotal - data.amountPaid;
      if (netNewBalance !== 0) {
        await tx.supplier.update({
          where: { id: data.supplierId },
          data: { outstandingBalance: { increment: netNewBalance } },
        });
      }

      return updatedPurchase;
    });

    await cacheService.delPattern('default-tenant', 'dashboard*');
    logger.info('Purchase updated successfully', {
      purchaseId,
      purchaseInvoiceNumber: updated.purchaseInvoiceNumber,
    });
    return mapEntityId(updated);
  }

  static async deletePurchase(purchaseId: string): Promise<void> {
    await withTransaction(async (tx) => {
      const purchase = await tx.purchase.findFirst({
        where: { id: purchaseId, deletedAt: null },
        include: { purchaseItems: { include: { product: true } } },
      });
      if (!purchase) {
        throw new NotFoundError('Purchase not found');
      }

      await revertPurchaseItemsAndUnits(tx, purchase);

      const scopedRef = buildPurchasePaymentRef(purchase.id, purchase.purchaseInvoiceNumber);
      const payment = await tx.payment.findFirst({
        where: {
          entityType: 'SUPPLIER',
          deletedAt: null,
          OR: [{ referenceId: scopedRef }, { referenceId: purchase.purchaseInvoiceNumber }],
        },
      });

      let amountPaid = 0;
      if (payment) {
        amountPaid = Number(payment.amount);
        await tx.payment.update({
          where: { id: payment.id },
          data: { deletedAt: new Date() },
        });
      }

      const amountDue = Number(purchase.grandTotal) - amountPaid;
      if (amountDue !== 0) {
        await tx.supplier.update({
          where: { id: purchase.supplierId },
          data: { outstandingBalance: { decrement: amountDue } },
        });
      }

      await tx.purchase.update({
        where: { id: purchase.id },
        data: { deletedAt: new Date(), status: 'CANCELLED' },
      });
    });

    await cacheService.delPattern('default-tenant', 'dashboard*');
    logger.info('Purchase deleted successfully', { purchaseId });
  }

  static async listPurchases(query: Record<string, any>) {
    const { page, limit, skip } = parsePagination(query, { defaultLimit: 10, maxLimit: 100 });
    const search = typeof query.q === 'string' && query.q.trim() ? query.q.trim() : undefined;
    const status = typeof query.status === 'string' && query.status.trim() ? query.status.trim() : undefined;

    const where: Record<string, any> = { deletedAt: null };
    if (status) {
      where.status = status;
    }
    if (search) {
      where.OR = [
        { purchaseInvoiceNumber: { contains: search, mode: 'insensitive' } },
        { supplier: { name: { contains: search, mode: 'insensitive' } } },
      ];
    }

    const [total, purchases] = await Promise.all([
      prisma.purchase.count({ where }),
      prisma.purchase.findMany({
        where,
        include: { supplier: { select: { id: true, name: true, phone: true } } },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
    ]);

    const data = purchases.map((p: any) => {
      const { supplier, ...rest } = p;
      return mapEntityId({ ...rest, supplierId: supplier });
    });

    return {
      data,
      pagination: buildPaginationMeta(total, page, limit),
    };
  }

  static async getPurchaseById(purchaseId: string) {
    const purchase = await prisma.purchase.findFirst({
      where: { id: purchaseId, deletedAt: null },
      include: {
        supplier: true,
        purchaseItems: {
          include: {
            product: true,
            productUnits: { select: { serialNumber: true } },
          },
        },
      },
    });

    if (!purchase) {
      throw new NotFoundError('Purchase not found');
    }

    const scopedRef = buildPurchasePaymentRef(purchase.id, purchase.purchaseInvoiceNumber);
    const payment = await prisma.payment.findFirst({
      where: {
        entityType: 'SUPPLIER',
        deletedAt: null,
        OR: [{ referenceId: scopedRef }, { referenceId: purchase.purchaseInvoiceNumber }],
      },
    });

    const items = purchase.purchaseItems.map((item: any) => {
      const { product, productUnits, ...rest } = item;
      return {
        ...mapEntityId(rest),
        productId: mapEntityId(product),
        serialNumbers: productUnits.map((u: any) => u.serialNumber),
      };
    });

    return mapEntityId({
      ...purchase,
      purchaseItems: undefined,
      supplier: undefined,
      supplierId: purchase.supplier ? mapEntityId(purchase.supplier) : null,
      items,
      amountPaid: payment ? Number(payment.amount) : 0,
      paymentMode: payment ? payment.paymentMode : 'CASH',
    });
  }
}
