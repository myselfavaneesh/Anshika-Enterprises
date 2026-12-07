import apiClient from '../core/api/client';
import type { PaginatedResponse, Purchase } from './types';

export const PurchaseModel = {
  async list(params: { page?: number; limit?: number; q?: string; status?: string } = {}): Promise<PaginatedResponse<Purchase>> {
    const res = await apiClient.get('/purchases', { params });
    if (Array.isArray(res.data)) {
      return {
        data: res.data,
        pagination: { total: res.data.length, page: 1, limit: res.data.length || 10, pages: 1 },
      };
    }
    return res.data;
  },

  async getById(id: string): Promise<Purchase> {
    const res = await apiClient.get<Purchase>(`/purchases/${id}`);
    return res.data;
  },

  async create(payload: Record<string, unknown>): Promise<Purchase> {
    const res = await apiClient.post<Purchase>('/purchases', payload);
    return res.data;
  },

  async update(id: string, payload: Record<string, unknown>): Promise<Purchase> {
    const res = await apiClient.put<Purchase>(`/purchases/${id}`, payload);
    return res.data;
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`/purchases/${id}`);
  },
};

export const PurchaseOrderModel = {
  async list(): Promise<any[]> {
    const res = await apiClient.get('/purchase-orders');
    return res.data;
  },

  async create(payload: {
    supplierId: string;
    expectedDate?: string;
    notes?: string;
    items: Array<{ productId: string; quantity: number; unitPrice: number }>;
  }): Promise<any> {
    const res = await apiClient.post('/purchase-orders', payload);
    return res.data;
  },

  async updateStatus(id: string, status: string): Promise<any> {
    const res = await apiClient.patch(`/purchase-orders/${id}/status`, { status });
    return res.data;
  },
};
