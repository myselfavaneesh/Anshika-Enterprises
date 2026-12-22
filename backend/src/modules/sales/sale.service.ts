import crypto from 'crypto';
import prisma, { withTransaction } from '../../core/database/prisma';
import cacheService from '../../core/cache/cacheService';
import { BadRequestError, NotFoundError } from '../../core/database/errors';
import { buildPaginationMeta, parsePagination } from '../../core/database/pagination';
import { shieldSaleForStaff } from '../../core/security/staffShield';
import { logger } from '../../core/logger/logger';
import { mapEntityId } from '../../shared/utils/mapper';
import { buildFinancialYearPrefix, getNextSequenceNumber } from '../../shared/utils/sequence';
import { allocateComboItems } from '../../shared/services/gst.service';
import { calculateSaleProfit } from './sale.profit';
import { persistSaleItemsAndStock, preloadSaleContext, revertSaleState } from './sale.repository';

export interface SaleItemInput {
  productId: string;
  quantity: number;
  unitPrice: number;
  taxableUnitPrice: number;
  taxableTotalPrice: number;
  totalPrice: number;
  gstRate: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  hsnCode?: string | null;
  unit?: string;
  wattage: number;
  serialNumbers?: string[];
  comboGroupId?: string | null;
  purchasePrice?: number;
}

export interface SaleComboGroupInput {
  internalId: string;
  name: string;
  totalPrice: number;
  isGstInclusive: boolean;
}

export interface SaleServiceInput {
  name: string;
  amount: number;
  gstRate: number;
  cgstAmount: number;
  sgstAmount: number;
  taxableAmount: number;
  isGstInclusive: boolean;
}

export interface SalePaymentInput {
  paymentMode: string;
  amount: number;
  referenceNumber?: string | null;
  emiProvider?: string | null;
  emiReferenceNumber?: string | null;
}

export interface SaleInput {
  customerId: string;
  invoiceType: string;
  documentType?: string;
  items: SaleItemInput[];
  services?: SaleServiceInput[];
  comboGroups?: SaleComboGroupInput[];
  subtotal: number;
  discount: number;
  taxableAmount: number;
  taxRate: number;
  taxAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  roundOff: number;
  grandTotal: number;
  placeOfSupply?: string | null;
  placeOfSupplyCode?: string | null;
  payments?: SalePaymentInput[];
  eInvoiceAckNo?: string | null;
  eWayBillNo?: string | null;
  customerSignatureUrl?: string | null;
  allowQuickInward?: boolean;
}

function applyComboAllocations(
  data: SaleInput,
  productMap: Map<string, any>,
  isTaxExempt: boolean,
  isBillOfSupply: boolean
): void {
  if (!data.comboGroups || data.comboGroups.length === 0) return;

  for (const combo of data.comboGroups) {
    const comboItems = data.items.filter((i) => i.comboGroupId === combo.internalId);
    if (comboItems.length === 0) continue;

    const allocated = allocateComboItems(
      combo.totalPrice,
      Boolean(combo.isGstInclusive),
      comboItems.map((item) => {
        const product = productMap.get(item.productId);
        return {
          productId: item.productId,
          quantity: item.quantity,
          catalogPrice: product ? Number(product.sellingPrice) : item.unitPrice,
          wattage: product?.wattage || 0,
          gstRate: isTaxExempt ? 0 : product ? Number(product.gstRate) : 0,
        };
      }),
      data.placeOfSupplyCode,
      isTaxExempt,
      isBillOfSupply
    );

    comboItems.forEach((item, idx) => {
      const alloc = allocated[idx];
      item.totalPrice = alloc.totalPrice;
      item.unitPrice = alloc.unitPrice;
      item.taxableTotalPrice = alloc.taxableTotalPrice;
      item.taxableUnitPrice = alloc.taxableUnitPrice;
      item.gstRate = alloc.taxRate;
      item.cgstAmount = alloc.cgstAmount;
      item.sgstAmount = alloc.sgstAmount;
      item.igstAmount = alloc.igstAmount;
    });
  }
}

