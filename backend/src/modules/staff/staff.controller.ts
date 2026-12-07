import { Response } from 'express';
import { asyncHandler } from '../../core/http/asyncHandler';
import { AuthRequest } from '../../core/security/auth.middleware';
import { ALL_PERMISSIONS, ROLE_PRESETS } from './staff.constants';
import { CreateStaffSchema, UpdateStaffSchema } from './staff.validator';
import { StaffService } from './staff.service';

export { ALL_PERMISSIONS, ROLE_PRESETS };

export const getStaffList = asyncHandler(async (_req: AuthRequest, res: Response): Promise<void> => {
  const staff = await StaffService.listStaff();
  res.json(staff);
});

export const getStaffById = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const staff = await StaffService.getStaffById(req.params.id as string);
  res.json(staff);
});

export const createStaff = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const data = CreateStaffSchema.parse(req.body);
  const staff = await StaffService.createStaff(data, req.user?._id);
  res.status(201).json(staff);
});

export const updateStaff = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const data = UpdateStaffSchema.parse(req.body);
  const updated = await StaffService.updateStaff(req.params.id as string, data, req.user?._id);
  res.json(updated);
});

export const deleteStaff = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  await StaffService.deleteStaff(req.params.id as string, req.user?._id);
  res.json({ message: 'Staff member deleted successfully' });
});

export const toggleStaffActive = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const updated = await StaffService.toggleStaffActive(req.params.id as string, req.user?._id);
  res.json(updated);
});

export const getPermissionsList = async (_req: AuthRequest, res: Response): Promise<void> => {
  res.json({
    allPermissions: ALL_PERMISSIONS,
    rolePresets: ROLE_PRESETS,
  });
};
