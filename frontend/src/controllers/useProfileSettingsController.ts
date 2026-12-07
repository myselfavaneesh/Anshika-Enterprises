import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { extractApiError } from '../core/api/client';
import { AuthModel } from '../models';

export interface ActiveSessionItem {
  id: string;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
  lastActive: string;
  isCurrent: boolean;
}

export interface LoginHistoryItem {
  id: string;
  ipAddress: string | null;
  userAgent: string | null;
  status: string;
  reason: string | null;
  createdAt: string;
}

export function useProfileSettingsController() {
  const { user } = useAuth();
  const [sessions, setSessions] = useState<ActiveSessionItem[]>([]);
  const [history, setHistory] = useState<LoginHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchSecurityData = useCallback(async () => {
    try {
      setLoading(true);
      const [sessionsRes, historyRes] = await Promise.all([
        AuthModel.getSessions(),
        AuthModel.getLoginHistory(),
      ]);
      setSessions(sessionsRes);
      setHistory(historyRes);
    } catch (error) {
      toast.error(extractApiError(error, 'Error fetching security data'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSecurityData();
  }, [fetchSecurityData]);

  const handleLogoutAllOther = async () => {
    if (!window.confirm('Are you sure you want to log out from all other devices?')) return;
    try {
      await AuthModel.logoutAllOther();
      await fetchSecurityData();
      toast.success('Successfully logged out from all other devices.');
    } catch (error) {
      toast.error(extractApiError(error, 'Failed to logout from other devices.'));
    }
  };

  return {
    user,
    sessions,
    history,
    loading,
    handleLogoutAllOther,
  };
}
