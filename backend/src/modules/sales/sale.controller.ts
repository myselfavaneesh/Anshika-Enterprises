import { Response } from 'express';
import { asyncHandler } from '../../core/http/asyncHandler';
import { AuthRequest } from '../../core/security/auth.middleware';
import { isStaffRole } from '../../core/security/staffShield';
import { mapEntityId } from '../../shared/utils/mapper';
import { generateInvoicePDF } from '../documents/pdf/pdfGenerator';
import { CreateSaleSchema } from './sale.validator';
import { SaleService } from './sale.service';

export const createSale = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const validatedData = CreateSaleSchema.parse(req.body);
  const sale = await SaleService.createSale(validatedData);
  res.status(201).json(mapEntityId(sale));
});

export const updateSale = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const validatedData = CreateSaleSchema.parse(req.body);
  const sale = await SaleService.updateSale(req.params.id as string, validatedData);
  res.json(mapEntityId(sale));
});

export const getSales = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const result = await SaleService.listSales(req.query, isStaffRole(req.user));
  res.json(result);
});

export const getSaleById = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const sale = await SaleService.getSaleById(req.params.id as string, isStaffRole(req.user));
  res.json(sale);
});

export const deleteSale = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  await SaleService.deleteSale(req.params.id as string);
  res.json({ message: 'Sale deleted successfully' });
});

export const downloadInvoice = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const doc = await SaleService.getSaleForDocument(req.params.id as string, req.user?.tenantId);
  const pdfBuffer = await generateInvoicePDF(doc.sale, doc.items, doc.customer, doc.companyInfo);

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="invoice-${doc.sale.invoiceNumber}.pdf"`);
  res.send(pdfBuffer);
});
