import { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { extractApiError } from '../core/api/client';
import { AuditModel, ProductModel, WarehouseModel } from '../models';
import type { Product } from '../models/types';

export interface AuditItemDraft {
  productId: string;
  expectedQty: number;
  actualQty: number;
  notes?: string;
}

export function useInventoryAuditsController() {
  const [audits, setAudits] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [warehouseId, setWarehouseId] = useState('');
  const [auditItems, setAuditItems] = useState<AuditItemDraft[]>([
    { productId: '', expectedQty: 0, actualQty: 0 },
  ]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const createMetaLoadedRef = useRef(false);

  const fetchAudits = useCallback(async () => {
    try {
      const audRes = await AuditModel.list();
      setAudits(Array.isArray(audRes) ? audRes : (audRes as any)?.data || []);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to fetch audits'));
    }
  }, []);

  useEffect(() => {
    fetchAudits();
  }, [fetchAudits]);

  useEffect(() => {
    if (!isCreateOpen || createMetaLoadedRef.current) return;
    createMetaLoadedRef.current = true;
    Promise.all([
      WarehouseModel.list().catch(() => []),
      ProductModel.listLite().catch(() => []),
    ]).then(([whRes, prodRes]) => {
      setWarehouses(Array.isArray(whRes) ? whRes : []);
      setProducts(prodRes);
    });
  }, [isCreateOpen]);

  const addAuditLine = () => {
    setAuditItems((prev) => [...prev, { productId: '', expectedQty: 0, actualQty: 0 }]);
  };

  const updateAuditLine = (idx: number, patch: Partial<AuditItemDraft>) => {
    setAuditItems((prev) => prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
  };

  const removeAuditLine = (idx: number) => {
    setAuditItems((prev) => (prev.length <= 1 ? prev : prev.filter((_, i) => i !== idx)));
  };

  const handleCreateAudit = async () => {
    const valid = auditItems.filter((i) => i.productId);
    if (!warehouseId || valid.length === 0) {
      toast.error('Select a warehouse and at least one product');
      return;
    }
    setIsSubmitting(true);
    try {
      await AuditModel.create({ warehouseId, items: valid });
      toast.success('Inventory audit recorded');
      setIsCreateOpen(false);
      setWarehouseId('');
      setAuditItems([{ productId: '', expectedQty: 0, actualQty: 0 }]);
      await fetchAudits();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to record audit'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    audits,
    warehouses,
    products,
    isCreateOpen,
    setIsCreateOpen,
    warehouseId,
    setWarehouseId,
    auditItems,
    addAuditLine,
    updateAuditLine,
    removeAuditLine,
    isSubmitting,
    handleCreateAudit,
  };
}
