import apiClient from '../core/api/client';
import type { InventoryRecord, PaginatedResponse, ProductUnit } from './types';

export interface InventoryQueryParams {
  page?: number;
  limit?: number;
  q?: string;
  categoryId?: string;
  status?: string;
}

export const InventoryModel = {
  async list(params: InventoryQueryParams = {}): Promise<PaginatedResponse<InventoryRecord>> {
    const res = await apiClient.get('/inventory', { params });
    if (Array.isArray(res.data)) {
      return {
        data: res.data,
        pagination: { total: res.data.length, page: 1, limit: res.data.length || 10, pages: 1 },
      };
    }
    return res.data;
  },

  async stockIn(payload: {
    productId: string;
    purchaseInvoiceNumber?: string;
    supplierName?: string;
    serialNumbers?: string[];
    quantity?: number;
    purchasePrice?: number;
  }): Promise<void> {
    await apiClient.post('/inventory/stock-in', payload);
  },

  async stockOut(payload: {
    productId: string;
    serialNumbers?: string[];
    quantity?: number;
  }): Promise<void> {
    await apiClient.post('/inventory/stock-out', payload);
  },

  async getSerials(productId: string, status?: string): Promise<ProductUnit[]> {
    const res = await apiClient.get<ProductUnit[]>(`/inventory/serials/${productId}`, {
      params: status ? { status } : undefined,
    });
    return res.data;
  },

  async searchSerials(q: string): Promise<ProductUnit[]> {
    const res = await apiClient.get<ProductUnit[]>('/inventory/search', { params: { q } });
    return res.data;
  },

  async serialLookup(q: string): Promise<any> {
    const res = await apiClient.get('/inventory/serial-lookup', { params: { q } });
    return res.data;
  },

  async updateSerial(
    id: string,
    payload: { serialNumber?: string; purchasePrice?: number | null; status?: string }
  ): Promise<ProductUnit> {
    const res = await apiClient.put<ProductUnit>(`/inventory/serial/${id}`, payload);
    return res.data;
  },

  async deleteSerial(id: string): Promise<void> {
    await apiClient.delete(`/inventory/serial/${id}`);
  },
};

export const WarehouseModel = {
  async list(): Promise<any[]> {
    const res = await apiClient.get('/warehouses');
    return res.data;
  },

  async create(payload: { name: string; location?: string; isActive?: boolean }): Promise<any> {
    const res = await apiClient.post('/warehouses', payload);
    return res.data;
  },

  async update(id: string, payload: { name: string; location?: string; isActive?: boolean }): Promise<any> {
    const res = await apiClient.put(`/warehouses/${id}`, payload);
    return res.data;
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`/warehouses/${id}`);
  },

  async listTransfers(): Promise<any[]> {
    const res = await apiClient.get('/warehouses/transfers');
    return res.data;
  },

  async createTransfer(payload: {
    fromWarehouseId: string;
    toWarehouseId: string;
    productUnitIds: string[];
    notes?: string;
  }): Promise<any> {
    const res = await apiClient.post('/warehouses/transfers', payload);
    return res.data;
  },
};

export const AuditModel = {
  async list(): Promise<any[]> {
    const res = await apiClient.get('/inventory-audits');
    return res.data;
  },

  async create(payload: {
    warehouseId: string;
    conductedBy?: string;
    items: Array<{ productId: string; expectedQty: number; actualQty: number; notes?: string }>;
  }): Promise<any> {
    const res = await apiClient.post('/inventory-audits', payload);
    return res.data;
  },
};
