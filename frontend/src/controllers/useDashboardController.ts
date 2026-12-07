import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { extractApiError } from '../core/api/client';
import { DashboardModel } from '../models';
import type { DashboardStats } from '../models/types';

export type DashboardDateFilter = 'today' | 'week' | 'month' | '30days' | 'all' | 'custom';

function toIsoDate(d: Date): string {
  return d.toISOString().split('T')[0];
}

export function useDashboardController() {
  const { user, canViewProfit } = useAuth();
  const [dateFilter, setDateFilter] = useState<DashboardDateFilter>('30days');
  const [customStartDate, setCustomStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return toIsoDate(d);
  });
  const [customEndDate, setCustomEndDate] = useState(() => toIsoDate(new Date()));
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  const computeDateRange = useCallback((): { start?: string; end?: string } => {
    const now = new Date();
    const today = toIsoDate(now);

    if (dateFilter === 'today') {
      return { start: today, end: today };
    }
    if (dateFilter === 'week') {
      const start = new Date(now);
      start.setDate(now.getDate() - 6);
      return { start: toIsoDate(start), end: today };
    }
    if (dateFilter === 'month') {
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      return { start: toIsoDate(start), end: today };
    }
    if (dateFilter === '30days') {
      const start = new Date(now);
      start.setDate(now.getDate() - 30);
      return { start: toIsoDate(start), end: today };
    }
    if (dateFilter === 'custom') {
      return { start: customStartDate || undefined, end: customEndDate || undefined };
    }
    return {};
  }, [dateFilter, customStartDate, customEndDate]);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    try {
      const { start, end } = computeDateRange();
      const res = await DashboardModel.getStats(start, end);
      setStats(res);
    } catch (error) {
      toast.error(extractApiError(error, 'Failed to load dashboard statistics'));
    } finally {
      setLoading(false);
    }
  }, [computeDateRange]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  return {
    user,
    canViewProfit,
    dateFilter,
    setDateFilter,
    customStartDate,
    setCustomStartDate,
    customEndDate,
    setCustomEndDate,
    stats,
    loading,
    refresh: fetchStats,
  };
}