function computeExpectedSaleTotals(
  data: SaleInput,
  productMap: Map<string, any>,
  isTaxExempt: boolean
): { expectedSubtotal: number; expectedTaxableAmount: number; expectedTaxAmount: number; expectedGrandTotal: number } {
  const comboGroupMap = new Map(
    (data.comboGroups || []).map((c) => [c.internalId, c])
  );

  let preDiscountTaxable = 0;
  let preDiscountTax = 0;

  for (const item of data.items) {
    const product = productMap.get(item.productId);
    if (!product) {
      throw new NotFoundError(`Product not found: ${item.productId}`);
    }

    const comboGroup = item.comboGroupId ? comboGroupMap.get(item.comboGroupId) : undefined;
    const isLineInclusive = comboGroup ? Boolean(comboGroup.isGstInclusive) : Boolean(product.isGstInclusive ?? true);
    const trueGstRate = isTaxExempt ? 0 : Number(product.gstRate) || 0;

    if (comboGroup) {
      // Combo lines are already allocated server-side by applyComboAllocations;
      // use exact allocated totals to avoid unit-rate rounding drift on high-wattage items.
      const lineTaxable = Number(item.taxableTotalPrice ?? item.totalPrice ?? 0);
      const lineTax = isTaxExempt
        ? 0
        : Number(item.cgstAmount || 0) + Number(item.sgstAmount || 0) + Number(item.igstAmount || 0);
      preDiscountTaxable += lineTaxable;
      preDiscountTax += lineTax;
      continue;
    }

    const calculatedQty = (product.wattage || 0) > 0 ? item.quantity * product.wattage : item.quantity;
    const rawLineTotal = item.unitPrice * calculatedQty;

    let lineTaxable = rawLineTotal;
    let lineTax = 0;

    if (trueGstRate > 0) {
      if (isLineInclusive) {
        lineTaxable = rawLineTotal / (1 + trueGstRate / 100);
        lineTax = rawLineTotal - lineTaxable;
      } else {
        lineTaxable = rawLineTotal;
        lineTax = rawLineTotal * (trueGstRate / 100);
      }
    }

    preDiscountTaxable += lineTaxable;
    preDiscountTax += lineTax;
  }

  for (const s of data.services || []) {
    const sAmount = Number(s.amount || 0);
    const sGstRate = isTaxExempt ? 0 : Number(s.gstRate || 0);

    if (sGstRate > 0) {
      if (s.isGstInclusive) {
        const sTaxable = sAmount / (1 + sGstRate / 100);
        preDiscountTaxable += sTaxable;
        preDiscountTax += sAmount - sTaxable;
      } else {
        preDiscountTaxable += sAmount;
        preDiscountTax += sAmount * (sGstRate / 100);
      }
    } else {
      preDiscountTaxable += sAmount;
    }
  }

  const discount = Math.max(0, Number(data.discount || 0));
  const afterDiscountTaxable = Math.max(0, preDiscountTaxable - discount);
  const discountFactor =
    preDiscountTaxable > 0 && discount > 0 ? Math.max(0, afterDiscountTaxable / preDiscountTaxable) : 1;
  const expectedTaxAmount = isTaxExempt ? 0 : Number((preDiscountTax * discountFactor).toFixed(2));
  const expectedPreRoundTotal = afterDiscountTaxable + expectedTaxAmount;

  if (Math.abs(expectedPreRoundTotal - Number(data.grandTotal)) > 1.5) {
    throw new BadRequestError('Financial calculation mismatch. Potential payload tampering.');
  }

  const expectedGrandTotal =
    Math.abs(Math.round(expectedPreRoundTotal) - Number(data.grandTotal)) <= 1
      ? Number(data.grandTotal)
      : Number(expectedPreRoundTotal.toFixed(2));

  return {
    expectedSubtotal: Number(preDiscountTaxable.toFixed(2)),
    expectedTaxableAmount: Number(afterDiscountTaxable.toFixed(2)),
    expectedTaxAmount,
    expectedGrandTotal,
  };
}

