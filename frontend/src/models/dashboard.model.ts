import apiClient from '../core/api/client';
import type { DashboardStats } from './types';

export const DashboardModel = {
  async getStats(startDate?: string, endDate?: string): Promise<DashboardStats> {
    const res = await apiClient.get<DashboardStats>('/dashboard', {
      params: {
        ...(startDate ? { startDate } : {}),
        ...(endDate ? { endDate } : {}),
      },
    });
    return res.data;
  },
};
