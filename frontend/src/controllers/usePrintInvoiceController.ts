import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { DocumentModel } from '../models';
import { extractApiError } from '../core/api/client';
import { downloadBlobAsFile } from '../utils/whatsapp';

export function usePrintInvoiceController() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [data, setData] = useState<any>(null);
  const [companyInfo, setCompanyInfo] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [showWhatsAppModal, setShowWhatsAppModal] = useState(false);

  const isQuotation = location.pathname.includes('/quotations/');
  const type: 'QUOTATION' | 'TAX INVOICE' = isQuotation ? 'QUOTATION' : 'TAX INVOICE';
  const shouldAutoPrint = searchParams.get('print') === 'true';

  useEffect(() => {
    let active = true;
    const fetchDocument = async () => {
      if (!id) return;
      setLoading(true);
      try {
        const result = await DocumentModel.fetchPrintableDocument(id, isQuotation);
        if (!active) return;
        setData(result.data);
        setCompanyInfo(result.company);
      } catch (err) {
        if (active) {
          toast.error(extractApiError(err, 'Failed to load document'));
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchDocument();
    return () => {
      active = false;
    };
  }, [id, isQuotation]);

  useEffect(() => {
    if (!loading && data && shouldAutoPrint) {
      const timer = setTimeout(() => {
        window.print();
      }, 350);
      return () => clearTimeout(timer);
    }
  }, [loading, data, shouldAutoPrint]);

  const handleDownloadPdf = async () => {
    if (!id || !data) return;
    setIsDownloadingPdf(true);
    try {
      const pdfBlob = await DocumentModel.downloadPrintablePdf(id, isQuotation);
      const docNum = (isQuotation ? data.quotationNumber : data.invoiceNumber) || id;
      const cleanNum = String(docNum).replace(/[/\\]/g, '-');
      const filename = `${isQuotation ? 'Quotation' : 'Invoice'}-${cleanNum}.pdf`;
      downloadBlobAsFile(pdfBlob, filename);
      toast.success('PDF downloaded successfully!');
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to download PDF. Use Print -> Save as PDF instead.'));
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  return {
    data,
    companyInfo,
    loading,
    isQuotation,
    type,
    isDownloadingPdf,
    showWhatsAppModal,
    setShowWhatsAppModal,
    handleDownloadPdf,
    handlePrint: () => window.print(),
    goBack: () => navigate(-1),
    goHome: () => navigate('/'),
  };
}
