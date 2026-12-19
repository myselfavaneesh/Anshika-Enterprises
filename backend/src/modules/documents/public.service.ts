import prisma from '../../core/database/prisma';
import { NotFoundError } from '../../core/database/errors';
import { decryptData, maskSensitive } from '../../shared/utils/crypto';
import { mapEntityId } from '../../shared/utils/mapper';
import { generateInvoicePDF, generateQuotationPDF } from './pdf/pdfGenerator';

function mapPublicCompany(profile: any, decryptAccountForPdf: boolean) {
  if (!profile) return null;

  const accountNumber = decryptAccountForPdf
    ? profile.encryptedAccountNumber
      ? decryptData(profile.encryptedAccountNumber)
      : ''
    : profile.accountNumberLast4
    ? `••••••••${profile.accountNumberLast4}`
    : profile.encryptedAccountNumber
    ? maskSensitive(decryptData(profile.encryptedAccountNumber))
    : '';

  if (decryptAccountForPdf) {
    return {
      ...profile,
      primaryPhone: profile.phone,
      gstStateCode: profile.stateCode,
      accountNumber,
      invoiceFooterTerms: profile.termsAndConditions,
      showBankOnInvoice: profile.showBankDetails,
      showSignatureOnInvoice: profile.showSignature,
    };
  }

  return {
    businessName: profile.businessName,
    legalName: profile.legalName,
    businessType: profile.businessType,
    businessCategory: profile.businessCategory,
    ownerName: profile.ownerName,
    primaryPhone: profile.phone,
    alternatePhone: profile.alternatePhone,
    email: profile.email,
    website: profile.website,
    addressLine1: profile.addressLine1,
    addressLine2: profile.addressLine2,
    city: profile.city,
    district: profile.district,
    state: profile.state,
    stateCode: profile.stateCode,
    gstStateCode: profile.stateCode,
    pincode: profile.pincode,
    country: profile.country,
    gstin: profile.gstin,
    pan: profile.pan,
    gstType: profile.gstType,
    bankName: profile.bankName,
    accountNumber,
    ifscCode: profile.ifscCode,
    branch: profile.bankBranch,
    upiId: profile.upiId,
    qrCodeUrl: profile.qrCodeUrl,
    logoUrl: profile.logoUrl,
    signatureUrl: profile.signatureUrl,
    invoiceFooterTerms: profile.termsAndConditions,
    showBankOnInvoice: profile.showBankDetails,
    showSignatureOnInvoice: profile.showSignature,
  };
}

export class PublicDocumentService {
  static async getPublicSale(saleId: string) {
    const sale = await prisma.sale.findFirst({
      where: { id: saleId, deletedAt: null },
      include: {
        customer: true,
        salePayments: true,
        saleItems: {
          include: {
            product: { select: { id: true, name: true, unit: true, hsnCode: true } },
            productUnits: { select: { serialNumber: true } },
          },
        },
      },
    });

    if (!sale) {
      throw new NotFoundError('Invoice not found');
    }

    const tenantId = (sale as any).tenantId || 'default-tenant';
    const profile = await prisma.businessProfile.findUnique({ where: { tenantId } });

    // Zero-leak shielding: explicitly project safe fields only (no purchasePrice or cost/margin)
    const items = sale.saleItems.map((item: any) => ({
      id: item.id,
      productId: item.productId ? { id: item.productId, name: item.product?.name, unit: item.product?.unit } : null,
      product: item.product ? { id: item.product.id, name: item.product.name, unit: item.product.unit } : null,
      name: item.product?.name,
      hsnCode: item.hsnCode || item.product?.hsnCode,
      quantity: item.quantity,
      unit: item.unit || item.product?.unit || 'PC',
      unitPrice: Number(item.unitPrice),
      taxableUnitPrice: Number(item.taxableUnitPrice),
      gstRate: Number(item.gstRate),
      cgstAmount: Number(item.cgstAmount),
      sgstAmount: Number(item.sgstAmount),
      igstAmount: Number(item.igstAmount),
      taxableTotalPrice: Number(item.taxableTotalPrice),
      totalPrice: Number(item.totalPrice),
      wattage: item.wattage,
      serialNumbers: item.productUnits.map((u: any) => u.serialNumber),
    }));

    return {
      sale: {
        ...mapEntityId(sale),
        saleItems: undefined,
        salePayments: undefined,
        customer: undefined,
        payments: sale.salePayments.map(mapEntityId),
      },
      items,
      customer: sale.customer ? mapEntityId(sale.customer) : null,
      company: mapPublicCompany(profile, false),
    };
  }

