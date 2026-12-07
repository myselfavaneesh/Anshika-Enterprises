import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { PurchaseModel } from '../models';
import { extractApiError } from '../core/api/client';
import type { Purchase } from '../models/types';

export function usePurchasesController() {
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const fetchPurchases = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await PurchaseModel.list({
        page,
        limit,
        q: debouncedSearch || undefined,
      });
      setPurchases(response.data || []);
      setTotalPages(response.pagination?.pages || 1);
      setTotalRecords(response.pagination?.total || response.data?.length || 0);
    } catch (error) {
      toast.error(extractApiError(error, 'Error fetching purchases'));
    } finally {
      setIsLoading(false);
    }
  }, [page, limit, debouncedSearch]);

  useEffect(() => {
    fetchPurchases();
  }, [fetchPurchases]);

  const handleDelete = async (purchaseId: string) => {
    if (
      !confirm(
        'Are you sure you want to delete this purchase? This will remove inventory and reverse supplier balances.'
      )
    ) {
      return;
    }
    try {
      await PurchaseModel.remove(purchaseId);
      toast.success('Purchase deleted & stock reversed');
      await fetchPurchases();
    } catch (error) {
      toast.error(extractApiError(error, 'Failed to delete purchase'));
    }
  };

  return {
    purchases,
    searchTerm,
    setSearchTerm,
    page,
    setPage,
    limit,
    setLimit,
    totalPages,
    totalRecords,
    isLoading,
    handleDelete,
  };
}
