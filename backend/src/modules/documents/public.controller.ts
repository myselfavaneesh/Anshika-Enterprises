import { Request, Response } from 'express';
import { asyncHandler } from '../../core/http/asyncHandler';
import { PublicDocumentService } from './public.service';

export const getPublicSale = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const payload = await PublicDocumentService.getPublicSale(req.params.id as string);
  res.json(payload);
});

export const getPublicSalePDF = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { invoiceNumber, buffer } = await PublicDocumentService.getPublicSalePDF(req.params.id as string);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="invoice-${invoiceNumber}.pdf"`);
  res.send(buffer);
});

export const getPublicQuotation = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const payload = await PublicDocumentService.getPublicQuotation(req.params.id as string);
  res.json(payload);
});

export const getPublicQuotationPDF = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { quotationNumber, buffer } = await PublicDocumentService.getPublicQuotationPDF(req.params.id as string);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `inline; filename="quotation-${quotationNumber.replace(/\//g, '-')}.pdf"`
  );
  res.send(buffer);
});
