import crypto from 'crypto';
import prisma, { withTransaction } from '../../core/database/prisma';
import { BadRequestError, NotFoundError } from '../../core/database/errors';
import { parseDateRange } from '../../core/database/pagination';
import { mapEntityId } from '../../shared/utils/mapper';

export interface CustomerLedgerEntry {
  _id: string;
  date: Date;
  type: 'SALE' | 'PAYMENT';
  invoiceNumber?: string;
  grandTotal?: number;
  items?: any[];
  status?: string;
  paymentType?: 'MONEY_IN' | 'MONEY_OUT';
  amount?: number;
  paymentMode?: string | null;
  referenceId?: string | null;
  notes?: string | null;
  runningBalance?: number;
}

export interface SupplierLedgerEntry {
  _id: string;
  date: Date;
  type: 'PURCHASE' | 'PAYMENT';
  invoiceNumber?: string;
  grandTotal?: number;
  items?: any[];
  status?: string;
  paymentType?: 'MONEY_IN' | 'MONEY_OUT';
  amount?: number;
  paymentMode?: string | null;
  referenceId?: string | null;
  notes?: string | null;
  runningBalance?: number;
}

export function computeCustomerRunningBalances(
  entries: CustomerLedgerEntry[],
  openingBalance: number = 0
): CustomerLedgerEntry[] {
  const sorted = [...entries].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  let runningBalance = openingBalance;

  return sorted.map((entry) => {
    if (entry.type === 'SALE') {
      runningBalance = Number((runningBalance + Number(entry.grandTotal || 0)).toFixed(2));
    } else if (entry.type === 'PAYMENT') {
      const amt = Number(entry.amount || 0);
      if (entry.paymentType === 'MONEY_IN') {
        runningBalance = Number((runningBalance - amt).toFixed(2));
      } else if (entry.paymentType === 'MONEY_OUT') {
        runningBalance = Number((runningBalance + amt).toFixed(2));
      }
    }

    return { ...entry, runningBalance };
  });
}

export function computeSupplierRunningBalances(
  entries: SupplierLedgerEntry[],
  openingBalance: number = 0
): SupplierLedgerEntry[] {
  const sorted = [...entries].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  let runningBalance = openingBalance;

  return sorted.map((entry) => {
    if (entry.type === 'PURCHASE') {
      runningBalance = Number((runningBalance + Number(entry.grandTotal || 0)).toFixed(2));
    } else if (entry.type === 'PAYMENT') {
      const amt = Number(entry.amount || 0);
      if (entry.paymentType === 'MONEY_OUT') {
        runningBalance = Number((runningBalance - amt).toFixed(2));
      } else if (entry.paymentType === 'MONEY_IN') {
        runningBalance = Number((runningBalance + amt).toFixed(2));
      }
    }

    return { ...entry, runningBalance };
  });
}

export interface RecordPaymentInput {
  entityType: 'CUSTOMER' | 'SUPPLIER';
  entityId: string;
  type: 'MONEY_IN' | 'MONEY_OUT';
  amount: number;
  paymentMode: string;
  referenceId?: string | null;
  notes?: string | null;
}

