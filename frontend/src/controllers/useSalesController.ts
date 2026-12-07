import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { SaleModel } from '../models';
import { extractApiError } from '../core/api/client';
import type { Sale } from '../models/types';

export function useSalesController() {
  const navigate = useNavigate();
  const [sales, setSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const [selectedSaleForWhatsApp, setSelectedSaleForWhatsApp] = useState<Sale | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const fetchSales = useCallback(async () => {
    setLoading(true);
    try {
      const res = await SaleModel.list({
        page,
        limit,
        q: debouncedSearch || undefined,
      });
      setSales(res.data || []);
      setTotalPages(res.pagination?.pages || 1);
      setTotalRecords(res.pagination?.total || res.data?.length || 0);
    } catch (error) {
      toast.error(extractApiError(error, 'Failed to load sales invoices'));
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch]);

  useEffect(() => {
    fetchSales();
  }, [fetchSales]);

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this sale? Stock and serials will be reversed.')) {
      return;
    }
    try {
      await SaleModel.remove(id);
      toast.success('Invoice deleted & stock reversed');
      await fetchSales();
    } catch (error) {
      toast.error(extractApiError(error, 'Failed to delete invoice'));
    }
  };

  return {
    sales,
    loading,
    searchTerm,
    setSearchTerm,
    page,
    setPage,
    limit,
    setLimit,
    totalPages,
    totalRecords,
    selectedSaleForWhatsApp,
    setSelectedSaleForWhatsApp,
    handleDelete,
    handleSendWhatsapp: (sale: Sale) => setSelectedSaleForWhatsApp(sale),
    handleNewSale: () => navigate('/sales/new'),
    handlePrintSale: (id: string) => window.open(`/sales/${id}/print`, '_blank'),
    handleEditSale: (id: string) => navigate(`/sales/${id}/edit`),
  };
}
