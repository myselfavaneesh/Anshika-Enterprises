import { Prisma } from '@prisma/client';
import prisma, { withTransaction } from '../../core/database/prisma';
import { BadRequestError, NotFoundError } from '../../core/database/errors';
import { buildPaginationMeta, parsePagination } from '../../core/database/pagination';
import { shieldSerialLookupForStaff, stripPurchasePrice } from '../../core/security/staffShield';
import { logger } from '../../core/logger/logger';
import { mapEntityId } from '../../shared/utils/mapper';

export interface StockInData {
  productId: string;
  purchaseInvoiceNumber?: string;
  supplierName?: string;
  serialNumbers?: string[];
  quantity?: number;
  purchasePrice?: number;
}

export class InventoryService {
  static async listInventory(query: Record<string, any>) {
    const hasPagination = query.page !== undefined || query.limit !== undefined;
    const { page, limit, skip } = parsePagination(query, { defaultLimit: 50, maxLimit: 500 });
    const search = typeof query.q === 'string' && query.q.trim() ? query.q.trim() : undefined;
    const categoryId = typeof query.categoryId === 'string' && query.categoryId.trim() ? query.categoryId.trim() : undefined;
    const status = typeof query.status === 'string' ? query.status.trim().toUpperCase() : undefined;

    // Parameterized SQL query computes stock & applies LOW/OUT filtering + pagination in PostgreSQL (zero full-table JS memory load)
    const conditions: Prisma.Sql[] = [Prisma.sql`1=1`];
    if (search) {
      const pattern = `%${search}%`;
      conditions.push(Prisma.sql`(p."name" ILIKE ${pattern} OR p."sku" ILIKE ${pattern})`);
    }
    if (categoryId) {
      conditions.push(Prisma.sql`p."categoryId" = ${categoryId}`);
    }

    const whereSql = Prisma.join(conditions, ' AND ');

    let statusSql = Prisma.sql`1=1`;
    if (status === 'LOW') {
      statusSql = Prisma.sql`s.stock > 0 AND s.stock <= p."lowStockThreshold"`;
    } else if (status === 'OUT') {
      statusSql = Prisma.sql`s.stock = 0`;
    }

    const baseCte = Prisma.sql`
      WITH stock_calc AS (
        SELECT
          p.id,
          p.name,
          p.sku,
          p."lowStockThreshold",
          p."trackSerials",
          p."updatedAt",
          p."categoryId",
          c.name AS "categoryName",
          CASE
            WHEN p."trackSerials" = true THEN COALESCE(pu_cnt.cnt, 0)::int
            ELSE COALESCE(inv.quantity, 0)::int
          END AS stock
        FROM "Product" p
        LEFT JOIN "Category" c ON c.id = p."categoryId"
        LEFT JOIN "Inventory" inv ON inv."productId" = p.id
        LEFT JOIN (
          SELECT "productId", COUNT(*)::int AS cnt
          FROM "ProductUnit"
          WHERE status = 'IN_STOCK'
          GROUP BY "productId"
        ) pu_cnt ON pu_cnt."productId" = p.id
        WHERE ${whereSql}
      )
    `;

    const limitSql = hasPagination ? Prisma.sql`LIMIT ${limit} OFFSET ${skip}` : Prisma.empty;

    const [countRows, rows] = await Promise.all([
      prisma.$queryRaw<Array<{ total: bigint }>>`
        ${baseCte}
        SELECT COUNT(*)::bigint AS total
        FROM stock_calc s
        JOIN "Product" p ON p.id = s.id
        WHERE ${statusSql}
      `,
      prisma.$queryRaw<
        Array<{
          id: string;
          name: string;
          sku: string;
          lowStockThreshold: number;
          trackSerials: boolean;
          updatedAt: Date;
          categoryId: string;
          categoryName: string | null;
          stock: number;
        }>
      >`
        ${baseCte}
        SELECT s.id, s.name, s.sku, s."lowStockThreshold", s."trackSerials", s."updatedAt", s."categoryId", s."categoryName", s.stock
        FROM stock_calc s
        JOIN "Product" p ON p.id = s.id
        WHERE ${statusSql}
        ORDER BY s."updatedAt" DESC
        ${limitSql}
      `,
    ]);

    const total = Number(countRows[0]?.total || 0);
    const formatted = rows.map((item) => ({
      _id: item.id,
      productId: {
        _id: item.id,
        name: item.name,
        sku: item.sku,
        lowStockThreshold: item.lowStockThreshold,
        trackSerials: item.trackSerials,
        categoryId: item.categoryId
          ? { _id: item.categoryId, id: item.categoryId, name: item.categoryName || '' }
          : null,
      },
      quantity: Number(item.stock || 0),
      updatedAt: item.updatedAt,
    }));

    if (hasPagination) {
      return {
        data: formatted,
        pagination: buildPaginationMeta(total, page, limit),
      };
    }

    return formatted;
  }

