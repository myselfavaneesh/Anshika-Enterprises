import { Prisma } from '@prisma/client';
import prisma from '../../core/database/prisma';
import cacheService from '../../core/cache/cacheService';
import { parseDateRange } from '../../core/database/pagination';
import { mapEntityId } from '../../shared/utils/mapper';
import { calculateSaleProfit } from '../sales/sale.profit';

export class DashboardService {
  static async getDashboardStats(
    query: { startDate?: string; endDate?: string },
    tenantId: string,
    isStaff: boolean
  ) {
    const scopedTenant = tenantId || 'default-tenant';
    const cacheKey = `dashboard:${isStaff ? 'staff' : 'admin'}:${query.startDate || ''}:${query.endDate || ''}`;

    const cached = await cacheService.get(scopedTenant, cacheKey);
    if (cached) return cached;

    const now = new Date();
    const today = new Date(now);
    today.setHours(0, 0, 0, 0);
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const thisYearStart = new Date(today.getFullYear(), 0, 1);
    const lastYearStart = new Date(today.getFullYear() - 1, 0, 1);
    const lastYearEnd = new Date(
      now.getFullYear() - 1,
      now.getMonth(),
      now.getDate(),
      now.getHours(),
      now.getMinutes(),
      now.getSeconds(),
      now.getMilliseconds()
    );

    const parsedRange = parseDateRange(query.startDate, query.endDate);
    const isFiltered = Boolean(parsedRange);
    let dateFilter: Record<string, any>;
    if (parsedRange) {
      dateFilter = { createdAt: parsedRange };
    } else {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      dateFilter = { createdAt: { gte: thirtyDaysAgo } };
    }

    let purchaseDateSql = Prisma.sql`1=1`;
    if (dateFilter.createdAt) {
      const conds: Prisma.Sql[] = [];
      if (dateFilter.createdAt.gte) conds.push(Prisma.sql`"createdAt" >= ${dateFilter.createdAt.gte}`);
      if (dateFilter.createdAt.lte) conds.push(Prisma.sql`"createdAt" <= ${dateFilter.createdAt.lte}`);
      if (conds.length > 0) purchaseDateSql = Prisma.join(conds, ' AND ');
    }

    const [
      totalProducts,
      inStockCount,
      soldCount,
      inventoryValuationRows,
      todaySalesData,
      monthlySalesData,
      allSalesData,
      recentSales,
      ytdSalesThisYear,
      ytdSalesLastYear,
      filteredSalesQuery,
      filteredPurchasesDaily,
      lowStockRows,
      customerOutstandingAggregate,
      trendingProductsRaw,
    ] = await Promise.all([
      prisma.product.count(),
      prisma.productUnit.count({ where: { status: 'IN_STOCK' } }),
      prisma.productUnit.count({ where: { status: 'SOLD' } }),
      !isStaff
        ? prisma.$queryRaw<Array<{ totalValue: Prisma.Decimal | null }>>`
            SELECT (
              COALESCE((SELECT SUM(COALESCE(pu."purchasePrice", p."purchasePrice", 0)) FROM "ProductUnit" pu JOIN "Product" p ON p.id = pu."productId" WHERE pu.status = 'IN_STOCK'), 0)
              +
              COALESCE((SELECT SUM(inv.quantity * p."purchasePrice") FROM "Inventory" inv JOIN "Product" p ON p.id = inv."productId" WHERE p."trackSerials" = false AND inv.quantity > 0), 0)
            ) AS "totalValue"
          `
        : Promise.resolve([{ totalValue: null }]),
      prisma.sale.aggregate({
        where: { createdAt: { gte: today }, deletedAt: null },
        _sum: { grandTotal: true, taxableAmount: true },
      }),
      prisma.sale.aggregate({
        where: { createdAt: { gte: startOfMonth }, deletedAt: null },
        _sum: { grandTotal: true, taxableAmount: true },
      }),
      prisma.sale.aggregate({
        where: { deletedAt: null },
        _sum: { grandTotal: true, taxableAmount: true },
      }),
      prisma.sale.findMany({
        where: { deletedAt: null },
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: {
          customer: { select: { id: true, name: true, phone: true } },
          ...(!isStaff
            ? {
                productUnits: { select: { purchasePrice: true } },
                saleItems: { include: { product: { select: { trackSerials: true, purchasePrice: true } } } },
              }
            : {}),
        },
      }),
      prisma.sale.aggregate({
        where: { createdAt: { gte: thisYearStart, lte: now }, deletedAt: null },
        _sum: { grandTotal: true },
      }),
      prisma.sale.aggregate({
        where: { createdAt: { gte: lastYearStart, lte: lastYearEnd }, deletedAt: null },
        _sum: { grandTotal: true },
      }),
      prisma.sale.findMany({
        where: { ...dateFilter, deletedAt: null },
        select: {
          createdAt: true,
          grandTotal: true,
          ...(!isStaff
            ? {
                productUnits: { select: { purchasePrice: true } },
                saleItems: {
                  select: {
                    quantity: true,
                    product: { select: { trackSerials: true, purchasePrice: true } },
                  },
                },
              }
            : {}),
        },
        orderBy: { createdAt: 'asc' },
      }),
      !isStaff
        ? prisma.$queryRaw<Array<{ dateStr: string; totalAmount: Prisma.Decimal }>>`
            SELECT TO_CHAR("createdAt" AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS "dateStr", COALESCE(SUM("grandTotal"), 0) AS "totalAmount"
            FROM "Purchase"
            WHERE "deletedAt" IS NULL AND ${purchaseDateSql}
            GROUP BY 1
            ORDER BY 1 ASC
          `
        : Promise.resolve([]),
      prisma.$queryRaw<
        Array<{ id: string; name: string; sku: string; lowStockThreshold: number; currentStock: number }>
      >`
        SELECT
          p.id,
          p.name,
          p.sku,
          p."lowStockThreshold",
          CASE
            WHEN p."trackSerials" = true THEN COALESCE(pu.cnt, 0)::int
            ELSE COALESCE(inv.quantity, 0)::int
          END AS "currentStock"
        FROM "Product" p
        LEFT JOIN "Inventory" inv ON inv."productId" = p.id
        LEFT JOIN (
          SELECT "productId", COUNT(*)::int AS cnt
          FROM "ProductUnit"
          WHERE status = 'IN_STOCK'
          GROUP BY "productId"
        ) pu ON pu."productId" = p.id
        WHERE (
          CASE
            WHEN p."trackSerials" = true THEN COALESCE(pu.cnt, 0)::int
            ELSE COALESCE(inv.quantity, 0)::int
          END
        ) <= COALESCE(p."lowStockThreshold", 5)
      `,
      prisma.customer.aggregate({
        where: { deletedAt: null },
        _sum: { outstandingBalance: true },
      }),
      prisma.saleItem.groupBy({
        by: ['productId'],
        where: { sale: { deletedAt: null } },
        _sum: { quantity: true },
        orderBy: { _sum: { quantity: 'desc' } },
        take: 10,
      }),
    ]);

    const totalInventoryValue = isStaff ? 0 : Number(inventoryValuationRows[0]?.totalValue || 0);
    const ytdThisYear = Number(ytdSalesThisYear._sum.grandTotal || 0);
    const ytdLastYear = Number(ytdSalesLastYear._sum.grandTotal || 0);
    let yoyGrowth = 0;
    if (ytdLastYear > 0) {
      yoyGrowth = ((ytdThisYear - ytdLastYear) / ytdLastYear) * 100;
    } else if (ytdThisYear > 0) {
      yoyGrowth = 100;
    }

    let filteredTotalRevenue = 0;
    let filteredTotalProfit = 0;
    const chartDataMap = new Map<string, { date: string; sales: number; profit: number; purchases: number }>();

    for (const sale of filteredSalesQuery) {
      const revenue = Number(sale.grandTotal || 0);
      filteredTotalRevenue += revenue;

      const profit = isStaff ? 0 : calculateSaleProfit(sale);
      filteredTotalProfit += profit;

      const dateStr = sale.createdAt.toISOString().split('T')[0];
      if (!chartDataMap.has(dateStr)) {
        chartDataMap.set(dateStr, { date: dateStr, sales: 0, profit: 0, purchases: 0 });
      }
      const entry = chartDataMap.get(dateStr)!;
      entry.sales += revenue;
      entry.profit += profit;
    }

    let filteredTotalPurchases = 0;
    if (!isStaff) {
      for (const row of filteredPurchasesDaily) {
        const amount = Number(row.totalAmount || 0);
        filteredTotalPurchases += amount;
        const dateStr = row.dateStr;
        if (!chartDataMap.has(dateStr)) {
          chartDataMap.set(dateStr, { date: dateStr, sales: 0, profit: 0, purchases: 0 });
        }
        chartDataMap.get(dateStr)!.purchases += amount;
      }
    }

    const finalChartData = Array.from(chartDataMap.values()).sort((a, b) => a.date.localeCompare(b.date));

    const lowStockProducts = lowStockRows.map((p) => ({
      product: mapEntityId({
        id: p.id,
        name: p.name,
        sku: p.sku,
        lowStockThreshold: p.lowStockThreshold,
      }),
      currentStock: Number(p.currentStock || 0),
    }));

    const trendingProductIds = trendingProductsRaw.map((tp) => tp.productId);
    const trendingProductDetails =
      trendingProductIds.length > 0
        ? await prisma.product.findMany({
            where: { id: { in: trendingProductIds } },
            select: { id: true, name: true, sku: true, sellingPrice: true },
          })
        : [];
    const productDetailsMap = new Map(trendingProductDetails.map((p) => [p.id, p]));
    const trendingProducts = trendingProductsRaw.map((tp, index) => {
      const product = productDetailsMap.get(tp.productId);
      return {
        rank: index + 1,
        productId: tp.productId,
        productName: product?.name || 'Unknown',
        sku: product?.sku || '-',
        sellingPrice: Number(product?.sellingPrice || 0),
        totalQtySold: tp._sum.quantity || 0,
      };
    });

    const result = {
      totalProducts,
      totalUnitsInStock: inStockCount,
      totalUnitsSold: soldCount,
      totalInventoryValue,
      totalSales: Number(allSalesData._sum.grandTotal || 0),
      totalTaxableSales: Number(allSalesData._sum.taxableAmount || 0),
      todaysSales: Number(todaySalesData._sum.grandTotal || 0),
      monthlySales: Number(monthlySalesData._sum.grandTotal || 0),
      totalCustomerOutstanding: Number(customerOutstandingAggregate._sum.outstandingBalance || 0),
      filteredRevenue: Number(filteredTotalRevenue || 0),
      filteredProfit: isStaff ? 0 : Number(filteredTotalProfit || 0),
      filteredPurchases: isStaff ? 0 : Number(filteredTotalPurchases || 0),
      yoyGrowth: Number(yoyGrowth || 0),
      chartData: isStaff ? finalChartData.map((d) => ({ ...d, profit: 0, purchases: 0 })) : finalChartData,
      isFiltered,
      lowStockProducts,
      trendingProducts,
      recentSales: recentSales.map((sale: any) => {
        const { customer, productUnits: _pu, saleItems: _si, ...rest } = sale;
        const profit = isStaff ? 0 : calculateSaleProfit(sale);
        return mapEntityId({
          ...rest,
          profit,
          customerId: customer ? mapEntityId(customer) : null,
        });
      }),
    };

    await cacheService.set(scopedTenant, cacheKey, result, 30);
    return result;
  }
}
