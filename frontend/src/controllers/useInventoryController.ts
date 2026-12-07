import { useCallback, useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { extractApiError } from '../core/api/client';
import { getEntityId } from '../core/utils/formatters';
import {
  CategoryModel,
  InventoryModel,
  PurchaseModel,
  SupplierModel,
} from '../models';
import type { Category, InventoryRecord, ProductUnit, Purchase, Supplier } from '../models/types';

export function useInventoryController() {
  const { canViewProfit } = useAuth();
  const [inventory, setInventory] = useState<InventoryRecord[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [recentPurchases, setRecentPurchases] = useState<Purchase[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  const [isOpenStockIn, setIsOpenStockIn] = useState(false);
  const [isOpenStockOut, setIsOpenStockOut] = useState(false);
  const [isOpenSerials, setIsOpenSerials] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<InventoryRecord | null>(null);
  const [selectedProductSerials, setSelectedProductSerials] = useState<any[]>([]);
  const [isOpenEditSerial, setIsOpenEditSerial] = useState(false);
  const [editSerialForm, setEditSerialForm] = useState<{
    id: string;
    serialNumber: string;
    purchasePrice: string;
    status: string;
  } | null>(null);

  const [stockInForm, setStockInForm] = useState({
    purchaseInvoiceNumber: '',
    supplierName: '',
    purchasePrice: '',
    isFOC: false,
    quantity: '',
    serialNumbers: '',
  });

  const [stockOutForm, setStockOutForm] = useState({
    serialNumbers: '',
    quantity: '',
  });

  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [stockStatusFilter, setStockStatusFilter] = useState('ALL');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('');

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

  const fetchInventory = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await InventoryModel.list({
        page,
        limit,
        q: debouncedSearch || undefined,
        status: stockStatusFilter !== 'ALL' ? stockStatusFilter : undefined,
        categoryId: selectedCategoryFilter || undefined,
      });
      setInventory(response.data || []);
      setTotalPages(response.pagination?.pages || 1);
      setTotalRecords(response.pagination?.total || response.data?.length || 0);
    } catch (error) {
      toast.error(extractApiError(error, 'Error fetching inventory'));
    } finally {
      setIsLoading(false);
    }
  }, [page, limit, debouncedSearch, stockStatusFilter, selectedCategoryFilter]);

  useEffect(() => {
    fetchInventory();
  }, [fetchInventory]);

  const stockInMetaLoadedRef = useRef(false);

  useEffect(() => {
    CategoryModel.list().then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    if (!isOpenStockIn || stockInMetaLoadedRef.current) return;
    stockInMetaLoadedRef.current = true;
    SupplierModel.list(true).then(setSuppliers).catch(() => {});
    if (canViewProfit) {
      PurchaseModel.list({ limit: 50 })
        .then((res) => setRecentPurchases(res.data || []))
        .catch(() => {});
    }
  }, [isOpenStockIn, canViewProfit]);

  const openSerials = async (inv: InventoryRecord) => {
    if (!inv) return;
    setSelectedProduct(inv);
    const pid = getEntityId(inv.productId) || getEntityId(inv);
    if (!pid) return;
    try {
      const res = await InventoryModel.getSerials(pid);
      setSelectedProductSerials(res);
      setIsOpenSerials(true);
    } catch (error) {
      toast.error(extractApiError(error, 'Error fetching serials'));
    }
  };

  const handleStockIn = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;
    try {
      const trackSerials = selectedProduct.productId?.trackSerials;
      const serials = trackSerials
        ? stockInForm.serialNumbers
            .split(/[,\n]/)
            .map((s) => s.trim())
            .filter(Boolean)
        : [];

      await InventoryModel.stockIn({
        productId: getEntityId(selectedProduct.productId),
        purchaseInvoiceNumber: stockInForm.purchaseInvoiceNumber,
        supplierName: stockInForm.supplierName,
        serialNumbers: serials,
        quantity: trackSerials ? undefined : Number(stockInForm.quantity),
        purchasePrice: canViewProfit
          ? stockInForm.isFOC
            ? 0
            : Number(stockInForm.purchasePrice) || undefined
          : undefined,
      });
      toast.success('Stock inward completed');
      setIsOpenStockIn(false);
      setStockInForm({
        purchaseInvoiceNumber: '',
        supplierName: '',
        serialNumbers: '',
        quantity: '',
        purchasePrice: '',
        isFOC: false,
      });
      await fetchInventory();
    } catch (error) {
      toast.error(extractApiError(error, 'Error adding stock'));
    }
  };

  const handleStockOut = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;
    try {
      const trackSerials = selectedProduct.productId?.trackSerials;
      const serials = trackSerials
        ? stockOutForm.serialNumbers
            .split(/[,\n]/)
            .map((s) => s.trim())
            .filter(Boolean)
        : [];

      await InventoryModel.stockOut({
        productId: getEntityId(selectedProduct.productId),
        serialNumbers: serials,
        quantity: trackSerials ? undefined : Number(stockOutForm.quantity),
      });
      toast.success('Stock outward completed');
      setIsOpenStockOut(false);
      setStockOutForm({ serialNumbers: '', quantity: '' });
      await fetchInventory();
    } catch (error) {
      toast.error(extractApiError(error, 'Error removing stock'));
    }
  };

  const handleEditSerial = (s: ProductUnit) => {
    setEditSerialForm({
      id: getEntityId(s),
      serialNumber: s.serialNumber || '',
      purchasePrice:
        canViewProfit && s.purchasePrice !== undefined && s.purchasePrice !== null
          ? String(s.purchasePrice)
          : '',
      status: s.status || 'IN_STOCK',
    });
    setIsOpenEditSerial(true);
  };

  const handleUpdateSerial = async (e: FormEvent) => {
    e.preventDefault();
    if (!editSerialForm?.serialNumber?.trim()) {
      toast.error('Serial number is required');
      return;
    }
    try {
      const payload: { serialNumber?: string; purchasePrice?: number | null; status?: string } = {
        serialNumber: editSerialForm.serialNumber.trim(),
        status: editSerialForm.status,
      };
      if (canViewProfit) {
        payload.purchasePrice =
          editSerialForm.purchasePrice !== '' ? Number(editSerialForm.purchasePrice) : null;
      }
      await InventoryModel.updateSerial(editSerialForm.id, payload);
      toast.success('Serial updated successfully');
      setIsOpenEditSerial(false);
      if (selectedProduct) await openSerials(selectedProduct);
      await fetchInventory();
    } catch (error) {
      toast.error(extractApiError(error, 'Error updating serial'));
    }
  };

  const handleDeleteSerial = async (id: string, status: string) => {
    if (status === 'SOLD') {
      toast.error('Cannot delete a sold serial number.');
      return;
    }
    if (
      !confirm('Are you sure you want to delete this serial number? This action cannot be undone.')
    ) {
      return;
    }
    try {
      await InventoryModel.deleteSerial(id);
      toast.success('Serial number deleted successfully');
      if (selectedProduct) await openSerials(selectedProduct);
      await fetchInventory();
    } catch (error) {
      toast.error(extractApiError(error, 'Error deleting serial'));
    }
  };

  const appendScanToStockIn = (decodedText: string) => {
    setStockInForm((prev) => {
      const current = prev.serialNumbers
        .split(/[,\n]/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (current.includes(decodedText)) return prev;
      return {
        ...prev,
        serialNumbers: current.length > 0 ? `${prev.serialNumbers},\n${decodedText}` : decodedText,
      };
    });
  };

  const appendScanToStockOut = (decodedText: string) => {
    setStockOutForm((prev) => {
      const current = prev.serialNumbers
        .split(/[,\n]/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (current.includes(decodedText)) return prev;
      return {
        ...prev,
        serialNumbers: current.length > 0 ? `${prev.serialNumbers},\n${decodedText}` : decodedText,
      };
    });
  };

  return {
    canViewProfit,
    inventory,
    suppliers,
    recentPurchases,
    categories,
    isOpenStockIn,
    setIsOpenStockIn,
    isOpenStockOut,
    setIsOpenStockOut,
    isOpenSerials,
    setIsOpenSerials,
    selectedProduct,
    setSelectedProduct,
    selectedProductSerials,
    isOpenEditSerial,
    setIsOpenEditSerial,
    editSerialForm,
    setEditSerialForm,
    stockInForm,
    setStockInForm,
    stockOutForm,
    setStockOutForm,
    searchTerm,
    setSearchTerm,
    stockStatusFilter,
    setStockStatusFilter: (val: string) => {
      setStockStatusFilter(val);
      setPage(1);
    },
    selectedCategoryFilter,
    setSelectedCategoryFilter: (val: string) => {
      setSelectedCategoryFilter(val);
      setPage(1);
    },
    page,
    setPage,
    limit,
    setLimit,
    totalPages,
    totalRecords,
    isLoading,
    openSerials,
    handleStockIn,
    handleStockOut,
    handleEditSerial,
    handleUpdateSerial,
    handleDeleteSerial,
    appendScanToStockIn,
    appendScanToStockOut,
  };
}

export type InventoryController = ReturnType<typeof useInventoryController>;