  static async stockIn(data: StockInData): Promise<void> {
    const { productId, purchaseInvoiceNumber, supplierName, serialNumbers, quantity, purchasePrice } = data;

    await withTransaction(async (tx) => {
      const product = await tx.product.findUnique({ where: { id: productId } });
      if (!product) {
        throw new NotFoundError('Product not found');
      }

      if (product.trackSerials) {
        if (!serialNumbers || serialNumbers.length === 0) {
          throw new BadRequestError('Serial numbers are required for this product');
        }
        const uniqueSerials = Array.from(new Set(serialNumbers.map((s) => s.trim()).filter(Boolean)));
        if (uniqueSerials.length !== serialNumbers.length) {
          throw new BadRequestError('Duplicate serial numbers provided in payload');
        }

        const units = uniqueSerials.map((serialNumber) => ({
          productId,
          serialNumber,
          status: 'IN_STOCK',
          purchaseInvoiceNumber,
          supplierName,
          purchasePrice: purchasePrice || 0,
        }));
        await tx.productUnit.createMany({ data: units });
        await tx.inventoryTransaction.create({
          data: {
            productId,
            transactionType: 'IN',
            quantity: units.length,
            referenceType: 'MANUAL_STOCK_IN',
            note: `Stocked in ${units.length} serial unit(s)`,
          },
        });
        logger.info('Stock added successfully (serialized)', { productId, unitCount: units.length });
      } else {
        if (!quantity || quantity <= 0) {
          throw new BadRequestError('Valid quantity is required for non-serialized products');
        }
        await tx.inventory.upsert({
          where: { productId },
          create: { productId, quantity },
          update: { quantity: { increment: quantity } },
        });
        await tx.inventoryTransaction.create({
          data: {
            productId,
            transactionType: 'IN',
            quantity,
            referenceType: 'MANUAL_STOCK_IN',
            note: `Stocked in ${quantity} unit(s)`,
          },
        });
        logger.info('Stock added successfully (non-serialized)', { productId, quantity });
      }
    });
  }

