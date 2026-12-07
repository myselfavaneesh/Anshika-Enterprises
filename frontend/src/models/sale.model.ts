import apiClient from '../core/api/client';
import type { PaginatedResponse, Sale } from './types';

export const SaleModel = {
  async list(params: { page?: number; limit?: number; q?: string; status?: string } = {}): Promise<PaginatedResponse<Sale>> {
    const res = await apiClient.get('/sales', { params });
    if (Array.isArray(res.data)) {
      return {
        data: res.data,
        pagination: { total: res.data.length, page: 1, limit: res.data.length || 10, pages: 1 },
      };
    }
    return res.data;
  },

  async getById(id: string): Promise<Sale> {
    const res = await apiClient.get<Sale>(`/sales/${id}`);
    return res.data;
  },

  async create(payload: Record<string, unknown>): Promise<Sale> {
    const res = await apiClient.post<Sale>('/sales', payload);
    return res.data;
  },

  async update(id: string, payload: Record<string, unknown>): Promise<Sale> {
    const res = await apiClient.put<Sale>(`/sales/${id}`, payload);
    return res.data;
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`/sales/${id}`);
  },
};
