import { Request, Response } from 'express';
import { asyncHandler } from '../../core/http/asyncHandler';
import { AuthRequest } from '../../core/security/auth.middleware';
import { BadRequestError } from '../../core/database/errors';
import { LoginSchema } from './auth.validator';
import { AuthService } from './auth.service';

export const login = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const parsed = LoginSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new BadRequestError('Invalid email or password format.');
  }
  const ipAddress = req.ip || req.socket?.remoteAddress || 'Unknown IP';
  const userAgent = req.headers['user-agent'] || 'Unknown Device';
  const result = await AuthService.login(parsed.data, ipAddress, userAgent);
  res.json(result);
});

export const getSessions = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const sessions = await AuthService.getActiveSessions(req.user._id, req.token);
  res.json(sessions);
});

export const logout = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  await AuthService.logout(req.token);
  res.json({ message: 'Logged out successfully' });
});

export const logoutAllOther = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  await AuthService.logoutAllOther(req.user._id, req.token);
  res.json({ message: 'Logged out from all other devices' });
});

export const getLoginHistory = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const history = await AuthService.getLoginHistory(req.user._id);
  res.json(history);
});

export const seedAdmin = asyncHandler(async (_req: Request, res: Response): Promise<void> => {
  await AuthService.seedAdmin();
  res.status(201).json({ message: 'Admin user created (admin@example.com / admin123)' });
});
