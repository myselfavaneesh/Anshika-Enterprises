import prisma, { withTransaction } from '../../core/database/prisma';
import { buildFinancialYearPrefix, getNextSequenceNumber } from '../../shared/utils/sequence';
import { mapEntityId } from '../../shared/utils/mapper';
import { PurchaseOrderInput } from './purchase.validator';

export class PurchaseOrderService {
  static async list() {
    const orders = await prisma.purchaseOrder.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        supplier: { select: { id: true, name: true, phone: true } },
        poItems: { include: { product: { select: { id: true, name: true, sku: true, unit: true } } } },
      },
    });
    return mapEntityId(orders);
  }

  static async create(data: PurchaseOrderInput) {
    const grandTotal = data.items.reduce((acc, item) => acc + item.quantity * item.unitPrice, 0);

    const created = await withTransaction(async (tx) => {
      const prefix = buildFinancialYearPrefix('PO');
      const nextSeq = await getNextSequenceNumber(tx, prefix, 'purchaseOrder');
      const poNumber = `${prefix}${nextSeq.toString().padStart(4, '0')}`;

      return tx.purchaseOrder.create({
        data: {
          poNumber,
          supplierId: data.supplierId,
          expectedDate: data.expectedDate ? new Date(data.expectedDate) : null,
          notes: data.notes || null,
          grandTotal,
          poItems: {
            create: data.items.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              totalPrice: item.quantity * item.unitPrice,
            })),
          },
        },
        include: {
          supplier: true,
          poItems: { include: { product: true } },
        },
      });
    });
    return mapEntityId(created);
  }

  static async updateStatus(id: string, status: string) {
    const updated = await prisma.purchaseOrder.update({
      where: { id },
      data: { status },
    });
    return mapEntityId(updated);
  }
}