  static async stockOut(productId: string, data: { serialNumbers?: string[]; quantity?: number }): Promise<void> {
    await withTransaction(async (tx) => {
      const product = await tx.product.findUnique({ where: { id: productId } });
      if (!product) {
        throw new NotFoundError('Product not found');
      }

      if (product.trackSerials) {
        if (!data.serialNumbers || data.serialNumbers.length === 0) {
          throw new BadRequestError('Serial numbers are required for this product');
        }
        const uniqueSerials = Array.from(new Set(data.serialNumbers.map((s) => s.trim()).filter(Boolean)));
        if (uniqueSerials.length !== data.serialNumbers.length) {
          throw new BadRequestError('Duplicate serial numbers provided in payload');
        }

        const result = await tx.productUnit.updateMany({
          where: { productId, serialNumber: { in: uniqueSerials }, status: 'IN_STOCK' },
          data: { status: 'DEFECTIVE' },
        });

        if (result.count !== uniqueSerials.length) {
          throw new BadRequestError('Some serial numbers were not found or are not in stock');
        }

        await tx.inventoryTransaction.create({
          data: {
            productId,
            transactionType: 'OUT',
            quantity: uniqueSerials.length,
            referenceType: 'MANUAL_STOCK_OUT',
            note: `Marked ${uniqueSerials.length} serial unit(s) out/defective`,
          },
        });
        logger.info('Stock removed successfully (serialized)', { productId, count: uniqueSerials.length });
      } else {
        if (!data.quantity || data.quantity <= 0) {
          throw new BadRequestError('Valid quantity is required for non-serialized products');
        }

        // Atomic conditional decrement prevents TOCTOU race conditions and negative inventory
        const decremented = await tx.inventory.updateMany({
          where: { productId, quantity: { gte: data.quantity } },
          data: { quantity: { decrement: data.quantity } },
        });

        if (decremented.count === 0) {
          throw new BadRequestError('Insufficient stock');
        }

        await tx.inventoryTransaction.create({
          data: {
            productId,
            transactionType: 'OUT',
            quantity: data.quantity,
            referenceType: 'MANUAL_STOCK_OUT',
            note: `Stocked out ${data.quantity} unit(s)`,
          },
        });
        logger.info('Stock removed successfully (non-serialized)', { productId, quantity: data.quantity });
      }
    });
  }

