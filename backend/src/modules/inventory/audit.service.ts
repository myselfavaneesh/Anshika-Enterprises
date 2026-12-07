import prisma from '../../core/database/prisma';
import { InventoryAuditSchema } from './inventory.validator';
import { z } from 'zod';

type InventoryAuditInput = z.infer<typeof InventoryAuditSchema>;

export class AuditService {
  static async listAudits() {
    return prisma.inventoryAudit.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        warehouse: { select: { id: true, name: true, location: true } },
        items: {
          include: { product: { select: { id: true, name: true, sku: true, unit: true } } },
        },
      },
    });
  }

  static async createAudit(data: InventoryAuditInput) {
    return prisma.inventoryAudit.create({
      data: {
        warehouseId: data.warehouseId,
        conductedBy: data.conductedBy || null,
        status: 'COMPLETED',
        items: {
          create: data.items.map((item) => ({
            productId: item.productId,
            expectedQty: item.expectedQty,
            actualQty: item.actualQty,
            discrepancy: item.actualQty - item.expectedQty,
            notes: item.notes || null,
          })),
        },
      },
      include: {
        warehouse: true,
        items: true,
      },
    });
  }
}
