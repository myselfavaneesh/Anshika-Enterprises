import { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { ProductModel, PurchaseOrderModel, SupplierModel } from '../models';
import { extractApiError } from '../core/api/client';
import type { Product, Supplier } from '../models/types';

export interface PoLineDraft {
  productId: string;
  quantity: number;
  unitPrice: number;
}

export function usePurchaseOrdersController() {
  const [purchaseOrders, setPurchaseOrders] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const [supplierId, setSupplierId] = useState('');
  const [expectedDate, setExpectedDate] = useState('');
  const [notes, setNotes] = useState('');
  const [poItems, setPoItems] = useState<PoLineDraft[]>([{ productId: '', quantity: 1, unitPrice: 0 }]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const createMetaLoadedRef = useRef(false);

  const fetchPOs = useCallback(async () => {
    try {
      const poRes = await PurchaseOrderModel.list();
      setPurchaseOrders(Array.isArray(poRes) ? poRes : (poRes as any)?.data || []);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to fetch purchase orders'));
    }
  }, []);

  useEffect(() => {
    fetchPOs();
  }, [fetchPOs]);

  useEffect(() => {
    if (!isCreateOpen || createMetaLoadedRef.current) return;
    createMetaLoadedRef.current = true;
    Promise.all([SupplierModel.list(true), ProductModel.listLite()])
      .then(([supRes, prodRes]) => {
        setSuppliers(supRes);
        setProducts(prodRes);
      })
      .catch(() => {
        createMetaLoadedRef.current = false;
      });
  }, [isCreateOpen]);

  const updateStatus = async (id: string, status: string) => {
    try {
      await PurchaseOrderModel.updateStatus(id, status);
      toast.success('PO status updated');
      await fetchPOs();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to update status'));
    }
  };

  const addPoLine = () => {
    setPoItems((prev) => [...prev, { productId: '', quantity: 1, unitPrice: 0 }]);
  };

  const updatePoLine = (idx: number, patch: Partial<PoLineDraft>) => {
    setPoItems((prev) => prev.map((line, i) => (i === idx ? { ...line, ...patch } : line)));
  };

  const removePoLine = (idx: number) => {
    setPoItems((prev) => (prev.length <= 1 ? prev : prev.filter((_, i) => i !== idx)));
  };

  const handleCreatePO = async () => {
    const validItems = poItems.filter((item) => item.productId && item.quantity > 0);
    if (!supplierId || validItems.length === 0) {
      toast.error('Select a supplier and at least one product item');
      return;
    }
    setIsSubmitting(true);
    try {
      await PurchaseOrderModel.create({
        supplierId,
        expectedDate: expectedDate || undefined,
        notes: notes.trim() || undefined,
        items: validItems,
      });
      toast.success('Purchase Order created');
      setIsCreateOpen(false);
      setSupplierId('');
      setExpectedDate('');
      setNotes('');
      setPoItems([{ productId: '', quantity: 1, unitPrice: 0 }]);
      await fetchPOs();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to create purchase order'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    purchaseOrders,
    suppliers,
    products,
    isCreateOpen,
    setIsCreateOpen,
    supplierId,
    setSupplierId,
    expectedDate,
    setExpectedDate,
    notes,
    setNotes,
    poItems,
    addPoLine,
    updatePoLine,
    removePoLine,
    isSubmitting,
    handleCreatePO,
    updateStatus,
  };
}
