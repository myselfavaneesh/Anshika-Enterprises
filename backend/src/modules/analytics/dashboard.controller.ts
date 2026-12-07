import { Response } from 'express';
import { asyncHandler } from '../../core/http/asyncHandler';
import { AuthRequest } from '../../core/security/auth.middleware';
import { isStaffRole } from '../../core/security/staffShield';
import { DashboardService } from './dashboard.service';

export const getDashboardStats = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const { startDate, endDate } = req.query as { startDate?: string; endDate?: string };
  const tenantId = req.user?.tenantId || 'default-tenant';
  const result = await DashboardService.getDashboardStats({ startDate, endDate }, tenantId, isStaffRole(req.user));
  res.json(result);
});