  static async getSerials(productId: string, status: string | undefined, isStaff: boolean) {
    const where: Record<string, any> = { productId };
    if (status) {
      where.status = status;
    }

    const serials = await prisma.productUnit.findMany({
      where,
      select: {
        id: true,
        productId: true,
        serialNumber: true,
        status: true,
        purchaseInvoiceNumber: true,
        supplierName: true,
        ...(!isStaff ? { purchasePrice: true } : {}),
        createdAt: true,
        saleItem: {
          select: {
            unitPrice: true,
            taxableUnitPrice: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return serials.map((s) => {
      const entity = mapEntityId(s);
      return isStaff ? stripPurchasePrice(entity) : entity;
    });
  }

  static async searchSerials(q: string, isStaff: boolean) {
    const serials = await prisma.productUnit.findMany({
      where: {
        serialNumber: { contains: q.trim(), mode: 'insensitive' },
      },
      select: {
        id: true,
        serialNumber: true,
        status: true,
        purchaseInvoiceNumber: true,
        supplierName: true,
        ...(!isStaff ? { purchasePrice: true } : {}),
        createdAt: true,
        product: { select: { id: true, name: true, sku: true, unit: true, sellingPrice: true } },
        sale: { select: { id: true, invoiceNumber: true, createdAt: true, customerId: true } },
      },
      take: 100,
    });

    return serials.map((s) => {
      const { product, sale, ...rest } = s as any;
      const mapped = mapEntityId({ ...rest, productId: product, saleId: sale });
      return isStaff ? stripPurchasePrice(mapped) : mapped;
    });
  }

  static async updateSerial(
    id: string,
    data: { serialNumber?: string; purchasePrice?: number | null; status?: string },
    isStaff: boolean
  ) {
    const existing = await prisma.productUnit.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundError('Serial number record not found');
    }

    const updateData: Record<string, any> = {};
    if (data.serialNumber !== undefined) updateData.serialNumber = data.serialNumber;
    if (data.status !== undefined) updateData.status = data.status;
    if (!isStaff && data.purchasePrice !== undefined) {
      updateData.purchasePrice = data.purchasePrice;
    }

    const updated = await prisma.productUnit.update({
      where: { id },
      data: updateData,
    });

    const result = mapEntityId(updated);
    return isStaff ? stripPurchasePrice(result) : result;
  }

  static async serialLookup(q: string, isStaff: boolean) {
    const unit = await prisma.productUnit.findFirst({
      where: {
        serialNumber: { equals: q.trim(), mode: 'insensitive' },
      },
      include: {
        product: { include: { category: true } },
        purchase: { include: { supplier: true } },
        supplier: true,
        sale: { include: { customer: true } },
        saleItem: true,
        warehouse: true,
      },
    });

    if (!unit) {
      throw new NotFoundError('Serial number not found');
    }

    const result: Record<string, any> = {
      _id: unit.id,
      id: unit.id,
      serialNumber: unit.serialNumber,
      status: unit.status,
      purchasePrice: unit.purchasePrice !== null ? Number(unit.purchasePrice) : null,
      batchNumber: unit.batchNumber,
      manufactureDate: unit.manufactureDate,
      expiryDate: unit.expiryDate,
      createdAt: unit.createdAt,
      updatedAt: unit.updatedAt,
      product: unit.product
        ? {
            _id: unit.product.id,
            id: unit.product.id,
            name: unit.product.name,
            sku: unit.product.sku,
            hsnCode: unit.product.hsnCode,
            unit: unit.product.unit,
            category: unit.product.category
              ? { _id: unit.product.category.id, id: unit.product.category.id, name: unit.product.category.name }
              : null,
          }
        : null,
      warehouse: unit.warehouse
        ? { _id: unit.warehouse.id, id: unit.warehouse.id, name: unit.warehouse.name }
        : null,
      purchaseInfo: null,
      saleInfo: null,
    };

    if (unit.purchase) {
      result.purchaseInfo = {
        purchaseId: unit.purchase.id,
        invoiceNumber: unit.purchase.purchaseInvoiceNumber,
        purchaseDate: unit.purchase.createdAt,
        grandTotal: Number(unit.purchase.grandTotal),
        supplier: unit.purchase.supplier
          ? {
              _id: unit.purchase.supplier.id,
              id: unit.purchase.supplier.id,
              name: unit.purchase.supplier.name,
              phone: unit.purchase.supplier.phone,
            }
          : null,
      };
    } else if (unit.supplier) {
      result.purchaseInfo = {
        purchaseId: null,
        invoiceNumber: unit.purchaseInvoiceNumber,
        purchaseDate: unit.createdAt,
        grandTotal: null,
        supplier: {
          _id: unit.supplier.id,
          id: unit.supplier.id,
          name: unit.supplier.name,
          phone: unit.supplier.phone,
        },
      };
    } else if (unit.purchaseInvoiceNumber || unit.supplierName) {
      result.purchaseInfo = {
        purchaseId: null,
        invoiceNumber: unit.purchaseInvoiceNumber,
        purchaseDate: unit.createdAt,
        grandTotal: null,
        supplier: unit.supplierName ? { name: unit.supplierName } : null,
      };
    }

    if (unit.sale) {
      result.saleInfo = {
        saleId: unit.sale.id,
        invoiceNumber: unit.sale.invoiceNumber,
        saleDate: unit.sale.createdAt,
        grandTotal: Number(unit.sale.grandTotal),
        documentType: unit.sale.documentType,
        customer: unit.sale.customer
          ? {
              _id: unit.sale.customer.id,
              id: unit.sale.customer.id,
              name: unit.sale.customer.name,
              phone: unit.sale.customer.phone,
              address: unit.sale.customer.address,
            }
          : null,
      };
    }

    return shieldSerialLookupForStaff(result, isStaff);
  }

  static async deleteSerial(id: string) {
    const unit = await prisma.productUnit.findUnique({ where: { id } });
    if (!unit) {
      throw new NotFoundError('Serial number record not found');
    }
    if (unit.status === 'SOLD') {
      throw new BadRequestError('Cannot delete a sold serial number');
    }
    await prisma.productUnit.delete({ where: { id } });
  }
}