async function applySalePaymentsAndLedger(
  tx: any,
  saleId: string,
  invoiceNumber: string,
  customerId: string,
  expectedGrandTotal: number,
  payments: SalePaymentInput[]
): Promise<void> {
  const positivePayments = payments.filter((p) => Number(p.amount) > 0);
  const totalAmountPaid = positivePayments.reduce((sum, p) => sum + Number(p.amount), 0);

  if (positivePayments.length > 0) {
    const timestamp = Date.now();
    await tx.salePayment.createMany({
      data: positivePayments.map((p) => ({
        saleId,
        paymentMode: p.paymentMode,
        amount: p.amount,
        referenceNumber: p.referenceNumber || null,
        emiProvider: p.emiProvider || null,
        emiReferenceNumber: p.emiReferenceNumber || null,
        notes:
          p.paymentMode === 'SCRAP'
            ? `Battery Scrap: ${p.referenceNumber || 'Old battery exchange'}`
            : `Payment for Sale ${invoiceNumber}`,
      })),
    });

    await tx.payment.createMany({
      data: positivePayments.map((p, idx) => ({
        entityType: 'CUSTOMER',
        entityId: customerId,
        type: 'MONEY_IN',
        amount: p.amount,
        paymentMode: p.paymentMode,
        referenceId: `${invoiceNumber}-${p.paymentMode}-${timestamp}-${idx}-${crypto.randomUUID().slice(0, 6)}`,
        notes:
          p.paymentMode === 'SCRAP'
            ? `Battery Scrap exchange for Sale ${invoiceNumber}${p.referenceNumber ? ` (${p.referenceNumber})` : ''}`
            : `Payment for Sale ${invoiceNumber} via ${p.paymentMode}`,
      })),
    });
  }

  const netCustomerDelta = expectedGrandTotal - totalAmountPaid;
  if (netCustomerDelta !== 0) {
    await tx.customer.update({
      where: { id: customerId },
      data: { outstandingBalance: { increment: netCustomerDelta } },
    });
  }
}

export class SaleService {
  static async createSale(data: SaleInput): Promise<any> {
    const sale = await withTransaction(
      async (tx) => {
        const currentData: SaleInput = JSON.parse(JSON.stringify(data));
        const {
          customerId,
          invoiceType,
          documentType = 'TAX_INVOICE',
          services = [],
          discount,
          payments = [],
          eInvoiceAckNo,
          eWayBillNo,
          customerSignatureUrl,
          placeOfSupply,
          placeOfSupplyCode,
          allowQuickInward = true,
        } = currentData;

        const isBillOfSupply = documentType === 'BILL_OF_SUPPLY' || invoiceType === 'COMPOSITION';
        const isTaxExempt = invoiceType === 'NON_GST' || isBillOfSupply;
        const finalDocType = isBillOfSupply ? 'BILL_OF_SUPPLY' : documentType;
        const finalInvoiceType = isBillOfSupply && invoiceType !== 'COMPOSITION' ? 'COMPOSITION' : invoiceType;

        const context = await preloadSaleContext(tx, currentData.items, customerId);
        applyComboAllocations(currentData, context.productMap, isTaxExempt, isBillOfSupply);

        const { expectedSubtotal, expectedTaxableAmount, expectedTaxAmount, expectedGrandTotal } =
          computeExpectedSaleTotals(currentData, context.productMap, isTaxExempt);

        const totalAmountPaid = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
        const creditLimitNum =
          context.customer.creditLimit !== null ? Number(context.customer.creditLimit) : null;
        if (creditLimitNum !== null && creditLimitNum > 0) {
          const newBalance = Number(context.customer.outstandingBalance) + expectedGrandTotal - totalAmountPaid;
          if (newBalance > creditLimitNum) {
            throw new BadRequestError(
              `Credit Limit Exceeded. Customer has a credit limit of ₹${creditLimitNum}. This transaction results in a balance of ₹${newBalance}. Please increase amount paid.`
            );
          }
        }

        const prefix = buildFinancialYearPrefix('INV');
        const nextCount = await getNextSequenceNumber(tx, prefix, 'sale');
        const invoiceNumber = `${prefix}${nextCount.toString().padStart(4, '0')}`;

        const newSale = await tx.sale.create({
          data: {
            invoiceNumber,
            invoiceType: finalInvoiceType,
            customerId,
            subtotal: expectedSubtotal,
            discount: discount || 0,
            taxableAmount: expectedTaxableAmount,
            taxRate: isTaxExempt ? 0 : currentData.taxRate || 0,
            taxAmount: isTaxExempt ? 0 : expectedTaxAmount,
            cgstAmount: isTaxExempt ? 0 : currentData.cgstAmount,
            sgstAmount: isTaxExempt ? 0 : currentData.sgstAmount,
            igstAmount: isTaxExempt ? 0 : currentData.igstAmount || 0,
            roundOff: currentData.roundOff || 0,
            grandTotal: expectedGrandTotal,
            status: totalAmountPaid >= expectedGrandTotal ? 'PAID' : 'PENDING',
            documentType: finalDocType,
            placeOfSupply,
            placeOfSupplyCode,
            eInvoiceAckNo,
            eWayBillNo,
            customerSignatureUrl,
            comboGroups: {
              create:
                currentData.comboGroups?.map((c) => ({
                  id: c.internalId,
                  name: c.name,
                  totalPrice: c.totalPrice,
                  isGstInclusive: c.isGstInclusive,
                })) || [],
            },
          },
        });

        if (services.length > 0) {
          await tx.saleService.createMany({
            data: services.map((s) => ({
              saleId: newSale.id,
              name: s.name,
              amount: Number(s.amount),
              gstRate: isTaxExempt ? 0 : Number(s.gstRate || 0),
              cgstAmount: isTaxExempt ? 0 : Number(s.cgstAmount || 0),
              sgstAmount: isTaxExempt ? 0 : Number(s.sgstAmount || 0),
              taxableAmount: Number(s.taxableAmount || 0),
              isGstInclusive: Boolean(s.isGstInclusive),
            })),
          });
        }

        await persistSaleItemsAndStock(tx, {
          saleId: newSale.id,
          invoiceNumber,
          items: currentData.items,
          isTaxExempt,
          allowQuickInward,
          context,
          actionLabel: 'Sale',
        });

        await applySalePaymentsAndLedger(
          tx,
          newSale.id,
          invoiceNumber,
          customerId,
          expectedGrandTotal,
          payments
        );

        return newSale;
      },
      {
        maxWait: 15000,
        timeout: 30000,
        maxRetries: 3,
        shouldRetry: (err) => err?.code === 'P2002' && err?.meta?.target?.includes('invoiceNumber'),
      }
    );

    await cacheService.delPattern('default-tenant', 'dashboard*');
    logger.info('Sale completed successfully', { saleId: sale.id, invoiceNumber: sale.invoiceNumber });
    return sale;
  }

