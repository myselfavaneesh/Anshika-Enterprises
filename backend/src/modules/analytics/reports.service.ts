import { Prisma } from '@prisma/client';
import prisma from '../../core/database/prisma';
import cacheService from '../../core/cache/cacheService';
import { parseDateRange } from '../../core/database/pagination';
import { calculateSaleProfit } from '../sales/sale.profit';

const REPORTS_CACHE_TTL_SECONDS = 120;

function reportCacheKey(name: string, startDate?: string, endDate?: string, extra?: string): string {
  return `reports:${name}:${startDate || ''}:${endDate || ''}${extra ? `:${extra}` : ''}`;
}

function buildSqlDateFilter(column: Prisma.Sql, startDate?: string, endDate?: string): Prisma.Sql {
  const range = parseDateRange(startDate, endDate);
  if (!range) return Prisma.sql`1=1`;
  const parts: Prisma.Sql[] = [];
  if (range.gte) parts.push(Prisma.sql`${column} >= ${range.gte}`);
  if (range.lte) parts.push(Prisma.sql`${column} <= ${range.lte}`);
  return parts.length > 0 ? Prisma.join(parts, ' AND ') : Prisma.sql`1=1`;
}

export class ReportsService {
  static async getGSTSummary(startDate?: string, endDate?: string) {
    return cacheService.getOrSet(
      'default-tenant',
      reportCacheKey('gst-summary', startDate, endDate),
      async () => {
        const dateCond = buildSqlDateFilter(Prisma.sql`s."createdAt"`, startDate, endDate);

        const rows = await prisma.$queryRaw<
          Array<{
            totalTaxable: Prisma.Decimal | null;
            totalCGST: Prisma.Decimal | null;
            totalSGST: Prisma.Decimal | null;
            totalIGST: Prisma.Decimal | null;
            b2bSales: Prisma.Decimal | null;
            b2cSales: Prisma.Decimal | null;
          }>
        >`
      SELECT
        COALESCE(SUM(s."taxableAmount"), 0) AS "totalTaxable",
        COALESCE(SUM(s."cgstAmount"), 0) AS "totalCGST",
        COALESCE(SUM(s."sgstAmount"), 0) AS "totalSGST",
        COALESCE(SUM(s."igstAmount"), 0) AS "totalIGST",
        COALESCE(SUM(CASE WHEN c."gstNumber" IS NOT NULL AND c."gstNumber" <> '' THEN s."grandTotal" ELSE 0 END), 0) AS "b2bSales",
        COALESCE(SUM(CASE WHEN c."gstNumber" IS NULL OR c."gstNumber" = '' THEN s."grandTotal" ELSE 0 END), 0) AS "b2cSales"
      FROM "Sale" s
      LEFT JOIN "Customer" c ON c.id = s."customerId"
      WHERE s."deletedAt" IS NULL AND ${dateCond}
    `;

        const r = rows[0] || {};
        const totalTaxable = Number(r.totalTaxable || 0);
        const totalCGST = Number(r.totalCGST || 0);
        const totalSGST = Number(r.totalSGST || 0);
        const totalIGST = Number(r.totalIGST || 0);
        const b2bSales = Number(r.b2bSales || 0);
        const b2cSales = Number(r.b2cSales || 0);

        return {
          totalTaxable,
          totalCGST,
          totalSGST,
          totalIGST,
          totalTax: Number((totalCGST + totalSGST + totalIGST).toFixed(2)),
          b2bSales,
          b2cSales,
          totalSales: Number((b2bSales + b2cSales).toFixed(2)),
        };
      },
      { ttlSeconds: REPORTS_CACHE_TTL_SECONDS, tags: ['reports'] }
    );
  }

