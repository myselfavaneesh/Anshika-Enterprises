import { Response } from 'express';
import { asyncHandler } from '../../core/http/asyncHandler';
import { AuthRequest } from '../../core/security/auth.middleware';
import { BusinessProfileService, calculateProfileCompletion } from './businessProfile.service';

export { calculateProfileCompletion };

export const getBusinessProfile = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const tenantId = req.user?.tenantId || 'default-tenant';
  const wantDecrypt = req.query.decrypt === 'true';
  const compact = req.query.compact === 'true';
  const payload = await BusinessProfileService.getProfile(tenantId, req.user?.role, wantDecrypt, compact);
  res.json(payload);
});

export const updateBusinessProfile = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const tenantId = req.user?.tenantId || 'default-tenant';
  const result = await BusinessProfileService.updateProfile(tenantId, req.user, req.body);
  res.json(result);
});

export const uploadProfileAsset = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const { imageBase64, assetType } = req.body;
  const result = BusinessProfileService.validateUploadedAsset(req.user?.role, imageBase64, assetType);
  res.json(result);
});