  static async updateSale(saleId: string, data: SaleInput): Promise<any> {
    const updatedSale = await withTransaction(async (tx) => {
      const existingSale = await tx.sale.findFirst({
        where: { id: saleId, deletedAt: null },
        include: { saleItems: { include: { product: true } } },
      });
      if (!existingSale) {
        throw new NotFoundError('Sale not found');
      }

      const currentData: SaleInput = JSON.parse(JSON.stringify(data));
      const {
        customerId,
        invoiceType,
        documentType = 'TAX_INVOICE',
        services = [],
        discount,
        payments = [],
        eInvoiceAckNo,
        eWayBillNo,
        customerSignatureUrl,
        placeOfSupply,
        placeOfSupplyCode,
        allowQuickInward = true,
      } = currentData;

      const isBillOfSupply = documentType === 'BILL_OF_SUPPLY' || invoiceType === 'COMPOSITION';
      const isTaxExempt = invoiceType === 'NON_GST' || isBillOfSupply;
      const finalDocType = isBillOfSupply ? 'BILL_OF_SUPPLY' : documentType;
      const finalInvoiceType = isBillOfSupply && invoiceType !== 'COMPOSITION' ? 'COMPOSITION' : invoiceType;

      // Revert old sale inventory, items, services, combo groups, and payments first
      await revertSaleState(tx, existingSale, 'delete');
      await tx.saleItem.deleteMany({ where: { saleId: existingSale.id } });
      await tx.saleService.deleteMany({ where: { saleId: existingSale.id } });
      await tx.saleComboGroup.deleteMany({ where: { saleId: existingSale.id } });
      await tx.salePayment.deleteMany({ where: { saleId: existingSale.id } });

      // Preload updated products, customer (post-revert balance!), serial units, and inventory
      const context = await preloadSaleContext(tx, currentData.items, customerId);
      applyComboAllocations(currentData, context.productMap, isTaxExempt, isBillOfSupply);

      const { expectedSubtotal, expectedTaxableAmount, expectedTaxAmount, expectedGrandTotal } =
        computeExpectedSaleTotals(currentData, context.productMap, isTaxExempt);

      const totalAmountPaid = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
      const creditLimitNum =
        context.customer.creditLimit !== null ? Number(context.customer.creditLimit) : null;
      if (creditLimitNum !== null && creditLimitNum > 0) {
        const newBalance = Number(context.customer.outstandingBalance) + expectedGrandTotal - totalAmountPaid;
        if (newBalance > creditLimitNum) {
          throw new BadRequestError(
            `Credit Limit Exceeded. Customer has a credit limit of ₹${creditLimitNum}. This update results in a balance of ₹${newBalance}.`
          );
        }
      }

      const sale = await tx.sale.update({
        where: { id: existingSale.id },
        data: {
          customerId,
          invoiceType: finalInvoiceType,
          subtotal: expectedSubtotal,
          discount: discount || 0,
          taxableAmount: expectedTaxableAmount,
          taxRate: isTaxExempt ? 0 : currentData.taxRate || 0,
          taxAmount: isTaxExempt ? 0 : expectedTaxAmount,
          cgstAmount: isTaxExempt ? 0 : currentData.cgstAmount,
          sgstAmount: isTaxExempt ? 0 : currentData.sgstAmount,
          igstAmount: isTaxExempt ? 0 : currentData.igstAmount || 0,
          roundOff: currentData.roundOff || 0,
          grandTotal: expectedGrandTotal,
          status: totalAmountPaid >= expectedGrandTotal ? 'PAID' : 'PENDING',
          documentType: finalDocType,
          placeOfSupply,
          placeOfSupplyCode,
          eInvoiceAckNo,
          eWayBillNo,
          customerSignatureUrl,
          comboGroups: {
            create:
              currentData.comboGroups?.map((c) => ({
                id: c.internalId,
                name: c.name,
                totalPrice: c.totalPrice,
                isGstInclusive: c.isGstInclusive,
              })) || [],
          },
        },
      });

      if (services.length > 0) {
        await tx.saleService.createMany({
          data: services.map((s) => ({
            saleId: sale.id,
            name: s.name,
            amount: Number(s.amount),
            gstRate: isTaxExempt ? 0 : Number(s.gstRate || 0),
            cgstAmount: isTaxExempt ? 0 : Number(s.cgstAmount || 0),
            sgstAmount: isTaxExempt ? 0 : Number(s.sgstAmount || 0),
            taxableAmount: Number(s.taxableAmount || 0),
            isGstInclusive: Boolean(s.isGstInclusive),
          })),
        });
      }

      await persistSaleItemsAndStock(tx, {
        saleId: sale.id,
        invoiceNumber: sale.invoiceNumber,
        items: currentData.items,
        isTaxExempt,
        allowQuickInward,
        context,
        actionLabel: 'Update Sale',
      });

      await applySalePaymentsAndLedger(
        tx,
        sale.id,
        sale.invoiceNumber,
        customerId,
        expectedGrandTotal,
        payments
      );

      return sale;
    });

    await cacheService.delPattern('default-tenant', 'dashboard*');
    logger.info('Sale updated successfully', { saleId });
    return updatedSale;
  }