  static async getProfitAndLoss(startDate?: string, endDate?: string) {
    return cacheService.getOrSet(
      'default-tenant',
      reportCacheKey('profit-loss', startDate, endDate),
      async () => {
        const range = parseDateRange(startDate, endDate);
        const saleWhere = range ? { createdAt: range, deletedAt: null } : { deletedAt: null };
        const expWhere = range ? { date: range, deletedAt: null } : { deletedAt: null };

        const [sales, expenses] = await Promise.all([
          prisma.sale.findMany({
            where: saleWhere,
            select: {
              grandTotal: true,
              productUnits: { select: { purchasePrice: true } },
              saleItems: {
                select: {
                  quantity: true,
                  product: { select: { trackSerials: true, purchasePrice: true } },
                },
              },
            },
          }),
          prisma.expense.findMany({
            where: expWhere,
            select: {
              amount: true,
              category: { select: { name: true } },
            },
          }),
        ]);

        let totalRevenue = 0;
        let totalCOGS = 0;
        let grossProfit = 0;

        for (const sale of sales) {
          const grandTotal = Number(sale.grandTotal || 0);
          totalRevenue += grandTotal;
          const profit = calculateSaleProfit(sale);
          grossProfit += profit;
          totalCOGS += grandTotal - profit;
        }

        let totalExpenses = 0;
        const expenseBreakdown = new Map<string, number>();

        for (const exp of expenses) {
          const amt = Number(exp.amount || 0);
          totalExpenses += amt;
          const catName = exp.category?.name || 'Uncategorized';
          expenseBreakdown.set(catName, (expenseBreakdown.get(catName) || 0) + amt);
        }

        const netProfit = grossProfit - totalExpenses;

        return {
          totalRevenue: Number(totalRevenue.toFixed(2)),
          totalCOGS: Number(totalCOGS.toFixed(2)),
          grossProfit: Number(grossProfit.toFixed(2)),
          totalExpenses: Number(totalExpenses.toFixed(2)),
          netProfit: Number(netProfit.toFixed(2)),
          expenseBreakdown: Array.from(expenseBreakdown.entries()).map(([name, amount]) => ({
            name,
            amount: Number(amount.toFixed(2)),
          })),
        };
      },
      { ttlSeconds: REPORTS_CACHE_TTL_SECONDS, tags: ['reports'] }
    );
  }

  static async getSalesByCategory(startDate?: string, endDate?: string) {
    return cacheService.getOrSet(
      'default-tenant',
      reportCacheKey('sales-by-category', startDate, endDate),
      async () => {
        const dateCond = buildSqlDateFilter(Prisma.sql`s."createdAt"`, startDate, endDate);

        const rows = await prisma.$queryRaw<
          Array<{ id: string; name: string; revenue: Prisma.Decimal; quantity: bigint }>
        >`
      SELECT
        COALESCE(c.id, 'unassigned') AS id,
        COALESCE(c.name, 'Unassigned') AS name,
        COALESCE(SUM(si."totalPrice"), 0) AS revenue,
        COALESCE(SUM(si.quantity), 0)::bigint AS quantity
      FROM "SaleItem" si
      JOIN "Sale" s ON s.id = si."saleId"
      LEFT JOIN "Product" p ON p.id = si."productId"
      LEFT JOIN "Category" c ON c.id = p."categoryId"
      WHERE s."deletedAt" IS NULL AND ${dateCond}
      GROUP BY COALESCE(c.id, 'unassigned'), COALESCE(c.name, 'Unassigned')
      ORDER BY revenue DESC
    `;

        return rows.map((r) => ({
          id: r.id,
          name: r.name,
          revenue: Number(r.revenue || 0),
          quantity: Number(r.quantity || 0),
        }));
      },
      { ttlSeconds: REPORTS_CACHE_TTL_SECONDS, tags: ['reports'] }
    );
  }

