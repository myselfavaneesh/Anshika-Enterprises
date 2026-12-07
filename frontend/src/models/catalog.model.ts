import apiClient from '../core/api/client';
import type { Category, PaginatedResponse, Product } from './types';

export const CategoryModel = {
  async list(): Promise<Category[]> {
    const res = await apiClient.get<Category[] | { data: Category[] }>('/categories');
    return Array.isArray(res.data) ? res.data : res.data.data || [];
  },

  async create(payload: { name: string; description?: string }): Promise<Category> {
    const res = await apiClient.post<Category>('/categories', payload);
    return res.data;
  },

  async update(id: string, payload: { name: string; description?: string }): Promise<Category> {
    const res = await apiClient.put<Category>(`/categories/${id}`, payload);
    return res.data;
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`/categories/${id}`);
  },
};

export interface ProductQueryParams {
  page?: number;
  limit?: number;
  categoryId?: string;
  q?: string;
  sort?: string;
  order?: 'asc' | 'desc';
  lite?: boolean;
}

export const ProductModel = {
  async list(params: ProductQueryParams = {}): Promise<PaginatedResponse<Product>> {
    const res = await apiClient.get('/products', { params });
    if (Array.isArray(res.data)) {
      return {
        data: res.data,
        pagination: { total: res.data.length, page: 1, limit: res.data.length || 10, pages: 1 },
      };
    }
    return res.data;
  },

  async listAll(limit = 10000): Promise<Product[]> {
    const res = await this.list({ limit });
    return res.data;
  },

  async listLite(limit = 10000): Promise<Product[]> {
    const res = await this.list({ limit, lite: true });
    return res.data;
  },

  async create(payload: Record<string, unknown>): Promise<Product> {
    const res = await apiClient.post<Product>('/products', payload);
    return res.data;
  },

  async update(id: string, payload: Record<string, unknown>): Promise<Product> {
    const res = await apiClient.put<Product>(`/products/${id}`, payload);
    return res.data;
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`/products/${id}`);
  },
};
