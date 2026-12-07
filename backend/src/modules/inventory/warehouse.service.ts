import prisma, { withTransaction } from '../../core/database/prisma';
import { BadRequestError, NotFoundError } from '../../core/database/errors';
import { buildFinancialYearPrefix, getNextSequenceNumber } from '../../shared/utils/sequence';

export class WarehouseService {
  static async listWarehouses() {
    return prisma.warehouse.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { productUnits: { where: { status: 'IN_STOCK' } } },
        },
      },
    });
  }

  static async createWarehouse(data: { name: string; location?: string | null; isActive?: boolean }) {
    const exists = await prisma.warehouse.findUnique({ where: { name: data.name } });
    if (exists) {
      throw new BadRequestError('Warehouse with this name already exists');
    }
    return prisma.warehouse.create({ data });
  }

  static async updateWarehouse(id: string, data: { name: string; location?: string | null; isActive?: boolean }) {
    const existing = await prisma.warehouse.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundError('Warehouse not found');
    }

    if (data.name && data.name !== existing.name) {
      const nameTaken = await prisma.warehouse.findUnique({ where: { name: data.name } });
      if (nameTaken) {
        throw new BadRequestError('Warehouse name already in use');
      }
    }

    return prisma.warehouse.update({
      where: { id },
      data,
    });
  }

  static async deleteWarehouse(id: string) {
    const count = await prisma.productUnit.count({ where: { warehouseId: id } });
    if (count > 0) {
      throw new BadRequestError('Cannot delete warehouse with existing stock');
    }
    await prisma.warehouse.delete({ where: { id } });
  }

  static async listTransfers() {
    return prisma.stockTransfer.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        fromWarehouse: true,
        toWarehouse: true,
        _count: { select: { items: true } },
      },
    });
  }

  static async createTransfer(data: {
    fromWarehouseId: string;
    toWarehouseId: string;
    productUnitIds: string[];
    notes?: string | null;
  }) {
    const { fromWarehouseId, toWarehouseId, productUnitIds, notes } = data;
    if (fromWarehouseId === toWarehouseId) {
      throw new BadRequestError('Source and destination warehouse cannot be the same');
    }

    const uniqueUnitIds = Array.from(new Set(productUnitIds));

    return withTransaction(async (tx) => {
      const [fromWh, toWh, units] = await Promise.all([
        tx.warehouse.findUnique({ where: { id: fromWarehouseId }, select: { id: true } }),
        tx.warehouse.findUnique({ where: { id: toWarehouseId }, select: { id: true } }),
        tx.productUnit.findMany({
          where: { id: { in: uniqueUnitIds } },
          select: { id: true, serialNumber: true, warehouseId: true, status: true },
        }),
      ]);

      if (!fromWh || !toWh) {
        throw new NotFoundError('Source or destination warehouse not found');
      }

      if (units.length !== uniqueUnitIds.length) {
        throw new BadRequestError('One or more selected product units do not exist');
      }

      for (const unit of units) {
        if (unit.warehouseId !== fromWarehouseId) {
          throw new BadRequestError(`Unit ${unit.serialNumber} is not in the source warehouse`);
        }
        if (unit.status !== 'IN_STOCK') {
          throw new BadRequestError(`Unit ${unit.serialNumber} is not available in stock`);
        }
      }

      const prefix = buildFinancialYearPrefix('TRF');
      const nextSeq = await getNextSequenceNumber(tx, prefix, 'transfer');
      const transferNumber = `${prefix}${nextSeq.toString().padStart(4, '0')}`;

      // Atomic conditional update prevents race conditions during concurrent transfers
      const updated = await tx.productUnit.updateMany({
        where: {
          id: { in: uniqueUnitIds },
          warehouseId: fromWarehouseId,
          status: 'IN_STOCK',
        },
        data: { warehouseId: toWarehouseId },
      });

      if (updated.count !== uniqueUnitIds.length) {
        throw new BadRequestError('Stock transfer conflict: some units were modified concurrently');
      }

      return tx.stockTransfer.create({
        data: {
          transferNumber,
          fromWarehouseId,
          toWarehouseId,
          status: 'COMPLETED',
          notes: notes || null,
          items: {
            create: uniqueUnitIds.map((productUnitId) => ({ productUnitId })),
          },
        },
      });
    });
  }
}