export class LedgerService {
  static async getCustomerLedger(
    customerId: string,
    startDate?: string,
    endDate?: string,
    _isStaff = false
  ) {
    const dateRange = parseDateRange(startDate, endDate);
    const createdAtFilter = dateRange ? { createdAt: dateRange } : {};

    const [customer, salesRaw, paymentsRaw, priorSalesAgg, priorPaymentsGrouped] = await Promise.all([
      prisma.customer.findUnique({
        where: { id: customerId },
        select: {
          id: true,
          name: true,
          phone: true,
          address: true,
          gstNumber: true,
          state: true,
          stateCode: true,
          creditLimit: true,
          outstandingBalance: true,
        },
      }),
      prisma.sale.findMany({
        where: { customerId, deletedAt: null, ...createdAtFilter },
        select: {
          id: true,
          createdAt: true,
          invoiceNumber: true,
          grandTotal: true,
          status: true,
          saleItems: {
            select: {
              id: true,
              quantity: true,
              unitPrice: true,
              product: { select: { id: true, name: true, sku: true, unit: true } },
              productUnits: { select: { serialNumber: true } },
            },
          },
        },
      }),
      prisma.payment.findMany({
        where: { entityId: customerId, entityType: 'CUSTOMER', deletedAt: null, ...createdAtFilter },
        select: {
          id: true,
          createdAt: true,
          type: true,
          amount: true,
          paymentMode: true,
          referenceId: true,
          notes: true,
        },
      }),
      dateRange?.gte
        ? prisma.sale.aggregate({
            where: { customerId, deletedAt: null, createdAt: { lt: dateRange.gte } },
            _sum: { grandTotal: true },
          })
        : Promise.resolve(null),
      dateRange?.gte
        ? prisma.payment.groupBy({
            by: ['type'],
            where: { entityId: customerId, entityType: 'CUSTOMER', deletedAt: null, createdAt: { lt: dateRange.gte } },
            _sum: { amount: true },
          })
        : Promise.resolve(null),
    ]);

    if (!customer) return null;

    let openingBalance = 0;
    if (priorSalesAgg) {
      openingBalance += Number(priorSalesAgg._sum.grandTotal || 0);
    }
    if (priorPaymentsGrouped) {
      for (const grp of priorPaymentsGrouped) {
        const amt = Number(grp._sum.amount || 0);
        openingBalance += grp.type === 'MONEY_IN' ? -amt : amt;
      }
    }
    openingBalance = Number(openingBalance.toFixed(2));

    const sales: CustomerLedgerEntry[] = salesRaw.map((sale) => {
      const items = sale.saleItems.map((item: any) => {
        const { product, productUnits, ...itemRest } = item;
        return {
          ...mapEntityId(itemRest),
          productId: product ? mapEntityId(product) : null,
          serialNumbers: productUnits.map((u: any) => u.serialNumber),
        };
      });

      return {
        _id: sale.id,
        date: sale.createdAt,
        type: 'SALE',
        invoiceNumber: sale.invoiceNumber,
        grandTotal: Number(sale.grandTotal),
        items,
        status: sale.status,
      };
    });

    const payments: CustomerLedgerEntry[] = paymentsRaw.map((payment) => ({
      _id: payment.id,
      date: payment.createdAt,
      type: 'PAYMENT',
      paymentType: payment.type as 'MONEY_IN' | 'MONEY_OUT',
      amount: Number(payment.amount),
      paymentMode: payment.paymentMode,
      referenceId: payment.referenceId,
      notes: payment.notes,
    }));

    const filteredEntries = [...sales, ...payments].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );

    const ledger = computeCustomerRunningBalances(filteredEntries, openingBalance);

    const totalDebit = Number(
      filteredEntries
        .filter((e) => e.type === 'SALE')
        .reduce((sum, e) => sum + Number(e.grandTotal || 0), 0)
        .toFixed(2)
    );

    const totalCredit = Number(
      filteredEntries
        .filter((e) => e.type === 'PAYMENT' && e.paymentType === 'MONEY_IN')
        .reduce((sum, e) => sum + Number(e.amount || 0), 0)
        .toFixed(2)
    );

    const closingBalance = ledger.length > 0 ? ledger[ledger.length - 1].runningBalance! : openingBalance;

