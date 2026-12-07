import { Response } from 'express';
import { asyncHandler } from '../../core/http/asyncHandler';
import { AuthRequest } from '../../core/security/auth.middleware';
import { isStaffRole } from '../../core/security/staffShield';
import { generateQuotationPDF } from '../documents/pdf/pdfGenerator';
import { CreateQuotationSchema, QuotationStatusSchema } from './quotation.validator';
import { QuotationService } from './quotation.service';

export const createQuotation = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const parsedData = CreateQuotationSchema.parse(req.body);
  const quotation = await QuotationService.createQuotation(parsedData);

  res.status(201).json(quotation);
});

export const getQuotations = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const result = await QuotationService.listQuotations(req.query);
  res.json(result);
});

export const getQuotationById = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const quotation = await QuotationService.getQuotationById(req.params.id as string, isStaffRole(req.user));
  res.json(quotation);
});

export const deleteQuotation = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  await QuotationService.deleteQuotation(req.params.id as string);
  res.json({ message: 'Quotation deleted successfully' });
});

export const updateQuotation = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const parsedData = CreateQuotationSchema.parse(req.body);
  const updated = await QuotationService.updateQuotation(req.params.id as string, parsedData);
  res.json(updated);
});

export const convertQuotation = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const sale = await QuotationService.convertQuotation(req.params.id as string, req.body);
  res.json(sale);
});

export const downloadQuotationPDF = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const doc = await QuotationService.getQuotationForDocument(req.params.id as string, req.user?.tenantId);
  const pdfBuffer = await generateQuotationPDF(doc.quotation, doc.items, doc.customer, doc.companyInfo);

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `inline; filename="quotation-${doc.quotation.quotationNumber.replace(/\//g, '-')}.pdf"`
  );
  res.send(pdfBuffer);
});

export const updateQuotationStatus = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const { status } = QuotationStatusSchema.parse(req.body);
  const updated = await QuotationService.updateQuotationStatus(req.params.id as string, status);
  res.json(updated);
});
