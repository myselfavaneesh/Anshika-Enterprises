import prisma, { withTransaction } from '../../core/database/prisma';
import { BadRequestError, NotFoundError } from '../../core/database/errors';
import { buildPaginationMeta, parsePagination } from '../../core/database/pagination';
import { stripPurchasePrice } from '../../core/security/staffShield';
import { mapEntityId } from '../../shared/utils/mapper';
import { buildFinancialYearPrefix, getNextSequenceNumber } from '../../shared/utils/sequence';
import { allocateComboItems } from '../../shared/services/gst.service';
import { CreateSaleSchema } from '../sales/sale.validator';
import { SaleService } from '../sales/sale.service';
import { CreateQuotationInput } from './quotation.validator';

async function allocateQuotationCombos(
  tx: any,
  items: CreateQuotationInput['items'],
  comboGroups: CreateQuotationInput['comboGroups'],
  invoiceType: string
): Promise<void> {
  if (!comboGroups || comboGroups.length === 0) return;

  const uniqueProductIds = Array.from(new Set(items.map((i) => i.productId)));
  const products = await tx.product.findMany({
    where: { id: { in: uniqueProductIds } },
    select: { id: true, sellingPrice: true, wattage: true, gstRate: true },
  });
  const productMap = new Map<string, any>(products.map((p: any) => [p.id, p]));
  const isNonGst = invoiceType === 'NON_GST' || invoiceType === 'COMPOSITION';

  for (const combo of comboGroups) {
    const comboItems = items.filter((i) => i.comboGroupId === combo.internalId);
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
          gstRate: isNonGst ? 0 : product ? Number(product.gstRate) : 0,
        };
      }),
      null,
      isNonGst,
      invoiceType === 'COMPOSITION'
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
    });
  }
}

export class QuotationService {
  static async createQuotation(parsedData: CreateQuotationInput) {
    const data: CreateQuotationInput = JSON.parse(JSON.stringify(parsedData));

    const quotation = await withTransaction(async (tx) => {
      await allocateQuotationCombos(tx, data.items, data.comboGroups, data.invoiceType);

      const prefix = buildFinancialYearPrefix('QT');
      const nextCount = await getNextSequenceNumber(tx, prefix, 'quotation');
      const quotationNumber = `${prefix}${nextCount.toString().padStart(4, '0')}`;

      return tx.quotation.create({
        data: {
          quotationNumber,
          invoiceType: data.invoiceType || 'GST',
          customerId: data.customerId,
          subtotal: Number(data.subtotal),
          discount: Number(data.discount),
          taxableAmount: Number(data.taxableAmount),
          taxRate: Number(data.taxRate),
          taxAmount: Number(data.taxAmount),
          cgstAmount: Number(data.cgstAmount),
          sgstAmount: Number(data.sgstAmount),
          grandTotal: Number(data.grandTotal),
          validUntil: data.validUntil ? new Date(data.validUntil) : null,
          status: data.status || 'DRAFT',
          quotationItems: {
            create: data.items.map((item) => ({
              productId: item.productId,
              quantity: Number(item.quantity),
              unitPrice: Number(item.unitPrice),
              totalPrice: Number(item.totalPrice),
              taxableUnitPrice: Number(item.taxableUnitPrice),
              taxableTotalPrice: Number(item.taxableTotalPrice),
              gstRate: Number(item.gstRate || 0),
              cgstAmount: Number(item.cgstAmount || 0),
              sgstAmount: Number(item.sgstAmount || 0),
              wattage: Number(item.wattage || 0),
              comboGroupId: item.comboGroupId || null,
            })),
          },
          quotationServices: {
            create: data.services.map((service) => ({
              name: service.name,
              amount: Number(service.amount),
              gstRate: Number(service.gstRate || 0),
              cgstAmount: Number(service.cgstAmount || 0),
              sgstAmount: Number(service.sgstAmount || 0),
              taxableAmount: Number(service.taxableAmount || 0),
              isGstInclusive: Boolean(service.isGstInclusive),
            })),
          },
          comboGroups: {
            create:
              data.comboGroups?.map((c) => ({
                id: c.internalId,
                name: c.name,
                totalPrice: c.totalPrice,
                isGstInclusive: c.isGstInclusive,
              })) || [],
          },
        },
        include: {
          quotationItems: true,
          quotationServices: true,
        },
      });
    });

    return mapEntityId(quotation);
  }

