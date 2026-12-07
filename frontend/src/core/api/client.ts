import axios from 'axios';

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

function shouldSkipAuthRedirect(error: { config?: { url?: string } }): boolean {
  const reqUrl = error.config?.url || '';
  if (reqUrl.includes('/auth/login') || reqUrl.includes('/public/')) {
    return true;
  }
  if (typeof window !== 'undefined') {
    const pathname = window.location.pathname;
    if (pathname === '/login' || /^\/(sales|quotations)\/[^/]+\/print\/?$/.test(pathname)) {
      return true;
    }
  }
  return false;
}

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const isInvalidToken =
      error.response?.status === 400 && error.response?.data?.error === 'Invalid token.';
    const isUnauthorized = error.response?.status === 401;
    const reqUrl = error.config?.url || '';

    if ((isInvalidToken || isUnauthorized) && !reqUrl.includes('/auth/login') && !reqUrl.includes('/public/')) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (!shouldSkipAuthRedirect(error)) {
        window.location.href = '/login';
      }
    }

    return Promise.reject(error);
  }
);

export function extractApiError(error: unknown, fallback = 'Operation failed'): string {
  if (typeof error === 'object' && error !== null) {
    const err = error as {
      response?: {
        data?: {
          error?: string;
          message?: string;
          details?: Array<{ field?: string; message?: string }> | Record<string, string[] | undefined>;
        };
      };
      message?: string;
    };
    const baseMsg = err.response?.data?.error || err.response?.data?.message || err.message;
    const details = err.response?.data?.details;

    if (Array.isArray(details) && details.length > 0) {
      const formatted = details
        .map((d) => (d.field ? `${d.field}: ${d.message}` : d.message))
        .filter(Boolean)
        .join(', ');
      if (formatted) return baseMsg ? `${baseMsg} (${formatted})` : formatted;
    } else if (details && typeof details === 'object') {
      const entries = Object.entries(details)
        .flatMap(([field, msgs]) =>
          Array.isArray(msgs) ? msgs.map((m) => `${field}: ${m}`) : []
        )
        .filter(Boolean);
      if (entries.length > 0) {
        return baseMsg ? `${baseMsg} (${entries.join(', ')})` : entries.join(', ');
      }
    }

    return baseMsg || fallback;
  }
  return fallback;
}

export default apiClient;
