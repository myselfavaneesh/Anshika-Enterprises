import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { QuotationModel } from '../models';
import { extractApiError } from '../core/api/client';
import { getEntityId } from '../core/utils/formatters';
import type { Quotation } from '../models/types';

export function useQuotationsController() {
  const navigate = useNavigate();
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [expiringSoon, setExpiringSoon] = useState(false);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedQuotationForWhatsApp, setSelectedQuotationForWhatsApp] =
    useState<Quotation | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const fetchQuotations = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await QuotationModel.list({
        page,
        limit,
        q: debouncedSearch || undefined,
        status: statusFilter || undefined,
        expiringSoon: expiringSoon || undefined,
      });
      setQuotations(response.data || []);
      setTotalPages(response.pagination?.pages || 1);
    } catch (error) {
      toast.error(extractApiError(error, 'Error fetching quotations'));
    } finally {
      setIsLoading(false);
    }
  }, [page, limit, debouncedSearch, statusFilter, expiringSoon]);

  useEffect(() => {
    fetchQuotations();
  }, [fetchQuotations]);

  const handleUpdateStatus = async (quotationId: string, newStatus: string) => {
    try {
      await QuotationModel.updateStatus(quotationId, newStatus);
      setQuotations((prev) =>
        prev.map((q) => (getEntityId(q) === quotationId ? { ...q, status: newStatus } : q))
      );
      toast.success('Quotation status updated');
    } catch (error) {
      toast.error(extractApiError(error, 'Failed to update status'));
    }
  };

  const handleDelete = async (quotationId: string) => {
    if (!confirm('Are you sure you want to delete this quotation?')) return;
    try {
      await QuotationModel.remove(quotationId);
      toast.success('Quotation deleted');
      await fetchQuotations();
    } catch (error) {
      toast.error(extractApiError(error, 'Failed to delete quotation'));
    }
  };

  return {
    quotations,
    searchTerm,
    setSearchTerm,
    statusFilter,
    setStatusFilter: (val: string) => {
      setStatusFilter(val);
      setPage(1);
    },
    expiringSoon,
    setExpiringSoon: (val: boolean) => {
      setExpiringSoon(val);
      setPage(1);
    },
    page,
    setPage,
    limit,
    setLimit,
    totalPages,
    isLoading,
    selectedQuotationForWhatsApp,
    setSelectedQuotationForWhatsApp,
    handleUpdateStatus,
    handlePrintQuotation: (id: string) => window.open(`/quotations/${id}/print`, '_blank'),
    handleSendWhatsapp: (q: Quotation) => setSelectedQuotationForWhatsApp(q),
    handleDelete,
    handleConvertToInvoice: (id: string) => navigate(`/sales/new?quotationId=${id}`),
  };
}
