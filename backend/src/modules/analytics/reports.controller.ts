import { Response } from 'express';
import { asyncHandler } from '../../core/http/asyncHandler';
import { AuthRequest } from '../../core/security/auth.middleware';
import { isStaffRole } from '../../core/security/staffShield';
import { ReportsService } from './reports.service';

export const getGSTSummary = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const { startDate, endDate } = req.query as { startDate?: string; endDate?: string };
  res.json(await ReportsService.getGSTSummary(startDate, endDate));
});

export const getProfitAndLoss = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const { startDate, endDate } = req.query as { startDate?: string; endDate?: string };
  res.json(await ReportsService.getProfitAndLoss(startDate, endDate));
});

export const getSalesByCategory = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const { startDate, endDate } = req.query as { startDate?: string; endDate?: string };
  res.json(await ReportsService.getSalesByCategory(startDate, endDate));
});

export const getSalesByProduct = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const { startDate, endDate } = req.query as { startDate?: string; endDate?: string };
  res.json(await ReportsService.getSalesByProduct(startDate, endDate));
});

export const getSalesByCustomer = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const { startDate, endDate } = req.query as { startDate?: string; endDate?: string };
  res.json(await ReportsService.getSalesByCustomer(startDate, endDate));
});

export const getPurchasesBySupplier = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const { startDate, endDate } = req.query as { startDate?: string; endDate?: string };
  res.json(await ReportsService.getPurchasesBySupplier(startDate, endDate));
});

export const getSalesRegister = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const { startDate, endDate } = req.query as { startDate?: string; endDate?: string };
  res.json(await ReportsService.getSalesRegister(startDate, endDate));
});

export const getInventoryValuation = asyncHandler(async (_req: AuthRequest, res: Response): Promise<void> => {
  res.json(await ReportsService.getInventoryValuation());
});

export const getStockAging = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  res.json(await ReportsService.getStockAging(isStaffRole(req.user)));
});

export const getPartyProfitability = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const { startDate, endDate } = req.query as { startDate?: string; endDate?: string };
  res.json(await ReportsService.getPartyProfitability(startDate, endDate));
});
