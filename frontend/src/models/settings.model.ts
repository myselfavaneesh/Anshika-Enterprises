import apiClient from '../core/api/client';
import type { BusinessProfile } from './types';

export const BusinessProfileModel = {
  async get(decrypt = false): Promise<BusinessProfile> {
    const res = await apiClient.get<BusinessProfile>('/settings/business-profile', {
      params: decrypt ? { decrypt: 'true' } : undefined,
    });
    return res.data;
  },

  async getCompact(): Promise<BusinessProfile> {
    const res = await apiClient.get<BusinessProfile>('/settings/business-profile', {
      params: { compact: 'true' },
    });
    return res.data;
  },

  async update(payload: Partial<BusinessProfile>): Promise<{ message: string; profile: BusinessProfile }> {
    const res = await apiClient.put('/settings/business-profile', payload);
    return res.data;
  },

  async uploadAsset(imageBase64: string, assetType: 'logo' | 'signature' | 'qrCode'): Promise<{ url: string; assetType: string }> {
    const res = await apiClient.post('/settings/business-profile/upload', {
      imageBase64,
      assetType,
    });
    return res.data;
  },
};
