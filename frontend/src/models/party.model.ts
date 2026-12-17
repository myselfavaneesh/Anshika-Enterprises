import apiClient from '../core/api/client';
import type { Customer, Supplier } from './types';

function createPartyModel<T>(endpoint: string) {
  return {
    async list(lite = false): Promise<T[]> {
      const res = await apiClient.get<T[] | { data: T[] }>(endpoint, {
        params: lite ? { lite: 'true' } : undefined,
      });
      return Array.isArray(res.data) ? res.data : res.data.data || [];
    },

    async create(payload: Record<string, unknown>): Promise<T> {
      const res = await apiClient.post<T>(endpoint, payload);
      return res.data;
    },

    async update(id: string, payload: Record<string, unknown>): Promise<T> {
      const res = await apiClient.put<T>(`${endpoint}/${id}`, payload);
      return res.data;
    },

    async remove(id: string): Promise<void> {
      await apiClient.delete(`${endpoint}/${id}`);
    },

    async getLedger(id: string, params?: { startDate?: string; endDate?: string }): Promise<any> {
      const res = await apiClient.get(`${endpoint}/${id}/ledger`, { params });
      return res.data;
    },

    async downloadLedgerPdf(
      id: string,
      params?: { startDate?: string; endDate?: string; typeFilter?: string; search?: string }
    ): Promise<Blob> {
      const res = await apiClient.get(`${endpoint}/${id}/ledger/pdf`, {
        params,
        responseType: 'blob',
      });
      return new Blob([res.data], { type: 'application/pdf' });
    },
  };
}

export const CustomerModel = createPartyModel<Customer>('/customers');
export const SupplierModel = createPartyModel<Supplier>('/suppliers');

export const PaymentModel = {
  async record(payload: {
    entityType: 'CUSTOMER' | 'SUPPLIER';
    entityId: string;
    type: 'MONEY_IN' | 'MONEY_OUT';
    amount: number;
    paymentMode: string;
    referenceId?: string | null;
    notes?: string | null;
  }): Promise<any> {
    const res = await apiClient.post('/payments', payload);
    return res.data;
  },

  async bulkRecord(payments: any[]): Promise<any[]> {
    const res = await apiClient.post('/payments/bulk', payments);
    return res.data;
  },

  async update(id: string, payload: Record<string, unknown>): Promise<any> {
    const res = await apiClient.put(`/payments/${id}`, payload);
    return res.data;
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`/payments/${id}`);
  },
};