  static async getSalesByProduct(startDate?: string, endDate?: string) {
    return cacheService.getOrSet(
      'default-tenant',
      reportCacheKey('sales-by-product', startDate, endDate),
      async () => {
        const dateCond = buildSqlDateFilter(Prisma.sql`s."createdAt"`, startDate, endDate);

        const rows = await prisma.$queryRaw<
          Array<{ id: string; name: string; sku: string; revenue: Prisma.Decimal; quantity: bigint }>
        >`
      SELECT
        COALESCE(p.id, 'unknown') AS id,
        COALESCE(p.name, 'Unknown') AS name,
        COALESCE(p.sku, 'N/A') AS sku,
        COALESCE(SUM(si."totalPrice"), 0) AS revenue,
        COALESCE(SUM(si.quantity), 0)::bigint AS quantity
      FROM "SaleItem" si
      JOIN "Sale" s ON s.id = si."saleId"
      LEFT JOIN "Product" p ON p.id = si."productId"
      WHERE s."deletedAt" IS NULL AND ${dateCond}
      GROUP BY COALESCE(p.id, 'unknown'), COALESCE(p.name, 'Unknown'), COALESCE(p.sku, 'N/A')
      ORDER BY quantity DESC
      LIMIT 50
    `;

        return rows.map((r) => ({
          id: r.id,
          name: r.name,
          sku: r.sku,
          revenue: Number(r.revenue || 0),
          quantity: Number(r.quantity || 0),
        }));
      },
      { ttlSeconds: REPORTS_CACHE_TTL_SECONDS, tags: ['reports'] }
    );
  }

  static async getSalesByCustomer(startDate?: string, endDate?: string) {
    return cacheService.getOrSet(
      'default-tenant',
      reportCacheKey('sales-by-customer', startDate, endDate),
      async () => {
        const dateCond = buildSqlDateFilter(Prisma.sql`s."createdAt"`, startDate, endDate);

        const rows = await prisma.$queryRaw<
          Array<{ id: string; name: string; revenue: Prisma.Decimal; orderCount: bigint }>
        >`
      SELECT
        COALESCE(c.id, 'walk-in') AS id,
        COALESCE(c.name, 'Walk-in Customer') AS name,
        COALESCE(SUM(s."grandTotal"), 0) AS revenue,
        COUNT(s.id)::bigint AS "orderCount"
      FROM "Sale" s
      LEFT JOIN "Customer" c ON c.id = s."customerId"
      WHERE s."deletedAt" IS NULL AND ${dateCond}
      GROUP BY COALESCE(c.id, 'walk-in'), COALESCE(c.name, 'Walk-in Customer')
      ORDER BY revenue DESC
      LIMIT 200
    `;

        return rows.map((r) => ({
          id: r.id,
          name: r.name,
          revenue: Number(r.revenue || 0),
          orderCount: Number(r.orderCount || 0),
        }));
      },
      { ttlSeconds: REPORTS_CACHE_TTL_SECONDS, tags: ['reports'] }
    );
  }

  static async getPurchasesBySupplier(startDate?: string, endDate?: string) {
    return cacheService.getOrSet(
      'default-tenant',
      reportCacheKey('purchases-by-supplier', startDate, endDate),
      async () => {
        const dateCond = buildSqlDateFilter(Prisma.sql`p."createdAt"`, startDate, endDate);

        const rows = await prisma.$queryRaw<
          Array<{ id: string; name: string; spend: Prisma.Decimal; orderCount: bigint }>
        >`
      SELECT
        COALESCE(sup.id, 'unknown') AS id,
        COALESCE(sup.name, 'Unknown Supplier') AS name,
        COALESCE(SUM(p."grandTotal"), 0) AS spend,
        COUNT(p.id)::bigint AS "orderCount"
      FROM "Purchase" p
      LEFT JOIN "Supplier" sup ON sup.id = p."supplierId"
      WHERE p."deletedAt" IS NULL AND ${dateCond}
      GROUP BY COALESCE(sup.id, 'unknown'), COALESCE(sup.name, 'Unknown Supplier')
      ORDER BY spend DESC
      LIMIT 200
    `;

        return rows.map((r) => ({
          id: r.id,
          name: r.name,
          spend: Number(r.spend || 0),
          orderCount: Number(r.orderCount || 0),
        }));
      },
      { ttlSeconds: REPORTS_CACHE_TTL_SECONDS, tags: ['reports'] }
    );
  }

