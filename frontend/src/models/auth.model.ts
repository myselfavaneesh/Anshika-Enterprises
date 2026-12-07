import apiClient from '../core/api/client';
import type { User } from './types';

export interface LoginResponse {
  token: string;
  user: User;
}

export const AuthModel = {
  async login(email: string, password: string): Promise<LoginResponse> {
    const res = await apiClient.post<LoginResponse>('/auth/login', { email, password });
    return res.data;
  },

  async logout(): Promise<void> {
    await apiClient.post('/auth/logout');
  },

  async logoutAllOther(): Promise<void> {
    await apiClient.post('/auth/logout-all');
  },

  async getSessions(): Promise<any[]> {
    const res = await apiClient.get('/auth/sessions');
    return res.data;
  },

  async getLoginHistory(): Promise<any[]> {
    const res = await apiClient.get('/auth/history');
    return res.data;
  },
};
