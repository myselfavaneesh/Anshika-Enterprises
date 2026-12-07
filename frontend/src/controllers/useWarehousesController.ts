import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import toast from 'react-hot-toast';
import { extractApiError } from '../core/api/client';
import { getEntityId } from '../core/utils/formatters';
import { WarehouseModel } from '../models';

export function useWarehousesController() {
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [transfers, setTransfers] = useState<any[]>([]);
  const [isWarehouseModalOpen, setIsWarehouseModalOpen] = useState(false);
  const [editingWarehouse, setEditingWarehouse] = useState<any>(null);
  const [formData, setFormData] = useState({ name: '', location: '', isActive: true });

  const fetchData = useCallback(async () => {
    try {
      const [whRes, trfRes] = await Promise.all([
        WarehouseModel.list(),
        WarehouseModel.listTransfers(),
      ]);
      setWarehouses(Array.isArray(whRes) ? whRes : (whRes as any)?.data || []);
      setTransfers(Array.isArray(trfRes) ? trfRes : (trfRes as any)?.data || []);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to fetch warehouses'));
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const openNewWarehouseModal = () => {
    setEditingWarehouse(null);
    setFormData({ name: '', location: '', isActive: true });
    setIsWarehouseModalOpen(true);
  };

  const openEditWarehouseModal = (w: any) => {
    setEditingWarehouse(w);
    setFormData({ name: w.name, location: w.location || '', isActive: w.isActive });
    setIsWarehouseModalOpen(true);
  };

  const handleSaveWarehouse = async (e: FormEvent) => {
    e.preventDefault();
    try {
      if (editingWarehouse) {
        await WarehouseModel.update(getEntityId(editingWarehouse), formData);
        toast.success('Warehouse updated');
      } else {
        await WarehouseModel.create(formData);
        toast.success('Warehouse created');
      }
      setIsWarehouseModalOpen(false);
      await fetchData();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to save warehouse'));
    }
  };

  const handleDeleteWarehouse = async (id: string) => {
    if (!window.confirm('Delete this warehouse?')) return;
    try {
      await WarehouseModel.remove(id);
      toast.success('Warehouse deleted');
      await fetchData();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to delete warehouse'));
    }
  };

  return {
    warehouses,
    transfers,
    isWarehouseModalOpen,
    setIsWarehouseModalOpen,
    editingWarehouse,
    formData,
    setFormData,
    openNewWarehouseModal,
    openEditWarehouseModal,
    handleSaveWarehouse,
    handleDeleteWarehouse,
  };
}
