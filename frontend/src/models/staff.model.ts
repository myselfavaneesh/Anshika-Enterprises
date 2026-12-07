import apiClient from '../core/api/client';
import type { User } from './types';

export interface StaffMetadata {
  allPermissions: string[];
  rolePresets: Record<string, string[]>;
}

export const StaffModel = {
  async list(): Promise<User[]> {
    const res = await apiClient.get<User[]>('/staff');
    return res.data;
  },

  async getMetadata(): Promise<StaffMetadata> {
    const res = await apiClient.get<StaffMetadata>('/staff/permissions');
    return res.data;
  },

  async create(payload: Record<string, unknown>): Promise<User> {
    const res = await apiClient.post<User>('/staff', payload);
    return res.data;
  },

  async update(id: string, payload: Record<string, unknown>): Promise<User> {
    const res = await apiClient.put<User>(`/staff/${id}`, payload);
    return res.data;
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`/staff/${id}`);
  },

  async toggleActive(id: string): Promise<User> {
    const res = await apiClient.patch<User>(`/staff/${id}/toggle-active`);
    return res.data;
  },
};
