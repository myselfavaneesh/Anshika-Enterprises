import apiClient from '../core/api/client';
import type { PaginatedResponse, Quotation } from './types';

export const QuotationModel = {
  async list(params: {
    page?: number;
    limit?: number;
    q?: string;
    status?: string;
    expiringSoon?: boolean;
  } = {}): Promise<PaginatedResponse<Quotation>> {
    const res = await apiClient.get('/quotations', { params });
    if (Array.isArray(res.data)) {
      return {
        data: res.data,
        pagination: { total: res.data.length, page: 1, limit: res.data.length || 10, pages: 1 },
      };
    }
    return res.data;
  },

  async getById(id: string): Promise<Quotation> {
    const res = await apiClient.get<Quotation>(`/quotations/${id}`);
    return res.data;
  },

  async create(payload: Record<string, unknown>): Promise<Quotation> {
    const res = await apiClient.post<Quotation>('/quotations', payload);
    return res.data;
  },

  async update(id: string, payload: Record<string, unknown>): Promise<Quotation> {
    const res = await apiClient.put<Quotation>(`/quotations/${id}`, payload);
    return res.data;
  },

  async updateStatus(id: string, status: string): Promise<Quotation> {
    const res = await apiClient.patch<Quotation>(`/quotations/${id}/status`, { status });
    return res.data;
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`/quotations/${id}`);
  },

  async convertToSale(id: string, payload: Record<string, unknown>): Promise<any> {
    const res = await apiClient.post(`/quotations/${id}/convert`, payload);
    return res.data;
  },
};