  static async getPublicSalePDF(saleId: string) {
    const sale = await prisma.sale.findFirst({
      where: { id: saleId, deletedAt: null },
      include: {
        customer: true,
        salePayments: true,
        saleItems: {
          include: {
            product: { select: { id: true, name: true, unit: true, hsnCode: true } },
            productUnits: { select: { serialNumber: true } },
          },
        },
      },
    });

    if (!sale) {
      throw new NotFoundError('Invoice not found');
    }

    const tenantId = (sale as any).tenantId || 'default-tenant';
    const profile = await prisma.businessProfile.findUnique({ where: { tenantId } });

    const items = sale.saleItems.map((item: any) => ({
      ...mapEntityId(item),
      productId: item.product ? mapEntityId(item.product) : null,
      product: item.product ? mapEntityId(item.product) : null,
      serialNumbers: item.productUnits.map((u: any) => u.serialNumber),
    }));

    const saleWithPayments = {
      ...mapEntityId(sale),
      payments: sale.salePayments.map(mapEntityId),
    };

    const buffer = await generateInvoicePDF(
      saleWithPayments,
      items,
      sale.customer ? mapEntityId(sale.customer) : null,
      mapPublicCompany(profile, true)
    );

    return { invoiceNumber: sale.invoiceNumber, buffer };
  }

  static async getPublicQuotation(quotationId: string) {
    const quotation = await prisma.quotation.findFirst({
      where: { id: quotationId, deletedAt: null },
      include: {
        customer: true,
        quotationItems: {
          include: {
            product: { select: { id: true, name: true, unit: true, hsnCode: true } },
          },
        },
      },
    });

    if (!quotation) {
      throw new NotFoundError('Quotation not found');
    }

    const tenantId = (quotation as any).tenantId || 'default-tenant';
    const profile = await prisma.businessProfile.findUnique({ where: { tenantId } });

    const items = quotation.quotationItems.map((item: any) => ({
      id: item.id,
      productId: item.productId ? { id: item.productId, name: item.product?.name, unit: item.product?.unit } : null,
      product: item.product ? { id: item.product.id, name: item.product.name, unit: item.product.unit } : null,
      name: item.product?.name,
      hsnCode: item.product?.hsnCode,
      quantity: item.quantity,
      unit: item.product?.unit || 'PC',
      unitPrice: Number(item.unitPrice),
      taxableUnitPrice: Number(item.taxableUnitPrice),
      gstRate: Number(item.gstRate),
      cgstAmount: Number(item.cgstAmount),
      sgstAmount: Number(item.sgstAmount),
      igstAmount: 0,
      taxableTotalPrice: Number(item.taxableTotalPrice),
      totalPrice: Number(item.totalPrice),
      wattage: item.wattage,
      serialNumbers: [],
    }));

    return {
      quotation: mapEntityId(quotation),
      items,
      customer: quotation.customer ? mapEntityId(quotation.customer) : null,
      company: mapPublicCompany(profile, false),
    };
  }

  static async getPublicQuotationPDF(quotationId: string) {
    const quotation = await prisma.quotation.findFirst({
      where: { id: quotationId, deletedAt: null },
      include: {
        customer: true,
        quotationItems: {
          include: {
            product: { select: { id: true, name: true, unit: true, hsnCode: true } },
          },
        },
      },
    });

    if (!quotation) {
      throw new NotFoundError('Quotation not found');
    }

    const tenantId = (quotation as any).tenantId || 'default-tenant';
    const profile = await prisma.businessProfile.findUnique({ where: { tenantId } });

    const items = quotation.quotationItems.map((item: any) => ({
      ...mapEntityId(item),
      productId: item.product ? mapEntityId(item.product) : null,
      serialNumbers: [],
    }));

    const buffer = await generateQuotationPDF(
      mapEntityId(quotation),
      items,
      quotation.customer ? mapEntityId(quotation.customer) : null,
      mapPublicCompany(profile, true)
    );

    return { quotationNumber: quotation.quotationNumber, buffer };
  }
}
