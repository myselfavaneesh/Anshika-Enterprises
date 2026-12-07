import { renderHtmlToPdfBuffer } from './pdfBrowser';
import { formatPaymentMode, getTemplateHTML } from './invoiceTemplate';

export { formatPaymentMode, getTemplateHTML };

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
