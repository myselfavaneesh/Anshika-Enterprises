import apiClient from '../core/api/client';

export const ExpenseModel = {
  async list(params?: { startDate?: string; endDate?: string; categoryId?: string }): Promise<any[]> {
    const res = await apiClient.get('/expenses', { params });
    return res.data;
  },

  async listCategories(): Promise<any[]> {
    const res = await apiClient.get('/expenses/categories');
    return res.data;
  },

  async createCategory(payload: { name: string; description?: string }): Promise<any> {
    const res = await apiClient.post('/expenses/categories', payload);
    return res.data;
  },

  async create(payload: Record<string, unknown>): Promise<any> {
    const res = await apiClient.post('/expenses', payload);
    return res.data;
  },

  async update(id: string, payload: Record<string, unknown>): Promise<any> {
    const res = await apiClient.put(`/expenses/${id}`, payload);
    return res.data;
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`/expenses/${id}`);
  },
};