  static async listQuotations(query: Record<string, any>) {
    const { page, limit, skip } = parsePagination(query, { defaultLimit: 10, maxLimit: 100 });
    const search = typeof query.q === 'string' && query.q.trim() ? query.q.trim() : undefined;
    const status = typeof query.status === 'string' && query.status.trim() ? query.status.trim() : undefined;
    const expiringSoon = query.expiringSoon === 'true';

    const where: Record<string, any> = { deletedAt: null };
    if (status) {
      where.status = status;
    }

    if (expiringSoon) {
      const now = new Date();
      const threeDaysFromNow = new Date();
      threeDaysFromNow.setDate(now.getDate() + 3);
      where.status = { in: ['DRAFT', 'SENT'] };
      where.validUntil = { gte: now, lte: threeDaysFromNow };
    }

    if (search) {
      where.OR = [
        { quotationNumber: { contains: search, mode: 'insensitive' } },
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

    const [total, quotations] = await Promise.all([
      prisma.quotation.count({ where }),
      prisma.quotation.findMany({
        where,
        include: { customer: { select: { id: true, name: true, phone: true, gstNumber: true, stateCode: true } } },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
    ]);

    const data = quotations.map((q: any) => {
      const { customer, ...rest } = q;
      return mapEntityId({ ...rest, customerId: customer });
    });

    return {
      data,
      pagination: buildPaginationMeta(total, page, limit),
    };
  }

  static async getQuotationById(id: string, isStaff = false) {
    const quotation = await prisma.quotation.findFirst({
      where: { id, deletedAt: null },
      include: {
        customer: true,
        quotationItems: {
          include: { product: true },
        },
        quotationServices: true,
        comboGroups: true,
      },
    });

    if (!quotation) {
      throw new NotFoundError('Quotation not found');
    }

    const { customer, quotationItems, quotationServices, comboGroups, ...restQuotation } = quotation as any;
    const mappedItems = quotationItems.map((item: any) => {
      const { product, ...restItem } = item;
      const mappedProduct = product ? mapEntityId(product) : null;
      return mapEntityId({
        ...restItem,
        productId: isStaff && mappedProduct ? stripPurchasePrice(mappedProduct) : mappedProduct,
      });
    });

    return mapEntityId({
      ...restQuotation,
      customerId: customer,
      items: mappedItems,
      services: quotationServices,
      comboGroups: (comboGroups || []).map((cg: any) => ({
        ...mapEntityId(cg),
        internalId: cg.id,
        totalPrice: Number(cg.totalPrice || 0),
      })),
    });
  }

  static async updateQuotation(id: string, parsedData: CreateQuotationInput) {
    const data: CreateQuotationInput = JSON.parse(JSON.stringify(parsedData));

    const updatedQuotation = await withTransaction(async (tx) => {
      const existing = await tx.quotation.findFirst({ where: { id, deletedAt: null } });
      if (!existing) {
        throw new NotFoundError('Quotation not found');
      }

      await allocateQuotationCombos(tx, data.items, data.comboGroups, data.invoiceType);

      await tx.quotationItem.deleteMany({ where: { quotationId: id } });
      await tx.quotationService.deleteMany({ where: { quotationId: id } });
      await tx.quotationComboGroup.deleteMany({ where: { quotationId: id } });

      return tx.quotation.update({
        where: { id },
        data: {
          customerId: data.customerId,
          invoiceType: data.invoiceType || 'GST',
          subtotal: Number(data.subtotal),
          discount: Number(data.discount),
          taxableAmount: Number(data.taxableAmount),
          taxRate: Number(data.taxRate),
          taxAmount: Number(data.taxAmount),
          cgstAmount: Number(data.cgstAmount),
          sgstAmount: Number(data.sgstAmount),
          grandTotal: Number(data.grandTotal),
          validUntil: data.validUntil ? new Date(data.validUntil) : null,
          status: data.status || 'DRAFT',
          quotationItems: {
            create: data.items.map((item) => ({
              productId: item.productId,
              quantity: Number(item.quantity),
              unitPrice: Number(item.unitPrice),
              totalPrice: Number(item.totalPrice),
              taxableUnitPrice: Number(item.taxableUnitPrice),
              taxableTotalPrice: Number(item.taxableTotalPrice),
              gstRate: Number(item.gstRate || 0),
              cgstAmount: Number(item.cgstAmount || 0),
              sgstAmount: Number(item.sgstAmount || 0),
              wattage: Number(item.wattage || 0),
              comboGroupId: item.comboGroupId || null,
            })),
          },
          quotationServices: {
            create: data.services.map((service) => ({
              name: service.name,
              amount: Number(service.amount),
              gstRate: Number(service.gstRate || 0),
              cgstAmount: Number(service.cgstAmount || 0),
              sgstAmount: Number(service.sgstAmount || 0),
              taxableAmount: Number(service.taxableAmount || 0),
              isGstInclusive: Boolean(service.isGstInclusive),
            })),
          },
          comboGroups: {
            create:
              data.comboGroups?.map((c) => ({
                id: c.internalId,
                name: c.name,
                totalPrice: c.totalPrice,
                isGstInclusive: c.isGstInclusive,
              })) || [],
          },
        },
        include: {
          quotationItems: true,
          quotationServices: true,
        },
      });
    });

    return mapEntityId(updatedQuotation);
  }

  static async deleteQuotation(id: string) {
    const quotation = await prisma.quotation.findFirst({ where: { id, deletedAt: null } });
    if (!quotation) {
      throw new NotFoundError('Quotation not found');
    }
    await prisma.quotation.update({
      where: { id },
      data: { deletedAt: new Date(), status: 'REJECTED' },
    });
  }

  static async convertQuotation(id: string, body: unknown) {
    const quotation = await prisma.quotation.findFirst({ where: { id, deletedAt: null } });
    if (!quotation) {
      throw new NotFoundError('Quotation not found');
    }
    if (quotation.status === 'ACCEPTED') {
      throw new BadRequestError('Quotation is already accepted and converted');
    }
    if (!body || typeof body !== 'object' || !(body as any).customerId) {
      throw new BadRequestError(
        'Invalid payload. Please initiate the conversion from the frontend again (refresh the page).'
      );
    }

    const validatedSale = CreateSaleSchema.parse(body);

    // Atomic guard marks ACCEPTED only if still not ACCEPTED; if sale creation fails, rollback status
    const claimed = await prisma.quotation.updateMany({
      where: { id: quotation.id, status: { not: 'ACCEPTED' }, deletedAt: null },
      data: { status: 'ACCEPTED' },
    });
    if (claimed.count === 0) {
      throw new BadRequestError('Quotation is already accepted and converted');
    }

    try {
      const newSale = await SaleService.createSale(validatedSale);
      return mapEntityId(newSale);
    } catch (err) {
      await prisma.quotation.update({
        where: { id: quotation.id },
        data: { status: quotation.status },
      });
      throw err;
    }
  }

  static async updateQuotationStatus(id: string, status: 'DRAFT' | 'SENT' | 'ACCEPTED' | 'REJECTED') {
    const quotation = await prisma.quotation.findFirst({ where: { id, deletedAt: null } });
    if (!quotation) {
      throw new NotFoundError('Quotation not found');
    }
    const updated = await prisma.quotation.update({
      where: { id },
      data: { status },
    });
    return mapEntityId(updated);
  }

  static async getQuotationForDocument(id: string, tenantId?: string) {
    const quotation = await prisma.quotation.findFirst({
      where: { id, deletedAt: null },
      include: {
        customer: true,
        quotationItems: {
          include: { product: true },
        },
        quotationServices: true,
        comboGroups: true,
      },
    });

    if (!quotation) {
      throw new NotFoundError('Quotation not found');
    }

    const resolvedTenantId = (quotation as any).tenantId || tenantId || 'default-tenant';
    const companyInfo = await prisma.businessProfile.findUnique({
      where: { tenantId: resolvedTenantId },
    });

    const items = quotation.quotationItems.map((item: any) => ({
      ...mapEntityId(item),
      productId: item.product ? mapEntityId(item.product) : null,
      serialNumbers: [],
    }));

    return {
      quotation: {
        ...mapEntityId(quotation),
        services: quotation.quotationServices.map(mapEntityId),
        comboGroups: ((quotation as any).comboGroups || []).map((cg: any) => ({
          ...mapEntityId(cg),
          internalId: cg.id,
          totalPrice: Number(cg.totalPrice || 0),
        })),
      },
      items,
      customer: quotation.customer ? mapEntityId(quotation.customer) : null,
      companyInfo,
    };
  }
}