    return {
      customer: mapEntityId(customer),
      openingBalance,
      closingBalance,
      totalDebit,
      totalCredit,
      startDate: startDate || null,
      endDate: endDate || null,
      ledger,
    };
  }

  static async getSupplierLedger(supplierId: string, startDate?: string, endDate?: string) {
    const dateRange = parseDateRange(startDate, endDate);
    const createdAtFilter = dateRange ? { createdAt: dateRange } : {};

    const [supplier, purchasesRaw, paymentsRaw, priorPurchasesAgg, priorPaymentsGrouped] = await Promise.all([
      prisma.supplier.findUnique({
        where: { id: supplierId },
        select: {
          id: true,
          name: true,
          phone: true,
          address: true,
          gstNumber: true,
          state: true,
          stateCode: true,
          creditLimit: true,
          outstandingBalance: true,
        },
      }),
      prisma.purchase.findMany({
        where: { supplierId, deletedAt: null, ...createdAtFilter },
        select: {
          id: true,
          createdAt: true,
          purchaseInvoiceNumber: true,
          grandTotal: true,
          status: true,
          purchaseItems: {
            select: {
              id: true,
              quantity: true,
              unitPrice: true,
              product: { select: { id: true, name: true, sku: true, unit: true } },
              productUnits: { select: { serialNumber: true } },
            },
          },
        },
      }),
      prisma.payment.findMany({
        where: { entityId: supplierId, entityType: 'SUPPLIER', deletedAt: null, ...createdAtFilter },
        select: {
          id: true,
          createdAt: true,
          type: true,
          amount: true,
          paymentMode: true,
          referenceId: true,
          notes: true,
        },
      }),
      dateRange?.gte
        ? prisma.purchase.aggregate({
            where: { supplierId, deletedAt: null, createdAt: { lt: dateRange.gte } },
            _sum: { grandTotal: true },
          })
        : Promise.resolve(null),
      dateRange?.gte
        ? prisma.payment.groupBy({
            by: ['type'],
            where: { entityId: supplierId, entityType: 'SUPPLIER', deletedAt: null, createdAt: { lt: dateRange.gte } },
            _sum: { amount: true },
          })
        : Promise.resolve(null),
    ]);

    if (!supplier) return null;

    let openingBalance = 0;
    if (priorPurchasesAgg) {
      openingBalance += Number(priorPurchasesAgg._sum.grandTotal || 0);
    }
    if (priorPaymentsGrouped) {
      for (const grp of priorPaymentsGrouped) {
        const amt = Number(grp._sum.amount || 0);
        openingBalance += grp.type === 'MONEY_OUT' ? -amt : amt;
      }
    }
    openingBalance = Number(openingBalance.toFixed(2));

    const purchases: SupplierLedgerEntry[] = purchasesRaw.map((purchase) => {
      const items = purchase.purchaseItems.map((item: any) => {
        const { product, productUnits, ...itemRest } = item;
        return {
          ...mapEntityId(itemRest),
          productId: product ? mapEntityId(product) : null,
          serialNumbers: productUnits.map((u: any) => u.serialNumber),
        };
      });

      return {
        _id: purchase.id,
        date: purchase.createdAt,
        type: 'PURCHASE',
        invoiceNumber: purchase.purchaseInvoiceNumber,
        grandTotal: Number(purchase.grandTotal),
        items,
        status: purchase.status,
      };
    });

    const payments: SupplierLedgerEntry[] = paymentsRaw.map((payment) => ({
      _id: payment.id,
      date: payment.createdAt,
      type: 'PAYMENT',
      paymentType: payment.type as 'MONEY_IN' | 'MONEY_OUT',
      amount: Number(payment.amount),
      paymentMode: payment.paymentMode,
      referenceId: payment.referenceId,
      notes: payment.notes,
    }));

    const filteredEntries = [...purchases, ...payments].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );

    const ledger = computeSupplierRunningBalances(filteredEntries, openingBalance);

    const totalDebit = Number(
      filteredEntries
        .filter((e) => e.type === 'PURCHASE')
        .reduce((sum, e) => sum + Number(e.grandTotal || 0), 0)
        .toFixed(2)
    );

    const totalCredit = Number(
      filteredEntries
        .filter((e) => e.type === 'PAYMENT' && e.paymentType === 'MONEY_OUT')
        .reduce((sum, e) => sum + Number(e.amount || 0), 0)
        .toFixed(2)
    );

    const closingBalance = ledger.length > 0 ? ledger[ledger.length - 1].runningBalance! : openingBalance;

    return {
      supplier: mapEntityId(supplier),
      openingBalance,
      closingBalance,
      totalDebit,
      totalCredit,
      startDate: startDate || null,
      endDate: endDate || null,
      ledger,
    };
  }

  static async getRawEntityLedger(entityId: string, entityType: 'CUSTOMER' | 'SUPPLIER') {
    const [payments, invoices] = await Promise.all([
      prisma.payment.findMany({
        where: { entityId, entityType, deletedAt: null },
      }),
      entityType === 'CUSTOMER'
        ? prisma.sale.findMany({ where: { customerId: entityId, deletedAt: null } })
        : prisma.purchase.findMany({ where: { supplierId: entityId, deletedAt: null } }),
    ]);

    const isCustomer = entityType === 'CUSTOMER';

    const allEntries = payments
      .map((p) => ({
        id: p.id,
        _id: p.id,
        date: p.createdAt,
        type: 'PAYMENT',
        description: `Payment (${p.paymentMode})`,
        reference: p.referenceId || '-',
        debit: p.type === 'MONEY_OUT' ? Number(p.amount) : 0,
        credit: p.type === 'MONEY_IN' ? Number(p.amount) : 0,
      }))
      .concat(
        invoices.map((inv: any) => ({
          id: inv.id,
          _id: inv.id,
          date: inv.createdAt,
          type: isCustomer ? 'SALE' : 'PURCHASE',
          description: isCustomer ? 'Sale Invoice' : 'Purchase Invoice',
          reference: isCustomer ? inv.invoiceNumber : inv.purchaseInvoiceNumber,
          debit: isCustomer ? Number(inv.grandTotal) : 0,
          credit: !isCustomer ? Number(inv.grandTotal) : 0,
        }))
      );

    allEntries.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    let runningBalance = 0;
    const ledgerWithBalance = allEntries.map((entry) => {
      runningBalance += isCustomer ? entry.debit - entry.credit : entry.credit - entry.debit;
      return {
        ...entry,
        balance: Number(runningBalance.toFixed(2)),
      };
    });

    ledgerWithBalance.reverse();
    return ledgerWithBalance;
  }

  static async recordPayment(data: RecordPaymentInput) {
    const numAmount = Number(data.amount);

    return withTransaction(async (tx) => {
      if (data.entityType === 'CUSTOMER') {
        const exists = await tx.customer.findFirst({
          where: { id: data.entityId, deletedAt: null },
          select: { id: true },
        });
        if (!exists) throw new NotFoundError('Customer not found');
      } else {
        const exists = await tx.supplier.findFirst({
          where: { id: data.entityId, deletedAt: null },
          select: { id: true },
        });
        if (!exists) throw new NotFoundError('Supplier not found');
      }

      const payment = await tx.payment.create({
        data: {
          entityType: data.entityType,
          entityId: data.entityId,
          type: data.type,
          amount: numAmount,
          paymentMode: data.paymentMode,
          referenceId: data.referenceId || null,
          notes: data.notes || null,
        },
      });

      if (data.entityType === 'CUSTOMER') {
        const balanceChange = data.type === 'MONEY_IN' ? -numAmount : numAmount;
        await tx.customer.update({
          where: { id: data.entityId },
          data: { outstandingBalance: { increment: balanceChange } },
        });
      } else {
        const balanceChange = data.type === 'MONEY_OUT' ? -numAmount : numAmount;
        await tx.supplier.update({
          where: { id: data.entityId },
          data: { outstandingBalance: { increment: balanceChange } },
        });
      }

      return payment;
    }, { maxWait: 10000, timeout: 15000 });
  }

  /**
   * Batched atomic bulk payment recording (eliminates N+1 inserts & verifies party existence in 2 queries).
   */
  static async bulkRecordPayments(paymentsData: RecordPaymentInput[]) {
    return withTransaction(async (tx) => {
      const customerIds = Array.from(
        new Set(paymentsData.filter((p) => p.entityType === 'CUSTOMER').map((p) => p.entityId))
      );
      const supplierIds = Array.from(
        new Set(paymentsData.filter((p) => p.entityType === 'SUPPLIER').map((p) => p.entityId))
      );

      const [foundCustomers, foundSuppliers] = await Promise.all([
        customerIds.length > 0
          ? tx.customer.findMany({
              where: { id: { in: customerIds }, deletedAt: null },
              select: { id: true },
            })
          : Promise.resolve([]),
        supplierIds.length > 0
          ? tx.supplier.findMany({
              where: { id: { in: supplierIds }, deletedAt: null },
              select: { id: true },
            })
          : Promise.resolve([]),
      ]);

      if (foundCustomers.length !== customerIds.length) {
        throw new NotFoundError('One or more customers not found');
      }
      if (foundSuppliers.length !== supplierIds.length) {
        throw new NotFoundError('One or more suppliers not found');
      }

      const customerBalances: Record<string, number> = {};
      const supplierBalances: Record<string, number> = {};

      const rowsToInsert = paymentsData.map((data) => {
        const numAmount = Number(data.amount);
        if (data.entityType === 'CUSTOMER') {
          const delta = data.type === 'MONEY_IN' ? -numAmount : numAmount;
          customerBalances[data.entityId] = (customerBalances[data.entityId] || 0) + delta;
        } else {
          const delta = data.type === 'MONEY_OUT' ? -numAmount : numAmount;
          supplierBalances[data.entityId] = (supplierBalances[data.entityId] || 0) + delta;
        }
        return {
          id: crypto.randomUUID(),
          entityType: data.entityType,
          entityId: data.entityId,
          type: data.type,
          amount: numAmount,
          paymentMode: data.paymentMode,
          referenceId: data.referenceId || null,
          notes: data.notes || null,
        };
      });

      await tx.payment.createMany({ data: rowsToInsert });

      for (const [id, delta] of Object.entries(customerBalances)) {
        if (delta !== 0) {
          await tx.customer.update({
            where: { id },
            data: { outstandingBalance: { increment: delta } },
          });
        }
      }

      for (const [id, delta] of Object.entries(supplierBalances)) {
        if (delta !== 0) {
          await tx.supplier.update({
            where: { id },
            data: { outstandingBalance: { increment: delta } },
          });
        }
      }

      return tx.payment.findMany({
        where: { id: { in: rowsToInsert.map((r) => r.id) } },
      });
    }, { maxWait: 15000, timeout: 30000 });
  }

  static async updatePayment(
    id: string,
    updateData: {
      amount?: number;
      paymentMode?: string;
      referenceId?: string | null;
      notes?: string | null;
      type?: 'MONEY_IN' | 'MONEY_OUT';
    }
  ) {
    return withTransaction(async (tx) => {
      const existingPayment = await tx.payment.findFirst({
        where: { id, deletedAt: null },
      });
      if (!existingPayment) {
        throw new NotFoundError('Payment record not found');
      }

      const existingAmount = Number(existingPayment.amount);
      const newAmount = updateData.amount !== undefined ? Number(updateData.amount) : existingAmount;
      const newType = updateData.type || existingPayment.type;

      if (existingPayment.entityType === 'CUSTOMER') {
        const oldEffect = existingPayment.type === 'MONEY_IN' ? existingAmount : -existingAmount;
        const newEffect = newType === 'MONEY_IN' ? -newAmount : newAmount;
        const netBalanceChange = oldEffect + newEffect;
        if (netBalanceChange !== 0) {
          await tx.customer.update({
            where: { id: existingPayment.entityId },
            data: { outstandingBalance: { increment: netBalanceChange } },
          });
        }
      } else if (existingPayment.entityType === 'SUPPLIER') {
        const oldEffect = existingPayment.type === 'MONEY_OUT' ? existingAmount : -existingAmount;
        const newEffect = newType === 'MONEY_OUT' ? -newAmount : newAmount;
        const netBalanceChange = oldEffect + newEffect;
        if (netBalanceChange !== 0) {
          await tx.supplier.update({
            where: { id: existingPayment.entityId },
            data: { outstandingBalance: { increment: netBalanceChange } },
          });
        }
      }

      return tx.payment.update({
        where: { id },
        data: {
          ...(updateData.amount !== undefined && { amount: newAmount }),
          ...(updateData.type && { type: newType }),
          ...(updateData.paymentMode && { paymentMode: updateData.paymentMode }),
          ...(updateData.referenceId !== undefined && { referenceId: updateData.referenceId }),
          ...(updateData.notes !== undefined && { notes: updateData.notes }),
        },
      });
    });
  }

  static async deletePayment(id: string) {
    await withTransaction(async (tx) => {
      const payment = await tx.payment.findFirst({
        where: { id, deletedAt: null },
      });
      if (!payment) {
        throw new NotFoundError('Payment not found');
      }

      const paymentAmount = Number(payment.amount);
      if (payment.entityType === 'CUSTOMER') {
        const balanceChange = payment.type === 'MONEY_IN' ? paymentAmount : -paymentAmount;
        await tx.customer.update({
          where: { id: payment.entityId },
          data: { outstandingBalance: { increment: balanceChange } },
        });
      } else if (payment.entityType === 'SUPPLIER') {
        const balanceChange = payment.type === 'MONEY_OUT' ? paymentAmount : -paymentAmount;
        await tx.supplier.update({
          where: { id: payment.entityId },
          data: { outstandingBalance: { increment: balanceChange } },
        });
      }

      const softDeleted = await tx.payment.updateMany({
        where: { id: payment.id, deletedAt: null },
        data: { deletedAt: new Date() },
      });
      if (softDeleted.count === 0) {
        throw new BadRequestError('Payment already deleted');
      }
    });
  }
}