  static async deleteSale(saleId: string): Promise<void> {
    await withTransaction(async (tx) => {
      const sale = await tx.sale.findFirst({
        where: { id: saleId, deletedAt: null },
        include: { saleItems: { include: { product: true } } },
      });
      if (!sale) {
        throw new NotFoundError('Sale not found');
      }

      await revertSaleState(tx, sale, 'softDelete');

      await tx.sale.update({
        where: { id: sale.id },
        data: { deletedAt: new Date(), status: 'CANCELLED' },
      });
    });

    await cacheService.delPattern('default-tenant', 'dashboard*');
    logger.info('Sale deleted successfully', { saleId });
  }

  static async listSales(query: Record<string, any>, isStaff: boolean) {
    const { page, limit, skip } = parsePagination(query, { defaultLimit: 10, maxLimit: 100 });
    const search = typeof query.q === 'string' && query.q.trim() ? query.q.trim() : undefined;
    const status = typeof query.status === 'string' && query.status.trim() ? query.status.trim() : undefined;

    const where: Record<string, any> = { deletedAt: null };
    if (status) {
      where.status = status;
    }
    if (search) {
      where.OR = [
        { invoiceNumber: { contains: search, mode: 'insensitive' } },
        {
          customer: {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { phone: { contains: search, mode: 'insensitive' } },
            ],
          },
        },
      ];
    }

