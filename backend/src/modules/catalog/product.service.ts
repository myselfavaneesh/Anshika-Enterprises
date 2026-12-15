import prisma, { withTransaction } from '../../core/database/prisma';
import cacheService from '../../core/cache/cacheService';
import { BadRequestError, NotFoundError } from '../../core/database/errors';
import { buildPaginationMeta, parsePagination, parseSort } from '../../core/database/pagination';
import { shieldProductForStaff } from '../../core/security/staffShield';
import { logger } from '../../core/logger/logger';
import { mapEntityId } from '../../shared/utils/mapper';
import { ProductInput } from './catalog.validator';

const ADMIN_SORT_FIELDS = ['createdAt', 'name', 'sku', 'sellingPrice', 'purchasePrice', 'updatedAt'] as const;
const STAFF_SORT_FIELDS = ['createdAt', 'name', 'sku', 'sellingPrice', 'updatedAt'] as const;

export class ProductService {
  static async listProducts(query: Record<string, any>, isStaff: boolean) {
    const { page, limit, skip } = parsePagination(query, { defaultLimit: 10, maxLimit: 10000 });
    const allowedSort = isStaff ? STAFF_SORT_FIELDS : ADMIN_SORT_FIELDS;
    const { field, order, orderBy } = parseSort(query, allowedSort, 'createdAt', 'asc');

    const categoryId = typeof query.categoryId === 'string' && query.categoryId ? query.categoryId : undefined;
    const search = typeof query.q === 'string' && query.q.trim() ? query.q.trim() : undefined;
    const lite = query.lite === 'true';

    const cacheKey = `products:${lite ? 'lite' : 'full'}:${isStaff ? 'staff' : 'admin'}:${page}:${limit}:${field}:${order}:${categoryId || ''}:${search || ''}`;

    return cacheService.getOrSet(
      'default-tenant',
      cacheKey,
      async () => {
        const where: Record<string, any> = {};
        if (categoryId) {
          where.categoryId = categoryId;
        }
        if (search) {
          where.OR = [
            { name: { contains: search, mode: 'insensitive' } },
            { sku: { contains: search, mode: 'insensitive' } },
          ];
        }

        if (lite) {
          const [total, products] = await Promise.all([
            prisma.product.count({ where }),
            prisma.product.findMany({
              where,
              select: {
                id: true,
                name: true,
                sku: true,
                categoryId: true,
                hsnCode: true,
                unit: true,
                gstRate: true,
                lowStockThreshold: true,
                sellingPrice: true,
                isGstInclusive: true,
                wattage: true,
                trackSerials: true,
              },
              orderBy,
              skip,
              take: limit,
            }),
          ]);

          return {
            data: products.map((p) => mapEntityId(p)),
            pagination: buildPaginationMeta(total, page, limit),
          };
        }

        const [total, products] = await Promise.all([
          prisma.product.count({ where }),
          prisma.product.findMany({
            where,
            include: {
              category: { select: { id: true, name: true } },
              inventories: { select: { quantity: true } },
              _count: {
                select: { productUnits: { where: { status: 'IN_STOCK' } } },
              },
            },
            orderBy,
            skip,
            take: limit,
          }),
        ]);

        const data = products.map((p) => {
          const { category, inventories, _count, ...rest } = p as any;
          const stock = p.trackSerials ? (_count?.productUnits || 0) : (inventories?.quantity || 0);
          const mapped = mapEntityId({ ...rest, stock, categoryId: category });
          return shieldProductForStaff(mapped, isStaff);
        });

        return {
          data,
          pagination: buildPaginationMeta(total, page, limit),
        };
      },
      { ttlSeconds: 120, tags: ['products'] }
    );
  }

  static async createProduct(data: ProductInput, isStaff: boolean) {
    const existingSku = await prisma.product.findUnique({
      where: { sku: data.sku },
      select: { id: true },
    });
    if (existingSku) {
      throw new BadRequestError('SKU already exists');
    }

    const product = await prisma.product.create({
      data: {
        categoryId: data.categoryId,
        name: data.name,
        sku: data.sku,
        lowStockThreshold: Number(data.lowStockThreshold ?? 5),
        hsnCode: data.hsnCode || null,
        unit: data.unit || 'PC',
        gstRate: Number(data.gstRate ?? 0),
        purchasePrice: isStaff ? 0 : Number(data.purchasePrice ?? 0),
        sellingPrice: Number(data.sellingPrice ?? 0),
        isGstInclusive: Boolean(data.isGstInclusive ?? true),
        wattage: Number(data.wattage ?? 0),
        trackSerials: Boolean(data.trackSerials ?? true),
      },
    });

    logger.info('Product created successfully', { productId: product.id, name: data.name, sku: data.sku });
    return shieldProductForStaff(mapEntityId(product), isStaff);
  }

  static async updateProduct(id: string, data: ProductInput, isStaff: boolean) {
    const product = await withTransaction(async (tx) => {
      const updatePayload: Record<string, any> = {
        categoryId: data.categoryId,
        name: data.name,
        sku: data.sku,
        lowStockThreshold: Number(data.lowStockThreshold),
        hsnCode: data.hsnCode || null,
        unit: data.unit,
        gstRate: Number(data.gstRate),
        sellingPrice: Number(data.sellingPrice),
        isGstInclusive: Boolean(data.isGstInclusive),
        wattage: Number(data.wattage),
        trackSerials: Boolean(data.trackSerials),
      };

      // Zero-Leak Staff Shielding: staff cannot modify purchasePrice
      if (!isStaff && data.purchasePrice !== undefined) {
        updatePayload.purchasePrice = Number(data.purchasePrice);
      }

      const updatedProduct = await tx.product.update({
        where: { id },
        data: updatePayload,
      });

      if (!isStaff && data.purchasePrice !== undefined) {
        await tx.productUnit.updateMany({
          where: { productId: id, status: 'IN_STOCK' },
          data: { purchasePrice: Number(data.purchasePrice) },
        });
      }

      return updatedProduct;
    });

    logger.info('Product updated successfully', { productId: id });
    return shieldProductForStaff(mapEntityId(product), isStaff);
  }

  static async deleteProduct(id: string) {
    const existing = await prisma.product.findUnique({ where: { id }, select: { id: true } });
    if (!existing) {
      throw new NotFoundError('Product not found');
    }

    const [saleCount, purchaseCount, quotationCount, poCount] = await Promise.all([
      prisma.saleItem.count({ where: { productId: id } }),
      prisma.purchaseItem.count({ where: { productId: id } }),
      prisma.quotationItem.count({ where: { productId: id } }),
      prisma.purchaseOrderItem.count({ where: { productId: id } }),
    ]);

    if (saleCount > 0 || purchaseCount > 0 || quotationCount > 0 || poCount > 0) {
      throw new BadRequestError(
        'Cannot delete product because it is referenced in existing sales, purchases, quotations, or purchase orders.'
      );
    }

    await withTransaction(async (tx) => {
      await tx.inventoryTransaction.deleteMany({ where: { productId: id } });
      await tx.inventory.deleteMany({ where: { productId: id } });
      await tx.productUnit.deleteMany({ where: { productId: id } });
      await tx.product.delete({ where: { id } });
    });

    logger.info('Product deleted successfully', { productId: id });
  }
}