  static async getSalesRegister(startDate?: string, endDate?: string) {
    const range = parseDateRange(startDate, endDate);
    const where = range ? { createdAt: range, deletedAt: null } : { deletedAt: null };

    const sales = await prisma.sale.findMany({
      where,
      select: {
        createdAt: true,
        invoiceNumber: true,
        taxableAmount: true,
        cgstAmount: true,
        sgstAmount: true,
        igstAmount: true,
        discount: true,
        roundOff: true,
        grandTotal: true,
        customer: { select: { name: true, gstNumber: true } },
        salePayments: { select: { paymentMode: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 5000,
    });

    return sales.map((sale) => ({
      date: sale.createdAt,
      invoiceNumber: sale.invoiceNumber,
      customerName: sale.customer?.name || 'Walk-in',
      gstin: sale.customer?.gstNumber || '',
      paymentMode: sale.salePayments?.map((p) => p.paymentMode).join(', ') || 'N/A',
      taxableAmount: Number(sale.taxableAmount || 0),
      cgst: Number(sale.cgstAmount || 0),
      sgst: Number(sale.sgstAmount || 0),
      igst: Number(sale.igstAmount || 0),
      discount: Number(sale.discount || 0),
      roundOff: Number(sale.roundOff || 0),
      grandTotal: Number(sale.grandTotal || 0),
    }));
  }

  static async getInventoryValuation() {
    return cacheService.getOrSet(
      'default-tenant',
      reportCacheKey('inventory-valuation'),
      async () => {
        const rows = await prisma.$queryRaw<
          Array<{ productId: string; productName: string; sku: string; quantity: bigint; totalValue: Prisma.Decimal }>
        >`
      SELECT
        p.id AS "productId",
        p.name AS "productName",
        p.sku,
        CASE
          WHEN p."trackSerials" = true THEN COALESCE(pu.cnt, 0)::bigint
          ELSE COALESCE(inv.quantity, 0)::bigint
        END AS quantity,
        CASE
          WHEN p."trackSerials" = true THEN COALESCE(pu.val, 0)
          ELSE COALESCE(inv.quantity, 0) * COALESCE(p."purchasePrice", 0)
        END AS "totalValue"
      FROM "Product" p
      LEFT JOIN "Inventory" inv ON inv."productId" = p.id
      LEFT JOIN (
        SELECT
          pu2."productId",
          COUNT(*)::bigint AS cnt,
          SUM(COALESCE(pu2."purchasePrice", prod."purchasePrice", 0)) AS val
        FROM "ProductUnit" pu2
        JOIN "Product" prod ON prod.id = pu2."productId"
        WHERE pu2.status = 'IN_STOCK'
        GROUP BY pu2."productId"
      ) pu ON pu."productId" = p.id
      WHERE (
        (p."trackSerials" = true AND COALESCE(pu.cnt, 0) > 0)
        OR (p."trackSerials" = false AND COALESCE(inv.quantity, 0) > 0)
      )
      ORDER BY "totalValue" DESC
    `;

        const valuationBreakdown = rows.map((r) => ({
          productId: r.productId,
          productName: r.productName,
          sku: r.sku,
          quantity: Number(r.quantity || 0),
          totalValue: Number(r.totalValue || 0),
        }));

        const totalValuation = valuationBreakdown.reduce((sum, item) => sum + item.totalValue, 0);

        return {
          totalValuation: Number(totalValuation.toFixed(2)),
          valuationBreakdown,
        };
      },
      { ttlSeconds: REPORTS_CACHE_TTL_SECONDS, tags: ['reports'] }
    );
  }

  static async getStockAging(isStaff: boolean) {
    return cacheService.getOrSet(
      'default-tenant',
      reportCacheKey('stock-aging', undefined, undefined, isStaff ? 'staff' : 'admin'),
      async () => {
        const rows = await prisma.$queryRaw<
          Array<{ bucket: string; count: bigint; value: Prisma.Decimal }>
        >`
      SELECT
        CASE
          WHEN EXTRACT(EPOCH FROM (NOW() - pu."createdAt")) / 86400 > 90 THEN '90_plus'
          WHEN EXTRACT(EPOCH FROM (NOW() - pu."createdAt")) / 86400 > 60 THEN '61_90'
          WHEN EXTRACT(EPOCH FROM (NOW() - pu."createdAt")) / 86400 > 30 THEN '31_60'
          ELSE '0_30'
        END AS bucket,
        COUNT(*)::bigint AS count,
        COALESCE(SUM(COALESCE(pu."purchasePrice", p."purchasePrice", 0)), 0) AS value
      FROM "ProductUnit" pu
      JOIN "Product" p ON p.id = pu."productId"
      WHERE pu.status = 'IN_STOCK'
      GROUP BY bucket
    `;

        const agingBins: Record<string, { label: string; count: number; value: number; items: any[] }> = {
          '0_30': { label: '0 - 30 days', count: 0, value: 0, items: [] },
          '31_60': { label: '31 - 60 days', count: 0, value: 0, items: [] },
          '61_90': { label: '61 - 90 days', count: 0, value: 0, items: [] },
          '90_plus': { label: '90+ days', count: 0, value: 0, items: [] },
        };

        for (const r of rows) {
          if (agingBins[r.bucket]) {
            agingBins[r.bucket].count = Number(r.count || 0);
            // Zero-Leak Staff Shielding: never return cost valuation numbers to staff
            agingBins[r.bucket].value = isStaff ? 0 : Number(r.value || 0);
          }
        }

        return agingBins;
      },
      { ttlSeconds: REPORTS_CACHE_TTL_SECONDS, tags: ['reports'] }
    );
  }

  static async getPartyProfitability(startDate?: string, endDate?: string) {
    return cacheService.getOrSet(
      'default-tenant',
      reportCacheKey('party-profitability', startDate, endDate),
      async () => {
        const range = parseDateRange(startDate, endDate);
        const where = range ? { createdAt: range, deletedAt: null } : { deletedAt: null };

        const sales = await prisma.sale.findMany({
          where,
          select: {
            grandTotal: true,
            customer: { select: { id: true, name: true, phone: true, group: true } },
            productUnits: { select: { purchasePrice: true } },
            saleItems: {
              select: {
                quantity: true,
                product: { select: { trackSerials: true, purchasePrice: true } },
              },
            },
          },
        });

        const partyStats = new Map<
          string,
          { id: string; name: string; phone: string; group: string; revenue: number; profit: number; orderCount: number }
        >();

        for (const sale of sales) {
          const customerId = sale.customer?.id || 'walk-in';
          if (!partyStats.has(customerId)) {
            partyStats.set(customerId, {
              id: customerId,
              name: sale.customer?.name || 'Walk-in Customer',
              phone: sale.customer?.phone || 'N/A',
              group: sale.customer?.group || 'N/A',
              revenue: 0,
              profit: 0,
              orderCount: 0,
            });
          }
          const stat = partyStats.get(customerId)!;
          stat.revenue += Number(sale.grandTotal || 0);
          stat.profit += calculateSaleProfit(sale);
          stat.orderCount += 1;
        }

        return Array.from(partyStats.values())
          .map((s) => ({
            ...s,
            revenue: Number(s.revenue.toFixed(2)),
            profit: Number(s.profit.toFixed(2)),
          }))
          .sort((a, b) => b.profit - a.profit);
      },
      { ttlSeconds: REPORTS_CACHE_TTL_SECONDS, tags: ['reports'] }
    );
  }
}
