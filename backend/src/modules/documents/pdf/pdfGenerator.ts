import { renderHtmlToPdfBuffer } from './pdfBrowser';
import { formatPaymentMode, getTemplateHTML } from './invoiceTemplate';
import { getStatementTemplateHTML, type StatementPdfInput } from './statementTemplate';

export { formatPaymentMode, getTemplateHTML, getStatementTemplateHTML };

export const generateInvoicePDF = async (
  sale: any,
  items: any[],
  customer: any,
  companyInfo?: any
): Promise<Buffer> => {
  const html = getTemplateHTML('TAX INVOICE', sale, items, customer, companyInfo);
  return renderHtmlToPdfBuffer(html);
};

export const generateQuotationPDF = async (
  quotation: any,
  items: any[],
  customer: any,
  companyInfo?: any
): Promise<Buffer> => {
  const html = getTemplateHTML('QUOTATION', quotation, items, customer, companyInfo);
  return renderHtmlToPdfBuffer(html);
};

export const generateStatementPDF = async (input: StatementPdfInput): Promise<Buffer> => {
  const html = getStatementTemplateHTML(input);
  return renderHtmlToPdfBuffer(html);
};
