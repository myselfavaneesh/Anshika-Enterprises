import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { extractApiError } from '../core/api/client';
import { getEntityId } from '../core/utils/formatters';
import { CategoryModel, ProductModel } from '../models';
import type { Category, Product } from '../models/types';

export interface ProductFormState {
  name: string;
  sku: string;
  categoryId: string;
  hsnCode: string;
  unit: string;
  gstRate: string;
  lowStockThreshold: string;
  purchasePrice: string;
  sellingPrice: string;
  isGstInclusive: boolean;
  wattage: string;
  trackSerials: boolean;
}

const initialFormState: ProductFormState = {
  name: '',
  sku: '',
  categoryId: '',
  hsnCode: '',
  unit: 'PC',
  gstRate: '18',
  lowStockThreshold: '5',
  purchasePrice: '0',
  sellingPrice: '0',
  isGstInclusive: true,
  wattage: '0',
  trackSerials: true,
};

export function useProductsController() {
  const { canViewProfit } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<ProductFormState>(initialFormState);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const fetchProducts = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await ProductModel.list({
        page,
        limit,
        categoryId: selectedCategoryFilter || undefined,
        q: debouncedSearch || undefined,
      });
      setProducts(response.data || []);
      setTotalPages(response.pagination?.pages || 1);
      setTotalRecords(response.pagination?.total || response.data?.length || 0);
    } catch (error) {
      toast.error(extractApiError(error, 'Error fetching products'));
    } finally {
      setIsLoading(false);
    }
  }, [page, limit, selectedCategoryFilter, debouncedSearch]);

  useEffect(() => {
    CategoryModel.list()
      .then(setCategories)
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const resetForm = useCallback(() => {
    setEditingId(null);
    setFormData(initialFormState);
  }, []);

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (!open) resetForm();
  };

  const handleEdit = (product: Product) => {
    setEditingId(getEntityId(product));
    setFormData({
      name: product.name,
      sku: product.sku,
      categoryId: getEntityId(product.categoryId),
      hsnCode: product.hsnCode || '',
      unit: product.unit || 'PC',
      gstRate: String(product.gstRate ?? 18),
      lowStockThreshold: String(product.lowStockThreshold ?? 5),
      purchasePrice: canViewProfit ? String(product.purchasePrice ?? 0) : '0',
      sellingPrice: String(product.sellingPrice ?? 0),
      isGstInclusive: product.isGstInclusive ?? true,
      wattage: String(product.wattage ?? 0),
      trackSerials: product.trackSerials ?? true,
    });
    setIsOpen(true);
  };

  const handleGstRateChange = (newRateStr: string) => {
    if (!canViewProfit) {
      setFormData((prev) => ({ ...prev, gstRate: newRateStr }));
      return;
    }
    const oldGst = Number(formData.gstRate) || 0;
    const newGst = Number(newRateStr) || 0;
    const currentPrice = Number(formData.purchasePrice) || 0;
    const basePrice = oldGst === 0 ? currentPrice : currentPrice / (1 + oldGst / 100);
    const newPrice = basePrice * (1 + newGst / 100);

    setFormData((prev) => ({
      ...prev,
      gstRate: newRateStr,
      purchasePrice: newPrice.toFixed(2),
    }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const payload: Record<string, unknown> = {
        name: formData.name.trim(),
        sku: formData.sku.trim(),
        categoryId: formData.categoryId,
        hsnCode: formData.hsnCode.trim() || undefined,
        unit: formData.unit,
        gstRate: Number(formData.gstRate || 0),
        lowStockThreshold: Number(formData.lowStockThreshold || 0),
        sellingPrice: Number(formData.sellingPrice || 0),
        isGstInclusive: formData.isGstInclusive,
        wattage: Number(formData.wattage || 0),
        trackSerials: formData.trackSerials,
      };
      if (canViewProfit) {
        payload.purchasePrice = Number(formData.purchasePrice || 0);
      }

      if (editingId) {
        await ProductModel.update(editingId, payload);
        toast.success('Product updated');
      } else {
        await ProductModel.create(payload);
        toast.success('Product created');
      }
      setIsOpen(false);
      resetForm();
      await fetchProducts();
    } catch (error) {
      toast.error(extractApiError(error, 'Error saving product'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this product?')) return;
    try {
      await ProductModel.remove(id);
      toast.success('Product deleted');
      await fetchProducts();
    } catch (error) {
      toast.error(extractApiError(error, 'Failed to delete product'));
    }
  };

  return {
    canViewProfit,
    products,
    categories,
    searchTerm,
    setSearchTerm,
    selectedCategoryFilter,
    setSelectedCategoryFilter: (catId: string) => {
      setSelectedCategoryFilter(catId);
      setPage(1);
    },
    page,
    setPage,
    limit,
    setLimit,
    totalPages,
    totalRecords,
    isLoading,
    isOpen,
    setIsOpen: handleOpenChange,
    isSubmitting,
    editingId,
    formData,
    setFormData,
    handleGstRateChange,
    handleEdit,
    handleSubmit,
    handleDelete,
  };
}