    const [total, sales] = await Promise.all([
      prisma.sale.count({ where }),
      prisma.sale.findMany({
        where,
        include: {
          customer: { select: { id: true, name: true, phone: true, gstNumber: true, stateCode: true } },
          ...(!isStaff
            ? {
                productUnits: { select: { purchasePrice: true } },
                saleItems: {
                  include: {
                    product: { select: { trackSerials: true, purchasePrice: true } },
                  },
                },
              }
            : {}),
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
    ]);

    const mappedSales = sales.map((s: any) => {
      const { customer, productUnits: _pu, saleItems: _si, ...rest } = s;
      const profit = isStaff ? 0 : calculateSaleProfit(s);
      return mapEntityId({
        ...rest,
        profit,
        customerId: customer ? mapEntityId(customer) : null,
      });
    });

    return {
      data: mappedSales,
      pagination: buildPaginationMeta(total, page, limit),
    };
  }

  static async getSaleById(saleId: string, isStaff: boolean) {
    const sale = await prisma.sale.findFirst({
      where: { id: saleId, deletedAt: null },
      include: {
        customer: true,
        saleItems: {
          include: {
            product: true,
            productUnits: { select: { serialNumber: true } },
          },
        },
        saleServices: true,
        salePayments: true,
        comboGroups: true,
        ...(!isStaff ? { productUnits: { select: { purchasePrice: true } } } : {}),
      },
    });

    if (!sale) {
      throw new NotFoundError('Sale not found');
    }

    const { customer, saleItems, saleServices, salePayments, comboGroups, productUnits, ...saleRest } = sale as any;
    const items = saleItems.map((item: any) => ({
      ...mapEntityId(item),
      productId: item.product ? mapEntityId(item.product) : null,
      product: item.product ? mapEntityId(item.product) : null,
      serialNumbers: (item.productUnits || []).map((u: any) => u.serialNumber),
    }));

    const mappedCombos = (comboGroups || []).map((cg: any) => ({
      ...mapEntityId(cg),
      internalId: cg.id,
      totalPrice: Number(cg.totalPrice || 0),
    }));

    const profit = isStaff
      ? 0
      : calculateSaleProfit({
          ...sale,
          productUnits: productUnits || [],
          saleItems,
        });

    const payload = mapEntityId({
      ...saleRest,
      profit,
      customerId: customer ? mapEntityId(customer) : null,
      items,
      services: saleServices,
      comboGroups: mappedCombos,
      payments: salePayments.map(mapEntityId),
    });

    return shieldSaleForStaff(payload, isStaff);
  }

  static async getSaleForDocument(saleId: string, tenantId?: string) {
    const sale = await prisma.sale.findFirst({
      where: { id: saleId, deletedAt: null },
      include: {
        customer: true,
        saleItems: {
          include: {
            product: true,
            productUnits: { select: { serialNumber: true } },
          },
        },
        saleServices: true,
        salePayments: true,
        comboGroups: true,
      },
    });

    if (!sale) {
      throw new NotFoundError('Sale not found');
    }

    const resolvedTenantId = (sale as any).tenantId || tenantId || 'default-tenant';
    const companyInfo = await prisma.businessProfile.findUnique({
      where: { tenantId: resolvedTenantId },
    });

    const items = sale.saleItems.map((item: any) => ({
      ...mapEntityId(item),
      productId: item.product ? mapEntityId(item.product) : null,
      product: item.product ? mapEntityId(item.product) : null,
      serialNumbers: (item.productUnits || []).map((u: any) => u.serialNumber),
    }));

    const saleWithPayments = {
      ...mapEntityId(sale),
      services: sale.saleServices.map(mapEntityId),
      comboGroups: (sale.comboGroups || []).map((cg: any) => ({
        ...mapEntityId(cg),
        internalId: cg.id,
        totalPrice: Number(cg.totalPrice || 0),
      })),
      payments: sale.salePayments.map(mapEntityId),
    };

    return {
      sale: saleWithPayments,
      items,
      customer: sale.customer ? mapEntityId(sale.customer) : null,
      companyInfo,
    };
  }
}
